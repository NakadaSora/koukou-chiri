/* 小地形のページ */
(function () {
  'use strict';
  const { $, $$, fmt, inkOn, shuffle, same, store, dressKeys, tourList, panelTop, showFig, startSheet, litUp, groupBtn, groupUp, groupHead, goRow, pickRow, PICK_NOTE } = window.CHIRI;
  const T = window.TERRAIN, U = T.units, S = T.scenes, G = T.groups, K = T.kinds, STEPS = window.STEPS, stepSvg = window.stepSvg;
  const CODES = Object.keys(U), KEYS = Object.keys(S), inScene = s => CODES.filter(c => U[c].scene === s), groupOf = c => G.find(g => g.codes.includes(c));
  const colors = Object.fromEntries(CODES.map(c => [c, U[c].color])), zs = h => `--z:${h};--zi:${inkOn(h)}`, full = c => U[c].full || U[c].name;
  const ks = p => [].concat(p.k), placesOf = codes => T.places.filter(p => ks(p).some(k => codes.includes(k)));
  const chip = c => `<i class="box-k" style="${zs(U[c].color)}"></i>`, tag = c => `<span class="tag" style="${zs(U[c].color)}">${U[c].name}</span>`;
  const kind = k => K[k] ? `<span class="kind"><i style="--z:${K[k].color}"></i>${K[k].name}</span>` : '';
  /* 似ていて間違えやすい相手 */
  const REL = { vvalley: 'uvalley', uvalley: 'vvalley', vfloor: 'delta', fantop: 'fanend', fanmid: 'fanend', fanend: 'fanmid', levee: 'swamp', swamp: 'levee', oxbow: 'glake', delta: 'estuary', terrace: 'mterrace', upland: 'cplain', ria: 'fjord', estuary: 'delta', tombolo: 'bar', bar: 'spit', lagoon: 'rlagoon', spit: 'bar', dune: 'cplain', cplain: 'delta', mterrace: 'terrace', cliff: 'bench', bench: 'mterrace', fringing: 'barrier', barrier: 'atoll', atoll: 'barrier', rlagoon: 'lagoon', horn: 'cirque', cirque: 'horn', fjord: 'ria', moraine: 'drumlin', glake: 'moraine', drumlin: 'esker', esker: 'drumlin', doline: 'uvala', uvala: 'polje', polje: 'uvala', karren: 'tower', tower: 'karren', cave: 'doline' };

  let scene = null, sel = [], tour = null, level = 0, flat = false, contour = false, names = true, R = null, map = null, mapBox = null, drawnKey = '';
  const legend = $('#legend'), stage = $('#stage'), panel = $('#panel'), strip = $('#strip'), bar = $('#bar'), slide = $('#lv-in');
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), smooth = () => calm.matches ? 'auto' : 'smooth';
  const mark = h => { if (location.hash !== h) history.replaceState(null, '', h); };

  /* ==== まずこの6つ ==== */
  /* 上から読むだけの1枚。文は terrain-content.js の first、形は common.js の startSheet。図は動かせない小さなもの */
  let goTour = null, clean = false;      // 入口から開くとき。見どころの番号と、前に選んだものを消すかどうか
  function renderStart() {
    const F = T.first, row = ([k, text]) => { const g = G.find(x => x.id === k), codes = g ? g.codes : [k], c = codes[0]; return { href: `#${U[c].scene}/${codes.join('+')}`, cls: 'st-c', mark: `<i style="--z:${U[c].color}"></i>`, name: g ? g.name : U[c].name, text }; };
    /* 押すと光る地形。横の一覧と同じまとまりにする。図にない地形が一覧にあるときは、光っている地形を1つずつ */
    const lit = t => { const L = t.rows.map(([k]) => { const g = G.find(x => x.id === k), codes = (g ? g.codes : [k]).filter(c => t.on.includes(c)); return { id: k, name: g ? g.name : U[k].name, color: codes[0] && U[codes[0]].color, codes }; }); return L.every(x => x.codes.length) ? L : t.on.map(c => ({ id: c, name: U[c].name, color: U[c].color, codes: [c] })); };
    startSheet($('#start'), {
      pic: '図', lead: `小地形は全部で${CODES.length}。1つずつ覚える前に、水・海・氷がどうやって地形をつくるかを、${F.length}つだけ見ておく。`,
      items: F.map(t => ({
        title: t.title, text: t.text, lit: lit(t), rows: t.rows.map(row), go: { href: t.go[0], text: t.go[1], attr: t.go[2] == null ? '' : ` data-go="${t.go[2]}"` },
        why: t.why && Object.assign({}, t.why, { fig: `<div class="st-figs">${t.why.figs.map(([k, i, cap]) => `<figure${STEPS[k].frames[i][2] ? ' class="wide"' : ''}><figcaption>${cap}</figcaption>${stepSvg(k, i)}</figure>`).join('')}</div>` })
      })),
      end: `ここまでは入口。${CODES.length}の地形のでき方、地形図での見え方、日本と世界の例は、「河川」から「カルスト」までのタブにある。`, next: ['#river', '河川をひらく']
    });
    $('#start').addEventListener('click', e => { const l = e.target.closest('a'); if (!l) return; goTour = l.dataset.go || null; clean = true; });
    /* 土地の計算に時間がかかるので、図は1枚ずつ順に描く */
    const maps = $$('.st-map'), draw = i => {
      if (i === maps.length) return;
      const t = F[i], r = new Relief(maps[i], { scene: window.RELIEF_SCENES[t.scene](), colors, interactive: false, active: t.on, level: t.level || 0 });
      ready.add(t.scene); const X = lit(t), tags = (t.names || t.on.map(c => [c])).map(([c, text, side]) => { const l = labelsOf(t.scene).find(x => x.code === c); return Object.assign(l, text ? { text } : {}, side ? { side } : {}); });
      const label = L => { r.setLabels(L); $$('.rl', maps[i]).forEach(b => { b.tabIndex = -1; }); }; label(tags);
      litUp(maps[i], { light: id => { const x = X.find(q => q.id === id); r.setActive(x ? x.codes : t.on); label(x ? tags.filter(l => x.codes.includes(l.code)) : tags); }, hit: e => { const c = r.hitAt(e), x = X.find(q => q.codes.includes(c)); return x && x.id; } });
      setTimeout(draw, 20, i + 1);
    };
    setTimeout(draw, 40, 0);
  }

  /* ==== 図 ==== */
  const ready = new Set();
  /* 土地の計算には少し時間がかかるので、はじめての図では先に「つくっています」を出す */
  function withScene(k, fn) {
    if (ready.has(k)) { fn(window.RELIEF_SCENES[k]()); return; }
    if (!$('.tr-wait', stage)) { const p = document.createElement('p'); p.className = 'tr-wait'; p.textContent = '図をつくっています'; stage.append(p); }
    setTimeout(() => { const s = window.RELIEF_SCENES[k](); ready.add(k); const w = $('.tr-wait', stage); if (w) w.remove(); fn(s); }, 40);
  }
  const labelsOf = k => inScene(k).map(c => { const [x, y, z] = U[c].at; return { code: c, text: U[c].name, x, y: y == null ? 0 : y, z, side: U[c].side }; });
  const tooltip = c => U[c] ? document.body.classList.contains('sheet') ? '' : `<b>${full(c)}</b><small>${U[c].catch}</small>` : '';
  function showScene() {
    const k = scene, opt = { level, active: sel, map: flat, contour };
    withScene(k, s => {
      if (k !== scene) return;
      if (!R) R = new Relief(stage, Object.assign({ scene: s, colors, tooltip, onPick: c => { if (c) toggle(c); else if (sel.length) pick([]); }, onLabel: c => toggle(c) }, opt));
      else R.setScene(s, opt);
      drawnKey = sel.join(); R.setLabels(labelsOf(k)); dressKeys(stage); look();
    });
  }
  /* 狭い画面では、選んだ地形を見える所へ動かす */
  function look() {
    if (stage.scrollWidth <= stage.clientWidth + 4) return;
    const xs = (sel.length ? sel : inScene(scene)).map(c => U[c].at[0]), x = (Math.min(...xs) + Math.max(...xs)) / 2;
    stage.scrollTo({ left: x / 210 * stage.scrollWidth - stage.clientWidth / 2, behavior: smooth() });
  }

  function drawLegend() {
    const gs = G.filter(g => g.scene === scene);
    legend.innerHTML = gs.map(g => `<div class="lg" style="--s:${g.codes.length}">${groupBtn(g, U[g.codes[0]].color)}
      <div class="lg-cells">${g.codes.map(c => `<button type="button" class="lc" data-code="${c}" title="${full(c)}" style="${zs(U[c].color)}">${U[c].name}</button>`).join('')}</div></div>`).join('') +
      '<div class="lg-tools"><button type="button" id="clear">すべて<wbr>表示</button></div>';
  }
  legend.addEventListener('click', e => {
    const c = e.target.closest('[data-code]'), g = e.target.closest('[data-group]');
    if (c) toggle(c.dataset.code);
    if (g) { const codes = G.find(x => x.id === g.dataset.group).codes; pick(same(sel, codes) ? [] : codes); }
    if (e.target.closest('#clear')) pick([]);
  });
  const toggle = c => pick(sel.length === 1 && sel[0] === c ? [] : [c]);
  function pick(codes, keepTour) {
    if (!keepTour) tour = null;
    sel = inScene(scene).filter(c => codes.includes(c)); mark('#' + scene + (sel.length ? '/' + sel.join('+') : ''));
    if (flat && sel.length && sel.every(c => U[c].at[2] != null)) setFlat(false);     // 地下の地形は、真上からは見えない
    render();
  }

  /* ---- 図の下の操作 ---- */
  function syncBar() {
    $$('[data-view]', bar).forEach(b => b.setAttribute('aria-pressed', (b.dataset.view === 'map') === flat));
    const c = $('[data-toggle=contour]', bar); c.setAttribute('aria-pressed', contour || flat); c.disabled = flat;
    const fb = $('[data-flat]', panel); if (fb) fb.textContent = flat ? '立体で見る' : '地形図で見る';
    $('[data-toggle=names]', bar).setAttribute('aria-pressed', names); stage.classList.toggle('no-names', !names);
    const s = S[scene].slider; $('#lv').hidden = !s; if (!s) return;
    $('#lv-name').textContent = s.name; $('#lv-from').textContent = s.from; $('#lv-to').textContent = s.to; slide.value = level; valueText();
  }
  function valueText() { const s = S[scene].slider; slide.setAttribute('aria-valuetext', level < .15 ? s.from : level > .85 ? s.to : s.mid && Math.abs(level - .5) < .06 ? s.mid : s.from + 'と' + s.to + 'のあいだ'); }
  function setFlat(on, now) { flat = on; if (R) R.setMap(on, now); syncBar(); }
  function setLevel(v) { if (!S[scene].slider || v === level) return; level = v; if (R) R.glide(v, t => { slide.value = t; }); valueText(); }
  slide.addEventListener('input', () => { level = +slide.value; if (S[scene].level && Math.abs(level - S[scene].level) < .035) { level = S[scene].level; slide.value = level; } if (R) { R.run = (R.run || 0) + 1; R.setLevel(level); } valueText(); });
  bar.addEventListener('click', e => {
    const v = e.target.closest('[data-view]'), t = e.target.closest('[data-toggle]');
    if (v && (v.dataset.view === 'map') !== flat) setFlat(v.dataset.view === 'map');
    if (t && t.dataset.toggle === 'contour') { contour = !contour; if (R) R.setContour(contour); syncBar(); }
    if (t && t.dataset.toggle === 'names') { names = !names; syncBar(); }
  });

  /* ---- 下の帯 ---- */
  const stepCard = (k, i, n) => `<div class="stp${STEPS[k].frames[i][2] ? ' w' : ''}">${stepSvg(k, i)}<p>${n > 1 ? `<b>${i + 1}</b>` : ''}${STEPS[k].frames[i][0]}</p></div>`;
  const stepCards = k => STEPS[k].frames.map((_, i) => stepCard(k, i, STEPS[k].frames.length)).join('');
  const spotCard = p => `<button type="button" class="spot" data-id="${p.id}"><b>${p.n}</b><small>${p.c}</small>${p.f}</button>`;
  function drawStrip() {
    let title, html, codes = sel;
    if (!sel.length) { title = 'でき方を図で見る<small>押すと、上の図で光る</small>'; html = S[scene].intro.map(([k, i, c]) => `<button type="button" class="stp${STEPS[k].frames[i][2] ? ' w' : ''}" data-code="${c}">${stepSvg(k, i)}<p>${STEPS[k].frames[i][0]}</p></button>`).join(''); codes = []; }
    else {
      const list = tour ? [tour.steps] : [...new Set(sel.map(c => U[c].steps))].slice(0, 2);
      title = list.map(k => STEPS[k].title).join('、'); html = list.map(stepCards).join('');
    }
    const ps = placesOf(codes);
    if (ps.length) title += '<small>右へ動かすと、代表的な場所</small>';
    strip.innerHTML = `<h2>${title}</h2><div class="cards figs-row">${html}</div>`;
    if (!ps.length) return;
    const row = $('.cards', strip);
    if (!mapBox) { mapBox = document.createElement('div'); mapBox.className = 'w-map'; }
    row.append(mapBox); row.insertAdjacentHTML('beforeend', ps.map(spotCard).join(''));
    if (!map) { map = new GeoMap(mapBox, { colors: {}, muted: '#7d939d', center: [150, 15], onMarker: id => focusPlace(id) }); map.show('grid', false); map.show('border', true); } else map._resize();
    map.setMarkers(ps.map(p => ({ id: p.id, lon: p.lon, lat: p.lat, label: p.n, color: U[ks(p).find(k => sel.includes(k))].color }))); const near = ps.every(p => jp(p)); map.view(near ? { lon: ps.reduce((a, p) => a + p.lon, 0) / ps.length, lat: Math.max(33.5, Math.min(39.5, ps.reduce((a, p) => a + p.lat, 0) / ps.length)), zoom: 5 } : null);
  }
  const jp = p => Math.abs(p.lon - 137) < 11 && p.lat > 24 && p.lat < 46;
  function focusPlace(id, move) {
    $$('.spot, .pl button').forEach(x => x.classList.toggle('on', x.dataset.id === id));
    const p = T.places.find(x => x.id === id), card = $(`.spot[data-id="${id}"]`);
    if (map && p) map.view({ lon: p.lon, lat: p.lat, zoom: jp(p) ? 7 : 3 });
    const row = $('.cards', strip), el = move ? mapBox : card; if (!el || !row) return;
    const r = el.getBoundingClientRect(), q = row.getBoundingClientRect(); if (r.left < q.left + 8 || r.right > q.right - 8) row.scrollBy({ left: r.left - q.left - 16, behavior: smooth() });
  }
  strip.addEventListener('click', e => {
    const s = e.target.closest('[data-id]'), c = e.target.closest('[data-code]');
    if (s) focusPlace(s.dataset.id, true);
    if (c) { pick([c.dataset.code]); toStage(); }
  });
  const toStage = () => { if (innerWidth <= 1080) showFig(stage); };

  function render() {
    const group = G.find(g => g.codes.length > 1 && same(sel, g.codes));
    legend.classList.toggle('has', sel.length > 0);
    $$('[data-code]', legend).forEach(b => b.setAttribute('aria-pressed', sel.includes(b.dataset.code)));
    $$('[data-group]', legend).forEach(b => b.setAttribute('aria-pressed', sel.length > 0 && same(sel, G.find(g => g.id === b.dataset.group).codes)));
    $('#clear').disabled = !sel.length;
    if (R && drawnKey !== sel.join() && R.sc.key === scene) { drawnKey = sel.join(); R.setActive(sel); look(); }
    panel.innerHTML = tour || !sel.length ? introPanel() : sel.length === 1 ? unitPanel(sel[0]) : group ? groupPanel(group) : comparePanel();
    const on = $('[aria-pressed=true].lc', legend);
    if (on && legend.scrollWidth > legend.clientWidth) {
      const b = on.getBoundingClientRect(), r = legend.getBoundingClientRect(), tools = $('.lg-tools', legend);
      if (b.left < r.left + 8 || b.right > (tools ? tools.getBoundingClientRect().left : r.right) - 8) legend.scrollBy({ left: b.left - r.left - r.width / 2 + b.width / 2, behavior: smooth() });
    }
    drawStrip(); panelTop(!tour && sel.length && ['home', 'すべて表示']); dressKeys(panel);
  }

  /* ---- 解説 ---- */
  const ROWS = [['how', 'でき方'], ['look', '形と地形図での見え方'], ['use', '人のくらし']];
  const introPanel = () => {
    const kinds = [...new Set(inScene(scene).map(c => U[c].kind))].filter(k => K[k]), tours = T.tours.map((t, i) => [t, i]).filter(([t]) => t.scene === scene);
    return `<div class="p-intro"><h2>${S[scene].title}</h2><p>${S[scene].lead}</p></div>
      ${tourList(tours, tour, t => `<div class="cmp wd"><ul>${t.codes.map(c => `<li>${tag(c)}<span><b>${U[c].catch}</b><br>${fmt(U[c].rule)}</span></li>`).join('')}</ul></div>`)}
      <h3 class="p-sec">地形のまとまり</h3><ul class="split wide-k">${G.filter(g => g.scene === scene).map(g => goRow(`data-grp="${g.id}"`, chip(g.codes[0]), `<b>${g.name}</b><br>${fmt(g.rule)}`)).join('')}</ul>
      ${kinds.length > 1 ? `<h3 class="p-sec">色は、でき方で分けている</h3><p class="kinds">${kinds.map(kind).join('')}</p>` : ''}
      <p class="note"><b>使いかた</b>上の帯か、図の中の地形を押すと、そこだけが光る。赤シートにすると、図の中の名前も隠れる。</p>`;
  };
  function unitPanel(c) {
    const u = U[c], g = groupOf(c), r = REL[c], near = U[r].scene === scene, pl = placesOf([c]);
    return `${groupUp(g, U[g.codes[0]].color)}<div class="lf-head" style="${zs(u.color)}"><h2>${full(c)}</h2><p>${g.codes.length > 1 ? g.name + '　' : ''}${K[u.kind] ? K[u.kind].name + '地形' : ''}</p></div>
      <div class="p-body"><p class="p-catch">${u.catch}</p><p class="p-rule">${fmt(u.rule)}</p>
      <dl>${ROWS.map(([k, n]) => `<dt>${n}</dt><dd>${fmt(u[k])}</dd>`).join('')}<dt>代表例</dt><dd>${fmt(u.where)}</dd></dl>
      <p class="p-trap"><b>間違えやすい点</b>${fmt(u.trap)}</p>
      <div class="p-btns">${u.at[2] == null ? `<button type="button" class="btn" data-flat>${flat ? '立体で見る' : '地形図で見る'}</button>` : ''}${near ? `<button type="button" class="btn" data-with="${r}">${U[r].name}を見る</button>` : `<a class="btn" href="#${U[r].scene}/${r}">${U[r].name}を見る</a>`}</div></div>
      ${pl.length ? `<h3 class="p-sec" style="padding-top:0">世界地図で見る場所</h3><ul class="pl" style="padding-bottom:26px">${pl.map(p => `<li><button type="button" data-id="${p.id}"><b>${p.n}</b><small>${p.c}</small></button></li>`).join('')}</ul>` : ''}`;
  }
  const compareRows = codes => `<div class="cmp wd" style="padding-top:0">${[['rule', '決め手']].concat(ROWS, [['where', '代表例']]).map(([k, n], i) => `<h3>${n}${i ? '' : PICK_NOTE}</h3><ul>${codes.map(c => pickRow(c, tag(c), fmt(U[c][k]), !i)).join('')}</ul>`).join('')}</div>`;
  const groupPanel = g => `<div class="lf-head" style="${zs(U[g.codes[0]].color)}"><h2>${g.name}</h2><p>${g.codes.map(c => U[c].name).join('、')}</p></div><div class="p-body" style="padding-bottom:4px"><p class="p-rule">${fmt(g.rule)}</p></div>${compareRows(g.codes)}`;
  const comparePanel = () => `<div class="p-intro"><h2>${sel.length > 3 ? sel.length + 'つをくらべる' : sel.map(c => U[c].name).join(' と ')}</h2></div>${compareRows(sel)}`;
  const toPanel = () => { if (innerWidth <= 1080) panel.scrollIntoView({ block: 'start' }); };      // 解説が地図の下にある画面では、解説の先頭を見せる
  function openTour(i) {
    tour = T.tours[i]; if (!!tour.map !== flat) setFlat(!!tour.map, true); pick(tour.codes, true);
    if (tour.level != null) setLevel(tour.level);
  }
  panel.addEventListener('click', e => {
    const at = k => { const x = e.target.closest(`[data-${k}]`); return x ? x.dataset[k] : null; }; let v;
    if ((v = at('grp')) != null) { pick(G.find(g => g.id === v).codes); toPanel(); }
    if ((v = at('pick')) != null) { pick([v]); toPanel(); }
    if ((v = at('tour')) != null) {
      openTour(+v);
    }
    if (at('flat') != null) { setFlat(!flat); toStage(); }
    if ((v = at('with')) != null) { pick(v.split('+')); toStage(); }
    if ((v = at('id')) != null) focusPlace(v, true);
    if (at('home') != null) { if (flat) setFlat(false, true); pick([]); setLevel(S[scene].level || 0); }
  });

  /* ==== 一覧表 ==== */
  function renderList() {
    const cols = [['rule', '決め手'], ['how', 'でき方'], ['look', '形と地形図での見え方'], ['use', '人のくらし'], ['where', '代表例']], ws = ['172px', '17%', '21%', '20%', '17%', 'auto'];
    $('#list').innerHTML = `<h2>小地形の一覧</h2><p class="lead">赤シートで赤い語が隠れ、押すと1つずつ出る。左の名前を押すと図で開く。</p>` + KEYS.map(k => `<h3>${S[k].title}</h3><div class="box list lf-t tr-t"><table>
      <colgroup>${ws.map(w => `<col style="width:${w}">`).join('')}</colgroup><thead><tr><th>地形</th>${cols.map(c => `<th>${c[1]}</th>`).join('')}</tr></thead>
      <tbody>${G.filter(g => g.scene === k).map(g => `<tr class="g"><th colspan="6">${g.name}<span class="g-rule">${fmt(g.rule)}</span></th></tr>` + g.codes.map(c => `<tr><th scope="row"><button type="button" data-open="${c}" style="${zs(U[c].color)}"><span class="nm">${full(c)}</span></button></th>${cols.map(([f]) => `<td>${fmt(U[c][f])}</td>`).join('')}</tr>`).join('')).join('')}</tbody></table></div>`).join('');
    dressKeys($('#list'));
    $('#list').onclick = e => { const b = e.target.closest('[data-open]'); if (b) location.hash = '#' + U[b.dataset.open].scene + '/' + b.dataset.open; };
  }

  /* ==== クイズ ==== */
  let Qz = null, QR = null; const N = 10, LIT = '#e8620e', litColors = Object.fromEntries(CODES.map(c => [c, LIT]));
  /* 文字を消しても見分けられる「でき方」の図だけを使う */
  const PICS = [['vu', 0, 'vvalley'], ['fan', 0, 'fanmid', ['swamp', 'delta', 'terrace']], ['flood', 0, 'levee', ['fanend', 'delta', 'upland']], ['meander', 2, 'oxbow'], ['delta', 0, 'delta'], ['delta', 1, 'delta'], ['terrace', 2, 'terrace'], ['drown', 0, 'ria'], ['drown', 2, 'estuary'], ['drift', 0, 'spit'], ['drift', 1, 'bar', ['spit', 'tombolo', 'dune']], ['drift', 2, 'tombolo'], ['dune', 0, 'dune'], ['atoll', 0, 'fringing'], ['atoll', 1, 'barrier'], ['atoll', 2, 'atoll'], ['fjord', 2, 'fjord'], ['doline', 0, 'doline'], ['doline', 2, 'polje'], ['tower', 1, 'karren'], ['tower', 2, 'tower'], ['cave', 2, 'cave']];
  const nm = c => T.answers[c] || U[c].name, ansOf = p => p.q || p.k, codesOf = c => c === 'fan' ? ['fantop', 'fanmid', 'fanend'] : c === 'flood' ? ['levee', 'swamp', 'oxbow'] : [c];
  const four = (c, ban) => { const s = U[codesOf(c)[0]].scene, o = shuffle(inScene(s).filter(x => !codesOf(c).concat(ban || []).includes(x))).slice(0, 3); return shuffle(o.concat(c)); };
  function startQuiz() {
    const used = new Set(), take = (list, n) => { const out = []; for (const c of shuffle(list)) { if (out.length === n) break; if (!used.has(c)) { used.add(c); out.push(c); } } return out; };
    const pic = shuffle(PICS)[0]; used.add(pic[2]);
    const pl = []; for (const p of shuffle(T.places.filter(p => p.quiz !== 0))) { const cs = codesOf(ansOf(p)); if (pl.length < 2 && !cs.some(c => used.has(c))) { pl.push(p); cs.forEach(c => used.add(c)); } }
    const flatOk = ['fanmid', 'delta', 'terrace', 'uvalley', 'ria', 'mterrace', 'tombolo', 'bar', 'spit', 'fjord', 'doline', 'uvala', 'polje', 'drumlin', 'oxbow', 'vvalley', 'horn', 'cirque', 'moraine'];
    Qz = { i: 0, res: [], ans: null, qs: shuffle([].concat(
      take(flatOk, 1).map(c => ({ kind: 'flat', c, opts: four(c) })), take(CODES, 2).map(c => ({ kind: 'tap', c })), take(CODES, 2).map(c => ({ kind: 'lit', c, opts: four(c) })), take(CODES, 2).map(c => ({ kind: 'hint', c, opts: four(c) })),
      { kind: 'pic', c: pic[2], f: pic, opts: pic[3] ? shuffle(pic[3].concat(pic[2])) : four(pic[2]) }, pl.map(p => ({ kind: 'place', c: ansOf(p), p, opts: four(ansOf(p), ks(p)) })))) };
    renderQuiz();
  }
  const best = () => +(store.get('chiri-terrain-best') || 0), why = q => q.p ? `${q.p.n}（${q.p.c}）：${q.p.f}。` : U[q.c].catch + '。';
  const link = q => { const cs = codesOf(q.c); return '#' + U[cs[0]].scene + '/' + cs.join('+'); };
  function renderQuiz() {
    const el = $('#quiz'); QR = null;
    if (!Qz) {
      el.innerHTML = `<h2>小地形クイズ</h2><p class="lead">図を押す、光っている地形を当てる、地形図を読む、特徴の文、代表的な場所などから10問。間違えた所は、最後に図へ戻って見直せる。</p>
        <button type="button" class="btn main" data-start>10問はじめる</button>${best() ? `<p class="lead" style="margin-top:14px">これまでの最高　${best()} / ${N}</p>` : ''}`; return;
    }
    if (Qz.i >= N) {
      const ok = Qz.res.filter(Boolean).length, miss = Qz.qs.filter((q, i) => !Qz.res[i]), up = ok > best(); if (up) store.set('chiri-terrain-best', ok);
      el.innerHTML = `<h2>結果</h2><p class="q-score">${ok}<small>/ ${N}問正解${up ? '　最高記録' : ''}</small></p>
        ${miss.length ? `<ul class="q-miss lf">${miss.map(q => `<li><span><b>${q.p ? q.p.n + '：' : ''}${nm(q.c)}</b><br>${q.p ? q.p.f + '。' : why(q)}</span><a class="btn" href="${link(q)}">図で見直す</a></li>`).join('')}</ul>` : '<p class="lead">全問正解。</p>'}
        <button type="button" class="btn main" data-start>もう一度</button>`; return;
    }
    const q = Qz.qs[Qz.i], a = Qz.ans, done = a != null, right = a === q.c, isMap = ['tap', 'lit', 'flat'].includes(q.kind);
    const title = { tap: `${nm(q.c)}を図の中で押す`, lit: '光っている地形はどれ？', flat: '地形図で光っている地形はどれ？', hint: 'この特徴に合うのはどれ？', pic: 'この図が表す地形はどれ？', place: `${q.p && q.p.n}（${q.p && q.p.c}）の地形はどれ？` }[q.kind];
    const pic = q.kind === 'pic' ? stepSvg(q.f[0], q.f[1]) : '';
    el.innerHTML = `<div class="q-bar" role="img" aria-label="${N}問中${Qz.i + 1}問目">${Qz.qs.map((_, i) => `<i class="${i < Qz.res.length ? (Qz.res[i] ? 'o' : 'x') : i === Qz.i ? 'now' : ''}"></i>`).join('')}</div>
      <div class="box q-card"><h3><small>${Qz.i + 1} / ${N}</small>${title}</h3>
      ${isMap ? '<div class="q-map tr-q" id="q-map"><p class="tr-wait">図をつくっています</p></div><p class="q-tip">図は横に動かせる</p>' : q.kind === 'hint' ? `<p class="q-hint">${U[q.c].hint}</p>` : q.kind === 'pic' ? `<div class="q-sec${done ? '' : ' secret'}">${done ? pic : pic.replace(/aria-label="[^"]*"/, 'aria-label="地形の断面図か平面図"')}</div>` : '<div class="q-map" id="q-map"></div>'}
      ${q.kind === 'tap' ? '' : `<div class="q-opts txt">${q.opts.map(c => `<button type="button" class="opt${done && c === q.c ? ' good' : done && c === a ? ' bad' : ''}" data-ans="${c}"${done ? ' disabled' : ''}>${nm(c)}</button>`).join('')}</div>`}
      <div aria-live="polite">${done ? `<div class="q-next"><p class="say" style="margin:0"><b class="${right ? 'o' : 'x'}">${right ? '正解' : '不正解'}</b>　${right ? '' : (q.kind === 'tap' ? `押した所は${nm(a)}。` : `正しくは${nm(q.c)}。`)}${why(q)}</p><button type="button" class="btn main" data-next style="flex:none">${Qz.i + 1 < N ? '次へ' : '結果を見る'}</button></div>` : ''}</div></div>`;
    if (isMap) {
      const box = $('#q-map'), k = U[q.c].scene, at = Qz.i;
      const make = () => {
        if (!box.isConnected || !Qz || Qz.i !== at) return;
        const s = window.RELIEF_SCENES[k](); ready.add(k); box.textContent = '';
        QR = new Relief(box, { scene: s, colors: litColors, level: S[k].level || 0, map: q.kind === 'flat', active: q.kind === 'tap' && !done ? null : [q.c], want: q.kind === 'tap' ? q.c : null, interactive: q.kind === 'tap' && !done, onPick: c => { if (Qz && Qz.i === at && Qz.ans == null && c) answer(c); } });
        const tags = labelsOf(k).filter(m => done && (m.code === q.c || (q.kind === 'tap' && m.code === a))); QR.setLabels(tags); $$('.key', box).forEach(x => x.classList.replace('key', 'nm'));
        if (box.scrollWidth > box.clientWidth + 4 && (q.kind !== 'tap' || done)) box.scrollLeft = U[q.c].at[0] / 210 * box.scrollWidth - box.clientWidth / 2;
      };
      if (ready.has(k)) make(); else setTimeout(make, 40);
    } else if (q.kind === 'place') {
      const m = new GeoMap($('#q-map'), { colors: {}, muted: '#7d939d', center: [q.p.lon, q.p.lat], zoom: jp(q.p) ? 4 : 1.6 });
      m.show('grid', false); m.show('border', true); m.setMarkers([{ id: q.p.id, lon: q.p.lon, lat: q.p.lat, label: q.p.n, color: LIT }]);
    }
    if (done) { const n = $('[data-next]', el); n.focus({ preventScroll: true }); if (n.getBoundingClientRect().bottom > innerHeight) n.scrollIntoView({ block: 'end', behavior: smooth() }); }
  }
  function answer(c) { Qz.ans = c; Qz.res.push(c === Qz.qs[Qz.i].c); renderQuiz(); }
  $('#quiz').addEventListener('click', e => {
    if (e.target.closest('[data-start]')) startQuiz();
    const a = e.target.closest('[data-ans]'); if (a && !a.disabled) answer(a.dataset.ans);
    if (e.target.closest('[data-next]')) { Qz.i++; Qz.ans = null; renderQuiz(); }
  });

  /* ==== 画面の切り替え（番地がなければ河川。#start、#river/levee+swamp、#list、#quiz） ==== */
  let listed = false, started = false;
  function route() {
    const [v, arg] = location.hash.slice(1).split('/'), onMap = !['start', 'list', 'quiz'].includes(v), name = onMap ? (S[v] ? v : 'river') : v;
    $$('.view').forEach(x => x.classList.toggle('on', x.id === 'v-' + (onMap ? 'map' : name)));
    $$('.tabs a').forEach(a => { if (a.hash === '#' + name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    const cur = $('.tabs [aria-current]'); if (cur && cur.parentNode.scrollWidth > cur.parentNode.clientWidth) cur.scrollIntoView({ block: 'nearest', inline: 'center' });
    window.scrollTo(0, 0);
    if (onMap) {
      const codes = (arg || '').split('+').filter(c => U[c] && U[c].scene === name), fresh = scene !== name;
      if (fresh) { scene = name; tour = null; sel = []; level = S[name].level || 0; drawLegend(); }
      if (clean && !fresh) { flat = false; if (R) R.setMap(false, true); if (S[name].slider) { level = S[name].level || 0; if (R) R.setLevel(level); } }
      if (fresh || arg || clean) tour = null;
      if (fresh || arg || clean) sel = inScene(name).filter(c => codes.includes(c));
      if (flat && sel.length && sel.every(c => U[c].at[2] != null)) flat = false;
      syncBar(); if (fresh) showScene(); render(); if (goTour != null) openTour(+goTour);
      goTour = null; clean = false;
    }
    if (name === 'start' && !started) { renderStart(); started = true; }
    if (name === 'list' && !listed) { renderList(); listed = true; }
    if (name === 'quiz') renderQuiz();
  }
  addEventListener('hashchange', route);
  route();
})();
