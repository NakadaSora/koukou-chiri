/* 大地形のページ */
(function () {
  'use strict';
  const { $, $$, sum, fmt, inkOn, latlon, shuffle, same, store, dressKeys, tourPath, tourList, panelTop, showFig, startSheet, litUp, groupBtn, groupUp, groupHead, goRow, pickRow, PICK_NOTE } = window.CHIRI;
  const L = window.LANDFORM, U = L.units, G = L.groups, P = L.plates, PL = window.PLATES, share = window.LANDFORM_ZONES.share, section = window.section;
  const CODES = Object.keys(U), ZONES = CODES.filter(c => !U[c].line), EDGES = CODES.filter(c => U[c].line), PCODES = Object.keys(P);
  const groupOf = c => G.find(g => g.codes.includes(c)), pick1 = (o, f) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v)]));
  const zoneColors = Object.assign({ isl: '#7f9099' }, pick1(U, v => v.color)), plateColors = pick1(P, v => v.color), edgeColors = pick1(Object.fromEntries(EDGES.map(c => [c, U[c]])), v => v.color);
  const LINES = { q: PL.zones.q, list: PL.lines, colors: edgeColors };
  const zs = h => `--z:${h};--zi:${inkOn(h)}`;
  const PLACES = L.places.map(p => Object.assign({ color: U[p.k].line ? U[p.k].color : zoneColors[p.k] }, p));

  /* 線の見本。地図と同じ形で描く */
  const sample = t => {
    const c = U[t].color, tri = (x, d) => `<path d="M${x - 5} 8L${x} ${8 - 7 * d}L${x + 5} 8Z" fill="${c}"/>`;
    const body = t === 'spread' ? `<path d="M0 5.5H80M0 10.5H80" stroke="${c}" stroke-width="1.8"/>` : t === 'slip' ? `<path d="M0 8H80" stroke="${c}" stroke-width="2.6" stroke-dasharray="9 4.5"/>`
      : `<path d="M0 8H80" stroke="${c}" stroke-width="2.6"/>` + [12, 31, 50, 69].map((x, i) => tri(x, t === 'sub' ? 1 : i % 2 ? 1 : -1)).join('');
    return `<svg viewBox="0 0 80 16" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${body}</svg>`;
  };
  const chip = c => U[c].line ? `<span class="smp">${sample(c)}</span>` : `<i class="box-k" style="${zs(U[c].color)}"></i>`;
  const tag = c => U[c] ? `<span class="tag${U[c].line ? ' ln' : ''}" style="${zs(U[c].color)}">${U[c].short}</span>` : `<span class="tag" style="${zs(P[c].color)}">${P[c].name}</span>`;

  const mk = (shape, c) => `<svg viewBox="0 0 14 14" aria-hidden="true">${{ tri: '<path d="M7 1L13 12H1Z"', box: '<path d="M2 2H12V12H2Z"', dia: '<path d="M7 1L13 7L7 13L1 7Z"', dot: '<circle cx="7" cy="7" r="5.4"' }[shape]} fill="${c}" stroke="#fff" stroke-width="1.4"/></svg>`;

  /* 重要ポイントの道すじ。タブの順に、重要ポイントのある画面をならべる。「次の重要ポイント」は、この順に進む（common.js の tourPath） */
  tourPath([['#map', '造山帯と境界', L.tours]]);

  /* ==== まずこの6つ ==== */
  /* 上から読むだけの1枚。文は landform-content.js の first、形は common.js の startSheet。地図は動かせない小さなもの */
  let goTour = null, fresh = false;      // 入口から開くとき。重要ポイントの番号と、前に選んだものを消すかどうか
  function renderStart() {
    const F = L.first, group = id => G.find(g => g.id === id);
    const row = t => ([k, name, text, href]) => Object.assign({ href, name, text }, t.map === 'res' ? { cls: 'st-s', mark: mk(L.resources[k].shape, L.resources[k].color) } : U[k] ? { cls: 'st-l', mark: `<span class="smp">${sample(k)}</span>` } : { cls: 'st-c', mark: `<i style="--z:${group(k) ? group(k).color : k}"></i>` });
    const lit = t => t.three || ['quake', 'age', 'res'].includes(t.map) ? t.rows.map(([k, name, , href]) => ({ id: k, name, color: (U[k] || group(k) || L.resources[k]).color, codes: href.split('/')[1].split('+') })) : null;
    startSheet($('#start'), {
      lead: `大地の区分は${ZONES.length}つ、プレートの境界は${EDGES.length}つ。1つずつ覚える前に、地形・地震・資源がどうつながるかを、${F.length}つだけ見ておく。`,
      items: F.map(t => ({
        title: t.title, text: t.text, world: !t.view, rows: t.rows.map(row(t)), go: t.go && { href: t.go[0], text: t.go[1], attr: t.tour == null ? '' : ` data-go="${t.tour}"` },
        over: t.map === 'quake' ? `<div class="map-key low"><span>${mk('tri', '#ff5a3c')}火山</span><span>${mk('dot', '#e0147a')}大地震</span></div>` : '',
        lit: lit(t), why: t.why && { title: t.why.title, lead: t.why.lead, rows: t.why.rows, fig: `<div class="st-figs">${t.why.figs.map(k => `<figure><figcaption>${FIG[k]}</figcaption>${section(k)}</figure>`).join('')}</div>` }
      })),
      end: `造山帯や境界の地形・資源・代表的な場所は「造山帯と境界」に、${PCODES.length}枚のプレートは「プレート」にある。`
    });
    $('#start').addEventListener('click', e => { const a = e.target.closest('[data-go]'); if (a) goTour = +a.dataset.go; const l = e.target.closest('a'); fresh = !!l && !l.hash.includes('/'); });
    $$('.st-map').forEach((el, i) => {
      const t = F[i], v = t.view || { lon: 155, lat: 10, zoom: 1 }, o = { interactive: false, tint: .14, center: [v.lon, v.lat], zoom: v.zoom, avoid: () => $$('.map-key', el).map(k => [k.offsetLeft, k.offsetTop, k.offsetLeft + k.offsetWidth, k.offsetTop + k.offsetHeight]) };
      const m = new GeoMap(el, Object.assign(o, t.map === 'plate' ? { zones: PL.zones, colors: plateColors, clip: false, lines: LINES } : { zones: window.LANDFORM_ZONES, colors: zoneColors, lines: t.three ? Object.assign({}, LINES, { colors: Object.assign({}, edgeColors, { col: edgeColors.sub }) }) : LINES, active: t.map === 'age' || t.map === 'res' ? null : ['none'], lineActive: t.lines || null }));
      m.show('grid', false);
      if (t.map === 'plate') { const main = ['PA', 'EU', 'AF', 'AU', 'NA'].concat(el.clientWidth < 480 ? [] : ['SA', 'NZ', 'AN']);      // 小さな地図では、大きなプレートだけ名前と矢印を1つずつ
        m.setMotion(main.map(c => MOTION[0].filter(a => a.code === c && !a.zoom)[c === 'AF' ? 1 : 0]), main.map(c => MOTION[1].find(n => n.code === c))); m.show('motion', true); }
      if (t.map === 'age' || t.map === 'res') { m.showLines([]); m.setColors(Object.fromEntries(ZONES.map(c => [c, groupOf(c).color])), true); }
      const ores = t.map === 'res' ? Object.entries(L.resources).flatMap(([id, r]) => r.list.map(([name, lon, lat]) => ({ id, name, lon, lat, shape: r.shape, color: r.color, quiet: true }))) : null; if (ores) m.setSymbols(ores);
      if (t.map === 'quake') m.setSymbols(L.volcanoes.map(([name, lon, lat]) => ({ name, lon, lat, shape: 'tri', color: '#ff5a3c', quiet: true })).concat(L.quakes.map(([name, lon, lat, q]) => ({ name, lon, lat, shape: 'dot', size: .75 + (parseFloat(q.slice(1)) - 7) * .34, color: '#e0147a', quiet: true }))));
      const X = lit(t); if (!X) return;      // 境界は線、大地の古さは面、資源は記号とその大地を光らせる
      litUp(el, {
        light: id => { const x = X.find(q => q.id === id), c = x ? x.codes : null; if (t.map === 'edge' || t.map === 'quake') return m.setLines(c); m.setActive(c); if (ores) m.setSymbols(ores.filter(q => !x || q.id === id)); },
        hit: e => { const h = m.hitAt(e); if (ores && h.sym) return h.sym.id; const c = t.map === 'edge' || t.map === 'quake' ? h.line : h.code, x = X.find(q => q.codes.includes(c)); return x && x.id; }
      });
    });
  }

  /* ==== 地図 ==== */
  let mode = 'map', sel = [], plate = null, tour = null, map;
  const layers = { volcano: false, quake: false, res: false, motion: false };
  const legend = $('#legend'), panel = $('#panel'), strip = $('#strip');

  function drawLegend() {
    legend.className = 'legend ' + (mode === 'map' ? 'lf' : 'pl');
    if (mode === 'plate') { legend.innerHTML = PCODES.map(c => `<button type="button" class="lc" data-plate="${c}" title="${P[c].name}" style="${zs(P[c].color)}">${P[c].name.replace('プレート', '').replace('・', '・<wbr>')}</button>`).join(''); return; }
    const w = { shield: 1, plat: 1, old: 1, pac: 1.15, alp: 1.6, spread: 1.15, sub: 1.1, col: .95, slip: 1.15 };
    legend.innerHTML = G.map(g => `<div class="lg" style="--s:${sum(g.codes.map(c => w[c]))}">${groupBtn(g, g.color === '#ffffff' ? '#a9b8c0' : g.color)}
      <div class="lg-cells">${g.codes.map(c => `<button type="button" class="lc${U[c].line ? ' ln' : ''}" data-code="${c}" title="${U[c].full}" style="--s:${w[c]};${U[c].line ? '' : zs(U[c].color)}">${U[c].line ? sample(c) + U[c].short : `${U[c].short}<small>約${Math.round(share[c])}%</small>`}</button>`).join('')}</div></div>`).join('') +
      '<div class="lg-tools"><button type="button" id="clear">すべて<wbr>表示</button></div>';
  }
  legend.addEventListener('click', e => {
    const c = e.target.closest('[data-code]'), g = e.target.closest('[data-group]'), p = e.target.closest('[data-plate]');
    if (c) toggle(c.dataset.code);
    if (g) { const codes = G.find(x => x.id === g.dataset.group).codes; pick(same(sel, codes) ? [] : codes); }
    if (p) pickPlate(plate === p.dataset.plate ? null : p.dataset.plate);
    if (e.target.closest('#clear')) { pick([]); map.view(null); }
  });
  const toggle = c => pick(sel.length === 1 && sel[0] === c ? [] : [c]);
  const mark = h => { if (location.hash !== h) history.replaceState(null, '', h); };
  function pick(codes, keepTour) {
    if (!keepTour) { if (tour) Object.keys(layers).forEach(n => setLayer(n, false)); tour = null; map.reset(); }      // 重要ポイントで寄せた地図と、重ねた線を元に戻す
    sel = CODES.filter(c => codes.includes(c)); mark('#map' + (sel.length ? '/' + sel.join('+') : '')); render();
  }
  function pickPlate(c, look) { plate = c; map.reset(); mark('#plate' + (c ? '/' + c : '')); render(); if (c && look !== false && ['AR', 'CA', 'CO', 'SC', 'JF', 'PS', 'AN'].includes(c)) map.view(P[c].look); }

  /* ---- 重ねる情報 ---- */
  const VC = { sub: ['#ff5a3c', '沈み込み帯'], spread: ['#5fd4ff', '広がる境界'], spot: ['#ffd23f', 'ホットスポット'] };
  const KIND = k => U[k] ? U[k].name : k;
  function symbols() {
    const out = [];
    if (layers.res) Object.values(L.resources).forEach(r => r.list.forEach(([name, lon, lat, info]) => out.push({ name, lon, lat, shape: r.shape, color: r.color, info: `${r.name}　${info}` })));
    if (layers.volcano) L.volcanoes.forEach(([name, lon, lat, t]) => out.push({ name, lon, lat, shape: 'tri', color: VC[t][0], info: VC[t][1] + 'の火山' }));
    if (layers.quake) L.quakes.forEach(([name, lon, lat, m, t]) => out.push({ name, lon, lat, shape: 'dot', size: .75 + (parseFloat(m.slice(1)) - 7) * .34, color: '#e0147a', info: `${m}　${KIND(t)}` }));
    return out;
  }
  function setLayer(name, on) {
    if (name in layers) layers[name] = on;
    if (['grid', 'border', 'motion'].includes(name)) map.show(name, on); else map.setSymbols(symbols());
    $(`[data-layer="${name}"]`).setAttribute('aria-pressed', on);
    const k = [];
    if (layers.volcano) Object.values(VC).forEach(([c, n]) => k.push([mk('tri', c), n + 'の火山']));
    if (layers.quake) k.push([mk('dot', '#e0147a'), '大地震（丸が大きいほど規模が大きい）']);
    if (layers.res) Object.values(L.resources).forEach(r => k.push([mk(r.shape, r.color), r.name]));
    if (layers.motion) k.push(['', '矢印は1年に動く距離（地球全体の平均から見た動き）']);
    $('#key').hidden = !k.length; $('#key').innerHTML = k.map(([s, t]) => `<span>${s}${t}</span>`).join('');
  }
  $('#layers').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setLayer(b.dataset.layer, b.getAttribute('aria-pressed') !== 'true'); });
  $('#zoom').addEventListener('click', e => { const z = e.target.dataset.zoom; if (z) { if (+z) map.zoomBy(+z); else map.view(null); } });

  const edgeTip = l => `<b>${U[l.t].full}</b><small>${P[l.a].name}${l.a === l.b ? 'の内側' : 'と' + P[l.b].name}</small>`;
  const tooltip = (c, p, l) => l ? edgeTip(l) : mode === 'plate' ? `<b>${P[c].name}</b>` : c === 'isl' ? `<b>火山島など</b><small>海底の火山活動でできた島が多い</small>` : `<b>${U[c].full}</b><small>${latlon(p)}</small>`;
  const MOTION = [PL.arrows.map(([code, lon, lat, e, n, zoom]) => ({ code, lon, lat, e, n, zoom })), PCODES.map(c => ({ code: c, lon: P[c].at[0], lat: P[c].at[1], small: P[c].small, zoom: P[c].zoom, text: P[c].name.replace('プレート', '') })).concat(L.near.map(n => Object.assign({ near: 3.2 }, n)))];
  function initMap() {
    map = new GeoMap($('#stage'), {
      zones: window.LANDFORM_ZONES, colors: zoneColors, lines: LINES, tooltip, tint: .14, center: innerWidth < 700 ? [150, 8] : [155, 8],
      onPick: (c, p, l) => {
        if (mode === 'plate') { if (c) pickPlate(plate === c ? null : c, false); return; }
        if (l) toggle(l.t); else if (c && c !== 'isl') toggle(c);
      },
      onMarker: focusPlace
    });
    map.show('grid', false); map.setMotion(...MOTION);
  }
  function focusPlace(id, move) {
    $$('.spot').forEach(x => x.classList.toggle('on', x.dataset.id === id));
    const el = $(`.spot[data-id="${id}"]`), p = PLACES.find(x => x.id === id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    if (move === true && p) map.view({ lon: p.lon, lat: p.lat, zoom: 3.2 });
  }

  /* ---- 地図の下の帯 ---- */
  const FIG = { life: '海嶺で生まれ、海溝で沈む', spread: '広がる境界', rift: '陸の広がる境界', sub: '沈み込み帯', col: '衝突帯', slip: 'ずれる境界', spot: 'ホットスポット', stable: '安定陸塊', old: '古期造山帯', young: '新期造山帯' };
  const mainFig = c => U[c].line ? c : c === 'old' ? 'old' : ['pac', 'alp'].includes(c) ? 'young' : 'stable';     // 解説欄に出す断面図
  const figCard = k => `<div class="fig"><h3>${U[k] && U[k].line ? sample(k) : ''}${FIG[k]}の断面</h3>${section(k)}</div>`;
  const spotCard = p => `<button type="button" class="spot" data-id="${p.id}"><b>${p.n}</b><small>${p.c}</small>${p.f}${p.h ? `<em>${p.peak} <i>約${p.h.toLocaleString()}m</i></em>` : ''}</button>`;
  function heights(on) {
    const col = ks => PLACES.filter(p => p.h && ks.includes(p.k)).sort((a, b) => b.h - a.h).slice(0, 7);
    const row = p => `<button type="button" class="bar${on.length && !on.includes(p.k) ? ' dim' : ''}" data-id="${p.id}" title="${p.peak}　約${p.h.toLocaleString()}m"><span>${p.n.replace(/（.*?）|山脈$/g, '')}</span><span class="tr"><i style="--v:${p.h / 8850};${zs(p.color)}"></i><b>${p.h.toLocaleString()}m</b></span></button>`;
    return `<div class="bars"><h3>山の高さ比べ<small>最高峰のおよその高さ</small></h3><div class="bars-cols"><div>${col(['pac', 'alp']).map(row).join('')}</div><div>${col(['old']).map(row).join('')}</div></div></div>`;
  }
  /* プレートごとの代表の速さ（内側の1点） */
  const speed = c => { const a = PL.arrows.find(x => x[0] === c && !x[5]); return Math.hypot(a[3], a[4]); };
  function speeds() {
    const list = PCODES.map(c => [c, speed(c)]).sort((a, b) => b[1] - a[1]), row = ([c, v]) => `<button type="button" class="bar${plate && plate !== c ? ' dim' : ''}" data-plate="${c}"><span>${P[c].name.replace('プレート', '')}</span><span class="tr"><i style="--v:${v / 8};${zs(P[c].color)}"></i><b>${v < .5 ? '1cm未満' : v.toFixed(0) + 'cm'}</b></span></button>`;
    return `<div class="bars"><h3>動く速さ比べ<small>1年に動く距離。海洋プレートに速いものが多い</small></h3><div class="bars-cols"><div>${list.slice(0, 7).map(row).join('')}</div><div>${list.slice(7).map(row).join('')}</div></div></div>`;
  }
  function drawStrip() {
    let title, html;
    if (mode === 'plate') { title = plate ? '比べると<small>選んだプレートの速さと、周りの境界</small>' : 'プレートの速さと境界'; html = speeds() + (plate ? neighbors(plate).slice(0, 3).map(n => figCard(n[0])).join('') : figCard('spread') + figCard('sub')); }
    else if (tour) { title = tour.spots.length ? 'この話に出てくる場所<small>押すと地図が動く</small>' : '境界の火山と比べる'; html = tour.figs.slice(1).map(figCard).join('') + tour.spots.map(id => spotCard(PLACES.find(p => p.id === id))).join(''); }
    else if (!sel.length) { title = 'プレートの境界を横から見る<small>押すと地図で光る</small>'; html = EDGES.map(k => `<button type="button" class="fig" data-code="${k}"><h3>${sample(k)}${FIG[k]}</h3>${section(k)}</button>`).join(''); }
    else {
      const one = sel.length === 1, figs = one ? U[sel[0]].fig.filter(f => f !== mainFig(sel[0])) : [...new Set(sel.flatMap(c => U[c].fig))].slice(0, 4);
      title = one ? `${U[sel[0]].name}の代表的な場所<small>押すと地図が動く</small>` : '比べる'; html = figs.map(figCard).join('') + (sel.some(c => U[c].heights) ? heights(sel.filter(c => U[c].heights)) : '') + (sel.length > 2 ? '' : places().map(spotCard).join(''));
    }
    strip.innerHTML = `<h2>${title}</h2><div class="cards figs-row">${html}</div>`;
  }
  strip.addEventListener('click', e => {
    const s = e.target.closest('[data-id]'), c = e.target.closest('[data-code]'), p = e.target.closest('[data-plate]');
    if (s) focusPlace(s.dataset.id, true); if (c) pick([c]); if (p) pickPlate(plate === p.dataset.plate ? null : p.dataset.plate);
    if ((s || c || p) && innerWidth <= 1080) showFig($('#stage'));
  });
  const places = () => PLACES.filter(p => sel.includes(p.k));

  function render() {
    const group = G.find(g => same(sel, g.codes));
    if (mode === 'map') {
      legend.classList.toggle('has', sel.length > 0);
      $$('[data-code]', legend).forEach(b => b.setAttribute('aria-pressed', sel.includes(b.dataset.code)));
      $$('[data-group]', legend).forEach(b => b.setAttribute('aria-pressed', !!group && group.id === b.dataset.group));
      $('#clear').disabled = !sel.length && !tour;
      const z = sel.filter(c => !U[c].line), l = sel.filter(c => U[c].line), any = sel.length || tour;
      map.setActive(any ? (z.length ? z : ['none']) : null);
      map.setLines(any ? (tour && !tour.lines.length ? null : l) : null);
      map.setMarkers(!sel.length || (tour && (tour.layers.includes('res') || tour.layers.includes('volcano') || tour.layers.includes('quake'))) ? [] : places().map(p => ({ id: p.id, lon: p.lon, lat: p.lat, label: p.n, color: p.color })));
      panel.innerHTML = tour || !sel.length ? introPanel() : sel.length === 1 ? unitPanel(sel[0]) : group ? groupPanel(group) : comparePanel();
    } else {
      legend.classList.toggle('has', !!plate);
      $$('[data-plate]', legend).forEach(b => b.setAttribute('aria-pressed', plate === b.dataset.plate));
      map.setActive(plate ? [plate] : null); map.setLines(null); map.setMarkers([]);
      panel.innerHTML = plate ? platePanel(plate) : plateIntro();
    }
    const on = $('[aria-pressed=true].lc', legend);
    if (on && legend.scrollWidth > legend.clientWidth) {     // 狭い画面では、選んだものを帯の見える所へ
      const b = on.getBoundingClientRect(), r = legend.getBoundingClientRect(), tools = $('.lg-tools', legend);
      if (b.left < r.left + 8 || b.right > (tools ? tools.getBoundingClientRect().left : r.right) - 8) legend.scrollBy({ left: b.left - r.left - r.width / 2 + b.width / 2, behavior: 'smooth' });
    }
    drawStrip(); panelTop(mode === 'plate' ? plate && ['pclear', 'すべて表示'] : !tour && sel.length && ['home', 'すべて表示']); dressKeys(panel);
  }

  /* ---- 解説 ---- */
  const splitList = gs => `<ul class="split wide-k">${gs.map(g => goRow(`data-grp="${g.id}"`, chip(g.codes[0]), `<b>${g.name}</b><br>${fmt(g.rule)}`)).join('')}</ul>`;
  const introPanel = () => `<div class="p-intro"><h2>造山帯か、境界を選ぶ</h2><p>上の帯か地図を押すと、そこだけが光る。塗りが大地の古さ、線がプレートの境界。</p></div>
    ${tourList(L.tours, tour, tourBody)}
    <h3 class="p-sec">大地の古さ</h3>${splitList(G.filter(g => g.kind === 'zone'))}
    <h3 class="p-sec">プレートの境界</h3>${splitList(G.filter(g => g.kind === 'line'))}
    <p class="note"><b>教科書の言葉について</b>最近の教科書では、プレートの境界に沿って今も動いている地域を「変動帯」、それ以外を「安定大陸」「安定地域」などと呼ぶものが増えた。造山帯は大地が<b>できた時代</b>、変動帯は<b>今の動き</b>に注目した言葉。テンシャン山脈のように、古期造山帯で変動帯でもある所もある。</p>`;
  const ROWS = [['land', 'できる地形'], ['quake', '地震と火山'], ['why', 'なぜそうなるか'], ['res', '資源'], ['where', '代表的な場所']];
  function unitPanel(c) {
    const u = U[c], g = groupOf(c);
    return `${groupUp(g, g.color)}<div class="lf-head${u.line ? ' ln' : ''}" style="${zs(u.color)}">${u.line ? sample(c) : ''}<h2>${u.name}</h2><p>${g.codes.length > 1 ? g.name + (u.line ? 'の一つ' : '') + '　' : ''}${u.line ? '' : `陸地の約${Math.round(share[c])}%`}</p></div>
      <div class="p-body"><p class="p-catch">${u.catch}</p><p class="p-rule">${fmt(u.rule)}</p><div class="p-fig">${section(mainFig(c))}</div>
      <dl>${ROWS.filter(r => u[r[0]]).map(([k, n]) => `<dt>${u.line || k !== 'land' ? n : '地形'}</dt><dd>${fmt(u[k])}</dd>`).join('')}</dl>
      <p class="p-trap"><b>間違えやすい点</b>${fmt(u.trap)}</p>
      <div class="p-btns"><button type="button" class="btn" data-look="${c}">地図を寄せる</button>${{ pac: '<button type="button" class="btn" data-with="pac+sub">沈み込み帯と重ねる</button>', alp: '<button type="button" class="btn" data-with="alp+col">衝突帯と重ねる</button>', sub: '<button type="button" class="btn" data-with="pac+sub">環太平洋と重ねる</button>', col: '<button type="button" class="btn" data-with="alp+col">造山帯と重ねる</button>', old: '<button type="button" class="btn" data-with="pac+alp">新期造山帯を見る</button>' }[c] || ''}</div></div>`;
  }
  const memberList = codes => `<ul>${codes.map(c => `<li>${tag(c)}<span><b>${U[c].catch}</b><br>${fmt(U[c].rule)}</span></li>`).join('')}</ul>`;
  const groupPanel = g => `<div class="lf-head${g.kind === 'line' ? ' ln' : ''}" style="${zs(g.color)}"><h2>${g.name}</h2>${g.kind === 'line' ? '' : `<p>陸地の約${Math.round(sum(g.codes.map(c => share[c])))}%</p>`}</div>
      <div class="p-body" style="padding-bottom:4px"><p class="p-rule">${fmt(g.rule)}</p></div>${compareRows(g.codes)}`;
  const compareRows = codes => `<div class="cmp wd" style="padding-top:0">${[['rule', '決め手']].concat(ROWS).filter(r => codes.some(c => U[c][r[0]])).map(([k, n], i) => `<h3>${n}${i ? '' : PICK_NOTE}</h3><ul>${codes.filter(c => U[c][k]).map(c => pickRow(c, tag(c), fmt(U[c][k]), !i)).join('')}</ul>`).join('')}</div>`;
  const comparePanel = () => `<div class="p-intro"><h2>${sel.length > 3 ? sel.length + 'つを重ねる' : sel.map(c => U[c].short).join(' と ')}</h2></div>${compareRows(sel)}`;
  const tourBody = t => `<div class="p-fig">${section(t.figs[0])}</div>${sel.length ? `<div class="cmp wd">${memberList(sel)}</div>` : ''}`;

  /* プレート：まわりの境界を、線のデータから種類ごとにまとめる */
  function neighbors(c) {
    const len = {};
    PL.lines.forEach(l => {
      if (l.a === l.b || (l.a !== c && l.b !== c)) return;
      const o = l.a === c ? l.b : l.a; len[l.t] = len[l.t] || {}; len[l.t][o] = (len[l.t][o] || 0) + l.d.length;
    });
    return EDGES.filter(t => len[t]).map(t => [t, Object.keys(len[t]).sort((a, b) => len[t][b] - len[t][a])]);
  }
  const plateIntro = () => `<div class="p-intro"><h2>プレートを選ぶ</h2><p>地球の表面は、厚さ100kmほどの硬い岩石の板が、十数枚に分かれて覆っている。その1枚1枚がプレート。</p></div>
    <h3 class="p-sec">線の見分け方</h3><ul class="split wide-k">${EDGES.map(c => `<li>${chip(c)}<span><b>${U[c].full}</b><br>${fmt(U[c].rule)}</span></li>`).join('')}</ul>
    <h3 class="p-sec">2種類のプレート</h3><ul class="split"><li style="grid-template-columns:1fr"><span><b>大陸プレート</b><br>厚くて軽い。沈みにくいので、古い岩石が残る。</span></li><li style="grid-template-columns:1fr"><span><b>海洋プレート</b><br>薄くて${fmt('[[重い]]')}（密度が大きい）。海嶺で生まれ、海溝で沈んで消える。</span></li></ul>
    <p class="note"><b>日本の周りは4枚</b>${fmt('[[太平洋]]と[[フィリピン海]]の2枚の海洋プレートが、[[北アメリカ]]と[[ユーラシア]]の2枚の下へ沈む。')}<br><button type="button" class="btn" data-japan style="margin-top:10px">日本の周りを見る</button></p>`;
  function platePanel(c) {
    const p = P[c], v = speed(c);
    return `<div class="lf-head" style="${zs(p.color)}"><h2>${p.name}</h2><p>${v < .5 ? 'ほとんど動いていない' : `1年に約${v.toFixed(0)}cm動く`}</p></div>
      <div class="p-body"><p class="p-rule">${fmt(p.about)}</p><dl><dt>できる地形</dt><dd>${fmt(p.land)}</dd>${p.japan ? `<dt>日本との関係</dt><dd>${fmt(p.japan)}</dd>` : ''}<dt>周りの境界</dt></dl>
      <ul class="nb">${neighbors(c).map(([t, os]) => `<li>${chip(t)}<span><b>${U[t].name}</b><br>${os.map(o => P[o].name.replace('プレート', '')).join('、')}</span></li>`).join('')}</ul>
      <div class="p-btns"><button type="button" class="btn" data-plook="${c}">地図を寄せる</button></div></div>`;
  }
  const toMap = () => { if (innerWidth <= 1080) showFig($('#stage')); };
  const toPanel = () => { if (innerWidth <= 1080) panel.scrollIntoView({ block: 'start' }); };      // 解説が地図の下にある画面では、解説の先頭を見せる
  function openTour(i) {
    tour = L.tours[i]; Object.keys(layers).forEach(n => setLayer(n, tour.layers.includes(n)));
    pick(tour.zones.concat(tour.lines), true); map.view(tour.view);
  }
  panel.addEventListener('click', e => {
    const at = k => { const x = e.target.closest(`[data-${k}]`); return x ? x.dataset[k] : null; };
    let v;
    if ((v = at('grp')) != null) { pick(G.find(g => g.id === v).codes); toPanel(); }
    if ((v = at('pick')) != null) { pick([v]); toPanel(); }
    if ((v = at('tour')) != null) {
      openTour(+v);
    }
    if ((v = at('look')) != null) { map.view(U[v].look); toMap(); }
    if ((v = at('with')) != null) { pick(v.split('+')); map.view(null); }
    if ((v = at('plook')) != null) { map.view(P[v].look); toMap(); }
    if (at('pclear') != null) { pickPlate(null); map.view(null); }
    if (at('japan') != null) { map.view({ lon: 140, lat: 35, zoom: 5 }); toMap(); }
    if (at('home') != null) { Object.keys(layers).forEach(n => setLayer(n, false)); pick([]); map.view(null); }
  });

  /* ==== 一覧表 ==== */
  function renderList() {
    const head = (hs, ws) => `<colgroup>${ws.map(w => `<col style="width:${w}">`).join('')}</colgroup><thead><tr>${hs.map(h => `<th>${h}</th>`).join('')}</tr></thead>`;
    const th = c => `<th scope="row"><button type="button" class="${U[c].line ? 'ln' : ''}" data-open="${c}" style="${zs(U[c].color)}">${U[c].line ? sample(c) : ''}<span class="nm">${U[c].name}</span></button></th>`;
    const row = (c, ks) => `<tr>${th(c)}${ks.map(k => `<td>${fmt(U[c][k])}</td>`).join('')}</tr>`;
    $('#list').innerHTML = `<h2>大地形の一覧</h2><p class="lead">赤シートで赤い語が隠れ、押すと1つずつ出る。左の名前を押すと地図で開く。</p>
      <h3>大地の古さ</h3><div class="box list lf-t"><table>${head(['区分', 'いつできたか', '地形', '地震と火山', '資源', '代表的な場所'], ['170px', '18%', '22%', '16%', '16%', 'auto'])}<tbody>${ZONES.map(c => row(c, ['rule', 'land', 'quake', 'res', 'where'])).join('')}</tbody></table></div>
      <h3>プレートの境界</h3><div class="box list lf-t"><table>${head(['境界', '動き', 'できる地形', '地震と火山', 'なぜそうなるか', '代表的な場所'], ['170px', '15%', '20%', '21%', '20%', 'auto'])}<tbody>${EDGES.map(c => row(c, ['rule', 'land', 'quake', 'why', 'where'])).join('')}</tbody></table></div>
      <h3>山脈・高原・平野</h3><div class="box list pt"><table>${head(['名前', '区分', '場所', '特徴', '最高峰（約）'], ['210px', '170px', '210px', 'auto', '190px'])}<tbody>${ZONES.map(c => `<tr class="g"><th colspan="5">${U[c].full}</th></tr>` + PLACES.filter(p => p.k === c).map(p => `<tr><th scope="row" style="${zs(p.color)}">${p.n}</th><td><span class="key">${U[c].name}</span></td><td>${p.c}</td><td>${p.f}</td><td class="h">${p.h ? `${p.peak}<br>${p.h.toLocaleString()}m` : ''}</td></tr>`).join('')).join('')}</tbody></table></div>
      ${window.quiz.table(L.terms)}`;
    dressKeys($('#list'));
    $('#list').onclick = e => { const b = e.target.closest('[data-open]'); if (b) location.hash = '#map/' + b.dataset.open; };
  }

  /* ==== クイズ（枠は quiz.js） ==== */
  const RANGE = { stable: ['shield', 'plat'], old: ['old'], pac: ['pac'], alp: ['alp'] }, BIG = PCODES.filter(c => !['SC', 'JF'].includes(c));
  const RNAME = { stable: '安定陸塊', old: '古期造山帯', pac: '環太平洋造山帯', alp: 'アルプス＝ヒマラヤ造山帯' }, rangeOf = k => Object.keys(RANGE).find(r => RANGE[r].includes(k));
  const some = (list, c, n) => { const o = shuffle(list.filter(x => x !== c)).slice(0, n - 1).concat(c); return list.filter(x => o.includes(x)); };
  /* 理由の図の地図と断面図（問題は landform-content.js の reasons） */
  const whySym = (list, shape, color) => list.map(([name, lon, lat]) => ({ name, lon, lat, shape, color, quiet: true }));
  function whyMap(o, done) {
    const pl = o.zones === 'plate', lines = o.lines && (done || !o.late) ? Object.assign({}, LINES, { list: PL.lines.filter(l => o.lines === true || o.lines.includes(l.t)) }) : null;
    return { zones: pl ? PL.zones : window.LANDFORM_ZONES, colors: pl ? plateColors : o.group ? Object.assign({}, zoneColors, Object.fromEntries(ZONES.map(c => [c, groupOf(c).color]))) : zoneColors, clip: !pl, grid: false, merge: !!o.group, edges: !o.group, lines, active: pl ? null : (done && o.lit) || o.on || ['none'],
      symbols: o.volc ? whySym(L.volcanoes, 'tri', '#ff5a3c').concat(o.volc === 'v' ? [] : whySym(L.quakes, 'dot', '#e0147a')) : o.ores ? o.ores.flatMap(([k, shape, color]) => whySym(L.resources[k].list, shape, color)) : null };
  }
  const whyFig = (w, done) => w.fig === 'two' ? [['sub', 'ア'], ['col', 'イ']].map(([k, cap]) => `<div class="wy-s">${section(k, { secret: !done })}<span class="wy-c">${cap}</span></div>`).join('') : section(w.fig, { secret: !done, marks: w.marks });
  const renderQuiz = window.quiz({
    key: 'landform', name: '大地形クイズ',
    parts: [['zone', '造山帯と安定陸塊'], ['edge', 'プレートの境界'], ['plate', 'プレートの名前']],
    bank: () => [].concat(ZONES.map(c => ({ kind: 'zone', c, part: 'zone' })), ['edge', 'sec'].flatMap(kind => EDGES.map(c => ({ kind, c, part: 'edge' }))), CODES.map(c => ({ kind: 'hint', c, part: U[c].line ? 'edge' : 'zone' })), ['plate', 'tap'].flatMap(kind => BIG.map(c => ({ kind, c, part: 'plate' }))),
      PLACES.filter(p => p.quiz !== 0).map(p => U[p.k].line ? { kind: 'where', c: p.k, x: p.id, p, part: 'edge' } : { kind: 'range', c: rangeOf(p.k), x: p.id, p, part: 'zone' })),
    reasons: L.reasons, whyMap, whyFig, core: L.core, first: L.firstQuiz, coreSay: '地形・地震・資源がそこにある理由を、図と地図で考える。',
    w: { zone: 1, edge: 1, sec: 1, where: 1, hint: 1, plate: 1, tap: 1, range: 3, term: 3 }, text: { hint: '大地や境界の名前' }, say: q => U[q.c].hint,
    terms: L.terms, like: L.like, termPart: t => ({ '大地の古さと形': 'zone', 'プレート': 'edge plate', '火山と日本列島': 'edge' })[t[2]],
    opts: q => { const f = { zone: () => some(ZONES, q.c, 4), hint: () => some(U[q.c].line ? EDGES : ZONES, q.c, 4), plate: () => some(BIG, q.c, 4), range: () => Object.keys(RANGE) }[q.kind]; return f ? f() : EDGES; },
    title: q => ({ zone: '光っている大地はどれ？', edge: '光っている境界はどれ？', sec: 'この断面図の境界はどれ？', where: `${q.p && q.p.n}は、どの種類の境界？`, hint: 'この特徴に合うのはどれ？', plate: '光っているプレートはどれ？', tap: `${P[q.c] && P[q.c].name}を地図で押す`, range: `${q.p && q.p.n}はどれに入る？` })[q.kind],
    body: (q, done) => q.kind === 'sec' ? `<div class="q-sec">${section(q.c, { secret: !done })}</div>` : '<div class="q-map" id="q-map"></div>',
    after(q, done, a, answer) {
      if (q.kind === 'sec') return;
      const plates = ['plate', 'tap'].includes(q.kind), home = innerWidth < 700 ? [150, 8] : [155, 8];
      const active = q.kind === 'tap' && !done ? null : ['zone', 'plate', 'tap'].includes(q.kind) ? [q.c] : q.kind === 'range' && done ? RANGE[q.c] : ['none'];
      const m = new GeoMap($('#q-map'), { zones: plates ? PL.zones : window.LANDFORM_ZONES, colors: plates ? plateColors : zoneColors, clip: !plates, tint: 0, active, center: q.kind === 'zone' || q.kind === 'edge' ? home : q.p ? [q.p.lon, q.p.lat] : q.kind === 'plate' && innerWidth < 700 ? [P[q.c].look.lon, P[q.c].look.lat] : home, zoom: q.p ? 1.6 : 1,
        lines: plates || q.kind === 'edge' || (q.kind === 'where' && done) ? LINES : null, lineActive: q.kind === 'edge' || q.kind === 'where' ? [q.c] : null,
        tooltip: done && !q.p ? (c, p, l) => l && !plates ? edgeTip(l) : plates ? `<b>${P[c].name}</b>` : c === 'isl' ? '' : `<b>${U[c].full}</b>` : null, onPick: c => { if (q.kind === 'tap' && !done && c) answer(c); } });
      m.show('grid', false); if (q.p) m.setMarkers([{ id: q.p.id, lon: q.p.lon, lat: q.p.lat, label: q.p.n, color: done ? q.p.color : '#ffffff' }]);
    },
    qn: (q, c) => RNAME[c] && q.kind === 'range' ? RNAME[c] : U[c] ? U[c].name : P[c].name, why: q => q.p ? `${q.p.n}：${q.p.f}。` : U[q.c] ? U[q.c].catch + '。' : P[q.c].about.replace(/\[\[|\]\]/g, ''),
    notes: q => { if (q.kind === 'range') { const g = q.c === 'stable' && L.groups.find(x => x.id === 'stable'); if (g) return [['見分け方', g.rule + '。'], ['資源', U.shield.res]]; } const x = U[q.c]; return x ? [['見分け方', x.rule + '。'], ['理由', x.why], ['注意', x.trap]] : [['境界', P[q.c].land], ['日本', P[q.c].japan]]; },
    link: q => q.kind === 'range' ? '#map/' + q.p.k : U[q.c] ? '#map/' + q.c : '#plate/' + q.c, see: () => '地図'
  });

  /* ==== 画面の切り替え（番地がなければ造山帯と境界。#map/pac+sub、#start、#plate/NZ、#list、#quiz） ==== */
  let listed = false, drawn = null, started = false;
  function route() {
    const [v, arg] = location.hash.slice(1).split('/'), name = ['start', 'plate', 'list', 'quiz'].includes(v) ? v : 'map', onMap = name === 'map' || name === 'plate';
    $$('.view').forEach(x => x.classList.toggle('on', x.id === 'v-' + (onMap ? 'map' : name)));
    $$('.tabs a').forEach(a => { if (a.hash === '#' + name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    window.scrollTo(0, 0);
    if (onMap) {
      if (!map) initMap(); else map._resize();
      mode = name;
      if (drawn !== name) {
        const first = drawn === null; drawn = name; tour = null; drawLegend();
        if (name === 'plate') map.setZones(PL.zones, plateColors, false); else map.setZones(window.LANDFORM_ZONES, zoneColors, true);
        Object.keys(layers).forEach(n => setLayer(n, name === 'plate' && n === 'motion')); if (!first) map.view(null);
      }
      if (fresh) { tour = null; sel = []; plate = null; Object.keys(layers).forEach(n => setLayer(n, name === 'plate' && n === 'motion')); map.view(null); fresh = false; }
      if (name === 'plate') { if (arg !== undefined) plate = P[arg] ? arg : null; render(); if (arg && plate) map.view(P[plate].look); }
      else { const codes = (arg || '').split('+').filter(c => U[c]); if (arg) { if (tour) Object.keys(layers).forEach(n => setLayer(n, false)); tour = null; pick(codes); } else render(); if (goTour != null) openTour(goTour); }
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
