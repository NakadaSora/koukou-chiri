/* 都市あてゲーム「どこの都市？」。最初に、雨温図をふくむ3枚を配る。わからなければ、あと2枚まで引き、地図に出ている候補の都市から1つを選んで答える。
 * 1回目で正解なら、カードの枚数で決まる満点。まちがえると、残りのカードが全部開いて、もう1回だけ選べる。当たれば1000点、はずれたら0点。ルールの数字と、都市ごとのカードは game-content.js
 * アドレスに ?seed=数字 を付けると、都市もカードも毎回同じになる（確かめるとき用）
 * 「今日の5都市」は、日本時間の日付から都市もカードも決めるので、全員が同じ問題になる。1日1回だけで、途中でとじても続きから。人数と順位は rank.js */
(function () {
  'use strict';
  const { $, fmt, store } = window.CHIRI, D = window.GAME, ST = window.GAME_STATS;
  const stat = $('#stat'), back = $('#home'), cards = $('#cards'), act = $('#act');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const at = c => window.STATIONS.find(s => s.name === c.id), zero = v => String(v).replace(/\.0$/, ''), num = n => Math.round(n).toLocaleString();

  /* ==== 出題 ==== */
  const ask = new URLSearchParams(location.search), seed = ask.get('seed');
  let rand = Math.random;
  const seeded = n => () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rand() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  /* 弱いヒントから順に、強さごとに1枚。同じ種類は2枚出さない */
  function deal(c) {
    const out = [{ lv: 1, k: 'rain', link: 'climate.html#map/' + at(c).k }];
    [2, 3, 4, 5].forEach(lv => { const L = mix(c.cards.filter(x => x.lv === lv)); out.push(L.find(x => !out.some(o => o.k === x.k)) || L[0]); });
    return out;
  }
  /* 「今日の5都市」。日付は日本時間の通し番号。全部の都市を1回ずつ並べた列をつないでいき、1日に5つずつ使う。つなぎ目でも、一度出た都市は、そのあと2日は出さない。
   * 都市を足しても前の日までの問題が変わらないように、使う都市の数を日ごとに決める（D.days）。手元では ?day=番号 で別の日を試せる */
  const pinned = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && +ask.get('day'), today = () => pinned || Math.floor((Date.now() + 324e5) / 864e5);
  function dayCities(day) {
    let L = [], r = 0; const near = 3 * D.per, days = D.days || [[20815, D.cities.length]];      // 公開の途中で、前の都市のデータと組み合わさっても動くように
    days.forEach(([from, n], i) => {
      if (day < from) return;
      const next = days[i + 1], end = L.length + (Math.min(day, next ? next[0] - 1 : day) - from + 1) * D.per;
      while (L.length < end) { rand = seeded(r++ * 7919 + 11); const M = mix(D.cities.slice(0, n)), tail = L.slice(-near), head = M.filter(c => !tail.includes(c)).slice(0, near); L = L.concat(head, M.filter(c => !head.includes(c))); }
      L.length = end;
    });
    return L.slice(-D.per);
  }
  function pickCities() {
    if (seed) return mix(D.cities).slice(0, D.per);
    const hide = kept().res.length < D.per ? dayCities(today()) : []; rand = Math.random;      // 「今日の5都市」がまだなら、その答えを練習で見せない
    const last = (store.get('chiri-game-last') || '').split(','), L = mix(D.cities.filter(c => !hide.includes(c))), out = L.filter(c => !last.includes(c.id)).concat(L.filter(c => last.includes(c.id))).slice(0, D.per);      // 最近のゲームで出なかった都市を先に
    store.set('chiri-game-last', last.concat(out.map(c => c.id)).filter(Boolean).slice(-D.cities.length / 2).join(',')); return out;      // 都市の半分までおぼえる。全部おぼえると、出る組がいつも同じになる
  }

  /* ==== 候補の都市 ====
   * 正解のほかに、雨温図が似た都市を3つ、近くの都市を2つ、残りを世界から選ぶ。雨温図だけでは決まらず、ほかのカードが決め手になるようにするため。
   * スマホのどの幅（SIZES）でも、印が重ならず、名前が全部読める組み合わせだけを使う。見つからなければ、似た都市と近くの都市を1つずつへらす（MIX）。
   * 画面の大きさでは変えないので、同じ seed なら誰でも同じ候補になる */
  const ALL = window.STATIONS.filter(s => s.p), SIZES = [360, 368, 375, 384, 390, 393, 402, 412, 414, 428, 430], MIX = [[3, 2], [2, 2], [2, 1], [1, 1], [0, 0]], TRY = 150;
  const spot = (s, w) => ({ x: ((s.lon - 150 + 540) % 360) * w / 360, y: (window.GeoMap.yOf(s.lat) - window.GeoMap.yOf(83.5)) * w / 360, w: [...s.name].length * 10.5 + 10 });
  const apart = (a, b) => { const p = spot(a, 360), q = spot(b, 360); return Math.hypot(p.x - q.x, p.y - q.y) >= 17; };
  const legible = L => SIZES.every(w => window.GeoMap.tags(L.map(s => spot(s, w)), w, w * .517, true).every(Boolean));
  const unlike = (a, b) => a.t.reduce((x, t, i) => x + ((t - b.t[i]) / 3) ** 2 + ((Math.sqrt(a.p[i]) - Math.sqrt(b.p[i])) / 2) ** 2, 0);
  function choices(c, past) {
    const me = at(c), L = ALL.filter(s => s !== me && !past.includes(s.name)), by = f => L.slice().sort((a, b) => f(a) - f(b)), like = by(s => unlike(me, s)).slice(0, 12), near = by(s => gap([me.lon, me.lat], [s.lon, s.lat])).slice(0, 12); let out;
    for (const [a, b] of MIX) for (let t = 0; t < TRY; t++) {
      out = [me]; const add = (from, n) => mix(from).forEach(s => { if (n > 0 && !out.includes(s) && out.every(o => apart(o, s))) { out.push(s); n--; } });
      add(like, a); add(near, b); add(L, D.choices - out.length); out = mix(out);
      if (out.length === D.choices && legible(out)) return out;
    }
    return out;
  }

  /* ==== 得点 ==== */
  const RAD = Math.PI / 180;
  const gap = (a, b) => { const h = Math.sin((b[1] - a[1]) * RAD / 2) ** 2 + Math.cos(a[1] * RAD) * Math.cos(b[1] * RAD) * Math.sin((b[0] - a[0]) * RAD / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(h))); };
  const full = n => D.max[n - D.deal], LAST = D.deal + D.max.length - 1;      // n 枚で答えたときの満点と、カードの最大の数

  /* ==== カードの中身 ==== */
  const bars = L => `<ul class="gm-bars">${L.map(([name, v, color]) => `<li><span>${name}</span><i style="--v:${v / Math.max(...L.map(x => x[1]))};--z:${color}"></i><b>${zero(v)}%</b></li>`).join('')}</ul>`;
  function pyramid(k) {
    const p = ST[k].pyr, W = 230, H = 132, max = Math.max(...p), h = H / 21, half = W / 2 - 1, col = i => i < 3 ? '#37b98a' : i < 13 ? '#5b9df5' : '#f2a22e';
    const bar = (v, i, s) => { const w = v / max * half; return `<rect x="${(s < 0 ? W / 2 - .5 - w : W / 2 + .5).toFixed(1)}" y="${(H - (i + 1) * h + .4).toFixed(1)}" width="${w.toFixed(1)}" height="${(h - .8).toFixed(1)}" fill="${col(i)}"/>`; };
    return `<div class="gm-pyr"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="人口ピラミッド。15歳未満は${ST[k].age[0]}%、65歳以上は${ST[k].age[1]}%">${p.slice(0, 21).map((v, i) => bar(v, i, -1)).join('')}${p.slice(21).map((v, i) => bar(v, i, 1)).join('')}</svg>
      <dl><dt style="--z:#f2a22e">65歳以上</dt><dd>${zero(ST[k].age[1])}%</dd><dt style="--z:#37b98a">15歳未満</dt><dd>${zero(ST[k].age[0])}%</dd></dl></div>`;
  }
  const body = (c, x) => x.text ? `<p>${x.text}</p>` : {
    rain: () => { const s = at(c), sum = a => a.reduce((x, y) => x + y, 0); return `<dl class="gm-year"><div><dt>年平均気温</dt><dd>${(sum(s.t) / 12).toFixed(1).replace('-', '−')}℃</dd></div><div><dt>年降水量</dt><dd>${num(sum(s.p))}mm</dd></div></dl>` + window.climagraph(s, { w: 340, h: 188, secret: !G.done }); },
    pyr: () => pyramid(c.k),
    power: () => bars(Object.entries(ST[c.k].power).slice(0, 4).map(([k, v]) => [D.power[k][0], v, D.power[k][1]])),
    jobs: () => bars(ST[c.k].jobs.map((v, i) => [D.jobs[i][0], v, D.jobs[i][1]])),
    top: () => bars(ST[c.k].top.map(([k, v]) => [D.goods[k][0], v, D.goods[k][1]])),
    rank: () => `<ul class="gm-rank">${x.items.map(i => { const [n, v] = ST[c.k].rank[i]; return `<li><span>${D.rank[i]}</span><b>世界${n}位</b><small>${Math.round(v)}%</small></li>`; }).join('')}</ul>`
  }[x.k]();
  const link = (c, x) => x.link || (D.kinds[x.k].link || '').replace('{k}', c.k);
  const card = (c, x, i, cls) => `<article class="gm-card ${cls || ''}" data-k="${x.k}"><h3><b>${i + 1}</b>${D.kinds[x.k].name}</h3>${body(c, x)}${G.done && link(c, x) ? `<a class="gm-more" href="${link(c, x)}" target="_blank" rel="noopener">単元でくわしく見る</a>` : ''}</article>`;

  /* ==== 地図 ==== */
  const stage = $('#stage'); let goBtn = null;
  const map = new window.GeoMap(stage, { center: [150, 12], around: true, four: true, slop: 10, muted: '#5d7f8e', onMarker: id => aim(id), onPick: () => { const id = hit(...at0); if (id) aim(id); }, onPlace: () => { if (goBtn) beside(); } });
  map.show('border', true);
  $('#zoom').addEventListener('click', e => { const b = e.target.closest('[data-zoom]'); if (b) +b.dataset.zoom ? map.zoomBy(+b.dataset.zoom) : map.view(null); });
  $('#layers').addEventListener('click', e => { const b = e.target.closest('[data-layer]'); if (!b) return; const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); map.show(b.dataset.layer, on); });
  const ME = '#ffffff', GOAL = '#ffd35c';
  const pins = L => { hot(null); map.setMarkers(L.map(([s, color, label]) => ({ id: s.name, lon: s.lon, lat: s.lat, label: label || s.name, color }))); };
  const mark = (id, cls) => map.markers.forEach(m => m.el.classList.toggle(cls, m.id === id));
  function aim(id) {
    if (!G || G.done || G.over) return;
    if (G.miss && G.miss.name === id) return;
    G.guess = cur().opts.find(s => s.name === id); mark(id, 'sel'); map.markers.forEach(m => m.el.setAttribute('aria-pressed', m.id === id)); drawAct();
  }
  /* 押した所（画面での位置）の都市。印も名前も、そのまわり36pxも、いちばん近い都市になる。1回目にまちがえた都市がいちばん近ければ、選ばない */
  function hit(x, y) {
    if (!G || G.done || G.over) return null; let best = 36, id = null;
    const far = b => Math.hypot(Math.max(b.left - x, 0, x - b.right), Math.max(b.top - y, 0, y - b.bottom));
    map.markers.forEach(m => { if (m.el.hidden) return; const d = Math.min(far(m.el.getBoundingClientRect()), m.el.classList.contains('quiet') ? 99 : far(m.el.firstChild.getBoundingClientRect())); if (d < best) { best = d; id = m.id; } });
    return G.miss && G.miss.name === id ? null : id;
  }
  /* マウスを近づけると、押したときに選ばれる都市が光る。印は押す操作を受けず、下の地図でまとめて受ける（game.css） */
  let at0 = [0, 0], hotId = null;
  function hot(id) { if (id === hotId) return; hotId = id; if (map.markers) mark(id, 'hot'); stage.classList.toggle('on-land', !!id); }
  stage.addEventListener('pointerup', e => { at0 = [e.clientX, e.clientY]; }, true);
  stage.addEventListener('pointermove', e => { at0 = [e.clientX, e.clientY]; if (e.pointerType !== 'touch') hot(stage.classList.contains('dragging') ? null : hit(...at0)); });
  stage.addEventListener('pointerleave', () => hot(null));
  stage.parentNode.addEventListener('dblclick', e => { if (hit(e.clientX, e.clientY)) e.stopPropagation(); }, true);      // 都市を続けて押しても、地図を拡大しない
  /* 選んだ都市のすぐ横に出す「この都市で答える」。マウスで使う広い画面だけ。スマホでは地図が小さく、ほかの都市をかくすので出さない
   * 名前の右、左、下、上と、その少しずらした所のうち、ほかの都市や地図のボタンにいちばん重ならない所に置く */
  const wide = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 761px)');
  goBtn = document.createElement('button'); goBtn.type = 'button'; goBtn.className = 'btn main gm-spot'; goBtn.textContent = 'この都市で答える'; goBtn.hidden = true; stage.after(goBtn); goBtn.addEventListener('click', () => answer());
  function beside() {
    const m = G && G.guess && !G.done && !G.over && wide.matches && map.markers.find(q => q.id === G.guess.name); goBtn.hidden = !m || !m.el || m.el.hidden; if (goBtn.hidden) return;
    const o = stage.getBoundingClientRect(), box = e => { const b = e.getBoundingClientRect(); return [b.left - o.left, b.top - o.top, b.right - o.left, b.bottom - o.top]; }, both = q => { const a = box(q.el), b = q !== m && q.el.classList.contains('quiet') ? a : box(q.el.firstChild); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]; };
    const u = both(m), w = goBtn.offsetWidth, h = goBtn.offsetHeight, cx = (u[0] + u[2]) / 2, cy = (u[1] + u[3]) / 2, gap = 8, px = at0[0] - o.left, py = at0[1] - o.top;
    const no = [...map.markers.filter(q => q !== m && q.el && !q.el.hidden).map(both), ...['#layers', '#zoom'].map(q => box($(q)))];
    const cost = ([l, t], i) => l < 4 || t < 4 || l + w > map.w - 4 || t + h > map.h - 4 ? 1e6 + i : no.reduce((a, b) => a + Math.max(0, Math.min(l + w, b[2]) - Math.max(l, b[0])) * Math.max(0, Math.min(t + h, b[3]) - Math.max(t, b[1])), i) + (px > l - 4 && px < l + w + 4 && py > t - 4 && py < t + h + 4 ? 1e5 : 0);
    const P = [[u[2] + gap, cy - h / 2], [u[0] - gap - w, cy - h / 2], ...[u[3] + gap, u[1] - gap - h].flatMap(t => [cx - w / 2, u[0], u[2] - w, u[2], u[0] - w].map(l => [Math.max(6, Math.min(map.w - w - 6, l)), t])), ...[-1, 1].flatMap(k => [[u[2] + gap, cy - h / 2 + k * 14], [u[0] - gap - w, cy - h / 2 + k * 14]])], C = P.map(cost), [l, t] = P[C.indexOf(Math.min(...C))]; goBtn.style.transform = `translate(${Math.round(l)}px, ${Math.round(t)}px)`;
  }
  wide.addEventListener('change', () => beside());
  /* 正解（L の先頭）と、まちがえた都市が全部入るように寄せる */
  function frame(L) {
    const dx = L.map(s => ((s.lon - L[0].lon + 540) % 360) - 180), la = L.map(s => s.lat), x0 = Math.min(...dx), x1 = Math.max(...dx), y0 = Math.min(...la), y1 = Math.max(...la);
    const z = .5 * Math.min(map.w / map.k0 / Math.max(8, x1 - x0), map.h / map.k0 / Math.max(8, (y1 - y0) * 1.15));
    map.view(z <= 1.05 ? null : { lon: L[0].lon + (x0 + x1) / 2, lat: (y0 + y1) / 2, zoom: Math.min(3.6, z) });
  }
  const line = (a, b) => ({ from: a, to: b, color: GOAL, w: 2.4, bend: .12 });

  /* ==== 進行 ==== */
  let G = null, box = null;
  const cur = () => G.list[G.i], total = () => G.res.reduce((a, r) => a + r.pt, 0), best = () => +(store.get('chiri-game-best5') || 0);
  function start() {
    rand = seed ? seeded(+seed || 1) : Math.random;
    G = { list: build(pickCities()), i: 0, res: [] }; open();
  }
  const build = L => L.map((c, i) => ({ c, deck: deal(c), opts: choices(c, L.slice(0, i).map(q => q.id)) }));
  /* 「今日の5都市」の記録。答えた都市ごとの [点, カードの枚数, まちがえた数] と、途中の都市で引いた枚数と1回目のまちがい */
  function kept() {
    let d; try { d = JSON.parse(store.get('chiri-daily')); } catch (e) { }
    return d && d.day === today() ? d : { day: today(), id: [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join(''), res: [], n: D.deal, miss: '', saved: false };
  }
  const keep = o => { if (G.day) store.set('chiri-daily', JSON.stringify(Object.assign(G.day, o))); };
  function daily() {
    const day = kept(), L = dayCities(day.day); rand = seeded(day.day);
    const list = build(L); G = { day, list, i: Math.min(day.res.length, D.per - 1), res: day.res.map(([pt, n, miss], i) => ({ c: L[i], pt, hit: pt > 0, n, miss })) };
    if (day.res.length < D.per) open(); else finish();
  }
  function open() {
    Object.assign(G, { n: G.day ? G.day.n : D.deal, guess: null, miss: null, done: false }); pins(cur().opts.map(s => [s, ME])); map.setFlows([]); map.view(null);
    cards.className = 'gm-cards'; cards.innerHTML = cur().deck.slice(0, G.n).map((x, i) => card(cur().c, x, i, 'new')).join(''); rewind(); drawStat(); if (G.day && G.day.miss) fail(cur().opts.find(s => s.name === G.day.miss)); else drawAct(); toTop();
  }
  function draw() {
    if (G.done || G.miss || G.n >= LAST) return;
    cards.insertAdjacentHTML('beforeend', card(cur().c, cur().deck[G.n], G.n, 'new')); G.n++; keep({ n: G.n }); drawAct(); show(cards.lastElementChild);
  }
  /* 残りのカードを全部開いて、その1枚目が見えるようにする */
  function openRest() {
    const n = G.n; G.n = LAST; G.rest = LAST - n; if (!G.rest) return;
    cards.insertAdjacentHTML('beforeend', cur().deck.slice(n).map((x, i) => card(cur().c, x, i + n, 'new')).join('')); show(cards.children[n]);
  }
  /* 新しいカードが見えるところまで、カードの列だけを動かす。ブラウザの「なめらかに動かす」は、途中で最初に戻しても残りの動きでずれるので、自分で動かす */
  let roll = 0;
  const halt = () => { cancelAnimationFrame(roll); roll = 0; }, rewind = () => { halt(); cards.scrollTo(0, 0); };
  function show(el) {
    halt(); const side = cards.scrollWidth > cards.clientWidth + 1, k = side ? 'scrollLeft' : 'scrollTop', from = cards[k], to = Math.max(0, Math.min(side ? el.offsetLeft - 14 : el.offsetTop - cards.offsetTop - 12, side ? cards.scrollWidth - cards.clientWidth : cards.scrollHeight - cards.clientHeight));
    if (calm.matches || document.hidden) { cards[k] = to; return; } const t0 = performance.now();
    const step = t => { const f = Math.max(0, Math.min(1, (t - t0) / 380)); cards[k] = from + (to - from) * (1 - (1 - f) ** 3); roll = f < 1 ? requestAnimationFrame(step) : 0; }; roll = requestAnimationFrame(step);
  }
  ['pointerdown', 'wheel', 'touchstart'].forEach(e => cards.addEventListener(e, halt, { passive: true }));      // 自分で動かしはじめたら止める
  const toTop = () => { if (scrollY > 0) scrollTo({ top: 0, behavior: 'instant' }); };
  /* その都市の決め手（5枚目のカード）。正解した人は、引かなかったカードを読まずに進みがちなので、答え合わせと結果に必ず1行で出す */
  const point = c => c.cards.find(x => x.lv === 5);
  /* 1回目のまちがい。残りのカードを開いて、もう1回だけ選べる */
  function fail(g) {
    keep({ miss: g.name }); G.miss = g; G.guess = null; mark(null, 'sel'); mark(g.name, 'out'); map.markers.forEach(m => { m.el.setAttribute('aria-pressed', false); if (m.id === g.name) m.el.setAttribute('aria-disabled', true); }); openRest(); drawAct();
  }
  function answer() {
    if (!G.guess || G.done) return;
    const { c, deck } = cur(), s = at(c), g = G.guess, hit = g === s;
    if (!hit && !G.miss) { fail(g); return; }
    const bad = [G.miss, hit ? null : g].filter(Boolean), pt = !hit ? 0 : G.miss ? D.again : full(G.n), who = q => `${q.name}（${q.country}）`; G.done = true; G.res.push({ c, pt, hit, n: G.n, miss: bad.length }); if (G.day) keep({ res: [...G.day.res, [pt, G.n, bad.length]], n: D.deal, miss: '' });
    const all = deck.slice(0, LAST - 1).map((x, i) => card(c, x, i)), rest = all.slice(G.n), old = all.slice(0, G.n);      // まだ見ていないカードを先に。5枚目は決め手として上に出すので、並べない
    pins([[s, GOAL], ...bad.map((q, i) => [q, ME, `${i + 1}回目：${q.name}`])]); mark(s.name, 'goal'); map.setFlows(bad.map(q => line([q.lon, q.lat], [s.lon, s.lat]))); frame([s, ...bad]);
    const tip = point(c), sure = G.miss ? '2回目で正解' : `カード${G.n}枚`;
    cards.innerHTML = `<section class="gm-res"><h2>${c.id}<small>${c.land}</small></h2><p class="gm-pt"><strong class="${hit ? 'o' : 'x'}">${hit ? '正解' : '不正解'}</strong><b id="pt">${num(pt)}</b>点${hit ? `<small>${sure}</small>` : ''}</p>
        <p class="gm-tip"><b>決め手</b>${tip.text}</p>${bad.length ? `<p class="gm-km">${hit ? '1回目' : 'あなた'}の答えは${bad.map(who).join('と')}</p>` : ''}<p>${fmt(c.why.replace(/気候\]\]/, `$&（${s.k}）`)).replace(/class="key"/g, 'class="gm-key"')}</p>${tip.link ? `<a class="gm-more" href="${tip.link}" target="_blank" rel="noopener">決め手を単元でくわしく見る</a>` : ''}</section>`
      + (rest.length ? `<p class="gm-rest">引かなかったカード</p>${rest.join('')}<p class="gm-rest">引いたカード</p>` : '') + old.join('');
    cards.className = 'gm-cards done'; rewind(); drawStat(); drawAct(); toTop(); count($('#pt'), pt);
  }
  function count(el, to) {
    if (calm.matches || document.hidden) return; const t0 = performance.now();
    const step = t => { if (!el.isConnected) return; const f = Math.min(1, (t - t0) / 700); el.textContent = num(to * (1 - (1 - f) ** 3)); if (f < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
  }
  function next() { if (G.i + 1 < D.per) { G.i++; open(); } else finish(); }
  function finish() {
    const sum = total(), was = best(), up = !G.day && sum > was; if (up && !seed) store.set('chiri-game-best5', sum); G.over = true;
    pins(G.res.map(r => [at(r.c), GOAL])); map.setFlows([]); map.view(null);
    cards.className = 'gm-cards end'; cards.innerHTML = `<section class="gm-res">${G.day && window.RANK ? '<div class="gm-place" id="place" role="status"></div>' : ''}<h2>${G.day ? `今日の5都市<small>${dateOf(G.day.day)}</small>` : '結果'}</h2><p class="gm-pt"><b id="pt">${num(sum)}</b>点<small>${num(D.max[0] * D.per)}点満点</small></p><p class="gm-km"><b>${G.res.filter(r => r.hit).length} / ${D.per}都市 正解</b>${G.day ? '次は午前0時から' : up ? was ? `最高記録。前の記録は${num(was)}点` : '最初の記録' : was ? `これまでの最高は${num(was)}点` : ''}</p>
      <ul class="gm-list">${G.res.map(r => `<li><span><b>${r.c.id}</b><small>${!r.hit ? '不正解' : r.miss ? '2回目で正解' : `<span>正解</span><span>カード${r.n}枚</span>`}</small></span><i style="--v:${r.pt / D.max[0]}"></i><b>${num(r.pt)}</b><p>${point(r.c).text}</p></li>`).join('')}</ul></section>`;
    rewind(); drawStat(); drawAct(); toTop(); count($('#pt'), sum); if (G.day) place();
  }
  /* 人数と順位。点数を1回だけ送ってから数える。開き直すたびに、今の順位に変わる。
   * 数えている間は数字が回り、だんだんおそくなって、自分の順位で止まる。動きをへらす設定のときは、回さずに出す */
  const GAL = window.GAL && window.GAL.on, wait = ms => new Promise(r => setTimeout(r, ms));
  async function place() {
    const g = G, d = g.day, el = $('#place'), pt = total(); if (!el) return;
    el.className = 'gm-place'; el.innerHTML = '<h3>今日の順位</h3><p aria-hidden="true"><b>–</b><small>位</small><span>/</span><i>–</i><small>人</small></p>';
    const me = el.querySelector('b'), all = el.querySelector('i'), still = calm.matches || document.hidden, t0 = performance.now(), any = (max, not) => { let v; do v = 1 + Math.random() * max | 0; while (v === not); return num(v); };
    const roll = still ? 0 : setInterval(() => { me.textContent = any(99); all.textContent = any(99); }, 55);
    try {
      if (!d.saved) { await window.RANK.send(d.day, d.id, pt); if (G === g) keep({ saved: true }); else d.saved = true; }
      const r = g.rank = await window.RANK.place(d.day, pt); if (!still) await wait(Math.max(0, 700 - (performance.now() - t0))); clearInterval(roll); if (!el.isConnected) return;
      all.textContent = num(r.all); el.classList.toggle('long', (num(r.n) + num(r.all)).length > 6);
      if (!still) for (const ms of [60, 70, 85, 105, 135, 180, 250, 340]) { me.textContent = any(Math.max(9, r.all), r.n); await wait(ms); }
      if (!el.isConnected) return; me.textContent = num(r.n); el.classList.add('on', 'n' + Math.min(4, r.n));
      el.querySelector('p').removeAttribute('aria-hidden');
      if (GAL) el.insertAdjacentHTML('beforeend', `<p class="g-say">${r.n === 1 ? 'さいきょー♡ 天才すぎ' : r.n < 4 ? 'やば♡ つよすぎん？' : r.n * 2 <= r.all ? 'まぢいけてる♡ 推せる' : 'どんまい♡ 明日もあそぼ'}</p>${r.n === 1 ? '<svg class="g-crown" viewBox="0 0 64 44" aria-hidden="true"><path d="M8 38 4 12l15 11L32 5l13 18 15-11-4 26z"/><path d="M32 34c-5-3.5-6.5-5.5-6.5-8 0-3.5 4.5-4.5 6.5-1.3 2-3.2 6.5-2.2 6.5 1.3 0 2.5-1.5 4.5-6.5 8z"/></svg>' : ''}${'abcdef'.replace(/./g, '<i class="g-tw $&"></i>')}`);
      if (!still) pop(me, r.n === 1 ? 150 : r.n < 4 ? 100 : 60);
    } catch (e) { clearInterval(roll); if (el.isConnected) el.innerHTML = '<h3>順位を読みこめなかった</h3><button type="button" class="btn" data-do="place">もう一度</button>'; }
  }
  /* 紙ふぶき。数字の所から n 枚はじけて、画面の下へ落ちる。画面を押すじゃまはしない。ギャルモードでは、ハートと星になり、左右の下からも出る */
  const HEART = new Path2D('M0 8.5C-7 3.5-9.5 0-9.5-3.7-9.5-6.6-7.3-8.5-4.8-8.5c2 0 3.7 1.1 4.8 3 1.1-1.9 2.8-3 4.8-3 2.5 0 4.7 1.9 4.7 4.8 0 3.7-2.5 7.2-9.5 12.2z'), STAR = new Path2D('M0-11 1.8-1.8 11 0 1.8 1.8 0 11-1.8 1.8-11 0-1.8-1.8z');
  function pop(from, n) {
    const c = document.createElement('canvas'), k = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight, q = c.getContext('2d'), b = from.getBoundingClientRect(), C = GAL ? ['#ff1f8f', '#ff9fd0', '#ffffff', '#ffd23f', '#d58bff'] : ['#ffd35c', '#ff5fa2', '#4fd8ff', '#c6ff4a', '#ffffff'];
    c.className = 'gm-pop'; c.width = W * k; c.height = H * k; q.scale(k, k); document.body.append(c);
    const P = Array.from({ length: GAL ? n * 1.5 | 0 : n }, (_, i) => { const side = GAL && i >= n ? i % 2 ? 1 : -1 : 0, a = -Math.PI / 2 + (Math.random() - .5) * 2.6, v = 260 + Math.random() * 520; return { ...(side ? { x: side > 0 ? 0 : W, y: H * .9, u: side * (120 + Math.random() * W * .7), v: -500 - Math.random() * H * .8 } : { x: b.left + b.width / 2, y: b.top + b.height / 2, u: Math.cos(a) * v, v: Math.sin(a) * v }), g: GAL && (i % 3 ? HEART : STAR), r: Math.random() * 6, s: (Math.random() - .5) * 16, w: 5 + Math.random() * 6, c: C[i % C.length] }; });
    let last = performance.now(); const t0 = last;
    const step = t => {
      const dt = Math.min(.04, Math.max(0, (t - last) / 1000)), age = (t - t0) / 1000; last = t; if (age > 2.4 || !from.isConnected) { c.remove(); return; }
      q.clearRect(0, 0, W, H); q.globalAlpha = Math.min(1, (2.4 - age) * 2);
      P.forEach(p => { p.v += 900 * dt; p.u *= 1 - 1.1 * dt; p.x += p.u * dt; p.y += p.v * dt; p.r += p.s * dt; q.save(); q.translate(p.x, p.y); q.rotate(p.r); q.fillStyle = p.c; if (p.g) { q.scale(p.w / 9, p.w / 9); q.fill(p.g); } else { q.scale(1, Math.cos(p.r * 1.7)); q.fillRect(-p.w / 2, -p.w / 3, p.w, p.w * .66); } q.restore(); });
      requestAnimationFrame(step);
    }; requestAnimationFrame(step); setTimeout(() => c.remove(), 4000);
  }
  cards.addEventListener('click', e => { if (e.target.closest('[data-do=place]')) place(); });
  const dateOf = day => { const d = new Date(day * 864e5); return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日`; };
  /* 答えの都市名は入れない。スマホでは送る先を選ぶ画面、PCではコピー */
  async function share() {
    const r = G.rank, text = `ドパ地理　今日の5都市　${dateOf(G.day.day)}\n${G.res.map(x => !x.hit ? '🟥' : x.miss ? '🟨' : '🟩').join('')}　${num(total())}点${r ? `\n今日の順位 ${num(r.n)}位 / ${num(r.all)}人` : ''}`, url = location.origin + location.pathname, b = act.querySelector('[data-do=share]');
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text, url }); } catch (e) { } return; }
    try { await navigator.clipboard.writeText(text + '\n' + url); b.textContent = 'コピーした'; } catch (e) { b.textContent = 'コピーできなかった'; }
    setTimeout(() => { if (b.isConnected) b.textContent = '結果を送る'; }, 1800);
  }

  /* ==== 上の段と、下のボタン ==== */
  function drawStat() {
    if (back) back.hidden = !G; askQuit(false);
    stat.innerHTML = !G ? '<span>雨温図から、世界の都市をあてるゲーム</span>' : `<span class="gm-dots" role="img" aria-label="${D.per}都市中${Math.min(D.per, G.i + 1)}都市目">${G.list.map((_, i) => `<i class="${G.res[i] ? 'on' : i === G.i ? 'now' : ''}"></i>`).join('')}</span><span>${G.over ? 'おわり' : `${G.i + 1} / ${D.per}都市目`}</span><span>合計 <b>${num(total())}</b>点</span>`;
  }
  function drawAct() {
    beside();
    if (!G || G.over) {
      const d = kept(), ready = d.res.length < D.per, on = d.res.length || d.n > D.deal || d.miss, again = `<button type="button" class="btn" data-do="start">${G && !G.day ? 'もう一度練習' : '練習する'}</button>`;
      act.innerHTML = `<div>${again}${G && G.day ? '<button type="button" class="btn main" data-do="share">結果を送る</button>' : `<button type="button" class="btn main" data-do="daily">今日の5都市${ready ? on ? '<small>つづきから</small>' : '<small>1日1回</small>' : '<small>結果を見る</small>'}</button>`}</div>`; return;
    }
    if (G.done) { act.innerHTML = `<button type="button" class="btn main" data-do="next">${G.i + 1 < D.per ? '次の都市へ' : '結果を見る'}</button>`; return; }
    const go = `<button type="button" class="btn main" data-do="answer"${G.guess ? '' : ' disabled'}>${G.guess ? `${G.guess.name}<small>この都市で答える</small>` : '地図から都市を選ぶ'}</button>`;
    if (G.miss) { act.innerHTML = `<p role="status"><b class="x">不正解</b>${G.rest ? '残りのカードを全部開いた<br>' : ''}もう1回だけ選べる。当たれば<b>${num(D.again)}</b>点</p><div class="one">${go}</div>`; return; }
    act.innerHTML = `<p>いま答えると、最高<b>${num(full(G.n))}</b>点</p><div><button type="button" class="btn" data-do="draw"${G.n < LAST ? '' : ' disabled'}>${G.n < LAST ? `カードを引く<small>最高${num(full(G.n + 1))}点になる</small>` : 'カードはこれで全部'}</button>${go}</div>`;
  }
  act.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) ({ start, daily, share, draw, answer, next })[b.dataset.do](); });

  /* ==== 最初の画面 ==== */
  function home() {
    G = null; pins([]); map.setFlows([]); map.view(null);
    cards.className = 'gm-cards end'; cards.innerHTML = `<section class="gm-res gm-first"><h2>どこの都市？</h2><p>雨温図と2枚のカードを手がかりに、地図に出ている${D.choices}つの都市から、正解を1つ選ぶ。</p>
    <dl><dt>わからなければ</dt><dd>カードをあと${LAST - D.deal}枚まで引ける。引くほど、強いヒントになる。</dd>
    <dt>わかったら</dt><dd>地図の都市を押して選び、「この都市で答える」を押す。まちがえると、残りのカードが全部開いて、もう1回だけ選べる。</dd>
    <dt>得点</dt><dd>1回目で正解なら${num(D.max[0])}点。カードを引くと、${D.max.slice(1).map(num).join('点、')}点に下がる。2回目で正解なら${num(D.again)}点。</dd>
    <dt>今日の5都市</dt><dd>全員が同じ問題を、1日1回だけ解く。${window.RANK ? '遊んだ人数と順位が出る。送るのは点数だけで、名前は送らない。' : ''}</dd></dl>${best() ? `<p class="gm-km">これまでの最高は${num(best())}点</p>` : ''}</section>`;
    rewind(); drawStat(); drawAct(); toTop();
  }
  /* 上の段の「トップ」。今日の5都市は続きから始められるが、練習は途中の点が消えるので、進んでいたら、ボタンのすぐ下で先にたしかめる。
   * もう一度押す、「つづける」、ほかの所を押す、Esc のどれでも閉じる */
  function askQuit(on) { if (!back || !box) return; box.hidden = !on; back.setAttribute('aria-expanded', !!on); }
  if (back) {
    box = document.createElement('section'); box.className = 'gm-sure'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'トップへ戻るかの確認');
    box.innerHTML = '<p>この練習はここで終わり、点は残らない</p><div><button type="button" class="btn main">トップへ戻る</button><button type="button" class="btn">つづける</button></div>'; back.after(box);
    const [yes, no] = box.querySelectorAll('button'), close = () => { askQuit(false); back.focus(); };
    back.addEventListener('click', () => { if (!box.hidden) askQuit(false); else if (G.day || G.over || !(G.res.length || G.n > D.deal || G.miss)) home(); else { askQuit(true); yes.focus({ focusVisible: false }); } });
    yes.addEventListener('click', home); no.addEventListener('click', close);
    addEventListener('pointerdown', e => { if (!box.hidden && !box.contains(e.target) && !back.contains(e.target)) askQuit(false); }, true);
    addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) close(); });
  }
  if (!seed && kept().res.length >= D.per) daily(); else home();
})();
