/* 10単元に共通の、クイズの枠。範囲・問題の種類・問題数を選ぶ画面、1問ずつの画面、結果の画面を出す。
 * 問題の中身は、各単元の js が window.quiz({ … }) でわたす。もどり値は、画面を描く関数。
 *   key, name         保存に使う名前、見出し
 *   parts             範囲 [[記号, 名前], …]
 *   bank()            問題の一覧 [{ kind 種類, c 答え, part 範囲の記号（空白で区切って2つ以上も可）, x 同じ kind と c を区別する印 }, …]。noWrite は「用語を書く」に出さない印。ほかの値も自由に足せる
 *   w                 「まぜて」で出す割合 { kind: 数 }。term は用語（なければ2）
 *   text              文を読んで答える種類と、書くときの聞き方 { kind: '気候の名前' }。空にすると、選ぶ問題だけに使う。ここにない種類は「図と地図」
 *   say(q)            その文
 *   terms, termPart   用語の表 [[名前, 説明, 分類, 問い], …] と、範囲を返す関数。問いは [[名前, 説明], …] で、表の1行を2つ以上の問題に分けるときや、説明に答えが入っているときに書く
 *   apart             同じ問題の選択肢にならべない用語 [[名前, 名前], …]
 *   writeOnly(名前)   「用語を書く」だけで出す用語
 *   opts(q)           選択肢。押して答える問題（tap）では使わない
 *   title(q) body(q, done) after(q, done, 答え, 答える関数)   問題の文、図、図を描いたあとの仕上げ
 *   数の大きさで塗った地図には、body で window.quiz.scale(…) の色の見方を必ず付ける
 *   qn(q, c) why(q) link(q) see(q)   答えの名前、理由、見直す所の番地と呼び名。一覧表で見直すときは、row(q) に行の名前
 *   notes(q)          「問題と解説」の一覧の「くわしい解説」 [[見出し, 文], …]。文は [[ ]] で赤い字にできる
 *   of(q) rep nofig(q)   同じ一覧で、答えとちがう名前でまとめるときの名前、代表にする問題の種類（なければ最初の問題）、図のない問題の印
 * 番地：#quiz、#quiz/all/範囲の記号/問題の番号（問題と解説の一覧）
 * 保存するもの（この端末の localStorage）：chiri-<key>-best 最高記録、-miss 間違えた問題の印、-quiz 選んだ範囲など */
(function () {
  'use strict';
  const { $, shuffle, store, fmt, dressKeys } = window.CHIRI;
  const MODES = [['mix', 'まぜて', '図、地図、文の問題をまぜて出す。'], ['fig', '図と地図', '図、地図、グラフを見て答える。'], ['word', '用語を選ぶ', '説明を読んで、合う用語や名前を選ぶ。'], ['write', '用語を書く', '説明を読んで、用語や名前を紙に書く。答えを見て、書けたかどうかを自分でつける。']];
  const NUMS = [10, 20, 30], MOST = 30, plain = s => String(s).replace(/\[\[|\]\]/g, ''), eq = (a, b) => String(a) === String(b), calm = matchMedia('(prefers-reduced-motion: reduce)');
  /* 似たもの（near）を2つまで入れて、4つの選択肢をつくる。並びは all の順 */
  const four = (all, c, near) => { const n = shuffle((near || []).filter(x => x !== c && all.includes(x))).filter((x, i, a) => a.indexOf(x) === i).slice(0, 2), o = n.concat(shuffle(all.filter(x => x !== c && !n.includes(x)))).slice(0, 3).concat(c); return all.filter(x => o.includes(x)); };

  window.quiz = u => {
    const el = $('#quiz'), text = Object.assign({ term: '用語' }, u.text), ids = u.parts.map(p => p[0]), key = n => `chiri-${u.key}-${n}`;
    const read = (n, d) => { try { return JSON.parse(store.get(key(n))) || d; } catch (e) { return d; } }, save = (n, v) => store.set(key(n), JSON.stringify(v));
    const TERMS = (u.terms || []).flatMap(t => (t[3] || [[t[0], t[1]]]).map(([n, s]) => ({ n, s: plain(s), t, part: u.termPart(t, n) }))), names = TERMS.map(t => t.n), term = n => TERMS.find(t => t.n === n);
    const far = n => (u.apart || []).filter(L => L.includes(n)).flat().filter(x => x !== n);

    /* 問題の一覧。文の問題は「書く」の形でも入れる */
    let ALL = null;
    const all = () => ALL || (ALL = (L => { const A = L.map(q => Object.assign({ id: [q.kind, q.c].concat(q.x == null ? [] : q.x).join(':') }, q)); return A.filter(q => !q.writeOnly).concat(A.filter(q => text[q.kind] && !q.noWrite).map(q => Object.assign({}, q, { write: true, id: 'w:' + q.id }))); })(
      u.bank().concat(TERMS.map(t => ({ kind: 'term', c: t.n, part: t.part, writeOnly: !!(u.writeOnly && u.writeOnly(t.n)) })))));
    const inMode = (q, m) => m === 'write' ? q.write : !q.write && (m === 'mix' || (m === 'word') === (q.kind in text));
    const inPart = (q, P) => q.part.split(' ').some(p => P.includes(p));

    /* 選んだ範囲など。前に選んだものを、次に開いたときも使う */
    const was = read('quiz', {}), set = { p: ids.filter(p => (was.p || []).includes(p)), m: MODES.some(m => m[0] === was.m) ? was.m : 'mix', n: NUMS.includes(was.n) ? was.n : 10 };
    const parts = () => set.p.length ? set.p : ids, whole = () => !set.p.length || set.p.length === ids.length;
    const pool = () => all().filter(q => inMode(q, set.m) && inPart(q, parts()));
    const missed = () => { const L = read('miss', []); return all().filter(q => L.includes(q.id)); };
    const best = () => +(store.get(key('best')) || 0);

    /* 種類ごとの割合を守って n 問とる（端数は、はじめる所を毎回ずらして配る）。まだ出ていない問題と、ちがう答えの問題を先に */
    const seen = new Set();
    function draw(L, n) {
      const kinds = {}, out = [], used = {}, tok = q => q.tok || [q.c], left = () => shuffle(Object.keys(kinds).filter(k => kinds[k].length)); shuffle(L).forEach(q => { (kinds[q.kind] = kinds[q.kind] || []).push(q); });
      const w = Object.fromEntries(Object.keys(kinds).map(k => [k, set.m === 'mix' || set.m === 'fig' ? u.w[k] || 1 : kinds[k].length]));      // 文だけのときは、問題の数のとおりに
      const take = K => { const cost = q => tok(q).reduce((s, x) => s + (used[x] || 0), 0) * 3 + (seen.has(q.id) ? 2 : 0), q = K.reduce((a, b) => cost(b) < cost(a) ? b : a); K.splice(K.indexOf(q), 1); tok(q).forEach(x => { used[x] = (used[x] || 0) + 1; }); out.push(q); };
      while (out.length < n && left().length) {
        const ks = left(), rest = n - out.length, all = ks.reduce((s, k) => s + w[k], 0); let at = Math.random(), sum = 0;
        ks.forEach(k => { sum += rest * w[k] / all; for (; at < sum; at++) if (kinds[k].length) take(kinds[k]); });
      }
      return shuffle(out).slice(0, n);
    }

    let Z = null;      // いま解いている問題。qs 問題、res 正誤、ans 選んだ答え、open 答えを見たか
    const ready = q0 => { const q = Object.assign({}, q0); if (!q.write && q.kind !== 'tap') q.opts = q.kind === 'term' ? four(names.filter(n => !far(q.c).includes(n)), q.c, TERMS.filter(t => t.t[2] === term(q.c).t[2]).map(t => t.n)) : u.opts(q); return q; };
    function start(L, redo) { if (!L.length) return; Z = { i: 0, res: [], ans: null, open: false, redo, record: !redo && whole() && set.m === 'mix' && set.n === 10, qs: L.map(ready) }; render(); top(); }

    const isTerm = q => q.kind === 'term', qn = (q, c) => isTerm(q) ? c : u.qn(q, c), say = q => isTerm(q) ? term(q.c).s : plain(u.say(q));
    const why = q => isTerm(q) ? plain(term(q.c).t[1]) : u.why(q), href = q => isTerm(q) ? '#list/term' : u.link(q), see = q => isTerm(q) ? '一覧表' : u.see(q), rowOf = q => isTerm(q) ? term(q.c).t[0] : u.row ? u.row(q) : '';
    const title = q => q.write ? `この説明に合う${text[q.kind]}を書く` : isTerm(q) ? 'この説明に合う用語はどれ？' : u.title(q);
    const btn = (k, v, on, name) => `<button type="button" data-set="${k}:${v}" aria-pressed="${on}">${name}</button>`;

    /* ---- はじめの画面 ---- */
    function setup() {
      const L = pool(), n = Math.min(set.n, L.length), M = missed().filter(q => inPart(q, parts())).length, all1 = whole();
      el.innerHTML = `<h2>${u.name}</h2><p class="lead">テストの範囲にしぼって解ける。間違えた所は、最後に見直せる。</p>
        <div class="box q-set">
          <div role="group" aria-label="範囲"><h3>範囲<small>いくつでも選べる</small></h3><div class="q-pick">${btn('p', '', all1, '全部')}${u.parts.map(([p, name]) => btn('p', p, !all1 && set.p.includes(p), name)).join('')}</div></div>
          <div role="group" aria-label="問題の種類"><h3>問題の種類</h3><div class="q-seg">${MODES.map(([m, name]) => btn('m', m, m === set.m, name)).join('')}</div><p>${MODES.find(m => m[0] === set.m)[2]}</p></div>
          <div role="group" aria-label="問題数"><h3>問題数</h3><div class="q-seg n3">${NUMS.map(x => btn('n', x, x === set.n, x + '問')).join('')}</div><p aria-live="polite">${L.length ? `選んだ範囲の問題は、全部で${L.length}問。` : 'この範囲に、この種類の問題はない。範囲か種類を変える。'}</p></div>
        </div>
        <div class="q-go"><button type="button" class="btn main" data-start${n ? '' : ' disabled'}>${n ? n + '問' : ''}はじめる</button>${M ? `<button type="button" class="btn" data-redo>間違えた問題だけ解く（${Math.min(M, MOST)}問）</button>` : ''}<a class="btn" href="#quiz/all/${parts()[0]}">問題と解説の一覧</a></div>
        <p class="q-note">間違えた問題は、この端末に残る。正解すると消える。${best() ? `<br>最高記録　${best()} / 10（範囲「全部」、種類「まぜて」、10問のとき）` : ''}</p>`;
    }

    /* ---- 結果 ---- */
    function result() {
      const N = Z.res.length, ok = Z.res.filter(Boolean).length, miss = Z.qs.slice(0, N).filter((q, i) => !Z.res[i]), rec = Z.record && N === 10 && ok > best(); if (rec) store.set(key('best'), ok);
      const row = q => { const tag = !isTerm(q) && u.tag ? u.tag(q) : '', head = q.p ? q.p.n + '：' : !isTerm(q) && u.head ? u.head(q) : ''; return `<li${tag ? '' : ' class="lf"'}>${tag}<span><b>${head}${qn(q, q.c)}</b><br>${q.p ? q.p.f + '。' : why(q)}${isTerm(q) ? '' : `<br><a href="${noteOf(q)}">くわしい解説</a>`}</span><a class="btn" href="${href(q)}"${rowOf(q) ? ` data-term="${rowOf(q)}"` : ''}>${see(q)}で見直す</a></li>`; };
      const again = `<button type="button" class="btn${miss.length ? '' : ' main'}" data-start>もう一度</button>`;
      el.innerHTML = `<h2>結果</h2><p class="q-score">${ok}<small>/ ${N}問正解${rec ? '　最高記録' : ''}</small></p>
        ${miss.length ? `<ul class="q-miss">${[...new Set(miss.map(row))].join('')}</ul>` : '<p class="lead">全問正解。</p>'}
        <div class="q-go">${miss.length ? `<button type="button" class="btn main" data-again>間違えた${miss.length}問を解き直す</button>` : ''}${pool().length ? again : ''}<button type="button" class="btn" data-setup>範囲を選び直す</button><a class="btn" href="#quiz/all/${parts()[0]}">問題と解説の一覧</a></div>`;
    }

    /* ---- 問題と解説の一覧。1つの範囲ずつ、クイズの全部の問題を、同じ問いの文と図で出す。
     * 答えが同じ問題は1つのまとまりにして、代表の1問を図と解説つきで出し、残りは「似た問題」に折りたたむ。図も解説もない文の問題（用語など）は、最後に表のように並べる ---- */
    const items = p => all().filter(q => inPart(q, [p]) && (!q.write || q.writeOnly)).sort((a, b) => (a.kind in text) - (b.kind in text));
    const noteOf = q => { const p = q.part.split(' ')[0]; return `#quiz/all/${p}/${items(p).findIndex(x => x.id === q.id || 'w:' + x.id === q.id) + 1}`; };
    const where = () => { const [v, a, p, n] = location.hash.slice(1).split('/'); return v === 'quiz' && a === 'all' ? { p: ids.includes(p) ? p : ids[0], n } : null; };
    const hasPic = q => !(q.kind in text) && !(u.nofig && u.nofig(q)), notesOf = q => !isTerm(q) && u.notes ? u.notes(q).filter(x => x[1]) : [];
    const groupOf = q => isTerm(q) ? q.id : (u.of && u.of(q)) || qn(q, q.c);
    function groups(L) {
      const G = new Map(); L.forEach(q => { const k = groupOf(q); if (!G.has(k)) G.set(k, []); G.get(k).push(q); });
      const A = [...G].map(([name, g]) => { const r = g.find(q => q.kind === u.rep) || g[0]; return { name, g: [r].concat(g.filter(q => q !== r)) }; });
      const flat = x => x.g.length === 1 && x.g[0].kind in text && !notesOf(x.g[0]).length; return [A.filter(x => !flat(x)), A.filter(flat).map(x => x.g[0])];
    }
    let L = [];
    const no = q => L.indexOf(q), linkOf = q => isTerm(q) ? '' : `<a href="${href(q)}"${rowOf(q) ? ` data-term="${rowOf(q)}"` : ''}>${see(q)}で見る</a>`;
    const ask = q => `<h4>${title(q)}</h4>${q.kind in text ? `<p class="q-say">${say(q)}</p>` : hasPic(q) ? `<div class="q-pic" data-pic="${no(q)}" inert></div>` : ''}`;
    /* 答えの理由から、問いの文や代表の問題にもう出ている文をのぞく */
    const reason = (q, had) => { const s = q.kind in text ? say(q) : '', w = why(q), rest = s && w.includes(s) ? w.replace(s, '') : w; return had && had.includes(rest) ? '' : rest; };
    function group({ name, g }) {
      const [r, ...more] = g, N = notesOf(r), had = [why(r)].concat(N.map(x => plain(x[1])));
      const shape = q => { let t = title(q).replace(/\d+時(\d+分)?/g, '◯時'); [q.city && q.city.n, q.p && `${q.p.n}（${q.p.c}）`, q.p && q.p.n, qn(q, q.c), name].filter(x => x && x !== t).forEach(x => { t = t.split(x).join('◯◯'); }); return t; }, kinds = {}; more.forEach(q => { const t = shape(q); kinds[t] = (kinds[t] || 0) + 1; });
      return `<section id="qa-${no(r) + 1}">${ask(r)}<div class="q-exp"><p class="q-an"><span class="key">${qn(r, r.c)}</span>${linkOf(r)}</p>${reason(r) ? `<p>${reason(r)}</p>` : ''}
        ${N.length ? `<details${innerWidth > 760 ? ' open' : ''}><summary>くわしい解説</summary><dl>${N.map(([k, t]) => `<dt>${k}</dt><dd>${fmt(t)}</dd>`).join('')}</dl></details>` : ''}</div>
        ${more.length ? `<details class="q-more"><summary><b>似た問題　${more.length}問</b><small>${Object.entries(kinds).slice(0, 5).map(([t, n]) => t + (n > 1 ? `（${n}）` : '')).join('　')}${Object.keys(kinds).length > 5 ? '　など' : ''}</small></summary><div class="q-subs">${more.map(q => { const w = reason(q, had); had.push(why(q)); return `<div class="q-sub" id="qa-${no(q) + 1}">${ask(q)}<p class="q-an"><span class="key">${qn(q, q.c)}</span>${qn(q, q.c) === qn(r, r.c) ? '' : linkOf(q)}</p>${w ? `<p>${w}</p>` : ''}</div>`; }).join('')}</div></details>` : ''}</section>`;
    }
    function listAll({ p, n }) {
      L = items(p); const [G, F] = groups(L), folded = G.reduce((s, x) => s + x.g.length - 1, 0), T = [...new Set(F.map(title))];
      el.innerHTML = `<h2>問題と解説</h2><p class="lead">クイズに出る問題を、図と答えつきで並べた。解いたあとに使う。赤シートを使うと、答えと図の名前が隠れる。</p>
        <nav class="q-pick" aria-label="範囲">${u.parts.map(([x, name]) => `<a href="#quiz/all/${x}"${x === p ? ' aria-current="true"' : ''}>${name}</a>`).join('')}</nav>
        <p class="q-note">全部で${L.length}問。${folded ? '答えが同じ問題は、1問だけを出して、残りは「似た問題」に折りたたんだ。' : ''}</p>
        ${G.length > 5 ? `<nav class="q-toc" aria-label="目次">${G.map(x => `<button type="button" data-jump="qa-${no(x.g[0]) + 1}">${x.name}</button>`).join('')}</nav>` : ''}
        <div class="q-tool">${folded ? '<button type="button" data-fold aria-pressed="false">似た問題を全部開く</button>' : ''}${G.length && F.length ? '<button type="button" data-jump="qs-w">用語の問題へ</button>' : ''}</div>
        <div class="box q-list">${G.map(group).join('')}${T.map((t, i) => { const X = F.filter(q => title(q) === t); return `<div class="q-flat"${i ? '' : ' id="qs-w"'}><h3>${t}<small>${X.length}問</small></h3><ul>${X.map(q => { const w = reason(q); return `<li id="qa-${no(q) + 1}"><p>${say(q)}</p><p class="q-an"><span class="key">${qn(q, q.c)}</span></p>${w ? `<p class="w">${w}</p>` : ''}</li>`; }).join('')}</ul></div>`; }).join('')}</div>
        <div class="q-go"><a class="btn main" href="#quiz">クイズにもどる</a></div>`;
      dressKeys(el); const at = n != null && $('#qa-' + n, el), fold = at && at.closest('.q-more'); if (fold) fold.open = true; sizes(); el.querySelectorAll('.q-pic').forEach(b => eye.observe(b));
      if (at) { at.classList.add('hit'); at.scrollIntoView({ block: 'start' }); }
    }
    el.addEventListener('toggle', e => { if (e.target.open && e.target.matches('.q-more')) sizes(); }, true);

    /* 一覧の図は、画面に近い分だけ描き、はなれたら消す（全部描くと、地図のメモリが足りなくなる）。描くまでは、同じ種類の図の高さで場所をとっておく */
    const near = new Set(), sheet = () => document.body.classList.contains('sheet'); let busy = 0, hid = sheet(), wide = innerWidth;
    const eye = new IntersectionObserver(E => { E.forEach(e => { const b = e.target; if (e.isIntersecting) near.add(b); else { near.delete(b); wipe(b); } }); pump(); }, { rootMargin: '900px 0px' });
    function sizes() {
      const H = {}; el.querySelectorAll('.q-pic').forEach(b => {
        if (b.firstChild || b.closest('.q-more:not([open])')) return; const q = L[b.dataset.pic], c = b.parentNode.classList, k = q.kind + (c.contains('q-sub') ? '-' : '');      // 折りたたんだ中は、開いたときに測る
        if (!H[k]) { b.style.minHeight = ''; b.innerHTML = u.body(ready(q), true); const w = !!b.querySelector('.q-fig, .q-mech'); c.toggle('wd', w); H[k] = [b.offsetHeight, w]; b.textContent = ''; }
        c.toggle('wd', H[k][1]); b.style.minHeight = H[k][0] + 'px';
      });
    }
    /* 1枚ずつ、画面のまん中に近い順に描く */
    function pump() {
      if (busy) return; const mid = innerHeight / 2, far = b => { const r = b.getBoundingClientRect(); return Math.abs((r.top + r.bottom) / 2 - mid); };
      const b = [...near].filter(x => x.isConnected && !x.firstChild).map(x => [far(x), x]).sort((x, y) => x[0] - y[0])[0]; if (!b) return;
      busy = setTimeout(() => { busy = 0; if (near.has(b[1]) && b[1].isConnected && !b[1].firstChild) paint(b[1]); pump(); }, b[0] < innerHeight ? 0 : 50);
    }
    /* 図は、クイズで答えたあとの形。赤シートのときは、答える前の形。図の中の id は、次の図とぶつからないように消す */
    function paint(b) {
      const q = ready(L[b.dataset.pic]), done = !sheet(); b.innerHTML = u.body(q, done); if (u.after) u.after(q, done, done ? q.c : null, () => {});
      b.querySelectorAll('[id^="q-"]').forEach(x => x.removeAttribute('id')); b.style.minHeight = '';
    }
    function wipe(b) { if (!b.firstChild) return; const C = b.querySelectorAll('canvas'); if (b.offsetHeight) b.style.minHeight = b.offsetHeight + 'px'; b.textContent = ''; setTimeout(() => C.forEach(c => { c.width = c.height = 0; }), 2000); }
    new MutationObserver(() => { if (hid === sheet()) return; hid = sheet(); el.querySelectorAll('.q-pic').forEach(wipe); pump(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    addEventListener('resize', () => { if (wide !== innerWidth) { wide = innerWidth; if (el.offsetWidth) sizes(); } });

    /* ---- 1問 ---- */
    function card() {
      const N = Z.qs.length, q = Z.qs[Z.i], a = Z.ans, done = a != null, right = done && eq(a, q.c), last = Z.i + 1 >= N, words = q.kind in text;
      const body = words ? `<p class="q-hint">${say(q)}</p>` : u.body(q, done), txt = q.opts && !(u.opt && !isTerm(q));
      const reply = q.write
        ? (Z.open ? `<div class="q-ans"><p class="q-a" tabindex="-1">${qn(q, q.c)}</p>${isTerm(q) && say(q) === why(q) ? '' : `<p class="say">${why(q)}</p>`}</div><div class="q-opts txt two"><button type="button" class="opt" data-mark="1">書けた</button><button type="button" class="opt" data-mark="0">書けなかった</button></div>`
          : '<div class="q-next"><p class="say">紙に書いてから、答えを見る。</p><button type="button" class="btn main" data-open>答えを見る</button></div>')
        : done ? `<div class="q-next"><p class="say"><b class="${right ? 'o' : 'x'}">${right ? '正解' : '不正解'}</b>　${right ? '' : q.kind === 'tap' ? `押した所は${qn(q, a)}。` : `正しくは${qn(q, q.c)}。`}${why(q)}</p><button type="button" class="btn main" data-next>${last ? '結果を見る' : '次へ'}</button></div>` : '';
      el.innerHTML = `<div class="q-bar" role="img" aria-label="${N}問中${Z.i + 1}問目">${Z.qs.map((_, i) => `<i class="${i < Z.res.length ? (Z.res[i] ? 'o' : 'x') : i === Z.i ? 'now' : ''}"></i>`).join('')}</div>
        <div class="box q-card"><h3><small>${Z.i + 1} / ${N}</small>${title(q)}</h3>${body}
        ${q.opts ? `<div class="q-opts${txt ? ' txt' : ''}${q.opts.length === 3 ? ' three' : ''}">${q.opts.map(c => `<button type="button" class="opt${done && eq(c, q.c) ? ' good' : done && eq(c, a) ? ' bad' : ''}" data-ans="${c}"${done ? ' disabled' : ''}>${txt ? qn(q, c) : u.opt(q, c)}</button>`).join('')}</div>` : ''}
        <div aria-live="polite">${reply}</div></div>
        <p class="q-quit"><button type="button" data-quit>${Z.res.length ? 'ここでやめて、結果を見る' : '範囲を選び直す'}</button></p>`;
      if (!words && u.after) u.after(q, done, a, answer);
      const n = done ? $('[data-next]', el) : Z.open ? $('.q-a', el) : null, end = done ? n : Z.open ? $('.q-opts', el) : null;
      if (n) { n.focus({ preventScroll: true }); if (end.getBoundingClientRect().bottom > innerHeight) end.scrollIntoView({ block: 'end', behavior: calm.matches ? 'auto' : 'smooth' }); }
    }
    const render = () => { eye.disconnect(); near.clear(); const w = where(); if (w) listAll(w); else if (!Z) setup(); else if (Z.over || Z.i >= Z.qs.length) result(); else card(); };
    /* 画面が入れかわって、先頭が上のバーにかくれたとき、先頭へもどす */
    const top = () => { if (el.getBoundingClientRect().top < 0) window.scrollTo(0, 0); };

    /* 正誤をつけて、間違えた問題の一覧に足すか、消す */
    function mark(ok) { const q = Z.qs[Z.i], L = read('miss', []).filter(x => x !== q.id); if (!ok) L.push(q.id); save('miss', L); seen.add(q.id); Z.res.push(ok); }
    function answer(c) { if (!Z || Z.ans != null) return; Z.ans = c; mark(eq(c, Z.qs[Z.i].c)); render(); }
    function next() { Z.i++; Z.ans = null; Z.open = false; render(); top(); }

    el.addEventListener('click', e => {
      const b = e.target.closest('button, a'); if (!b || b.disabled) return; const d = b.dataset;
      if (d.jump != null) $('#' + d.jump, el).scrollIntoView({ block: 'start' });
      if (d.fold != null) { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); b.textContent = on ? '似た問題を全部閉じる' : '似た問題を全部開く'; el.querySelectorAll('.q-more').forEach(x => { x.open = on; }); }
      const sec = b.closest('.q-list [id^=qa-]'); if (sec && b.hash) history.replaceState(null, '', location.hash.split('/').slice(0, 3).join('/') + '/' + sec.id.slice(3));      // もどったとき、同じ問題の所に出す
      if (d.set != null) {
        const [k, v] = d.set.split(':');
        if (k === 'p') { const now = whole() ? [] : set.p; set.p = !v ? [] : ids.filter(p => (p === v) !== now.includes(p)); if (set.p.length === ids.length) set.p = []; } else set[k] = k === 'n' ? +v : v;
        save('quiz', set); render(); const f = $(`[data-set="${d.set}"]`, el); if (f) f.focus({ preventScroll: true });
      }
      if (d.start != null) start(draw(pool(), set.n));
      if (d.redo != null) start(shuffle(missed().filter(q => inPart(q, parts()))).slice(0, MOST), true);
      if (d.again != null) { const L = Z.qs.slice(0, Z.res.length).filter((q, i) => !Z.res[i]).map(q => all().find(x => x.id === q.id)); start(shuffle(L), true); }
      if (d.setup != null) { Z = null; render(); top(); }
      if (d.ans != null) answer(d.ans);
      if (d.open != null) { Z.open = true; render(); }
      if (d.mark != null) { mark(d.mark === '1'); next(); }
      if (d.next != null) next();
      if (d.quit != null) { if (Z.res.length) { Z.over = true; } else Z = null; render(); top(); }
      if (d.term != null) addEventListener('hashchange', () => setTimeout(() => find(d.term), 0), { once: true });
    });
    /* 一覧表の、その名前の行へ行き、色をつける */
    function find(n) { const t = [...document.querySelectorAll('#list tbody :is(th, td)')].filter(x => x.textContent === n).pop(); if (!t) return; document.querySelectorAll('#list tr.hit').forEach(x => x.classList.remove('hit')); t.parentNode.classList.add('hit'); t.scrollIntoView({ block: 'center' }); }

    window.quiz.test = { u, all, ready, draw, set, pool, start, title, say, qn, why, href, see, answer, items, groups, noteOf, now: () => Z && Z.qs[Z.i] };      // 点検のときに、外から中身を見る
    return render;
  };
  window.quiz.four = four; window.quiz.plain = plain;

  /* 数の大きさで塗った地図の下に出す、色の見方。答える前は、どちらが多いかだけ（数字を出すと、答えがわかってしまう）。答えたあとは、何の数字かと、色ごとの値
   * L 小さい順の [[色, 値の文字], …] / lo, hi 両はしの言葉 / cap 何の数字か / none 数値のない国の色（なければ出さない） */
  window.quiz.scale = (L, lo, hi, cap, done, none) => { const sq = c => `<i style="--z:${c}"></i>`, no = none ? `<span class="v">${sq(none)}数値なし</span>` : '';
    return `<div class="q-scale">${done ? `<b>${cap}</b>${L.map(([c, t]) => `<span class="v">${sq(c)}${t}</span>`).join('')}` : `<span class="r" role="img" aria-label="左の色ほど${lo}、右の色ほど${hi}">${lo}<span class="g">${L.map(x => sq(x[0])).join('')}</span>${hi}</span>`}${no}</div>`; };

  /* 一覧表の「用語」の表。L は [名前, 説明, 分類] */
  window.quiz.table = L => `<h3>用語</h3><div class="box list tm"><table><colgroup><col style="width:250px"><col></colgroup><thead><tr><th>用語</th><th>意味</th></tr></thead><tbody>${[...new Set(L.map(t => t[2]))].map(k => `<tr class="g"><th colspan="2">${k}</th></tr>` + L.filter(t => t[2] === k).map(t => `<tr><th scope="row" class="pl">${t[0]}</th><td>${window.CHIRI.fmt(t[1])}</td></tr>`).join('')).join('')}</tbody></table></div>`;
})();
