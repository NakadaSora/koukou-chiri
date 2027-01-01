/* 貿易と交通のページ */
(function () {
  'use strict';
  const { $, $$, fmt, inkOn, shuffle, store, dressKeys, tourPath, tourList, panelTop, showFig, covered, startSheet, litUp, AT } = window.CHIRI;
  const D = window.TRD, W = window.COUNTRIES, N = W.names, T = window.TRADE, GF = window.GOODS_FLOW, TOP = window.TRADE_TOP, NS = window.NET_STATS, SH = window.SHOP, fig = window.tradeFig, FF = window.flowFig;
  const LC = D.types.flatMap(t => t.codes), GC = D.goodsGroups.flatMap(g => g.codes), MC = D.moveGroups.flatMap(g => g.codes), XC = D.netGroups.flatMap(g => g.codes), RC = D.trips.flatMap(t => t.codes);
  const SHORT = { US: 'アメリカ', HK: 'ホンコン', CF: '中央アフリカ共和国' }, nm = c => c === '--' ? 'その他' : SHORT[c] || N[c] || c, zs = h => `--z:${h};--zi:${inkOn(h)}`, NONE = '#2e4a59', PICK = '#ffd35c', PALE = '#8fb6c6';
  const DICT = { trade: D.land, goods: D.goods, top: D.fam, move: D.move, route: D.route, net: D.net, shop: window.SHOP.items, serv: window.SHOP.jobs }, TAB = { trade: 'trade', goods: 'goods', top: 'goods', move: 'move', route: 'move', net: 'net', shop: 'shop', serv: 'shop' };
  const SEG = [['goods', '流れの図', 'top', '輸出1位の地図'], ['move', '地図', 'route', '遠回り比べ'], ['shop', '買い物の場所', 'serv', '産業の地図']];
  const place = id => D.places.find(p => p.id === id), placesOf = g => D.places.filter(p => p.g === g), choro = c => ['net', 'cel', 'fix'].includes(c), listed3 = c => ['visit', 'earn', 'spend'].includes(c);
  const MORE_FAM = { cuore: 'mine', diamond: 'mine', chip: 'mach', phone: 'mach', plane: 'mach' };
  const isC = k => /^[A-Z]{2}$/.test(k), famCol = k => D.fam[T.fam[k] || MORE_FAM[k] || 'other'].color, regOf = {};
  Object.entries(D.regionOf).forEach(([r, s]) => s.split(' ').forEach(k => { regOf[k] = r; })); const region = k => D.region[regOf[k] || 'eu'];
  const plain = s => s.replace(/\[\[|\]\]/g, '');

  /* ==== 線（航路・鉄道・川・パイプライン・海底ケーブル） ==== */
  const smooth = p => { const o = [], g = i => p[Math.max(0, Math.min(p.length - 1, i))]; for (let i = 0; i < p.length - 1; i++) for (let s = 0; s < 6; s++) { const t = s / 6, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)], f = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); o.push([f(0), f(1)]); } return o.concat([p[p.length - 1]]); };
  const code = p => { const q = 20, o = []; let X = 0, Y = 0; p.forEach(([a, b]) => { const x = Math.round(a * q), y = Math.round(b * q); o.push(x - X, y - Y); X = x; Y = y; }); return o; };
  const ln = (t, p) => ({ t, d: code(smooth(p)) });
  const WAY = Object.fromEntries(RC.map(c => [c, smooth(D.route[c].path)])); WAY.land2 = smooth(D.route.land.path2);
  const lineOf = p => p.l ? [p.l] : [], moveLines = g => (g ? placesOf(g) : D.places).flatMap(lineOf);
  const LINES = { q: 20, list: [...D.lanes.map(p => ln('lane', p)), ...Object.entries(D.path).map(([k, p]) => ln(k === 'druz2' ? 'druz' : k, p)), ...RC.map(c => ln(c, D.route[c].path)), ln('land2', D.route.land.path2), ...D.cables.map(c => ln('cable', c.d))],
    colors: Object.assign({ lane: PALE, cable: D.net.cable.color, land2: D.route.land.color }, Object.fromEntries(D.places.filter(p => p.l).map(p => [p.l, D.move[p.g].color])), Object.fromEntries(RC.map(c => [c, D.route[c].color]))) };
  /* 道の長さ（km）と、日数。船は1日に約800km */
  const RAD = Math.PI / 180, gap = (a, b) => { const h = Math.sin((b[1] - a[1]) * RAD / 2) ** 2 + Math.cos(a[1] * RAD) * Math.cos(b[1] * RAD) * Math.sin((b[0] - a[0]) * RAD / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
  const cum = p => p.reduce((o, q, i) => { o.push(i ? o[i - 1] + gap(p[i - 1], q) : 0); return o; }, []), CUM = Object.fromEntries(Object.entries(WAY).map(([k, p]) => [k, cum(p)])), len = k => CUM[k][CUM[k].length - 1];
  const RAIL = 5, kmOf = c => D.route[c].km || Math.round(len(c) / 500) * 500, sea = c => kmOf(c) / 800, days = c => sea(c) + (c === 'land' ? RAIL : 0), kmText = c => c === 'land' ? `船 約${kmOf(c).toLocaleString()}km＋鉄道 約${(Math.round(len('land2') / 500) * 500).toLocaleString()}km` : `約${kmOf(c).toLocaleString()}km`;
  const along = (k, f) => { const C = CUM[k], P = WAY[k], d = Math.max(0, Math.min(1, f)) * len(k); let i = 1; while (i < C.length - 1 && C[i] < d) i++; const t = C[i] > C[i - 1] ? (d - C[i - 1]) / (C[i] - C[i - 1]) : 0; return [0, 1].map(j => P[i - 1][j] + (P[i][j] - P[i - 1][j]) * t); };
  const tripOf = c => D.trips.find(t => t.codes.includes(c)) || D.trips[0];

  let mode = 'trade', map, sel = null, sub = null, by = 'g', year = 2024, tour = null, day = 0;      // sub は、図の中で選んだ品目・相手国、地図で選んだ国や場所
  const layers = { lanes: true, names: true, border: true };
  const legend = $('#legend'), panel = $('#panel'), strip = $('#strip'), slider = $('#tm-in'), flow = $('#flow-fig');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const onMap = () => !['trade', 'goods', 'shop'].includes(mode), job = () => sel || 'j3', small = () => innerWidth < 760, land = () => sel || 'JP', good = () => sel || 'oil', nets = () => sel || 'net', trip = () => tripOf(sel);
  const rec = (c, y) => (T.y[y || year] || {})[c], has = (c, y) => !!rec(c, y);

  /* 重要ポイントの道すじ。タブの順に、重要ポイントのある画面をならべる。「次の重要ポイント」は、この順に進む（common.js の tourPath） */
  tourPath([['#trade', '国の貿易', D.tradeTours], ['#goods', '品目の流れ', D.goodsTours], ['#top', '輸出1位の地図', D.topTours], ['#move', '交通', D.moveTours], ['#route', '遠回り比べ', D.routeTours], ['#net', '通信と観光', D.netTours], ['#shop', '商業', SH.tours], ['#serv', '産業の地図', SH.jobTours]]);

  /* ==== まずこの6つ ==== */
  /* 上から読むだけの1枚。文は trade-content.js の first、形は common.js の startSheet。図と地図は動かせない小さなもの */
  let started = false, goTour = null;      // goTour は、入口から開く重要ポイントの番号
  function renderStart() {
    const F = D.first, row = ([href, text]) => {
      const [m, a, b] = href.slice(1).split('/'), p = m === 'move' && b && place(b), c = m === 'trade' ? famCol(b) : p ? D.move[a].color : DICT[m][a].color;
      return { href, cls: 'st-c', mark: `<i style="--z:${c}"></i>`, name: m === 'trade' ? D.item[b] : p ? p.n : DICT[m][a].name, text: fmt(text) };
    };
    const key = x => { const d = D.net[x], u = d.unit; return `<div class="map-key low"><span class="cap">${d.full}（${u}）</span>${d.cut.concat(0).map((c, i) => `<span><i class="sq" style="--z:${mixc(d.color, NONE, FADE[i])}"></i>${i < d.cut.length ? c + '〜' : d.cut[i - 1] + '未満'}</span>`).join('')}</div>`; };
    const lit = t => t.map === 'top' ? D.famOrder.map(k => ({ id: k, name: D.fam[k].name, color: D.fam[k].color, on: Object.keys(TOP).filter(x => topOf(x)[0] === k) })) : null;
    startSheet($('#start'), {
      pic: '図', lead: `国、品目、港、海峡と、貿易と交通は覚える名前が多い。先に、物と人と情報がどう動くのかを${F.length}つだけ見ておく。`,
      items: F.map(t => ({
        title: t.title, text: t.text, world: t.map !== 'flow', rows: t.rows.map(row), over: t.code === 'net' ? key('net') : '', lit: lit(t), go: { href: t.go[0], text: t.go[1], attr: ` data-go="${t.go[2]}"` },
        why: t.why && Object.assign({}, t.why, { fig: `<div class="st-figs">${t.why.figs.map(k => `<figure><figcaption>${fig.title(k)}</figcaption>${fig(k)}</figure>`).join('')}</div>` })
      })),
      end: `国ごとの相手国と品目、${GC.length}品目の流れ、海峡と港と空港、観光の順位、商業は、それぞれのタブにある。`
    });
    $('#start').addEventListener('click', e => { const l = e.target.closest('a'); if (l) goTour = l.dataset.go || null; });
    $$('.st-map').forEach((el, i) => {
      const t = F[i];
      if (t.map === 'flow') {
        const r = T.y[2024][t.land]; el.classList.add('st-flow'); el.innerHTML = FF.country(r, { by: 'g', sel: null, name: nm(t.land), look: looker(r), small: true, still: true });
        $$('[tabindex]', el).forEach(x => { x.removeAttribute('tabindex'); x.removeAttribute('role'); x.removeAttribute('aria-pressed'); }); return;
      }
      const c = Object.fromEntries(Object.keys(W.rings).map(k => [k, NONE])), at = (k, text) => ({ lon: AT[k][0], lat: AT[k][1], text, dodge: true }); let on = ['none'], muted = NONE, names, syms = [];
      if (t.map === 'top') { on = Object.keys(TOP); on.forEach(k => { if (c[k]) c[k] = strong(k) ? D.fam[topOf(k)[0]].color : mixc(D.fam[topOf(k)[0]].color, NONE, .35); }); names = t.names.map(k => at(k, nm(k))); }
      else if (t.map === 'move') {
        muted = '#456675'; names = t.names.map(id => { const p = place(id); return { lon: p.p[0], lat: p.p[1], text: p.n, dodge: true }; });
        syms = D.places.filter(q => t.show.includes(q.g)).map(q => q.v ? { lon: q.p[0], lat: q.p[1], r: Math.sqrt(q.v) * (q.g === 'port' ? .2 : 1.4), color: D.move[q.g].color, name: q.n, quiet: true } : { lon: q.p[0], lat: q.p[1], r: 5, color: D.move[q.g].color, name: q.n, quiet: true }).sort((a, b) => b.r - a.r);
      } else {
        const d = D.net[t.code]; names = t.names.map(k => at(k, `${nm(k)} ${choro(t.code) ? NS[t.code][k][0] + '%' : unit(t.code, d.v[k]).replace('約', '')}`));
        if (choro(t.code)) { on = Object.keys(NS[t.code]); on.forEach(k => { if (c[k]) c[k] = mixc(d.color, NONE, FADE[step(d, NS[t.code][k][0])]); }); muted = '#203a48'; }
        else { const m = Math.max(...Object.values(d.v)); on = Object.keys(d.v); on.forEach(k => { c[k] = mixc(d.color, NONE, .62 * (1 - d.v[k] / m)); }); }
      }
      const m = new GeoMap(el, { interactive: false, tint: 0, zones: W, colors: c, active: on, muted, lines: LINES, center: [155, 12], zoom: 1, avoid: () => covered(el) });
      m.show('grid', false); m.show('motion', true); m.show('border', true); m.showLines(t.map === 'move' ? ['lane'] : ['none']); m.setLines(null); m.setSymbols(syms); m.setMotion([], names);
      const X = lit(t); if (X) litUp(el, { light: id => { const x = X.find(q => q.id === id); m.setActive(x ? x.on : on); m.setMotion([], names.filter((_, i) => !x || x.on.includes(t.names[i]))); }, hit: e => { const c = m.hitAt(e).code, x = X.find(q => q.on.includes(c)); return x && x.id; } });
    });
  }

  /* ==== 選ぶ帯 ==== */
  function drawLegend() {
    legend.className = 'legend po';
    const sg = SEG.find(s => s.includes(mode)), seg = sg ? `<div class="seg" role="group" aria-label="見方">${[[sg[0], sg[1]], [sg[2], sg[3]]].map(([m, n]) => `<a href="#${m}"${m === mode ? ' aria-current="true"' : ''}>${n}</a>`).join('')}</div>` : '';
    const chip = (c, n, col, k) => `<button type="button" class="cb" data-code="${c}">${col ? `<i class="${k || ''}" style="--z:${col}"></i>` : ''}${n}</button>`;
    const grp = (G, f) => G.map(g => `<div class="cg" style="--g:${g.codes.length}"><span>${g.short || g.name}</span>${g.codes.map(f).join('')}</div>`).join('');
    legend.innerHTML = seg + (mode === 'trade' ? grp(D.types, c => chip(c, nm(c))) + `<select id="more" aria-label="ほかの国を選ぶ"><option value="">ほかの国</option>${T.more.map(c => `<option value="${c}">${nm(c)}</option>`).join('')}</select>`
      : mode === 'goods' ? grp(D.goodsGroups, c => chip(c, D.goods[c].name, famCol(c))) : mode === 'top' ? grp([{ name: '輸出で最も多いもの', codes: D.famOrder }], c => chip(c, D.fam[c].name, D.fam[c].color))
      : mode === 'move' ? grp(D.moveGroups, c => chip(c, D.move[c].name, D.move[c].color, ['rail', 'river', 'pipe'].includes(c) ? 'ln' : 'pt')) : mode === 'route' ? grp(D.trips, c => chip(c, D.route[c].name, D.route[c].color, 'ln')) : mode === 'shop' ? grp(SH.groups, c => chip(c, SH.items[c].name, shop.isEra(c) ? '' : SH.items[c].color)) : mode === 'serv' ? grp(SH.jobGroups, c => chip(c, SH.jobs[c].name, SH.jobs[c].color)) : grp(D.netGroups, c => chip(c, D.net[c].name, D.net[c].color, c === 'cable' ? 'ln' : '')));
  }
  legend.addEventListener('click', e => { const c = e.target.closest('[data-code]'); if (c) choose(c.dataset.code); });
  legend.addEventListener('change', e => { if (e.target.id === 'more') pick(e.target.value || null); });
  /* 同じものをもう一度押すと、選んでいない状態にもどる */
  const choose = c => pick(sel === c && !tour && !sub ? null : c);
  const usual = () => mode === 'trade' ? land() : mode === 'goods' ? good() : mode === 'net' ? nets() : mode === 'serv' ? job() : null;      // 選ぶ前に出しているもの
  const mark = () => { const v = sel || (sub && usual()), h = '#' + mode + (tour ? '' : (v ? '/' + v : '') + (sub ? '/' + sub : '')); if (location.hash !== h) history.replaceState(null, '', h); };
  function pick(c, s, t) {
    stop(); const had = tour || sub, was = sel; tour = t || null; sel = c || null; sub = s || null;
    if (mode === 'trade' && sub && !t) by = isC(sub) ? 'p' : 'g'; if ((mode === 'trade' && !has(land())) || (!t && was !== sel && mode !== 'trade')) year = 2024;
    if (mode === 'route' && !t && was !== sel && (!was || !sel || tripOf(was) !== tripOf(sel))) day = calm.matches ? 12 : 0;
    mark(); render();
    if (onMap() && !t) { const p = mode === 'move' && sub && place(sub); if (p) lookAt(p); else if (had || mode === 'route' || was !== sel) home(); }
  }
  const lookAt = p => map.view({ lon: p.p[0], lat: p.p[1], zoom: p.z || 3.2 });
  const home = () => map.view(mode === 'route' ? (trip().id === 'eu' ? { lon: small() ? 84 : 80, lat: 24, zoom: 1 } : { lon: small() ? 214 : 190, lat: 20, zoom: 1 }) : mode === 'net' && nets() === 'inb' ? { lon: 128, lat: 30, zoom: 2.6 } : null);

  /* ==== 流れの図 ==== */
  const listedIn = (c, k) => { const r = rec(c, 2024), w = isC(k) ? 'p' : 'g'; return ['x', 'm'].some(d => FF.read(r[d + w]).some(e => e.k === k)); };
  const itemName = (k, own) => D.rest[k] && own && D.restOf[k].split(' ').some(x => own.has(x)) ? D.rest[k] : D.item[k] || k;
  const looker = r => { const own = new Set(r ? (r.xg + ' ' + r.mg).split(' ').map(x => x.split(':')[0]) : []); return k => isC(k) ? { n: nm(k), c: region(k)[1] } : { n: itemName(k, own), c: famCol(k) }; };
  const swatches = L => `<div class="fl-key">${L.map(([n, c]) => `<span><i style="--z:${c}"></i>${n}</span>`).join('')}</div>`;
  const pair = (attr, L, on, label) => `<div class="fl-seg" role="group" aria-label="${label}">${L.map(([v, n, off]) => `<button type="button" data-${attr}="${v}" aria-pressed="${on === v}"${off ? ' disabled' : ''}>${n}</button>`).join('')}</div>`;
  const yearSeg = c => pair('year', [[1995, '1995年', c && !has(c, 1995)], [2024, '2024年']], year, '年');
  function drawFlow() {
    if (mode === 'trade') {
      const c = land(), r = rec(c), used = [...new Set(FF.read(r['x' + by]).slice(0, 9).concat(FF.read(r['m' + by]).slice(0, 9)).map(e => by === 'g' ? T.fam[e.k] : regOf[e.k] || 'eu'))];
      const key = by === 'g' ? D.famOrder.filter(f => used.includes(f)).map(f => [D.fam[f].name, D.fam[f].color]) : Object.keys(D.region).filter(k => used.includes(k)).map(k => D.region[k]);
      flow.innerHTML = `<div class="fl-bar">${pair('by', [['g', '品目'], ['p', '相手国']], by, '図の分け方')}${yearSeg(c)}${swatches(key)}</div>` + FF.country(r, { by, sel: sub, name: nm(c), look: looker(r), small: small() });
    } else {
      const g = good();
      flow.innerHTML = `<div class="fl-bar">${yearSeg()}<p class="fl-note">国を押すと、その国の流れだけが光る</p></div>` + FF.goods(GF[year][g], { sel: sub, name: D.goods[g].name, look: k => ({ n: nm(k), c: famCol(g) }), small: small() });
    }
  }
  const hitFlow = (c, key) => { pick(mode === 'trade' ? land() : good(), sub === c && !tour ? null : c); if (key) { const n = $(`[data-code="${c}"]`, flow); if (n) n.focus({ preventScroll: true }); } };
  flow.addEventListener('click', e => {
    const c = e.target.closest('[data-code]'), b = e.target.closest('[data-by]'), y = e.target.closest('[data-year]');
    if (c) hitFlow(c.dataset.code); if (b && b.dataset.by !== by) { by = b.dataset.by; sub = null; if (!tour) mark(); render(); }
    if (y && +y.dataset.year !== year) { year = +y.dataset.year; render(); }
  });
  flow.addEventListener('keydown', e => { const c = e.target.closest('g[data-code]'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); hitFlow(c.dataset.code, true); } });

  /* ==== 地図 ==== */
  const mixc = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  const FADE = [0, .3, .52, .7, .84], step = (x, v) => { const i = x.cut.findIndex(c => v >= c); return i < 0 ? x.cut.length : i; }, topOf = k => TOP[k] && TOP[k][1][0], strong = k => topOf(k)[1] >= 50;
  function initMap() {
    map = new GeoMap($('#stage'), {
      zones: W, colors: Object.fromEntries(Object.keys(W.rings).map(k => [k, NONE])), lines: LINES, muted: NONE, tint: .1, center: small() ? [150, 12] : [155, 12], avoid: () => covered($('#stage')), tooltip: tip,
      onMarker: id => { if (mode === 'move') pick(place(id).g, sub === id ? null : id); },
      onSymbol: s => { if (mode === 'move' && s.id) pick(place(s.id).g, sub === s.id ? null : s.id); else if (mode === 'route' && s.id) choose(s.id); },
      onPick: (c, p, l) => {
        if (mode === 'move') { const q = l && D.places.find(x => x.l === l.t); if (q) pick(q.g, sub === q.id ? null : q.id); return; }
        if (mode === 'route') { const t = l && l.t.replace('land2', 'land'); if (t && D.route[t]) choose(t); return; }
        if (!c) return; if (mode === 'top') { if (TOP[c]) pick(null, sub === c ? null : c); } else if (mode === 'serv' || nets() !== 'cable') pick(usual(), sub === c ? null : c);
      }
    });
    map.show('grid', false); map.show('motion', true);
  }
  function tip(c, p, l) {
    if (l) { if (l.t === 'lane') return '<b>主な航路</b>'; if (l.t === 'cable') return '<b>海底ケーブル</b><small>道筋は模式図</small>'; const r = D.route[l.t.replace('land2', 'land')]; if (r) return `<b>${r.name}</b><small>${kmText(l.t.replace('land2', 'land'))}</small>`; const q = D.places.find(x => x.l === l.t); return q ? `<b>${q.n}</b><small>${q.c}</small>` : ''; }
    if (!c || mode === 'move' || mode === 'route') return '';
    if (mode === 'top') { const t = TOP[c]; return `<b>${nm(c)}</b><small>${t ? `${D.fam[t[1][0][0]].name}が輸出の${t[1][0][1]}%` : 'データなし'}</small>`; }
    if (mode === 'serv') { const x = job(), v = shop.val(x, c); return `<b>${nm(c)}</b><small>${v == null ? 'データなし' : `${SH.jobs[x].name}　${shop.pc(v)}`}</small>`; }
    const x = nets(), d = D.net[x]; if (x === 'cable') return '';
    if (choro(x)) { const v = NS[x][c]; return `<b>${nm(c)}</b><small>${v ? `${d.name}　${v[0]}${d.unit === '%' ? '%' : '件（100人当たり）'}　${v[1]}年` : 'データなし'}</small>`; }
    return d.v[c] ? `<b>${nm(c)}</b><small>${d.full}　${unit(x, d.v[c])}</small>` : `<b>${nm(c)}</b><small>上位には入っていない</small>`;
  }
  const unit = (x, v) => x === 'visit' ? `約${Math.round(v * 100).toLocaleString()}万人` : x === 'inb' ? `約${v.toLocaleString()}万人` : `約${Math.round(v * 10).toLocaleString()}億ドル`;
  function paint() {
    const base = Object.fromEntries(Object.keys(W.rings).map(k => [k, NONE])); let on = null, show = [], lit = null, muted = NONE;
    map.setFlows([]); map.setSymbols([]);
    if (mode === 'top') {
      Object.keys(TOP).forEach(k => { if (base[k]) base[k] = strong(k) ? D.fam[topOf(k)[0]].color : mixc(D.fam[topOf(k)[0]].color, NONE, .48); });
      on = sub ? [sub] : sel ? Object.keys(TOP).filter(k => topOf(k)[0] === sel) : Object.keys(TOP);
    } else if (mode === 'serv') {
      const x = job(), d = SH.jobs[x], K = shop.keys(); K.forEach(k => { if (base[k]) base[k] = mixc(d.color, NONE, FADE[step(d, shop.val(x, k))]); }); on = sub ? [sub] : K; muted = '#203a48';
    } else if (mode === 'net') {
      const x = nets(), d = D.net[x];
      if (choro(x)) { Object.keys(NS[x]).forEach(k => { if (base[k]) base[k] = mixc(d.color, NONE, FADE[step(d, NS[x][k][0])]); }); on = sub ? [sub] : Object.keys(NS[x]); muted = '#203a48'; }
      else if (x === 'cable') { show = ['cable']; muted = '#3f5f6e'; on = ['none']; }
      else { const m = Math.max(...Object.values(d.v)); Object.entries(d.v).forEach(([k, v]) => { base[k] = mixc(d.color, NONE, .62 * (1 - v / m)); }); on = Object.keys(d.v); if (x === 'inb') { base.JP = '#ffffff'; on.push('JP'); map.setFlows(Object.entries(d.v).map(([k, v]) => ({ from: AT[k], to: [137, 35.6], color: d.color, w: 3 + v / 130, bend: k === 'US' ? .12 : k === 'KR' ? -.3 : -.18 }))); } else if (sub && d.v[sub]) on = [sub]; }
    } else if (mode === 'move') {
      const p = sub && place(sub), g = sel; muted = '#456675'; on = ['none'];
      show = (g ? moveLines(g) : moveLines()).concat(layers.lanes ? ['lane'] : []); lit = p ? lineOf(p) : g ? moveLines(g) : null; if (lit && !lit.length) lit = p && p.l ? lit : null;
      map.setSymbols(D.places.filter(q => q.v && (!g || q.g === g)).map(q => ({ id: q.id, lon: q.p[0], lat: q.p[1], r: Math.sqrt(q.v) * (q.g === 'port' ? .34 : 2.3) * (small() ? .7 : 1) * (g ? 1 : .55), color: D.move[q.g].color, name: q.n, info: sizeText(q), dim: !!sub && q.id !== sub })).sort((a, b) => b.r - a.r));
    } else { const t = trip(); muted = '#456675'; on = ['none']; show = t.codes.concat(t.id === 'ny' ? ['land2'] : []); lit = sel ? [sel].concat(sel === 'land' ? ['land2'] : []) : null; }
    map.setMuted(muted); map.setZones(W, base, true); map.setActive(on); map.showLines(show.length ? show : ['none']); map.setLines(lit); map.show('border', layers.border && mode !== 'route');
    marks(); if (mode === 'route') ships();
  }
  const sizeText = q => q.g === 'port' ? `1年に約${Math.round(q.v).toLocaleString()}万個（2024年、20フィートの箱で数えた数）` : q.id === 'ancho' ? '貨物の量が世界で4位（2024年）' : `国際線の旅客　約${Math.round(q.v * 100).toLocaleString()}万人（2024年）`;
  function marks() {
    let pins = [], names = [];
    if (mode === 'move') pins = D.places.filter(q => sel ? q.g === sel : q.g === 'strait').map(q => ({ id: q.id, lon: q.p[0], lat: q.p[1], label: q.n.replace(/（.*/, ''), color: D.move[q.g].color }));
    else if (mode === 'route') names = [{ lon: 139.7, lat: 36.4, text: '横浜', dodge: true }].concat(trip().id === 'eu' ? [{ lon: 10.6, lat: 52.4, text: 'ハンブルク', dodge: true }] : [{ lon: 286, lat: 42, text: 'ニューヨーク', dodge: true }, { lon: 242, lat: 35, text: 'ロサンゼルス', dodge: true }]);
    else if (layers.names) {
      const at = (k, s) => AT[k] && { lon: AT[k][0], lat: AT[k][1], text: s || nm(k), dodge: true };
      if (mode === 'top') { const L = Object.keys(TOP).filter(k => AT[k] && (sub ? k === sub : !sel || topOf(k)[0] === sel)).sort((a, b) => TOP[b][0] - TOP[a][0]).slice(0, small() ? 9 : sel ? 22 : 24); names = L.map(k => at(k)); }
      else if (mode === 'serv') names = (sub ? [sub] : SH.jobNames).map(k => at(k, shop.has(k) ? `${nm(k)} ${shop.pc(shop.val(job(), k))}` : nm(k)));
      else if (nets() === 'cable') pins = D.landings.map(l => ({ id: l.id, lon: l.lon, lat: l.lat, label: l.n, color: '#ffffff' }));
      else { const d = D.net[nets()]; names = choro(nets()) ? (sub ? [at(sub)] : ['JP', 'US', 'CN', 'IN', 'RU', 'BR', 'KE', 'NG', 'ET', 'ZA', 'DE', 'AU', 'SA', 'EG', 'MX'].map(k => at(k))) : Object.keys(d.v).map((k, i) => at(k, nets() === 'inb' ? nm(k) : `${i + 1} ${nm(k)}`)).concat(nets() === 'inb' ? { lon: 139.5, lat: 38.6, text: '日本', dodge: true } : []); }
    }
    map.setMotion([], names.filter(Boolean)); map.setMarkers(pins);
  }
  function drawKey() {
    const k = [], sq = (c, t) => k.push(`<span><i class="sq" style="--z:${c}"></i>${t}</span>`), x = nets(), d = D.net[x];
    if (mode === 'top') { const c = sel ? D.fam[sel].color : '#dbe6eb'; sq(c, '輸出の5割以上'); sq(mixc(c, NONE, .48), '1位だが、5割未満'); }
    if (mode === 'serv') { const s = SH.jobs[job()]; sq(s.color, s.cut[0] + '%以上'); s.cut.slice(1).forEach((c, i) => sq(mixc(s.color, NONE, FADE[i + 1]), c + '%以上')); sq(mixc(s.color, NONE, FADE[4]), s.cut[3] + '%未満'); }
    if (mode === 'net' && choro(x)) { const u = d.unit === '%' ? '%' : '件'; sq(d.color, d.cut[0] + u + '以上'); d.cut.slice(1).forEach((c, i) => sq(mixc(d.color, NONE, FADE[i + 1]), c + u + '以上')); sq(mixc(d.color, NONE, FADE[4]), d.cut[3] + u + '未満'); }
    if (mode === 'net' && listed3(x)) sq(d.color, `色の濃い国ほど多い（上位${Object.keys(d.v).length}か国、${d.y}）`);
    if (mode === 'move' && (sel === 'port' || sel === 'air')) k.push(`<span>円の大きさ＝${sel === 'port' ? 'コンテナの取扱量' : '国際線の旅客数'}</span>`);
    $('#key').hidden = !k.length || !onMap(); $('#key').innerHTML = k.join('');
  }
  $('#layers').addEventListener('click', e => { const b = e.target.closest('[data-layer]'); if (!b) return; const n = b.dataset.layer; layers[n] = !layers[n]; b.setAttribute('aria-pressed', layers[n]); if (n === 'border') map.show('border', layers.border); else paint(); });
  $('#zoom').addEventListener('click', e => { const z = e.target.dataset.zoom; if (z) { if (+z) map.zoomBy(+z); else home(); } });

  /* ==== 遠回りくらべ ==== */
  function ships() {
    map.setSymbols(trip().codes.map(c => { const r = c === 'land' && day > sea(c), q = r ? along('land2', (day - sea(c)) / RAIL) : along(c, day / sea(c)); return { id: c, lon: q[0], lat: q[1], color: D.route[c].color, shape: r ? 'box' : 'dot', size: sel && sel !== c ? 1 : 1.5, name: D.route[c].name, info: day >= days(c) ? `約${Math.round(days(c))}日で到着` : r ? '鉄道で陸を横切っている' : `あと約${Math.ceil(days(c) - day)}日` }; }));
    slider.value = day; $('#tm-out').innerHTML = `${Math.floor(day)}日目<small>${trip().codes.filter(c => day >= days(c)).length}つが到着</small>`;
    $$('.rt-b', strip).forEach(b => { const c = b.dataset.code, f = Math.min(1, day / days(c)); b.style.setProperty('--f', f); $('em', b).textContent = f >= 1 ? '到着' : `後${Math.ceil(days(c) - day)}日`; });
  }
  let raf = 0;
  function stop() { cancelAnimationFrame(raf); raf = 0; const b = $('#play'); b.classList.remove('on'); b.setAttribute('aria-label', '船を出発させる'); }
  slider.addEventListener('input', () => { stop(); day = +slider.value; ships(); });
  $('#play').addEventListener('click', () => {
    if (raf) { stop(); return; }
    if (day >= 34.9) day = 0; let last = 0; const b = $('#play'), end = Math.max(...trip().codes.map(days)); if (day >= end) day = 0; b.classList.add('on'); b.setAttribute('aria-label', '止める');
    const go = t => { day = Math.min(end, day + (last ? Math.min(60, t - last) : 0) * .0034); last = t; ships(); if (day < end) raf = requestAnimationFrame(go); else stop(); }; raf = requestAnimationFrame(go);
  });
  $('#tm-ticks').innerHTML = [0, 10, 20, 30, 35].map(v => `<i style="left:${100 * v / 35}%">${v === 0 ? '出発' : v === 35 ? '' : v + '日'}</i>`).join('');

  /* ==== 図の下の帯 ==== */
  const figCard = k => `<div class="fig wide-f"><h3>${fig.title(k)}</h3>${fig(k)}</div>`;
  const spotCard = s => `<button type="button" class="spot${sub === s.id ? ' on' : ''}" data-id="${s.id}"><b>${s.n}</b><small>${s.c}</small><span>${fmt(s.f)}</span></button>`;
  const bar = (attr, n, v, max, color, text, cls) => `<button type="button" class="bar${cls || ''}" ${attr}><span>${n}</span><span class="tr"><i style="--v:${v / max};--z:${color}"></i><b>${text}</b></span></button>`;
  const barCard = (title, rows, cls) => `<div class="bars solo ${cls || ''}"><h3>${title}</h3>${rows}</div>`;
  const on = c => c === (mode === 'trade' ? land() : sub) ? ' on' : '';
  function drawStrip() {
    let title, html;
    if (mode === 'trade') {
      const c = land(), big = Object.keys(TOP).sort((a, b) => TOP[b][0] - TOP[a][0]).slice(0, 10), one = LC.map(k => [k, TOP[k][2][0]]).sort((a, b) => b[1][1] - a[1][1]).slice(0, 10), t = D.types.findIndex(x => x.codes.includes(c));
      title = 'ほかの国と比べる<small>国を押すと、その国の流れの図になる</small>';
      const F = tour && tour.fig ? [tour.fig, tour.fig === 'vert' ? 'offs' : 'vert'] : t === 1 || c === 'JP' ? ['offs', 'vert'] : ['vert', 'offs'];
      html = barCard('輸出の額が大きい国や地域（2024年）', big.map(k => bar(`data-land="${k}"`, nm(k), TOP[k][0], TOP[big[0]][0], D.fam[topOf(k)[0]].color, FF.money(TOP[k][0]), on(k))).join('')) + figCard(F[0]) + barCard('最も多い品目に、どれだけ頼る？', one.map(([k, i]) => bar(`data-land="${k}"`, nm(k), i[1], 100, famCol(i[0]), `${i[1]}%　${D.item[i[0]]}`, on(k))).join(''), 'mono') + figCard(F[1]);
    } else if (mode === 'goods') {
      const g = good(), col = famCol(g), two = (k, h) => `<div class="bars cr2"><h3>${h}</h3><div class="bars-cols">${[1995, 2024].map(y => `<div><h4>${y}年</h4>${GF[y][g][k].slice(0, 6).map(([c, v]) => bar(`data-land2="${c}"`, nm(c), v / 10, GF[y][g][k][0][1] / 10 * 1.05, col, FF.pct(v / 1000) + '%', c === 'JP' ? ' jp' : on(c))).join('')}</div>`).join('')}</div></div>`;
      title = `${D.goods[g].name}の順位は、30年でどう変わった？<small>国を押すと、上の図で光る</small>`; html = two('x', '輸出の上位') + two('m', '輸入の上位');
    } else if (mode === 'top') {
      const f = sel || 'fuel', L = Object.keys(TOP).filter(k => topOf(k)[0] === f && TOP[k][0] >= 2).sort((a, b) => topOf(b)[1] - topOf(a)[1]).slice(0, 10);
      title = '1つの仲間に頼る国'; html = barCard(`${D.fam[f].name}が、輸出に占める割合`, L.map(k => bar(`data-code2="${k}"`, nm(k), topOf(k)[1], 100, D.fam[f].color, topOf(k)[1] + '%', on(k))).join('')) + (tour && tour.fig ? figCard(tour.fig) : figCard('vert')) + figCard('offs');
    } else if (mode === 'move') {
      const F = { strait: ['lock', 'flag'], port: ['box', 'four', 'flag'], air: ['hub', 'four'], rail: ['modal', 'pass'], river: ['four'], pipe: [] }[sel] || ['four', 'modal', 'box', 'hub'], G = tour && tour.fig ? [tour.fig].concat(F.filter(k => k !== tour.fig)) : F;
      title = sel ? `${D.move[sel].name}<small>押すと、地図が動く</small>` : '運び方を比べる'; html = (tour ? G.map(figCard).join('') : '') + (sel ? placesOf(sel).map(spotCard).join('') : '') + (tour ? '' : G.map(figCard).join(''));
    } else if (mode === 'route') {
      const t = trip(), m = Math.max(...t.codes.map(days)); title = `${t.name}を比べる`;
      html = `<div class="rt">${t.codes.map(c => `<button type="button" class="rt-b" data-code="${c}" aria-pressed="${sel === c}" style="--z:${D.route[c].color};--w:${days(c) / m}"><b>${D.route[c].name}</b><span>${kmText(c)}　<strong>約${Math.round(days(c))}日</strong></span><i><u></u></i><em></em></button>`).join('')}</div>` + (t.id === 'eu' ? '' : figCard('lock') + figCard('box'));
    } else if (mode === 'shop') [title, html] = shop.strip(sel);
    else if (mode === 'serv') [title, html] = shop.jobStrip(job(), sub);
    else {
      const x = nets(), d = D.net[x];
      if (choro(x)) { const K = ['KR', 'JP', 'US', 'DE', 'CN', 'BR', 'ZA', 'IN', 'KE', 'NG', 'ET'].concat(sub && NS[x][sub] ? [sub] : []).filter((k, i, a) => a.indexOf(k) === i && NS[x][k]).sort((a, b) => NS[x][b][0] - NS[x][a][0]), m = Math.max(...K.map(k => NS[x][k][0])); title = '国を比べる<small>押すと、地図で光る</small>'; html = barCard(`${d.full}`, K.map(k => bar(`data-code2="${k}"`, nm(k), NS[x][k][0], m, d.color, NS[x][k][0] + (d.unit === '%' ? '%' : ''), on(k))).join('') + `<small class="un">世界　${NS[x]['1W'][0]}${d.unit === '%' ? '%' : '件'}（${NS[x]['1W'][1]}年）</small>`) + figCard('sat'); }
      else if (x === 'cable') { title = '通信の仕組み'; html = figCard('sat') + barCard('インターネットを使う人の割合', ['KR', 'JP', 'US', 'CN', 'IN', 'KE', 'ET'].map(k => bar('data-go="#net/net"', nm(k), NS.net[k][0], 100, D.net.net.color, NS.net[k][0] + '%')).join('')); }
      else { const L = Object.entries(d.v), rest = x === 'inb' ? d.total - L.reduce((a, b) => a + b[1], 0) : 0, m = Math.max(...L.map(l => l[1]), rest); title = '順位を比べる'; const c = y => barCard(`${D.net[y].full}（${D.net[y].y}）`, Object.entries(D.net[y].v).map(([k, v]) => bar(y === x ? `data-code2="${k}"` : `data-go="#net/${y}"`, nm(k), v, Math.max(...Object.values(D.net[y].v)), D.net[y].color, unit(y, v), y === x ? on(k) : '')).join('')); html = x === 'inb' ? barCard(`${d.full}（${d.y}、約${d.total.toLocaleString()}万人）`, L.map(([k, v]) => bar(`data-code2="${k}"`, nm(k), v, m, d.color, unit(x, v), on(k))).join('') + bar('disabled', 'そのほか', rest, m, '#a9b4b8', unit(x, rest))) + c('earn') : ['visit', 'earn', 'spend'].sort((a, b) => (b === x) - (a === x)).map(c).join(''); }
    }
    strip.innerHTML = `<h2>${title}</h2><div class="cards figs-row">${html}</div>`;
  }
  strip.addEventListener('click', e => {
    const got = k => { const x = e.target.closest(`[data-${k}]`); return x ? x.dataset[k] : null; }; let v;
    if ((v = got('id'))) pick(place(v).g, v); else if ((v = got('land'))) { if (has(v, 2024)) pick(v); else return; }
    else if ((v = got('land2'))) { const y = year; pick(good(), sub === v ? null : v); if (y !== year) { year = y; render(); } }
    else if ((v = got('code2'))) pick(mode === 'top' ? null : usual(), sub === v ? null : v); else if ((v = got('code'))) choose(v); else if ((v = got('go'))) location.hash = v; else return;
    toMap();
  });

  /* ==== 解説 ==== */
  const TOURS = { trade: D.tradeTours, goods: D.goodsTours, top: D.topTours, move: D.moveTours, route: D.routeTours, net: D.netTours, shop: SH.tours, serv: SH.jobTours };
  const tours = () => tourList(TOURS[mode], tour, tourBody);
  const head = (name, s, color) => `<div class="lf-head" style="${zs(color)}"><h2>${name}</h2>${s ? `<p>${s}</p>` : ''}</div>`;
  const dl = L => `<dl>${L.filter(x => x[1]).map(([a, b]) => `<dt>${a}</dt><dd>${fmt(b)}</dd>`).join('')}</dl>`;
  const trap = s => s ? `<p class="p-trap"><b>間違えやすい点</b>${fmt(s)}</p>` : '';
  const pFig = k => `<figure class="p-fig" style="margin:0 0 16px">${fig(k)}<figcaption>${fig.title(k)}</figcaption></figure>`;
  const link = a => a ? `<a class="p-link" href="${a[0]}">${a[1]}</a>` : '';
  const intro = (h, p, extra) => `<div class="p-intro"><h2>${h}</h2><p>${p}</p></div>${tours()}${extra || ''}`;
  const splits = (t, R) => `<h3 class="p-sec">${t}</h3><ul class="split">${R.map(([a, b]) => `<li style="grid-template-columns:1fr"><span><b>${a}</b><br>${fmt(b)}</span></li>`).join('')}</ul>`;
  const INTRO = {
    trade: () => intro('国を選ぶ', '左が輸入、右が輸出。帯が太いほど、金額が大きい。帯を押すと、その品目をどの国と売り買いしているかが、' + (small() ? '下' : '外側') + 'に広がる。選ぶ前は、日本の図。', splits('国の型で覚える', [['製品を売る国', '日本・[[ドイツ]]・韓国など。機械と自動車が中心。'], ['組み立てて売る国', 'メキシコ・[[ベトナム]]など。部品を買い、製品を売る。'], ['原料を売る国', '[[サウジアラビア]]・チリ・コートジボワールなど。1つの品目に頼りやすい。'], ['取り次ぐ国', 'オランダ・[[シンガポール]]。買う物と売る物が、よく似ている。']])),
    goods: () => intro('品目を選ぶ', '左が売る国、右が買う国。1つの品目が、どこからどこへ動いているかが見える。選ぶ前は、原油の図。', splits('流れの形で覚える', [['売る国が少ない', '[[鉄鉱石]]・大豆・カカオ豆。土地や気候が限られる。'], ['買う国が少ない', '鉄鉱石と大豆は、[[中国]]が6割以上を買う。'], ['売る国も買う国も多い', '自動車・医薬品。工業国同士で売り買いする。']])),
    top: () => intro('仲間か、国を選ぶ', '国ごとに、輸出で最も多いものの仲間の色で塗ってある。色の濃い国は、それが輸出の半分以上を占める。', splits('色の塊を読む', [['青（機械・乗り物）', '東アジア、ヨーロッパ、アメリカ、メキシコ'], ['だいだい（燃料）', '西アジア、北アフリカ、ロシア、ノルウェー'], ['緑（食料品・農産物）', '南アメリカ、ニュージーランド、東アフリカ'], ['赤茶（鉱石・金属）', 'オーストラリア、チリ、アフリカの内陸']])),
    move: () => intro('運び方を選ぶ', '人や物の通り道を、海・空・陸に分けて見る。地図の点や線を押すと、説明が出る。', splits('運ぶ物で選ぶ', [['重くて安い物', '[[船]]。原油・鉄鉱石・穀物'], ['軽くて高い物、急ぐ物', '[[飛行機]]。集積回路・医薬品・切り花'], ['届け先の前まで、直接', '[[自動車]]。積み替えずに運べる。近い距離に強い'], ['大量の液体や気体', '[[パイプライン]]。陸続きの国へ']])),
    route: () => intro('道を比べる', '下の▶を押すと、同じ速さの船が横浜を同時に出発する。どの道が早いか、どこを通るのかを比べられる。', `<p class="note"><b>日数の数え方</b>時速約33kmで休まず進むとしたときの目安。実際は、途中の港に寄るので、もっとかかる。</p>`),
    net: () => intro('見たいものを選ぶ', '通信の広まり方と、観光客の動きを、国ごとの色で比べる。国を押すと、その国の数字が出る。', splits('比べると見えること', [['携帯電話と固定電話', '固定電話が少ない[[アフリカ]]でも、携帯電話は多い。'], ['来る人と、使うお金', '人数の1位は[[フランス]]、収入の1位は[[アメリカ]]。']]))
  };
  const shop = window.shopView({ pick: z => pick(z === sel ? null : z), nm, head, dl, trap, splits, intro, bar, barCard, tourLink: link });
  INTRO.shop = shop.intro; INTRO.serv = shop.jobIntro;
  const parts = (L, look, n) => L.slice(0, n).map(([k, v]) => `${look(k).n} ${Math.round(v * 100)}%`).join('、');
  /* 輸出と輸入の上位の表 */
  const rank = (r, k, title, n, look, y) => `<table class="rk"><thead><tr><th>${title}</th><th>割合</th><th>${k[1] === 'g' ? '主な相手' : '主な品目'}</th></tr></thead><tbody>${FF.read(r[k]).slice(0, n).map((e, i) => `<tr><th scope="row"><button type="button" data-item="${e.k}"${i ? '' : ' class="no1"'}>${look(e.k).n}</button></th><td><b>${FF.pct(e.v)}</b>%</td><td><small>${e.t.slice(0, 2).map(t => look(t[0]).n).join('、')}</small></td></tr>`).join('')}</tbody></table>`;
  const auto = c => { const r = rec(c, 2024), l = looker(r), x = FF.read(r.xg), p = FF.read(r.xp), q = FF.read(r.mp), t = TOP[c]; return { catch: `輸出の1位は${l(x[0].k).n}、一番の相手は${nm(p[0].k)}`, x: `${x.slice(0, 3).map(e => l(e.k).n).join('、')}。売り先は${p.slice(0, 3).map(e => nm(e.k)).join('、')}。`, m: `${FF.read(r.mg).slice(0, 3).map(e => l(e.k).n).join('、')}。買い先は${q.slice(0, 3).map(e => nm(e.k)).join('、')}。`, why: t && t[1][0][1] >= 50 ? `輸出の${t[1][0][1]}%を、${D.fam[t[1][0][0]].name}が占める。` : '' }; };
  function landPanel(c) {
    const d = D.land[c] || auto(c), r = rec(c), l = looker(r), g = D.types.find(t => t.codes.includes(c));
    return `<div class="cr-head"><h2>${nm(c)}</h2><p>${g ? g.name + '国' : `輸出 ${FF.money(r.x)}　輸入 ${FF.money(r.m)}`}</p></div><div class="p-body"><p class="p-catch">${d.catch}</p>${dl([['よく売る物', d.x], ['よく買う物', d.m], [D.land[c] ? 'なぜ' : '特徴', d.why]])}${trap(d.trap)}${rank(r, 'x' + by, `輸出（${year}年）`, 5, l)}${rank(r, 'm' + by, `輸入（${year}年）`, 5, l)}</div>`;
  }
  const allowed = k => GC.includes(k) ? k : { copper: 'cuore', mach: 'chip', pharma: 'pharma', ship: 'plane' }[k];
  function itemPanel(c, k) {
    const r = rec(c), l = looker(r), p = isC(k), w = p ? 'p' : 'g', X = FF.read(r['x' + w]).find(e => e.k === k), M = FF.read(r['m' + w]).find(e => e.k === k), note = D.pair[c + '/' + k], n = l(k).n, g = !p && GC.includes(k) && k;
    const tb = (e, t, way) => e ? `<table class="rk"><thead><tr><th>${t}</th><th>割合</th></tr></thead><tbody>${e.t.map(([a, v], i) => `<tr><th scope="row"${i ? '' : ' class="no1"'}>${l(a).n}</th><td><b>${Math.round(v * 100)}</b>%</td></tr>`).join('')}</tbody></table>` : `<p class="p-rule">${way}は、ほとんどない</p>`;
    return `<button type="button" class="back" data-up>${nm(c)}の全体へ</button><div style="margin-top:12px">${head(p ? `${nm(c)}と${n}` : `${nm(c)}の${n}`, `${year}年　${[X && `輸出の${FF.pct(X.v)}%`, M && `輸入の${FF.pct(M.v)}%`].filter(Boolean).join('　')}`, l(k).c)}</div><div class="p-body">${note ? `<p style="margin-bottom:16px">${fmt(note)}</p>` : ''}${tb(M, p ? `${n}から買う物` : '買い先', '輸入')}${tb(X, p ? `${n}へ売る物` : '売り先', '輸出')}${g ? link(['#goods/' + g, `${D.goods[g].name}の世界の流れを見る`]) : ''}${p && T.y[2024][k] ? link(['#trade/' + k, `${n}の貿易を見る`]) : ''}</div>`;
  }
  const flowsOf = (g, k) => { const F = GF[year][g].f, x = GF[year][g].x.find(e => e[0] === k), m = GF[year][g].m.find(e => e[0] === k), L = (i, o, tot) => tot ? F.filter(f => f[i] === k && f[o] !== '--').sort((a, b) => b[2] - a[2]).slice(0, 5).map(f => [f[o], f[2] / tot[1]]) : []; return { x, m, to: L(0, 1, x), from: L(1, 0, m) }; };
  function goodPanel(g, k) {
    const d = D.goods[g], G = GF[year][g]; let more = '';
    if (k) { const f = flowsOf(g, k), li = (h, L, e) => e ? `<p class="p-rule">${h}の${FF.pct(e[1] / 1000)}%<br><span style="font-weight:500;font-size:13.5px">${L.length ? (h.includes('輸出') ? '主な売り先　' : '主な買い先　') + L.filter(x => x[1] >= .02).map(([a, v]) => `${nm(a)} ${Math.round(v * 100)}%`).join('、') : ''}</span></p>` : ''; more = `<h3 class="sm-h">${nm(k)}（${year}年）</h3>${li('世界の輸出', f.to, f.x)}${li('世界の輸入', f.from, f.m)}${!f.x && !f.m ? '<p class="p-rule">この年の上位には入っていない</p>' : ''}${T.y[2024][k] ? link(['#trade/' + k, `${nm(k)}の貿易を見る`]) : ''}`; }
    const tb = (h, L) => `<table class="rk"><thead><tr><th>${h}</th><th>割合</th></tr></thead><tbody>${L.slice(0, 5).map(([a, v], i) => `<tr><th scope="row"><button type="button" data-item="${a}"${i ? '' : ' class="no1"'}>${nm(a)}</button></th><td><b>${FF.pct(v / 1000)}</b>%</td></tr>`).join('')}</tbody></table>`;
    return head(d.name, `世界の貿易　${FF.money(G.t)}（${year}年）`, famCol(g)) + `<div class="p-body">${more}<p class="p-catch">${d.catch}</p>${dl([['なぜこの流れになる？', d.why], ['覚えておくこと', d.note]])}${trap(d.trap)}${tb('輸出する国', G.x)}${tb('輸入する国', G.m)}</div>`;
  }
  const famPanel = f => { const d = D.fam[f], L = Object.keys(TOP).filter(k => topOf(k)[0] === f).sort((a, b) => TOP[b][0] - TOP[a][0]); return head(d.name, `${L.length}の国や地域で、輸出の1位`, d.color) + `<div class="p-body"><p class="p-catch">${d.catch}</p><p style="margin-bottom:14px">${fmt(d.text)}</p>${trap(d.trap)}<h3 class="sm-h">輸出額の大きい順</h3><div class="mem">${L.slice(0, 18).map(k => `<button type="button" data-spot="${k}">${nm(k)}</button>`).join('')}</div></div>`; };
  const topPanel = k => { const t = TOP[k]; return `<button type="button" class="back" data-home>地図の全体へ</button><div class="cr-head" style="margin-top:12px"><h2>${nm(k)}</h2><p>輸出　${FF.money(t[0])}（2024年）</p></div><div class="p-body"><h3 class="sm-h">仲間で見ると</h3><ul class="pw-l">${t[1].map(([f, v]) => `<li><span>${D.fam[f].name}</span><span class="tr"><i style="--v:${v / 100};--z:${D.fam[f].color}"></i><b>${v}%</b></span></li>`).join('')}</ul><h3 class="sm-h">品目で見ると</h3><ul class="pw-l">${t[2].map(([i, v]) => `<li><span>${D.item[i]}</span><span class="tr"><i style="--v:${v / 100};--z:${famCol(i)}"></i><b>${v}%</b></span></li>`).join('')}</ul>${T.y[2024][k] ? link(['#trade/' + k, '流れの図で見る']) : ''}</div>`; };
  const list = L => `<div class="iss">${L.map(i => `<button type="button" data-place="${i.id}"><span>${i.n}</span><small>${i.c}</small></button>`).join('')}</div>`;
  const movePanel = g => { const d = D.move[g]; return head(d.name, '', d.color) + `<div class="p-body"><p class="p-catch">${d.catch}</p><p style="margin-bottom:14px">${fmt(d.text)}</p>${trap(d.trap)}<h3 class="sm-h">押すと、地図が動く</h3>${list(placesOf(g))}</div>`; };
  const placePanel = p => `<button type="button" class="back" data-up>${D.move[p.g].name}の一覧へ</button><div style="margin-top:12px">${head(p.n, p.c, D.move[p.g].color)}</div><div class="p-body"><p class="p-rule">${fmt(p.f)}</p>${p.v ? `<p style="margin-bottom:14px;font-size:14px">${sizeText(p)}</p>` : ''}${dl([['なぜ大切か', p.why], ['今', p.now]])}${p.fig ? pFig(p.fig) : ''}${['suez', 'cape', 'bab', 'panama'].includes(p.id) ? link(['#route/' + (p.id === 'bab' ? 'suez' : p.id), 'ほかの道と、日数を比べる']) : ''}</div>`;
  const routePanel = c => { const r = D.route[c], b = tripOf(c).codes.reduce((x, y) => days(y) < days(x) ? y : x); return head(r.name, tripOf(c).name, r.color) + `<div class="p-body"><p class="p-catch">${r.catch}</p><p class="p-rule">${kmText(c)}<br>約${Math.round(days(c))}日${c === b ? '（最も早い）' : `（${D.route[b].name}より${Math.round(days(c)) - Math.round(days(b))}日遅い）`}</p>${dl([['通る所', r.text], ['特徴', r.point]])}${trap(r.trap)}</div>`; };
  const netPanel = x => { const d = D.net[x]; return head(d.full, d.y || '', d.color) + `<div class="p-body"><p class="p-catch">${d.catch}</p><p style="margin-bottom:14px">${fmt(d.text)}</p><p style="margin-bottom:14px">${fmt(d.point)}</p>${trap(d.trap)}</div>`; };
  const netLand = k => { const v = x => NS[x][k] ? `${NS[x][k][0]}${x === 'net' ? '%' : '件'}` : '—', r = x => { const i = Object.keys(D.net[x].v).indexOf(k); return i < 0 ? '上位10に入らない' : `${i + 1}位　${unit(x, D.net[x].v[k])}`; }; return `<button type="button" class="back" data-up>${D.net[nets()].name}の地図へ</button><div class="cr-head" style="margin-top:12px"><h2>${nm(k)}</h2></div><div class="p-body"><table class="st-n"><tbody>${[['インターネットを使う人', v('net')], ['携帯電話（100人当たり）', v('cel')], ['固定電話（100人当たり）', v('fix')], ['訪れる観光客', r('visit')], ['観光収入', r('earn')], ['観光支出', r('spend')]].map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join('')}</tbody></table>${NS.cel[k] && NS.fix[k] && NS.cel[k][0] > 50 && NS.fix[k][0] < 5 ? `<p style="margin-bottom:14px">${fmt('固定電話はほとんどないのに、[[携帯電話]]は広まっている。')}</p>` : ''}${T.y[2024][k] ? link(['#trade/' + k, `${nm(k)}の貿易を見る`]) : ''}</div>`; };
  /* 1995年と2024年をならべる */
  const cmp = (rows, h) => `<table class="rk cmp2"><thead><tr><th>${h}</th><th>1995年</th><th>2024年</th></tr></thead><tbody>${rows[0].map((_, i) => `<tr><td>${i + 1}</td>${rows.map(R => `<td>${R[i] ? `${R[i][0]} <small>${R[i][1]}%</small>` : ''}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  function tourBody(t) {
    if (mode === 'shop' || mode === 'serv') return shop.tour(t);
    let more = '';
    if (t.both && mode === 'trade') { const f = k => [1995, 2024].map(y => { const l = looker(rec(sel, y)); return FF.read(rec(sel, y)[k + by]).slice(0, 5).map(e => [l(e.k).n, FF.pct(e.v)]); }); more = cmp(f('x'), '輸出') + cmp(f('m'), '輸入'); }
    else if (t.both && mode === 'goods') { const f = k => [1995, 2024].map(y => GF[y][sel][k].slice(0, 5).map(e => [nm(e[0]), FF.pct(e[1] / 1000)])); more = cmp(f('x'), '輸出') + cmp(f('m'), '輸入'); }
    else if (mode === 'trade' && sub) { const r = rec(sel), l = looker(r), S2 = ['m', 'x'].map(k => [k, FF.read(r[k + by]).find(e => e.k === sub)]).filter(x => x[1]); more = `<ul class="facts">${S2.map(([k, e]) => `<li><b>${k === 'x' ? '輸出' : '輸入'}の${FF.pct(e.v)}%</b>　${parts(e.t, l, 4)}</li>`).join('')}</ul>`; }
    else if (mode === 'goods') more = `<ul class="facts"><li>${fmt(D.goods[sel].note)}</li></ul>`;
    else if (mode === 'move' && sub) more = `<p class="p-rule">${place(sub).n}　<span style="font-weight:500">${fmt(place(sub).f)}</span></p>`;
    return `${t.both ? `<div class="p-btns" style="margin-bottom:16px"><button type="button" class="btn" data-flip>${year === 1995 ? '2024年の図に切り替える' : '1995年の図に切り替える'}</button></div>` : ''}${t.fig ? pFig(t.fig) : ''}${more}${link(t.link)}`;
  }
  function drawPanel() {
    panel.innerHTML = tour ? INTRO[mode]() : mode === 'trade' ? (sub ? itemPanel(land(), sub) : sel ? landPanel(sel) : INTRO.trade()) : mode === 'goods' ? (sel ? goodPanel(sel, sub) : INTRO.goods()) : mode === 'top' ? (sub ? topPanel(sub) : sel ? famPanel(sel) : INTRO.top())
      : mode === 'move' ? (sub ? placePanel(place(sub)) : sel ? movePanel(sel) : INTRO.move()) : mode === 'route' ? (sel ? routePanel(sel) : INTRO.route()) : mode === 'shop' ? (sel ? (shop.isEra(sel) ? shop.eraPanel(sel) : shop.kindPanel(sel)) : INTRO.shop()) : mode === 'serv' ? (sub ? shop.jobLand(job(), sub) : sel ? shop.jobPanel(sel) : INTRO.serv()) : sub ? netLand(sub) : sel ? netPanel(sel) : INTRO.net();
    panelTop(!tour && (sel || sub) && ['home', mode === 'top' || mode === 'move' || mode === 'shop' ? 'すべて表示' : '重要ポイントの一覧へ']); dressKeys(panel);
  }
  panel.addEventListener('click', e => {
    const got = k => { const x = e.target.closest(`[data-${k}]`); return x ? x.dataset[k] : null; }; let v;
    if ((v = got('tour')) != null) startTour(TOURS[mode][+v]);
    else if (got('flip') != null) { year = year === 1995 ? 2024 : 1995; render(); toMap(); }
    else if ((v = got('item')) != null) { const y = year; pick(mode === 'trade' ? land() : good(), v); if (y !== year) { year = y; render(); } toMap(); }
    else if ((v = got('spot')) != null) { pick(null, v); toMap(); }
    else if ((v = got('shop')) != null) { pick(v); toMap(); }
    else if ((v = got('place')) != null) { pick(place(v).g, v); toMap(); }
    else if (got('up') != null) pick(sel || (mode === 'goods' ? null : usual()));
    else if (got('home') != null) { year = 2024; by = 'g'; pick(null); }
  });
  function startTour(t) {
    year = t.y || 2024; by = t.by || 'g'; if (mode === 'route') day = 0;
    pick(t.land && mode === 'trade' ? t.land : t.good || t.fam || t.g || t.route || t.code || null, t.sel || t.id || (mode === 'net' ? t.land : null), t);
    if (onMap()) { const p = mode === 'move' && t.id && place(t.id); if (p) map.view({ lon: p.p[0], lat: p.p[1], zoom: t.z || 2.4 }); else home(); }
  }
  const toMap = () => { if (innerWidth <= 1080) showFig($$('.stage').find(x => !x.hidden), onMap() ? 'center' : 'start'); };

  /* ==== 描き直し ==== */
  function render() {
    drawLegend(); legend.classList.toggle('has', !!sel);
    $$('[data-code]', legend).forEach(b => b.setAttribute('aria-pressed', sel === b.dataset.code));
    const m = $('#more'); if (m) { m.value = sel && T.more.includes(sel) ? sel : ''; m.classList.toggle('on', !!m.value); }
    $('#stage').hidden = !onMap(); flow.hidden = mode !== 'trade' && mode !== 'goods'; $('#shop-st').hidden = mode !== 'shop'; $('#time').hidden = mode !== 'route';
    $$('#layers [data-layer]').forEach(b => { b.hidden = !b.dataset.for.split(' ').includes(mode); b.setAttribute('aria-pressed', layers[b.dataset.layer]); });
    drawPanel(); drawStrip(); dressKeys(strip); drawKey();
    if (onMap()) { map._resize(); paint(); } else if (mode === 'shop') shop.draw(sel); else drawFlow();
    const on2 = $('[data-code][aria-pressed=true]', legend) || (m && m.value ? m : null);
    if (on2 && legend.scrollWidth > legend.clientWidth) { const b = on2.getBoundingClientRect(), r = legend.getBoundingClientRect(); if (b.left < r.left + 8 || b.right > r.right - 8) legend.scrollLeft += b.left - r.left - r.width / 2 + b.width / 2; }
  }
  let wide = small(); addEventListener('resize', () => { if (wide !== small()) { wide = small(); if ($('#v-map').classList.contains('on') && !flow.hidden) drawFlow(); } });

  /* ==== 一覧表 ==== */
  function renderList() {
    const h = (hs, ws) => `<colgroup>${ws.map(w => `<col style="width:${w}">`).join('')}</colgroup><thead><tr>${hs.map(x => `<th>${x}</th>`).join('')}</tr></thead>`;
    const row = (href, n, color, cells) => `<tr><th scope="row"><button type="button" data-open="${href}" style="${zs(color)}"><span class="nm">${n}</span></button></th>${cells.map(c => `<td>${fmt(c)}</td>`).join('')}</tr>`;
    const tbl = (hs, ws, body) => `<div class="box list lf-t"><table>${h(hs, ws)}<tbody>${body}</tbody></table></div>`, sec = (n, k, t) => `<tr class="g"><th colspan="${k}">${n}${t ? `<span class="g-rule">${fmt(t)}</span>` : ''}</th></tr>`;
    const three = (L, look) => L.slice(0, 3).map((e, i) => i ? `${look(e)}` : `[[${look(e)}]]`).join('、');
    $('#list').innerHTML = `<h2>貿易と交通の一覧</h2><p class="lead">赤シートで赤い語が隠れ、押すと1つずつ出る。左の名前を押すと、図や地図で開く。</p>
      <h3>国の貿易</h3>${tbl(['国', 'よく売る物', 'よく買う物', 'なぜ', '間違えやすい点'], ['160px', '20%', '20%', '24%', 'auto'], D.types.map(t => sec(t.name + '国', 5) + t.codes.map(c => row('#trade/' + c, nm(c), D.fam[topOf(c)[0]].color, [D.land[c].x, D.land[c].m, D.land[c].why, D.land[c].trap])).join('')).join(''))}
      <h3>品目の流れ</h3>${tbl(['品目', '輸出の上位（2024年）', '輸入の上位（2024年）', 'なぜ', '間違えやすい点'], ['160px', '19%', '19%', '24%', 'auto'], D.goodsGroups.map(g => sec(g.name, 5) + g.codes.map(c => row('#goods/' + c, D.goods[c].name, famCol(c), [three(GF[2024][c].x, e => nm(e[0])), three(GF[2024][c].m, e => nm(e[0])), D.goods[c].why, D.goods[c].trap])).join('')).join(''))}
      <h3>交通</h3>${tbl(['名前', '国・場所', '特徴', 'なぜ大切か・今'], ['240px', '20%', '32%', 'auto'], MC.map(g => sec(D.move[g].name, 4, D.move[g].catch) + placesOf(g).map(p => row(`#move/${g}/${p.id}`, p.n, D.move[g].color, [p.c, p.f, [p.why, p.now].filter(Boolean).join('')])).join('')).join(''))}
      <h3>遠回り比べ</h3>${tbl(['道', '長さと日数の目安', '通る所', '特徴', '間違えやすい点'], ['220px', '18%', '20%', '22%', 'auto'], D.trips.map(t => sec(t.name, 5) + t.codes.map(c => row('#route/' + c, D.route[c].name, D.route[c].color, [`${kmText(c)}<br>約${Math.round(days(c))}日`, D.route[c].text, D.route[c].point, D.route[c].trap])).join('')).join(''))}
      <h3>通信と観光</h3>${tbl(['見るもの', '要点', '覚えておくこと', '間違えやすい点'], ['200px', '20%', '32%', 'auto'], D.netGroups.map(g => sec(g.name, 4) + g.codes.map(c => row('#net/' + c, D.net[c].name, D.net[c].color, [D.net[c].catch, D.net[c].text + D.net[c].point, D.net[c].trap])).join('')).join(''))}
      <h3>商業・サービス業</h3>${shop.list(tbl, row)}
      <h3>用語</h3><div class="box list tm"><table>${h(['用語', '意味'], ['250px', 'auto'])}<tbody>${[...new Set(D.terms.map(t => t[2]))].map(k => sec(k, 2) + D.terms.filter(t => t[2] === k).map(t => `<tr><th scope="row" class="pl">${t[0]}</th><td>${fmt(t[1])}</td></tr>`).join('')).join('')}</tbody></table></div>`;
    dressKeys($('#list'));
    $('#list').onclick = e => { const b = e.target.closest('[data-open]'); if (b) location.hash = b.dataset.open; };
  }

  /* ==== クイズ（枠は quiz.js） ==== */
  const four = window.quiz.four, HINTED = D.places.filter(p => p.hint).map(p => p.id), SPOT = placesOf('strait').map(p => p.id), RANK = D.ranks.map(r => r.id), rankOf = i => D.ranks.find(r => r.id === i);
  /* 品目の問題で、答えとならべる3つ。「〜の穀物」「〜の燃料」の言葉だけでは選べないように、同じ種類か、売る国や運び方の似たものにする */
  const LIKE = { oil: 'gas coal iron', gas: 'oil coal iron', coal: 'oil gas iron', iron: 'cuore coal diamond', cuore: 'iron coal diamond', diamond: 'iron cuore coal', wheat: 'corn soy cotton', corn: 'wheat soy cotton', soy: 'corn coffee cacao', coffee: 'cacao soy cotton', cacao: 'coffee soy flower', flower: 'coffee cacao cotton', cotton: 'soy corn coffee', meat: 'fish wheat corn', fish: 'meat corn coffee', chip: 'phone pharma plane', phone: 'chip car clothes', car: 'plane chip pharma', clothes: 'phone chip car', pharma: 'chip plane phone', plane: 'car chip pharma' };
  /* 場所の問題も同じ。書いていない場所は、同じ種類から選ぶ */
  const ALIKE = { suez: 'panama main bosp', panama: 'suez main stlaw', cape: 'panama malacca gib', rhine: 'danube missi yangtze', danube: 'rhine missi yangtze', stlaw: 'missi main rhine', shanghai: 'ningbo shenzhen busan', singp: 'busan jebel tangier' };
  const inGroup = (L, c) => L.find(g => g.codes.includes(c)).codes, shopQ = q => ['shop', 'shint', 'tri'].includes(q.kind);
  /* 理由の図。答えたあとに、国や場所の名前を足す */
  const whyFig = (w, done) => w.fig === 'flow' ? `<div class="wy-s w"><div class="q-fig q-flow">${FF.country(T.y[2024][w.land], { by: 'g', name: nm(w.land), look: looker(T.y[2024][w.land]), small: small(), still: true })}</div></div>` : `<div class="wy-s w">${fig(w.fig, !done)}</div>`;
  function whyMap(o, done) {
    const col = Object.fromEntries(Object.keys(W.rings).map(k => [k, NONE])), d = o.net && D.net[o.net], on = o.fam ? Object.keys(TOP).filter(k => topOf(k)[0] === o.fam) : d ? Object.keys(d.v || NS[o.net]) : [];
    on.forEach(k => { if (col[k]) col[k] = o.fam ? PICK : d.v ? d.color : mixc(d.color, NONE, FADE[step(d, NS[o.net][k][0])]); });
    return { muted: on.length ? NONE : '#456675', grid: false, border: true, zones: W, colors: col, active: on.length ? on : ['none'], center: o.center || (small() ? [150, 12] : [155, 12]), zoom: o.zoom || 1, names: done && o.names ? o.names.map(([lon, lat, text]) => ({ lon, lat, text })) : null,
      lines: o.lines ? Object.assign({}, LINES, { list: LINES.list.filter(l => o.lines.includes(l.t)) }) : null, symbols: o.ports ? placesOf('port').filter(p => p.v).sort((a, b) => b.v - a.v).slice(0, 10).map(p => ({ lon: p.p[0], lat: p.p[1], r: Math.sqrt(p.v) * .13, color: PICK, name: p.n, quiet: true })) : null };
  }
  const renderQuiz = window.quiz({
    key: 'trade', name: '貿易と交通クイズ',
    parts: [['trade', '国の貿易'], ['goods', '品目の流れ'], ['move', '交通'], ['net', '通信と観光'], ['shop', '商業']],
    bank: () => [].concat(LC.map(c => ({ kind: 'land', c, part: 'trade' })), ['good', 'ghint'].flatMap(kind => GC.map(c => ({ kind, c, part: 'goods' }))), D.famOrder.map(c => ({ kind: 'fam', c, part: 'trade goods' })), SPOT.map(c => ({ kind: 'spot', c, part: 'move', txt: true })), HINTED.map(c => ({ kind: 'phint', c, part: 'move', noWrite: !['strait', 'port', 'river'].includes(place(c).g) })), RANK.map(c => ({ kind: 'rank', c, part: rankOf(c).href.startsWith('#net') ? 'net' : 'move' })), shop.quiz.bank()),
    reasons: D.reasons, whyFig, whyMap, core: D.core, first: D.firstQuiz, coreSay: '物や人がなぜそう動くのかを、図と地図で考える。',
    w: { land: 1, shop: .5, shint: .5, good: 1, ghint: 1, fam: 1, spot: 1, phint: 1, tri: .5, rank: .5, term: 3 }, text: { ghint: '', phint: '場所の名前', shint: '店の種類' }, say: q => q.kind === 'shint' ? shop.quiz.say(q) : (q.kind === 'ghint' ? D.goods[q.c] : place(q.c)).hint,
    terms: D.terms, like: Object.assign({}, D.like, SH.like), termPart: t => ({ '交通': 'move', '通信と観光': 'net', '商業・サービス業': 'shop' })[t[2]] || 'trade goods', apart: D.apart,
    writeOnly: n => /^[A-Z]+$/.test(n) || n === 'デジタルデバイド',      // 頭文字だけの用語と、説明から選ぶのがやさしすぎる用語
    opts: q => shopQ(q) ? shop.quiz.opts(q) : ({ land: () => four(LC, q.c, inGroup(D.types, q.c)), good: () => four(GC, q.c, LIKE[q.c].split(' '), 3), ghint: () => four(GC, q.c, LIKE[q.c].split(' '), 3), fam: () => four(D.famOrder, q.c), spot: () => four(SPOT, q.c),
      phint: () => four(D.places.filter((p, i, a) => p.id === q.c || (p.n !== place(q.c).n && a.findIndex(x => x.n === p.n) === i)).map(p => p.id), q.c, ALIKE[q.c] ? ALIKE[q.c].split(' ') : placesOf(place(q.c).g).map(p => p.id), 3), rank: () => four(/国$/.test(rankOf(q.c).n) ? RANK.filter(x => /国$/.test(rankOf(x).n)) : RANK, q.c, ['port', 'air']) })[q.kind](),
    title: q => shopQ(q) ? shop.quiz.title(q) : ({ land: 'この貿易をしている国は？', good: 'この流れは、何の貿易？', ghint: 'この説明に合う品目は？', fam: '光っている国々が、最も多く輸出しているのは？', spot: '地図の「ここ」は、船にとってどんな所？', phint: 'この説明に合う場所は？', rank: '何の順位？' })[q.kind],
    body: (q, done) => shopQ(q) ? shop.quiz.body(q)
      : q.kind === 'land' ? `<div class="q-fig q-flow">${FF.country(T.y[2024][q.c], { by: 'g', name: nm(q.c), look: looker(T.y[2024][q.c]), small: small(), ask: !done, still: true })}</div>`
      : q.kind === 'good' ? `<div class="q-fig q-flow">${FF.goods(GF[2024][q.c], { name: D.goods[q.c].name, look: k => ({ n: nm(k), c: done ? famCol(q.c) : PICK }), small: small(), ask: !done })}</div>`
      : q.kind === 'rank' ? (R => `<div class="q-bars bars">${R.L.map(([n, v]) => `<div class="bar"><span>${n}</span><span class="tr"><i style="--v:${v / R.L[0][1]};--z:#3b9ff2"></i><b>${v.toLocaleString()}${R.u}</b></span></div>`).join('')}</div>`)(rankOf(q.c)) : '<div class="q-map" id="q-map"></div>',
    after(q, done) {
      if (q.kind === 'land' || q.kind === 'good') $$('#quiz .fl-n').forEach(n => { n.removeAttribute('tabindex'); n.removeAttribute('role'); n.removeAttribute('aria-pressed'); });
      if (shopQ(q)) shop.quiz.after(q); if (q.kind !== 'fam' && q.kind !== 'spot') return;
      const c = Object.fromEntries(Object.keys(W.rings).map(k => [k, NONE])), L = Object.keys(TOP).filter(k => c[k] && q.kind === 'fam' && topOf(k)[0] === q.c), p = q.kind === 'spot' && place(q.c); L.forEach(k => { c[k] = PICK; });
      const m = new GeoMap($('#q-map'), { zones: W, colors: c, active: L.length ? L : ['none'], muted: p ? '#5d7f8e' : NONE, tint: .06, center: p ? p.p : small() ? [150, 12] : [155, 12], zoom: p ? 2.2 : 1 });
      m.show('grid', false); m.show('border', true); if (p) m.setMarkers([{ id: q.c, lon: p.p[0], lat: p.p[1], label: done ? p.n : 'ここ', color: PICK }]);
    },
    of: q => q.kind === 'tri' ? '産業別人口の割合' : q.kind === 'spot' ? place(q.c).n : null,
    notes: q => { if (shopQ(q)) return shop.quiz.notes(q); if (q.kind === 'rank') return []; if (q.kind === 'land') { const x = D.land[q.c]; return [['売る物', x.x], ['買う物', x.m], ['理由', x.why], ['注意', x.trap]]; } if (q.kind === 'good' || q.kind === 'ghint') { const x = D.goods[q.c]; return [['理由', x.why], ['輸入と輸出', x.note], ['注意', x.trap]]; } if (q.kind === 'fam') return [['主な国', D.fam[q.c].text], ['注意', D.fam[q.c].trap]]; const x = place(q.c); return [['大切な点', x.why], ['今', x.now]]; },
    qn: (q, c) => shopQ(q) ? shop.quiz.name(q)(c) : ({ land: () => nm(c), good: () => D.goods[c].name, ghint: () => D.goods[c].name, fam: () => D.fam[c].name, spot: () => place(c).role, phint: () => place(c).n, rank: () => rankOf(c).n })[q.kind](),
    why: q => shopQ(q) ? shop.quiz.why(q) : plain(({ land: () => D.land[q.c].catch + '。', good: () => D.goods[q.c].catch + '。', ghint: () => D.goods[q.c].catch + '。', fam: () => D.fam[q.c].catch + '。', spot: () => `${place(q.c).n}。${place(q.c).f}`, phint: () => place(q.c).f, rank: () => rankOf(q.c).why })[q.kind]()),
    link: q => shopQ(q) ? shop.quiz.link(q) : ({ land: () => '#trade/' + q.c, good: () => '#goods/' + q.c, ghint: () => '#goods/' + q.c, fam: () => '#top/' + q.c, spot: () => `#move/strait/${q.c}`, phint: () => `#move/${place(q.c).g}/${q.c}`, rank: () => rankOf(q.c).href })[q.kind](), see: q => ['land', 'good', 'ghint', 'shop', 'shint'].includes(q.kind) ? '図' : '地図'
  });

  /* ==== 画面の切り替え（#trade/JP、#trade/JP/oil、#goods/oil/CN、#top/fuel、#top/SA、#move/strait/suez、#route/cape、#net/cel/KE、#shop/conv、#serv/j3/IN、#list、#quiz） ==== */
  let listed = false, drawn = null;
  const tabOn = h => $$('.tabs a').forEach(a => { if (a.hash === '#' + h) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  function route() {
    const [v, arg, id] = location.hash.slice(1).split('/'), name = DICT[v] || ['start', 'list', 'quiz'].includes(v) ? v : 'trade', shown = !!DICT[name];
    $$('.view').forEach(x => x.classList.toggle('on', x.id === 'v-' + (shown ? 'map' : name))); stop(); tabOn(shown ? TAB[name] : name); window.scrollTo(0, 0);
    if (shown) {
      const from = drawn; mode = name; drawn = name; tour = null; sel = null; sub = null; year = 2024; by = 'g'; if (from !== name) layers.lanes = layers.names = layers.border = true;
      if (arg && (name === 'trade' ? has(arg, 2024) : DICT[name][arg] && arg !== 'other')) sel = arg; else if (name === 'top' && TOP[arg]) sub = arg;
      if (id && sel) { if (name === 'trade' && listedIn(sel, id)) { sub = id; by = isC(id) ? 'p' : 'g'; } else if ((name === 'goods' || name === 'serv' || (name === 'net' && sel !== 'cable')) && N[id]) sub = id; else if (name === 'move' && place(id) && place(id).g === sel) sub = id; }
      if (name === 'route') day = calm.matches ? 12 : 0; if (name === 'shop' && from !== name) shop.reset();
      if (onMap() && !map) { $('#stage').hidden = false; flow.hidden = true; initMap(); }
      render(); if (onMap()) { const p = name === 'move' && sub && place(sub); if (p) lookAt(p); else home(); }
      if (goTour != null) { startTour(TOURS[mode][+goTour]); toMap(); }
      goTour = null;
    }
    if (name === 'start' && !started) { renderStart(); started = true; }
    if (name === 'list' && !listed) { renderList(); listed = true; }
    if (name === 'quiz') renderQuiz();
  }
  addEventListener('hashchange', route);
  route();
  window.CHIRI.listSoon(() => { if (!listed) { renderList(); listed = true; } });
})();
