/* 環境問題と災害のページ */
(function () {
  'use strict';
  const { $, $$, fmt, inkOn, shuffle, store, dressKeys, tourPath, tourList, panelTop, showFig, covered, startSheet, litUp, AT } = window.CHIRI;
  const D = window.ENVC, W = window.COUNTRIES, JP = window.JAPAN, PL = window.PLATES, S = window.ENV_STATS, N = W.names, M = window.MECH, fig = window.envFig;
  const EC = D.envGroups.flatMap(g => g.codes), DC = D.disGroups.flatMap(g => g.codes), HC = D.hotGroups.flatMap(g => g.codes), JC = D.jpGroups.flatMap(g => g.codes), RC = Object.keys(D.risk), LC = Object.keys(D.land), IT = D.item;
  const TAB = { env: 'env', where: 'env', dis: 'dis', japan: 'dis', town: 'town' }, SEG = [['env', '仕組みの図', 'where', '世界の地図'], ['dis', '仕組みの図', 'japan', '日本の地図']];
  const has = { env: c => EC.includes(c), dis: c => DC.includes(c), where: c => HC.includes(c), japan: c => JC.includes(c), town: c => !!(D.risk[c] || D.land[c]) };
  const NONE = '#2e4a59', PICK = '#ffd35c', zs = h => `--z:${h};--zi:${inkOn(h)}`, nm = c => ({ US: 'アメリカ', CD: 'コンゴ民主共和国' })[c] || N[c] || c, plain = s => s.replace(/\[\[|\]\]/g, '');
  const spot = id => D.spots.find(p => p.id === id) || D.jspots.find(p => p.id === id), spotsOf = g => (mode === 'japan' ? D.jspots : D.spots).filter(p => p.g === g);
  const KIND = { s: ['海溝型', '#e2412f'], i: ['内陸や日本海', '#f2a02e'], f: ['心配されている', '#ffffff'] };

  let mode = 'env', sel = null, sub = null, tour = null, t = 0, map, R = null, town = null, level = 0;      // t は図の進みぐあい、sub は地図で選んだ場所や国
  const layers = { names: true, border: true }, legend = $('#legend'), panel = $('#panel'), strip = $('#strip'), slider = $('#tm-in'), svg = $('#mech-svg'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const small = () => innerWidth < 760, onMech = () => mode === 'env' || mode === 'dis', onMap = () => mode === 'where' || mode === 'japan', code = () => sel || { env: 'warm', dis: 'trench', where: 'co2', japan: 'quake', town: null }[mode];
  const risk = () => mode === 'town' && D.risk[sel], land = () => mode === 'town' && D.land[sel], wet = () => risk() && risk().water !== 'calm';

  /* 重要ポイントの道すじ。タブの順に、重要ポイントのある画面をならべる。「次の重要ポイント」は、この順に進む（common.js の tourPath） */
  tourPath([['#env', '環境問題', D.tours.env], ['#where', '世界の地図', D.tours.where], ['#dis', '日本の災害', D.tours.dis], ['#japan', '日本の地図', D.tours.japan], ['#town', '防災の町', D.tours.town]]);

  /* ==== まずこの5つ ==== */
  /* 上から読むだけの1枚。文は env-content.js の first、形は common.js の startSheet。図と地図は動かせない小さなもの */
  let started = false, goTour = null;      // goTour は、入口から開く重要ポイントの番号
  function renderStart() {
    const F = D.first, sq = (c, s) => `<span><i class="sq" style="--z:${c}"></i>${s}</span>`, box = (cap, L) => `<div class="map-key low"><span class="cap">${cap}</span>${L}</div>`;
    const KEY = {
      cap: () => { const d = D.hot.cap; return box('1人当たりの二酸化炭素の排出量（t）', d.cut.concat(0).map((c, i) => sq(mixc(d.color, NONE, FADE[i]), i < 4 ? c + '〜' : d.cut[3] + '未満')).join('')); },
      dry: () => box('気候', sq(DRYC.BW, '砂漠') + sq(DRYC.BS, 'ステップ')), quake: () => box('震源の深さ', DEEP.map(d => sq(d[1], d[2].replace('kmより浅い', 'kmまで').replace('kmより深い', 'km〜'))).join('')),
      snow: () => box('豪雪地帯', sq(D.jp.snow.color, '全域') + sq(mixc(D.jp.snow.color, '#456675', .55), '一部'))
    };
    const row = ([href, text]) => { const [m, c] = href.slice(1).split('/'), o = m === 'town' ? D.land[c] : IT[c]; return { href, cls: 'st-c', mark: `<i style="--z:${o.color}"></i>`, name: o.name, text: fmt(text) }; };
    const pic = k => Array.isArray(k) ? `<figure><figcaption>${k[3]}</figcaption><svg class="ev-crop" viewBox="${k[2]}" role="img" aria-label="${k[3]}">${M.fig(k[0], k[1], { k: 1.1 })}</svg></figure>` : `<figure><figcaption>${fig.title(k)}</figcaption>${fig(k)}</figure>`;
    startSheet($('#start'), {
      pic: '図', lead: `環境問題は${EC.length}つ、日本の災害は${DC.length}ある。1つずつ見る前に、どこで、なぜ起こるのかを${F.length}つだけ見ておく。`,
      items: F.map(x => ({ title: x.title, text: x.text, world: x.map === 'where', rows: x.rows.map(row), over: x.code ? KEY[x.code]() : '', lit: x.map === 'town' ? x.names.map(([k]) => ({ id: k, name: D.land[k].name, color: D.land[k].color })) : null, go: { href: x.go[0], text: x.go[1], attr: ` data-go="${x.go[2]}"` }, why: x.why && Object.assign({}, x.why, { fig: `<div class="st-figs">${x.why.figs.map(pic).join('')}</div>` }) })),
      end: `${EC.length + DC.length}の図は、原因から被害までを4つの段階に分けて動かせる。条約と警戒レベルは、一覧表にある。`
    });
    $('#start').addEventListener('click', e => { const l = e.target.closest('a'); if (l) goTour = l.dataset.go || null; });
    $$('.st-map').forEach((el, i) => {
      const x = F[i], c = x.code;
      if (x.map === 'town') {
        setTimeout(() => {
          town = town || window.RELIEF_SCENES.bosai(); town.covers = town.water.calm; const r = new Relief(el, { scene: town, colors: LCOL, interactive: false, active: null, level: 0, map: false });
          const label = id => { r.setLabels(x.names.filter(q => !id || q[0] === id).map(([k, side]) => Object.assign({ code: k, text: D.land[k].name.replace('（扇状地）', ''), x: D.land[k].p[0], y: D.land[k].p[1] }, side ? { side } : {}))); $$('.rl', el).forEach(b => { b.tabIndex = -1; }); }; label();
          litUp(el, { light: id => { r.setActive(id && [id]); label(id); }, hit: e => { const c = r.hitAt(e); return x.names.some(q => q[0] === c) ? c : null; } });
        }, 60); return;
      }
      const jp = x.map === 'japan', Z = jp ? JP : c === 'dry' ? window.CLIMATE_ZONES : W, base = Object.fromEntries(Object.keys(Z.rings).map(k => [k, jp ? '#5f8494' : NONE])); let on = jp ? Object.keys(base) : ['BW', 'BS'], names = [], syms = [], flows = [];
      if (c === 'cap') { on = []; Object.keys(base).forEach(k => { const v = val('cap', k); if (v != null) { base[k] = mixc(D.hot.cap.color, NONE, FADE[stepc(D.hot.cap, v)]); on.push(k); } }); names = x.names.map(k => ({ lon: AT[k][0], lat: AT[k][1], text: `${nm(k)} ${S.co2[k][2].toFixed(1)}t`, dodge: true })); }
      if (c === 'dry') { base.BW = DRYC.BW; base.BS = DRYC.BS; syms = x.pins.map(k => ({ lon: spot(k).p[0], lat: spot(k).p[1], r: 5, color: '#ffffff', name: spot(k).n, quiet: true })); names = x.pins.map(k => ({ lon: spot(k).p[0], lat: spot(k).p[1], text: spot(k).n.replace(/の流域|盆地/, ''), dodge: true })); }
      if (c === 'quake') syms = quakes(.7);
      if (c === 'snow') { D.jp.snow.full1.forEach(k => { base[k] = D.jp.snow.color; }); D.jp.snow.part.forEach(k => { base[k] = mixc(D.jp.snow.color, '#456675', .55); }); flows = SNOWWIND(); }
      const h = jp ? HOME[c] : { lon: 155, lat: 12, zoom: 1 }, m = new GeoMap(el, { interactive: false, tint: 0, zones: Z, colors: base, active: on, muted: c === 'cap' ? '#203a48' : '#456675', lines: LINES, center: [h.lon, h.lat], zoom: jp ? h.zoom * (small() ? .74 : 1) : 1, avoid: () => covered(el) });
      m.show('grid', false); m.show('motion', true); m.show('border', c === 'cap'); m.showLines(c === 'quake' ? null : ['none']); m.setLines(null); m.setFlows(flows); m.setSymbols(syms); m.setMotion([], names);
    });
  }

  /* ==== 選ぶ帯 ==== */
  function drawLegend() {
    legend.className = 'legend po';
    const sg = SEG.find(s => s.includes(mode)), seg = sg ? `<div class="seg" role="group" aria-label="見方">${[[sg[0], sg[1]], [sg[2], sg[3]]].map(([m, n]) => `<a href="#${m}"${m === mode ? ' aria-current="true"' : ''}>${n}</a>`).join('')}</div>` : '';
    const chip = (c, o, k) => `<button type="button" class="cb" data-code="${c}"><i class="${k || ''}" style="--z:${o.color}"></i>${o.name.replace('（扇状地）', '')}</button>`, grp = (G, T, k) => G.map(g => `<div class="cg" style="--g:${g.codes.length}"><span>${g.name}</span>${g.codes.map(c => chip(c, T[c], k)).join('')}</div>`).join('');
    legend.innerHTML = seg + (onMech() ? grp(mode === 'env' ? D.envGroups : D.disGroups, IT) : mode === 'where' ? grp(D.hotGroups, D.hot, 'pt') : mode === 'japan' ? grp(D.jpGroups, D.jp, 'pt') : grp([{ name: '災害', codes: RC }], D.risk) + grp([{ name: '土地の種類', codes: LC }], D.land));
  }
  legend.addEventListener('click', e => { const c = e.target.closest('[data-code]'); if (c) choose(c.dataset.code); });
  const choose = c => pick(sel === c && !tour && !sub ? null : c);
  const mark = () => { const h = '#' + mode + (tour || !(sel || sub) ? '' : '/' + (sel || code())) + (sub && !tour ? '/' + sub : ''); if (location.hash !== h) history.replaceState(null, '', h); };
  function pick(c, s, tr) {
    stop(); const was = sel, had = tour || sub; tour = tr || null; sel = c || null; sub = s || null; mark();
    if (onMech() && (was !== sel || had)) t = 0;
    if (mode === 'town') level = wet() ? (tr ? tr.t : .55) : 0;
    render();
    if (onMech()) run(tr ? tr.t : .25); if (onMap()) { const p = sub && spot(sub); if (p) lookAt(p); else if (had || was !== sel) home(); }
  }

  /* ==== しくみの図 ==== */
  const stepOf = x => Math.max(0, Math.min(3, Math.ceil(x * 4 - .02) - 1));
  const figK = () => innerWidth >= 760 && innerHeight > 500 ? 1 : innerHeight > innerWidth ? 1.8 : 1.3;      // 図の文字の大きさ。スマホでは図の全体が入るまで縮むので、そのぶん大きくする
  function drawMech() {
    const c = code(); svg.innerHTML = M.fig(c, t, { k: figK() }); if (figK() > 1.5) M.thin(svg); slider.value = t;
    const i = stepOf(t); $$('#stg button').forEach((b, k) => b.setAttribute('aria-pressed', k === i)); $$('.sl button', panel).forEach((b, k) => b.classList.toggle('on', k === i));
  }
  let raf = 0, rise = false, held = false;      // rise は町の水位を上げている間、held は▶で止めたあと（次の▶は続きから）
  function stop() { cancelAnimationFrame(raf); raf = 0; if (rise && R) { R.run = (R.run || 0) + 1; R.setLevel(level); } rise = false; const b = $('#play'); b.classList.remove('on'); b.setAttribute('aria-label', wet() ? '水位を上げる' : '初めから動かす'); }
  /* to まで動かす。1段階に約2.4秒 */
  function run(to, from) {
    stop(); if (from != null) t = from; if (calm.matches) { t = to; drawMech(); return; }
    let last = 0, drawn = 0; $('#play').classList.add('on'); $('#play').setAttribute('aria-label', '止める');
    const go = n => { t = Math.min(to, t + (last ? Math.min(60, n - last) : 0) * .000104); last = n; if (n - drawn > 24 || t >= to) { drawMech(); drawn = n; } if (t < to) raf = requestAnimationFrame(go); else stop(); }; raf = requestAnimationFrame(go);
  }
  const drawSteps = () => { $('#stg').innerHTML = onMech() ? IT[code()].n.map((s, i) => `<button type="button" data-step="${i}"><b>${i + 1}</b><span>${s}</span></button>`).join('') : ''; };
  const toStep = i => { i = +i; run((i + 1) / 4, i / 4); };
  $('#stg').addEventListener('click', e => { const b = e.target.closest('[data-step]'); if (b) toStep(b.dataset.step); });
  slider.addEventListener('input', () => { stop(); if (onMech()) { t = +slider.value; drawMech(); } else { level = +slider.value; if (R) { R.run = (R.run || 0) + 1; R.setLevel(level); } levelText(); } });
  $('#play').addEventListener('click', () => {
    if (onMech()) { if (raf) stop(); else run(1, t > .985 ? 0 : t); return; }
    if (!R) return; if (rise) { stop(); held = true; return; }
    if (!held || level > .985) level = R.level = 0; held = false; rise = true; $('#play').classList.add('on'); $('#play').setAttribute('aria-label', '止める');
    R.glide(1, v => { if (!rise) return; level = v; slider.value = v; levelText(); if (v >= 1) { rise = false; stop(); } }, 6500);
  });

  /* ==== 防災の町 ==== */
  const LCOL = Object.fromEntries(LC.map(c => [c, D.land[c].color])), lit = () => risk() ? risk().lands : land() ? [sel] : null;
  const WET = { flood: [[.25, 'いつもの川'], [.36, '旧河道に水がたまる'], [.46, '後背湿地がつかる'], [.7, '海沿いの低地もつかる'], [.85, '自然堤防もつかり出す'], [9, '残るのは、台地と谷の出口']], wave: [[.24, 'まだ陸に上がらない'], [.42, '海沿いの低地と埋立地がつかる'], [.7, '後背湿地まで進む'], [9, '川沿いに、奥まで進む']] };
  function levelText() { if (!wet()) return; const w = risk().water; $('#tm-out').innerHTML = `${WET[w].find(x => level < x[0])[1]}<small>${w === 'wave' ? `海面が ${(level * 7).toFixed(1)}m 上がったとき` : '川の水位を上げている'}</small>`; }
  function drawTown() {
    const box = $('#town-fig'); if (!town) { setTimeout(() => { town = window.RELIEF_SCENES.bosai(); if (mode === 'town') drawTown(); }, 40); return; }
    town.covers = town.water[risk() ? risk().water : 'calm']; const o = { level: wet() ? level : 0, active: wet() ? null : lit(), map: false };
    if (!R) { const w = $('.tr-wait', box); if (w) w.remove(); R = new Relief(box, Object.assign({ scene: town, colors: LCOL, tooltip: c => D.land[c] ? `<b>${D.land[c].name}</b><small>${D.land[c].catch}</small>` : '', onPick: c => { if (c) choose(c); else if (sel) pick(null); }, onLabel: c => choose(c) }, o)); }
    else R.setScene(town, o);
    const L = lit() || (small() ? ['fan', 'cliff', 'upland', 'back', 'oldriver', 'fill'] : LC); R.setLabels((wet() ? [...new Set(risk().lands.concat('levee', 'upland'))] : L).map(c => ({ code: c, text: D.land[c].name.replace('（扇状地）', ''), x: D.land[c].p[0], y: D.land[c].p[1], side: c === 'low' ? 'left' : '' })));
    if (small()) { const c = (lit() || ['oldriver'])[0]; box.scrollLeft = D.land[c].p[0] / 210 * 693 - box.clientWidth / 2; } levelText();
  }

  /* ==== 地図 ==== */
  const mixc = (a, b, u) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - u) + parseInt(b.slice(i, i + 2), 16) * u).toString(16).padStart(2, '0')).join('');
  const FADE = [0, .3, .52, .7, .84], stepc = (x, v) => { const i = x.cut.findIndex(c => v >= c); return i < 0 ? x.cut.length : i; };
  const GAIN = '#4fc27a', LOSS = ['#e0523a', '#f0a06a'], SAME = '#8fa3ad', chg = k => S.forest[k] && S.forest[k][1] - S.forest[k][0], fcol = v => v <= -8 ? LOSS[0] : v <= -2 ? LOSS[1] : v >= 2 ? GAIN : SAME;
  const DEEP = [[30, '#ff5a3c', '30kmより浅い'], [100, '#ffb03a', '30〜100km'], [300, '#5fd0c4', '100〜300km'], [999, '#5aa2ff', '300kmより深い']], deep = d => DEEP.find(x => d < x[0])[1];
  const DRYC = { BW: '#f0c04a', BS: '#c99a4a' }, choro = c => ['co2', 'cap', 'forest'].includes(c), val = (x, k) => x === 'forest' ? chg(k) : S.co2[k] && (x === 'co2' ? S.co2[k][1] / 100 : S.co2[k][2]);
  const PT = [...new Set(PL.lines.map(l => l.t))], LINES = { q: PL.zones.q, list: PL.lines, colors: Object.fromEntries(PT.map(k => [k, '#ffffff'])) };
  function initMap() {
    map = new GeoMap($('#stage'), {
      zones: W, colors: Object.fromEntries(Object.keys(W.rings).map(k => [k, NONE])), lines: LINES, muted: NONE, tint: .1, plainCurrents: true, center: small() ? [150, 12] : [155, 12], avoid: () => covered($('#stage')), tooltip: tip,
      onMarker: id => pick(spot(id).g, sub === id ? null : id), onSymbol: s => { if (s.id) pick(spot(s.id).g, sub === s.id ? null : s.id); },
      onPick: c => { if (c && mode === 'where' && choro(code()) && val(code(), c) != null) pick(code(), sub === c ? null : c); }
    });
    map.show('grid', false); map.show('motion', true);
  }
  const oku = v => (v / 100).toFixed(v < 100 ? 2 : 1), txt = (x, k) => x === 'co2' ? `${oku(S.co2[k][1])}億t（世界の${(S.co2[k][1] / S.world[1] * 100).toFixed(1)}%）` : x === 'cap' ? `1人当たり ${S.co2[k][2].toFixed(1)}t` : `${S.forest[k][0].toFixed(1)}% → ${S.forest[k][1].toFixed(1)}%`;
  function tip(c) {
    if (!c) return ''; const x = code();
    if (mode === 'where') return choro(x) ? `<b>${nm(c)}</b><small>${val(x, c) != null ? txt(x, c) : 'データなし'}</small>` : x === 'dry' && DRYC[c] ? `<b>${c === 'BW' ? '砂漠気候（BW）' : 'ステップ気候（BS）'}</b>` : '';
    const d = D.jp[x], n = JP.names[c]; return !n ? '' : d.full1 ? `<b>${n}</b><small>${x === 'snow' ? (d.full1.includes(c) ? '全域が豪雪地帯' : d.part.includes(c) ? '一部が豪雪地帯' : '豪雪地帯ではない') : d.full1.concat(d.part).includes(c) ? '冷害の起こりやすい所' : ''}</small>` : `<b>${n}</b>`;
  }
  const quakes = f => S.quakes.map(q => ({ lon: q[0], lat: q[1], color: deep(q[2]), size: (q[3] >= 7.5 ? 1.5 : q[3] >= 7 ? 1 : .62) * f, name: `${q[4]}年　M${q[3].toFixed(1)}`, info: `深さ 約${q[2]}km`, quiet: true })).sort((a, b) => b.size - a.size);
  const SNOWWIND = () => [[[128.5, 45], [137, 39.6]], [[127, 41.5], [134.6, 36.8]]].map(([a, b]) => ({ from: a, to: b, color: '#ffffff', w: 7, bend: .08 }));
  const HOME = { japan: { lon: 137.6, lat: 37.8, zoom: 8.4 }, quake: { lon: 139, lat: 36, zoom: 5.4 }, snow: { lon: 137, lat: 38.4, zoom: 7.4 }, cold: { lon: 143, lat: 40.4, zoom: 8.6 } };
  const lookAt = p => map.view({ lon: p.p[0], lat: p.p[1], zoom: p.z || 3 }), home = () => map.view(mode === 'japan' ? (z => Object.assign({}, z, { zoom: z.zoom * (innerHeight <= 500 ? .68 : small() ? .74 : 1) }))(HOME[code()] || HOME.japan) : null);
  function paint() {
    const x = code(), jp = mode === 'japan', Z = jp ? JP : x === 'dry' ? window.CLIMATE_ZONES : W; let base = Object.fromEntries(Object.keys(Z.rings).map(k => [k, NONE])), on = ['none'], muted = NONE, syms = [], flows = [];
    if (jp) {
      const d = D.jp[x]; muted = '#456675'; base = Object.fromEntries(Object.keys(JP.rings).map(k => [k, '#5f8494'])); on = Object.keys(JP.rings);
      if (d.full1) { d.full1.forEach(k => { base[k] = d.color; }); d.part.forEach(k => { base[k] = mixc(d.color, '#456675', .55); }); }
      if (x === 'quake') syms = quakes(1);
      if (x === 'snow') flows = SNOWWIND();
      if (x === 'cold') flows = [[[151, 45.5], [143.4, 41]], [[150.5, 42], [142.8, 38.8]]].map(([a, b]) => ({ from: a, to: b, color: '#5fd0c4', w: 8, bend: -.12 }));
    } else if (x === 'dry') { base.BW = DRYC.BW; base.BS = DRYC.BS; on = ['BW', 'BS']; muted = '#456675'; }
    else if (choro(x)) {
      const d = D.hot[x]; Object.keys(base).forEach(k => { const v = val(x, k); if (v != null) base[k] = x === 'forest' ? fcol(v) : mixc(d.color, NONE, FADE[stepc(d, v)]); }); on = sub && N[sub] ? [sub] : Object.keys(base).filter(k => val(x, k) != null); muted = '#203a48';
    } else muted = '#456675';
    if (x === 'acid') flows = [[[350, 51.5], [33, 57]], [[262, 38], [300, 47.5]], [[102, 30], [136, 36]]].map(([a, b]) => ({ from: a, to: b, color: '#ffffff', w: 5, bend: .18 }));
    if (x === 'acid' || x === 'sea') syms = spotsOf(x).map(p => ({ id: p.id, lon: p.p[0], lat: p.p[1], r: p.r * (small() ? .62 : 1), color: D.hot[x].color, name: p.n, info: p.c, dim: !!sub && sub !== p.id }));
    map.setFlows(flows); map.setSymbols(syms); map.setMuted(muted); map.setZones(Z, base, true); map.setActive(on); map.showLines(x === 'quake' ? null : ['none']); map.setLines(null); map.show('currents', x === 'sea'); map.show('border', layers.border && !jp && x !== 'sea');
    const pins = x === 'quake' ? [] : spotsOf(x).map(p => ({ id: p.id, lon: p.p[0], lat: p.p[1], label: p.y ? `${p.n.replace(/^(東北地方太平洋沖|兵庫県南部|北海道南西沖)地震$/, '$1')} ${p.y}` : p.n.replace(/（.*/, ''), color: p.k ? KIND[p.k][1] : D[jp ? 'jp' : 'hot'][x].color }));
    let names = []; const at = (k, s) => AT[k] && { lon: AT[k][0], lat: AT[k][1], text: s || nm(k), dodge: true };
    if (layers.names && choro(x)) names = (sub ? [sub] : x === 'co2' ? ['CN', 'US', 'IN', 'RU', 'JP', 'IR', 'ID', 'SA', 'DE', 'CA', 'BR'] : x === 'cap' ? ['US', 'CA', 'AU', 'SA', 'RU', 'CN', 'IN', 'JP', 'DE', 'BR', 'KZ', 'CD'] : ['BR', 'ID', 'MM', 'CD', 'CN', 'VN', 'IN', 'PY', 'JP', 'TZ', 'FR']).map(k => at(k));
    if (jp && layers.names) { if (x === 'quake') names = [[147.4, 38.2, '日本海溝'], [152.6, 43.4, '千島海溝'], [135.6, 30.3, '南海トラフ'], [146.6, 30.8, '伊豆・小笠原海溝']].map(([lon, lat, text]) => ({ lon, lat, text })); if (x === 'snow') names = [[140.3, 39.7, '秋田'], [138.8, 37.4, '新潟'], [136.7, 36.6, '石川・富山'], [142.6, 43.4, '北海道'], [133.9, 35.5, '鳥取'], [125.4, 43.4, '北西の季節風']].map(([lon, lat, text]) => ({ lon, lat, text })); if (x === 'cold') names = [[141.2, 40.7, '青森'], [141.4, 39.5, '岩手'], [140.9, 38.4, '宮城'], [142.6, 43.4, '北海道'], [139, 39.8, '秋田'], [149, 44, 'やませ']].map(([lon, lat, text]) => ({ lon, lat, text })); }
    map.setMotion([], names.filter(Boolean)); map.setMarkers(pins);
  }
  function drawKey() {
    const k = [], x = code(), sq = (c, s) => k.push(`<span><i class="sq" style="--z:${c}"></i>${s}</span>`);
    if (mode === 'where') { const d = D.hot[x]; if (x === 'co2' || x === 'cap') { sq(d.color, d.cut[0].toLocaleString() + d.unit + '以上'); d.cut.slice(1).forEach((c, i) => sq(mixc(d.color, NONE, FADE[i + 1]), c.toLocaleString() + d.unit + '以上')); sq(mixc(d.color, NONE, FADE[4]), d.cut[3] + d.unit + '未満'); }
      if (x === 'forest') { sq(LOSS[0], '国土の8%分以上減った'); sq(LOSS[1], '2〜8%分減った'); sq(SAME, 'ほぼ同じ'); sq(GAIN, '2%分以上増えた'); } if (x === 'dry') { sq(DRYC.BW, '砂漠気候'); sq(DRYC.BS, 'ステップ気候'); } if (x === 'acid') k.push('<span>白い矢印＝煙の動き</span>'); if (x === 'sea') k.push('<span>円＝ごみの集まる所　細い線＝海流</span>'); }
    if (mode === 'japan') { if (x === 'quake') { k.push('<span>震源の深さ</span>'); DEEP.forEach(d => sq(d[1], d[2])); } if (x === 'past') Object.values(KIND).forEach(v => sq(v[1], v[0])); if (x === 'snow') { sq(D.jp.snow.color, '全域が豪雪地帯'); sq(mixc(D.jp.snow.color, '#456675', .55), '一部が豪雪地帯'); } if (x === 'cold') { sq(D.jp.cold.color, '冷害が多い'); sq(mixc(D.jp.cold.color, '#456675', .55), '一部で多い'); } }
    $('#key').hidden = !k.length || !onMap(); $('#key').innerHTML = k.join('');
  }
  $('#layers').addEventListener('click', e => { const b = e.target.closest('[data-layer]'); if (!b) return; const n = b.dataset.layer; layers[n] = !layers[n]; b.setAttribute('aria-pressed', layers[n]); paint(); });
  $('#zoom').addEventListener('click', e => { const z = e.target.dataset.zoom; if (z) { if (+z) map.zoomBy(+z); else home(); } });

  /* ==== 図の下の帯 ==== */
  const figCard = k => `<div class="fig wide-f"><h3>${fig.title(k)}</h3>${fig(k)}</div>`;
  const spotCard = s => `<button type="button" class="spot${sub === s.id ? ' on' : ''}" data-id="${s.id}"><b>${s.n}</b><small>${s.y ? `${s.y}年　${s.m}` : s.c || s.m}</small><span>${s.d ? `<b style="font-size:13px">${s.d}</b>` : ''}${fmt(s.f)}</span></button>`;
  const bar = (attr, n, v, max, color, text, cls) => `<button type="button" class="bar${cls || ''}" ${attr}><span>${n}</span><span class="tr"><i style="--v:${v / max};--z:${color}"></i><b>${text}</b></span></button>`;
  const barCard = (title, rows, cls) => `<div class="bars solo ${cls || ''}"><h3>${title}</h3>${rows}</div>`;
  const MAIN = 'BR ID MM KH PY TZ CD MZ AO PE BO MX MG MY CO VN CU ES CN IT FR TR IN JP GR NZ US CA RU AU'.split(' ');      // 森林の順位は、よく出てくる国だけでくらべる
  const thumb = c => `<button type="button" class="th" data-code="${c}"><svg viewBox="0 0 1000 460" aria-hidden="true">${M.fig(c, 1, { k: 1 })}</svg><b>${IT[c].name}</b><small>${IT[c].catch}</small></button>`, on = k => sub === k ? ' on' : '';
  const topBy = (x, n, dir) => Object.keys(x === 'forest' ? S.forest : S.co2).filter(k => N[k] && (x !== 'forest' || MAIN.includes(k))).sort((a, b) => (val(x, b) - val(x, a)) * (dir || 1)).slice(0, n);
  const emit = () => { const L = topBy('co2', 8), m = val('co2', L[0]); return barCard('排出量の多い国（2024年、世界に占める割合）', L.map(k => bar(`data-go="#where/co2/${k}"`, nm(k), val('co2', k), m, D.hot.co2.color, (S.co2[k][1] / S.world[1] * 100).toFixed(1) + '%', k === 'JP' ? ' jp' : on(k))).join('')); };
  const mark3 = v => `<span class="r${v}">${D.riskMark[v]}</span>`;
  const matrix = () => `<div class="mx"><h3>土地の種類と、災害の起こりやすさ</h3><table><thead><tr><th></th>${RC.map(c => `<th${sel === c ? ' class="col"' : ''}>${D.risk[c].name.replace('崖崩れ・地滑り', '崖崩れなど')}</th>`).join('')}</tr></thead><tbody>${LC.map(l => `<tr${sel === l ? ' class="on"' : ''}><th scope="row"><button type="button" data-code="${l}"><i style="--z:${D.land[l].color}"></i>${D.land[l].name.replace('（扇状地）', '')}</button></th>${RC.map((c, i) => `<td${sel === c ? ' class="col"' : ''}>${mark3(D.land[l].r[i])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const levels = () => `<div class="mx lvl"><h3>警戒レベルと、とる行動</h3><table><thead><tr><th></th><th>気象庁が出す情報</th><th>市町村が出す情報</th><th>とる行動</th></tr></thead><tbody>${D.level.map(l => `<tr><td><span class="n" style="${zs(l[1])}">${l[0]}</span></td><td><b>${l[2]}</b></td><td><b>${l[3] || '—'}</b></td><td class="w">${fmt(l[4])}</td></tr>`).join('')}</tbody></table></div>`;
  function drawStrip() {
    let title, html; const x = code();
    if (onMech()) {
      const G = mode === 'env' ? EC : DC, f = tour && tour.fig, E = {
        warm: () => figCard('ppm') + figCard('temp') + emit(), ozone: () => figCard('hole'), acid: () => figCard('ph'), trench: () => figCard('two'), inland: () => figCard('two'), tsunami: () => figCard('speed'), rain: () => figCard('river'),
        aral: () => barCard('アラル海の広さ', bar('disabled', '1960年頃', 6.8, 6.8, '#3b9ff2', '約6.8万km²') + bar('disabled', '今', .7, 6.8, '#3b9ff2', '約0.7万km²') + '<small class="un">元の広さは、北海道の8割ほど</small>'),
        forest: () => { const L = ['BR', 'ID', 'MM', 'KH', 'PY'], c = (h, i) => `<div><h4>${h}</h4>${L.map(k => bar(`data-go="#where/forest/${k}"`, nm(k), S.forest[k][i], 100, '#3aa35b', S.forest[k][i].toFixed(0) + '%')).join('')}</div>`; return `<div class="bars cr2"><h3>国土に占める森林の割合</h3><div class="bars-cols">${c('1990年', 0)}${c('2023年', 1)}</div></div>`; },
        slide: () => barCard('2025年に起きた土砂災害（578件）', [['崖崩れ', 444], ['土石流など', 91], ['地滑り', 43]].map(([n, v]) => bar('disabled', n, v, 444, '#8a6a43', v + '件')).join(''))
      }[x]; title = '詳しい資料と、ほかの図<small>図を押すと、上で動く</small>'; html = (E ? E() : f ? figCard(f) : '') + G.filter(c => c !== x).map(thumb).join('');
    } else if (mode === 'where') {
      if (x === 'co2') { title = '国を比べる<small>押すと、地図で光る</small>'; html = emit() + `<div class="bars cr2"><h3>1990年からの変化（億t）</h3><div class="bars-cols">${[0, 1].map(i => `<div><h4>${S.co2y[i]}年</h4>${['CN', 'US', 'IN', 'RU', 'JP', 'DE'].map(k => bar(`data-code2="${k}"`, nm(k), S.co2[k][i], S.co2.CN[1], D.hot.co2.color, oku(S.co2[k][i]), on(k))).join('')}</div>`).join('')}</div></div>` + figCard('ppm'); }
      else if (x === 'cap') { const L = ['QA', 'SA', 'RU', 'CA', 'AU', 'US', 'KR', 'CN', 'JP', 'IN', 'KE'].concat(sub && S.co2[sub] ? [sub] : []).filter((k, i, a) => a.indexOf(k) === i && S.co2[k]).sort((a, b) => val('cap', b) - val('cap', a)); title = '国を比べる<small>押すと、地図で光る</small>'; html = barCard('1人当たりの排出量（2024年）', L.map(k => bar(`data-code2="${k}"`, nm(k), val('cap', k), val('cap', L[0]), D.hot.cap.color, val('cap', k).toFixed(1) + 't', k === 'JP' ? ' jp' : on(k))).join('') + `<small class="un">世界の平均　${S.world[2]}t</small>`) + emit(); }
      else if (x === 'forest') { const b = (h, L, c) => barCard(h, L.map(k => bar(`data-code2="${k}"`, nm(k), Math.abs(chg(k)), 30, c, (chg(k) > 0 ? '+' : '−') + Math.abs(chg(k)).toFixed(1), on(k))).join('')); title = '国土に占める割合が、どれだけ変わった？<small>1990年から2023年。単位は、国土に占める%の差</small>'; html = b('大きく減った国（主な国から）', topBy('forest', 8, -1), LOSS[0]) + b('大きく増えた国（主な国から）', topBy('forest', 8), GAIN); }
      else { title = '場所を選ぶ<small>押すと、地図が動く</small>'; html = spotsOf(x).map(spotCard).join('') + thumb(D.hot[x].item); }
    } else if (mode === 'japan') { title = spotsOf(x).length ? '場所を選ぶ<small>押すと、地図が動く</small>' : '仕組みの図で見る'; html = spotsOf(x).map(spotCard).join('') + (x === 'quake' || x === 'past' ? figCard('two') : '') + [...new Set([D.jp[x].item].concat({ quake: ['tsunami'], past: ['tsunami', 'liquid'], water: ['rain', 'slide'], snow: ['cold'], cold: ['snow'] }[x] || []))].map(thumb).join(''); }
    else { title = '早見表<small>土地の名前を押すと、上の図で光る</small>'; html = matrix() + levels(); }
    strip.innerHTML = `<h2>${title}</h2><div class="cards figs-row">${html}</div>`;
  }
  fig.watch(strip); fig.watch(panel);
  strip.addEventListener('click', e => {
    const got = k => { const x = e.target.closest(`[data-${k}]`); return x ? x.dataset[k] : null; }; let v;
    if ((v = got('id'))) pick(spot(v).g, sub === v ? null : v); else if ((v = got('code2'))) pick(code(), sub === v ? null : v); else if ((v = got('go'))) location.hash = v;
    else if ((v = got('code'))) { if (onMap()) location.hash = (EC.includes(v) ? '#env/' : '#dis/') + v; else pick(v); } else return;
    toFig();
  });

  /* ==== 解説 ==== */
  const tours = () => tourList(D.tours[mode], tour, x => `${x.fig ? pFig(x.fig) : ''}${onMech() ? steps(x.code) : ''}`);
  const head = (name, s, color) => `<div class="lf-head" style="${zs(color)}"><h2>${name}</h2>${s ? `<p>${s}</p>` : ''}</div>`;
  const dl = L => `<dl>${L.filter(x => x[1]).map(([a, b]) => `<dt>${a}</dt><dd>${fmt(b)}</dd>`).join('')}</dl>`, trap = s => s ? `<p class="p-trap"><b>間違えやすい点</b>${fmt(s)}</p>` : '';
  const pFig = k => `<figure class="p-fig" style="margin:0 0 16px">${fig(k)}<figcaption>${fig.title(k)}</figcaption></figure>`, link = (h, s) => `<a class="p-link" href="#${h}">${s}</a>`;
  const intro = (h, p, extra) => `<div class="p-intro"><h2>${h}</h2><p>${p}</p></div>${tours()}${extra || ''}`;
  const splits = (h, L) => `<h3 class="p-sec">${h}</h3><ul class="split">${L.map(([a, b]) => `<li style="grid-template-columns:1fr"><span><b>${a}</b><br>${fmt(b)}</span></li>`).join('')}</ul>`;
  const steps = c => `<div class="sl">${IT[c].s.map((s, i) => `<button type="button" data-step="${i}"><b>${i + 1}</b><strong>${IT[c].n[i]}</strong><span>${fmt(s)}</span></button>`).join('')}</div>`;
  const INTRO = {
    env: () => intro('環境問題を選ぶ', '原因から結果までを、4つの段階に分けてある。▶で通して動き、番号を押すと、その段階だけが動く。選ぶ前は、地球温暖化の図。', splits('共通する見方', [['出す所と、困る所が違う', '温暖化・酸性雨・海のごみは、[[国境]]を越える。'], ['使いすぎが、元に戻らなくする', '草・水・森は、[[増える速さ]]より多く使うと減っていく。']])),
    dis: () => intro('災害を選ぶ', '何が起きて、どう被害につながるのかを、4つの段階で見る。番号を押すと、その段階だけが動く。選ぶ前は、海溝型の地震の図。', splits('日本に災害が多いわけ', [['プレートが集まっている', '4つの[[プレート]]の境目にあるので、地震と火山が多い。'], ['山が多く、川が急', '国土の約4分の3が[[山地と丘陵]]。崩れやすく、あふれやすい。'], ['季節風と台風の通り道', '梅雨・台風・大雪と、1年中違う災害がある。']])),
    where: () => intro('見たいものを選ぶ', '環境問題が、世界のどこで起きているかを見る地図。選ぶ前は、国ごとの二酸化炭素の排出量。国を押すと、数字が出る。'),
    japan: () => intro('見たいものを選ぶ', '災害が、日本のどこに多いかを見る地図。選ぶ前は、1990年からの大きな地震の場所。'),
    town: () => intro('災害か、土地を選ぶ', '災害を選ぶと、危ない土地が光る。土地を押すと、そこで気を付ける災害が分かる。洪水と津波は、つまみで水位を動かせる。', splits('地図で、先に確かめる', [['ハザードマップ', '災害ごとに、危ない範囲と[[避難する場所]]を描いた地図。市町村が作っている。'], ['昔の地図と、土地の名前', '沼・川・田などの字は、元の[[低い土地]]の手がかりになることがある。'], ['自然災害伝承碑', '昔の災害を伝える石碑。[[地形図]]の記号にもなった。']]))
  };
  const itemPanel = c => { const d = IT[c]; return head(d.name, d.catch, d.color) + `<div class="p-body">${steps(c)}${dl([['主な場所', d.where], ['例', d.ex], [DC.includes(c) ? '備え・知っておくこと' : '取り組み', d.act]])}${trap(d.trap)}${d.link ? link(...d.link) : ''}</div>`; };
  const list = L => L.length ? `<h3 class="sm-h">押すと、地図が動く</h3><div class="iss">${L.map(i => `<button type="button" data-place="${i.id}"><span>${i.n}</span><small>${i.y ? i.y + '年' : i.c || i.m}</small></button>`).join('')}</div>` : '';
  const mapPanel = c => { const d = D[mode === 'japan' ? 'jp' : 'hot'][c]; return head(d.full, '', d.color) + `<div class="p-body"><p class="p-catch">${d.catch}</p><p style="margin-bottom:14px">${fmt(d.text)}</p><p style="margin-bottom:14px">${fmt(d.point)}</p>${trap(d.trap)}${list(spotsOf(c))}${link((EC.includes(d.item) ? 'env/' : 'dis/') + d.item, `${IT[d.item].name}の仕組みを見る`)}</div>`; };
  const spotPanel = p => { const d = D[mode === 'japan' ? 'jp' : 'hot'][p.g]; return `<button type="button" class="back" data-up>${d.name}の一覧へ</button><div style="margin-top:12px">${head(p.n, p.y ? `${p.y}年　${p.m}　${KIND[p.k][0]}` : p.c || p.m, p.k ? KIND[p.k][1] : d.color)}</div><div class="p-body">${p.d ? `<p class="p-rule">${p.d}</p>` : ''}<p style="margin-bottom:16px">${fmt(p.f)}</p>${link((EC.includes(d.item) ? 'env/' : 'dis/') + ({ niigata: 'liquid', okushiri: 'tsunami', sanriku: 'tsunami', tohoku: 'trench', kanto: 'trench', nankai: 'trench', aral: 'aral', indus: 'aral', murray: 'aral', mabi: 'rain', kuma: 'rain', chikuma: 'rain', hiro: 'slide' }[p.id] || d.item), '仕組みの図で見る')}</div>`; };
  const landC = k => { const c = S.co2[k], f = S.forest[k], pc = c && (c[1] / c[0] - 1) * 100; return `<button type="button" class="back" data-up>${D.hot[code()].name}の地図へ</button><div class="cr-head" style="margin-top:12px"><h2>${nm(k)}</h2></div><div class="p-body"><table class="st-n"><tbody>${[c && ['二酸化炭素の排出量（2024年）', oku(c[1]) + '億t'], c && ['世界に占める割合', (c[1] / S.world[1] * 100).toFixed(1) + '%'], c && c[0] && ['1990年と比べて', `${pc > 0 ? '+' : '−'}${Math.abs(pc).toFixed(0)}%`], c && ['1人当たり', c[2].toFixed(1) + 't'], f && ['森林の割合（1990年頃）', f[0].toFixed(1) + '%'], f && ['森林の割合（2023年）', f[1].toFixed(1) + '%']].filter(Boolean).map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join('')}</tbody></table></div>`; };
  const riskPanel = c => { const d = D.risk[c]; return head(d.name, '', d.color) + `<div class="p-body"><p class="p-catch">${d.catch}</p><p style="margin-bottom:14px">${fmt(d.text)}</p>${dl([['身を守るには', d.act]])}<h3 class="sm-h">特に危ない土地</h3><div class="iss">${d.lands.map(l => `<button type="button" data-land="${l}"><span>${D.land[l].name}</span><small>${D.land[l].catch}</small></button>`).join('')}</div></div>`; };
  const landPanel = c => { const d = D.land[c]; return head(d.name, '', d.color) + `<div class="p-body"><p class="p-catch">${d.catch}</p><p style="margin-bottom:14px">${fmt(d.text)}</p>${dl([['地形図での見分け方', d.map], ['気を付けること', d.note]])}<h3 class="sm-h">この土地の、災害の起こりやすさ</h3><ul class="rsk">${RC.map((k, i) => `<li><button type="button" data-land="${k}">${D.risk[k].name}</button>${mark3(d.r[i])}</li>`).join('')}</ul></div>`; };
  function drawPanel() {
    panel.innerHTML = tour ? INTRO[mode]() : onMech() ? (sel ? itemPanel(sel) : INTRO[mode]()) : onMap() ? (sub ? (spot(sub) ? spotPanel(spot(sub)) : landC(sub)) : sel ? mapPanel(sel) : INTRO[mode]()) : risk() ? riskPanel(sel) : land() ? landPanel(sel) : INTRO.town();
    panelTop(!tour && (sel || sub) && ['home', '重要ポイントの一覧へ']); dressKeys(panel);
  }
  panel.addEventListener('click', e => {
    const got = k => { const x = e.target.closest(`[data-${k}]`); return x ? x.dataset[k] : null; }; let v;
    if (e.target.closest('.key') && $('#sheet').getAttribute('aria-pressed') === 'true') return;
    if ((v = got('tour')) != null) { const x = D.tours[mode][+v]; pick(x.code, null, x); }
    else if ((v = got('step')) != null) { toStep(v); toFig(); }
    else if ((v = got('place')) != null) { pick(spot(v).g, v); toFig(); }
    else if ((v = got('land')) != null) { pick(v); toFig(); }
    else if (got('up') != null) pick(code()); else if (got('home') != null) pick(null);
  });
  const toFig = () => { if (innerWidth <= 1080) { const s = $$('.stage').find(x => !x.hidden); if (s) showFig(s, small() ? 'start' : 'center'); } };

  /* ==== 描き直し ==== */
  function render() {
    drawLegend(); legend.classList.toggle('has', !!sel); $$('[data-code]', legend).forEach(b => b.setAttribute('aria-pressed', sel === b.dataset.code));
    $('#stage').hidden = !onMap(); $('.mapbox').classList.toggle('near', mode === 'japan'); $('#mech-fig').hidden = !onMech(); $('#town-fig').hidden = mode !== 'town'; $('#time').hidden = !(onMech() || wet()); $('#tm-out').hidden = !wet();
    $('#tm-name').textContent = wet() ? risk().lab : '図の進み具合'; svg.setAttribute('aria-label', onMech() ? `${IT[code()].name}の仕組みの図` : ''); $$('#layers [data-layer]').forEach(b => { b.hidden = b.dataset.layer === 'border' ? mode === 'japan' || code() === 'sea' : !(choro(code()) || ['quake', 'snow', 'cold'].includes(code())); b.setAttribute('aria-pressed', layers[b.dataset.layer]); });
    drawPanel(); drawStrip(); dressKeys(strip); drawKey(); drawSteps();
    if (onMap()) { map._resize(); paint(); } else if (onMech()) drawMech(); else { slider.value = level; drawTown(); }
    const on2 = $('[data-code][aria-pressed=true]', legend); if (on2 && legend.scrollWidth > legend.clientWidth) { const b = on2.getBoundingClientRect(), r = legend.getBoundingClientRect(); if (b.left < r.left + 8 || b.right > r.right - 8) legend.scrollLeft += b.left - r.left - r.width / 2 + b.width / 2; }
  }
  let wide = figK(); addEventListener('resize', () => { if (wide !== figK()) { wide = figK(); if ($('#v-map').classList.contains('on')) { if (onMech()) drawMech(); else if (mode === 'japan' && map && !sub) home(); } } });

  /* ==== 一覧表 ==== */
  function renderList() {
    const h = (hs, ws) => `<colgroup>${ws.map(w => `<col style="width:${w}">`).join('')}</colgroup><thead><tr>${hs.map(x => `<th>${x}</th>`).join('')}</tr></thead>`;
    const row = (href, n, color, cells) => `<tr><th scope="row"><button type="button" data-open="${href}" style="${zs(color)}"><span class="nm">${n}</span></button></th>${cells.map(c => `<td>${fmt(c || '')}</td>`).join('')}</tr>`;
    const tbl = (hs, ws, body) => `<div class="box list lf-t"><table>${h(hs, ws)}<tbody>${body}</tbody></table></div>`, sec = (n, k) => `<tr class="g"><th colspan="${k}">${n}</th></tr>`, pl = (a, cells) => `<tr><th scope="row" class="pl">${a}</th>${cells.map(c => `<td>${fmt(c || '')}</td>`).join('')}</tr>`;
    const flow = c => IT[c].s.map((s, i) => `${i + 1}　${s}`).join('<br>');
    $('#list').innerHTML = `<h2>環境問題と災害の一覧</h2><p class="lead">赤シートで赤い語が隠れ、押すと1つずつ出る。左の名前を押すと、図や地図で開く。</p>
      <h3>環境問題</h3>${tbl(['名前', '原因から結果まで', '主な場所', '取り組み', '間違えやすい点'], ['160px', '34%', '17%', '20%', 'auto'], D.envGroups.map(g => sec(g.name, 5) + g.codes.map(c => row('#env/' + c, IT[c].name, IT[c].color, [flow(c), IT[c].where, IT[c].act, IT[c].trap])).join('')).join(''))}
      <h3>会議と条約</h3><div class="box list tm"><table>${h(['名前', '年', '内容', 'メモ'], ['250px', '80px', 'auto', '30%'])}<tbody>${D.treaty.map(x => pl(x[1], [`${x[0]}年`, x[2], x[3]])).join('')}</tbody></table></div>
      <h3>日本の災害</h3>${tbl(['名前', '原因から被害まで', '主な場所', '例', '備え・知っておくこと', '間違えやすい点'], ['160px', '30%', '14%', '16%', '15%', 'auto'], D.disGroups.map(g => sec(g.name, 6) + g.codes.map(c => row('#dis/' + c, IT[c].name, IT[c].color, [flow(c), IT[c].where, IT[c].ex, IT[c].act, IT[c].trap])).join('')).join(''))}
      <h3>過去の大地震</h3>${tbl(['名前', '年と規模', '種類', '被害', '様子'], ['220px', '14%', '12%', '20%', 'auto'], D.jspots.filter(p => p.g === 'past').sort((a, b) => (a.y || 9999) - (b.y || 9999)).map(p => row('#japan/past/' + p.id, p.n, KIND[p.k][1], [`${p.y ? p.y + '年　' : ''}${p.m}`, KIND[p.k][0], p.d, p.f])).join(''))}
      <h3>土地と災害</h3>${tbl(['土地', 'どんな土地か', '地形図での見分け方'].concat(RC.map(c => D.risk[c].name)), ['150px', '26%', '20%'].concat(RC.map(() => 'auto')), LC.map(l => row('#town/' + l, D.land[l].name, D.land[l].color, [D.land[l].text, D.land[l].map])).map((s, i) => s.replace('</tr>', D.land[LC[i]].r.map(v => `<td>${mark3(v)}</td>`).join('') + '</tr>')).join(''))}
      <h3>警戒レベル</h3><div class="box list tm"><table>${h(['レベル', '気象庁が出す情報', '市町村が出す情報', 'とる行動'], ['110px', '20%', '20%', 'auto'])}<tbody>${D.level.map(l => `<tr><th scope="row" class="pl">レベル${l[0]}</th><td>${l[2]}</td><td>${l[3] || '—'}</td><td>${fmt(l[4])}</td></tr>`).join('')}</tbody></table></div>
      <h3>用語</h3><div class="box list tm"><table>${h(['用語', '意味'], ['250px', 'auto'])}<tbody>${[...new Set(D.terms.map(x => x[2]))].map(k => sec(k, 2) + D.terms.filter(x => x[2] === k).map(x => pl(x[0], [x[1]])).join('')).join('')}</tbody></table></div>`;
    dressKeys($('#list')); $('#list').onclick = e => { const b = e.target.closest('[data-open]'); if (b) location.hash = b.dataset.open; };
  }

  /* ==== クイズ（枠は quiz.js） ==== */
  const four = window.quiz.four, TREATY = D.treaty.map(x => x[1]), treaty = n => D.treaty.find(x => x[1] === n), WQ = { hit: '温暖化の影響', dry: '砂漠化と塩害', acid: '酸性雨', sea: '海のごみ' }, JQ = { snow: '大雪', cold: 'やませによる冷害', volc: '火山の噴火', quake: '地震' }, GQ = { ppm: '二酸化炭素の濃さ', temp: '世界の平均気温', hole: 'オゾンホールの面積', wood: '世界の熱帯林の面積' };
  /* 土地の問題は、答えのほかに「少ない」災害だけを並べる */
  const LQ = { valley: 'debris', fan: 'debris', cliff: 'slope', slip: 'slope', back: 'flood', oldriver: 'liquid', fill: 'liquid' }, TREATQ = TREATY.filter(n => n === '国連人間環境会議' || n === '国連環境開発会議（地球サミット）' || !plain(treaty(n)[2]).includes(n.slice(0, 5)));
  const rname = c => c === 'shake' ? '地震の強い揺れ' : D.risk[c].name;      // 「ゆれやすさ」は災害の名前ではないので、クイズでは言いかえる
  const mechHref = c => (EC.includes(c) ? '#env/' : '#dis/') + c;
  /* 理由の図。しくみの図は、名札を出さずに使う（.q-mech）。地図は、答えたあとに色や海溝や地名を足す */
  const whyFig = (w, done) => w.fig === 'river' ? `<div class="wy-s w">${fig('river', !done)}</div>` : w.fig.map(([k, a, box, cap, z]) => `<div class="wy-s w q-mech${w.duo ? ' hf' : ''}"><svg viewBox="${box}" role="img" aria-label="仕組みの図">${M.fig(k, done && z || a, { k: 1 })}</svg>${cap ? `<span class="wy-c">${cap}</span>` : ''}</div>`).join('');
  function whyMap(o, done) {
    const k = o.kind, jp = ['quake', 'volc', 'cold', 'bay'].includes(k), Z = jp ? JP : k === 'dry' ? window.CLIMATE_ZONES : W, c = Object.fromEntries(Object.keys(Z.rings).map(x => [x, jp ? '#5f8494' : NONE])); let on = jp ? Object.keys(c) : ['none'], symbols = null;
    if (choro(k)) { on = Object.keys(c).filter(x => val(k, x) != null); on.forEach(x => { c[x] = mixc(D.hot[k].color, NONE, FADE[stepc(D.hot[k], val(k, x))]); }); }
    if (k === 'dry') { Object.assign(c, DRYC); on = ['BW', 'BS']; }
    if (k === 'quake') symbols = quakes(small() ? .6 : .9);
    if (k === 'volc') symbols = D.jspots.filter(p => p.g === 'volc').map(p => ({ lon: p.p[0], lat: p.p[1], shape: 'tri', color: '#ff5a3c', name: p.n, quiet: true }));
    if (k === 'cold' && done) { D.jp.cold.full1.forEach(x => { c[x] = D.jp.cold.color; }); D.jp.cold.part.forEach(x => { c[x] = mixc(D.jp.cold.color, '#456675', .55); }); }
    return { zones: Z, colors: c, active: on, muted: choro(k) ? '#203a48' : '#456675', clip: true, grid: false, border: k === 'acid' || choro(k), center: o.center || (small() ? [150, 12] : [155, 12]), zoom: o.zoom || 1, symbols,
      lines: done && (k === 'quake' || k === 'volc') ? LINES : null, names: done && o.names ? o.names.map(([lon, lat, text]) => ({ lon, lat, text })) : null };
  }
  const renderQuiz = window.quiz({
    key: 'env', name: '環境問題と災害クイズ',
    parts: [['env', '環境問題'], ['dis', '日本の災害'], ['town', '防災の町']],
    bank: () => [].concat(['fig', 'next'].flatMap(kind => EC.concat(DC).map(c => ({ kind, c, part: EC.includes(c) ? 'env' : 'dis' }))), Object.keys(WQ).map(c => ({ kind: 'where', c, part: 'env' })), Object.keys(JQ).map(c => ({ kind: 'jp', c, part: 'dis' })), Object.keys(LQ).map(land => ({ kind: 'land', land, c: LQ[land], x: land, tok: [land], part: 'town' })),
      ['flood', 'liquid', 'shake'].map(risk => ({ kind: 'home', risk, c: 'upland', x: risk, part: 'town' })), ['ppm', 'temp', 'hole'].map(c => ({ kind: 'graph', c, part: 'env' })), TREATQ.map(c => ({ kind: 'treaty', c, part: 'env' }))),
    reasons: D.reasons, whyFig, whyMap, core: D.core, first: D.firstQuiz, coreSay: '環境問題や災害が、なぜそこで起こるのかを、図と地図で考える。',
    w: { fig: 2, next: 1, where: 1, jp: 1, land: 1, home: .5, graph: .5, treaty: 1, term: 3 }, text: { treaty: '会議や条約の名前' }, say: q => treaty(q.c)[2],
    terms: D.terms, like: D.like, termPart: t => ({ '環境': 'env', '災害': 'dis', '防災': 'town' })[t[2]],
    opts(q) {
      const L = ({ fig: () => four(EC.includes(q.c) ? EC : DC, q.c, EC.includes(q.c) ? [] : D.disGroups.find(x => x.codes.includes(q.c)).codes), next: () => shuffle([q.c].concat(IT[q.c].next.slice(1))), where: () => Object.keys(WQ), jp: () => Object.keys(JQ), land: () => RC.filter(c => c === q.c || D.land[q.land].r[D.risk[c].i] === 0), home: () => LC.filter(x => x === 'upland' || D.risk[q.risk].lands.includes(x)), graph: () => Object.keys(GQ), treaty: () => four(TREATY, q.c, TREATY.filter(n => /会議/.test(n) === /会議/.test(q.c))) })[q.kind]();
      while (L.length > 4) L.splice(L.indexOf(shuffle(L.filter(x => x !== q.c))[0]), 1); return L;
    },
    title: q => ({ fig: 'この図は、何が起きている？', next: 'この後、どうなる？', where: '印の所で、共通して起きていることは？', jp: '色や印の付いた所に多い災害は？', land: '光っている土地で、一番気を付ける災害は？', home: q.risk === 'shake' ? '地震のとき、一番揺れにくい土地は？' : `${q.risk && D.risk[q.risk].name}の心配が、最も少ない土地は？`, graph: '何のグラフ？', treaty: 'この内容の会議や条約は？' })[q.kind],
    body: (q, done) => q.kind === 'fig' || q.kind === 'next' ? `<div class="q-mech"><svg viewBox="0 0 1000 460" role="img" aria-label="仕組みの図">${M.fig(q.c, q.kind === 'next' && !done ? .5 : 1, { k: 1 })}</svg></div>` : q.kind === 'graph' ? `<div class="q-graph">${fig(q.c, !done)}</div>` : q.kind === 'land' ? '<div class="q-map tr-q" id="q-town"></div>' : q.kind === 'home' ? '' : '<div class="q-map" id="q-map"></div>',
    after(q, done) {
      if (q.kind === 'where' || q.kind === 'jp') {
        const jp = q.kind === 'jp', d = jp && D.jp[q.c], Z = jp ? JP : W, c = Object.fromEntries(Object.keys(Z.rings).map(k => [k, jp ? '#5f8494' : NONE])); if (jp && d.full1) { d.full1.forEach(k => { c[k] = PICK; }); d.part.forEach(k => { c[k] = mixc(PICK, '#456675', .5); }); }
        const m = new GeoMap($('#q-map'), { zones: Z, colors: c, active: jp ? Object.keys(Z.rings) : ['none'], muted: jp ? '#456675' : '#5d7f8e', tint: .06, clip: true, center: jp ? [138, 37] : small() ? [150, 12] : [155, 12], zoom: jp ? (small() ? 4.6 : 6) : 1 });
        m.show('grid', false); if (!jp) m.show('border', true); const P = (jp ? D.jspots : D.spots).filter(p => p.g === q.c);
        if (jp && q.c === 'quake') m.setSymbols(S.quakes.map(x => ({ lon: x[0], lat: x[1], color: PICK, size: x[3] >= 7 ? 1 : .6, name: '', info: '', quiet: true }))); else m.setMarkers(P.map(p => ({ id: p.id, lon: p.p[0], lat: p.p[1], label: done ? p.n.replace(/（.*/, '') : '', color: PICK })));
      }
      if (q.kind === 'land') { const b = $('#q-town'); setTimeout(() => { if (!b.isConnected) return; town = town || window.RELIEF_SCENES.bosai(); town.covers = town.water.calm; const r = new Relief(b, { scene: town, colors: Object.assign({}, LCOL, { [q.land]: PICK }), active: [q.land], interactive: false }); if (done) { r.setLabels([{ code: q.land, text: D.land[q.land].name, x: D.land[q.land].p[0], y: D.land[q.land].p[1], side: q.land === 'low' ? 'left' : '' }]); $$('.key', b).forEach(x => x.classList.replace('key', 'nm')); } if (small()) b.scrollLeft = D.land[q.land].p[0] / 210 * 630 - b.clientWidth / 2; }, 30); }
    },
    of: q => q.kind === 'next' ? IT[q.c].name : null, nofig: q => q.kind === 'home',
    notes: q => q.kind === 'fig' || q.kind === 'next' ? [['仕組み', IT[q.c].s.join('')], ['注意', IT[q.c].trap]] : q.kind === 'where' ? [['様子', D.hot[q.c].text], ['理由', D.hot[q.c].point], ['注意', D.hot[q.c].trap]] : q.kind === 'jp' ? [['様子', D.jp[q.c].text], ['理由', D.jp[q.c].point.replace(/白い線は、[^。]*。/, '')], ['注意', D.jp[q.c].trap]] : q.kind === 'land' ? [['危ない所', D.risk[q.c].catch + '。'], ['行動', D.risk[q.c].act]] : [],
    qn: (q, c) => ({ fig: () => IT[c].name, next: () => IT[c] ? IT[c].next[0] : c, where: () => WQ[c], jp: () => JQ[c], land: () => rname(c), home: () => D.land[c].name, graph: () => GQ[c], treaty: () => c })[q.kind](),
    why: q => plain(({ fig: () => IT[q.c].catch + '。', next: () => `${IT[q.c].name}の図。` + IT[q.c].s[2] + IT[q.c].s[3], where: () => D.hot[q.c].catch + '。', jp: () => D.jp[q.c].catch + '。', land: () => `${D.land[q.land].name}。` + D.land[q.land].text, home: () => rname(q.risk) + 'は、' + D.risk[q.risk].lands.map(x => D.land[x].name).join('・') + 'で起こりやすい。台地は高くて、地盤も硬い。', graph: () => ({ ppm: '1959年から毎年増え続け、427ppmになった。', temp: '1970年代から上がり続けている。', hole: '1980年代に急に広がり、2000年頃からは、増え止まっている。' })[q.c], treaty: () => `${treaty(q.c)[0]}年。${treaty(q.c)[2]}` })[q.kind]()),
    link: q => ({ fig: () => mechHref(q.c), next: () => mechHref(q.c), where: () => '#where/' + q.c, jp: () => '#japan/' + q.c, land: () => '#town/' + q.land, home: () => '#town/' + q.risk, graph: () => q.c === 'hole' ? '#env/ozone' : '#env/warm', treaty: () => '#list' })[q.kind](), see: q => ({ where: '地図', jp: '地図', treaty: '一覧表' })[q.kind] || '図', row: q => q.kind === 'treaty' ? q.c : ''
  });

  /* ==== 画面の切り替え（#env/warm、#where/forest/BR、#where/dry/aral、#dis/tsunami、#japan/past/kobe、#town/flood、#list、#quiz） ==== */
  let listed = false;
  function route() {
    const [v, arg, id] = location.hash.slice(1).split('/'), name = TAB[v] || ['start', 'list', 'quiz'].includes(v) ? v : 'env', shown = !!TAB[name];
    $$('.view').forEach(x => x.classList.toggle('on', x.id === 'v-' + (shown ? 'map' : name))); stop(); window.scrollTo(0, 0);
    $$('.tabs a').forEach(a => { if (a.hash === '#' + (shown ? TAB[name] : name)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (shown) {
      mode = name; tour = null; sel = arg && has[name](arg) ? arg : null; sub = null; t = 0; level = wet() ? .55 : 0;
      if (id && sel && onMap() && ((spot(id) && spot(id).g === sel) || (name === 'where' && choro(sel) && N[id] && val(sel, id) != null))) sub = id;
      if (onMap() && !map) { $('#stage').hidden = false; $('#mech-fig').hidden = $('#town-fig').hidden = true; initMap(); }
      render(); if (onMech()) run(.25); if (onMap()) { const p = sub && spot(sub); if (p) lookAt(p); else home(); }
      if (goTour != null) { const x = D.tours[mode][+goTour]; pick(x.code, null, x); toFig(); }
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
