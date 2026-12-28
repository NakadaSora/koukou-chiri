/* 都市あてゲーム「どこの都市？」。最初に、雨温図をふくむ3枚を配る。わからなければ、あと2枚まで引き、地図に出ている候補の都市から1つを選んで答える。
 * 1回目で正解なら、カードの枚数で決まる満点。まちがえると、残りのカードが全部開いて、もう1回だけ選べる。当たれば1000点、はずれたら0点。ルールの数字と、都市ごとのカードは game-content.js
 * アドレスに ?seed=数字 を付けると、都市もカードも毎回同じになる（確かめるとき用。全員が同じ問題を解く「今日の5都市」にも使える） */
(function () {
  'use strict';
  const { $, fmt, store } = window.CHIRI, D = window.GAME, ST = window.GAME_STATS;
  const stat = $('#stat'), cards = $('#cards'), act = $('#act');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const at = c => window.STATIONS.find(s => s.name === c.id), zero = v => String(v).replace(/\.0$/, ''), num = n => Math.round(n).toLocaleString();

  /* ==== 出題 ==== */
  const seed = new URLSearchParams(location.search).get('seed');
  let rand = Math.random;
  const seeded = n => () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rand() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  /* 弱いヒントから順に、強さごとに1枚。同じ種類は2枚出さない */
  function deal(c) {
    const out = [{ lv: 1, k: 'rain', link: 'climate.html#map/' + at(c).k }];
    [2, 3, 4, 5].forEach(lv => { const L = mix(c.cards.filter(x => x.lv === lv)); out.push(L.find(x => !out.some(o => o.k === x.k)) || L[0]); });
    return out;
  }
  function pickCities() {
    if (seed) return mix(D.cities).slice(0, D.per);
    const last = (store.get('chiri-game-last') || '').split(','), L = mix(D.cities), out = L.filter(c => !last.includes(c.id)).concat(L.filter(c => last.includes(c.id))).slice(0, D.per);      // 最近のゲームで出なかった都市を先に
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
  const map = new window.GeoMap($('#stage'), { center: [150, 12], around: true, four: true, muted: '#5d7f8e', onMarker: id => aim(id), onPick: (code, p) => near(p) });
  map.show('border', true);
  $('#zoom').addEventListener('click', e => { const b = e.target.closest('[data-zoom]'); if (b) +b.dataset.zoom ? map.zoomBy(+b.dataset.zoom) : map.view(null); });
  $('#layers').addEventListener('click', e => { const b = e.target.closest('[data-layer]'); if (!b) return; const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); map.show(b.dataset.layer, on); });
  const ME = '#ffffff', GOAL = '#ffd35c';
  const pins = L => map.setMarkers(L.map(([s, color, label]) => ({ id: s.name, lon: s.lon, lat: s.lat, label: label || s.name, color })));
  const mark = (id, cls) => map.markers.forEach(m => m.el.classList.toggle(cls, m.id === id));
  function aim(id) {
    if (!G || G.done || G.over) return;
    if (G.miss && G.miss.name === id) return;
    G.guess = cur().opts.find(s => s.name === id); mark(id, 'sel'); map.markers.forEach(m => m.el.setAttribute('aria-pressed', m.id === id)); drawAct();
  }
  /* 印のすぐ近くを押したときも、その都市を選ぶ */
  function near(p) {
    if (!G || G.done || G.over) return; const [x, y] = map.toScreen(p[0], p[1]);
    const L = cur().opts.filter(s => s !== G.miss).map(s => { const q = map.toScreen(s.lon, s.lat); return [s, Math.hypot(q[0] - x, q[1] - y)]; }).sort((a, b) => a[1] - b[1]); if (L[0][1] < 30) aim(L[0][0].name);
  }
  /* 正解（L の先頭）と、まちがえた都市が全部入るように寄せる */
  function frame(L) {
    const dx = L.map(s => ((s.lon - L[0].lon + 540) % 360) - 180), la = L.map(s => s.lat), x0 = Math.min(...dx), x1 = Math.max(...dx), y0 = Math.min(...la), y1 = Math.max(...la);
    const z = .5 * Math.min(map.w / map.k0 / Math.max(8, x1 - x0), map.h / map.k0 / Math.max(8, (y1 - y0) * 1.15));
    map.view(z <= 1.05 ? null : { lon: L[0].lon + (x0 + x1) / 2, lat: (y0 + y1) / 2, zoom: Math.min(3.6, z) });
  }
  const line = (a, b) => ({ from: a, to: b, color: GOAL, w: 2.4, bend: .12 });

  /* ==== 進行 ==== */
  let G = null;
  const cur = () => G.list[G.i], total = () => G.res.reduce((a, r) => a + r.pt, 0), best = () => +(store.get('chiri-game-best5') || 0);
  function start() {
    rand = seed ? seeded(+seed || 1) : Math.random;
    const L = pickCities(); G = { list: L.map((c, i) => ({ c, deck: deal(c), opts: choices(c, L.slice(0, i).map(q => q.id)) })), i: 0, res: [] }; open();
  }
  function open() {
    Object.assign(G, { n: D.deal, guess: null, miss: null, done: false }); pins(cur().opts.map(s => [s, ME])); map.setFlows([]); map.view(null);
    cards.className = 'gm-cards'; cards.innerHTML = cur().deck.slice(0, G.n).map((x, i) => card(cur().c, x, i, 'new')).join(''); rewind(); drawStat(); drawAct(); toTop();
  }
  function draw() {
    if (G.done || G.miss || G.n >= LAST) return;
    cards.insertAdjacentHTML('beforeend', card(cur().c, cur().deck[G.n], G.n, 'new')); G.n++; drawAct(); show(cards.lastElementChild);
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
  function answer() {
    if (!G.guess || G.done) return;
    const { c, deck } = cur(), s = at(c), g = G.guess, hit = g === s;
    if (!hit && !G.miss) { G.miss = g; G.guess = null; mark(null, 'sel'); mark(g.name, 'out'); map.markers.forEach(m => { m.el.setAttribute('aria-pressed', false); if (m.id === g.name) m.el.setAttribute('aria-disabled', true); }); openRest(); drawAct(); return; }      // 1回目のまちがい。残りのカードを開いて、もう1回だけ選べる
    const bad = [G.miss, hit ? null : g].filter(Boolean), pt = !hit ? 0 : G.miss ? D.again : full(G.n), who = q => `${q.name}（${q.country}）`; G.done = true; G.res.push({ c, pt, hit, n: G.n, miss: bad.length });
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
    const sum = total(), was = best(), up = sum > was; if (up && !seed) store.set('chiri-game-best5', sum); G.over = true;
    pins(G.res.map(r => [at(r.c), GOAL])); map.setFlows([]); map.view(null);
    cards.className = 'gm-cards end'; cards.innerHTML = `<section class="gm-res"><h2>結果</h2><p class="gm-pt"><b id="pt">${num(sum)}</b>点<small>${num(D.max[0] * D.per)}点満点</small></p><p class="gm-km"><b>${G.res.filter(r => r.hit).length} / ${D.per}都市 正解</b>${up ? was ? `最高記録。前の記録は${num(was)}点` : '最初の記録' : was ? `これまでの最高は${num(was)}点` : ''}</p>
      <ul class="gm-list">${G.res.map(r => `<li><span><b>${r.c.id}</b><small>${!r.hit ? '不正解' : r.miss ? '2回目で正解' : `<span>正解</span><span>カード${r.n}枚</span>`}</small></span><i style="--v:${r.pt / D.max[0]}"></i><b>${num(r.pt)}</b><p>${point(r.c).text}</p></li>`).join('')}</ul></section>`;
    rewind(); drawStat(); drawAct(); toTop(); count($('#pt'), sum);
  }

  /* ==== 上の段と、下のボタン ==== */
  function drawStat() {
    stat.innerHTML = !G ? '<span>雨温図から、世界の都市をあてるゲーム</span>' : `<span class="gm-dots" role="img" aria-label="${D.per}都市中${Math.min(D.per, G.i + 1)}都市目">${G.list.map((_, i) => `<i class="${G.res[i] ? 'on' : i === G.i ? 'now' : ''}"></i>`).join('')}</span><span>${G.over ? 'おわり' : `${G.i + 1} / ${D.per}都市目`}</span><span>合計 <b>${num(total())}</b>点</span>`;
  }
  function drawAct() {
    if (!G) { act.innerHTML = '<button type="button" class="btn main" data-do="start">はじめる</button>'; return; }
    if (G.over) { act.innerHTML = '<button type="button" class="btn main" data-do="start">もう一度</button>'; return; }
    if (G.done) { act.innerHTML = `<button type="button" class="btn main" data-do="next">${G.i + 1 < D.per ? '次の都市へ' : '結果を見る'}</button>`; return; }
    const go = `<button type="button" class="btn main" data-do="answer"${G.guess ? '' : ' disabled'}>${G.guess ? `${G.guess.name}<small>この都市で答える</small>` : '地図から都市を選ぶ'}</button>`;
    if (G.miss) { act.innerHTML = `<p role="status"><b class="x">不正解</b>${G.rest ? '残りのカードを全部開いた<br>' : ''}もう1回だけ選べる。当たれば<b>${num(D.again)}</b>点</p><div class="one">${go}</div>`; return; }
    act.innerHTML = `<p>いま答えると、最高<b>${num(full(G.n))}</b>点</p><div><button type="button" class="btn" data-do="draw"${G.n < LAST ? '' : ' disabled'}>${G.n < LAST ? `カードを引く<small>最高${num(full(G.n + 1))}点になる</small>` : 'カードはこれで全部'}</button>${go}</div>`;
  }
  act.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) ({ start, draw, answer, next })[b.dataset.do](); });

  /* ==== 最初の画面 ==== */
  cards.className = 'gm-cards end';
  cards.innerHTML = `<section class="gm-res gm-first"><h2>どこの都市？</h2><p>雨温図と2枚のカードを手がかりに、地図に出ている${D.choices}つの都市から、正解を1つ選ぶ。</p>
    <dl><dt>わからなければ</dt><dd>カードをあと${LAST - D.deal}枚まで引ける。引くほど、強いヒントになる。</dd>
    <dt>わかったら</dt><dd>地図の都市を押して選び、「この都市で答える」を押す。まちがえると、残りのカードが全部開いて、もう1回だけ選べる。</dd>
    <dt>得点</dt><dd>1回目で正解なら${num(D.max[0])}点。カードを引くと、${D.max.slice(1).map(num).join('点、')}点に下がる。2回目で正解なら${num(D.again)}点。</dd></dl>${best() ? `<p class="gm-km">これまでの最高は${num(best())}点</p>` : ''}</section>`;
  drawStat(); drawAct();
})();
