/* 資源と工業のページ */
(function () {
  'use strict';
  const { $, $$, fmt, inkOn, latlon, shuffle, same, store, dressKeys, tourPath, tourList, panelTop, showFig, startSheet, litUp, groupBtn, groupUp, groupHead, goRow, pickRow, PICK_NOTE, covered, AT } = window.CHIRI;
  const I = window.IND, R = I.res, P = I.power, U = I.units, G = I.groups, ST = window.RES_STATS, PW = window.POWER, W = window.COUNTRIES, N = W.names, ZN = window.IND_ZONES, fig = window.indFig;
  const RES = I.resGroups.flatMap(g => g.codes), SRC = Object.keys(P), CODES = G.flatMap(g => g.codes), PLACES = I.places.map(p => Object.assign({ color: U[p.k].color }, p));
  const zoneColors = Object.fromEntries(CODES.map(c => [c, U[c].color])), zs = h => `--z:${h};--zi:${inkOn(h)}`, nm = c => N[c] || c, us = s => s.replace('アメリカ合衆国', 'アメリカ');
  const LINES = { q: 50, list: ZN.lines, colors: Object.fromEntries(Object.entries(I.belts).map(([k, v]) => [k, v.color])) };

  /* 割合の色。多いほど明るい。産出は黄、輸出は桃、埋蔵量は緑 */
  const NONE = '#2e4a59', RAMP = { prod: ['#a07f48', '#cf9531', '#f3bb3a', '#ffeaa0'], exp: ['#99708f', '#c573ae', '#f294ca', '#ffd6ee'], res: ['#5f8f74', '#6fb58c', '#8fdcab', '#d2ffdc'] }, STEP = [1, 5, 10, 20], PSTEP = [10, 25, 50, 75];
  const BAR = { prod: '#d9992c', exp: '#d768b0', res: '#4aa873' };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), blend = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
  const PRAMP = Object.fromEntries(SRC.map(s => [s, [blend(NONE, P[s].color, .62), blend(NONE, P[s].color, .88), blend(P[s].color, '#ffffff', .25), blend(P[s].color, '#ffffff', .68)]]));
  const step = (v, S, C) => { let c = NONE; S.forEach((s, i) => { if (v >= s) c = C[i]; }); return c; };

  /* 資源の統計。second は、切り替えの2つめ（輸出か埋蔵量） */
  const made = c => I.resGroups.find(g => g.codes.includes(c)).made, second = c => ST[c].exp ? 'exp' : ST[c].res ? 'res' : null;
  const stat = (c, m) => (ST[c] && ST[c][m]) || null, list = (c, m) => (stat(c, m) || { s: [] }).s, rankOf = (c, m, k) => list(c, m).findIndex(x => x[0] === k) + 1;
  const met = (c, m) => m === 'prod' ? (made(c) ? '生産' : '産出') : m === 'exp' ? '輸出' : '埋蔵量', what = (c, m) => c === 'manu' ? R[c].item : R[c].item + 'の' + met(c, m), base = (c, m) => c === 'manu' ? '付加価値' : met(c, m);
  const pct = v => (v >= 10 ? Math.round(v) : v.toFixed(1)) + '%';
  /* 発電の統計 */
  const ix = s => PW.keys.indexOf(s), share = (k, s) => PW.c[k] ? PW.c[k][ix(s)] : 0, topSrc = k => SRC.reduce((a, s) => share(k, s) > share(k, a) ? s : a, SRC[0]);
  const LANDS = Object.keys(PW.c).filter(k => k !== 'WORLD' && N[k]);
  const byShare = s => P[s].show.map(k => [k, share(k, s)]).sort((a, b) => b[1] - a[1]);        // 名前を出す主な国を、割合の順に
  const amount = (k, s) => PW.c[k][7] * share(k, s) / 100, byAmount = s => LANDS.map(k => [k, 100 * amount(k, s) / amount('WORLD', s)]).sort((a, b) => b[1] - a[1]);
  const bio = '#a9b4b9', srcColor = s => s === 'bio' ? bio : P[s].color, srcName = s => s === 'bio' ? 'バイオマスなど' : P[s].name;
  const tag = c => `<span class="tag" style="${zs(U[c].color)}">${U[c].short}</span>`;

  /* 資源の地図の色と、上位の国の名前 */
  const blank = () => Object.fromEntries(Object.keys(W.rings).map(k => [k, NONE])), at = (k, text, dodge) => ({ lon: AT[k][0], lat: AT[k][1], text, dodge });
  const resColors = (c, m) => { const o = blank(); return [o, list(c, m).filter(x => x[1] >= 1).map(([k, v]) => { o[k] = step(v, STEP, RAMP[m]); return k; })]; };
  const topNames = (c, m) => list(c, m).filter(x => AT[x[0]]).slice(0, 5).map(([k, v]) => at(k, `${rankOf(c, m, k)} ${us(nm(k))} ${pct(v)}`, true));
  const powerColors = () => { const o = blank(); LANDS.forEach(k => { o[k] = P[topSrc(k)].color; }); return o; };

  /* 重要ポイントの道すじ。タブの順に、重要ポイントのある画面をならべる。「次の重要ポイント」は、この順に進む（common.js の tourPath） */
  tourPath([['#res', '資源と製品', I.resTours], ['#power', '発電', I.powerTours], ['#ind', '工業地域', I.tours]]);

  /* ==== まずこの6つ ==== */
  /* 上から読むだけの1枚。文は industry-content.js の first、形は common.js の startSheet。地図は動かせない小さなもの */
  let goTour = null, fresh = 0;      // 入口から開くとき。重要ポイントと、前に選んだものを消すかどうか（1 地図の位置だけ、2 すべて）
  const ORDER = ['', '#e0553f', '#a57be0', '#4f97ea', '#f0b13c', '#86cf78'];
  function renderStart() {
    const F = I.first, sw = (href, color, name, text) => ({ href, cls: 'st-c', mark: `<i style="--z:${color}"></i>`, name, text });
    const ranks = (c, m, n) => list(c, m).slice(0, n).map(x => us(nm(x[0]))).join('、');
    const over = { trade: `<div class="map-ui ui-season"><button type="button" data-sm="prod" aria-pressed="true">産出</button><button type="button" data-sm="exp" aria-pressed="false">輸出</button></div>`, top: '<div class="map-key low"><span>産出が1位の国と、世界に占める割合</span></div>', order: '<div class="map-key low"><span>数字は、工場が増えた順</span></div>' };
    const rows = t => t.res ? t.res.map(([c, w]) => ({ href: '#res/' + c, cls: 'st-only', name: R[c].name, text: `${w}。産出1位は${ranks(c, 'prod', 1)}` }))
      : t.more ? t.more.map(c => ({ href: '#res/' + c, cls: 'st-only', name: R[c].name, text: `産出の上位は、${ranks(c, 'prod', 3)}<br>輸出の上位は、${ranks(c, 'exp', 3)}` }))
      : t.src ? t.src.map(([s, w]) => sw('#power/' + s, P[s].color, P[s].name, w))
      : t.plain ? t.plain.map(c => ({ href: '#ind/' + c, cls: 'st-only', name: U[c].name, text: U[c].catch }))
      : t.units ? t.units.map(c => sw('#ind/' + c, U[c].color, U[c].name, U[c].catch)) : G.map(g => sw('#ind/' + g.codes.join('+'), g.color, g.name, `${g.codes.map(c => U[c].name.replace(/型$/, '')).join('・')}`));
    /* 押すと光るもの。発電は最も多い発電ごとの国、組み立て工場は移った順 */
    const lit = t => t.map === 'power' ? t.src.map(([s]) => ({ id: s, name: P[s].name, color: P[s].color, on: LANDS.filter(k => topSrc(k) === s) }))
      : t.map === 'order' ? ORDER.slice(1).map((color, i) => ({ id: String(i + 1), code: i + 1, name: '番目', color, on: t.names.filter(x => x[1] === i + 1).map(x => x[0]) })) : null;
    startSheet($('#start'), {
      lead: `資源と製品は${RES.length}、工業地域は${PLACES.length}。1つずつ覚える前に、採れる国・電気・工場の場所が決まる仕組みを、${F.length}つだけ見ておく。`,
      items: F.map(t => ({
        title: t.title, text: t.text, world: !t.view, one: !!t.src, over: over[t.map], lit: lit(t), rows: rows(t), go: { href: t.go[0], text: t.go[1], attr: t.go[2] ? ` data-go="${t.go[2]}"` : '' },
        why: t.why && Object.assign({}, t.why, { fig: `<figure class="st-paper"><figcaption>${fig.title(t.why.fig)}</figcaption>${fig(t.why.fig)}</figure>` })
      })),
      end: `資源ごとの産地や使い道は「資源と製品」に、国ごとの電気は「発電」に、${PLACES.length}の地域は「工業地域」にある。`
    });
    $('#start').addEventListener('click', e => { const l = e.target.closest('a'); if (!l) return; goTour = l.dataset.go || null; fresh = l.hash.includes('/') ? 1 : 2; });
    $$('.st-map').forEach((el, i) => {
      const t = F[i], v = t.view || { lon: 155, lat: 10, zoom: 1 }, o = { interactive: false, tint: .14, center: [v.lon, v.lat], zoom: v.zoom, avoid: () => covered(el) };
      let m, names = [], on;
      if (t.map === 'group' || t.map === 'spots') {
        m = new GeoMap(el, Object.assign(o, { tint: 0, edges: false, zones: ZN.zones, colors: zoneColors, lines: LINES, active: t.units || ['none'], muted: '#3a5868' }));
        m.showLines([]);
        if (t.map === 'group') m.setSymbols(PLACES.map(p => ({ lon: p.lon, lat: p.lat, name: p.n, color: G.find(g => g.codes.includes(p.k)).color, quiet: true })));
        else names = t.names.map(id => { const p = PLACES.find(x => x.id === id); return { lon: p.lon, lat: p.lat, text: p.n.replace(/（.*/, ''), dodge: true }; });
      } else {
        let colors = blank();
        if (t.map === 'trade') [colors, on] = resColors(t.key, 'prod');
        else if (t.map === 'power') { colors = powerColors(); on = LANDS; names = t.names.map(k => at(k, `${us(nm(k))} ${P[topSrc(k)].name}`, true)); }
        else if (t.map === 'order') { on = t.names.map(x => x[0]); t.names.forEach(([k, n]) => { colors[k] = ORDER[n]; }); names = t.names.map(([k, n]) => at(k, `${n} ${nm(k)}`, true)); }
        else { on = t.names.map(x => x[0]); on.forEach(k => { colors[k] = '#f3bb3a'; }); names = t.names.map(([k, c]) => at(k, `${R[c].name} ${pct(list(c, 'prod').find(x => x[0] === k)[1])}`, true)); }
        m = new GeoMap(el, Object.assign(o, { zones: W, colors, active: on, muted: NONE }));
        m.show('border', true);
      }
      m.show('grid', false); m.show('motion', true); m.setMotion([], names);
      const X = lit(t), nameOf = i => t.map === 'order' ? t.names[i][0] : t.names[i];
      if (X) litUp(el, { play: t.map === 'order', light: id => { const x = X.find(q => q.id === id); m.setActive(x ? x.on : on); m.setMotion([], names.filter((_, i) => !x || x.on.includes(nameOf(i)))); }, hit: e => { const c = m.hitAt(e).code, x = X.find(q => q.on.includes(c)); return x && x.id; } });
      if (t.map !== 'trade') return;
      const swap = k => { const [c, a] = resColors(t.key, k); m.setColors(c); m.setActive(a); m.setMotion([], topNames(t.key, k)); $$('[data-sm]', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.sm === k)); };
      swap('prod'); el.addEventListener('click', e => { const b = e.target.closest('[data-sm]'); if (b) swap(b.dataset.sm); });
    });
  }

  /* ==== 地図 ==== */
  let mode = 'res', map, res = null, land = null, metric = 'prod', focus = null, src = null, sel = [], tour = null;
  const layers = { rank: true, pins: false, belts: false, border: false };
  const legend = $('#legend'), panel = $('#panel'), strip = $('#strip');
  const AREA = { eu: { lon: 9, lat: 49, zoom: 4.6 }, as: { lon: 113, lat: 25, zoom: 2.5 }, na: { lon: -97, lat: 37, zoom: 2.7 } };

  function drawLegend() {
    legend.className = 'legend ' + (mode === 'res' ? 'cr rs' : mode === 'power' ? 'lf pw' : 'lf');
    if (mode === 'res') {
      const span = [8, 9, 7, 13, 11];
      legend.innerHTML = I.resGroups.map((g, i) => `<div class="cg" style="grid-column:span ${span[i]}"><span>${g.name.replace('・', '・<br>')}</span>${g.codes.map(c => `<button type="button" class="cb" data-res="${c}" style="--n:${R[c].name.length + 1.6}">${R[c].name}</button>`).join('')}</div>`).join('');
    } else if (mode === 'power') {
      legend.innerHTML = `<div class="lg"><span class="lg-name">その国で、最も多い発電の色。押すと、その発電の割合の地図になる</span><div class="lg-cells">${SRC.map(s => `<button type="button" class="lc" data-src="${s}" style="--s:1;${zs(P[s].color)}">${P[s].name}</button>`).join('')}</div></div><div class="lg-tools"><button type="button" id="clear">色分けに<wbr>戻す</button></div>`;
    } else {
      legend.innerHTML = G.map(g => `<div class="lg" style="--s:${g.codes.length}">${groupBtn(g, g.color)}<div class="lg-cells">${g.codes.map(c => `<button type="button" class="lc" data-code="${c}" title="${U[c].name}" style="--s:1;${zs(U[c].color)}">${U[c].short}</button>`).join('')}</div></div>`).join('') +
        '<div class="lg-tools"><button type="button" id="clear">すべて<wbr>表示</button></div>';
    }
  }
  legend.addEventListener('click', e => {
    const at = k => { const x = e.target.closest(`[data-${k}]`); return x ? x.dataset[k] : null; }, r = at('res'), s = at('src'), c = at('code'), g = at('group');
    if (r) pickRes(res === r && !land ? null : r);
    if (s) pickSrc(src === s && !land ? null : s);
    if (c) toggle(c);
    if (g) { const codes = G.find(x => x.id === g).codes; pick(same(sel, codes) ? [] : codes); }
    if (e.target.closest('#clear')) { if (mode === 'power') pickSrc(null); else pick([]); map.view(null); }
  });
  const toggle = c => pick(sel.length === 1 && sel[0] === c ? [] : [c]);
  const mark = h => { if (location.hash !== h) history.replaceState(null, '', h); };
  function pickRes(c, m, t) {
    const had = res || land; res = c; land = null; focus = null; tour = t || null; metric = m && stat(c, m) ? m : c && !stat(c, metric) ? 'prod' : metric;
    mark('#res' + (c ? '/' + c : '')); render(); if (had) map.view(null); else map.reset();
  }
  function pickSrc(s, t) { src = s; land = t ? t.land : null; tour = t || null; if (!t) map.reset(); mark('#power' + (s ? '/' + s : '')); render(); }
  function pickLand(k) { land = k; focus = null; tour = null; map.reset(); mark('#' + mode + (k ? '/' + k : mode === 'res' ? (res ? '/' + res : '') : src ? '/' + src : '')); render(); }
  function pick(codes, t) {
    if (!t && tour) setLayer('belts', false); if (!t) map.reset();
    tour = t || null; sel = CODES.filter(c => codes.includes(c)); focus = null; mark('#ind' + (sel.length ? '/' + sel.join('+') : '')); render();
  }

  const beltsOn = () => mode !== 'ind' ? [] : tour ? tour.belts : layers.belts ? Object.keys(I.belts) : [];
  function setLayer(name, on) {
    layers[name] = on; $(`[data-layer="${name}"]`).setAttribute('aria-pressed', on);
    if (name === 'border') map.show('border', on); else marks();
    drawKey();
  }
  function drawKey() {
    const k = [], sq = (c, t) => k.push(`<i class="sq" style="--z:${c}"></i>${t}`);
    if (mode === 'res' && res && !land) { k.push(`世界の${base(res, metric)}に占める割合`); STEP.forEach((s, i) => sq(RAMP[metric][i], s + '%〜')); }
    if (mode === 'power' && src && (!land || tour)) { k.push('その国の発電に占める割合'); PSTEP.forEach((s, i) => sq(PRAMP[src][i], s + '%〜')); }
    if (mode === 'ind') beltsOn().forEach(b => k.push(`<i class="ln" style="--z:${I.belts[b].color}"></i>${I.belts[b].name}`));
    $('#key').hidden = !k.length; $('#key').innerHTML = k.map(t => `<span${t.startsWith('<') ? '' : ' class="cap"'}>${t}</span>`).join('');
    const b = $('#metric'), two = mode === 'res' && res && !land && second(res); b.hidden = !two;
    b.innerHTML = two ? ['prod', two].map(m => `<button type="button" data-metric="${m}" aria-pressed="${m === metric}">${met(res, m)}</button>`).join('') : '';
  }
  $('#layers').addEventListener('click', e => {
    const b = e.target.closest('[data-layer]'), a = e.target.closest('[data-area]');
    if (b) { if (b.dataset.layer === 'belts' && tour) { tour = null; layers.belts = false; setLayer('belts', true); render(); } else setLayer(b.dataset.layer, b.getAttribute('aria-pressed') !== 'true'); }
    if (a) map.view(AREA[a.dataset.area]);
  });
  $('#zoom').addEventListener('click', e => { const z = e.target.dataset.zoom; if (z) { if (+z) map.zoomBy(+z); else map.view(null); } });
  const setMetric = m => { metric = m; render(); };
  $('#metric').addEventListener('click', e => { const m = e.target.dataset.metric; if (m) setMetric(m); });

  function tooltip(c, p, l) {
    if (l) return `<b>${I.belts[l.t].name}</b><small>${I.belts[l.t].info}</small>`;
    if (mode === 'ind') return `<b>${U[c].name}</b><small>${latlon(p)}</small>`;
    if (mode === 'power') {
      if (!PW.c[c]) return `<b>${nm(c)}</b><small>統計なし</small>`;
      const s = src || topSrc(c); return `<b>${nm(c)}</b><small>${src ? '' : '最も多いのは'}${P[s].name}　${pct(share(c, s))}</small>`;
    }
    if (!res) return `<b>${nm(c)}</b><small>押すと、この国の資源と製品を表示</small>`;
    const i = rankOf(res, metric, c); return `<b>${nm(c)}</b><small>${what(res, metric)}　${i ? `${i}位　${pct(list(res, metric)[i - 1][1])}` : '上位の統計になし'}</small>`;
  }
  function initMap() {
    map = new GeoMap($('#stage'), {
      zones: ZN.zones, colors: zoneColors, lines: LINES, tooltip, avoid: () => covered($('#stage')), tint: .14, center: innerWidth < 700 ? [150, 10] : [155, 10],
      onPick: c => { if (mode === 'ind') { if (c) toggle(c); } else if (c && (mode === 'res' || PW.c[c])) pickLand(land === c ? null : c); },
      onSymbol: s => { if (!sel.includes(s.k)) toggle(s.k); focusPlace(s.id); }, onMarker: id => focusPlace(id)
    });
    map.show('motion', true); map.show('grid', false);
  }
  const resPins = () => res ? I.resPlaces.filter(p => p.of.includes(res)) : [], placeOf = id => PLACES.find(p => p.id === id);
  const shown = () => tour ? tour.spots.map(placeOf) : PLACES.filter(p => sel.includes(p.k));
  /* 地図の上の地名と国名 */
  function marks() {
    map.showLines(beltsOn());
    if (mode === 'ind') {
      const on = shown(), ids = on.map(p => p.id), any = sel.length > 0;
      map.setSymbols(PLACES.filter(p => !ids.includes(p.id)).map(p => ({ id: p.id, k: p.k, lon: p.lon, lat: p.lat, name: p.n, info: `${p.c}　${U[p.k].name}`, color: any && !sel.includes(p.k) ? '#5d7887' : p.color, size: any ? .62 : 1, quiet: any })));
      map.setMotion([], beltsOn().map(b => ({ lon: I.belts[b].at[0], lat: I.belts[b].at[1], text: I.belts[b].name, dodge: true })));
      map.setMarkers(on.map(p => ({ id: p.id, lon: p.lon, lat: p.lat, label: p.n.replace(/（.*/, ''), color: p.color }))); return;
    }
    map.setSymbols([]);
    let names = [];
    if (land && !(mode === 'power' && tour)) names = AT[land] ? [at(land, nm(land))] : [];
    else if (layers.rank && mode === 'res' && res) names = topNames(res, metric);
    else if (layers.rank && mode === 'power') names = tour ? tour.show.map(k => at(k, `${us(nm(k))} ${tour.src ? pct(share(k, tour.src)) : P[topSrc(k)].name}`, true)) : src ? byShare(src).map(([k, v]) => at(k, `${us(nm(k))} ${pct(v)}`, true)) : ['CN', 'US', 'IN', 'RU', 'JP', 'BR', 'CA', 'FR', 'NO', 'SA', 'ZA', 'AU'].map(k => at(k, us(nm(k)), true));
    const pins = mode !== 'res' || land ? [] : layers.pins ? resPins() : resPins().filter(p => p.id === focus);
    map.setMotion([], names); map.setMarkers(pins.map(p => ({ id: p.id, lon: p.lon, lat: p.lat, label: p.n, color: '#ffffff' })));
  }
  function paint() {
    if (mode === 'ind') { map.setActive(sel.length ? sel : null); return; }
    let c = blank(), on = [];
    if (mode === 'res') {
      if (land) { c[land] = '#ffd35c'; on = [land]; }
      else if (res) [c, on] = resColors(res, metric);
      else { on = [...new Set(RES.map(k => list(k, 'prod')[0][0]))]; on.forEach(k => { c[k] = '#ffd35c'; }); }
    } else if (land && !tour) { c[land] = P[topSrc(land)].color; on = [land]; }
    else if (src) on = LANDS.filter(k => share(k, src) >= 10).map(k => { c[k] = step(share(k, src), PSTEP, PRAMP[src]); return k; });
    else { on = LANDS; c = powerColors(); }
    map.setZones(W, c); map.setActive(on.length ? on : ['none']);
  }
  function focusPlace(id, move) {
    const p = mode === 'ind' ? placeOf(id) : I.resPlaces.find(x => x.id === id); if (!p) return;
    if (mode === 'res') { focus = id; marks(); }
    $$('.spot').forEach(x => x.classList.toggle('on', x.dataset.id === id));
    const el = $(`.spot[data-id="${id}"]`); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    if (move) map.view({ lon: p.lon, lat: p.lat, zoom: mode === 'ind' ? 5 : 3 });
  }

  /* ---- 地図の下の帯 ---- */
  const figCard = (k, a, b) => `<div class="fig wide-f"><h3>${fig.title(k)}</h3>${fig(k, a, b)}</div>`;
  const spotCard = p => `<button type="button" class="spot" data-id="${p.id}"><b>${p.n}</b><small>${p.c}</small>${p.f}</button>`;
  const bar = (attr, name, v, max, color, text, cls) => `<button type="button" class="bar${cls || ''}" ${attr}><span>${name}</span><span class="tr"><i style="--v:${v / max};--z:${color}"></i><b>${text}</b></span></button>`;
  const bars = cols => `<div class="bars ${cols.length > 1 ? 'cr2' : 'solo'}"><div class="bars-cols">${cols.join('')}</div></div>`;
  /* 上位の国の横棒。日本が下のほうにあるときは、最後に足す */
  function rows(L, color, n) {
    const j = L.findIndex(x => x[0] === 'JP') + 1, max = Math.max(L[0][1], 12), one = ([k, v], t) => bar(`data-land="${k}"`, t || nm(k), v, max, color, pct(v), k === 'JP' ? ' jp' : '');
    return L.slice(0, j > n && L[j - 1][1] >= .1 ? n - 1 : n).map(x => one(x)).join('') + (j > n && L[j - 1][1] >= .1 ? one(L[j - 1], `日本（${j}位）`) : '');
  }
  const resCol = (c, m) => `<div><h4>${what(c, m)}（${stat(c, m).y}年）</h4>${rows(list(c, m), BAR[m], 7)}</div>`;
  const firsts = () => `<div class="bars top1"><h3>産出・生産が1位の国<small>押すと、その地図に変わる</small></h3><div class="bars-cols">${[0, 8, 16].map(i => `<div>${RES.slice(i, i + 8).map(c => { const [k, v] = list(c, 'prod')[0]; return bar(`data-res="${c}"`, R[c].name, v, 100, BAR.prod, `${us(nm(k)).replace('共和国', '')} ${pct(v)}`); }).join('')}</div>`).join('')}</div></div>`;
  function landRes(k) {
    const col = (f, t, color) => { const r = RES.map(c => [c, f(c)]).filter(x => x[1]).map(([c, m]) => [c, m, rankOf(c, m, k)]).filter(x => x[2]).map(([c, m, i]) => [c, m, list(c, m)[i - 1][1]]).sort((a, b) => b[2] - a[2]).slice(0, 7); return `<div><h4>${t}</h4>${r.length ? r.map(([c, m, v]) => bar(`data-res="${c}" data-m="${m}"`, R[c].name + (m === 'prod' ? '' : `の${met(c, m)}`), v, Math.max(r[0][2], 12), BAR[m], pct(v))).join('') : '<p style="font-size:12.5px;color:var(--ink2)">上位の統計に出てくるものがない。</p>'}</div>`; };
    return bars([col(() => 'prod', '世界の産出・生産に占める割合')].concat(RES.some(c => second(c) && rankOf(c, second(c), k)) ? [col(second, '世界の輸出・埋蔵量に占める割合')] : []));
  }
  function drawStrip() {
    let title, html;
    if (mode === 'res') {
      if (land) { title = `${nm(land)}の資源と製品<small>押すと、その地図に変わる</small>`; html = landRes(land); }
      else if (res) { const m = second(res); title = `${R[res].name}の上位の国${resPins().length ? 'と産地' : ''}<small>国を押すと、その国の資源と製品</small>`; html = bars([resCol(res, 'prod')].concat(m ? [resCol(res, m)] : [])) + R[res].fig.slice(1).map(k => figCard(k, res)).join('') + resPins().map(spotCard).join(''); }
      else { title = '世界1位の国'; html = firsts(); }
    } else if (mode === 'power') {
      if (tour) { title = 'この話に出てくる国を比べる'; html = figCard('mix', land, tour.show) + figCard('plants'); }
      else if (land) { title = `${nm(land)}と、世界・日本を比べる`; html = figCard('mix', land, ['WORLD', 'JP'].concat(land === 'JP' ? [] : land)) + figCard('plants'); }
      else if (src) { title = `${P[src].name}の多い国<small>押すと、その国の発電の内訳</small>`; html = bars([`<div><h4>主な国の発電に占める割合</h4>${rows(byShare(src), P[src].color, 7)}</div>`, `<div><h4>世界の${P[src].name}に占める割合</h4>${rows(byAmount(src), P[src].color, 7)}</div>`]) + figCard('plants'); }
      else { const T = LANDS.map(k => [k, 100 * PW.c[k][7] / PW.c.WORLD[7]]).sort((a, b) => b[1] - a[1]); title = '発電の違いを比べる<small>国を押すと、その国の内訳</small>'; html = figCard('mix') + figCard('plants') + bars([`<div><h4>世界の発電の量に占める割合（${PW.y}年）</h4>${rows(T, '#d9992c', 7)}</div>`]); }
    } else if (tour) { title = 'この話に出てくる場所<small>押すと地図が動く</small>'; html = shown().map(spotCard).join(''); }
    else if (!sel.length) { title = '工場の場所が決まる仕組み'; html = ['weber', 'steel', 'shift', 'chain'].map(k => figCard(k)).join(''); }
    else { const one = sel.length === 1; title = one ? `${U[sel[0]].name}の代表的な工業地域<small>押すと地図が動く</small>` : '比べる'; html = (one ? U[sel[0]].fig.slice(1) : [...new Set(sel.map(c => U[c].fig[0]))].slice(0, 4)).map(k => figCard(k)).join('') + (sel.length > 3 ? '' : shown().map(spotCard).join('')); }
    strip.innerHTML = `<h2>${title}</h2><div class="cards figs-row">${html}</div>`;
  }
  strip.addEventListener('click', e => {
    const s = e.target.closest('[data-id]'), c = e.target.closest('[data-res]'), l = e.target.closest('[data-land]');
    if (s) focusPlace(s.dataset.id, true); if (c) pickRes(c.dataset.res, c.dataset.m); if (l) pickLand(l.dataset.land);
    if (s || c || l) toMap();
  });

  function render() {
    const press = (a, f) => $$(`[data-${a}]`, legend).forEach(b => b.setAttribute('aria-pressed', f(b.dataset[a])));
    if (mode === 'res') { press('res', c => res === c && !land); panel.innerHTML = land ? landPanel(land) : res && !tour ? resPanel(res) : resIntro(); }
    else if (mode === 'power') {
      const on = !!src && (!land || !!tour); legend.classList.toggle('has', on); press('src', s => on && src === s); $('#clear').disabled = !src && !land;
      panel.innerHTML = tour ? powerIntro() : land ? powerLand(land) : src ? srcPanel(src) : powerIntro();
    } else {
      const group = G.find(g => same(sel, g.codes)); legend.classList.toggle('has', sel.length > 0 && sel.length < CODES.length); press('code', c => sel.includes(c)); press('group', g => !!group && group.id === g); $('#clear').disabled = !sel.length;
      panel.innerHTML = tour || !sel.length ? indIntro() : sel.length === 1 ? unitPanel(sel[0]) : group ? groupPanel(group) : comparePanel();
    }
    /* 押しても変わらないボタンは出さない */
    if (mode !== 'ind') $('[data-layer=rank]').hidden = mode === 'res' ? !res || !!land : !!land && !tour;
    $('[data-layer=pins]').hidden = mode !== 'res' || !!land || !resPins().length;
    paint(); marks(); drawKey();
    const on = $('[aria-pressed=true]:not(.lg-name)', legend);
    if (on && legend.scrollWidth > legend.clientWidth) {     // 狭い画面では、選んだものを帯の見える所へ
      const b = on.getBoundingClientRect(), r = legend.getBoundingClientRect(), tools = $('.lg-tools', legend);
      if (b.left < r.left + 8 || b.right > (tools ? tools.getBoundingClientRect().left : r.right) - 8) legend.scrollBy({ left: b.left - r.left - r.width / 2 + b.width / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    drawStrip(); panelTop(!tour && (land || (mode === 'res' ? res : mode === 'power' ? src : sel.length)) && ['home', mode === 'res' ? '重要ポイントの一覧へ' : 'すべて表示']); dressKeys(panel);
  }

  /* ---- 解説：資源と製品 ---- */
  const sub = t => `<h3 style="font-size:12.5px;color:var(--ink2);margin-bottom:6px">${t}</h3>`, link = c => `<button type="button" data-res="${c}" style="font-weight:700;text-decoration:underline;text-underline-offset:3px">${R[c].name}</button>`;
  const tours = (L, k, body) => tourList(L, tour, body, { key: k });
  const pFig = (k, a, b) => `<figure class="p-fig" style="margin:0 0 16px">${fig(k, a, b)}<figcaption>${fig.title(k)}</figcaption></figure>`;
  const resIntro = () => `<div class="p-intro"><h2>資源か、国を選ぶ</h2><p>上の帯で資源を選ぶと、採れる国が割合に応じて光る。地図で国を押すと、その国の得意な資源と製品が分かる。選ぶ前は、どれかで1位の国が光る。</p></div>${tours(I.resTours, 'rtour', t => `<div class="p-btns"><button type="button" class="btn" data-res="${t.res}">${R[t.res].name}の説明を見る</button></div>`)}
    <h3 class="p-sec">大地の古さで覚える</h3><div style="padding:0 22px">${pFig('orebody')}</div>
    <h3 class="p-sec">紛らわしい組</h3><ul class="split">${[['iron', 'coal', '安定陸塊と、古期造山帯'], ['bauxite', 'alumi', '熱帯の土と、電気の安い国'], ['cobalt', 'copper', 'どちらもカッパーベルト。銅の1位はチリ'], ['lithium', 'nickel', '電池の材料。オーストラリアとチリ、インドネシア'], ['platinum', 'chrome', 'どちらも1位は南アフリカ共和国']].map(([a, b, x]) => `<li style="grid-template-columns:1fr"><span><b>${link(a)} と ${link(b)}</b><br>${x}</span></li>`).join('')}</ul>
    <p class="note"><b>産出と輸出を分けて覚える</b>たくさん採れても、自分の国で使い切る国は、輸出が少ない。石炭と鉄鉱石の中国がその例。</p>`;
  function resPanel(c) {
    const k = R[c], g = I.resGroups.find(x => x.codes.includes(c)), m = second(c), other = metric === 'prod' ? m : 'prod', pins = resPins().length, f = k.fig[0];
    return `<div class="cr-head"><h2>${k.name}</h2><p>${g.name}</p></div>
      <div class="p-body"><p class="p-catch">${k.catch}</p>
      <dl><dt>${made(c) ? '作られる所' : '採れる所'}</dt><dd>${fmt(k.cond)}</dd></dl>${pFig(f, c)}
      <dl><dt>上位の国</dt><dd>${fmt(k.trade)}</dd><dt>${c === 'car' || c === 'ship' || c === 'manu' ? '特徴' : '使い道'}</dt><dd>${fmt(k.use)}</dd></dl>
      <p class="p-trap"><b>間違えやすい点</b>${fmt(k.trap)}</p>
      ${m || pins ? `<div class="p-btns">${m ? `<button type="button" class="btn" data-metric="${other}">${met(c, other)}の地図にする</button>` : ''}${pins ? `<button type="button" class="btn" data-pins>${layers.pins ? '産地の名前を消す' : '産地の名前を出す'}</button>` : ''}</div>` : ''}</div>`;
  }
  const backTo = () => mode === 'res' ? (res ? R[res].name : null) : src ? P[src].name : null;
  const landBtns = k => `<div class="p-btns">${AT[k] ? `<button type="button" class="btn" data-llook="${k}">地図を寄せる</button>` : ''}</div>`;
  const backBtn = () => backTo() ? `<button type="button" class="back" data-lclear>${backTo()}の地図へ</button>` : '';
  const inds = k => { const L = PLACES.filter(p => p.c.split('・').includes(nm(k))); return L.length ? `${sub('この国の工業地域')}<ul class="nb">${L.map(p => `<li style="grid-template-columns:1fr"><span>${tag(p.k)} <b>${p.n}</b><br>${p.f}</span></li>`).join('')}</ul>` : ''; };
  function landPanel(k) {
    const L = RES.map(c => [c, rankOf(c, 'prod', k), second(c) ? rankOf(c, second(c), k) : 0]).filter(x => (x[1] && x[1] <= 10) || (x[2] && x[2] <= 10)).sort((a, b) => Math.min(a[1] || 99, a[2] || 99) - Math.min(b[1] || 99, b[2] || 99));
    const cell = (c, m, i, t) => i ? `${t ? `<small class="k">${met(c, m)}</small>` : ''}<b class="${i === 1 ? 'no1' : ''}">${i}</b>位 <small>${pct(list(c, m)[i - 1][1])}</small>` : '<small>—</small>', pl = I.resPlaces.filter(p => p.c.split('・').includes(nm(k)));
    return `${backBtn()}<div class="cr-head"${backTo() ? ' style="margin-top:12px"' : ''}><h2>${nm(k)}</h2><p>${L.length ? '世界で10位までに入る資源と製品' : '10位までに入る資源や製品はない'}</p></div>
      <div class="p-body">${L.length ? `<table class="rk"><thead><tr><th>資源・製品</th><th>産出・生産</th><th>輸出か埋蔵量</th></tr></thead><tbody>${L.map(([c, a, b]) => `<tr><th scope="row"><button type="button" data-res="${c}">${R[c].name}</button></th><td>${cell(c, 'prod', a)}</td><td>${cell(c, second(c), b, 1)}</td></tr>`).join('')}</tbody></table>` : ''}
      ${pl.length ? `${sub('主な産地')}<ul class="nb">${pl.map(p => `<li style="grid-template-columns:1fr"><span><b>${p.n}</b>（${p.of.map(o => R[o].name).join('・')}）<br>${p.f}</span></li>`).join('')}</ul>` : ''}${inds(k)}
      ${PW.c[k] ? `<div class="chips"><button type="button" data-goland="${k}">この国の発電を見る</button></div>` : ''}${landBtns(k)}</div>`;
  }

  /* ---- 解説：発電 ---- */
  const swatches = L => `<div class="sw-k">${L.map(s => `<span><i style="--z:${srcColor(s)}"></i>${srcName(s)}</span>`).join('')}</div>`, ALL = PW.keys;
  const powerIntro = () => `<div class="p-intro"><h2>発電の種類か、国を選ぶ</h2><p>選ぶ前の地図は、その国で最も多い発電の色で塗ってある。同じ色の国に、どんな共通点があるか見てみよう。</p></div>${tours(I.powerTours, 'ptour', powerTour)}
    <h3 class="p-sec">世界の発電の内訳</h3><div style="padding:0 22px">${landMix('WORLD')}</div>
    <h3 class="p-sec">国の自然と、電気</h3><ul class="split wide-k">${[['hydro', '山があり、雨や雪が多い'], ['geo', '火山がある'], ['coal', '石炭が採れる'], ['gas', '石油や天然ガスが採れる、または輸入しやすい'], ['wind', '強い風や、日照に恵まれる'], ['nuke', '資源が少なく、国が進めた']].map(([s, t]) => `<li><i class="box-k" style="${zs(P[s].color)}"></i><span><b>${P[s].name}</b><br>${t}</span></li>`).join('')}</ul>`;
  const landMix = k => `<ul class="pw-l">${ALL.map(s => [s, share(k, s)]).filter(x => x[1] >= .1).sort((a, b) => b[1] - a[1]).map(([s, v], _, L) => `<li>${P[s] ? `<button type="button" data-src="${s}">${srcName(s)}</button>` : `<span>${srcName(s)}</span>`}<span class="tr"><i style="--v:${v / L[0][1]};--z:${srcColor(s)}"></i><b>${pct(v)}</b></span></li>`).join('')}</ul>`;
  function srcPanel(s) {
    const p = P[s];
    return `<div class="lf-head" style="${zs(p.color)}"><h2>${p.name}</h2><p>世界の発電の${pct(share('WORLD', s))}</p></div><div class="p-body"><p class="p-catch">${p.catch}</p><dl><dt>多い国</dt><dd>${fmt(p.where)}</dd><dt>発電所のある所</dt><dd>${fmt(p.site)}</dd></dl>
      ${pFig('mix', s)}<div class="gb"><div><h3>良い点</h3>${fmt(p.good)}</div><div><h3>困る点</h3>${fmt(p.bad)}</div></div><p class="p-trap"><b>間違えやすい点</b>${fmt(p.trap)}</p></div>`;
  }
  const powerLand = k => `${backBtn()}<div class="cr-head"${backTo() ? ' style="margin-top:12px"' : ''}><h2>${nm(k)}</h2><p>発電の内訳（${PW.y}年）</p></div><div class="p-body">${landMix(k)}<p style="margin-bottom:14px;font-size:14px">最も多いのは<b>${P[topSrc(k)].name}</b>。発電の量は、世界の${pct(100 * PW.c[k][7] / PW.c.WORLD[7]).replace('0.0%', '0.1%より少ない')}。</p>
      <div class="chips"><button type="button" data-goland="${k}">この国の資源と工業を見る</button></div>${landBtns(k)}</div>`;
  const powerTour = t => `${sub(nm(t.land) + 'の発電の内訳')}${landMix(t.land)}${t.src ? `<div class="p-btns"><button type="button" class="btn" data-src="${t.src}">${P[t.src].name}の説明を見る</button></div>` : ''}`;

  /* ---- 解説：工業地域 ---- */
  const box = c => `<i class="box-k" style="${zs(U[c].color)}"></i>`, ROWS = [['make', '作るもの'], ['why', '理由']];
  const WITH = { ore: ['port', '臨海型を見る'], port: ['ore', '原料の産地型を見る'], city: ['clus', '集積型を見る'], clus: ['tech', '先端技術型を見る'], labor: ['tech', '先端技術型を見る'], tech: ['labor', '労働力型を見る'] };
  const indIntro = () => `<div class="p-intro"><h2>工業地域を選ぶ</h2><p>工場は、費用が最も安く済む所に建つ。何の費用が大きいかで、場所が決まる。上の帯か、地図の点を押すと、同じ理由の工業地域だけが光る。</p></div>
    ${tours(I.tours, 'tour', tourBody)}
    ${G.map(g => `${groupHead(g, g.color)}<ul class="split wide-k">${g.codes.map(c => goRow(`data-pick="${c}"`, box(c), `<b>${U[c].name}</b><br>${U[c].catch}`)).join('')}</ul>`).join('')}
    <p class="note"><b>誰が考えたのか</b>${fmt('ドイツの経済学者[[ウェーバー]]が、輸送費と労働費を基に、工場の建つ場所を説明した。教科書では「原料指向型」「市場指向型」「労働力指向型」などと呼ぶ。')}</p>`;
  function unitPanel(c) {
    const u = U[c], g = G.find(x => x.codes.includes(c));
    return `${groupUp(g, g.color)}<div class="lf-head" style="${zs(u.color)}"><h2>${u.name}</h2><p>教科書では「${u.full}」など</p></div><div class="p-body"><p class="p-catch">${u.catch}</p><p class="p-rule">${fmt(u.rule)}</p>${pFig(u.fig[0])}
      <dl>${ROWS.map(([k, n]) => `<dt>${n}</dt><dd>${fmt(u[k])}</dd>`).join('')}</dl><p class="p-trap"><b>間違えやすい点</b>${fmt(u.trap)}</p>
      <div class="p-btns"><button type="button" class="btn" data-look="${c}">地図を寄せる</button><button type="button" class="btn" data-with="${WITH[c][0]}">${WITH[c][1]}</button></div></div>`;
  }
  const compareRows = (codes, L) => `<div class="cmp wd" style="padding-top:0">${(L || [['rule', '決め手']].concat(ROWS)).map(([k, n], i) => `<h3>${n}${i ? '' : PICK_NOTE}</h3><ul>${codes.map(c => pickRow(c, tag(c), fmt(U[c][k]), !i)).join('')}</ul>`).join('')}</div>`;
  const groupPanel = g => `<div class="lf-head" style="${zs(g.color)}"><h2>${g.name}</h2></div><div class="p-body" style="padding-bottom:4px"><p class="p-rule">${fmt(g.rule)}</p></div>${compareRows(g.codes)}`;
  const comparePanel = () => `<div class="p-intro"><h2>${sel.length > 3 ? sel.length + 'つを重ねる' : sel.map(c => U[c].short).join(' と ')}</h2></div>${compareRows(sel)}`;
  const tourBody = t => `${t.fig ? pFig(t.fig) : ''}${compareRows([...new Set(t.spots.map(s => placeOf(s).k))].sort((a, b) => CODES.indexOf(a) - CODES.indexOf(b)), [['catch', '地図で光っている型']])}`;

  const openTour = k => {      // r2 のように、種類（r 資源、p 発電、t 工業地域）と番号
    const n = +k.slice(1);
    if (k[0] === 'r') { const t = I.resTours[n]; pickRes(t.res, t.m, t); }
    else if (k[0] === 'p') { const t = I.powerTours[n]; pickSrc(t.src, t); map.view(t.view); }
    else { const t = I.tours[n]; layers.belts = false; pick(t.codes, t); $('[data-layer=belts]').setAttribute('aria-pressed', false); map.view(t.view); }
  };
  const toMap = () => { if (innerWidth <= 1080) showFig($('#stage')); };
  const go = h => { if (location.hash === h) route(); else location.hash = h; };
  const toPanel = () => { if (innerWidth <= 1080) panel.scrollIntoView({ block: 'start' }); };      // 解説が地図の下にある画面では、解説の先頭を見せる
  panel.addEventListener('click', e => {
    const got = k => { const x = e.target.closest(`[data-${k}]`); return x ? x.dataset[k] : null; }; let v;
    if ((v = got('grp')) != null) { pick(G.find(g => g.id === v).codes); toPanel(); }
    if ((v = got('pick')) != null) { pick([v]); toPanel(); }
    if ((v = got('rtour')) != null) openTour('r' + v);
    if ((v = got('ptour')) != null) openTour('p' + v);
    if ((v = got('tour')) != null) openTour('t' + v);
    if ((v = got('look')) != null) { map.view(U[v].look); toMap(); }
    if ((v = got('with')) != null) { pick(v.split('+')); map.view(null); toMap(); }
    if ((v = got('metric')) != null) { setMetric(v); toMap(); }
    if ((v = got('src')) != null) { pickSrc(v); map.view(null); toMap(); }
    if (got('pins') != null) { setLayer('pins', !layers.pins); e.target.closest('[data-pins]').textContent = layers.pins ? '産地の名前を消す' : '産地の名前を出す'; toMap(); }
    if ((v = got('llook')) != null) { map.view({ lon: AT[v][0], lat: AT[v][1], zoom: ['RU', 'CA', 'US', 'CN', 'BR', 'AU'].includes(v) ? 2 : 3.6 }); toMap(); }
    if (got('lclear') != null) { pickLand(null); map.view(null); }
    if ((v = got('goland')) != null) { go((mode === 'res' ? '#power/' : '#res/') + v); toMap(); }
    if ((v = got('res')) != null) { pickRes(v); toMap(); }
    if (got('home') != null) { if (mode === 'res') pickRes(null); else if (mode === 'power') pickSrc(null); else pick([]); map.view(null); }
  });

  /* ==== 一覧表 ==== */
  function renderList() {
    const head = (hs, ws) => `<colgroup>${ws.map(w => `<col style="width:${w}">`).join('')}</colgroup><thead><tr>${hs.map(h => `<th>${h}</th>`).join('')}</tr></thead>`;
    const ol = L => `<ol>${L.slice(0, 4).map(([k, v], i) => `<li>${i + 1} ${i < 3 ? `<span class="key">${nm(k)}</span>` : nm(k)} <small>${pct(v)}</small></li>`).join('')}</ol>`;
    $('#list').innerHTML = `<h2>資源と工業の一覧</h2><p class="lead">赤シートで赤い語が隠れ、押すと1つずつ出る。左の名前を押すと地図で開く。</p>
      <h3>資源と工業製品</h3><div class="box list lf-t cr-t"><table>${head(['資源・製品', '産出・生産の上位', '輸出か埋蔵量の上位', '採れる所・作られる所', '使い道・特徴', '間違えやすい点'], ['150px', '200px', '200px', '22%', '16%', 'auto'])}<tbody>${I.resGroups.map(g => `<tr class="g"><th colspan="6">${g.name}</th></tr>` + g.codes.map(c => `<tr><th scope="row"><button type="button" class="cn" data-open="#res/${c}"><span class="nm">${R[c].name}</span></button></th><td>${ol(list(c, 'prod'))}</td><td>${second(c) ? `<small style="color:var(--ink2)">${met(c, second(c))}</small>${ol(list(c, second(c)))}` : '—'}</td><td>${fmt(R[c].cond)}</td><td>${fmt(R[c].use)}</td><td>${fmt(R[c].trap)}</td></tr>`).join('')).join('')}</tbody></table></div>
      <h3>発電</h3><div class="box list lf-t cr-t"><table>${head(['発電', '割合の高い主な国', '発電の量が多い国', '発電所のある所', '良い点と困る点', '間違えやすい点'], ['170px', '200px', '200px', '20%', '22%', 'auto'])}<tbody>${SRC.map(s => `<tr><th scope="row"><button type="button" data-open="#power/${s}" style="${zs(P[s].color)}"><span class="nm">${P[s].name}</span></button></th><td>${ol(byShare(s))}</td><td>${ol(byAmount(s))}</td><td>${fmt(P[s].site)}</td><td>${fmt(P[s].good)}<br>${fmt(P[s].bad)}</td><td>${fmt(P[s].trap)}</td></tr>`).join('')}</tbody></table></div>
      <h3>工業地域と、立地の理由</h3><div class="box list lf-t"><table>${head(['型', '決め手', '作るもの', '理由', '代表的な工業地域', '間違えやすい点'], ['170px', '17%', '14%', '20%', '18%', 'auto'])}<tbody>${G.map(g => `<tr class="g"><th colspan="6">${g.name}<span class="g-rule">${fmt(g.rule)}</span></th></tr>` + g.codes.map(c => `<tr><th scope="row"><button type="button" data-open="#ind/${c}" style="${zs(U[c].color)}"><span class="nm">${U[c].name}</span></button></th><td>${fmt(U[c].rule)}</td><td>${fmt(U[c].make)}</td><td>${fmt(U[c].why)}</td><td>${PLACES.filter(p => p.k === c).slice(0, 7).map(p => `<span class="key">${p.n.replace(/（.*/, '')}</span>`).join('、')}</td><td>${fmt(U[c].trap)}</td></tr>`).join('')).join('')}</tbody></table></div>
      ${window.quiz.table(I.terms)}`;
    dressKeys($('#list'));
    $('#list').onclick = e => { const b = e.target.closest('[data-open]'); if (b) location.hash = b.dataset.open; };
  }

  /* ==== クイズ（枠は quiz.js） ==== */
  const four = window.quiz.four, QRES = RES.filter(c => R[c].quiz !== 0), EXPQ = ['oil', 'gas', 'coal', 'iron'];
  const NEAR = [['oil', 'gas', 'coal'], ['iron', 'coal', 'bauxite'], ['copper', 'cobalt', 'silver'], ['bauxite', 'alumi'], ['gold', 'silver', 'platinum', 'diamond'], ['nickel', 'tin', 'lithium', 'cobalt'], ['rare', 'tungsten', 'lithium'], ['platinum', 'chrome'], ['steel', 'alumi', 'car', 'ship']];
  /* 説明の文の問題で、答えとならべる3つ。種類か、使い道か、採れる国の似たものにする */
  const LIKE = { oil: 'gas coal iron', gas: 'oil coal iron', coal: 'oil gas iron', iron: 'coal bauxite copper', copper: 'cobalt silver tin', bauxite: 'iron alumi tin', tin: 'nickel lithium copper', gold: 'silver platinum diamond', silver: 'gold platinum copper', diamond: 'gold silver platinum', nickel: 'chrome lithium cobalt', lithium: 'cobalt nickel rare', cobalt: 'nickel lithium copper', rare: 'tungsten lithium cobalt', platinum: 'gold silver chrome', chrome: 'nickel platinum tungsten', tungsten: 'chrome rare nickel', steel: 'alumi car ship', alumi: 'steel bauxite copper', car: 'steel alumi ship', ship: 'steel alumi car' };
  const LANDQ = ['JP', 'FR', 'NO', 'CN', 'BR', 'US', 'DK', 'SA', 'IS', 'PL', 'CA', 'KE'].filter(k => PW.c[k]), resNear = c => NEAR.filter(g => g.includes(c)).flat();
  /* 1位が同じ選択肢は、地図の光り方が似るので混ぜない（銅の問題にすずは可、レアアースの問題にタングステンは不可など） */
  const apart = c => QRES.filter(x => x === c || list(x, 'prod')[0][0] !== list(c, 'prod')[0][0]);
  const top3 = L => L.slice(0, 3).map(([k, v]) => `${nm(k)} ${pct(v)}`).join('、'), isLand = q => q.kind === 'first' || q.kind === 'mix';
  /* 色の見方。1位の国の問題は、答えるまで候補の国を同じ色で出すので、答えたあとだけ */
  const colorScale = (q, done) => { const pw = q.kind === 'power', S = pw ? PSTEP : STEP, m = q.m || 'prod'; return window.quiz.scale([[NONE, S[0] + '%未満']].concat(S.map((s, i) => [RAMP[m][i], s + '%〜'])), pw ? '低い' : '少ない', pw ? '高い' : '多い', pw ? 'その国の発電に占める割合' : `世界の${met(q.k || q.c, m)}に占める割合`, done); };
  /* 理由の図。答えたあとに、国や工業地域の名前を足す */
  const whyFig = (w, done) => `<div class="wy-s w">${w.fig === 'rare' ? fig('rare') : fig(w.fig, !done)}</div>`;
  function whyMap(o, done) {
    const base = { grid: false, center: o.center || (innerWidth < 700 ? [150, 10] : [155, 10]), zoom: o.zoom || 1, names: done && o.names ? o.names.map(([lon, lat, text]) => ({ lon, lat, text })) : null };
    if (o.on || o.lit || o.lines) return Object.assign(base, { muted: '#456675', zones: ZN.zones, colors: zoneColors, active: (done && o.lit) || o.on || ['none'], lines: o.lines ? Object.assign({}, LINES, { list: LINES.list.filter(l => o.lines.includes(l.t)) }) : null });
    let col = blank(), on = []; const paint = (k, c) => { col[k] = c; on.push(k); };
    if (o.res) [col, on] = resColors(o.res, o.m);
    else if (o.top) LANDS.forEach(k => { if (o.top === 'all' || o.top.includes(topSrc(k))) paint(k, P[topSrc(k)].color); });
    else if (o.geo) LANDS.forEach(k => { if (share(k, 'geo') >= 8) paint(k, '#35d0ba'); });
    else if (o.order) I.first.find(t => t.map === 'order').names.forEach(([k, n]) => paint(k, ORDER[n]));
    return Object.assign(base, { muted: NONE, zones: W, colors: col, active: on, border: true });
  }
  const renderQuiz = window.quiz({
    key: 'industry', name: '資源と工業クイズ',
    parts: [['res', '資源と製品'], ['power', '発電'], ['ind', '工業地域']],
    bank: () => [].concat(['res', 'bars', 'rhint'].flatMap(kind => QRES.map(c => ({ kind, c, m: 'prod', x: kind === 'res' ? 'prod' : null, part: 'res' }))), EXPQ.map(c => ({ kind: 'res', c, m: 'exp', x: 'exp', part: 'res' })), QRES.filter(k => list(k, 'prod').length > 3).map(k => ({ kind: 'first', c: list(k, 'prod')[0][0], k, x: k, tok: [k], part: 'res' })),
      SRC.map(c => ({ kind: 'power', c, part: 'power' })), SRC.map(c => ({ kind: 'phint', c, part: 'power' })), LANDQ.map(c => ({ kind: 'mix', c, part: 'power' })), CODES.map(c => ({ kind: 'uhint', c, part: 'ind' })), PLACES.filter(p => p.quiz !== 0).map(p => ({ kind: 'place', c: p.k, x: p.id, p, part: 'ind' }))),
    reasons: I.reasons, whyFig, whyMap, core: I.core, first: I.firstQuiz, coreSay: 'その資源や工場がなぜそこにあるのかを、図と地図で考える。',
    w: { res: 2, bars: 1, rhint: 1, first: 1, power: 1, phint: .5, mix: 1, uhint: 1, place: 2, term: 3 }, text: { rhint: '資源や製品の名前', phint: '発電の名前', uhint: '' }, say: q => (q.kind === 'phint' ? P : q.kind === 'uhint' ? U : R)[q.c].hint,
    terms: I.terms, like: I.like, termPart: t => ({ '資源': 'res', '発電とエネルギー': 'power' })[t[2]] || 'ind', apart: I.apart,
    opts: q => q.kind === 'first' ? shuffle([q.c].concat(shuffle(list(q.k, 'prod').slice(1, 7).map(x => x[0])).slice(0, 3))) : q.kind === 'power' || q.kind === 'phint' ? four(SRC, q.c) : q.kind === 'mix' ? four(LANDQ, q.c) : q.part === 'ind' ? four(CODES, q.c) : q.kind === 'rhint' ? four(QRES, q.c, LIKE[q.c].split(' '), 3) : q.m === 'exp' ? EXPQ : four(apart(q.c), q.c, resNear(q.c)),
    title: q => ({ res: q.m === 'exp' ? '明るい国ほど、輸出が多い。どの資源？' : '明るい国ほど、産出・生産が多い。どれ？', bars: '産出・生産が、この割合になるのはどれ？', rhint: 'この特徴に合うのはどれ？', first: `${q.k && what(q.k, 'prod')}が1位の国は？`, power: '明るい国ほど、発電に占める割合が高い。どの発電？', phint: 'この特徴に合う発電はどれ？', mix: '発電の内訳が、こうなる国は？', uhint: 'この特徴に合う工業の立地はどれ？', place: `${q.p && q.p.n}は、どの型の工業地域？` })[q.kind],
    body: (q, done) => q.kind === 'bars' ? `<div class="q-bars"><h4>世界に占める割合（${stat(q.c, 'prod').y}年）</h4>${list(q.c, 'prod').slice(0, 5).map(([k, v], i, s) => bar('disabled', nm(k), v, Math.max(s[0][1], 12), BAR.prod, pct(v))).join('')}</div>` : q.kind === 'mix' ? `<div class="q-mix"><div class="row">${ALL.map(s => [s, share(q.c, s)]).filter(x => x[1] >= .5).map(([s, v]) => `<span style="--v:${v};${zs(srcColor(s))}">${v >= 8 ? Math.round(v) : ''}</span>`).join('')}</div>${swatches(ALL.filter(s => share(q.c, s) >= .5))}</div>` : '<div class="q-map" id="q-map"></div>' + (['res', 'power'].includes(q.kind) || (q.kind === 'first' && done) ? colorScale(q, done) : ''),
    after(q, done) {
      if (q.kind === 'bars' || q.kind === 'mix') return;
      const opt = { center: innerWidth < 700 ? [150, 10] : [155, 10], tint: 0 }; let m;
      if (q.kind === 'place') {
        m = new GeoMap($('#q-map'), Object.assign(opt, { zones: ZN.zones, colors: zoneColors, active: done ? [q.c] : ['none'], center: [q.p.lon, q.p.lat], zoom: 2.2 })); m.show('border', true);
        m.setMarkers([{ id: q.p.id, lon: q.p.lon, lat: q.p.lat, label: q.p.n.replace(/（.*/, ''), color: done ? q.p.color : '#ffffff' }]);
      } else {
        const col = {}, on = []; Object.keys(W.rings).forEach(k => { col[k] = NONE; });
        if (q.kind === 'power') LANDS.forEach(k => { const v = share(k, q.c); if (v >= 10) { col[k] = step(v, PSTEP, RAMP.prod); on.push(k); } });
        else if (q.kind === 'first' && !done) q.opts.forEach(k => { col[k] = '#8fb4c4'; on.push(k); });
        else list(q.k || q.c, q.m || 'prod').forEach(([k, v]) => { if (v >= 1) { col[k] = step(v, STEP, RAMP[q.m || 'prod']); on.push(k); } });
        m = new GeoMap($('#q-map'), Object.assign(opt, { muted: NONE, zones: W, colors: col, active: on, tooltip: c => `<b>${nm(c)}</b>` }));
      }
      m.show('grid', false);
    },
    of: q => q.kind === 'first' ? R[q.k].name : q.kind === 'mix' ? '国ごとの発電' : null,
    notes: q => { if (q.kind === 'mix') return []; if (q.part === 'res') { const x = R[q.k || q.c]; return [['でき方', x.cond], ['採れる国', x.trade], ['使い道', x.use], ['注意', x.trap]]; } if (q.part === 'power') { const x = P[q.c]; return [['多い国', x.where], ['場所', x.site], ['長所', x.good], ['短所', x.bad], ['注意', x.trap]]; } const x = U[q.c]; return [['見分け方', x.rule + '。'], ['理由', x.why], ['注意', x.trap]]; },
    qn: (q, c) => isLand(q) ? nm(c) : U[c] ? U[c].name : P[c] && q.part === 'power' ? P[c].name : R[c].name,
    why: q => q.kind === 'first' ? `${what(q.k, 'prod')}は、${top3(list(q.k, 'prod'))}の順。` : q.kind === 'mix' ? `最も多いのは${P[topSrc(q.c)].name}で、${pct(share(q.c, topSrc(q.c)))}。` : q.kind === 'power' ? `主な国では、${top3(byShare(q.c))}の順に割合が高い。` : q.kind === 'phint' ? P[q.c].catch + '。' : q.p ? `${q.p.n}：${q.p.f}。` : U[q.c] ? U[q.c].catch + '。' : q.kind === 'rhint' ? R[q.c].catch + '。' : `${what(q.c, q.m || 'prod')}は、${top3(list(q.c, q.m || 'prod'))}の順。`,
    link: q => q.kind === 'first' ? '#res/' + q.k : q.part === 'power' ? '#power/' + q.c : (U[q.c] ? '#ind/' : '#res/') + q.c, see: () => '地図'
  });

  /* ==== 画面の切り替え（番地がなければ資源と製品。#start、#res/oil、#res/JP、#power/hydro、#power/FR、#ind/ore+port、#list、#quiz） ==== */
  let listed = false, drawn = null, started = false;
  function route() {
    const [v, arg] = location.hash.slice(1).split('/'), name = ['start', 'res', 'power', 'ind', 'list', 'quiz'].includes(v) ? v : 'res', onMap = ['res', 'power', 'ind'].includes(name);
    $$('.view').forEach(x => x.classList.toggle('on', x.id === 'v-' + (onMap ? 'map' : name)));
    $$('.tabs a').forEach(a => { if (a.hash === '#' + name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    window.scrollTo(0, 0);
    if (onMap) {
      if (!map) initMap(); else map._resize();
      mode = name;
      if (drawn !== name) {
        const first = drawn === null; drawn = name; tour = null; land = null; focus = null; drawLegend();
        $$('#layers [data-for]').forEach(b => { b.hidden = !b.dataset.for.split(' ').includes(name); });
        map.setMuted(name === 'ind' ? '#3a5868' : NONE); if (name === 'ind') map.setZones(ZN.zones, zoneColors);
        $('[data-layer=rank]').textContent = name === 'power' ? '国の名前' : '上位の国'; layers.pins = layers.belts = false; layers.rank = true; ['rank', 'pins', 'belts'].forEach(n => $(`[data-layer=${n}]`).setAttribute('aria-pressed', layers[n])); setLayer('border', true); if (!first) map.view(null);
      }
      if (fresh) { if (fresh === 2) { res = src = land = focus = tour = null; sel = []; metric = 'prod'; ['pins', 'belts'].forEach(n => { layers[n] = false; $(`[data-layer=${n}]`).setAttribute('aria-pressed', false); }); } map.view(null); }
      if (arg !== undefined) {
        tour = null; focus = null; map.reset(); if (fresh) metric = 'prod';
        if (name === 'res') { if (R[arg]) { res = arg; land = null; if (!stat(res, metric)) metric = 'prod'; } else if (N[arg]) land = arg; }
        else if (name === 'power') { if (P[arg]) { src = arg; land = null; } else if (PW.c[arg] && N[arg]) land = arg; }
        else { const codes = arg.split('+').filter(c => U[c]); sel = CODES.filter(c => codes.includes(c)); }
      }
      render(); if (goTour) openTour(goTour);
      goTour = null; fresh = 0;
    }
    if (name === 'start' && !started) { renderStart(); started = true; }
    if (name === 'list' && !listed) { renderList(); listed = true; }
    if (name === 'quiz') renderQuiz();
  }
  addEventListener('hashchange', route);
  route();
  window.CHIRI.listSoon(() => { if (!listed) { renderList(); listed = true; } });
})();
