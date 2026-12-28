/* テスト問題モード（exam.html）。問題は exam-content.js、図は exam-figs.js
 * #なしで大問の一覧、#pacific などで1つの大問。本番と同じく、解いているあいだは正解を出さず、最後にまとめて採点する
 * 途中の解答と始めた時刻は大問ごとにブラウザに覚えておくので、読み直しても続きから解ける（時計は止まらない） */
(function () {
  'use strict';
  const { $, $$, fmt, store } = window.CHIRI, FIG = window.examFig, ALL = window.EXAMS;
  const root = $('#exam'), stat = $('#stat'), say = $('#say'), phone = matchMedia('(max-width: 760px)'), M = '①②③④⑤⑥⑦⑧';
  const keyOf = e => 'chiri-exam-' + e.id, full = e => e.qs.reduce((a, q) => a + q.pt, 0), count = o => Array.isArray(o) ? o.length : o.num || (o.rows || o.figs || o.bars).length, units = e => [...new Set(e.qs.map(q => q.unit))];
  /* 覚えた解答。{ t0 始めた時刻, ans [番号か null], end 終えた時刻, over 時間切れか }。まだ始めていないときは null */
  const load = e => { let s = null; try { s = JSON.parse(store.get(keyOf(e)) || 'null'); } catch (x) { /* こわれていたら、はじめから */ } return s && Array.isArray(s.ans) && s.ans.length === e.qs.length ? s : null; };
  const spent = (e, s) => Math.min(e.min * 60, Math.floor(((s.end || Date.now()) - s.t0) / 1000)), mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  let E = null, Q = [], KEY = '', LIMIT = 0, FULL = 0, S = null, clock = 0, sure = false;
  const save = () => store.set(KEY, JSON.stringify(S)), best = () => store.get(KEY + '-best'), used = () => spent(E, S);
  const right = i => S.ans[i] === Q[i].ans, score = () => Q.reduce((a, q, i) => a + (right(i) ? q.pt : 0), 0), blanks = () => S.ans.filter(a => a == null).length;

  /* ==== 問題の部品 ==== */
  const figure = f => `<figure class="ex-fig"><figcaption>${f.cap}</figcaption>${FIG[f.type](f, f)}${f.src ? `<p class="src">${f.src}</p>` : ''}</figure>`;
  const talk = L => `<div class="ex-talk">${L.map(([n, s]) => `<p><b>${n}</b><span>${s}</span></p>`).join('')}</div>`, notes = L => `<dl class="ex-notes">${L.map(([k, s]) => `<div><dt>${k}</dt><dd>${s}</dd></div>`).join('')}</dl>`;
  /* 地図は、枠ができてから描く。境界の種類は答えになるので、三角の印をはずして1色の線にする */
  const PL = window.PLATES, EDGE = { q: PL.zones.q, list: PL.lines.map(l => ({ t: 'edge', a: l.a, b: l.b, s: 0, d: l.d })), colors: { edge: '#ffd35c' } };
  const TALL = 186.1;      // geomap.js の地図の、北のはしから南のはしまでの高さ（経度の度で数えたもの）
  function drawMaps() {
    const L = Q.flatMap(q => q.figs).filter(f => f.type === 'map' || f.type === 'quake');
    $$('.ex-map', root).forEach((el, i) => {
      /* view は [中心の経度, 緯度, 必ず入れる横の幅, 必ず入れる高さ]。どの形の枠でも、両方が入る倍率にする */
      const f = L[i], [lon, lat, span, tall = 0] = f.view, k = el.clientHeight / el.clientWidth, m = new window.GeoMap(el, { interactive: false, four: true, center: [lon, lat], zoom: 1 / Math.max(span, tall / k) / Math.max(1 / 360, k / TALL), lines: f.plates ? EDGE : null });
      m.show('grid', !!f.grid); if (f.border) m.show('border', true);
      if (f.type === 'quake') { m.setSymbols(window.ENV_STATS.quakes.map(q => ({ lon: q[0], lat: q[1], color: f.keys[q[2] < f.cut[0] ? 0 : q[2] < f.cut[1] ? 1 : 2][1], size: q[3] >= 7 ? .8 : .52, name: '', info: '', quiet: true })).sort((a, b) => b.size - a.size)); return; }
      m.setMarkers(f.pins.map(([label, lon, lat]) => ({ id: label, lon, lat, label, color: '#ffffff' })));
    });
  }
  /* 選択肢。文、組合せの表、図、帯、番号だけの5つの形 */
  function options(q, i) {
    const o = q.opts, n = count(o), on = k => S.ans[i] === k, done = !!S.end, kind = Array.isArray(o) ? 'text' : o.num ? 'nums' : o.figs ? 'pics' : o.bars ? 'strips' : 'comb';
    const cls = k => (on(k) ? ' on' : '') + (done && k === q.ans ? ' good' : done && on(k) ? ' bad' : '');
    const row = (k, body) => `<label class="ex-o${cls(k)}"><input type="radio" name="q${i}" value="${k}"${on(k) ? ' checked' : ''}${done ? ' disabled' : ''}${kind === 'nums' ? ` aria-label="${k}"` : ''}><i class="m">${k}</i>${body}</label>`;
    const inner = { text: k => `<span>${o[k]}</span>`, nums: () => '', pics: k => `<span class="f">${FIG[o.figs[k].type](o.figs[k], o)}</span>`, strips: k => `<span class="s">${FIG.strip(o.bars[k][0], o.keys, o.low)}<small>${o.bars[k][1]}</small></span>`, comb: k => o.rows[k].map(c => `<span>${c}</span>`).join('') }[kind];
    const body = Array.from({ length: n }, (_, k) => row(k + 1, inner(k))).join(''), head = o.head ? `<div class="ex-o head" aria-hidden="true"><i class="m"></i>${o.head.map(h => `<b>${h}</b>`).join('')}</div>` : '';
    const box = `<div class="ex-opts ${kind}" role="radiogroup" aria-label="問${i + 1}の選択肢${o.head ? `（${o.head.join('、')}の順）` : ''}"${o.head ? ` style="--n:${o.head.length}"` : ''}>${head}${body}</div>${o.bars ? FIG.keyList(o.keys, '%') : ''}`;
    return o.cap ? `<figure class="ex-fig"><figcaption>${o.cap}</figcaption>${box}<p class="src">${o.src}</p></figure>` : box;
  }
  const why = (q, i) => `<div class="ex-why"><h4><b class="${right(i) ? 'o' : 'x'}">${right(i) ? '正解' : S.ans[i] == null ? '未解答' : '不正解'}</b>正しい答えは${M[q.ans - 1]}${S.ans[i] && !right(i) ? `（選んだのは${M[S.ans[i] - 1]}）` : ''}</h4><p>${fmt(q.why.key)}</p>
    <dl>${q.why.rows.map(([k, n, s]) => `<div><dt>${k}</dt><dd><b>${n}</b>${fmt(s)}</dd></div>`).join('')}</dl><a class="btn" href="${q.why.go[0]}">${q.why.go[1]}</a></div>`;

  /* ==== 画面 ==== */
  /* 一覧の1枚。途中なら残り時間、終わっていれば点数を出す */
  function card(e, i) {
    const s = load(e), b = store.get(keyOf(e) + '-best'), left = s && !s.end ? e.min * 60 - spent(e, s) : 0;
    return `<a class="ex-card box" href="#${e.id}"><small>第${i + 1}問</small><h3>${e.title}</h3><p>${units(e).join('、')}</p><p class="st">${left > 0 ? `<b>とちゅう</b>残り${mmss(left)}` : b != null ? `<b>最高${b}点</b>${full(e)}点満点` : `${e.qs.length}問　${e.min}分　${full(e)}点`}</p></a>`;
  }
  const list = () => `<section class="ex-list"><h2>テスト問題</h2><p class="lead">地図とグラフを読み取って答える、本番を想定した大問。1つずつ、時間を計って解く。</p><div class="ex-cards">${ALL.map(card).join('')}</div><p class="ex-org">どれもドパ地理のオリジナル問題。大学入試センターの過去問ではない。</p></section>`;
  const back = '<a class="btn" href="#">大問の一覧へ</a>';
  const start = () => `<section class="ex-start box"><h2>${E.title}</h2><p class="lead">${units(E).join('、')}から出る。</p>
      <ul class="ex-meta"><li><b>${Q.length}</b>問</li><li><b>${E.min}</b>分</li><li><b>${FULL}</b>点満点</li></ul>
      <ul class="ex-rule"><li>はじめると時計が動く。とちゅうで止められない。</li><li>正解と解説は、採点したあとに出る。</li><li>時間がくると、そこまでの解答で採点する。</li></ul>
      <div class="ex-go"><button type="button" class="btn main" data-start>はじめる</button>${back}</div>${best() == null ? '' : `<p class="ex-best">これまでの最高　${best()} / ${FULL}点</p>`}
      <p class="ex-org">ドパ地理のオリジナル問題。大学入試センターの過去問ではない。</p></section>`;
  const result = () => { const s = used(), n = Q.filter((q, i) => right(i)).length; return `<section class="ex-res box" id="res" tabindex="-1"><h2>結果</h2><p class="ex-score"><b>${score()}</b>/ ${FULL}点${S.up ? '<em>最高記録</em>' : ''}</p>
      <p class="lead">${Q.length}問中${n}問正解。かかった時間は${Math.floor(s / 60)}分${s % 60}秒。${S.over ? '時間になったので、そこまでの解答で採点した。' : ''}</p>
      <div class="ex-go"><button type="button" class="btn main" data-again>もう一度</button>${back}</div></section>`; };
  const sheet = () => `<aside class="ex-sheet box" aria-label="解答用紙"><h3>${S.end ? '採点' : '解答用紙'}</h3><ol>${Q.map((q, i) =>
      `<li data-i="${i}"><button type="button" class="n" data-to="${i}" aria-label="問${i + 1}へ"><span>${i + 1}</span><b></b></button><span class="ms">${Array.from({ length: count(q.opts) }, (_, k) => `<button type="button" class="m" data-q="${i}" data-n="${k + 1}"${S.end ? ' disabled' : ''} aria-label="問${i + 1}に${k + 1}と答える">${k + 1}</button>`).join('')}</span></li>`).join('')}</ol>
      ${S.end ? '' : '<div class="ex-end"><p id="left"></p><button type="button" class="btn main" data-end>採点する</button></div>'}</aside>`;
  function render() {
    clearInterval(clock); sure = false; document.body.classList.toggle('testing', !!S && !S.end); document.title = `${E ? E.title + ' | ' : ''}テスト問題 | ドパ地理`;
    if (!S) { root.innerHTML = E ? start() : list(); stat.innerHTML = ''; return; }
    root.innerHTML = `<div class="ex-paper">${S.end ? result() : `<header class="ex-h"><h2>${E.title}</h2><p>${E.lead}<small>配点　${FULL}点</small></p></header>`}
      ${Q.map((q, i) => `<section class="ex-q box" id="q${i + 1}" aria-labelledby="t${i + 1}"><h3 id="t${i + 1}">問${i + 1}<small>${q.pt}点${S.end ? '　' + q.unit : ''}</small></h3><p class="ex-text">${q.text}</p>${q.figs.map(figure).join('')}${q.talk ? talk(q.talk) : ''}${q.notes ? notes(q.notes) : ''}${options(q, i)}${S.end ? why(q, i) : ''}</section>`).join('')}</div>${sheet()}`;
    drawMaps(); marks();
    if (S.end) stat.innerHTML = `<span><b>${score()}</b> / ${FULL}点</span>`; else { stat.innerHTML = '<span class="time">残り<b></b></span><span class="cnt"></span>'; tick(); clock = setInterval(tick, 250); }
  }
  /* 選んだ番号を、選択肢と解答用紙の両方に出す */
  function marks() {
    $$('.ex-o:not(.head)', root).forEach(l => l.classList.toggle('on', $('input', l).checked));
    $$('.ex-sheet li', root).forEach(li => {
      const i = +li.dataset.i, a = S.ans[i]; li.classList.toggle('did', a != null); $('.n b', li).textContent = a ? M[a - 1] : ''; if (S.end) li.classList.add(right(i) ? 'o' : 'x');
      $$('.m', li).forEach(b => { const n = +b.dataset.n; b.classList.toggle('on', a === n); b.setAttribute('aria-pressed', a === n); b.classList.toggle('good', !!S.end && n === Q[i].ans); b.classList.toggle('bad', !!S.end && a === n && !right(i)); });
    });
    if (S.end) return;
    const left = blanks(), end = $('[data-end]', root); sure = false; end.textContent = '採点する'; $('#left').textContent = left ? `あと${left}問` : '全部うまった';
    const c = $('.cnt', stat); if (c) c.innerHTML = `解答<b>${Q.length - left}</b>/ ${Q.length}`;
  }
  function tick() {
    const left = LIMIT - used(), t = $('.time', stat); if (left <= 0) return finish(true);
    const s = mmss(left), b = $('b', t); if (b.textContent === s) return; b.textContent = s; t.classList.toggle('low', left <= 60); if (left === 60) say.textContent = '残り1分';
    const c = $('.cnt', stat); if (!c.textContent) marks();
  }
  function answer(i, n) { if (!S || S.end) return; S.ans[i] = n; save(); const r = $(`input[name=q${i}][value="${n}"]`, root); if (r) r.checked = true; marks(); }
  function finish(over) {
    S.end = over ? S.t0 + LIMIT * 1000 : Date.now(); S.over = !!over; const p = score(), b = best(); S.up = p > 0 && (b == null || p > +b); if (b == null || p > +b) store.set(KEY + '-best', p); save();
    render(); scrollTo(0, 0); const r = $('#res'); r.focus({ preventScroll: true }); say.textContent = `採点した。${FULL}点満点中${p}点`;
  }
  /* 住所の # で、一覧と大問を切りかえる */
  function route() {
    E = ALL.find(e => '#' + e.id === location.hash) || null; Q = E ? E.qs : []; KEY = E ? keyOf(E) : ''; LIMIT = E ? E.min * 60 : 0; FULL = E ? full(E) : 0; S = E ? load(E) : null;
    if (S && !S.end && used() >= LIMIT) finish(true); else render();
    scrollTo(0, 0);
  }
  const calmly = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

  root.addEventListener('change', e => { const r = e.target; if (r.type === 'radio') answer(+r.name.slice(1), +r.value); });
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if ('start' in d) { S = { t0: Date.now(), ans: Q.map(() => null), end: null }; save(); render(); scrollTo(0, 0); }
    else if ('again' in d) { S = null; store.set(KEY, 'null'); render(); scrollTo(0, 0); }
    else if (d.to) $('#q' + (+d.to + 1)).scrollIntoView({ behavior: calmly(), block: 'start' });
    else if (d.q) answer(+d.q, +d.n);
    else if ('end' in d) {
      const n = blanks(); if (!n || sure) return finish(false);
      sure = true; b.textContent = 'このまま採点する'; $('#left').textContent = say.textContent = `${n}問があいている`;       // 1回目は知らせるだけ
    }
  });
  phone.addEventListener('change', () => { if (S) { const y = scrollY; render(); scrollTo(0, y); } });
  addEventListener('hashchange', route); route();
})();
