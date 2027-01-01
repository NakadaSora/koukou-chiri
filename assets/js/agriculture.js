/* 農業のページ */
(function () {
  'use strict';
  const { $, $$, sum, fmt, inkOn, latlon, shuffle, same, store, dressKeys, tourPath, tourList, panelTop, showFig, groupBtn, groupUp, groupHead, goRow, pickRow, PICK_NOTE, startSheet, litUp, covered, AT } = window.CHIRI;
  const A = window.AGRI, U = A.units, G = A.groups, C = A.crops, ST = window.CROP_STATS, W = window.COUNTRIES, N = W.names, ZN = window.AGRI_ZONES, fig = window.farmFig;
  const CODES = Object.keys(U), CROPS = Object.keys(C), PLACES = A.places.map(p => Object.assign({ color: U[p.k].color }, p));
  const zoneColors = Object.assign({ non: '#465b67' }, Object.fromEntries(CODES.map(c => [c, U[c].color])));
  const zs = h => `--z:${h};--zi:${inkOn(h)}`, groupOf = c => G.find(g => g.codes.includes(c)), nm = c => N[c] || c;
  const LINES = { q: 50, list: ZN.lines, colors: Object.fromEntries(Object.entries(A.lines).map(([k, v]) => [k, v.color])) };
  /* 割合の色。多いほど明るい。生産は黄、輸出は桃 */
  const RAMP = { prod: ['#a07f48', '#cf9531', '#f3bb3a', '#ffeaa0'], exp: ['#99708f', '#c573ae', '#f294ca', '#ffd6ee'] }, STEP = [1, 5, 10, 20], NONE = '#2e4a59';
  const MET = { prod: '生産', exp: '輸出' }, BAR = { prod: '#d9992c', exp: '#d768b0' };
  const shade = (m, v) => v >= 20 ? RAMP[m][3] : v >= 10 ? RAMP[m][2] : v >= 5 ? RAMP[m][1] : v >= 1 ? RAMP[m][0] : NONE;
  /* 作物と農業地域のつながり */
  const ZONE = { rice: ['rice'], wheat: ['grain', 'mixed', 'field'], maize: ['mixed', 'field'], soy: ['mixed', 'grain', 'field'], potato: ['mixed'], cassava: ['shift'], coffee: ['plant'], cocoa: ['plant'], tea: ['plant'], cotton: ['field', 'oasis'], jute: ['rice'], rubber: ['plant'], palm: ['plant'], cane: ['plant'], beet: ['mixed'], grape: ['med'], olive: ['med'], banana: ['plant'], date: ['oasis'], cattle: ['ranch', 'mixed'], pig: ['mixed'], sheep: ['ranch', 'nomad'], milk: ['dairy'] };
  const stat = (c, m) => (ST[c] && ST[c][m]) || null, list = (c, m) => (stat(c, m) || { s: [] }).s, rankOf = (c, m, k) => list(c, m).findIndex(x => x[0] === k) + 1;
  const pct = v => (v >= 10 ? Math.round(v) : v.toFixed(1)) + '%', item = (c, m) => C[c].item[m === 'prod' ? 0 : 1];
  const met = (c, m) => m === 'prod' && /頭数$/.test(item(c, m)) ? '頭数' : MET[m], what = (c, m) => met(c, m) === '頭数' ? item(c, m) : item(c, m) + 'の' + MET[m];
  const tag = c => `<span class="tag" style="${zs(U[c].color)}">${U[c].short}</span>`;

  /* 重要ポイントの道すじ。タブの順に、重要ポイントのある画面をならべる。「次の重要ポイント」は、この順に進む（common.js の tourPath） */
  tourPath([['#map', '農業地域', A.tours], ['#crop', '作物の産地', A.cropTours], ['#food', '食料・水産・林業', window.FOOD.tours]]);

  /* ==== まずこの7つ ==== */
  /* 上から読むだけの1枚。文は agri-content.js の first、形は common.js の startSheet。地図は動かせない小さなもの */
  let goTour = null;
  function renderStart() {
    const F = A.first, byGroup = Object.fromEntries(CODES.map(c => [c, groupOf(c).color]));
    const sw = (href, color, name, text) => ({ href, cls: 'st-c', mark: `<i style="--z:${color}"></i>`, name, text });
    const ranks = (c, m, n) => list(c, m).slice(0, n).map(x => usa(x[0])).join('、');
    const lineKey = n => `<span><i class="ln" style="--z:${A.lines[n].color}"></i>${A.lines[n].name}</span>`;
    const why = w => ({ title: w.title, lead: w.lead, rows: w.rows, fig: w.fig === 'rain' ? `<div class="st-fig">${fig.rain()}</div>` : `<figure class="st-paper"><figcaption>${fig.title(w.fig)}</figcaption>${fig(w.fig)}</figure>` });
    const lit = t => t.groups ? G : t.codes && t.codes.length > 2 ? t.codes.map(c => ({ id: c, name: U[c].name, color: U[c].color, codes: [c] })) : null;
    startSheet($('#start'), {
      lead: `農業地域は全部で${CODES.length}。1つずつ覚える前に、どこで何を作るかが決まる仕組みを、${F.length}つだけ見ておく。`,
      items: F.map(t => ({
        title: t.title, text: t.text, world: !t.view, lit: lit(t), why: t.why && why(t.why),
        over: t.crop ? `<div class="map-ui ui-season"><button type="button" data-sm="prod" aria-pressed="true">生産</button><button type="button" data-sm="exp" aria-pressed="false">輸出</button></div>` : t.lines ? `<div class="map-key">${t.lines.map(lineKey).join('')}</div>` : '',
        rows: t.groups ? G.map(g => sw('#map/' + g.codes.join('+'), g.color, g.name, fmt(g.rule))) : t.crop ? t.more.map(c => ({ href: '#crop/' + c, cls: 'st-only', name: C[c].name, text: `生産の上位は、${ranks(c, 'prod', 2)}<br>輸出の上位は、${ranks(c, 'exp', 3)}` })) : t.codes.map(c => sw('#map/' + c, U[c].color, U[c].name, U[c].catch)),
        go: t.codes ? { href: '#map/' + CODES.filter(c => t.codes.includes(c)).join('+'), attr: t.tour == null ? '' : ` data-go="${t.tour}"` } : null
      })),
      end: `${CODES.length}の農業地域のやり方や作物は「農業地域」に、${CROPS.length}の作物の産地は「作物の産地」に、食料不足や漁業、木材は「食料・水産・林業」にある。`
    });
    $('#start').addEventListener('click', e => { const a = e.target.closest('[data-go]'); if (a) goTour = +a.dataset.go; });
    $$('.st-map').forEach((el, i) => {
      const t = F[i], v = t.view || { lon: 155, lat: 10, zoom: 1 }, o = { interactive: false, tint: .14, center: [v.lon, v.lat], zoom: v.zoom };
      if (!t.crop) {
        const m = new GeoMap(el, Object.assign(o, { zones: ZN.zones, colors: zoneColors, lines: LINES, active: t.codes || CODES }));
        if (t.groups) m.setColors(byGroup, true);
        m.showLines(t.lines || []); m.show('grid', false);
        const X = lit(t); if (X) litUp(el, { light: id => m.setActive(id ? X.find(x => x.id === id).codes : t.codes || CODES), hit: e => { const c = m.hitAt(e).code, x = X.find(q => q.codes.includes(c)); return x && x.id; } });
        return;
      }
      const [colors, on] = cropColors(t.crop, 'prod'), m = new GeoMap(el, Object.assign(o, { zones: W, colors, active: on, muted: NONE, avoid: () => covered(el) }));
      const paintCrop = k => { const [c, a] = cropColors(t.crop, k); m.setColors(c); m.setActive(a); m.setMotion([], topNames(t.crop, k)); $$('[data-sm]', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.sm === k)); };
      m.show('grid', false); m.show('border', true); m.show('motion', true); paintCrop('prod');
      el.addEventListener('click', e => { const b = e.target.closest('[data-sm]'); if (b) paintCrop(b.dataset.sm); });
    });
  }

  /* ==== 地図 ==== */
  let mode = 'map', sel = [], tour = null, map, crop = null, land = null, metric = 'prod', cropTour = null, focus = null;
  const layers = { p1000: false, p500: false, w100: false, rank: true, pins: false, grid: false, border: false };
  const legend = $('#legend'), panel = $('#panel'), strip = $('#strip');

  function drawLegend() {
    if (mode === 'food') return food.drawLegend();
    legend.className = 'legend ' + (mode === 'map' ? 'lf' : 'cr');
    if (mode === 'crop') {
      const span = [10, 6, 8, 11, 8, 5];
      legend.innerHTML = A.cropGroups.map((g, i) => `<div class="cg" style="grid-column:span ${span[i]}"><span>${g.name}</span>${g.codes.map(c => `<button type="button" class="cb" data-crop="${c}" style="--n:${C[c].name.length + 1.6}">${C[c].name}</button>`).join('')}</div>`).join(''); return;
    }
    legend.innerHTML = G.map(g => `<div class="lg" style="--s:${g.codes.length + (g.id === 'corp' ? .9 : .1)}">${groupBtn(g, g.color)}
      <div class="lg-cells">${g.codes.map(c => `<button type="button" class="lc" data-code="${c}" title="${U[c].name}" style="--s:${c === 'plant' ? 1.9 : c === 'med' || c === 'oasis' ? 1.1 : 1};${zs(U[c].color)}">${U[c].short}</button>`).join('')}</div></div>`).join('') +
      '<div class="lg-tools"><button type="button" id="clear">すべて<wbr>表示</button></div>';
  }
  legend.addEventListener('click', e => {
    const c = e.target.closest('[data-code]'), g = e.target.closest('[data-group]'), k = e.target.closest('[data-crop]');
    if (c) toggle(c.dataset.code);
    if (g) { const codes = G.find(x => x.id === g.dataset.group).codes; pick(same(sel, codes) ? [] : codes); }
    if (k) pickCrop(crop === k.dataset.crop ? null : k.dataset.crop);
    if (e.target.closest('#clear')) { pick([]); map.view(null); }
  });
  const toggle = c => pick(sel.length === 1 && sel[0] === c ? [] : [c]);
  const mark = h => { if (location.hash !== h) history.replaceState(null, '', h); };
  const setLines = on => ['p1000', 'p500', 'w100'].forEach(n => setLayer(n, on.includes(n)));
  function pick(codes, keepTour) {
    if (!keepTour) { if (tour) setLines([]); tour = null; map.reset(); }
    sel = CODES.filter(c => codes.includes(c)); mark('#map' + (sel.length ? '/' + sel.join('+') : '')); render();
  }
  function pickCrop(c, m, t) {
    const had = crop || land; crop = c; land = null; focus = null; cropTour = t || null; metric = m && stat(c, m) ? m : c && !stat(c, metric) ? 'prod' : metric;
    mark('#crop' + (c ? '/' + c : '')); render(); if (had) map.view(null); else map.reset();
  }
  function pickLand(k) { land = k; focus = null; map.reset(); mark('#crop' + (k ? '/' + k : crop ? '/' + crop : '')); render(); }

  function setLayer(name, on) {
    layers[name] = on; $(`[data-layer="${name}"]`).setAttribute('aria-pressed', on);
    if (name === 'grid' || name === 'border') map.show(name, on);
    else if (name === 'pins' || name === 'rank') marks();
    else map.showLines(mode === 'map' ? Object.keys(A.lines).filter(k => layers[k]) : []);
    drawKey();
  }
  function drawKey() {
    if (mode === 'food') return;      // food.js が書く
    const k = [];
    if (mode === 'map') Object.keys(A.lines).filter(n => layers[n]).forEach(n => k.push(`<i class="ln" style="--z:${A.lines[n].color}"></i>${A.lines[n].name}`));
    else if (crop && !land) { const r = RAMP[metric]; k.push(`世界の${met(crop, metric)}に占める割合`); ['1%〜', '5%〜', '10%〜', '20%〜'].forEach((t, i) => k.push(`<i class="sq" style="--z:${r[i]}"></i>${t}`)); }
    $('#key').hidden = !k.length; $('#key').innerHTML = k.map(t => `<span${t.startsWith('<') ? '' : ' class="cap"'}>${t}</span>`).join('');
    const b = $('#metric'); b.hidden = mode !== 'crop' || !crop || !!land || !stat(crop, 'exp');
    $$('button', b).forEach(x => { x.setAttribute('aria-pressed', x.dataset.metric === metric); if (crop) x.textContent = met(crop, x.dataset.metric); });
  }
  $('#layers').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setLayer(b.dataset.layer, b.getAttribute('aria-pressed') !== 'true'); });
  $('#zoom').addEventListener('click', e => { const z = e.target.dataset.zoom; if (z) { if (+z) map.zoomBy(+z); else map.view(null); } });
  $('#metric').addEventListener('click', e => { const m = e.target.dataset.metric; if (m) { metric = m; render(); } });

  function tooltip(c, p, l) {
    if (mode === 'food') return food.tooltip(c);
    if (l) return `<b>${A.lines[l.t].name}</b><small>${A.lines[l.t].info}</small>`;
    if (mode === 'map') return c === 'non' ? '<b>農業の少ない所</b><small>寒すぎる、乾きすぎるなどの理由で、耕地や牧場が少ない</small>' : `<b>${U[c].name}</b><small>${latlon(p)}</small>`;
    if (!crop) return `<b>${nm(c)}</b><small>押すと、この国の作物を表示</small>`;
    const i = rankOf(crop, metric, c); return `<b>${nm(c)}</b><small>${what(crop, metric)}　${i ? `${i}位　${pct(list(crop, metric)[i - 1][1])}` : '0.1%未満'}</small>`;
  }
  function initMap() {
    map = new GeoMap($('#stage'), {
      zones: ZN.zones, colors: zoneColors, lines: LINES, tooltip, avoid: () => covered($('#stage')), tint: .14, center: innerWidth < 700 ? [150, 10] : [155, 10],
      onPick: c => { if (mode === 'food') { if (c) food.pickLand(c); } else if (mode === 'crop') { if (c) pickLand(land === c ? null : c); } else if (c && c !== 'non') toggle(c); }, onMarker: id => mode === 'food' ? food.focus(id) : focusPlace(id)
    });
    map.show('motion', true);
  }
  const cropPins = () => crop ? A.cropPlaces.filter(p => p.of.includes(crop)) : [];
  /* 作物の地図の、上位5か国の札と、割合の色 */
  const usa = k => nm(k).replace('アメリカ合衆国', 'アメリカ');
  const topNames = (c, m) => list(c, m).slice(0, 5).filter(x => AT[x[0]]).map(([k, v], i) => ({ lon: AT[k][0], lat: AT[k][1], dodge: true, text: `${i + 1} ${usa(k)} ${pct(v)}` }));
  const cropColors = (c, m) => { const o = {}; Object.keys(W.rings).forEach(k => { o[k] = NONE; }); const on = list(c, m).filter(x => x[1] >= 1).map(x => { o[x[0]] = shade(m, x[1]); return x[0]; }); return [o, on]; };
  /* 地図の上の地名と国名 */
  function marks() {
    if (mode === 'food') return food.marks();
    if (mode === 'map') {
      const on = tour ? tour.spots.map(id => PLACES.find(p => p.id === id)) : PLACES.filter(p => sel.includes(p.k));
      map.setMotion([], []); map.setMarkers(on.map(p => ({ id: p.id, lon: p.lon, lat: p.lat, label: p.n, color: p.color }))); return;
    }
    const names = land ? (AT[land] ? [{ lon: AT[land][0], lat: AT[land][1], text: nm(land) }] : []) : crop && layers.rank ? topNames(crop, metric) : [];
    const pins = land ? [] : layers.pins ? cropPins() : cropPins().filter(p => p.id === focus);
    map.setMotion([], names); map.setMarkers(pins.map(p => ({ id: p.id, lon: p.lon, lat: p.lat, label: p.n, color: '#ffffff' })));
  }
  function paint() {
    let [c, on] = cropColors(crop || CROPS[0], metric);
    if (land || !crop) Object.keys(c).forEach(k => { c[k] = NONE; });
    if (land) { c[land] = '#ffd35c'; on = [land]; }
    else if (!crop) { const first = CROPS.map(k => list(k, 'prod')[0][0]); first.forEach(k => { c[k] = '#ffd35c'; }); on = [...new Set(first)]; }
    map.setZones(W, c); map.setActive(on.length ? on : ['none']);
  }
  function focusPlace(id, move) {
    const p = mode === 'map' ? PLACES.find(x => x.id === id) : A.cropPlaces.find(x => x.id === id); if (!p) return;
    if (mode === 'crop') { focus = id; marks(); }
    $$('.spot').forEach(x => x.classList.toggle('on', x.dataset.id === id));
    const el = $(`.spot[data-id="${id}"]`); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    if (move) map.view({ lon: p.lon, lat: p.lat, zoom: mode === 'map' ? 3.4 : 3 });
  }

  /* ---- 地図の下の帯 ---- */
  const figCard = (k, arg) => `<div class="fig wide-f"><h3>${fig.title(k)}</h3>${fig(k, arg)}</div>`;
  const spotCard = p => `<button type="button" class="spot" data-id="${p.id}"><b>${p.n}</b><small>${p.c}</small>${p.f}</button>`;
  const bar = (attr, name, v, max, color, text, cls) => `<button type="button" class="bar${cls || ''}" ${attr}><span>${name}</span><span class="tr"><i style="--v:${v / max};--z:${color}"></i><b>${text}</b></span></button>`;
  function cropBars(c) {
    const col = m => {
      const s = stat(c, m); if (!s) return `<div><h4>${MET[m]}</h4><p style="font-size:12.5px;color:var(--ink2)">${{ beet: '砂糖になってから貿易される。輸出は「さとうきび」の砂糖を見る。', potato: '生のまま運ぶ量は少ない。', cassava: '生では日持ちせず、ほとんど貿易されない。' }[c]}</p></div>`;
      const j = rankOf(c, m, 'JP'), rows = s.s.slice(0, j > 7 ? 6 : 7).map(([k, v]) => bar(`data-land="${k}"`, nm(k), v, Math.max(s.s[0][1], 12), BAR[m], pct(v), k === 'JP' ? ' jp' : ''));
      if (j > 7) rows.push(bar('data-land="JP"', `日本（${j}位）`, s.s[j - 1][1], Math.max(s.s[0][1], 12), BAR[m], pct(s.s[j - 1][1]), ' jp'));
      return `<div><h4>${what(c, m)}（${s.y}年）</h4>${rows.join('')}</div>`;
    };
    return `<div class="bars cr2"><div class="bars-cols">${col('prod')}${col('exp')}</div></div>`;
  }
  const firsts = () => `<div class="bars top1"><h3>生産が1位の国<small>押すと、その作物の地図に変わる</small></h3><div class="bars-cols">${[0, 8, 16].map(i => `<div>${CROPS.slice(i, i + 8).map(c => { const [k, v] = list(c, 'prod')[0]; return bar(`data-crop="${c}"`, C[c].name, v, 60, BAR.prod, `${nm(k).replace('アメリカ合衆国', 'アメリカ')} ${pct(v)}`); }).join('')}</div>`).join('')}</div></div>`;
  function landBars(k) {
    const col = m => { const r = CROPS.map(c => [c, rankOf(c, m, k)]).filter(x => x[1]).map(([c, i]) => [c, i, list(c, m)[i - 1][1]]).sort((a, b) => b[2] - a[2]).slice(0, 7); return `<div><h4>世界の${MET[m]}に占める割合</h4>${r.length ? r.map(([c, i, v]) => bar(`data-crop="${c}" data-m="${m}"`, item(c, m).replace('の頭数', ''), v, Math.max(r[0][2], 12), BAR[m], pct(v))).join('') : '<p style="font-size:12.5px;color:var(--ink2)">0.1%を超えるものがない。</p>'}</div>`; };
    return `<div class="bars cr2"><div class="bars-cols">${col('prod')}${col('exp')}</div></div>`;
  }
  function drawStrip() {
    let title, html;
    if (mode === 'crop') {
      if (land) { title = `${nm(land)}の作物<small>押すと、その作物の地図に変わる</small>`; html = landBars(land); }
      else if (crop) { title = `${C[crop].name}の産地<small>国を押すと、その国の作物。場所を押すと地図が動く</small>`; html = cropBars(crop) + (crop === 'wheat' ? figCard('wheatcal') + figCard('yield') : '') + cropPins().map(spotCard).join(''); }
      else { title = '世界1位の国'; html = firsts(); }
    } else if (tour) { title = 'この話に出てくる場所<small>押すと地図が動く</small>'; html = tour.spots.map(id => spotCard(PLACES.find(p => p.id === id))).join(''); }
    else if (!sel.length) { title = '農業の違いを図で見る'; html = ['thunen', 'yield', 'double', 'rotate'].map(k => figCard(k)).join(''); }
    else {
      const one = sel.length === 1, figs = one ? U[sel[0]].fig.slice(1) : [...new Set(sel.map(c => U[c].fig[0]))].slice(0, 4);
      title = one ? `${U[sel[0]].name}の代表的な場所<small>押すと地図が動く</small>` : '比べる'; html = figs.map(k => figCard(k)).join('') + (sel.length > 3 ? '' : PLACES.filter(p => sel.includes(p.k)).map(spotCard).join(''));
    }
    strip.innerHTML = `<h2>${title}</h2><div class="cards figs-row">${html}</div>`;
  }
  strip.addEventListener('click', e => {
    const s = e.target.closest('[data-id]'), c = e.target.closest('[data-crop]'), l = e.target.closest('[data-land]');
    if (mode === 'food') { if (s) food.focus(s.dataset.id, true); if (l && l.dataset.land !== food.land()) food.pickLand(l.dataset.land); if (s || l) toMap(); return; }
    if (s) focusPlace(s.dataset.id, true); if (c) pickCrop(c.dataset.crop, c.dataset.m); if (l) pickLand(l.dataset.land);
    if (s || c || l) toMap();
  });

  function render() {
    if (mode === 'map') {
      const group = G.find(g => same(sel, g.codes)), any = sel.length || tour;
      legend.classList.toggle('has', sel.length > 0);
      $$('[data-code]', legend).forEach(b => b.setAttribute('aria-pressed', sel.includes(b.dataset.code)));
      $$('[data-group]', legend).forEach(b => b.setAttribute('aria-pressed', !!group && group.id === b.dataset.group));
      $('#clear').disabled = !any; map.setActive(sel.length ? sel : null);
      panel.innerHTML = tour || !sel.length ? introPanel() : sel.length === 1 ? unitPanel(sel[0]) : group ? groupPanel(group) : comparePanel();
    } else {
      $$('[data-crop]', legend).forEach(b => b.setAttribute('aria-pressed', crop === b.dataset.crop && !land));
      paint(); panel.innerHTML = land ? landPanel(land) : crop && !cropTour ? cropPanel(crop) : cropIntro();
    }
    marks(); drawKey(); drawStrip();
    settle(mode === 'map' ? !tour && sel.length && ['home', 'すべて表示'] : (land || (crop && !cropTour)) && ['chome', '重要ポイントの一覧へ']);
  }
  /* 書きかえたあとの位置合わせ */
  function settle(all) {
    const on = $('[aria-pressed=true]:not(.lg-name)', legend);
    if (on && legend.scrollWidth > legend.clientWidth) {     // 狭い画面では、選んだものを帯の見える所へ
      const b = on.getBoundingClientRect(), r = legend.getBoundingClientRect(), tools = $('.lg-tools', legend);
      if (b.left < r.left + 8 || b.right > (tools ? tools.getBoundingClientRect().left : r.right) - 8) legend.scrollBy({ left: b.left - r.left - r.width / 2 + b.width / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    panelTop(all); dressKeys(panel);
  }

  /* ---- 解説：農業地域 ---- */
  const box = c => `<i class="box-k" style="${zs(U[c].color)}"></i>`;
  const introPanel = () => `<div class="p-intro"><h2>農業地域を選ぶ</h2><p>上の帯か地図を押すと、そこだけが光る。何のために作るかで、大きく3つに分かれる。</p></div>
    ${tourList(A.tours, tour, tourBody)}
    ${G.map(g => `${groupHead(g, g.color)}<ul class="split wide-k">${g.codes.map(c => goRow(`data-pick="${c}"`, box(c), `<b>${U[c].name}</b><br>${U[c].catch}`)).join('')}</ul>`).join('')}
    <p class="note"><b>誰が分けたのか</b>${fmt('アメリカの地理学者[[ホイットルセー]]が、作物と家畜の組み合わせや、栽培の方法、労働や資本のかけ方などを基に分けた。教科書によって、区分の数や名前が少し違う。')}</p>`;
  /* 解説の下のボタン。重ねると理由がわかる相手か、似ていて間違えやすい相手 */
  const WITH = { nomad: ['nomad+oasis', 'オアシスと重ねる'], shift: ['shift+plant', 'プランテーションと重ねる'], oasis: ['nomad+oasis', '遊牧と重ねる'], rice: ['field', '畑作を見る'], field: ['rice', '稲作を見る'], mixed: ['dairy', '酪農を見る'], dairy: ['mixed', '混合農業を見る'], grain: ['ranch', '牧畜を見る'], ranch: ['grain', '穀物農業を見る'], plant: ['shift+plant', '焼畑と重ねる'] };
  const ROWS = [['how', 'やり方'], ['make', '作物と家畜'], ['where', '代表的な地域']];
  const cropsOf = z => CROPS.filter(c => ZONE[c].includes(z));
  function unitPanel(c) {
    const u = U[c], g = groupOf(c);
    return `${groupUp(g, g.color)}<div class="lf-head" style="${zs(u.color)}"><h2>${u.name}</h2><p>${g.name}</p></div>
      <div class="p-body"><p class="p-catch">${u.catch}</p><p class="p-rule">${fmt(u.rule)}</p><figure class="p-fig" style="margin:0 0 16px">${fig(u.fig[0])}<figcaption>${fig.title(u.fig[0])}</figcaption></figure>
      <dl>${ROWS.map(([k, n]) => `<dt>${n}</dt><dd>${fmt(u[k])}</dd>`).join('')}<dt>重なる気候</dt><dd>${u.climT}</dd></dl>
      ${cropsOf(c).length ? `<h3 style="font-size:12.5px;color:var(--ink2);margin-bottom:6px">作物の産地を見る</h3><div class="chips">${cropsOf(c).map(k => `<button type="button" data-crop="${k}">${C[k].name}</button>`).join('')}</div>` : ''}
      <p class="p-trap"><b>間違えやすい点</b>${fmt(u.trap)}</p>
      <div class="p-btns"><button type="button" class="btn" data-look="${c}">地図を寄せる</button>${WITH[c] ? `<button type="button" class="btn" data-with="${WITH[c][0]}">${WITH[c][1]}</button>` : ''}</div></div>`;
  }
  const compareRows = (codes, rows) => `<div class="cmp wd" style="padding-top:0">${(rows || [['rule', '決め手']].concat(ROWS)).map(([k, n], i) => `<h3>${n}${i ? '' : PICK_NOTE}</h3><ul>${codes.map(c => pickRow(c, tag(c), fmt(U[c][k]), !i)).join('')}</ul>`).join('')}</div>`;
  const groupPanel = g => `<div class="lf-head" style="${zs(g.color)}"><h2>${g.name}</h2></div><div class="p-body" style="padding-bottom:4px"><p class="p-rule">${fmt(g.rule)}</p></div>${compareRows(g.codes)}`;
  const comparePanel = () => `<div class="p-intro"><h2>${sel.length > 3 ? sel.length + 'つを重ねる' : sel.map(c => U[c].short).join(' と ')}</h2></div>${compareRows(sel)}`;
  const tourBody = t => `<figure class="p-fig" style="margin:0">${fig(t.fig)}<figcaption>${fig.title(t.fig)}</figcaption></figure>${compareRows(sel, [['rule', '地図で光っている農業']])}`;

  /* ---- 解説：作物と国 ---- */
  const cropIntro = () => `<div class="p-intro"><h2>作物か、国を選ぶ</h2><p>上の帯で作物を選ぶと、作っている国が割合に応じて光る。地図で国を押すと、その国の得意な作物が分かる。選ぶ前は、どれかの作物で生産が1位の国が光る。</p></div>
    ${tourList(A.cropTours, cropTour, t => `<div class="p-btns"><button type="button" class="btn" data-crop="${t.crop}">${C[t.crop].name}の説明を見る</button></div>`, { key: 'ctour', home: 'chome' })}
    <h3 class="p-sec">紛らわしい組</h3><ul class="split">${[['cane', 'beet', '砂糖の原料。暑い所と、涼しい所'], ['coffee', 'cocoa', '高原と、湿った低地'], ['palm', 'date', '湿った熱帯と、砂漠のオアシス'], ['cotton', 'jute', '収穫期に乾く所と、水浸しの低地'], ['potato', 'cassava', '冷涼な所と、熱帯']].map(([a, b, x]) => `<li style="grid-template-columns:1fr"><span><b><button type="button" data-crop="${a}" style="font-weight:700;text-decoration:underline;text-underline-offset:3px">${C[a].name}</button> と <button type="button" data-crop="${b}" style="font-weight:700;text-decoration:underline;text-underline-offset:3px">${C[b].name}</button></b><br>${x}</span></li>`).join('')}</ul>
    <p class="note"><b>生産と輸出を分けて覚える</b>人口の多い国は、たくさん作っても国内で食べるので、輸出は少ない。米の中国、バナナのインド、茶の中国がその例。</p>`;
  function cropPanel(c) {
    const k = C[c], g = A.cropGroups.find(x => x.codes.includes(c)), hasExp = !!stat(c, 'exp');
    return `<div class="cr-head"><h2>${k.name}</h2><p>${g.name}</p></div>
      <div class="p-body"><p class="p-catch">${k.catch}</p><dl><dt>育つ条件</dt><dd>${fmt(k.cond)}</dd></dl>
      <figure class="p-fig" style="margin:0 0 16px">${fig('climate', c)}<figcaption>${k.name}の主な産地の、気温と雨。灰色はほかの作物の産地</figcaption></figure>
      <dl><dt>生産と輸出</dt><dd>${fmt(k.trade)}</dd><dt>使い道</dt><dd>${fmt(k.use)}</dd>${k.origin === '—' ? '' : `<dt>ふるさと</dt><dd>${fmt(k.origin)}</dd>`}</dl>
      <h3 style="font-size:12.5px;color:var(--ink2);margin-bottom:6px">この作物を作る農業</h3><div class="chips">${ZONE[c].map(z => `<button type="button" data-zone="${z}" style="--z:${U[z].color}"><i></i>${U[z].name}</button>`).join('')}</div>
      <p class="p-trap"><b>間違えやすい点</b>${fmt(k.trap)}</p>
      <div class="p-btns">${hasExp ? `<button type="button" class="btn" data-metric="${metric === 'prod' ? 'exp' : 'prod'}">${metric === 'prod' ? '輸出' : met(c, 'prod')}の地図にする</button>` : ''}<button type="button" class="btn" data-pins>${layers.pins ? '産地の名前を消す' : '産地の名前を出す'}</button></div></div>`;
  }
  function landPanel(k) {
    const rows = CROPS.map(c => [c, rankOf(c, 'prod', k), rankOf(c, 'exp', k)]).filter(x => (x[1] && x[1] <= 10) || (x[2] && x[2] <= 10)).sort((a, b) => Math.min(a[1] || 99, a[2] || 99) - Math.min(b[1] || 99, b[2] || 99));
    const cell = (c, m, i) => i ? `<b class="${i === 1 ? 'no1' : ''}">${i}</b>位 <small>${pct(list(c, m)[i - 1][1])}</small>` : '<small>—</small>', pl = A.cropPlaces.filter(p => p.c.split('・').some(n => n === nm(k)));
    return `${crop ? `<button type="button" class="back" data-back>${C[crop].name}の地図へ</button>` : ''}<div class="cr-head"${crop ? ' style="margin-top:12px"' : ''}><h2>${nm(k)}</h2><p>${rows.length ? '世界で10位までに入る作物と家畜' : '10位までに入る作物や家畜はない'}</p></div>
      <div class="p-body">${rows.length ? `<table class="rk"><thead><tr><th>作物</th><th>生産</th><th>輸出</th></tr></thead><tbody>${rows.map(([c, a, b]) => `<tr><th scope="row"><button type="button" data-crop="${c}">${C[c].name}</button></th><td>${cell(c, 'prod', a)}</td><td>${cell(c, 'exp', b)}</td></tr>`).join('')}</tbody></table>
      <p style="font-size:12.5px;color:var(--ink2);margin-bottom:16px">輸出は、さとうきびは砂糖、ぶどうはワイン、牛乳はチーズ、羊は羊毛で数えている。</p>` : ''}
      ${pl.length ? `<h3 style="font-size:12.5px;color:var(--ink2);margin-bottom:4px">主な産地</h3><ul class="nb">${pl.map(p => `<li style="grid-template-columns:1fr"><span><b>${p.n}</b><br>${p.f}</span></li>`).join('')}</ul>` : ''}
      <div class="p-btns"><button type="button" class="btn" data-go="#food/${k}">食料・漁業・林業の数字</button>${AT[k] ? `<button type="button" class="btn" data-llook="${k}">地図を寄せる</button>` : ''}</div></div>`;
  }
  const toMap = () => { if (innerWidth <= 1080) showFig($('#stage')); };
  const go = h => { if (location.hash === h) route(); else location.hash = h; };
  const openTour = i => { tour = A.tours[i]; setLines(tour.lines); pick(tour.codes, true); map.view(tour.view); };
  const toPanel = () => { if (innerWidth <= 1080) panel.scrollIntoView({ block: 'start' }); };      // 解説が地図の下にある画面では、解説の先頭を見せる
  /* 食料・水産・林業の画面（food.js） */
  const food = window.foodView({ map: () => map, legend, panel, strip, layers, mark, toMap, toPanel, bar, after: settle }), FD = window.FOOD;
  panel.addEventListener('click', e => {
    const at = k => { const x = e.target.closest(`[data-${k}]`); return x ? x.dataset[k] : null; };
    let v;
    if ((v = at('grp')) != null) { pick(G.find(g => g.id === v).codes); toPanel(); }
    if ((v = at('pick')) != null) { pick([v]); toPanel(); }
    if ((v = at('tour')) != null) openTour(+v);
    if ((v = at('ctour')) != null) { const t = A.cropTours[+v]; pickCrop(t.crop, t.m, t); }
    if ((v = at('look')) != null) { map.view(U[v].look); toMap(); }
    if ((v = at('with')) != null) { pick(v.split('+')); map.view(null); toMap(); }
    if ((v = at('metric')) != null) { metric = v; render(); toMap(); }
    if (at('pins') != null) { setLayer('pins', !layers.pins); e.target.closest('[data-pins]').textContent = layers.pins ? '産地の名前を消す' : '産地の名前を出す'; toMap(); }
    if ((v = at('llook')) != null) { map.view({ lon: AT[v][0], lat: AT[v][1], zoom: ['RU', 'CA', 'US', 'CN', 'BR', 'AU'].includes(v) ? 2 : 3.6 }); toMap(); }
    if (at('back') != null || at('lclear') != null) { pickLand(null); map.view(null); }
    if ((v = at('crop')) != null) { if (mode === 'crop') pickCrop(v); else go('#crop/' + v); toMap(); }
    if ((v = at('zone')) != null) { go('#map/' + v); toMap(); }
    if (at('home') != null) { pick([]); map.view(null); }
    if (at('chome') != null) { pickCrop(null); }
    if ((v = at('go')) != null) { go(v); toPanel(); }
  });

  /* ==== 一覧表 ==== */
  function renderList() {
    const head = (hs, ws) => `<colgroup>${ws.map(w => `<col style="width:${w}">`).join('')}</colgroup><thead><tr>${hs.map(h => `<th>${h}</th>`).join('')}</tr></thead>`;
    const top = (c, m) => stat(c, m) ? `<ol>${list(c, m).slice(0, 4).map(([k, v], i) => `<li>${i + 1} ${i < 3 ? `<span class="key">${nm(k)}</span>` : nm(k)} <small>${pct(v)}</small></li>`).join('')}</ol>` : '—';
    $('#list').innerHTML = `<h2>農業の一覧</h2><p class="lead">赤シートで赤い語が隠れ、押すと1つずつ出る。左の名前を押すと地図で開く。</p>
      <h3>農業地域区分</h3><div class="box list lf-t"><table>${head(['区分', '決め手', 'やり方', '作物と家畜', '重なる気候', '代表的な地域'], ['170px', '18%', '24%', '18%', '12%', 'auto'])}<tbody>${G.map(g => `<tr class="g"><th colspan="6">${g.name}<span class="g-rule">${fmt(g.rule)}</span></th></tr>` + g.codes.map(c => `<tr><th scope="row"><button type="button" data-open="#map/${c}" style="${zs(U[c].color)}"><span class="nm">${U[c].name}</span></button></th><td>${fmt(U[c].rule)}</td><td>${fmt(U[c].how)}</td><td>${fmt(U[c].make)}</td><td>${U[c].clim.join('・')}<br>${U[c].climT}</td><td>${fmt(U[c].where)}</td></tr>`).join('')).join('')}</tbody></table></div>
      <h3>作物の生産国と輸出国</h3><div class="box list lf-t cr-t"><table>${head(['作物', '生産の上位', '輸出の上位', '育つ条件', '使い道とふるさと', '間違えやすい点'], ['150px', '190px', '190px', '23%', '17%', 'auto'])}<tbody>${A.cropGroups.map(g => `<tr class="g"><th colspan="6">${g.name}</th></tr>` + g.codes.map(c => `<tr><th scope="row"><button type="button" class="cn" data-open="#crop/${c}"><span class="nm">${C[c].name}</span></button></th><td>${top(c, 'prod')}</td><td>${stat(c, 'exp') && !C[c].item.slice(0, 1).concat(C[c].name).includes(C[c].item[1]) ? `<small style="color:var(--ink2)">${C[c].item[1]}</small>` : ''}${top(c, 'exp')}</td><td>${fmt(C[c].cond)}</td><td>${fmt(C[c].use)}${C[c].origin === '—' ? '' : `<br>ふるさと：${fmt(C[c].origin)}`}</td><td>${fmt(C[c].trap)}</td></tr>`).join('')).join('')}</tbody></table></div>
      ${food.list(head)}
      ${window.quiz.table(A.terms.concat(FD.terms))}`;
    dressKeys($('#list'));
    $('#list').onclick = e => { const b = e.target.closest('[data-open]'); if (b) location.hash = b.dataset.open; };
  }

  /* ==== クイズ（枠は quiz.js） ==== */
  const four = window.quiz.four;
  const NEAR = [['cane', 'beet'], ['coffee', 'cocoa', 'tea'], ['palm', 'rubber'], ['rice', 'jute', 'tea'], ['wheat', 'beet', 'potato'], ['maize', 'soy', 'cattle'], ['grape', 'olive', 'date'], ['sheep', 'cattle', 'milk'], ['potato', 'cassava'], ['cotton', 'wheat', 'rice']];
  const cropNear = c => NEAR.filter(g => g.includes(c)).flat(), isFood = q => ['food', 'fhint', 'sea'].includes(q.kind), isCrop = q => ['crop', 'bars', 'chint'].includes(q.kind), EXPS = CROPS.filter(c => stat(c, 'exp'));
  /* 説明の文の問題で、答えとならべる3つ。「〜の穀物」「〜の家畜」の言葉だけでは選べないように、同じ種類か、使い道や育つ所の似たものにする */
  const LIKE = { rice: 'wheat maize soy', wheat: 'rice maize soy', maize: 'rice wheat soy', soy: 'rice wheat maize', potato: 'cassava maize beet', cassava: 'potato rice banana', coffee: 'cocoa tea cane', cocoa: 'coffee tea palm', tea: 'coffee cocoa jute', cotton: 'jute rubber cane', jute: 'cotton rice rubber', rubber: 'palm cocoa jute', palm: 'olive rubber cocoa', cane: 'beet maize palm', beet: 'cane potato wheat', grape: 'olive date banana', olive: 'palm grape date', banana: 'date cocoa grape', date: 'olive banana grape', cattle: 'pig sheep milk', pig: 'cattle sheep milk', sheep: 'cattle pig milk', milk: 'cattle pig sheep' };
  const top3 = (c, m) => list(c, m).slice(0, 3).map(([k, v]) => `${nm(k)} ${pct(v)}`).join('、');
  /* 色の見方。1位の国の問題は、答えるまで候補の国を同じ色で出すので、答えたあとだけ */
  const cropScale = (q, done) => { const m = q.m || 'exp', c = q.kind === 'first' ? q.k : q.c; return window.quiz.scale([[NONE, STEP[0] + '%未満']].concat(STEP.map((s, i) => [RAMP[m][i], s + '%〜'])), '少ない', '多い', `世界の${met(c, m)}に占める割合`, done); };
  /* 理由の図。答えたあとに、光る地域や地名を足す */
  const whyFig = (w, done) => `<div class="wy-s w">${w.fig === 'rain' ? `<div class="st-fig">${fig.rain()}</div>` : fig(w.fig, !done)}</div>`;
  function whyMap(o, done) {
    const base = { muted: NONE, grid: false, center: o.center || (innerWidth < 700 ? [150, 10] : [155, 10]), zoom: o.zoom || 1, names: done && o.names ? o.names.map(([lon, lat, text]) => ({ lon, lat, text })) : null };
    if (o.crop) { const col = {}, on = []; Object.keys(W.rings).forEach(k => { col[k] = NONE; }); list(o.crop, o.m).forEach(([k, v]) => { if (v >= 1) { col[k] = shade('exp', v); on.push(k); } }); return Object.assign(base, { zones: W, colors: col, active: on, border: true }); }
    return Object.assign(base, { muted: '#456675', zones: ZN.zones, colors: zoneColors, active: (done && o.lit) || o.on || ['none'], lines: o.lines ? Object.assign({}, LINES, { list: LINES.list.filter(l => o.lines.includes(l.t)) }) : null });
  }
  const renderQuiz = window.quiz({
    key: 'agri', name: '農業クイズ',
    parts: [['zone', '農業地域'], ['crop', '作物の産地'], ['food', '食料・水産・林業']],
    bank: () => [].concat(['zone', 'zhint'].flatMap(kind => CODES.map(c => ({ kind, c, part: 'zone' }))), PLACES.filter(p => p.quiz !== 0).map(p => ({ kind: 'place', c: p.k, x: p.id, p, part: 'zone' })),
      CROPS.map(c => ({ kind: 'crop', c, m: 'prod', x: 'prod', part: 'crop' })), EXPS.map(c => ({ kind: 'crop', c, m: 'exp', x: 'exp', part: 'crop' })), ['bars', 'chint'].flatMap(kind => CROPS.map(c => ({ kind, c, m: 'prod', part: 'crop' }))), EXPS.map(k => ({ kind: 'first', c: list(k, 'exp')[0][0], k, x: k, tok: [k], part: 'crop' })), food.bank()),
    reasons: A.reasons, whyFig, whyMap, core: A.core, first: A.firstQuiz, coreSay: 'その農業がなぜそこで行われるのかを、図と地図で考える。',
    w: { zone: 2, zhint: 1, place: 1, crop: 2, bars: .5, chint: .5, first: 1, food: 1, sea: .5, fhint: .5, term: 3 }, text: { zhint: '農業の名前', chint: '作物や家畜の名前', fhint: '', sea: '漁場の名前' },
    say: q => q.kind === 'zhint' ? U[q.c].hint : q.kind === 'chint' ? C[q.c].hint : q.kind === 'fhint' ? FD.items[q.c].hint : food.ground(q.c).hint,
    terms: A.terms.concat(FD.terms), like: Object.assign({}, A.like, FD.like), termPart: t => ({ '考え方': 'zone', '仕組み': 'zone', '社会': 'zone crop' })[t[2]] || 'food',
    opts: q => isFood(q) ? food.opts(q) : q.kind === 'first' ? shuffle([q.c].concat(shuffle(list(q.k, 'exp').slice(1, 7).map(x => x[0])).slice(0, 3))) : q.kind === 'chint' ? four(CROPS, q.c, LIKE[q.c].split(' '), 3) : isCrop(q) ? four(CROPS, q.c, cropNear(q.c)) : four(CODES.filter(c => !(q.p && q.p.ng || []).includes(c)), q.c, groupOf(q.c).codes),      // 米（rice）は農業の記号と作物の記号が同じなので、問題の種類で見分ける
    title: q => ({ zone: '光っている農業地域はどれ？', zhint: 'この特徴に合う農業はどれ？', place: `${q.p && q.p.n}の農業はどれ？`, crop: q.m === 'exp' ? '明るい国ほど輸出が多い。どの作物・家畜の産物？' : '明るい国ほど多い。どの作物・家畜？', bars: 'この割合になる作物・家畜はどれ？', chint: 'この特徴に合うのはどれ？', food: '国の色は、何の数字を表している？', fhint: 'この説明に合う数字はどれ？', sea: 'この特徴に合う漁場は？', first: `${q.k && item(q.k, 'exp')}の輸出が1位の国は？` })[q.kind],
    body: (q, done) => q.kind === 'bars' ? `<div class="q-bars"><h4>世界の${met(q.c, 'prod')}に占める割合（${stat(q.c, 'prod').y}年）</h4>${list(q.c, 'prod').slice(0, 5).map(([k, v], i, s) => bar('disabled', nm(k), v, Math.max(s[0][1], 12), BAR.prod, pct(v))).join('')}</div>` : '<div class="q-map" id="q-map"></div>' + (q.kind === 'food' ? food.scale(q.c, done) : q.kind === 'crop' || (q.kind === 'first' && done) ? cropScale(q, done) : ''),
    after(q, done) {
      if (q.kind === 'bars') return;
      const home = innerWidth < 700 ? [150, 10] : [155, 10], base = { center: home, tint: 0, interactive: true };
      let m;
      if (q.kind === 'zone' || q.kind === 'place') {
        m = new GeoMap($('#q-map'), Object.assign(base, { zones: ZN.zones, colors: zoneColors, active: q.kind === 'zone' || done ? [q.c] : ['none'], tooltip: done ? c => c === 'non' ? '' : `<b>${U[c].name}</b>` : null }, q.p ? { center: [q.p.lon, q.p.lat], zoom: 1.7 } : {}));
        if (q.p) m.setMarkers([{ id: q.p.id, lon: q.p.lon, lat: q.p.lat, label: q.p.n, color: done ? q.p.color : '#ffffff' }]);
      } else if (q.kind === 'food') {
        const [col, on] = food.colorsOf(q.c); m = new GeoMap($('#q-map'), Object.assign(base, { muted: NONE, zones: W, colors: col, active: on, tooltip: c => `<b>${nm(c)}</b>` }));
      } else {
        const col = {}, on = [], cr = q.kind === 'first' ? q.k : q.c, mt = q.m || 'exp'; Object.keys(W.rings).forEach(k => { col[k] = NONE; });
        if (q.kind === 'first' && !done) q.opts.forEach(k => { col[k] = '#8fb4c4'; on.push(k); }); else list(cr, mt).forEach(([k, v]) => { if (v >= 1) { col[k] = shade(mt, v); on.push(k); } });
        m = new GeoMap($('#q-map'), Object.assign(base, { muted: NONE, zones: W, colors: col, active: on, tooltip: c => `<b>${nm(c)}</b>` }));
      }
      m.show('grid', false);
    },
    of: q => q.kind === 'first' ? C[q.k].name : null,
    notes: q => { if (isFood(q)) return food.qnotes(q); if (isCrop(q) || q.kind === 'first') { const x = C[q.k || q.c]; return [['育つ条件', x.cond], ['生産と輸出', x.trade], ['注意', x.trap]]; } const x = U[q.c]; return [['見分け方', x.rule + '。'], ['仕組み', x.how], ['注意', x.trap]]; },
    qn: (q, c) => isFood(q) ? food.qname(q, c) : q.kind === 'first' ? nm(c) : isCrop(q) ? C[c].name : U[c].name,
    why: q => isFood(q) ? food.qwhy(q) : q.kind === 'first' ? `${item(q.k, 'exp')}の輸出は、${top3(q.k, 'exp')}の順。` : q.p ? `${q.p.n}：${q.p.f}。` : !isCrop(q) ? U[q.c].catch + '。' : q.kind === 'chint' ? C[q.c].catch + '。' : `${what(q.c, q.m)}は、${top3(q.c, q.m)}の順。`,
    link: q => isFood(q) ? food.qlink(q) : q.kind === 'first' ? '#crop/' + q.k : (isCrop(q) ? '#crop/' : '#map/') + q.c, see: () => '地図'
  });

  /* ==== 画面の切り替え（番地がなければ農業地域。#map/rice+field、#start、#crop/coffee、#crop/JP、#food/catch、#list、#quiz） ==== */
  let listed = false, started = false, drawn = null;
  function route() {
    const [v, arg] = location.hash.slice(1).split('/'), name = ['start', 'crop', 'food', 'list', 'quiz'].includes(v) ? v : 'map', onMap = ['map', 'crop', 'food'].includes(name);
    $$('.view').forEach(x => x.classList.toggle('on', x.id === 'v-' + (onMap ? 'map' : name)));
    $$('.tabs a').forEach(a => { if (a.hash === '#' + name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    window.scrollTo(0, 0);
    if (name === 'start' && !started) { renderStart(); started = true; }
    if (onMap) {
      if (!map) initMap(); else map._resize();
      mode = name;
      if (drawn !== name) {
        const first = drawn === null; if (drawn === 'food') food.leave(); drawn = name; tour = null; cropTour = null; drawLegend();
        $$('#layers [data-for]').forEach(b => { b.hidden = !b.dataset.for.split(' ').includes(name); });
        map.setMuted(name === 'map' ? '#3a5868' : NONE); if (name === 'map') map.setZones(ZN.zones, zoneColors);
        ['p1000', 'p500', 'w100'].forEach(n => setLayer(n, false)); setLayer('grid', false); setLayer('border', name !== 'map'); setLayer('pins', false); setLayer('rank', true); if (!first) map.view(null);
      }
      if (name === 'food') food.open(arg);
      else if (name === 'crop') { if (arg !== undefined) { cropTour = null; focus = null; map.reset(); if (C[arg]) { crop = arg; land = null; if (!stat(crop, metric)) metric = 'prod'; } else if (N[arg]) land = arg; } render(); }
      else { const codes = (arg || '').split('+').filter(c => U[c]); if (arg) pick(codes); else render(); if (goTour != null) openTour(goTour); }
      goTour = null;
    }
    if (name === 'list' && !listed) { renderList(); listed = true; }
    if (name === 'quiz') renderQuiz();
  }
  addEventListener('hashchange', route);
  route();
  window.CHIRI.listSoon(() => { if (!listed) { renderList(); listed = true; } });
})();
