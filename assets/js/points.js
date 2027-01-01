/* 重要ポイントの明かりと1問、進みぐあい。10単元のページだけで、common.js の次に読む。
 *   1問         問題は各単元の *-content.js の、重要ポイント1つずつの ask = { q 問い, a 答え, ng [ちがう選択肢3つ], see 答えが書いてある所（text の中の、ひと続きの文。[[ ]] は書かない） }。
 *               see は、2か所に分かれるときは配列で書く。fig（なくてもよい）を書くと、問いの下に図を出す。図は、各ページが POINTS.fig = (fig, 解いたか) => HTML でわたす（いまは気候区分の雨温図だけ）
 *               まちがえたら、その選択肢だけを消して、see の文を見せ、説明の同じ所に色をつける。正解するまで、何度でも選べる
 *   明かり      正解した重要ポイントに、金色の明かりがともる。1度ついたら消えない
 *   進みぐあい  「まずこの◯つ」「重要ポイント」「クイズの重要」の3段。「まずこの◯つ」と重要ポイントのいちばん下、クイズの画面に出す
 * 数えるのは、正解した問題だけ。開いただけ、読んだだけでは数えない（読んだかどうかは、わからないため。2027-01-01、本人の決定）
 * 保存するもの（この端末の localStorage）：chiri-<単元>-ok 正解した問題（重要ポイントは題名、クイズは問題の id）、chiri-way 単元ごとの [正解した数, 全部の数]（ホームの「単元を選択」が使う） */
window.POINTS = (function () {
  'use strict';
  const { $, $$, shuffle, store, fmt, soft, dressKeys, path, seeks } = window.CHIRI, UNIT = document.body.dataset.unit, KEY = `chiri-${UNIT}-ok`, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const json = (k, d) => { try { return JSON.parse(store.get(k)) || d; } catch (e) { return d; } };

  /* ==== 正解した問題 ==== */
  let ok = new Set(json(KEY, [])), quiz = { first: [], core: [] };      // quiz は、まとめのクイズと「重要」の問題の id。quiz.js が know でわたす
  const has = id => ok.has(id), count = L => L.filter(has).length, titles = p => p.list.map(([t]) => t.title), points = () => path().flatMap(titles), left = p => titles(p).some(x => !has(x));
  const know = q => { quiz = q; };
  function add(id) {
    if (has(id)) return; ok = new Set([...json(KEY, []), ...ok, id]); store.set(KEY, JSON.stringify([...ok]));      // ほかの窓で解いた分も残す
    const A = [...new Set([...quiz.first, ...points(), ...quiz.core])], W = json('chiri-way', {}); W[UNIT] = [count(A), A.length]; store.set('chiri-way', JSON.stringify(W)); refresh();      // 「まずこの◯つ」と「重要」の両方に出る問題は、1つと数える
  }

  /* 題名を直した重要ポイントには、項目に was: '前の題名' を書く（2回目からは、古い順の配列）。明かりは題名で覚えているので、書かないと、前に正解した人の明かりが消える。
   * 前の題名で正解していたら、今の題名にも明かりをつける。common.js の tourPath が、項目の一覧を受け取ったときに呼ぶ */
  const carry = () => path().forEach(p => p.list.forEach(([t]) => { if (t.was && [].concat(t.was).some(has)) ok.add(t.title); }));

  const lamp = id => `<b class="lamp${has(id) ? ' on" role="img" aria-label="正解済み' : ''}"></b>`;

  /* ==== 進みぐあい ====
   * at は、いまいる所（#start まずこの◯つ、#quiz クイズ、ほかは重要ポイントの画面の番地）。「次はここ」は、多くても1つ。
   * いまの画面に、まだ解いていない重要ポイントがあるときは、上の一覧の「ここから」にまかせて、どこにも付けない */
  function way(at) {
    const P = path(), i = P.findIndex(p => p.href === at), turn = i < 0 ? P : P.slice(i).concat(P.slice(0, i)), go = turn.find(left) || turn[0], pts = points(), rest = L => count(L) < L.length;
    const order = at === '#quiz' ? [['first', quiz.first], ['pt', pts]] : [['pt', pts], ['core', quiz.core], ['first', quiz.first]], now = i >= 0 && left(P[i]) ? '' : (order.find(x => rest(x[1])) || [''])[0];
    const num = L => `<span class="prog-n"><b>${count(L)}</b> / ${L.length}</span>`, bar = L => `<i class="prog-b" style="--p:${Math.round(count(L) / L.length * 100)}%"></i>`;
    const row = (k, name, href, seek, L) => `<a class="prog-r${now === k ? ' now' : ''}${rest(L) ? '' : ' all'}" href="${href}"${seek == null ? '' : ` data-seek="${seek}"`}><span class="prog-t"><b>${name}</b>${now === k ? '<em>次はここ</em>' : ''}</span>${num(L)}${bar(L)}</a>`;
    const unit = (window.UNITS || []).find(u => u.href === UNIT + '.html'), all = ![quiz.first, pts, quiz.core].some(rest);
    return `<nav class="prog" aria-label="進み具合"><h3>${unit ? unit.title + 'の' : ''}進み具合${all ? '<em>全部クリア</em>' : ''}</h3>
      ${quiz.first.length ? row('first', $('.tabs a[href="#start"]').textContent.trim(), '#start/quiz', null, quiz.first) : ''}${row('pt', '重要ポイント', go.href, seeks(go), pts)}
      ${P.length > 1 ? `<div class="prog-s">${P.map(p => `<a href="${p.href}" data-seek="${seeks(p)}"${left(p) ? '' : ' class="all"'}${p.href === at ? ' aria-current="true"' : ''}>${p.name}<small>${count(titles(p))} / ${p.list.length}</small></a>`).join('')}</div>` : ''}
      ${quiz.core.length ? row('core', 'クイズ「重要」', '#quiz/core', null, quiz.core) : ''}</nav>`;
  }

  /* ==== 重要ポイントの面 ==== */
  let shown = [];      // いま一覧に出ている重要ポイントの題名
  const TITLE = window.GAL && window.GAL.on ? '<em>ココ</em>だいじ' : '<em>重要</em>ポイント';      // ギャルモードのほかの所は、gal.js が「ココだいじ」にかえる
  const head = L => {
    shown = L.map(([t]) => t.title); const n = count(shown), N = shown.length;
    return `<h3>${TITLE}</h3><p class="kp-n"><b>${n}</b> / ${N}</p><p class="kp-s">${n < N ? 'ここが、最も大事。1つ読むごとに、クイズを1問。' : 'この画面の明かりが、全部ついた。'}</p>`;
  };
  /* 正解したあと、出ている明かりと数を直す */
  function refresh() {
    $$('.kp').forEach(p => {
      const h = $('.kp-h', p); h.innerHTML = head(shown.map(title => [{ title }])); $('.kp-way', p).innerHTML = way(p.dataset.at);
      $$('.tour h4 button', p).forEach(b => { $('.lamp', b).outerHTML = lamp($('span', b).textContent); });
    });
    const w = $('.st-way'); if (w) w.innerHTML = way('#start');
  }

  /* ==== 1問 ==== */
  let cur = null, run = 0;      // cur は、いま開いている重要ポイントの問題。run は、1回で正解した数（続けて何問か）
  const open = t => cur && cur.t === t ? cur : (cur = { t, opts: shuffle([t.ask.a, ...t.ask.ng]), bad: [], done: false });
  /* 説明を、答えが書いてある所（see）と、そのほかに分けて、[文, 答えが書いてある所か] をならべる。[[ ]] の途中では切らない */
  function cut({ text: s, ask }) {
    const at = []; let plain = '', from = 0; for (let i = 0; i < s.length; i++) if (s.startsWith('[[', i) || s.startsWith(']]', i)) i++; else { at.push(i); plain += s[i]; }
    const L = []; [].concat(ask.see).map(x => [plain.indexOf(x), x.length]).filter(([a]) => a >= 0).sort((x, y) => x[0] - y[0]).forEach(([a, n]) => {
      let i = at[a], j = at[a + n - 1] + 1; if (s.slice(i - 2, i) === '[[') i -= 2; if (s.slice(j, j + 2) === ']]') j += 2; L.push([s.slice(from, i), false], [s.slice(i, j), true]); from = j;
    });
    return L.concat([[s.slice(from), false]]);
  }
  const mark = s => `<mark>${fmt(s)}</mark>`, text = t => (t.ask && cur && cur.t === t && cur.bad.length && !cur.done ? cut(t) : [[t.text, false]]).map(([s, hit]) => hit ? mark(s) : fmt(s)).join('');
  const reply = s => s.done ? `<p class="ask-r">${lamp(s.t.title)}<b>正解</b>${run > 1 ? `<i class="q-run" style="--c:${window.CHEER.hue(run)}">${run}問連続</i>` : ''}</p>`
    : s.bad.length ? `<p class="ask-r">おしい。説明に、答えが書いてある。</p><p class="ask-s">${cut(s.t).filter(x => x[1]).map(x => mark(x[0])).join('<br>')}</p>` : '';
  /* next は、次へ進む行（common.js の tourNext）。解いたあとに出す。前に解いた所なら、はじめから出す */
  function ask(t, next) {
    if (!t.ask) { cur = null; return `<div class="ask">${next()}</div>`; } const s = open(t); s.next = next;
    return `<div class="ask"><h5>読んだら、1問</h5>${window.SOUND ? window.SOUND.button() : ''}<p class="ask-q">${soft(t.ask.q)}</p>${t.ask.fig && P.fig ? `<div class="ask-f">${P.fig(t.ask.fig, s.done)}</div>` : ''}
      <div class="ask-o">${s.opts.map((o, i) => `<button type="button" class="ask-b${s.done && o === t.ask.a ? ' good' : s.bad.includes(i) ? ' bad' : ''}" data-reply="${i}"${s.done || s.bad.includes(i) ? ' disabled' : ''}>${soft(o)}</button>`).join('')}</div>
      <div aria-live="polite">${reply(s)}</div>${s.done || has(t.title) ? next() : ''}</div>`;
  }

  /* 下にはみ出した分だけ送る。解説の枠が右にある画面では、枠の中だけが動く */
  const showEnd = el => {
    const p = $('#panel'), own = getComputedStyle(p).overflowY === 'auto', d = el.getBoundingClientRect().bottom + 14 - (own ? Math.min(innerHeight, p.getBoundingClientRect().bottom) : innerHeight);
    if (d > 0) (own ? p : window).scrollBy({ top: d, behavior: calm.matches ? 'auto' : 'smooth' });
  };
  function answer(b, at) {
    const s = cur, i = +b.dataset.reply, row = b.closest('.tour'), right = s.opts[i] === s.t.ask.a; if (s.done) return;
    if (right) { run = s.bad.length ? 0 : run + 1; s.done = true; if (!has(s.t.title)) window.STATS.log('point_ok'); add(s.t.title); } else { run = 0; s.bad.push(i); window.CHEER.hush(); }
    $('.tour-t', row).innerHTML = text(s.t); $('.ask', row).outerHTML = ask(s.t, s.next); dressKeys(row);
    const box = $('.ask', row), go = $('.ask-n', box), el = right ? go : $('.ask-s', box); showEnd(el); (right ? go : $('.ask-b:enabled', box)).focus({ preventScroll: true }); if (!right) return;
    const r = $('.ask-b.good', box).getBoundingClientRect(), full = shown.every(has), every = !path().some(left); if (!calm.matches) $('.ask-b.good', box).classList.add('pop');
    window.CHEER.run(Math.max(1, run), { at: at || [r.left + r.width / 2, r.top + r.height / 2], to: $('.ask-r .lamp', box), box, calm: calm.matches, word: full && (every ? ['全部ついた', `重要ポイント ${points().length}、全部クリア`] : ['全部ついた', `この画面の ${shown.length}つ、クリア`]) });
  }
  /* 光は、押した所から出す。キーボードで答えたときは、正解の選択肢から */
  let at = null; addEventListener('pointerdown', e => { at = [e.clientX, e.clientY]; }, true); addEventListener('keydown', () => { at = null; }, true);
  document.addEventListener('click', e => {
    const s = e.target.closest('[data-sound]'), b = e.target.closest('[data-reply]');
    if (s && !s.closest('#quiz')) { const on = window.SOUND.toggle(); $$('[data-sound]').forEach(x => x.setAttribute('aria-pressed', on)); }
    if (b && !b.disabled && cur) answer(b, at);
  });

  const P = { has, count, know, add, carry, lamp, way, head, refresh, text, ask, cut, showEnd, fig: null, get points() { return points(); }, get now() { return cur; } };
  return P;
})();
