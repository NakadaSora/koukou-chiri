/* 10単元に共通の、クイズの枠。範囲・問題の種類・問題数を選ぶ画面、1問ずつの画面、結果の画面を出す。
 * 問題の中身は、各単元の js が window.quiz({ … }) でわたす。もどり値は、画面を描く関数。
 *   key, name         保存に使う名前、見出し
 *   parts             範囲 [[記号, 名前], …]
 *   bank()            問題の一覧 [{ kind 種類, c 答え, part 範囲の記号（空白で区切って2つ以上も可）, x 同じ kind と c を区別する印 }, …]。noWrite は「用語を書く」に出さない印。txt は選択肢が文の問題の印、id は自分で決める印。ほかの値も自由に足せる
 *   w                 「まぜて」で出す割合 { kind: 数 }。term は用語（なければ2）
 *   text              文を読んで答える種類と、書くときの聞き方 { kind: '気候の名前' }。空にすると、選ぶ問題だけに使う。ここにない種類は「図と地図」
 *   say(q)            その文
 *   terms, termPart   用語の表 [[名前, 説明, 分類, 問い], …] と、範囲を返す関数。問いは [[名前, 説明], …] で、表の1行を2つ以上の問題に分けるときや、説明に答えが入っているときに書く
 *   like              用語ごとの、答えとならべる用語 { 名前: '名前 名前 名前 …' }（3つ以上。表にない言葉も書ける）。書いていない用語は、表の中で近いものを自動でならべる
 *   apart             自動でならべるとき、同じ問題に入れない用語 [[名前, 名前], …]
 *   writeOnly(名前)   「用語を書く」だけで出す用語
 *   opts(q)           選択肢。押して答える問題（tap）では使わない
 *   title(q) body(q, done) after(q, done, 答え, 答える関数, 図の入った枠)   問題の文、図、図を描いたあとの仕上げ
 *   数の大きさで塗った地図には、body で window.quiz.scale(…) の色の見方を必ず付ける
 *   qn(q, c) why(q) link(q) see(q)   答えの名前、理由、見直す所の番地と呼び名。一覧表で見直すときは、row(q) に行の名前
 *   core coreSay       「重要」で出す問題の id と、その説明の1文。書いた単元だけ、はじめの画面に「重要・全部」の切り替えが出る。「重要」では、範囲などを選ばずに全部の重要問題を出す
 *   first             「まずこの◯つ」のいちばん下に出す、まとめのクイズの問題の id。項目の順に1問ずつ、その項目の文と図だけで解けるものにする
 *   reasons           「なぜ」を図で問う問題（種類は why）。[{ id, name 呼び名, part, link, see 見直す所の名前（なければ、その単元の see）, q 問い, opts, a, exp 解説（[[ ]] で赤い字）, key 線や印の見方 [KEY の記号], maps または fig（両方書くと、図、地図の順にならべる） }, …]
 *                     maps は動かせない地図 [{ wide 横長, cap 札, when 答えたあとに札にそえる文, center, zoom, on 光らせる区分, bands 緯度の帯 [[南, 北, 名前]], pins 印 [[経度, 緯度, 字, 字を付ける側, 答えたあとに続ける名前]]（場所に点を打ち、字は右に付く。l 左 u 上 d 下。★は点なしで、その場所に出る）, tags 色の名札 [[経度, 緯度, 文, 色か区分の記号, 1 なら答える前も出す]]（地図の色が2つ以上あるときは、かならず付ける）, flows 矢印 [[経度, 緯度, 経度, 緯度]], then 答えたあとだけの矢印, bend 矢印の曲がり, currents 海流 }]
 *                     notes は、答えたあとに図の上へのせる名札 [[何番目の図か（0から）, 左から%, 上から%, 文, 色]]
 *   whyMap(m, done) whyFig(w, done)   その地図の GeoMap の設定（symbols で記号、grid: false で緯線なし、border で国の境、names で地名、merge で同じ色の間の線を消す）と、fig を書いた問題の図。geomap.js のほかの地図は、whyAfter(w, done, 枠) でかく
 *   notes(q)          「問題と解説」の一覧の「くわしい解説」 [[見出し, 文], …]。文は [[ ]] で赤い字にできる
 *   of(q) rep nofig(q)   同じ一覧で、答えとちがう名前でまとめるときの名前、代表にする問題の種類（なければ最初の問題）、図のない問題の印
 * 番地：#quiz、#quiz/core（「重要」を選んだ、はじめの画面。進みぐあいの「クイズ「重要」」が、ここに来る）、#quiz/all/範囲の記号/問題の番号（問題と解説の一覧。範囲の記号が core なら、重要問題だけ）
 * 連続正解と結果の演出は cheer.js の run と quiz。1問ごとの正解・不正解は、静かなまま
 * 「重要」を最後まで解いたときだけ、結果に「結果を送る」が出る（全員が同じ問題を解くので、友だちとくらべられる）
 * 保存するもの（この端末の localStorage）：chiri-<key>-best 最高記録、-miss 間違えた問題の印、-quiz 選んだ範囲など。正解した重要問題は、points.js が覚える */
(function () {
  'use strict';
  const { $, shuffle, store, fmt, soft, dressKeys } = window.CHIRI;
  /* 用語の選択肢の折り返し。「（…）」はひとかたまりで次の行へ送り、長いカタカナは言葉の切れ目で折る（せまいスマホで「（熱帯収束／帯）」のように切れるのを防ぐ） */
  const fold = s => soft(s).replace(/[ァ-ヴー]{3}(?=[一-龠]|マップ|システム|セクター|センシング|フィケーション)|[一-龠]{2}(?=[ァ-ヴ]{3})|[・／]/g, '$&<wbr>').replace(/（[^（）]+）/g, '<span class="opt-p">$&</span>');
  const MODES = [['mix', '混ぜて', '図、地図、文の問題を混ぜて出す。'], ['fig', '図と地図', '図、地図、グラフを見て答える。'], ['word', '用語を選ぶ', '説明を読んで、合う用語や名前を選ぶ。'], ['write', '用語を書く', '説明を読んで、用語や名前を紙に書く。答えを見て、書けたかどうかを自分で付ける。']];
  const NUMS = [10, 20, 30], MOST = 30, plain = s => String(s).replace(/\[\[|\]\]/g, ''), eq = (a, b) => String(a) === String(b), calm = matchMedia('(prefers-reduced-motion: reduce)');
  /* 似たもの（near）を k 個まで（書かなければ2つ）入れて、4つの選択肢をつくる。並びは all の順。用語の問題と、説明に「〜の家畜」のような種類の言葉が入る問題は、k を3にして、同じ種類だけをならべる */
  const four = (all, c, near, k = 2) => { const n = shuffle((near || []).filter(x => x !== c && all.includes(x))).filter((x, i, a) => a.indexOf(x) === i).slice(0, k), o = n.concat(shuffle(all.filter(x => x !== c && !n.includes(x)))).slice(0, 3).concat(c); return all.filter(x => o.includes(x)); };

  /* 理由の図。答える前は、答えにつながる名前を出さない */
  const SQ = 'M1 1H13V13H1Z', KEY = { warm: ['#ff8f78', '暖流'], cold: ['#4db4e6', '寒流'], wind: ['#fff', '風'], move: ['#fff', 'プレートの動き'], volcano: ['#ff5a3c', '火山', 'M7 1.5L12.5 12H1.5Z'], quake: ['#e0147a', '大地震', 'M7 2a5 5 0 1 0 .01 0Z'], shal: ['#ff5a3c', '深さ30kmまで', 'M7 2a5 5 0 1 0 .01 0Z'], mid: ['#ffb03a', '30〜100km', 'M7 2a5 5 0 1 0 .01 0Z'], low: ['#5fd0c4', '100〜300km', 'M7 2a5 5 0 1 0 .01 0Z'], deep: ['#5aa2ff', '300kmより深い', 'M7 2a5 5 0 1 0 .01 0Z'],
    p500: ['#ffd35c', '年降水量500mm'], p1000: ['#fff', '年降水量1000mm'], w100: ['#ff9ad0', '西経100度'], dairy: ['#94c794', '酪農', SQ], mixed: ['#5d7e38', '混合農業', SQ], med: ['#8566b3', '地中海式農業', SQ], nomad: ['#eddaca', '遊牧', SQ], ranch: ['#c75d67', '企業的牧畜', SQ],
    hydro: ['#56b4ff', '水力', SQ], nuke: ['#ffc2dc', '原子力', SQ], windp: ['#f2d21c', '風力・太陽光', SQ], coalp: ['#6f5bd0', '石炭火力', SQ], gasp: ['#e4552f', 'ガス・石油火力', SQ], frost: ['#dfe9f5', 'スノーベルト'], sun: ['#ffb27a', 'サンベルト'], pacific: ['#ffe08a', '太平洋ベルト'], old: ['#f2a22e', '65歳以上', SQ], work: ['#5b9df5', '15〜64歳', SQ], young: ['#37b98a', '15歳未満', SQ], suez: ['#ffd35c', '運河を通る道'], cape: ['#8a68f2', '運河を通らない道'] };
  const whyBody = (u, w, done) => `<div class="q-why${w.fig && w.maps ? ' fm' : (n => n > 1 ? ' n' + n : '')((w.maps || [].concat(w.fig)).length)}">${w.fig ? u.whyFig(w, done) : ''}${(w.maps || []).map(m => `<div class="wy-m${m.wide ? ' one' : m.half ? ' half' : ''}">${m.cap ? `<span class="wy-c">${m.cap}${done && m.when ? `<small>${m.when}</small>` : ''}</span>` : ''}</div>`).join('')}${w.key ? `<p class="wy-k">${w.key.map(k => KEY[k]).map(([c, t, d]) => `<span>${d ? `<svg viewBox="0 0 14 14" aria-hidden="true"><path d="${d}" fill="${c}"/></svg>` : `<i${c === '#fff' ? ' class="w"' : ''} style="--z:${c}"></i>`}${t}</span>`).join('')}</p>` : ''}</div>`;
  function whyDraw(u, box, w, done) {
    (w.maps || []).forEach((o, i) => {
      const el = box.querySelectorAll('.wy-m')[i], b = u.whyMap(o, done), pins = (o.pins || []).map(p => { const e = document.createElement('span'); e.className = `wy-p${p[2] === '★' ? ' st' : ''} ${p[3] || ''}`; const n = done && p[4] ? `<small>${p[4]}</small>` : ''; e.innerHTML = `<b>${p[3] === 'l' ? n + p[2] : p[2] + n}</b>`; return [e, p]; });      // 場所に小さい点、その横に記号。4つ目に l・u・d を書くと、記号が点の左・上・下に付く
      const hue = c => /^#/.test(c) ? c : (b.colors || {})[c] || (b.lines && b.lines.colors || {})[c] || '#ffffff', tags = (o.tags || []).filter(t => done || t[4]).map(t => { const e = document.createElement('span'), z = hue(t[3]); e.className = 'wy-b'; e.textContent = t[2]; e.style.cssText = `--z:${z};--zi:${window.CHIRI.inkOn(z)}`; return [e, t]; });
      const m = new window.GeoMap(el, Object.assign({ tint: 0, interactive: false, plainCurrents: !done, active: o.on, center: o.center, zoom: o.zoom, onDraw(c, map) {
        (o.bands || []).forEach(([s, n, name]) => {
          const y0 = map.toScreen(0, n)[1], y1 = map.toScreen(0, s)[1]; c.fillStyle = 'rgba(255,255,255,.26)'; c.fillRect(0, y0, map.w, y1 - y0); c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(0, y0, map.w, 1.5); c.fillRect(0, y1 - 1.5, map.w, 1.5);
          if (done && name) { c.font = `600 ${map.w < 300 ? 11 : 13}px ${getComputedStyle(el).fontFamily}`; c.textAlign = 'right'; c.lineJoin = 'round'; c.lineWidth = 3.5; c.strokeStyle = 'rgba(9,31,42,.85)'; c.strokeText(name, map.w - 10, y1 - 8); c.fillStyle = '#fff'; c.fillText(name, map.w - 10, y1 - 8); }
        });
        pins.forEach(([e, p]) => { const [x, y] = map.toScreen(p[0], p[1]); e.style.transform = `translate(${x}px,${y}px)`; });
        tags.forEach(([e, t]) => { const [x, y] = map.toScreen(t[0], t[1]), w = e.offsetWidth / 2 + 5; e.style.transform = `translate(${Math.max(w, Math.min(map.w - w, x))}px,${y}px) translate(-50%,-50%)`; });      // 枠からはみ出さないようにする
      } }, b));
      pins.concat(tags).forEach(([e]) => el.append(e)); if (o.currents) m.show('currents', true); if (b.grid === false) m.show('grid', false); if (b.merge) m.setColors(b.colors, true); if (b.symbols) m.setSymbols(b.symbols); if (b.border) m.show('border', true); if (b.flows) m.setFlows(b.flows); if (b.names) { m.show('motion', true); m.setMotion([], b.names); }
      const F = (o.flows || []).concat(done && o.then || []); if (F.length) m.setFlows(F.map(f => ({ from: f.slice(0, 2), to: f.slice(2), color: '#fff', w: 5, bend: o.bend == null ? .12 : o.bend })));
    });
    if (done && w.notes) w.notes.forEach(([i, x, y, t, z]) => { const s = box.querySelectorAll('.wy-s')[i], e = document.createElement('span'), c = z || '#ffffff'; e.className = 'wy-b'; e.textContent = t; e.style.cssText = `--z:${c};--zi:${window.CHIRI.inkOn(c)};left:${x}%;top:${y}%;transform:translate(-50%,-50%)`; s.append(e); });
    if (u.whyAfter) u.whyAfter(w, done, box);      // geomap.js のほかの地図を使う単元は、ここでかく
  }
  /* 「ア。理由」の形の選択肢は、記号の順にならべる（同じ記号の中の順は、毎回変わる） */
  const abc = L => L.every(o => /^[ア-エ](と[ア-エ])?[。で]/.test(o)) ? L.sort((a, b) => a[0] === b[0] ? 0 : a[0] < b[0] ? -1 : 1) : L;
  /* 単元の設定に、理由の図の問題を足す。どの単元でも同じ形なので、ここで受けもつ */
  function withReasons(u) {
    const or = (f, g) => (q, ...a) => q.kind === 'why' ? f(q, ...a) : g ? g(q, ...a) : '';
    return Object.assign({}, u, {
      bank: () => u.bank().concat(u.reasons.map(w => ({ id: 'why:' + w.id, kind: 'why', c: w.a, w, part: w.part, tok: [w.id], txt: true }))), w: Object.assign({ why: 3 }, u.w),
      opts: or(q => q.w.opts.every(o => o.length < 3) ? q.w.opts : abc(shuffle(q.w.opts.slice())), u.opts), title: or(q => q.w.q, u.title), body: or((q, done) => whyBody(u, q.w, done), u.body), after: or((q, done, a, answer, box) => whyDraw(u, $('.q-why', box), q.w, done), u.after),
      qn: or((q, c) => c, u.qn), of: or(q => q.w.name, u.of), why: or(q => q.w.exp, u.why), notes: or(() => [], u.notes || (() => [])), link: or(q => q.w.link, u.link), see: or(q => q.w.see || u.see(q), u.see), row: or(() => '', u.row), nofig: or(() => false, u.nofig)
    });
  }

  window.quiz = u => {
    if (u.reasons) u = withReasons(u);
    const el = $('#quiz'), text = Object.assign({ term: '用語' }, u.text), ids = u.parts.map(p => p[0]), key = n => `chiri-${u.key}-${n}`;
    const read = (n, d) => { try { return JSON.parse(store.get(key(n))) || d; } catch (e) { return d; } }, save = (n, v) => store.set(key(n), JSON.stringify(v));
    const TERMS = (u.terms || []).flatMap(t => (t[3] || [[t[0], t[1]]]).map(([n, s]) => ({ n, s: plain(s), t, part: u.termPart(t, n) }))), names = TERMS.map(t => t.n), term = n => TERMS.find(t => t.n === n);
    const far = n => (u.apart || []).filter(L => L.includes(n)).flat().filter(x => x !== n);
    /* 用語の問題で、答えとならべる用語の候補（like に書いていないとき）。同じ分類の中で、表のならびが近い5つ（表は、意味の近い順に書いてある）。3つに足りないときだけ、となりの分類から足す */
    const kin = n => { const i = names.indexOf(n), no = far(n), gap = x => Math.abs(names.indexOf(x) - i), same = x => term(x).t[2] === TERMS[i].t[2], L = names.filter(x => x !== n && !no.includes(x)).sort((a, b) => gap(a) - gap(b)), S = L.filter(same).slice(0, 5); return S.length < 3 ? S.concat(L.filter(x => !same(x))).slice(0, 3) : S; };
    const termOpts = n => u.like && u.like[n] ? shuffle(shuffle(u.like[n].split(' ')).slice(0, 3).concat(n)) : four(names.filter(x => !far(n).includes(x)), n, kin(n), 3);

    /* 問題の一覧。文の問題は「書く」の形でも入れる */
    let ALL = null;
    const all = () => ALL || (ALL = (L => { const A = L.map(q => Object.assign({ id: [q.kind, q.c].concat(q.x == null ? [] : q.x).join(':') }, q)); return A.filter(q => !q.writeOnly).concat(A.filter(q => text[q.kind] && !q.noWrite).map(q => Object.assign({}, q, { write: true, id: 'w:' + q.id }))); })(
      u.bank().concat(TERMS.map(t => ({ kind: 'term', c: t.n, part: t.part, writeOnly: !!(u.writeOnly && u.writeOnly(t.n)) })))));
    const inMode = (q, m) => m === 'write' ? q.write : !q.write && (m === 'mix' || (m === 'word') === (q.kind in text));
    const inPart = (q, P) => q.part.split(' ').some(p => P.includes(p));

    /* 選んだ範囲など。前に選んだものを、次に開いたときも使う */
    const was = read('quiz', {}), set = { p: ids.filter(p => (was.p || []).includes(p)), m: MODES.some(m => m[0] === was.m) ? was.m : 'mix', n: NUMS.includes(was.n) ? was.n : 10, c: u.core && was.c !== 'all' ? 'core' : 'all' };
    const core = () => set.c === 'core', isCore = q => !!u.core && u.core.includes(q.id), P = window.POINTS, FIRSTS = u.first || [];
    P.know({ first: FIRSTS, core: u.core || [] });      // 進みぐあい（points.js）に、数える問題をわたす
    const parts = () => set.p.length ? set.p : ids, whole = () => !set.p.length || set.p.length === ids.length;
    const pool = () => all().filter(q => core() ? isCore(q) : inMode(q, set.m) && inPart(q, parts()));
    const missed = () => { const L = read('miss', []); return all().filter(q => L.includes(q.id) && (core() ? isCore(q) : inPart(q, parts()))); };      // 選んだ範囲のうち、間違えたままの問題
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
    const ready = q0 => { const q = Object.assign({}, q0); if (!q.write && q.kind !== 'tap') q.opts = q.kind === 'term' ? termOpts(q.c) : u.opts(q); return q; };
    const shown = new Map();      // 一覧に出す選択肢。解いた問題は、そのとき出た選択肢と順番のまま
    function start(L, redo) { if (!L.length) return; Z = { i: 0, res: [], ans: null, open: false, redo, core: core(), full: core() && L.length === pool().length, record: !redo && !core() && whole() && set.m === 'mix' && set.n === 10, qs: L.map(ready) }; Z.qs.forEach(q => { if (q.opts) shown.set(q.id, q.opts); }); window.STATS.log('quiz_start'); render(); top(); }

    const isTerm = q => q.kind === 'term', qn = (q, c) => isTerm(q) ? c : u.qn(q, c), say = q => isTerm(q) ? term(q.c).s : plain(u.say(q));
    const why = q => plain(isTerm(q) ? term(q.c).t[1] : u.why(q)), href = q => isTerm(q) ? '#list/term' : u.link(q), see = q => isTerm(q) ? '一覧表' : u.see(q), rowOf = q => isTerm(q) ? term(q.c).t[0] : u.row ? u.row(q) : '';
    const title = q => q.write ? `この説明に合う${text[q.kind]}を書く` : isTerm(q) ? 'この説明に合う用語はどれ？' : u.title(q);
    const btn = (k, v, on, name) => `<button type="button" data-set="${k}:${v}" aria-pressed="${on}">${name}</button>`;

    const BACK = u.core ? '問題を選び直す' : '範囲を選び直す', from = () => core() ? 'core' : parts()[0];

    /* ---- はじめの画面 ---- */
    const FIRST = ($('.tabs a[href="#start"]').textContent.match(/\d/) || [''])[0];      // 「まずこの◯つ」の数は、入口のタブの名前からとる
    function setup() {
      const L = pool(), n = core() ? L.length : Math.min(set.n, L.length), M = missed().length, all1 = whole(), rest = core() ? L.filter(q => !P.has(q.id)).length : 0, half = rest > 0 && rest < n;
      el.innerHTML = `<h2>${u.name}</h2><p class="lead">${core() ? '' : 'テストの範囲に絞って解ける。'}間違えた所は、最後に見直せる。</p>
        <div class="box q-set">
          ${u.core ? `<div role="group" aria-label="出す問題"><h3>出す問題</h3><div class="q-seg n2">${btn('c', 'core', core(), '重要')}${btn('c', 'all', !core(), '全部')}</div><p aria-live="polite">${core() ? `<strong class="q-from">「<span>まずこの${FIRST}つ</span>」と「<span>重要ポイント</span>」から出題されます！</strong>全部で${all().filter(q => !q.write).length}問あるうちの、先に解きたい${L.length}問。${u.coreSay}` : '範囲、種類、問題数を選んで解く。'}</p></div>` : ''}
          ${core() ? '' : `<div role="group" aria-label="範囲"><h3>範囲<small>いくつでも選べる</small></h3><div class="q-pick">${btn('p', '', all1, '全部')}${u.parts.map(([p, name]) => btn('p', p, !all1 && set.p.includes(p), name)).join('')}</div></div>
          <div role="group" aria-label="問題の種類"><h3>問題の種類</h3><div class="q-seg">${MODES.map(([m, name]) => btn('m', m, m === set.m, name)).join('')}</div><p>${MODES.find(m => m[0] === set.m)[2]}</p></div>
          <div role="group" aria-label="問題数"><h3>問題数</h3><div class="q-seg n3">${NUMS.map(x => btn('n', x, x === set.n, x + '問')).join('')}</div><p aria-live="polite">${L.length ? `選んだ範囲の問題は、全部で${L.length}問。` : 'この範囲に、この種類の問題はない。範囲か種類を変える。'}</p></div>`}
        </div>
        <div class="q-go">${half ? `<button type="button" class="btn main" data-rest>まだの${rest}問を解く</button>` : ''}<button type="button" class="btn${half ? '' : ' main'}" data-start${n ? '' : ' disabled'}>${half ? `${n}問を初めから` : `${n ? n + '問' : ''}始める`}</button>${M ? `<button type="button" class="btn" data-redo>間違えた問題だけ解く（${Math.min(M, MOST)}問）</button>` : ''}<a class="btn" href="#quiz/all/${from()}">問題と解説の一覧</a></div>
        <p class="q-note">間違えた問題は、この端末に残る。正解すると消える。${best() && !core() ? `<br>最高記録　${best()} / 10（範囲「全部」、種類「混ぜて」、10問のとき）` : ''}</p>${core() ? `<div class="q-way">${P.way('#quiz')}</div>` : ''}`;
    }

    /* ---- 結果 ---- */
    function result() {
      const N = Z.res.length, ok = Z.res.filter(Boolean).length, miss = Z.qs.slice(0, N).filter((q, i) => !Z.res[i]), end = N >= Z.qs.length, send = Z.full && !Z.redo && end, old = Z.face; if (!old && Z.record && N === 10 && ok > best()) { Z.rec = best() > 0; store.set(key('best'), ok); }
      if (!old && end) window.STATS.log('quiz_done');
      /* 間違えた問題は、「問題と解説」と同じ形（問いの文、答えたあとの図、選択肢、答え、理由）で出す。答えが「ア」だけの問題も、その場で見直せる */
      L = miss; const row = q => { const w = reason(q); return `<section>${ask(q)}<div class="q-exp">${picks(q)}<p class="q-an"><span class="key">${numOf(q, q.c)}${qn(q, q.c)}</span><a href="${href(q)}"${rowOf(q) ? ` data-term="${rowOf(q)}"` : ''}>${see(q)}で見る</a></p>${w ? `<p>${w}</p>` : ''}${isTerm(q) ? '' : `<p class="q-w"><a href="${noteOf(q)}">詳しい解説</a></p>`}</div></section>`; };
      const again = `<button type="button" class="btn${miss.length ? '' : ' main'}" data-start>もう一度</button>`;
      el.innerHTML = `<div class="gm q-res"><div class="gm-place${send ? ' to-send' : ''}"><h3 role="heading" aria-level="2">結果</h3><p><b>${ok}</b><small>/ ${N}問正解</small></p></div></div>${Z.rec ? '<p class="lead">最高記録を更新。</p>' : ''}
        ${miss.length ? `<h3 class="q-mh">間違えた問題<small>${miss.length}問</small></h3><div class="box q-list">${miss.map(row).join('')}</div>` : `<p class="lead">${end ? '全問正解。' : 'ここまで、全部正解。'}</p>`}
        <div class="q-go">${miss.length ? `<button type="button" class="btn main" data-again>間違えた${miss.length}問を解き直す</button>` : ''}${pool().length ? again : ''}<button type="button" class="btn" data-setup>${BACK}</button><a class="btn" href="#quiz/all/${from()}">問題と解説の一覧</a></div>${Z.core ? `<div class="q-way">${P.way('#quiz')}</div>` : ''}`;
      if (miss.length) { dressKeys(el); sizes(); }
      const box = $('.gm-place', el); if (old) { old.classList.add('still'); box.replaceWith(old); } else { Z.face = box; window.CHEER.quiz(box, $('p > b', box), { hit: ok, n: N, end, core: Z.core, fix: !!Z.redo, rec: !!Z.rec, send }, calm.matches || document.hidden, calm.matches && !document.hidden); }      // もどってきたときは、同じ面を動かさずに出す
      const pics = [...el.querySelectorAll('.q-pic')], show = () => { if (document.querySelector('.q-lit.fin')) setTimeout(show, 200); else pics.forEach(p => { if (p.isConnected) eye.observe(p); }); }; if (pics.length) show();      // 図は、全画面の演出が終わってから描く
    }
    /* 結果を送る。解いた順に、5問ずつならべる。何の問題をまちがえたかは入れない */
    function share(b) {
      const L = Z.res, ok = L.filter(Boolean).length; window.CHIRI.share(b, `ドパ地理　${u.name.replace('クイズ', '')}の重要${L.length}問\n${L.map((r, i) => (i && i % 5 === 0 ? '\n' : '') + (r ? '🟩' : '🟥')).join('')}\n${ok === L.length ? '全問正解！' : `${ok} / ${L.length}問正解`}`, '#quiz');
    }
    /* いま何問続けて正解しているか */
    const run = () => Z.res.length - 1 - Z.res.lastIndexOf(false);

    /* ---- 問題と解説の一覧。1つの範囲ずつ、クイズの全部の問題を、同じ問いの文と図で出す。
     * 答えが同じ問題は1つのまとまりにして、代表の1問を図と解説つきで出し、残りは「似た問題」に折りたたむ。図も解説もない文の問題（用語など）は、最後に表のように並べる ---- */
    const items = p => all().filter(q => (p === 'core' ? isCore(q) : inPart(q, [p])) && (!q.write || q.writeOnly)).sort((a, b) => p === 'core' ? u.core.indexOf(a.id) - u.core.indexOf(b.id) : (a.kind in text) - (b.kind in text));
    const noteOf = q => { const p = q.part.split(' ')[0]; return `#quiz/all/${p}/${items(p).findIndex(x => x.id === q.id || 'w:' + x.id === q.id) + 1}`; };
    const where = () => { const [v, a, p, n] = location.hash.slice(1).split('/'); return v === 'quiz' && a === 'all' ? { p: ids.includes(p) || (u.core && p === 'core') ? p : ids[0], n } : null; };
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
    /* 選択肢。小さく並べ、正解だけ濃くする（赤シートのときは、見分けられないようにする） */
    const optsOf = q => { if (!q.write && !shown.has(q.id)) shown.set(q.id, ready(q).opts); return (!q.write && shown.get(q.id)) || []; };
    const numOf = (q, c) => { const O = optsOf(q), i = O.findIndex(x => eq(x, c)); return i < 0 || O.every(x => /^[ア-エ]$/.test(qn(q, x))) ? '' : `<i>${'①②③④'[i]}</i>`; };      // 選択肢が「ア」「イ」だけのときは、それが番号になる
    const picks = q => { const O = optsOf(q); return O.length ? `<ul class="q-op" aria-label="選択肢">${O.map(c => `<li${eq(c, q.c) ? ' class="ok"' : ''}>${numOf(q, c)}${qn(q, c)}</li>`).join('')}</ul>` : ''; };
    /* 答えの理由から、問いの文や代表の問題にもう出ている文をのぞく */
    const reason = (q, had) => { const s = q.kind in text ? say(q) : '', w = why(q), rest = s && w.includes(s) ? w.replace(s, '') : w; return had && had.includes(rest) ? '' : rest === w && !isTerm(q) ? fmt(u.why(q)) : rest; };      // 理由の [[ ]] は、一覧では赤い字にする
    function group({ name, g }) {
      const [r, ...more] = g, N = notesOf(r), had = [why(r)].concat(N.map(x => plain(x[1])));
      const shape = q => { let t = title(q).replace(/\d+時(\d+分)?/g, '◯時'); [q.city && q.city.n, q.p && `${q.p.n}（${q.p.c}）`, q.p && q.p.n, qn(q, q.c), name].filter(x => x && x !== t).forEach(x => { t = t.split(x).join('◯◯'); }); return t; }, kinds = {}; more.forEach(q => { const t = shape(q); kinds[t] = (kinds[t] || 0) + 1; });
      return `<section id="qa-${no(r) + 1}">${ask(r)}<div class="q-exp">${picks(r)}<p class="q-an"><span class="key">${numOf(r, r.c)}${qn(r, r.c)}</span>${linkOf(r)}</p>${reason(r) ? `<p>${reason(r)}</p>` : ''}
        ${N.length ? `<details${innerWidth > 760 ? ' open' : ''}><summary>詳しい解説</summary><dl>${N.map(([k, t]) => `<dt>${k}</dt><dd>${fmt(t)}</dd>`).join('')}</dl></details>` : ''}</div>
        ${more.length ? `<details class="q-more"><summary><b>似た問題　${more.length}問</b><small>${Object.entries(kinds).slice(0, 5).map(([t, n]) => t + (n > 1 ? `（${n}）` : '')).join('　')}${Object.keys(kinds).length > 5 ? '　など' : ''}</small></summary><div class="q-subs">${more.map(q => { const w = reason(q, had); had.push(why(q)); return `<div class="q-sub" id="qa-${no(q) + 1}">${ask(q)}${picks(q)}<p class="q-an"><span class="key">${numOf(q, q.c)}${qn(q, q.c)}</span>${qn(q, q.c) === qn(r, r.c) ? '' : linkOf(q)}</p>${w ? `<p>${w}</p>` : ''}</div>`; }).join('')}</div></details>` : ''}</section>`;
    }
    function listAll({ p, n }) {
      L = items(p); const [G, F] = groups(L), folded = G.reduce((s, x) => s + x.g.length - 1, 0), T = [...new Set(F.map(title))];
      el.innerHTML = `<h2>問題と解説</h2><p class="lead">クイズに出る問題を、図・選択肢・答え付きで並べた。解いた後に使う。赤シートを使うと、答えと図の名前が隠れる。</p>
        <nav class="q-pick" aria-label="範囲">${(u.core ? [['core', '重要']] : []).concat(u.parts).map(([x, name]) => `<a href="#quiz/all/${x}"${x === p ? ' aria-current="true"' : ''}>${name}</a>`).join('')}</nav>
        <p class="q-note">全部で${L.length}問。${folded ? '答えが同じ問題は、1問だけを出して、残りは「似た問題」に折り畳んだ。' : ''}選択肢は、解くたびに入れ替わる問題もある。</p>
        ${G.length > 5 ? `<nav class="q-toc" aria-label="目次">${G.map(x => `<button type="button" data-jump="qa-${no(x.g[0]) + 1}">${x.name}</button>`).join('')}</nav>` : ''}
        <div class="q-tool">${folded ? '<button type="button" data-fold aria-pressed="false">似た問題を全部開く</button>' : ''}${G.length && F.length ? '<button type="button" data-jump="qs-w">用語の問題へ</button>' : ''}</div>
        <div class="box q-list">${G.map(group).join('')}${T.map((t, i) => { const X = F.filter(q => title(q) === t); return `<div class="q-flat"${i ? '' : ' id="qs-w"'}><h3>${t}<small>${X.length}問</small></h3><ul>${X.map(q => { const w = reason(q); return `<li id="qa-${no(q) + 1}"><p>${say(q)}</p>${picks(q)}<p class="q-an"><span class="key">${numOf(q, q.c)}${qn(q, q.c)}</span></p>${w ? `<p class="w">${w}</p>` : ''}</li>`; }).join('')}</ul></div>`; }).join('')}</div>
        <div class="q-go"><a class="btn main" href="#quiz">クイズに戻る</a></div>`;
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
      const q = ready(L[b.dataset.pic]), done = !sheet(); b.innerHTML = u.body(q, done); if (u.after) u.after(q, done, done ? q.c : null, () => {}, b);
      b.querySelectorAll('[id^="q-"]').forEach(x => x.removeAttribute('id')); b.style.minHeight = '';
    }
    function wipe(b) { if (!b.firstChild) return; const C = b.querySelectorAll('canvas'); if (b.offsetHeight) b.style.minHeight = b.offsetHeight + 'px'; b.textContent = ''; setTimeout(() => C.forEach(c => { c.width = c.height = 0; }), 2000); }
    new MutationObserver(() => { if (hid === sheet()) return; hid = sheet(); el.querySelectorAll('.q-pic').forEach(wipe); pump(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    addEventListener('resize', () => { if (wide !== innerWidth) { wide = innerWidth; if (el.offsetWidth) sizes(); } });

    /* ---- 1問 ---- 
     * paper は問題の紙。no は題名の上の小さい字、a は選んだ答え（まだなら null）、foot は答えたあとに下へ出すもの。verdict は、正誤と理由と、次へ進むボタン。n は続けて正解した数 */
    const hits = (n, s = '') => n > 1 ? `<i class="q-run" style="--c:${window.CHEER.hue(n)}">${n}問連続${s}</i>` : '';
    function paper(q, a, no, foot) {
      const done = a != null, words = q.kind in text, txt = q.opts && (q.txt || !(u.opt && !isTerm(q)));
      return `<div class="box q-card">${window.SOUND ? window.SOUND.button() : ''}<h3><small>${no}</small>${soft(title(q))}</h3>${words ? `<p class="q-hint">${say(q)}</p>` : u.body(q, done)}
        ${q.opts ? `<div class="q-opts${txt ? ' txt' : ''}${q.opts.length === 3 ? ' three' + (q.opts.every(o => String(o).length < 4) ? ' abc' : '') : ''}">${q.opts.map(c => `<button type="button" class="opt${done && eq(c, q.c) ? ' good' : done && eq(c, a) ? ' bad' : ''}" data-ans="${c}"${done ? ' disabled' : ''}>${txt ? (isTerm(q) ? fold(qn(q, c)) : soft(qn(q, c))) : u.opt(q, c)}</button>`).join('')}</div>` : ''}
        <div aria-live="polite">${foot}</div></div>`;
    }
    /* 正しい答えが文のときは、かぎかっこで囲んで、続く理由と分ける */
    const quote = q => { const s = String(qn(q, q.c)); return /から$|。/.test(s) ? `「${s}」` : s; };
    const verdict = (q, a, n, go) => { const right = eq(a, q.c); return `<div class="q-next"><p class="say"><b class="${right ? 'o' : 'x'}">${right ? '正解' : '不正解'}</b>${right ? hits(n) : ''}　${right ? '' : q.kind === 'tap' ? `押した所は${qn(q, a)}。` : `正しくは${quote(q)}。`}${why(q)}</p><button type="button" class="btn main" data-next>${go}</button></div>`; };
    function card() {
      const N = Z.qs.length, q = Z.qs[Z.i], a = Z.ans, done = a != null, words = q.kind in text;
      const reply = q.write
        ? (Z.open ? `<div class="q-ans"><p class="q-a" tabindex="-1">${qn(q, q.c)}</p>${isTerm(q) && say(q) === why(q) ? '' : `<p class="say">${why(q)}</p>`}</div><div class="q-opts txt two"><button type="button" class="opt" data-mark="1">書けた</button><button type="button" class="opt" data-mark="0">書けなかった</button></div>`
          : '<div class="q-next"><p class="say">紙に書いてから、答えを見る。</p><button type="button" class="btn main" data-open>答えを見る</button></div>')
        : done ? verdict(q, a, run(), Z.i + 1 >= N ? '結果を見る' : '次へ') : '';
      el.innerHTML = `<div class="q-bar" role="img" aria-label="${N}問中${Z.i + 1}問目">${Z.qs.map((_, i) => `<i class="${i < Z.res.length ? (Z.res[i] ? run() > 1 && i >= Z.res.length - run() ? 'o hot' : 'o' : 'x') : i === Z.i ? 'now' : ''}"></i>`).join('')}</div>
        ${paper(q, a, `${Z.i + 1} / ${N}${done ? '' : hits(run(), '中')}`, reply)}
        <p class="q-quit"><button type="button" data-quit>${Z.res.length ? 'ここでやめて、結果を見る' : BACK}</button></p>`;
      if (!words && u.after) u.after(q, done, a, answer, el);
      const n = done ? $('[data-next]', el) : Z.open ? $('.q-a', el) : null, end = done ? n.parentNode : Z.open ? $('.q-opts', el) : null;      // 答えたあとは、「次へ」だけでなく、解説の終わりまで見せる
      if (n) { n.focus({ preventScroll: true }); if (end.getBoundingClientRect().bottom > innerHeight) end.scrollIntoView({ block: 'end', behavior: calm.matches ? 'auto' : 'smooth' }); }
    }

    /* ---- まとめのクイズ ----
     * 「まずこの◯つ」のいちばん下に出す（common.js の startSheet が呼ぶ）。first の問題を、項目の順に1問ずつ。はじめから1問目が見えていて、正解するたびに、上の明かりが1つともる。
     * 前に正解した問題はとばす。全部正解ずみなら「もう一度」だけを出す。図は、画面に近づいてから描く
     * 問題の下の行（.st-see）を押すと、上の同じ番号の説明へとぶ。とんだ先の説明の下には、いまの問題へ戻る行（.st-back）を出す。題名は答えの手がかりになるので、答えたあとだけ出す */
    window.quiz.first = root => {
      const base = FIRSTS.map(id => all().find(q => q.id === id)).filter(Boolean), N = base.length, bar = () => $('.top').getBoundingClientRect().bottom; if (!N) { root.remove(); return; }
      let F = null, live = false, hit = 0;
      const begin = L => { F = L.length ? { qs: L.map(ready), i: 0, res: [], a: null } : null; hit = 0; };
      const now = () => F && F.qs[F.i], miss = () => F.qs.filter((q, i) => !F.res[i]);
      const items = root.parentNode.querySelectorAll('ol.st > li'), nth = () => FIRSTS.indexOf(now().id), name = k => $('h3', items[k]).innerHTML.replace(/^<i>.*?<\/i>/, '');
      const see = k => items[k] ? `<button type="button" class="st-see" data-read="${k}"><span>${F.a == null ? `<b>上の「${k + 1}」の説明を見る</b>` : `<small>上の「${k + 1}」の説明を見る</small><b>${soft(name(k))}</b>`}</span></button>` : '';
      /* far は、あと何px動かすか。答えたあとの自動の動きのとちゅうで押されると、Safari では次のコマで元の所へ引き戻されるので、0.25秒のあいだ、コマごとに合わせ直す。
       * クイズの面の高さは、正解のゆれに左右されない offsetTop で測る（ゆれている面の中のものの offsetTop は、基準が変わるので使えない） */
      let trip = 0; const move = far => { const my = ++trip, t = performance.now(), go = () => { if (my !== trip) return; const d = far(); if (Math.abs(d) >= 1) scrollTo({ top: scrollY + d, behavior: 'instant' }); if (performance.now() - t < 250) requestAnimationFrame(go); }; go(); };
      const high = () => root.offsetTop - scrollY; let back = null, from = 0;      // high はクイズの面の高さ、back は戻る行、from は、とぶ前の high
      const unback = () => { if (back) { back.parentNode.classList.remove('seen'); back.remove(); back = null; } };
      function jump(k) {
        window.CHEER.hush(); unback(); from = high(); const li = items[k], h = $('h3', li);      // 正解の光が、説明の上に残らないように消す
        back = document.createElement('button'); back.type = 'button'; back.className = 'st-back'; back.innerHTML = `<span>クイズの${k + 1}問目に戻る</span>`; li.append(back); li.classList.add('seen');
        back.onclick = () => { unback(); move(() => high() - from); $('.st-see', root).focus({ preventScroll: true }); };
        h.tabIndex = -1; h.focus({ preventScroll: true }); move(() => li.getBoundingClientRect().top - $('.top').offsetHeight - 10);
      }
      function draw() {
        const q = now(), done = F && F.a != null, full = base.every(x => P.has(x.id));
        root.innerHTML = `<header><h3>${FIRST}つ読んだら、<em>クイズ</em></h3><p>${full ? '全部の明かりがついた。' : `上の${FIRST}つを読めば、全部解ける。`}</p><ol class="st-lamps" aria-label="${N}問中${base.filter(x => P.has(x.id)).length}問 正解済み">${base.map(x => `<li${q && q.id === x.id ? ' class="now"' : ''}>${P.lamp(x.id)}</li>`).join('')}</ol></header>
          ${q ? paper(q, F.a, `${base.findIndex(x => x.id === q.id) + 1} / ${N}${done ? '' : hits(hit, '中')}`, done ? verdict(q, F.a, hit, F.i + 1 < F.qs.length ? '次へ' : '結果を見る') : '')
          : `${F ? `<div class="gm q-res"><div class="gm-place"><h3 role="heading" aria-level="4">結果</h3><p><b>${F.res.filter(Boolean).length}</b><small>/ ${F.qs.length}問正解</small></p></div></div>` : ''}<div class="q-go">${F && miss().length ? `<button type="button" class="btn main" data-miss>間違えた${miss().length}問をもう一度</button>` : '<button type="button" class="btn" data-again>もう一度解く</button>'}</div>`}`;
        if (q) $('.q-card', root).insertAdjacentHTML('beforeend', see(nth())); art();
      }
      /* 図。中の id は、#quiz の中の図とぶつからないように、いつも消す（図は、近づいたときに、もう一度 draw で描く） */
      function art() { const q = now(); if (live && q && !(q.kind in text) && u.after) u.after(q, F.a != null, F.a, pick, root); root.querySelectorAll('[id^="q-"]').forEach(x => x.removeAttribute('id')); }
      function pick(c) {
        if (F.a != null) return; const q = now(), ok = eq(c, q.c); if (!F.res.length) window.STATS.log('first_start'); F.a = c; F.res.push(ok); hit = ok ? hit + 1 : 0; const old = note(q, ok); draw();
        const n = $('[data-next]', root), end = $('.st-see', root) || n.parentNode; n.focus({ preventScroll: true }); if (end.getBoundingClientRect().bottom > innerHeight) end.scrollIntoView({ block: 'end', behavior: calm.matches ? 'auto' : 'smooth' }); if (ok) party(root, hit, old);
      }
      /* 次の問題や結果を、上のバーのすぐ下から見せる */
      const show = () => { const y = $('.q-card, .q-res', root).getBoundingClientRect().top; if (y < bar() || y > innerHeight * .4) scrollBy({ top: y - bar() - 12, behavior: 'instant' }); };
      root.addEventListener('click', e => {
        const b = e.target.closest('button'), d = b && !b.disabled && b.dataset; if (!d) return;
        if (d.ans != null) return pick(d.ans); if (d.read != null) return jump(+d.read); if (d.next == null && d.miss == null && d.again == null) return;
        window.CHEER.hush(); unback(); if (d.next != null) { F.i++; F.a = null; } else begin(d.miss != null ? miss() : base); draw(); show(); if (now()) return;
        const box = $('.gm-place', root); window.STATS.log('first_done'); window.CHEER.quiz(box, $('p > b', box), { hit: F.res.filter(Boolean).length, n: F.qs.length, end: true }, calm.matches || document.hidden, calm.matches && !document.hidden);
      });
      begin(base.filter(q => !P.has(q.id))); draw();
      new IntersectionObserver((E, o) => { if (E.some(x => x.isIntersecting)) { o.disconnect(); live = true; if (now()) draw(); } }, { rootMargin: '700px 0px' }).observe(root);
    };
    /* #start/quiz で来たとき、まとめのクイズを見せる */
    const toFirst = () => { if (location.hash !== '#start/quiz') return; history.replaceState(null, '', '#start'); setTimeout(() => { const x = $('#st-q'); if (x) scrollTo(0, x.getBoundingClientRect().top + scrollY - $('.top').offsetHeight - 8); }); };
    addEventListener('hashchange', toFirst); addEventListener('load', toFirst);

    /* #quiz/core で来たとき。解いているとちゅうなら、消さずにそのつづきを出す */
    function toCore() { if (location.hash !== '#quiz/core') return; history.replaceState(null, '', '#quiz'); if (Z && !Z.over && Z.i < Z.qs.length) return; Z = null; if (u.core) set.c = 'core'; }
    const render = () => { toCore(); eye.disconnect(); near.clear(); const w = where(); if (w) listAll(w); else if (!Z) setup(); else if (Z.over || Z.i >= Z.qs.length) result(); else card(); };
    /* 画面が入れかわって、先頭が上のバーにかくれたとき、先頭へもどす */
    const top = () => { const bar = $('.top'); if (el.getBoundingClientRect().top < (bar ? bar.offsetHeight : 0)) window.scrollTo(0, 0); };

    /* 間違えた問題の一覧に足すか、消す。正解した重要問題とまとめのクイズは、進みぐあいにも数える。もどり値は、前に間違えた問題か */
    function note(q, ok) { const M = read('miss', []), L = M.filter(x => x !== q.id), back = L.length < M.length; if (!ok) L.push(q.id); save('miss', L); seen.add(q.id); if (ok && (isCore(q) || FIRSTS.includes(q.id))) P.add(q.id); return back; }
    /* 正誤をつける。back は、前に間違えた問題か（解き直しでは、全部がそうなので数えない） */
    function mark(ok) { const back = note(Z.qs[Z.i], ok); Z.back = !Z.redo && back; Z.res.push(ok); }
    function answer(c) { if (!Z || Z.ans != null) return; Z.ans = c; mark(eq(c, Z.qs[Z.i].c)); render(); cheer(); }
    /* 正解の演出。光は押した所から出す。キーボードで答えたときは、正解の選択肢から */
    let at = null; addEventListener('pointerdown', e => { at = [e.clientX, e.clientY]; }, true); addEventListener('keydown', () => { at = null; }, true);
    function party(box, n, back, low) {
      const o = $('.opt.good', box), b = (o || $('.q-card', box)).getBoundingClientRect(); if (o && !calm.matches) o.classList.add('pop');
      window.CHEER.run(n, { at: at || [b.left + b.width / 2, b.top + b.height / 2], to: $('.q-run', box) || $('.say b.o', box) || [...box.querySelectorAll('.q-bar .o')].pop(), back, low, calm: calm.matches, box });
    }
    const cheer = low => { if (Z.res[Z.res.length - 1]) party(el, run(), Z.back, low); };
    function next() { window.CHEER.hush(); Z.i++; Z.ans = null; Z.open = false; render(); top(); }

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
      if (document.querySelector('.q-lit.fin')) window.CHEER.hush();      // 結果の演出のとちゅうで、キーボードから下のボタンを押したとき
      if (d.start != null) start(core() ? shuffle(pool()) : draw(pool(), set.n));
      if (d.rest != null) start(shuffle(pool().filter(q => !P.has(q.id))));
      if (d.redo != null) start(shuffle(missed()).slice(0, MOST), true);
      if (d.again != null) { const L = Z.qs.slice(0, Z.res.length).filter((q, i) => !Z.res[i]).map(q => all().find(x => x.id === q.id)); start(shuffle(L), true); }
      if (d.setup != null) { Z = null; render(); top(); }
      if (d.share != null) share(b);
      if (d.sound != null) b.setAttribute('aria-pressed', window.SOUND.toggle());
      if (d.ans != null) answer(d.ans);
      if (d.open != null) { Z.open = true; render(); }
      if (d.mark != null) { mark(d.mark === '1'); next(); if (Z.i < Z.qs.length) cheer(true); }      // 最後の問題は、すぐに結果が出るので、結果の演出だけにする
      if (d.next != null) next();
      if (d.quit != null) { if (Z.res.length) { Z.over = true; } else Z = null; render(); top(); }
      if (d.term != null) addEventListener('hashchange', () => setTimeout(() => find(d.term), 0), { once: true });
    });
    /* 一覧表の、その名前の行へ行き、色をつける */
    function find(n) { const t = [...document.querySelectorAll('#list tbody :is(th, td)')].filter(x => x.textContent === n).pop(); if (!t) return; document.querySelectorAll('#list tr.hit').forEach(x => x.classList.remove('hit')); t.parentNode.classList.add('hit'); t.scrollIntoView({ block: 'center' }); }

    window.quiz.test = { u, all, ready, draw, set, pool, start, title, say, qn, why, href, see, answer, items, groups, noteOf, firsts: FIRSTS, now: () => Z && Z.qs[Z.i] };      // 点検のときに、外から中身を見る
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
