/* ドパ地理模試（exam.html）。問題は exam-content.js、図は exam-figs.js
 * #なしで大問の一覧、#pacific などで1つの大問、#answers で30問の解答と解説の一覧（#answers/river/3 で大問3の問3へ）
 * 制限時間はない。解いている間は正解を出さず、最後にまとめて採点する。途中の解答は大問ごとにブラウザに覚えておくので、読み直しても続きから解ける */
(function () {
  'use strict';
  const { $, $$, fmt, store } = window.CHIRI, FIG = window.examFig, ALL = window.EXAMS;
  const root = $('#exam'), stat = $('#stat'), say = $('#say'), phone = matchMedia('(max-width: 760px)'), M = '①②③④⑤⑥⑦⑧';
  const keyOf = e => 'chiri-exam-' + e.id, full = e => e.qs.reduce((a, q) => a + q.pt, 0), count = o => Array.isArray(o) ? o.length : o.num || (o.rows || o.figs || o.bars).length, units = e => [...new Set(e.qs.map(q => q.unit))];
  /* 覚えた解答。{ ans [番号か null], end 採点した時刻（まだなら null） } */
  const load = e => { let s = null; try { s = JSON.parse(store.get(keyOf(e)) || 'null'); } catch (x) { /* こわれていたら、はじめから */ } return s && Array.isArray(s.ans) && s.ans.length === e.qs.length ? s : null; };
  const topOf = e => { const b = store.get(keyOf(e) + '-best'); return b == null ? null : Math.min(+b, full(e)); };      // 最高点。前の配点で取った点は、いまの満点までにする
  /* 前回の点。S.prev は、いま出ている結果の1つ前の点。-last は、いちばん新しい採点の点 */
  const lastOf = e => { const b = store.get(keyOf(e) + '-last'), s = load(e); return b != null ? Math.min(+b, full(e)) : s && s.end ? e.qs.reduce((a, q, i) => a + (s.ans[i] === q.ans ? q.pt : 0), 0) : null; };
  const SUM = ALL.reduce((a, e) => a + full(e), 0), sumOf = () => ALL.reduce((a, e) => a + (topOf(e) || 0), 0);
  const fresh = e => ({ ans: e.qs.map(() => null), end: null });
  let E = null, Q = [], KEY = '', FULL = 0, S = null, sure = false, all = false;      // all は、解答と解説の一覧を出しているか
  const save = () => store.set(KEY, JSON.stringify(S)), best = () => topOf(E);
  const right = i => S.ans[i] === Q[i].ans, score = () => Q.reduce((a, q, i) => a + (right(i) ? q.pt : 0), 0), blanks = () => S.ans.filter(a => a == null).length;

  /* ==== 問題の部品 ==== */
  const figure = f => `<figure class="ex-fig"><figcaption>${f.cap}</figcaption>${FIG[f.type](f, f)}${f.src ? `<p class="src">${f.src}</p>` : ''}</figure>`;
  const talk = L => `<div class="ex-talk">${L.map(([n, s]) => `<p><b>${n}</b><span>${s}</span></p>`).join('')}</div>`, notes = L => `<dl class="ex-notes">${L.map(([k, s]) => `<div><dt>${k}</dt><dd>${s}</dd></div>`).join('')}</dl>`;
  /* 地図は、枠ができてから描く。境界の種類は答えになるので、三角の印をはずして1色の線にする */
  const PL = window.PLATES, EDGE = { q: PL.zones.q, list: PL.lines.map(l => ({ t: 'edge', a: l.a, b: l.b, s: 0, d: l.d })), colors: { edge: '#ffd35c' } };
  const TALL = 186.1;      // geomap.js の地図の、北のはしから南のはしまでの高さ（経度の度で数えたもの）
  function drawMaps(qs) {
    const L = qs.flatMap(q => q.figs).filter(f => f.type === 'map' || f.type === 'quake');
    $$('.ex-map', root).forEach((el, i) => {
      /* view は [中心の経度, 緯度, 必ず入れる横の幅, 必ず入れる高さ]。どの形の枠でも、両方が入る倍率にする */
      const f = L[i], [lon, lat, span, tall = 0] = f.view, k = el.clientHeight / el.clientWidth, m = new window.GeoMap(el, { interactive: false, four: true, center: [lon, lat], zoom: 1 / Math.max(span, tall / k) / Math.max(1 / 360, k / TALL), lines: f.plates ? EDGE : null });
      m.show('grid', !!f.grid); if (f.border) m.show('border', true);
      if (f.type === 'quake') { m.setSymbols(window.ENV_STATS.quakes.map(q => ({ lon: q[0], lat: q[1], color: f.keys[q[2] < f.cut[0] ? 0 : q[2] < f.cut[1] ? 1 : 2][1], size: q[3] >= 7 ? .8 : .52, name: '', info: '', quiet: true })).sort((a, b) => b.size - a.size)); return; }
      m.setMarkers(f.pins.map(([label, lon, lat]) => ({ id: label, lon, lat, label, color: '#ffffff' })));
    });
  }
  /* 選択肢。文、組合せの表、図、帯、番号だけの5つの形。still は解答と解説の一覧用で、押せない形にして正解だけに印をつける */
  function options(q, i, still) {
    const o = q.opts, n = count(o), on = k => !still && S.ans[i] === k, done = still || !!S.end, kind = Array.isArray(o) ? 'text' : o.num ? 'nums' : o.figs ? 'pics' : o.bars ? 'strips' : 'comb';
    const cls = k => (on(k) ? ' on' : '') + (done && k === q.ans ? ' good' : done && on(k) ? ' bad' : '');
    const row = (k, body) => still ? `<div class="ex-o still${cls(k)}"><i class="m">${k}</i>${body}</div>` : `<label class="ex-o${cls(k)}"><input type="radio" name="q${i}" value="${k}"${on(k) ? ' checked' : ''}${done ? ' disabled' : ''}${kind === 'nums' ? ` aria-label="${k}"` : ''}><i class="m">${k}</i>${body}</label>`;
    const inner = { text: k => `<span>${o[k]}</span>`, nums: () => '', pics: k => `<span class="f">${FIG[o.figs[k].type](o.figs[k], o)}</span>`, strips: k => `<span class="s">${FIG.strip(o.bars[k][0], o.keys, o.low)}<small>${o.bars[k][1]}</small></span>`, comb: k => o.rows[k].map(c => `<span>${c}</span>`).join('') }[kind];
    const body = Array.from({ length: n }, (_, k) => row(k + 1, inner(k))).join(''), head = o.head ? `<div class="ex-o head" aria-hidden="true"><i class="m"></i>${o.head.map(h => `<b>${h}</b>`).join('')}</div>` : '';
    const box = `<div class="ex-opts ${kind}" role="${still ? 'group' : 'radiogroup'}" aria-label="問${i + 1}の選択肢${o.head ? `（${o.head.join('、')}の順）` : ''}"${o.head ? ` style="--n:${o.head.length}"` : ''}>${head}${body}</div>${o.bars ? FIG.keyList(o.keys, '%') : ''}`;
    return o.cap ? `<figure class="ex-fig"><figcaption>${o.cap}</figcaption>${box}<p class="src">${o.src}</p></figure>` : box;
  }
  const reason = q => `<p>${fmt(q.why.key)}</p>
    <dl>${q.why.rows.map(([k, n, s]) => `<div><dt>${k}</dt><dd><b>${n}</b>${fmt(s)}</dd></div>`).join('')}</dl><a class="btn" href="${q.why.go[0]}">${q.why.go[1]}</a>`;
  const why = (q, i) => `<div class="ex-why"><h4><b class="${right(i) ? 'o' : 'x'}">${right(i) ? '正解' : S.ans[i] == null ? '未解答' : '不正解'}</b>正しい答えは${M[q.ans - 1]}${S.ans[i] && !right(i) ? `（選んだのは${M[S.ans[i] - 1]}）` : ''}</h4>${reason(q)}</div>`;
  const body = (q, i, still) => `<p class="ex-text">${q.text}</p>${q.figs.map(figure).join('')}${q.talk ? talk(q.talk) : ''}${q.notes ? notes(q.notes) : ''}${options(q, i, still)}`;

  /* ==== 画面 ==== */
  /* 一覧の1枚。途中なら残りの問題の数、採点したことがあれば最高点を出す */
  function card(e, i) {
    const s = load(e), b = topOf(e), did = s && !s.end ? s.ans.filter(a => a != null).length : 0;
    return `<a class="ex-card box" href="#${e.id}"><small>第${i + 1}問</small><h3>${e.title}</h3><p>${units(e).join('、')}</p><p class="st">${did ? `<b>途中</b>あと${e.qs.length - did}問` : b != null ? `<b>最高${b}点</b>${lastOf(e) != null ? `前回${lastOf(e)}点　` : ''}${full(e)}点満点` : `${e.qs.length}問　${full(e)}点`}</p></a>`;
  }
  /* 6つの大問の合計。大問ごとの最高点を足す。cur は、いま採点した大問 */
  function total(cur) {
    const rest = ALL.filter(e => topOf(e) == null).length;
    return `<section class="ex-sum" aria-label="6つの大問の合計"><h3>合計<small>大問ごとの最高点を足した点</small></h3><p class="ex-tot"><b>${sumOf()}</b>/ ${SUM}点</p>
      <ol>${ALL.map((e, i) => { const b = topOf(e); return `<li${e === cur ? ' class="cur"' : ''}><a href="#${e.id}" aria-label="第${i + 1}問 ${e.title}、${b == null ? 'まだ解いていない' : `最高${b}点`}"><i><u style="--v:${(b || 0) / full(e)}"></u></i><span>第${i + 1}問</span><b>${b == null ? '–' : b}</b></a></li>`; }).join('')}</ol><p class="ex-rest">${rest ? `あと${rest}つで、6つ全部の点がそろう` : sumOf() === SUM ? '6つすべて満点' : '6つすべて採点ずみ'}</p></section>`;
  }
  const list = () => `<section class="ex-list"><h2>ドパ地理模試</h2><p class="lead">地図とグラフを読み取って答える、本番を想定した大問。6つで100点満点、時間の制限はない。</p>${ALL.some(e => topOf(e) != null) ? `<div class="box ex-all6">${total()}</div>` : ''}<div class="ex-cards">${ALL.map(card).join('')}</div>
      <div class="ex-go"><a class="btn" href="#answers">解答と解説の一覧</a></div><p class="ex-org">どれもドパ地理のオリジナル問題。大学入試センターの過去問ではない。</p></section>`;
  const back = '<a class="btn" href="#">大問の一覧へ</a>';
  /* 解答と解説の一覧。上の表で正解を見わたし、押すとその問題へ行く */
  const answers = () => `<section class="ex-all"><h2>解答と解説</h2><p class="lead">6つの大問、30問の正解と解説。答えが見えるので、解いたあとに使う。</p>
      <div class="ex-idx box">${ALL.map((e, n) => `<div class="r"><h3><small>第${n + 1}問</small>${e.title}</h3>${e.qs.map((q, i) => `<a href="#answers/${e.id}/${i + 1}" aria-label="第${n + 1}問の問${i + 1}、正解は${q.ans}"><small>問${i + 1}</small><b>${M[q.ans - 1]}</b><span>${q.unit}</span></a>`).join('')}</div>`).join('')}</div><div class="ex-go">${back}</div>
      ${ALL.map((e, n) => `<header class="ex-h"><h2><small>第${n + 1}問</small>${e.title}</h2><p>${e.lead}</p></header>${e.qs.map((q, i) => `<section class="ex-q box" id="a-${e.id}-${i + 1}"><h3>第${n + 1}問　問${i + 1}<small>${q.pt}点　${q.unit}</small></h3><div>${body(q, i, true)}</div><div class="ex-why"><h4>正解は${M[q.ans - 1]}</h4>${reason(q)}</div></section>`).join('')}`).join('')}<div class="ex-go">${back}</div></section>`;
  /* 採点の結果。上の面に、問1からの○×、点、ひとこと。その下に、前回と最高、6つの合計 */
  const OX = { o: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.2" pathLength="1"/></svg>', x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17" pathLength="1"/></svg>' };
  function result() {
    const p = score(), hit = Q.filter((q, i) => right(i)).length, up = S.prev != null && p > S.prev;
    return `<section class="ex-res box gm" id="res" tabindex="-1"><div class="gm-place" id="win"><h3 role="heading" aria-level="2">結果</h3>
        <ol class="ex-ox">${Q.map((q, i) => { const o = right(i) ? 'o' : 'x'; return `<li class="${o}" aria-label="問${i + 1}、${o === 'o' ? '正解' : '不正解'}">${OX[o]}<small aria-hidden="true">問${i + 1}</small></li>`; }).join('')}</ol>
        <p><b>${p}</b><small>点</small><span>/</span><i>${FULL}</i><small>点</small></p></div>
      <dl class="ex-was"><div><dt>正解数</dt><dd>${hit}<small>/ ${Q.length}問</small></dd></div><div><dt>前回</dt><dd>${S.prev != null ? `${S.prev}<small>点</small>` : `<small>${S.prev === null ? 'はじめて' : '記録なし'}</small>`}${up ? `<em>${p - S.prev}点アップ</em>` : ''}</dd></div><div><dt>最高</dt><dd>${best()}<small>点</small>${S.top ? '<em>更新</em>' : ''}</dd></div></dl>
      ${total(E)}<div class="ex-go"><button type="button" class="btn main" data-again>もう一度</button>${back}</div></section>`;
  }
  /* 採点した直後だけ、○×を1つずつ書きこみながら点を足し、最後に合計を伸ばす。動きをへらす設定のときと、あとで開き直したときは、動かさずに出す */
  const C = window.CHEER, wait = ms => new Promise(r => setTimeout(r, ms));
  async function show(live, was) {
    const el = $('#win'), num = $('p > b', el), p = score(), x = { p, full: FULL, hit: Q.filter((q, i) => right(i)).length, n: Q.length, top: !!S.top, up: S.prev != null && p > S.prev }; if (!C) return; C.dress(el);
    if (!live) { C.exam(el, num, x, true); return; }
    const L = $$('.ex-ox li', el), bar = $('.ex-sum .cur u', root), tot = $('.ex-tot b', root), end = +tot.textContent, v = bar.style.getPropertyValue('--v'), from = was / FULL; let n = 0;
    root.classList.add('wait'); L.forEach(li => li.classList.add('yet')); num.textContent = 0;      // wait の間は、点がわかる所を隠しておく（exam.css）
    bar.style.transition = 'none'; bar.style.setProperty('--v', from); bar.offsetWidth; bar.style.transition = ''; tot.textContent = end - (best() - was);
    await wait(450);
    for (let i = 0; i < L.length; i++) { if (!el.isConnected) return; L[i].classList.remove('yet'); if (right(i)) { n += Q[i].pt; num.textContent = n; num.animate([{ transform: 'scale(1.3)' }, { transform: 'none' }], 220); } await wait(330); }
    await wait(260); if (!el.isConnected) return; C.exam(el, num, x, false); root.classList.remove('wait');
    await wait(900); if (!el.isConnected || best() === was) return; bar.style.setProperty('--v', v); $('.ex-sum', root).classList.add('up');
    const a = end - (best() - was), t0 = performance.now(), step = t => { if (!tot.isConnected) return; const f = Math.max(0, Math.min(1, (t - t0) / 800)); tot.textContent = Math.round(a + (end - a) * (1 - (1 - f) ** 3)); if (f < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
  }
  const sheet = () => `<aside class="ex-sheet box" aria-label="解答用紙"><h3>${S.end ? '採点' : '解答用紙'}</h3><ol>${Q.map((q, i) =>
      `<li data-i="${i}"><button type="button" class="n" data-to="${i}" aria-label="問${i + 1}へ"><span>${i + 1}</span><b></b></button><span class="ms">${Array.from({ length: count(q.opts) }, (_, k) => `<button type="button" class="m" data-q="${i}" data-n="${k + 1}"${S.end ? ' disabled' : ''} aria-label="問${i + 1}に${k + 1}と答える">${k + 1}</button>`).join('')}</span></li>`).join('')}</ol>
      ${S.end ? '' : '<div class="ex-end"><p id="left"></p><button type="button" class="btn main" data-end>採点する</button></div>'}</aside>`;
  function render(live) {
    sure = false; stat.innerHTML = ''; root.classList.remove('wait'); document.title = `${all ? '解答と解説 | ' : E ? E.title + ' | ' : ''}ドパ地理模試`;
    if (all) { root.innerHTML = answers(); drawMaps(ALL.flatMap(e => e.qs)); return; }
    if (!E) { root.innerHTML = list(); return; }
    root.innerHTML = `<div class="ex-paper">${S.end ? result() : `<header class="ex-h"><h2>${E.title}</h2><p>${E.lead}<small>配点　${FULL}点。正解と解説は、採点したあとに出る。</small></p><div class="ex-go">${back}</div></header>`}
      ${Q.map((q, i) => `<section class="ex-q box" id="q${i + 1}" aria-labelledby="t${i + 1}"><h3 id="t${i + 1}">問${i + 1}<small>${q.pt}点${S.end ? '　' + q.unit : ''}</small></h3>${body(q, i)}${S.end ? why(q, i) : ''}</section>`).join('')}</div>${sheet()}`;
    drawMaps(Q); marks(); if (S.end && !live) show(false);
    if (S.end) stat.innerHTML = `<span><b>${score()}</b> / ${FULL}点</span>`;
  }
  /* 選んだ番号を、選択肢と解答用紙の両方に出す */
  function marks() {
    $$('.ex-o:not(.head)', root).forEach(l => l.classList.toggle('on', $('input', l).checked));
    $$('.ex-sheet li', root).forEach(li => {
      const i = +li.dataset.i, a = S.ans[i]; li.classList.toggle('did', a != null); $('.n b', li).textContent = a ? M[a - 1] : ''; if (S.end) li.classList.add(right(i) ? 'o' : 'x');
      $$('.m', li).forEach(b => { const n = +b.dataset.n; b.classList.toggle('on', a === n); b.setAttribute('aria-pressed', a === n); b.classList.toggle('good', !!S.end && n === Q[i].ans); b.classList.toggle('bad', !!S.end && a === n && !right(i)); });
    });
    if (S.end) return;
    const left = blanks(), end = $('[data-end]', root); sure = false; end.textContent = '採点する'; $('#left').textContent = left ? `あと${left}問` : '全部埋まった';
    stat.innerHTML = `<span>解答<b>${Q.length - left}</b>/ ${Q.length}</span>`;
  }
  function answer(i, n) { if (!S || S.end) return; if (S.ans.every(a => a == null)) window.STATS.log('exam_start'); S.ans[i] = n; save(); const r = $(`input[name=q${i}][value="${n}"]`, root); if (r) r.checked = true; marks(); }
  function finish() {
    window.STATS.log('exam_done');
    S.prev = lastOf(E); S.end = Date.now(); const p = score(), b = best(), still = matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden; S.top = b != null && p > b;
    if (S.prev == null && b != null) delete S.prev;      // 前回の点を残していなかったころに解いた人。「はじめて」とは出さない
    if (b == null || p > b) store.set(KEY + '-best', p); store.set(KEY + '-last', p); save(); render(!still); if (!still) show(true, b || 0); scrollTo(0, 0); const r = $('#res'); r.focus({ preventScroll: true }); say.textContent = `採点した。${FULL}点満点中${p}点。6つの合計は${sumOf()}点`;
  }
  /* 住所の # で、大問の一覧、大問、解答と解説の一覧を切りかえる */
  function route() {
    const [id, e, n] = location.hash.slice(1).split('/'), was = all; all = id === 'answers';
    E = all ? null : ALL.find(x => x.id === id) || null; Q = E ? E.qs : []; KEY = E ? keyOf(E) : ''; FULL = E ? full(E) : 0; S = E ? load(E) || fresh(E) : null;
    if (!all || !was) render();
    const to = all && document.getElementById(`a-${e}-${n}`); if (to) to.scrollIntoView(); else scrollTo(0, 0);
  }
  const calmly = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  /* 結果を送る。問1からの正誤と点だけで、答えは入れない。6つの大問を全部採点していれば、合計もそえる */
  function share(b) {
    const p = score(), done = ALL.every(e => topOf(e) != null);
    window.CHIRI.share(b, `ドパ地理模試　第${ALL.indexOf(E) + 1}問「${E.title}」\n${Q.map((q, i) => right(i) ? '🟩' : '🟥').join('')}　${p === FULL ? `満点！（${FULL}点）` : `${p} / ${FULL}点`}${done ? `\n6つの大問の合計　${sumOf()} / ${SUM}点` : ''}`, '#' + E.id);
  }

  root.addEventListener('change', e => { const r = e.target; if (r.type === 'radio') answer(+r.name.slice(1), +r.value); });
  root.addEventListener('click', e => {
    const go = all && e.target.closest('.ex-why .btn'); if (go) return history.replaceState(null, '', '#answers/' + go.closest('.ex-q').id.slice(2).replace('-', '/'));      // 単元から「戻る」で、同じ問題に戻れるように
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if ('again' in d) { store.set(KEY + '-last', score()); S = fresh(E); store.set(KEY, 'null'); render(); scrollTo(0, 0); }
    else if ('share' in d) share(b);
    else if (d.to) $('#q' + (+d.to + 1)).scrollIntoView({ behavior: calmly(), block: 'start' });
    else if (d.q) answer(+d.q, +d.n);
    else if ('end' in d) {
      const n = blanks(); if (!n || sure) return finish();
      sure = true; b.textContent = 'このまま採点する'; $('#left').textContent = say.textContent = `${n}問が空いている`;       // 1回目は知らせるだけ
    }
  });
  phone.addEventListener('change', () => { if (S || all) { const y = scrollY; render(); scrollTo(0, y); } });
  history.scrollRestoration = 'manual';      // 見せる位置は、いつも route が決める
  addEventListener('hashchange', route); route();
})();
