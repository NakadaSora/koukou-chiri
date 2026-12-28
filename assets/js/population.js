/* 人口と都市のページ */
(function () {
  'use strict';
  const { $, $$, fmt, inkOn, latlon, sign, shuffle, store, dressKeys, tourList, panelTop, showFig, covered, startSheet, litUp, AT } = window.CHIRI;
  const D = window.POPU, S = window.POPS.s, W = window.COUNTRIES, N = W.names, C = window.CITIES, PY = window.PYRAMID, fig = window.popFig, Town = window.Town;
  const T = D.types, I = D.ind, Z = D.zones, SC = D.scenes, K = D.kinds, NOW = 2025, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const INDS = D.indGroups.flatMap(g => g.codes), KINDS = D.kindGroups.flatMap(g => g.codes), zs = h => `--z:${h};--zi:${inkOn(h)}`, SHORT = { HK: 'ホンコン', MO: 'マカオ' }, nm = c => SHORT[c] || N[c] || c;
  const typeKey = Object.fromEntries(D.typeOrder.filter(k => T[k].t).map(k => [T[k].t, k])), typeOf = (k, y) => T[typeKey[PY.typeOf(k, y)]];
  const LANDS = Object.keys(S).filter(k => k !== 'WORLD' && N[k]);

  /* ==== 値と色 ==== */
  const NONE = '#2e4a59', LOW = '#4f6b7a';
  const RAMP = { amber: [LOW, '#a07f48', '#cf9531', '#f3bb3a', '#ffeaa0'], pink: [LOW, '#99708f', '#c573ae', '#f294ca', '#ffd6ee'], green: [LOW, '#5f8f74', '#6fb58c', '#8fdcab', '#d2ffdc'], nat: ['#5b8ff0', '#86714a', '#cf9531', '#f3bb3a', '#ffeaa0'], mig: ['#78a8ff', '#4f74b8', '#6e6e73', '#b36a3c', '#ff9350'] };
  const BAR = { amber: '#d9992c', pink: '#d768b0', green: '#4aa873', nat: '#d9992c', mig: '#e07a3c' };
  const val = (i, k, y) => i === 'inc' ? PY.val(k, 'b', y) - PY.val(k, 'd', y) : i === 'urb' ? PY.val(k, 'u', Math.min(y, 2050)) : PY.val(k, i, y);
  const people = v => v >= 1e5 ? (v / 1e5).toFixed(v >= 1e6 ? 1 : 2) + '億人' : v >= 1e3 ? Math.round(v / 10).toLocaleString() + '万人' : (v / 10).toFixed(1) + '万人';       // v は千人
  const show = (i, v) => i === 'p' ? people(v) : i === 'n' ? (v < 10 ? v.toFixed(1) : Math.round(v).toLocaleString()) : sign(v.toFixed(i === 'urb' ? 0 : I[i].dig)) + (i === 'urb' ? '%' : I[i].unit);
  const binsOf = i => i === 'urb' ? [30, 50, 70, 85] : i === 'p' ? I.p.bins.map(v => v * 1000) : I[i].bins, rampOf = i => i === 'urb' ? 'amber' : I[i].ramp;
  const colorOf = (i, v) => { let q = 0; binsOf(i).forEach((b, n) => { if (v >= b) q = n + 1; }); return RAMP[rampOf(i)][q]; };
  const keyText = i => { const u = i === 'p' ? ['1000万人〜', '5000万人〜', '1億人〜', '5億人〜'] : binsOf(i).map(b => sign(b) + '〜'); return [(i === 'p' ? '1000万人' : sign(binsOf(i)[0])) + '未満'].concat(u); };

  /* ==== まずこの6つ ==== */
  /* 上から読むだけの1枚。文は population-content.js の first、形は common.js の startSheet。図と地図は動かせない小さなもの */
  let started = false, goTour = null, fresh = false;      // 入口から開くとき。見どころの番号と、前に選んだものを消すかどうか
  const base = () => { const c = {}; Object.keys(W.rings).forEach(k => { c[k] = NONE; }); return c; };
  function renderStart() {
    const F = D.first, key = i => `<div class="map-key low"><span class="cap">${I[i].key}</span>${keyText(i).map((s, n) => `<span><i class="sq" style="--z:${RAMP[rampOf(i)][n]}"></i>${s}</span>`).join('')}</div>`;
    startSheet($('#start'), {
      pic: '図', lead: `人口の指標、都市の種類と用語は、どれも「増える、移る、集まる」のどれかの話。1つずつ覚える前に、そのしくみを${F.length}つだけ見ておく。`,
      items: F.map(t => ({
        title: t.title, text: t.text, world: t.map === 'ind', over: t.map === 'ind' ? key(t.ind) : '', lit: t.map === 'town' ? t.labels.map(c => ({ id: c, name: zname(t.scene, c), color: Z[c].color })) : null,
        rows: t.rows.map(([href, name, text], _, all) => { const col = h => { const [, a, b] = h.split('/'); return b ? Z[b].color : T[a] ? T[a].color : ''; }, c = all.every(r => col(r[0])) && col(href); return c ? { href, cls: 'st-c', mark: `<i style="--z:${c}"></i>`, name, text } : { href, cls: 'st-only', name, text }; }),
        go: { href: t.go[0], text: t.go[1], attr: ` data-go="${t.go[2]}"` },
        why: t.why && Object.assign({}, t.why, { fig: `<div class="st-figs">${t.why.figs.map(k => `<figure><figcaption>${fig.title(k)}</figcaption>${fig(k)}</figure>`).join('')}</div>` })
      })),
      end: '人口の指標は「世界の人口」に、国ごとの形は「人口ピラミッド」に、地区と都市問題、村落の形は「都市と村落」に、大都市と都市の種類は「世界の都市」にある。', next: ['#pyr', '人口ピラミッドをひらく']
    });
    $('#start').addEventListener('click', e => { const l = e.target.closest('a'); if (!l) return; goTour = l.dataset.go || null; fresh = true; });
    $$('.st-map').forEach((el, i) => {
      const t = F[i];
      if (t.map === 'pyr') { el.classList.add('st-pyr'); el.innerHTML = t.lands.map(([k, s]) => `<figure><b class="key">${T[s].name}</b>${PY.svg(PY.get(k, NOW), { max: 9, label: `${nm(k)}の${NOW}年の人口ピラミッド` })}<figcaption>${nm(k)}<small>${NOW}年</small></figcaption></figure>`).join(''); dressKeys(el); return; }
      if (t.map === 'town') {
        const w = new Town(el, { colors: Object.fromEntries(Object.entries(Z).map(([k, v]) => [k, v.color])), interactive: false }), sc = SC[t.scene];
        w.setScene(t.scene, t.t); w.setLabels(t.labels.map(c => ({ code: c, text: zname(t.scene, c), i: sc.at[c][0], j: sc.at[c][1], left: (sc.left || []).includes(c) }))); $$('.tw', el).forEach(b => { b.tabIndex = -1; }); dressKeys(el); litUp(el, { light: id => w.setActive(id ? [id] : []), hit: e => { const c = w.hitAt(e); return t.labels.includes(c) ? c : null; } }); return;
      }
      const c = base(), on = LANDS.filter(k => { const v = val(t.ind, k, NOW); if (v != null) c[k] = colorOf(t.ind, v); return v != null; }), m = new GeoMap(el, { interactive: false, tint: 0, zones: W, colors: c, active: on, muted: NONE, center: [155, 10], zoom: 1, avoid: () => covered(el) });
      m.show('grid', false); m.show('border', true); m.show('motion', true); if (t.flows) m.setFlows(D.flows.map(f => Object.assign({ color: '#ffffff' }, f)));
      m.setMotion([], t.names.map(k => ({ lon: AT[k][0], lat: AT[k][1], text: `${us(nm(k))} ${show(t.ind, val(t.ind, k, NOW))}`, dodge: true })));
    });
  }

  /* ==== 状態 ==== */
  let mode = 'pyr', map, town, tour = null, year = NOW, cyear = NOW;
  let pk = null, type = null, ghost = '';                       // ピラミッド：国、型、重ねる線
  let ind = null, land = null;                                  // 世界の人口：指標、国
  let scene = 'jp', zone = [], era = 0, opened = false;          // 都市と村落：種類、地区、時代
  let kind = null, focus = null;                                // 世界の都市：種類、場所
  const layers = { names: true, flows: false, border: true };
  const legend = $('#legend'), panel = $('#panel'), strip = $('#strip'), pst = $('#pst'), slider = $('#tm-in');
  const curInd = () => ind || 'inc', curKind = () => kind || 'size', curLand = () => pk || 'JP';
  const yearNow = () => mode === 'mega' ? cyear : year, mark = h => { if (location.hash !== h) history.replaceState(null, '', h); };

  /* ==== 選ぶ帯 ==== */
  function drawLegend() {
    legend.className = 'legend po';
    const grp = (L, attr, name) => L.map(g => `<div class="cg" style="--g:${g.codes.length}"><span>${g.name}</span>${g.codes.map(c => `<button type="button" class="cb" data-${attr}="${c}">${name(c)}</button>`).join('')}</div>`).join('');
    if (mode === 'pyr') {
      const inBand = D.picks.flatMap(g => g.codes), rest = PY.lands.filter(k => N[k] && !inBand.includes(k)).sort((a, b) => nm(a).localeCompare(nm(b), 'ja'));
      legend.innerHTML = grp([{ name: '形の型', codes: D.typeOrder }], 'type', c => T[c].name) + grp(D.picks, 'land', c => nm(c).replace('アメリカ合衆国', 'アメリカ').replace('アラブ首長国連邦', 'UAE').replace('コンゴ民主共和国', 'コンゴ民主')) + `<select id="more" aria-label="ほかの国を選ぶ"><option value="">ほかの国</option><option value="WORLD">世界全体</option>${rest.map(k => `<option value="${k}">${nm(k)}</option>`).join('')}</select>`;
      $('#more').onchange = e => { if (e.target.value) pickLand(e.target.value); };
    } else if (mode === 'pop') legend.innerHTML = grp(D.indGroups, 'ind', c => I[c].name);
    else if (mode === 'city') { const L = {}; D.sceneOrder.forEach(k => (L[SC[k].group] = L[SC[k].group] || []).push(k)); legend.innerHTML = grp(Object.entries(L).map(([name, codes]) => ({ name, codes })), 'scene', c => SC[c].name); }
    else legend.innerHTML = grp(D.kindGroups, 'kind', c => K[c].name);
  }
  legend.addEventListener('click', e => {
    const at = k => { const x = e.target.closest(`[data-${k}]`); return x ? x.dataset[k] : null; }; let v;
    if ((v = at('type'))) pickType(type === v ? null : v);
    if ((v = at('land'))) pickLand(pk === v && !tour ? null : v);
    if ((v = at('ind'))) pickInd(ind === v && !land && !tour ? null : v);
    if ((v = at('scene'))) { if (scene === v && opened && !zone.length && !tour) toFirst(); else pickScene(v); }
    if ((v = at('kind'))) pickKind(kind === v && !tour ? null : v);
  });

  /* ---- 選ぶ ---- */
  function pickType(t) { type = t; pk = null; tour = null; ghost = ''; mark('#pyr' + (t ? '/' + t : '')); render(); }
  function pickLand(k, y) { type = null; pk = k; tour = null; if (y) year = y; if (ghost === (k || 'JP')) ghost = ''; mark('#pyr' + (k ? '/' + k : '')); render(); }
  function pickInd(i) { ind = i; land = null; tour = null; map.reset(); layers.flows = i === 'm'; mark('#pop' + (i ? '/' + i : '')); render(); }
  function pickPopLand(k) { land = k; tour = null; map.reset(); mark('#pop' + (k ? '/' + k : ind ? '/' + ind : '')); render(); }
  function pickScene(k, z) { scene = k; zone = z || []; tour = null; if (k !== 'jp') stop(); mark('#city/' + k + (zone.length === 1 ? '/' + zone[0] : '')); opened = true; render(); }
  function toFirst() { scene = 'jp'; opened = false; zone = []; tour = null; mark('#city'); render(); }      // 都市と村落の、選ぶ前
  function pickZone(c) { zone = zone.length === 1 && zone[0] === c ? [] : [c]; tour = null; opened = true; mark('#city/' + scene + (zone.length ? '/' + zone[0] : '')); render(); }
  function pickKind(k) { kind = k; focus = null; tour = null; if (k === 'urb' && cyear < 1950) cyear = 1950; if (k !== 'urb') cyear = Math.max(1975, cyear); mark('#mega' + (k ? '/' + k : '')); render(); map.view(null); }

  /* ==== 年・時代のつまみ ==== */
  let raf = 0;
  const range = () => mode === 'city' ? [0, 3] : mode === 'mega' ? (curKind() === 'urb' ? [1950, 2050] : [1975, 2050]) : [1950, 2100];
  const timed = () => mode === 'pyr' ? !type : mode === 'pop' ? true : mode === 'city' ? scene === 'jp' : curKind() === 'size' || curKind() === 'urb';
  function drawTime() {
    $('#time').hidden = !timed(); if (!timed()) return;
    const [a, b] = range(), city = mode === 'city', L = city ? SC.jp.slider.map((s, i) => [i, s]) : (b - a > 110 ? innerWidth < 760 ? [1950, 2000, 2050, 2100] : [1950, 1975, 2000, 2025, 2050, 2075, 2100] : a === 1975 ? [1975, 2000, 2025, 2050] : [1950, 1975, 2000, 2025, 2050]).map(y => [y, y]);
    slider.min = a; slider.max = b; slider.step = city ? .01 : 1; $('#tm-name').textContent = city ? '時代' : '年';
    $('#tm-ticks').innerHTML = L.map(([v, s]) => `<i style="left:${100 * (v - a) / (b - a)}%">${city && innerWidth < 760 ? String(s).replace('ころ', '') : s}</i>`).join('');
    $('#tm-now').textContent = city ? '今へ' : NOW + '年へ'; moved();
  }
  function moved() {
    const city = mode === 'city', v = city ? era : yearNow(); slider.value = v;
    $('#tm-out').innerHTML = city ? SC.jp.slider[Math.round(era)] : `${v}年<small>${v < 2024 ? '推計' : '予測'}</small>`; slider.setAttribute('aria-valuetext', city ? SC.jp.slider[Math.round(era)] : v + '年');
    $('#tm-cap').hidden = !city; if (city) { const h = fmt(SC.jp.stage[Math.round(era)]), el = $('#tm-cap'); if (el.dataset.t !== String(Math.round(era))) { el.dataset.t = Math.round(era); el.innerHTML = h; dressKeys(el); } }
  }
  /* つまみが動いたとき。ページ全体は作り直さず、図と数字だけを変える */
  function setTime(v) {
    if (mode === 'city') { era = v; town.setTime(v); drawGraph(); moved(); return; }
    v = Math.round(v); if (v === yearNow()) return; if (mode === 'mega') cyear = v; else year = v;
    moved(); if (mode === 'pyr') { drawPyr(); minis(); } else { paint(true); marks(); if (mode === 'pop' && land) landNums(); } bandNums();
  }
  function stop() { cancelAnimationFrame(raf); raf = 0; $('#play').classList.remove('on'); $('#play').setAttribute('aria-label', '動かす'); }
  function run(from, to) {
    stop(); if (from !== to) setTime(from); if (calm) { setTime(to); return; }
    const per = mode === 'city' ? .5 : 15, D0 = Math.max(500, Math.abs(to - from) / per * 1000), t0 = performance.now(); $('#play').classList.add('on'); $('#play').setAttribute('aria-label', '止める');
    const go = now => { const q = Math.min(1, Math.max(0, now - t0) / D0); setTime(from + (to - from) * q); if (q < 1) raf = requestAnimationFrame(go); else stop(); }; raf = requestAnimationFrame(go);
  }
  $('#play').onclick = () => { if (raf) return stop(); const [a, b] = range(), v = mode === 'city' ? era : yearNow(); run(v >= b ? a : v, b); };
  slider.addEventListener('input', () => { stop(); setTime(+slider.value); });
  $('#tm-now').onclick = () => { const v = mode === 'city' ? era : yearNow(); run(v, mode === 'city' ? 3 : NOW); };

  /* ==== 人口ピラミッド ==== */
  const maxOf = {};
  /* 横の目もりは、その国でいちばん長い棒に合わせて、年を動かしても変えない */
  function scale(k) { if (!maxOf[k]) { let m = 0; for (let y = 1950; y <= 2100; y += 5) { const d = PY.get(k, y); m = Math.max(m, ...d.m, ...d.f); } maxOf[k] = Math.ceil(m + .15); } return maxOf[k]; }
  const ageSum = (d, a, b) => { let s = 0; for (let i = a; i < b; i++) s += d.m[i] + d.f[i]; return s; };
  const ages = d => { const y = ageSum(d, 0, 3), o = ageSum(d, 13, 21); return [['young', '年少人口', y], ['work', '生産年齢人口', 100 - y - o], ['old', '老年人口', o]]; };
  const colorKey = (line) => `<div class="ps-k">${[['young', '年少人口（〜14歳）'], ['work', '生産年齢人口（15〜64歳）'], ['old', '老年人口（65歳〜）']].map(([k, s]) => `<span><i style="--z:${PY.COL[k]}"></i>${s}</span>`).join('')}${line ? `<span><i class="ol"></i>${line}</span>` : ''}</div>`;
  const ghostOf = k => { const y0 = { 1950: 1950, 2025: NOW }[ghost]; return !ghost || ghost === k ? null : y0 ? [PY.get(k, y0), `${y0}年の${k === 'WORLD' ? '世界' : nm(k)}`] : [PY.get(ghost, year), `${year}年の${ghost === 'WORLD' ? '世界' : nm(ghost)}`]; };
  function drawPyr() {
    if (type) {
      const x = T[type];
      pst.innerHTML = `<div class="ps-l">${PY.svg(PY.shape(type), { big: true, max: type === 'fuji' ? 9 : type === 'star' ? 6 : 5, plain: true, label: x.name + 'の人口ピラミッド' })}${colorKey()}</div><div class="ps-r"><h2>${x.name}<small>模式図</small></h2><p class="ps-type" style="${zs(x.color)}">${x.look}</p><p class="ps-say">${fmt(x.why)}</p>
        ${x.ex.length ? `<h3>この形の国。押すと、本物の形が見られる</h3><div class="ps-g">${x.ex.map(([k, y]) => `<button type="button" data-ex="${k}/${y}">${nm(k)} ${y}年</button>`).join('')}</div>` : '<p class="ps-say">国の中の一部の地域に見られる形なので、国の統計には出てこない。</p>'}</div>`; dressKeys(pst); return;
    }
    const k = curLand(), d = PY.get(k, year), g = ghostOf(k), x = typeOf(k, year), name = k === 'WORLD' ? '世界' : nm(k), w = Math.max(scale(k), g ? (ghost === '1950' || ghost === '2025' ? 0 : scale(ghost)) : 0), alt = ghost && !['1950', '2025', 'WORLD'].includes(ghost) ? [[ghost, nm(ghost)]] : k === 'JP' ? [['FR', 'フランス']] : [['JP', '日本']];
    pst.innerHTML = `<div class="ps-l">${PY.svg(d, { big: true, max: w, ghost: g && g[0], label: `${name}の${year}年の人口ピラミッド` })}${colorKey(g && g[1])}</div>
      <div class="ps-r"><h2>${name}<small>${year}年</small></h2><p class="ps-type" style="${zs(x.color)}">${x === T.star ? '働き手の転入が多い' : x.name}</p>
      <dl class="ps-n">${ages(d).map(([, n, v]) => `<div><dt>${n}</dt><dd>${v.toFixed(1)}<small>%</small></dd></div>`).join('')}</dl>
      <dl class="ps-n">${[['人口', people(PY.val(k, 'p', year)).replace(/(億人|万人)$/, '<small>$1</small>')], ['合計特殊出生率', PY.val(k, 'f', year).toFixed(2)], ['人口密度', show('n', PY.val(k, 'n', year)) + '<small>人/km²</small>']].map(([n, v]) => `<div><dt>${n}</dt><dd>${v}</dd></div>`).join('')}</dl>
      <div class="late"><h3>出生率と死亡率（人口1000人あたり）。緑は増える、赤はへる</h3>${PY.trans(k, year, { h: 190 })}</div>
      <div class="ps-g"><span>重ねる線</span>${[['1950', '1950年'], ['2025', NOW + '年']].concat(k === 'WORLD' ? [] : [['WORLD', '世界']], alt).filter(q => q[0] !== k).map(([v, s]) => `<button type="button" data-ghost="${v}" aria-pressed="${ghost === v}">${s}</button>`).join('')}</div></div>`;
  }
  pst.addEventListener('click', e => {
    const g = e.target.closest('[data-ghost]'), x = e.target.closest('[data-ex]');
    if (g) { ghost = ghost === g.dataset.ghost ? '' : g.dataset.ghost; drawPyr(); const b = $(`[data-ghost="${g.dataset.ghost}"]`, pst); if (b) b.focus({ preventScroll: true }); }
    if (x) { const [k, y] = x.dataset.ex.split('/'); pickLand(k, +y); }
  });

  /* ==== 地図 ==== */
  function initMap() {
    const col = {}; Object.keys(W.rings).forEach(k => { col[k] = NONE; });
    map = new GeoMap($('#stage'), {
      zones: W, colors: col, muted: NONE, tooltip, avoid: () => covered($('#stage')), tint: 0, center: innerWidth < 700 ? [150, 10] : [155, 10],
      onPick: c => { if (c && S[c] && mode === 'pop') pickPopLand(land === c ? null : c); }, onSymbol: s => { if (s.k && s.k !== kind) pickKind(s.k); focusCity(s.id); }, onMarker: id => focusCity(id)
    });
    map.show('motion', true); map.show('grid', false); map.show('border', true);
  }
  const places = k => D.places.filter(p => p.k === k), popAt = (c, y) => { const q = Math.max(0, Math.min(C.n - 1, (y - C.y0) / C.step)), n = Math.min(C.n - 2, q | 0), a = c.v[n], b = c.v[n + 1]; return a == null || b == null ? (q === n + 1 ? b : null) : a + (b - a) * (q - n); };
  const ranked = y => C.list.map(c => [c, popAt(c, y)]).filter(x => x[1] != null).sort((a, b) => b[1] - a[1]), man = v => Math.round(v * 100).toLocaleString() + '万人';       // 都市の人口は百万人
  function paint(quick) {
    const m = mode === 'pop' ? curInd() : curKind(), c = {}, on = []; Object.keys(W.rings).forEach(k => { c[k] = NONE; });
    if (mode === 'pop' || m === 'urb') LANDS.forEach(k => { const v = m === 't' ? 1 : val(m, k, yearNow()); if (v == null) return; c[k] = m === 't' ? typeOf(k, year).color : colorOf(m, v); on.push(k); });
    if (mode === 'pop' && land) c[land] = '#ffd35c'; map.setColors(c); if (quick) return;
    map.setActive(mode === 'pop' && land ? [land] : on.length ? on : ['none']); map.show('border', layers.border);
  }
  const pairs = { inc: ['NG', 'JP', 'IN', 'CN', 'US', 'BR', 'UA', 'ET'], t: ['NG', 'JP', 'IN', 'CN', 'US', 'AE', 'FR', 'BR'], p: ['IN', 'CN', 'US', 'ID', 'PK', 'NG', 'BR', 'JP', 'RU'], n: ['BD', 'IN', 'JP', 'NL', 'MN', 'AU', 'CA', 'EG'], m: ['CA', 'AU', 'PK', 'OM', 'GB', 'ZW'], f: ['NG', 'JP', 'KR', 'IN', 'US', 'FR', 'ET', 'BR'], d: ['BG', 'JP', 'NG', 'AE', 'IN', 'US', 'DE'], urb: ['US', 'BR', 'AR', 'JP', 'CN', 'IN', 'NG', 'ET', 'AU'] };
  const us = s => s.replace('アメリカ合衆国', 'アメリカ').replace('アラブ首長国連邦', 'UAE');
  const cityR = v => Math.sqrt(v) * (innerWidth < 700 ? 2.5 : 4.1);
  function marks() {
    const small = innerWidth < 700; map.setFlows([]); map.setSymbols([]);
    if (mode === 'pop' || curKind() === 'urb') {
      const m = mode === 'pop' ? curInd() : 'urb', L = land && mode === 'pop' ? [land] : (tour && tour.names) || pairs[m] || ['NG', 'JP', 'IN', 'CN', 'US', 'BR', 'FR', 'ET'];
      const txt = k => us(nm(k)) + ' ' + (m === 't' ? typeOf(k, year).name.replace('星型', '転入が多い') : show(m, val(m, k, yearNow())));
      map.setMotion([], (layers.names || (land && mode === 'pop')) ? L.filter(k => AT[k]).slice(0, small ? 7 : 12).map(k => ({ lon: AT[k][0], lat: AT[k][1], text: txt(k), dodge: true })) : []); map.setMarkers([]);
      if (mode === 'pop' && m === 'm' && layers.flows && !land) map.setFlows(D.flows.map(f => Object.assign({ color: '#ffffff' }, f))); return;
    }
    if (curKind() === 'size') {
      const R = ranked(cyear);
      map.setSymbols(R.map(([c, v]) => ({ id: c.id, lon: c.lo, lat: c.la, r: cityR(v), color: focus === c.id ? '#ffffff' : v >= 10 ? '#ffc53d' : '#7fb8d8', dim: false, name: c.n, info: `${nm(c.k)}　${man(v)}`, quiet: true })).reverse());
      map.setMotion([], (layers.names ? R.slice(0, small ? 6 : 12) : []).concat(R.filter(x => x[0].id === focus)).filter((x, i, a) => a.findIndex(y => y[0] === x[0]) === i).map(([c, v]) => ({ lon: c.lo, lat: c.la, text: `${c.n} ${man(v).replace('人', '')}`, dodge: true }))); map.setMarkers([]); return;
    }
    const L = places(curKind()); map.setMotion([], []); map.setFlows(L.filter(p => p.path).map(p => ({ path: p.path, color: '#ffc53d', dim: !!focus && focus !== p.id })));
    map.setMarkers(L.map(p => ({ id: p.id, lon: p.lon, lat: p.lat, label: p.n, color: focus === p.id ? '#ffc53d' : '#ffffff' })));
  }
  function tooltip(c, p, l) {
    if (mode === 'mega' && curKind() !== 'urb') return '';
    if (!S[c]) return `<b>${nm(c)}</b><small>統計なし</small>`; const m = mode === 'pop' ? curInd() : 'urb';
    return `<b>${nm(c)}</b><small>${m === 't' ? (typeOf(c, year) === T.star ? '働き手の転入が多い' : typeOf(c, year).name) : `${m === 'urb' ? '都市人口率' : I[m].name === '人の移動' ? '社会増加率' : I[m].name}　${show(m, val(m, c, yearNow()))}${m === 'n' ? '人/km²' : ''}`}</small>`;
  }
  function drawKey() {
    const k = [], sq = (c, t) => k.push(`<span><i class="sq" style="--z:${c}"></i>${t}</span>`), cap = t => k.push(`<span class="cap">${t}</span>`), m = mode === 'pop' ? curInd() : curKind();
    if (mode === 'pop' && m === 't') { cap('ピラミッドの型'); ['fuji', 'bell', 'pot', 'star'].forEach(t => sq(T[t].color, t === 'star' ? '働き手の転入が多い' : T[t].name)); }
    else if (mode === 'pop' || m === 'urb') { cap(m === 'urb' ? '都市人口率（%）' : I[m].key); keyText(m).forEach((s, i) => sq(RAMP[rampOf(m)][i], s)); }
    else if (m === 'size') { cap('円の大きさは人口'); sq('#ffc53d', '1000万人以上'); sq('#7fb8d8', '1000万人未満'); }
    $('#key').hidden = !k.length; $('#key').innerHTML = k.join('');
    const vis = { names: mode === 'pop' ? !land : ['size', 'urb'].includes(m), flows: mode === 'pop' && m === 'm' && !land, border: true };
    $('[data-layer=names]').textContent = mode === 'mega' && m === 'size' ? '都市の名前' : '国の名前';
    Object.keys(vis).forEach(n => { const b = $(`[data-layer=${n}]`); b.hidden = !vis[n]; b.setAttribute('aria-pressed', layers[n]); });
  }
  $('#layers').addEventListener('click', e => { const b = e.target.closest('[data-layer]'); if (!b) return; const n = b.dataset.layer; layers[n] = !layers[n]; b.setAttribute('aria-pressed', layers[n]); if (n === 'border') map.show('border', layers.border); else marks(); });
  $('#zoom').addEventListener('click', e => { const z = e.target.dataset.zoom; if (z) { if (+z) map.zoomBy(+z); else map.view(null); } });
  function focusCity(id, move) {
    const p = D.places.find(x => x.id === id && x.k === curKind()), c = !p && C.list.find(x => x.id === id); if (!p && !c) return;
    focus = id; marks(); $$('.spot').forEach(x => x.classList.toggle('on', x.dataset.id === id));
    const el = $(`.spot[data-id="${id}"]`, strip); if (el) el.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'nearest', inline: 'center' });
    if (move) map.view({ lon: p ? p.lon : c.lo, lat: p ? p.lat : c.la, zoom: p && p.path ? 8 : 4 });
  }

  /* ==== 都市の模型 ==== */
  const VILLAGE = D.sceneOrder.filter(k => SC[k].village), CITY = D.sceneOrder.filter(k => !SC[k].village);
  const zname = (k, c) => (SC[k].names && SC[k].names[c]) || Z[c].name, zonesOf = k => Object.keys(SC[k].at), ztip = c => `<b>${zname(scene, c)}</b><small>${Z[c].catch}</small>`;
  function initTown() { town = new Town($('#town-box'), { colors: Object.fromEntries(Object.entries(Z).map(([k, v]) => [k, v.color])), interactive: true, onPick: c => { if (c) pickZone(c); else if (zone.length) pickZone(zone[0]); }, onLabel: pickZone, tooltip: ztip }); }
  let shownScene = '';
  function drawTown() {
    if (shownScene !== scene) { shownScene = scene; town.setScene(scene, scene === 'jp' ? era : 0); town.setLabels(zonesOf(scene).map(c => ({ code: c, text: zname(scene, c), i: SC[scene].at[c][0], j: SC[scene].at[c][1], left: (SC[scene].left || []).includes(c) }))); const b = $('#town-box'); if (b) b.scrollLeft = (b.scrollWidth - b.clientWidth) / 2; dressKeys($('#town-box')); }
    town.setActive(zone);
    const b = $('#town-box'), l = zone.length === 1 && $(`.tw[data-code="${zone[0]}"]`); if (l && !l.hidden && b.scrollWidth > b.clientWidth) { const r = l.lastChild.getBoundingClientRect(), q = b.getBoundingClientRect(); b.scrollLeft += (r.left + r.right) / 2 - (q.left + q.right) / 2; }     // 狭い画面では、選んだ地区を見える所へ
    $('#graph').hidden = scene !== 'jp'; if (scene === 'jp') drawGraph();
  }
  /* 都心からの距離と、昼・夜の人の多さ（模式図）。時代の間は、なめらかにつなぐ */
  const NIGHT = [[.8, .72, .48, .2, .07, .03, .02, .01, .01], [.6, .76, .78, .56, .3, .14, .06, .03, .02], [.16, .42, .76, .86, .78, .58, .38, .2, .1], [.46, .62, .78, .82, .72, .54, .35, .18, .09]], DAY = [[.92, .72, .42, .18, .07, .03, .02, .01, .01], [.98, .82, .64, .42, .22, .1, .05, .03, .02], [1, .8, .6, .54, .48, .38, .26, .14, .07], [1, .82, .64, .54, .47, .36, .25, .13, .07]];
  function graph(t) {
    const q = Math.min(2, t | 0), f = t - q, mix = A => A[q].map((v, i) => v + (A[q + 1][i] - v) * f), X = i => 14 + i / 8 * 214, Y = v => 92 - v * 78;
    const path = L => { const p = L.map((v, i) => [X(i), Y(v)]); let s = `M${p[0][0]} ${p[0][1].toFixed(1)}`; for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c; s += `C${(b[0] + (c[0] - a[0]) / 6).toFixed(1)} ${(b[1] + (c[1] - a[1]) / 6).toFixed(1)} ${(c[0] - (d[0] - b[0]) / 6).toFixed(1)} ${(c[1] - (d[1] - b[1]) / 6).toFixed(1)} ${c[0]} ${c[1].toFixed(1)}`; } return s; }, n = path(mix(NIGHT));
    return `<svg viewBox="0 0 242 112" role="img" aria-label="都心からの距離と、昼と夜の人の多さ"><path d="${n}L228 92L14 92Z" fill="#3f82e0" opacity=".2"/><path d="${path(mix(DAY))}" fill="none" stroke="#d98a1c" stroke-width="2.4" stroke-dasharray="5 4"/><path d="${n}" fill="none" stroke="#2f6fc8" stroke-width="3"/><path d="M14 10V92H234" fill="none" stroke="#1d1d1f" stroke-width="1.3"/><text x="14" y="107" class="gt">都心</text><text x="232" y="107" class="gt" text-anchor="end">郊外</text><path d="M126 12h18" stroke="#2f6fc8" stroke-width="3"/><text x="149" y="16" class="gt">夜に住む人</text><path d="M126 28h18" stroke="#d98a1c" stroke-width="2.4" stroke-dasharray="5 4"/><text x="149" y="32" class="gt">昼にいる人</text></svg>`;
  }
  const drawGraph = () => { $('#graph').innerHTML = `<h3>人の多さ（模式図）</h3>${graph(era)}`; };

  /* ==== 下の帯 ==== */
  const figCard = k => `<div class="fig wide-f"><h3>${fig.title(k)}</h3>${fig(k)}</div>`, spotCard = p => `<button type="button" class="spot" data-id="${p.id}"><b>${p.n}</b><small>${p.c}</small>${p.f}</button>`;
  const bar = (attr, name, v, max, color, text, cls) => `<button type="button" class="bar${cls || ''}" ${attr}><span>${name}</span><span class="tr"><i style="--v:${Math.max(0, v / max)};--z:${color}"></i><b>${text}</b></span></button>`;
  const MINI = ['NG', 'ET', 'IN', 'BR', 'US', 'FR', 'CN', 'KR', 'JP', 'AE'], big = k => PY.val(k, 'p', NOW) >= 3000;
  function minis() { $$('.mn', strip).forEach(b => { const k = b.dataset.land; $('.im', b).innerHTML = PY.svg(PY.get(k, year), { max: scale(k), label: nm(k) }); $('small', b).textContent = typeOf(k, year) === T.star ? '転入が多い' : typeOf(k, year).name; }); }
  const miniCards = L => L.map(k => `<button type="button" class="mn" data-land="${k}" aria-pressed="${mode === 'pyr' && pk === k}"><span class="im"></span>${us(nm(k))}<small></small></button>`).join('');
  function indBars(m) {
    const y = yearNow(), L = LANDS.filter(k => big(k) && val(m, k, y) != null).map(k => [k, val(m, k, y)]).sort((a, b) => b[1] - a[1]), j = L.findIndex(x => x[0] === 'JP'), c = BAR[rampOf(m)], neg = '#5b8ff0', mx = Math.max(...L.map(x => Math.abs(x[1])));
    const one = ([k, v], t) => bar(`data-land="${k}"`, t || nm(k), Math.abs(v), mx, v < 0 ? neg : c, show(m, v), k === 'JP' ? ' jp' : ''), top = L.slice(0, 7), low = L.slice(-7).reverse(), both = top.concat(low).some(x => x[0] === 'JP');
    return `<div class="bars cr2" id="band"><div class="bars-cols"><div><h4>高い国（${y}年）</h4>${(both ? top : top.slice(0, 6)).map(x => one(x)).join('')}${both ? '' : one(L[j], `日本（${j + 1}位）`)}</div><div><h4>低い国</h4>${low.map(x => one(x)).join('')}</div></div></div>`;
  }
  const cityBars = () => { const ys = [1975, 2025, 2050], mx = ranked(2050)[0][1]; return `<div class="bars cr3"><div class="bars-cols">${ys.map(y => `<div><h4>${y}年${y > 2025 ? '（予測）' : ''}</h4>${ranked(y).slice(0, 8).map(([c, v], i) => bar(`data-id="${c.id}"`, `${i + 1} ${c.n}`, v, mx, v >= 10 ? '#d9992c' : '#5f97b8', man(v).replace('人', ''), c.k === 'JP' ? ' jp' : '')).join('')}</div>`).join('')}</div></div>`; };
  function bandNums() { const b = $('#band'); if (b) b.outerHTML = indBars(mode === 'pop' ? curInd() : 'urb'); }
  const SFIG = { jp: ['rent', 'donut', 'daynight', 'sprawl'], ring: ['models', 'rent'], sector: ['models', 'rent'], multi: ['models', 'rent'], eu: ['greenbelt', 'park'], us: ['slumpos', 'gentri'], dev: ['slumpos', 'pushpull', 'primate'], kai: ['vsite', 'vgather', 'vjp'], ro: ['vjp', 'vsite'], gai: ['vgather', 'vjp'], en: ['vgather', 'vsite'], san: ['vgather', 'vsite'], tship: ['vgather', 'vjp'] };
  function drawStrip() {
    let title, html;
    if (mode === 'pyr') { title = 'ほかの国とくらべる<small>つまみを動かすと、一緒に形が変わる。押すと大きく見られる</small>'; html = miniCards(MINI) + ['stages', 'transition', 'aging'].map(figCard).join(''); }
    else if (mode === 'pop') {
      const m = curInd();
      if (m === 't') { title = '主な国の形<small>押すと、大きなピラミッドで見られる</small>'; html = miniCards(MINI) + figCard('stages'); }
      else { title = `${m === 'm' ? '社会増加率' : I[m].name}の高い国と低い国<small>人口300万人以上の国。押すと、その国の数字</small>`; html = indBars(m) + [...new Set([I[m].fig].concat({ inc: ['transition'], b: ['stages'], d: ['aging'], f: ['transition'], y: ['transition'], o: ['stages'], p: ['transition'], n: [], m: ['natural'] }[m]))].map(figCard).join(''); }
    } else if (mode === 'city') { title = 'しくみを図で見る'; html = [...new Set((tour && tour.fig ? [tour.fig] : []).concat(SFIG[scene]))].map(figCard).join(''); }
    else {
      const k = curKind();
      if (k === 'size') { title = '大都市の順位<small>押すと地図が動く</small>'; html = cityBars() + figCard('urban') + figCard('primate'); }
      else if (k === 'urb') { title = '都市人口率の高い国と低い国<small>人口300万人以上の国</small>'; html = indBars('urb') + figCard('urban'); }
      else { title = `${K[k].full}の代表<small>押すと地図が動く</small>`; html = (K[k].fig ? figCard(K[k].fig) : '') + places(k).map(spotCard).join(''); }
    }
    strip.innerHTML = `<h2>${title}</h2><div class="cards figs-row">${html}</div>`; minis();
  }
  strip.addEventListener('click', e => {
    const s = e.target.closest('[data-id]'), l = e.target.closest('[data-land]');
    if (s) { focusCity(s.dataset.id, true); toMap(); }
    if (l) { if (mode === 'pyr') pickLand(l.dataset.land); else if (mode === 'pop' && curInd() !== 't') pickPopLand(l.dataset.land); else go((mode === 'pop' ? '#pyr/' : '#pop/') + l.dataset.land); toMap(); }
  });

  /* ==== 描く ==== */
  function render() {
    const press = (a, f) => $$(`[data-${a}]`, legend).forEach(b => b.setAttribute('aria-pressed', f(b.dataset[a])));
    if (mode === 'pyr') {
      press('type', t => type === t); press('land', k => !type && pk === k); const s = $('#more'); s.value = pk && [...s.options].some(o => o.value === pk) ? pk : ''; s.classList.toggle('on', !!s.value);
      drawPyr(); panel.innerHTML = tour ? pyrIntro() : type ? typePanel(type) : pk ? landPanel(pk) : pyrIntro();
    } else if (mode === 'pop') { press('ind', i => ind === i && !land); panel.innerHTML = land ? popLand(land) : tour ? popIntro() : ind ? indPanel(ind) : popIntro(); if (land) landNums(); }
    else if (mode === 'city') { press('scene', k => scene === k && opened); drawTown(); panel.innerHTML = tour ? cityIntro() : zone.length ? zonePanel(zone[0]) : opened ? scenePanel(scene) : cityIntro(); }
    else { press('kind', k => kind === k); panel.innerHTML = tour ? megaIntro() : kind ? kindPanel(kind) : megaIntro(); }
    if (mode === 'pop' || mode === 'mega') { paint(); marks(); drawKey(); }
    drawTime(); drawStrip();
    const on = $('[aria-pressed=true]', legend);
    if (on && legend.scrollWidth > legend.clientWidth) { const b = on.getBoundingClientRect(), r = legend.getBoundingClientRect(); if (b.left < r.left + 8 || b.right > r.right - 8) legend.scrollBy({ left: b.left - r.left - r.width / 2 + b.width / 2, behavior: calm ? 'auto' : 'smooth' }); }
    panelTop(!tour && (mode === 'pyr' ? type || pk : mode === 'pop' ? land || ind : mode === 'city' ? opened || zone.length : kind) && ['home', mode === 'mega' ? 'すべて表示' : '見どころの一覧へ']); dressKeys(panel);
  }

  /* ---- 解説 ---- */
  const sec = t => `<h3 class="p-sec">${t}</h3>`, tours = L => tourList(L, tour, tourBody);
  const pFig = k => `<figure class="p-fig" style="margin:0 0 16px">${fig(k)}<figcaption>${fig.title(k)}</figcaption></figure>`, dl = L => `<dl>${L.filter(x => x[1]).map(([a, b]) => `<dt>${a}</dt><dd>${fmt(b)}</dd>`).join('')}</dl>`, trap = t => t ? `<p class="p-trap"><b>間違えやすい点</b>${fmt(t)}</p>` : '';
  const head = (t, s) => `<div class="cr-head"><h2>${t}</h2>${s ? `<p>${s}</p>` : ''}</div>`, lead = (t, s) => `<div class="p-intro"><h2>${t}</h2><p>${s}</p></div>`, back = (s, a) => `<button type="button" class="back" data-${a || 'home'}>${s}</button>`;
  const rowsOf = (L, attr) => `<div class="zl">${L.map(([c, color, a, b]) => `<button type="button" data-${attr}="${c}"${color ? `><i style="--z:${color}"></i>` : ' class="no">'}<span><b>${a}</b>${b}</span></button>`).join('')}</div>`;
  const LIST = () => ({ pyr: D.pyrTours, pop: D.popTours, city: D.cityTours, mega: D.megaTours })[mode];

  const pyrIntro = () => lead('国を選んで、年を動かす', '横の長さは、その年齢の人の割合。下のつまみを動かすと、1950年から2100年までの形が見られる。選ぶ前は、日本の形。') + tours(D.pyrTours) + sec('5つの型') + rowsOf(D.typeOrder.map(k => [k, T[k].color, T[k].name, T[k].catch]), 'type') +
    `<p class="note"><b>読み方</b>${fmt('まず[[すそ]]を見る。広ければ子どもが多い。次に[[20〜40代]]を見る。左右にはりだせば人が入り、くびれていれば人が出ている。')}</p>`;
  const typePanel = k => `${back('型の一覧へ')}<div class="lf-head" style="${zs(T[k].color)};margin-top:12px"><h2>${T[k].name}</h2><p>${T[k].full}ともいう</p></div><div class="p-body"><p class="p-catch">${T[k].catch}</p>${dl([['形', T[k].look], ['この形になる理由', T[k].why], ['見られる所', T[k].where]])}${trap(T[k].trap)}
    ${k === 'star' || k === 'gourd' ? `<div class="p-btns"><button type="button" class="btn" data-type="${k === 'star' ? 'gourd' : 'star'}">${k === 'star' ? T.gourd.name : T.star.name}を見る</button></div>` : pFig('stages')}</div>`;
  function landPanel(k) {
    const x = D.lands[k], t = T[typeKey[PY.typeOf(k, NOW)]], name = k === 'WORLD' ? '世界全体' : nm(k), a = PY.val(k, 'p', 1975), b = PY.val(k, 'p', NOW), c = PY.val(k, 'p', 2075), chg = (p, q) => q >= p ? `${(q / p).toFixed(1)}倍` : `${Math.round((1 - q / p) * 100)}%減`;
    return `${back('国と型の一覧へ')}<div style="height:12px"></div>${head(name, `今（${NOW}年）の形は、${t === T.star ? '働き手の転入が多い形' : t.name}`)}<div class="p-body">${x ? `<p style="margin-bottom:14px">${fmt(x.t)}</p>${x.p ? `<p style="margin-bottom:14px">${fmt(x.p)}</p>` : ''}` : `<p style="margin-bottom:14px">${t === T.star ? '働きざかりの男性が多い。仕事を求めて、よその国から人が来る国に見られる形。' : fmt(t.why)}</p>`}
      <h3 style="font-size:12.5px;color:var(--ink2);margin-bottom:4px">人口の変化</h3><table class="st-n"><tbody>${[[1950], [1975], [2000], [NOW], [2050], [2100]].map(([y]) => `<tr><th scope="row">${y}年${y > NOW ? '（予測）' : ''}</th><td>${people(PY.val(k, 'p', y))}</td></tr>`).join('')}</tbody></table><p style="margin-bottom:14px;font-size:14px">この50年で${chg(a, b)}。これからの50年は${chg(b, c)}の予測。</p>
      <div class="p-btns"><button type="button" class="btn" data-type="${typeKey[PY.typeOf(k, NOW)]}">${t.name}の説明を見る</button>${k === 'WORLD' ? '' : `<button type="button" class="btn" data-go="#pop/${k}">世界地図で見る</button>`}</div></div>`;
  }

  const popIntro = () => lead('地図にするものを選ぶ', '上の帯で選ぶと、数字の大きい国ほど明るくなる。国を押すと、その国の数字がまとめて出る。選ぶ前は、自然増加率の地図。') + tours(D.popTours) + sec('世界の人口は、どう増えた？') + `<div style="padding:0 22px"><table class="st-n"><tbody>${[1950, 1975, 2000, NOW, 2050, 2085, 2100].map(y => `<tr><th scope="row">${y}年${y > NOW ? '（予測）' : ''}</th><td>${people(PY.val('WORLD', 'p', y))}</td></tr>`).join('')}</tbody></table></div>
    <p class="note"><b>これから</b>${fmt('世界の人口は2080年代に約103億人でもっとも多くなり、そのあとへると予測されている。[[アフリカ]]は、2100年まで増え続ける。')}</p>`;
  const indPanel = i => `${head(i === 'm' ? '人の移動' : I[i].name, i === 'm' ? '社会増加率' : '')}<div class="p-body"><p class="p-catch">${I[i].catch}</p><p class="p-rule">${fmt(I[i].def)}</p>${pFig(I[i].fig)}${dl([['高い所', I[i].high], [i === 'p' ? '' : '低い所', I[i].low]])}${trap(I[i].trap)}
    ${i === 'm' ? `<h3 style="font-size:12.5px;color:var(--ink2)">代表的な移動（矢印）</h3><ul class="nb">${D.flows.map(f => `<li style="grid-template-columns:1fr"><span><b>${f.n}</b><br>${fmt(f.f)}</span></li>`).join('')}</ul>` : ''}${i === 't' ? `<div class="p-btns"><button type="button" class="btn" data-go="#pyr">ピラミッドを動かして見る</button></div>` : ''}</div>`;
  const popLand = k => `${ind ? back((ind === 'm' ? '人の移動' : I[ind].name) + 'の地図へ', 'unland') : ''}<div style="height:12px"></div>${head(nm(k), '<span id="ln-y"></span>')}<div class="p-body"><div class="p-fig"><div class="shape" id="ln-p"></div></div><table class="st-n"><tbody id="ln-t"></tbody></table>${D.lands[k] ? `<p style="margin-bottom:14px">${fmt(D.lands[k].t)}</p>` : ''}
    <div class="p-btns">${PY.has(k) ? `<button type="button" class="btn" data-go="#pyr/${k}">ピラミッドを大きく見る</button>` : ''}${AT[k] ? `<button type="button" class="btn" data-look="${k}">地図を寄せる</button>` : ''}</div></div>`;
  function landNums() {
    const k = land; $('#ln-y').textContent = `${year}年の数字。名前を押すと、その地図になる`; const p = $('#ln-p'); if (PY.has(k)) p.innerHTML = PY.svg(PY.get(k, year), { max: scale(k), label: nm(k) + 'の人口ピラミッド' }); else p.parentNode.hidden = true;
    $('#ln-t').innerHTML = ['p', 'n', 'inc', 'b', 'd', 'f', 'y', 'o', 'm'].map(i => `<tr><th scope="row"><button type="button" data-ind="${i}">${i === 'm' ? '社会増加率' : I[i].name}</button></th><td>${val(i, k, year) == null ? '—' : show(i, val(i, k, year)) + (i === 'n' ? '人/km²' : '')}</td></tr>`).join('');
  }

  const cityIntro = () => lead('都市か村落の形を選ぶ', '模型や名札を押すと、その地区だけに色が残る。「日本の大都市」は、下のつまみで時代が動く。') + tours(D.cityTours) + sec('世界の都市をくらべる') + rowsOf(['eu', 'us', 'dev', 'ring', 'sector', 'multi'].map(k => [k, '', SC[k].name, SC[k].catch]), 'scene') + sec('村落の形をくらべる') + rowsOf(VILLAGE.map(k => [k, '', SC[k].name, SC[k].catch]), 'scene') + '<div style="height:12px"></div>';
  const scenePanel = k => `${head(SC[k].name, SC[k].village ? { 集村: '集村：家が集まる村', 散村: '散村：家がはなれる村' }[SC[k].village] : SC[k].group === '3つのモデル' ? '都市の内部構造モデル' : SC[k].group === '世界の都市' ? 'その地域の、代表的なつくり' : '時代で変わる、都市のつくり')}<div class="p-body" style="padding-bottom:6px"><p class="p-catch">${SC[k].catch}</p><p style="margin-bottom:12px">${fmt(SC[k].lead)}</p>${SC[k].rule ? `<p class="p-rule">${fmt(SC[k].rule)}</p>` : ''}</div>${sec(SC[k].village ? '家や農地。押すと、模型で光る' : '地区。押すと、模型で光る')}${rowsOf(zonesOf(k).map(c => [c, Z[c].color, zname(k, c), Z[c].catch]), 'zone')}
    ${SC[k].group === '3つのモデル' ? `<div style="padding:0 22px 10px">${pFig('models')}</div>` : ''}`;
  const zonePanel = c => `${back(SC[scene].name + 'の説明へ', 'unzone')}<div class="lf-head" style="${zs(Z[c].color)};margin-top:12px"><h2>${zname(scene, c)}</h2><p>${SC[scene].name}</p></div><div class="p-body"><p class="p-catch">${Z[c].catch}</p>${dl([['あるもの', Z[c].what], ['この場所にある理由', Z[c].why], ['ほかに知っておくこと', Z[c].note]])}</div>`;

  const megaIntro = () => lead('都市の見方を選ぶ', '選ぶ前は、人口500万人以上の都市が出る。円が大きいほど、人口が多い。つまみを動かすと、1975年から2050年までの変化が見られる。') + tours(D.megaTours) + sec('都市の種類') + rowsOf(D.kindGroups[1].codes.map(k => [k, '', K[k].full, K[k].catch]), 'kind') + '<div style="height:12px"></div>';
  const kindPanel = k => `${head(K[k].full)}<div class="p-body"><p class="p-catch">${K[k].catch}</p><p class="p-rule">${fmt(K[k].def)}</p>${K[k].fig ? pFig(K[k].fig) : ''}${dl([[['size', 'urb'].includes(k) ? '分布' : 'できる理由', K[k].why]])}${trap(K[k].trap)}
    ${places(k).length ? `<h3 style="font-size:12.5px;color:var(--ink2)">代表的な例</h3><ul class="nb">${places(k).map(p => `<li style="grid-template-columns:1fr"><span><b><span class="key">${p.n}</span></b>（${p.c}）<br>${fmt(p.f)}</span></li>`).join('')}</ul>` : ''}</div>`;

  function tourBody(t) {
    const more = mode === 'pyr' ? [`#pyr/${t.land}`, `${nm(t.land)}をくわしく見る`] : mode === 'pop' ? [`#pop/${t.ind}`, `${t.ind === 'm' ? '人の移動' : I[t.ind].name}の説明を見る`] : mode === 'mega' ? [`#mega/${t.kind}`, `${K[t.kind].name}の説明を見る`] : t.also ? null : [`#city/${t.scene}`, `${SC[t.scene].name}の説明を見る`];
    const f = t.fig || (mode === 'pop' ? I[t.ind].fig : mode === 'mega' ? K[t.kind].fig : mode === 'pyr' ? 'stages' : null);
    return `${f ? pFig(f) : ''}${mode === 'city' && t.zone.length ? rowsOf(t.zone.map(c => [c, Z[c].color, zname(scene, c), Z[c].catch]), 'zone').replace('class="zl"', 'class="zl" style="margin:0 0 14px"') : ''}
      <div class="p-btns">${t.also ? `<button type="button" class="btn" data-also>${SC[scene === t.scene ? t.also : t.scene].name}の模型に変える</button>` : ''}${more ? `<button type="button" class="btn" data-go="${more[0]}">${more[1]}</button>` : ''}</div>`;
  }
  function startTour(t) {
    stop(); tour = t; let from, to;
    if (mode === 'pyr') { type = null; pk = t.land; ghost = t.ghost || ''; from = t.from; to = t.year; year = from; mark('#pyr/' + pk); }
    if (mode === 'pop') { ind = t.ind; land = null; layers.names = true; layers.flows = !!t.flows; from = t.from; to = t.year; year = from; mark('#pop/' + ind); }
    if (mode === 'city') { scene = t.scene; zone = t.zone; opened = true; if (t.t != null) { from = t.from == null ? era : t.from; to = t.t; era = from; shownScene = ''; } mark('#city/' + scene); }
    if (mode === 'mega') { kind = t.kind; focus = null; if (t.year) { from = t.from; to = t.year; cyear = from; } mark('#mega/' + kind); }
    render(); if (mode === 'pop' || mode === 'mega') map.view(t.view || null); if (from != null) run(from, to);
  }

  const toMap = () => { if (innerWidth <= 1080) showFig($(mode === 'pyr' ? '#pst' : mode === 'city' ? '#town' : '#stage'), 'start'); };
  const go = h => { if (location.hash === h) route(); else location.hash = h; };
  panel.addEventListener('click', e => {
    const got = k => { const x = e.target.closest(`[data-${k}]`); return x ? x.dataset[k] : null; }; let v;
    if ((v = got('tour')) != null) startTour(LIST()[+v]);
    if ((v = got('type')) != null) { pickType(v); toMap(); }
    if ((v = got('ind')) != null) { pickInd(v); map.view(null); toMap(); }
    if ((v = got('scene')) != null) { pickScene(v); toMap(); }
    if ((v = got('zone')) != null) { pickZone(v); toMap(); }
    if ((v = got('kind')) != null) { pickKind(v); toMap(); }
    if ((v = got('look')) != null) { map.view({ lon: AT[v][0], lat: AT[v][1], zoom: ['RU', 'CA', 'US', 'CN', 'BR', 'AU'].includes(v) ? 2 : 3.6 }); toMap(); }
    if ((v = got('go')) != null) { go(v); toMap(); }
    if (got('also') != null) { scene = scene === tour.scene ? tour.also : tour.scene; zone = scene === tour.also ? tour.alsoZone : tour.zone; render(); toMap(); }
    if (got('unland') != null) { pickPopLand(null); map.view(null); }
    if (got('unzone') != null) pickZone(zone[0]);
    if (got('home') != null) { stop(); if (tour) { year = cyear = NOW; ghost = ''; } if (mode === 'pyr') pickLand(null); else if (mode === 'pop') pickInd(null); else if (mode === 'city') toFirst(); else pickKind(null); }
  });

  /* ==== 一覧表 ==== */
  function renderList() {
    const hd = (hs, ws) => `<colgroup>${ws.map(w => `<col style="width:${w}">`).join('')}</colgroup><thead><tr>${hs.map(h => `<th>${h}</th>`).join('')}</tr></thead>`, f = s => s ? fmt(s) : '—', btn = (h, s, st) => `<th scope="row"><button type="button" data-open="${h}"${st ? ` style="${zs(st)}"` : ' class="cn"'}>${s}</button></th>`;
    $('#list').innerHTML = `<h2>人口と都市の一覧</h2><p class="lead">赤シートで赤い語が隠れ、押すと1つずつ出る。左の名前を押すと、図や地図で開く。</p>
      <h3>人口ピラミッドの型</h3><div class="box list lf-t"><table>${hd(['型', '形', 'この形になる理由', '見られる所', '間違えやすい点'], ['170px', '17%', '30%', '22%', 'auto'])}<tbody>${D.typeOrder.map(k => `<tr>${btn('#pyr/' + k, PY.svg(PY.shape(k), { max: k === 'fuji' ? 9 : 6, label: T[k].name }) + `<span class="nm"><span class="key">${T[k].name}</span></span>`, T[k].color)}<td>${T[k].look}</td><td>${f(T[k].why)}</td><td>${f(T[k].where)}</td><td>${f(T[k].trap)}</td></tr>`).join('')}</tbody></table></div>
      <h3>人口の数字</h3><div class="box list lf-t"><table>${hd(['数字', '意味', '高い所', '低い所', '間違えやすい点'], ['170px', '22%', '22%', '22%', 'auto'])}<tbody>${INDS.filter(i => i !== 't').map(i => `<tr>${btn('#pop/' + i, `<span class="nm">${i === 'm' ? '社会増加率' : I[i].name}</span>`)}<td>${f(I[i].def)}</td><td>${f(I[i].high)}</td><td>${f(I[i].low)}</td><td>${f(I[i].trap)}</td></tr>`).join('')}</tbody></table></div>
      <h3>都市のつくり</h3><div class="box list lf-t"><table>${hd(['モデル・地域', '特徴', '例・考えた人', 'つくりの理由'], ['170px', '22%', '26%', 'auto'])}<tbody>${CITY.map(k => `<tr>${btn('#city/' + k, `<span class="nm">${SC[k].name}</span>`)}<td>${SC[k].catch}</td><td>${k === 'jp' ? '東京、大阪、名古屋など。' : f(SC[k].lead)}</td><td>${SC[k].rule ? f(SC[k].rule) : SC[k].stage.map((s, i) => `<b>${SC[k].slider[i]}</b>　${f(s)}`).join('<br>')}</td></tr>`).join('')}</tbody></table></div>
      <h3>村落の形</h3><div class="box list lf-t"><table>${hd(['形', '特徴', '見られる所', 'この形になる理由'], ['170px', '22%', '28%', 'auto'])}<tbody>${['集村', '散村'].map(v => `<tr class="g"><th colspan="4">${v}</th></tr>` + VILLAGE.filter(k => SC[k].village === v).map(k => `<tr>${btn('#city/' + k, `<span class="nm"><span class="key">${SC[k].name}</span></span>`)}<td>${SC[k].catch}</td><td>${f(SC[k].lead)}</td><td>${f(SC[k].rule)}</td></tr>`).join('')).join('')}</tbody></table></div>
      <h3>都市の地区と課題</h3><div class="box list lf-t"><table>${hd(['地区', '特徴', 'あるもの', 'できる理由', 'ほかに知っておくこと'], ['170px', '19%', '19%', '28%', 'auto'])}<tbody>${[['jp', ['cbd', 'fuku', 'inner', 'ind', 'rede', 'res', 'newt', 'spr']], ['eu', ['old', 'newb', 'est', 'green']], ['us', ['slumi', 'gent', 'edge']], ['dev', ['slum', 'rich']]].map(([s, L]) => `<tr class="g"><th colspan="5">${SC[s].name}</th></tr>` + L.map(c => `<tr>${btn(`#city/${s}/${c}`, `<span class="nm"><span class="key">${Z[c].name}</span></span>`, Z[c].color)}<td>${Z[c].catch}</td><td>${f(Z[c].what)}</td><td>${f(Z[c].why)}</td><td>${f(Z[c].note)}</td></tr>`).join('')).join('')}</tbody></table></div>
      <h3>世界の都市</h3><div class="box list lf-t"><table>${hd(['種類', '意味', '理由・特徴', '代表的な例', '間違えやすい点'], ['170px', '19%', '25%', '24%', 'auto'])}<tbody>${D.kindGroups.map(g => `<tr class="g"><th colspan="5">${g.name}</th></tr>` + g.codes.map(k => `<tr>${btn('#mega/' + k, `<span class="nm">${K[k].full}</span>`)}<td>${f(K[k].def)}</td><td>${f(K[k].why)}</td><td>${places(k).length ? places(k).map(p => `<span class="key">${p.n}</span>`).join('、') : k === 'size' ? ranked(NOW).slice(0, 6).map(([c]) => c.n).join('、') : '—'}</td><td>${f(K[k].trap)}</td></tr>`).join('')).join('')}</tbody></table></div>
      <h3>用語</h3><div class="box list tm"><table>${hd(['用語', '意味'], ['250px', 'auto'])}<tbody>${[...new Set(D.terms.map(t => t[2]))].map(k => `<tr class="g"><th colspan="2">${k}</th></tr>` + D.terms.filter(t => t[2] === k).map(t => `<tr><th scope="row" class="pl">${t[0]}</th><td>${fmt(t[1])}</td></tr>`).join('')).join('')}</tbody></table></div>`;
    dressKeys($('#list')); $('#list').onclick = e => { const b = e.target.closest('[data-open]'); if (b) location.hash = b.dataset.open; };
  }

  /* ==== クイズ ==== */
  let Qz = null; const Q = 10, best = () => +(store.get('chiri-population-best') || 0);
  const REAL = { F: ['NG', 'ET', 'CD'], B: ['FR', 'US'], T: ['JP', 'KR', 'IT'], S: ['AE', 'QA'] }, YEARS = [1950, 1975, 2025, 2050], ZQ = [['jp', 'fuku'], ['jp', 'rede'], ['jp', 'newt'], ['jp', 'spr'], ['eu', 'green'], ['us', 'slumi'], ['us', 'gent'], ['dev', 'slum']], KQ = D.kindGroups[1].codes;
  const TQ = ['人口爆発', '衛星都市', 'ドーナツ化現象', 'スプロール現象', 'インナーシティ問題', 'セグリゲーション', 'インフォーマルセクター', 'モータリゼーション', 'ヒートアイランド現象', 'メトロポリス', 'コナーベーション（連接都市）', '条里集落', '環濠集落', '新田集落', '屯田兵村'];
  const some = (L, c, n) => shuffle([c].concat(shuffle(L.filter(x => x !== c)).slice(0, (n || 4) - 1)));
  function startQuiz() {
    const one = L => shuffle(L)[0], real = Object.values(REAL).map(one), t = shuffle(D.typeOrder), z = one(ZQ), mi = shuffle(['b', 'o', 'n', 'u', 'd']), a = mi[0], b = mi.slice(1).find(x => !(a === 'o' && x === 'd') && !(a === 'd' && x === 'o')), iq = c => ({ kind: 'ind', c, opts: shuffle(['b', 'o', 'n', 'u', 'd'].filter(x => !(c === 'd' && x === 'o') && !(c !== 'd' && x === 'd'))) });
    const p = shuffle(D.places.filter(x => KQ.includes(x.k) && x.quiz !== 0)), p2 = p.find(x => x.k !== p[0].k), pq = x => ({ kind: 'place', c: x.k, p: x, opts: some(KQ, x.k) }), ti = one(TQ), sc = Math.random() < .5 ? shuffle(VILLAGE).slice(0, 4) : one([['ring', 'sector', 'multi'], ['eu', 'us', 'dev']]), g = one(sc);
    Qz = { i: 0, res: [], ans: null, qs: shuffle([
      Math.random() < .5 ? { kind: 'shape', c: t[0], opts: some(D.typeOrder, t[0]) } : { kind: 'hint', c: t[0], opts: some(D.typeOrder, t[0]) }, { kind: 'real', c: one(real), opts: shuffle(real) }, { kind: 'year', c: one(YEARS), opts: YEARS }, iq(a), iq(b),
      { kind: 'zone', c: z[1], s: z[0], opts: some(ZQ.map(x => x[1]).concat('cbd').filter(x => !(z[1] === 'slum' && x === 'slumi') && !(z[1] === 'slumi' && x === 'slum')), z[1]) }, { kind: 'scene', c: g, opts: sc }, pq(p[0]), pq(p2), { kind: 'term', c: ti, opts: some(TQ, ti) }
    ]) };
    renderQuiz();
  }
  const iname = c => c === 'u' ? '都市人口率' : I[c].name;
  const qn = (q, c) => ({ shape: () => T[c].name, hint: () => T[c].name, real: () => nm(c), year: () => c + '年', ind: () => iname(c), zone: () => Z[c].name, scene: () => SC[c].name, place: () => K[c].full, term: () => c })[q.kind](), qlink = q => ({ shape: '#pyr/' + q.c, hint: '#pyr/' + q.c, real: '#pyr/' + q.c, year: '#pyr/JP', ind: q.c === 'u' ? '#mega/urb' : '#pop/' + q.c, zone: `#city/${q.s}/${q.c}`, scene: '#city/' + q.c, place: '#mega/' + q.c, term: '#list' })[q.kind];
  const why = q => ({ shape: () => T[q.c].catch + '。', hint: () => T[q.c].catch + '。', real: () => ({ F: '子どもがとても多い、富士山型。', B: '子どもと働きざかりが同じくらいの、釣鐘型。', T: '子どもが少ない、つぼ型。', S: '外国人労働者の男性が多く、左側がふくらむ。' })[PY.typeOf(q.c, NOW)], year: () => ({ 1950: '子どもの多い富士山型だった。', 1975: '子どもと親の世代がつりあう、釣鐘型に近い。2つのふくらみは20代後半と、その子どもの世代。', 2025: 'つぼ型。ふくらみは70代後半と50代前半にある。', 2050: 'もっともふくらむ世代が、70代後半になっている。' })[q.c], ind: () => q.c === 'u' ? '北アメリカ、南アメリカ、ヨーロッパが高く、アフリカと南アジアが低い。' : I[q.c].catch + '。', zone: () => Z[q.c].catch + '。', scene: () => SC[q.c].catch + '。', place: () => `${q.p.n}：${q.p.f}。`, term: () => fmt(D.terms.find(t => t[0] === q.c)[1]) })[q.kind]();
  function renderQuiz() {
    const el = $('#quiz');
    if (!Qz) { el.innerHTML = `<h2>人口と都市クイズ</h2><p class="lead">人口ピラミッドの形、光っている地図、都市の模型、都市の種類、用語から10問。間違えた所は、最後に図や地図へ戻って見直せる。</p><button type="button" class="btn main" data-start>10問はじめる</button>${best() ? `<p class="lead" style="margin-top:14px">これまでの最高　${best()} / ${Q}</p>` : ''}`; return; }
    if (Qz.i >= Q) {
      const ok = Qz.res.filter(Boolean).length, miss = Qz.qs.filter((q, i) => !Qz.res[i]), up = ok > best(); if (up) store.set('chiri-population-best', ok);
      const ld = q => ({ year: '日本の人口ピラミッド：', place: q.p && q.p.n + '：', real: '人口ピラミッド：' })[q.kind] || '';
      el.innerHTML = `<h2>結果</h2><p class="q-score">${ok}<small>/ ${Q}問正解${up ? '　最高記録' : ''}</small></p>${miss.length ? `<ul class="q-miss lf">${miss.map(q => `<li><span><b>${ld(q)}${qn(q, q.c)}</b><br>${q.p ? q.p.f + '。' : why(q)}</span><a class="btn" href="${qlink(q)}">${['ind', 'place'].includes(q.kind) ? '地図' : q.kind === 'term' ? '一覧' : '図'}で見直す</a></li>`).join('')}</ul>` : '<p class="lead">全問正解。</p>'}<button type="button" class="btn main" data-start>もう一度</button>`; return;
    }
    const q = Qz.qs[Qz.i], a = Qz.ans, done = a != null, right = String(a) === String(q.c);
    const title = { shape: 'この人口ピラミッドは、何型？', hint: 'この特徴に合う人口ピラミッドは？', real: `この人口ピラミッド（${NOW}年）の国は？`, year: '日本の人口ピラミッド。何年の形？', ind: '明るい国ほど、数字が大きい。何の地図？', zone: '色のついた地区は？', scene: q.kind === 'scene' && SC[q.c].village ? 'この村落の形は？' : q.kind === 'scene' && SC[q.c].group === '3つのモデル' ? 'この都市のモデルは？' : 'この都市のつくりが見られるのは？', place: `${q.p && q.p.n}は、どの種類の都市？`, term: 'この説明に合う用語は？' }[q.kind];
    const body = q.kind === 'shape' ? `<div class="q-pyr sm">${PY.svg(PY.shape(q.c), { max: q.c === 'fuji' ? 9 : 6 })}</div>` : q.kind === 'real' ? `<div class="q-pyr">${PY.svg(PY.get(q.c, NOW), { big: true, max: scale(q.c) })}</div>` : q.kind === 'year' ? `<div class="q-pyr">${PY.svg(PY.get('JP', q.c), { big: true, max: scale('JP') })}</div>` : q.kind === 'hint' ? `<p class="q-hint">${T[q.c].hint}</p>` : q.kind === 'term' ? `<p class="q-hint">${D.terms.find(t => t[0] === q.c)[1].replace(/\[\[|\]\]/g, '')}</p>` : q.kind === 'zone' || q.kind === 'scene' ? `<div class="q-map tw-q" id="q-town"></div>${q.kind === 'zone' ? `<p class="say" style="font-weight:600">手がかり：${Z[q.c].catch}</p>` : ''}` : '<div class="q-map" id="q-map"></div>';
    el.innerHTML = `<div class="q-bar" role="img" aria-label="${Q}問中${Qz.i + 1}問目">${Qz.qs.map((_, i) => `<i class="${i < Qz.res.length ? (Qz.res[i] ? 'o' : 'x') : i === Qz.i ? 'now' : ''}"></i>`).join('')}</div><div class="box q-card"><h3><small>${Qz.i + 1} / ${Q}</small>${title}</h3>${body}
      <div class="q-opts txt${q.opts.length === 3 ? ' three' : ''}">${q.opts.map(c => `<button type="button" class="opt${done && String(c) === String(q.c) ? ' good' : done && String(c) === String(a) ? ' bad' : ''}" data-ans="${c}"${done ? ' disabled' : ''}>${qn(q, c)}</button>`).join('')}</div>
      <div aria-live="polite">${done ? `<div class="q-next"><p class="say" style="margin:0"><b class="${right ? 'o' : 'x'}">${right ? '正解' : '不正解'}</b>　${right ? '' : `正しくは${qn(q, q.c)}。`}${why(q)}</p><button type="button" class="btn main" data-next style="flex:none">${Qz.i + 1 < Q ? '次へ' : '結果を見る'}</button></div>` : ''}</div></div>`;
    if ($('#q-map')) {
      const col = {}, on = []; Object.keys(W.rings).forEach(k => { col[k] = NONE; });
      if (q.kind === 'ind') LANDS.forEach(k => { const i = q.c === 'u' ? 'urb' : q.c, v = val(i, k, NOW); if (v == null) return; const n = binsOf(i).filter(b => v >= b).length; col[k] = RAMP.amber[n]; on.push(k); });
      const m = new GeoMap($('#q-map'), { zones: W, colors: col, muted: q.kind === 'place' ? '#3a5868' : NONE, active: on.length ? on : ['none'], tint: 0, center: q.p ? [q.p.lon, q.p.lat] : innerWidth < 700 ? [150, 10] : [155, 10], zoom: q.p ? 2.2 : 1, tooltip: q.p ? null : c => `<b>${nm(c)}</b>` }); m.show('grid', false); m.show('border', !!q.p);
      if (q.p) m.setMarkers([{ id: q.p.id, lon: q.p.lon, lat: q.p.lat, label: q.p.n, color: '#ffffff' }]);
    }
    if ($('#q-town')) { const s = q.s || q.c, t = new Town($('#q-town'), { colors: Object.fromEntries(Object.entries(Z).map(([k, v]) => [k, v.color])) }); t.setScene(s, s === 'jp' ? 3 : 0); t.setActive(q.kind === 'zone' ? [q.c] : []); const b = $('#q-town'); b.scrollLeft = (b.scrollWidth - b.clientWidth) / 2; }
    if (done) { const n = $('[data-next]', el); n.focus({ preventScroll: true }); if (n.getBoundingClientRect().bottom > innerHeight) n.scrollIntoView({ block: 'end', behavior: calm ? 'auto' : 'smooth' }); }
  }
  $('#quiz').addEventListener('click', e => {
    if (e.target.closest('[data-start]')) startQuiz();
    const a = e.target.closest('[data-ans]'); if (a && !a.disabled) { Qz.ans = a.dataset.ans; Qz.res.push(String(Qz.ans) === String(Qz.qs[Qz.i].c)); renderQuiz(); }
    if (e.target.closest('[data-next]')) { Qz.i++; Qz.ans = null; renderQuiz(); }
  });

  /* ==== 画面の切り替え（#pyr/JP、#pyr/fuji、#pop/b、#pop/JP、#city/us/slumi、#mega/polit、#list、#quiz） ==== */
  let listed = false, drawn = null;
  function route() {
    const [v, arg, arg2] = location.hash.slice(1).split('/'), M = ['pyr', 'pop', 'city', 'mega'], name = M.concat('start', 'list', 'quiz').includes(v) ? v : 'pyr', on = M.includes(name);
    stop(); $$('.view').forEach(x => x.classList.toggle('on', x.id === 'v-' + (on ? 'map' : name)));
    $$('.tabs a').forEach(a => { if (a.hash === '#' + name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    window.scrollTo(0, 0);
    if (on) {
      if (fresh) { year = cyear = NOW; pk = type = ind = land = kind = focus = tour = null; ghost = ''; scene = 'jp'; zone = []; era = 0; opened = false; shownScene = ''; drawn = ''; }
      mode = name; pst.hidden = name !== 'pyr'; $('#town').hidden = name !== 'city'; $('#stage').hidden = name === 'pyr' || name === 'city';
      if (!$('#stage').hidden) { if (!map) initMap(); else map._resize(); } if (name === 'city') { if (!town) initTown(); else town._resize(); }
      if (drawn !== name) { drawn = name; tour = null; land = null; focus = null; type = null; drawLegend(); layers.names = layers.border = true; layers.flows = ind === 'm'; if (map && !$('#stage').hidden) map.view(null); }
      if (arg !== undefined) {
        tour = null; focus = null; if (map) map.reset();
        if (name === 'pyr') { if (T[arg]) { type = arg; pk = null; } else if (PY.has(arg)) { pk = arg; type = null; if (ghost === arg) ghost = ''; } }
        else if (name === 'pop') { if (I[arg]) { ind = arg; land = null; layers.flows = arg === 'm'; } else if (S[arg] && N[arg]) land = arg; }
        else if (name === 'city') { if (SC[arg]) { scene = arg; opened = true; zone = arg2 && SC[arg].at[arg2] ? [arg2] : []; if (arg === 'jp' && zone.length && !Town.has('jp', Math.round(era)).has(zone[0])) { era = 3; shownScene = ''; } } }
        else if (K[arg]) { kind = arg; if (kind !== 'urb') cyear = Math.max(1975, cyear); }
      }
      render(); if (goTour != null) startTour(LIST()[+goTour]);
      goTour = null; fresh = false;
    }
    if (name === 'start' && !started) { renderStart(); started = true; }
    if (name === 'list' && !listed) { renderList(); listed = true; }
    if (name === 'quiz') renderQuiz();
  }
  addEventListener('hashchange', route);
  route();
})();
