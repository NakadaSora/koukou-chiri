/* 民族・宗教・国家のページ */
(function () {
  'use strict';
  const { $, $$, fmt, inkOn, shuffle, same, store, dressKeys, tourList, panelTop, showFig, startSheet, litUp, groupBtn, groupUp, groupHead, goRow, covered, AT } = window.CHIRI;
  const D = window.CULT, W = window.COUNTRIES, N = W.names, ZN = window.CULTURE_ZONES, fig = window.cultFig, SS = window.seaSection;
  const F = D.faith, L = D.lang, O = D.off, NA = D.nation, U = D.union, S = D.sea, J = D.isles;
  const FC = D.faithGroups.flatMap(g => g.codes), LC = D.langGroups.flatMap(g => g.codes), NC = D.nationGroups.flatMap(g => g.codes), UC = D.unionGroups.flatMap(g => g.codes);
  const SHORT = { US: 'アメリカ', AE: 'アラブ首長国連邦', HK: '香港', CF: '中央アフリカ共和国' }, nm = c => SHORT[c] || N[c] || c, zs = h => `--z:${h};--zi:${inkOn(h)}`, NONE = '#2e4a59', PICK = '#ffd35c';
  const members = u => [...new Set((U[u].m + (U[u].m2 && u === 'eu' ? ' ' + U[u].m2 : '')).split(' '))], second = u => (U[u].m2 || '').split(' ').filter(Boolean), speak = o => (O[o].only + ' ' + O[o].also).split(' ');
  const langsOf = k => D.offOrder.filter(o => speak(o).includes(k)), unionsOf = k => UC.filter(u => members(u).includes(k));
  const TREE = Object.fromEntries(FC.map(c => [c, { name: F[c].name, color: F[c].color, ink: inkOn(F[c].color) }]));
  const DICT = { faith: F, tree: F, lang: L, off: O, nation: NA, union: U, sea: S, isles: J }, TAB = { faith: 'faith', tree: 'faith', lang: 'lang', off: 'lang', nation: 'nation', union: 'union', sea: 'sea', isles: 'sea' };
  const SEG = [['faith', '地図', 'tree', '系統図'], ['lang', '語族', 'off', '公用語'], ['sea', '断面図', 'isles', '日本の海']];
  const HOME = { get isles() { return { lon: 137, lat: 33.4, zoom: innerHeight <= 500 ? 3.2 : 4.7 }; } };      // スマホの横は地図が低いので、引いて全部の島を入れる
  const ITEMS = [...D.issues.map(i => Object.assign({ kind: 'issue' }, i)), ...D.borders.map(b => Object.assign({ kind: 'border', g: b.t }, b)), ...D.lands.map(b => Object.assign({ kind: 'land', g: b.t }, b))], item = id => ITEMS.find(i => i.id === id), itemsOf = g => ITEMS.filter(i => i.g === g);
  /* 国境線は、名前ごとに光らせられるように分ける。tord はトルデシリャス条約の線 */
  const LN = window.CULTURE_LINES, LINES = { q: LN.q, list: LN.list.map(l => ({ t: l.a, d: l.d })).concat({ t: 'tord', d: [-46.6 * LN.q, 40 * LN.q, 0, -100 * LN.q] }), colors: Object.assign({ tord: '#ffffff' }, Object.fromEntries(D.borders.map(b => [b.id, NA[b.t].color]))) };

  let mode = 'faith', map, sel = [], cur = null, tour = null, origin = null, nmile = 6;       // cur は、選んだ国・問題・聖地
  const layers = { flows: true, sites: true, names: true, border: true };
  const legend = $('#legend'), panel = $('#panel'), strip = $('#strip'), slider = $('#tm-in');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const onMap = () => mode !== 'tree' && mode !== 'sea', one = () => sel.length === 1 ? sel[0] : null;

  /* ==== まずこの6つ ==== */
  /* 上から読むだけの1枚。文は culture-content.js の first、形は common.js の startSheet。図と地図は動かせない小さなもの */
  let started = false, goTour = null;      // goTour は、入口から開く見どころの番号
  function renderStart() {
    const T = D.first, figs = (L, cls) => `<div class="st-figs${cls || ''}">${L.map(k => `<figure><figcaption>${fig.title(k)}</figcaption>${fig(k)}</figure>`).join('')}</div>`;
    const row = ([href, text]) => { const [m, a] = href.slice(1).split('/'), g = D.faithGroups.find(x => x.codes.length > 1 && x.codes.join('+') === a), c = a.split('+')[0], x = DICT[m][c]; return { href, cls: 'st-c', mark: `<i style="--z:${x.color}"></i>`, name: g ? g.name : x.name, text: fmt(text) }; };
    /* 押すと光るもの。codes は、宗教・語族・民族問題なら地図の区分、公用語と国家群なら国。says は一緒に残す地図の文字 */
    const issueOf = s => D.issues.find(q => q.n.includes(s) || s.includes(q.n)), lit = (t, k) => {
      if (k === 'faith') return t.rows.map(([href]) => { const codes = href.split('/')[1].split('+'), g = D.faithGroups.find(x => same(x.codes, codes)); return { id: codes[0], name: g ? g.name : F[codes[0]].name, color: F[codes[0]].color, codes }; });
      if (k === 'lang') return t.names.map(([, , s]) => { const g = D.langGroups.find(x => x.name === s), codes = g ? g.codes : [Object.keys(L).find(x => L[x].name === s)]; return { id: codes[0], name: s, color: L[codes[0]].color, codes }; });
      if (k === 'off') return D.offOrder.map(x => ({ id: x, name: O[x].name, color: O[x].color, codes: speak(x).filter(q => langsOf(q)[0] === x) }));
      if (k === 'nation') return Object.keys(NA).map(x => ({ id: x, name: NA[x].name.replace('ない', 'ない|').replace('支配', '支配|'), color: NA[x].color, codes: D.issues.filter(q => q.g === x).map(q => q.id), says: t.names.filter(n => issueOf(n[2]).g === x) })).filter(x => x.codes.length);
      return k === 'union' ? D.unionGroups[0].codes.map(u => ({ id: u, name: U[u].name, color: U[u].color, codes: members(u) })) : null;
    };
    startSheet($('#start'), {
      pic: '図', lead: `宗教、言語、民族問題、国家群は、どれも覚える名前が多い。先に、なぜそうなったのかを${T.length}つだけ見ておく。`,
      items: T.map(t => ({
        title: t.title, text: t.text, world: t.map !== 'figs', rows: t.rows.map(row), go: { href: t.go[0], text: t.go[1], attr: ` data-go="${t.go[2]}"` },
        over: t.map === 'lang' ? '<div class="map-ui ui-season"><button type="button" data-sm="lang" aria-pressed="true">語族</button><button type="button" data-sm="off" aria-pressed="false">公用語</button></div>' : '',
        lit: lit(t, t.map), why: t.why && Object.assign({}, t.why, { fig: figs(t.why.figs) })
      })),
      end: 'ここまでは入口。宗派や語族、24の民族問題、国家群の加盟国、日本のまわりの海は、それぞれのタブにある。', next: ['#faith', '宗教の地図をひらく']
    });
    $('#start').addEventListener('click', e => { const l = e.target.closest('a'); if (l) goTour = l.dataset.go || null; });
    $$('.st-map').forEach((el, i) => {
      const t = T[i]; if (t.map === 'figs') { el.classList.add('st-paperbox'); el.innerHTML = figs(t.figs); return; }
      const lands = () => { const c = {}; Object.keys(W.rings).forEach(k => { c[k] = NONE; }); return c; }, o = { interactive: false, tint: .1, center: [155, 10], zoom: 1, muted: '#3a5868', avoid: () => covered(el) }, put = (c, on, u, ks, col) => ks.forEach(k => { c[k] = col; on.push(k); });
      const show = k => {
        if (k === 'faith') return [ZN.faith, zoneColors(F), null]; if (k === 'lang') return [ZN.lang, zoneColors(L), null];
        if (k === 'nation') return [ZN.issue, Object.fromEntries(D.issues.map(x => [x.id, NA[x.g].color])), null];
        const c = lands(), on = []; if (k === 'off') D.offOrder.slice().reverse().forEach(x => put(c, on, x, speak(x).filter(q => langsOf(q)[0] === x), O[x].color)); else D.unionGroups[0].codes.forEach(u => put(c, on, u, members(u), U[u].color));
        return [W, c, on];
      };
      const [z, c, on] = show(t.map), m = new GeoMap(el, Object.assign(o, { zones: z, colors: c, active: on || undefined, muted: on ? NONE : '#3a5868' })), says = L => m.setMotion([], L.map(([lon, lat, text]) => ({ lon, lat, text, dodge: true })));
      m.show('grid', false); m.show('motion', true); m.show('border', !!on); says(t.names);
      const ways = codes => { if (t.flows) m.setFlows(t.flows.map(n => D.spread[n]).filter(x => !codes || x.of.some(c => codes.includes(c))).map(x => ({ from: x.from, to: x.to, color: '#ffffff', w: 2.6 }))); }; ways();
      let kind = t.map, X = lit(t, kind), every = on;      // 言葉の地図は、語族と公用語で光らせるものが入れかわる
      const bar = litUp(el, { light: id => { const x = X.find(q => q.id === id), T = kind === 'off' ? t.off : t.names; m.setActive(x ? x.codes : every); says(!x ? T : x.says || T.filter(n => n[2] === x.name)); ways(x && x.codes); }, hit: e => { const c = m.hitAt(e).code, x = X.find(q => q.codes.includes(c)); return x && x.id; } });
      if (t.map === 'lang') el.addEventListener('click', e => { const b = e.target.closest('[data-sm]'); if (!b) return; const k = b.dataset.sm, [a, q, n] = show(k); m.setMuted(n ? NONE : '#3a5868'); m.setZones(a, q, true); m.setActive(n); says(k === 'off' ? t.off : t.names); kind = k; every = n; X = lit(t, k); bar.set(X); $$('[data-sm]', el).forEach(x => x.setAttribute('aria-pressed', x === b)); });
    });
  }

  /* ==== 選ぶ帯 ==== */
  function drawLegend() {
    legend.className = 'legend po';
    const sg = SEG.find(s => s.includes(mode)), h = sel.length ? '/' + sel.join('+') : '';
    const seg = sg ? `<div class="seg" role="group" aria-label="見かた">${[[sg[0], sg[1]], [sg[2], sg[3]]].map(([m, n]) => `<a href="#${m}${TAB[m] === 'faith' ? h : ''}"${m === mode ? ' aria-current="true"' : ''}>${n}</a>`).join('')}</div>` : '';
    const chip = (c, x, k) => `<button type="button" class="cb" data-code="${c}"><i class="${k || ''}" style="--z:${x.color}"></i>${x.name}</button>`;
    const grp = (G, X, k) => G.map(g => `<div class="cg" style="--g:${g.codes.length}">${g.id ? groupBtn(g, F[g.codes[0]].color, '', 'gn') : `<span>${g.name}</span>`}${g.codes.map(c => chip(c, X[c], k && k(c))).join('')}</div>`).join('');
    legend.innerHTML = seg + (mode === 'faith' || mode === 'tree' ? grp(D.faithGroups, F) : mode === 'lang' ? grp(D.langGroups, L) : mode === 'off' ? grp([{ name: '公用語', codes: D.offOrder }], O) :
      mode === 'nation' ? grp(D.nationGroups, NA, c => ['mount', 'river', 'line'].includes(c) ? 'ln' : ['jpland', 'claim'].includes(c) ? 'pt' : '') : mode === 'union' ? grp(D.unionGroups, U) : mode === 'sea' ? grp([{ name: '範囲', codes: D.seaOrder }], S) : grp([{ name: '島', codes: D.isleOrder }], J));
  }
  legend.addEventListener('click', e => {
    const c = e.target.closest('[data-code]'), g = e.target.closest('[data-group]');
    if (c) choose(c.dataset.code);
    if (g) { const codes = D.faithGroups.find(x => x.id === g.dataset.group).codes; pick(same(sel, codes) && !tour ? [] : codes); }
  });
  /* 同じものをもう一度押すと、選んでいない状態にもどる */
  const choose = c => { if (mode === 'sea' && SS.mid[c]) nmile = SS.mid[c]; pick(one() === c && !tour && !cur ? [] : [c]); };
  const mark = () => { const h = '#' + mode + (cur && mode === 'union' ? '/' + cur : (sel.length && !tour ? '/' + sel.join('+') : '') + (cur && mode === 'nation' && !tour ? '/' + cur : '')); if (location.hash !== h) history.replaceState(null, '', h); };
  function pick(codes, t, id) {
    stop(); const had = tour || cur; tour = t || null; cur = id || null; sel = codes.slice(); mark(); render();
    if (onMap() && !t) { const it = cur && mode === 'nation' && item(cur); if (it) map.view({ lon: it.p[0], lat: it.p[1], zoom: it.z }); else if (had || mode === 'union') home(one()); else map.reset(); }
  }
  const home = c => { map.view(mode === 'union' && c ? U[c].view : HOME[mode] || null); map.aimed = false; };

  /* ==== 地図 ==== */
  const zoneColors = X => Object.fromEntries(Object.entries(X).map(([k, v]) => [k, v.color]));
  const mixc = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  function initMap() {
    map = new GeoMap($('#stage'), {
      zones: ZN.faith, colors: zoneColors(F), lines: LINES, muted: NONE, tint: .16, center: innerWidth < 700 ? [150, 12] : [155, 12], avoid: () => covered($('#stage')),
      tooltip: tip, onMarker: id => focusSpot(id, true),
      onPick: c => {
        if (mode === 'union') { if (c && N[c]) pick([], null, cur === c ? null : c); return; }
        if (mode === 'off') { const l = c ? langsOf(c) : []; if (l.length) choose(l.includes(one()) ? one() : l[0]); return; }
        if (mode === 'nation') { const it = c && item(c); if (it) pick([it.g], null, cur === c ? null : c); return; }
        if (c) choose(c);
      }
    });
    map.show('grid', false); map.show('motion', true); map.showLines([]);
  }
  function tip(c, p, l) {
    if (l) { const b = D.borders.find(x => x.id === l.t); return b ? `<b>${b.n}</b><small>${b.c}</small>` : '<b>トルデシリャス条約の線</b><small>1494年。西経46度あたり</small>'; }
    if (mode === 'faith') return `<b>${F[c].name}</b><small>${D.faithGroups.find(g => g.codes.includes(c)).name}</small>`;
    if (mode === 'lang') return `<b>${L[c].name}</b><small>${L[c].full}</small>`;
    if (mode === 'isles') return `<b>${J[c].name}</b><small>まわりの海　約${ZN.sea.area[c][0]}万km²</small>`;
    if (mode === 'nation') { const i = item(c); return `<b>${i.n}</b><small>${NA[i.g].name}</small>`; }
    if (mode === 'off') { const l2 = langsOf(c); return `<b>${nm(c)}</b><small>${l2.length ? l2.map(o => O[o].name).join('、') + 'が公用語' : 'この5つの言葉は、公用語ではない'}</small>`; }
    const u = unionsOf(c); return `<b>${nm(c)}</b><small>${u.length ? u.map(x => U[x].name).join('、') : '10の国家群には入っていない'}</small>`;
  }
  const faithOn = () => tour ? tour.codes : sel;
  const spots = () => mode === 'faith' ? (sel.length ? D.sites.filter(s => tour && tour.site ? s.id === tour.site : s.of.some(c => sel.includes(c))) : []) : mode === 'lang' ? (sel.length && !tour ? D.langSpots.filter(s => sel.includes(s.of)) : []) : [];
  function paint() {
    map.showLines([]); map.setFlows([]); map.setSymbols([]);
    const clip = mode !== 'isles'; map.setLand(!clip);
    if (mode === 'faith') { map.setMuted('#3a5868'); map.setZones(ZN.faith, zoneColors(F), true); map.setActive(sel.length ? faithOn() : null); }
    else if (mode === 'lang') { map.setMuted('#3a5868'); map.setZones(ZN.lang, zoneColors(L), true); map.setActive(sel.length ? sel : null); if (tour && tour.flows) map.setFlows(tour.flows.map(([a, b]) => ({ from: a, to: b, color: '#ffffff', w: 3.4 }))); }
    else if (mode === 'isles') { map.setMuted('#7f9aa5'); map.setZones(ZN.sea, zoneColors(J), false); map.setActive(sel.length ? sel : null); }
    else if (mode === 'nation') {
      map.setMuted('#3a5868'); map.setZones(ZN.issue, Object.fromEntries(D.issues.map(i => [i.id, sel.length && !D.nationGroups[0].codes.includes(sel[0]) ? '#3a5868' : NA[i.g].color])), true);
      const ids = sel.length ? D.issues.filter(i => sel.includes(i.g) && (!cur || i.id === cur)).map(i => i.id) : null; map.setActive(ids && !ids.length ? ['none'] : ids);
      const b = D.borders.filter(x => sel.includes(x.t)).map(x => x.id); map.showLines(b); map.setLines(cur && b.includes(cur) ? [cur] : null);
    } else {
      const c = {}; let on = []; Object.keys(W.rings).forEach(k => { c[k] = NONE; }); const put = (ks, col) => { ks.forEach(k => { c[k] = col; }); on = on.concat(ks); };
      if (mode === 'off') (sel.length ? sel : D.offOrder.slice().reverse()).forEach(o => { put(O[o].only.split(' '), O[o].color); put(sel.length ? O[o].also.split(' ') : O[o].also.split(' ').filter(k => langsOf(k)[0] === o), sel.length === 1 ? mixc(O[o].color, NONE, .42) : O[o].color); });
      else if (cur) put([cur], PICK);
      else if (tour) { const [a, b] = tour.codes, A = members(a), B = members(b); put(A, U[a].color); put(B, U[b].color); put(A.filter(k => B.includes(k)), PICK); }
      else (sel.length ? sel : D.unionGroups[0].codes).forEach(u => { put(U[u].m.split(' '), U[u].color); if (second(u).length) put(second(u), sel.length ? mixc(U[u].color, NONE, .45) : u === 'mercosur' ? NONE : U[u].color); });
      map.setMuted(NONE); map.setZones(W, c, true); map.setActive(on);
    }
    if (tour && tour.line) map.showLines([tour.line]);
    marks(); map.show('border', layers.border);
  }
  /* 地図の上の名前・点・矢印 */
  function marks() {
    let pins = [], names = [];
    const pin = (s, color) => ({ id: s.id, lon: s.lon == null ? s.p[0] : s.lon, lat: s.lat == null ? s.p[1] : s.lat, label: s.n.replace(/（.*/, ''), color });
    if (mode === 'faith') {
      if (sel.length && layers.flows) map.setFlows(D.spread.filter(x => x.of.some(c => sel.includes(c))).map(x => ({ from: x.from, to: x.to, color: F[x.of.find(c => sel.includes(c))].color, w: 3.6 }))); else map.setFlows([]);
      if (layers.sites) pins = spots().map(s => pin(s, '#ffffff'));
    } else if (mode === 'lang') { pins = spots().map(s => pin(s, '#ffffff')); if (tour && tour.names) names = tour.names.map(([lon, lat, text]) => ({ lon, lat, text })); }
    else if (mode === 'nation') { if (layers.names || cur) pins = (sel.length ? ITEMS.filter(i => sel.includes(i.g) && (!cur || !layers.names || i.id === cur || i.kind !== 'issue')) : D.issues).filter(i => layers.names || i.id === cur).map(i => pin(i, NA[i.g].color)); }
    else if (mode === 'isles') { pins = D.isleOrder.filter(k => k !== 'main').map(k => ({ id: k, lon: J[k].p[0], lat: J[k].p[1], label: J[k].end || J[k].name, color: J[k].color })).concat(D.lands.filter(l => l.id === 'takes' || l.id === 'senka').map(l => Object.assign(pin(l, '#ffffff'), l.id === 'senka' ? { label: '' } : {}))); names = [{ lon: 120.6, lat: 26.3, text: '尖閣諸島' }]; }
    else if (layers.names) {
      const ks = mode === 'off' ? (sel.length ? speak(sel[0]) : ['US', 'GB', 'IN', 'AU', 'NG', 'FR', 'CD', 'CI', 'MX', 'AR', 'ES', 'BR', 'AO', 'MZ', 'EG', 'SA', 'DZ']) : cur ? [cur] : tour ? members(tour.codes[0]).concat(members(tour.codes[1])) : sel.length ? U[sel[0]].m.split(' ').concat(second(sel[0])) : [];
      names = [...new Set(ks)].filter(k => AT[k]).map(k => ({ lon: AT[k][0], lat: AT[k][1], text: nm(k), dodge: true }));
      if (mode === 'union' && !sel.length && !cur && !tour) names = [[13, 49, 'EU'], [112, 3, 'ASEAN'], [-100, 45, 'USMCA'], [-57, -17, 'MERCOSUR'], [20, 8, 'AU']].map(([lon, lat, text]) => ({ lon, lat, text }));
    }
    if (tour && tour.line === 'tord') names.push({ lon: -46.6, lat: 27, text: '1494年の線', dodge: true });
    map.setMotion([], names); map.setMarkers(pins);
  }
  function drawKey() {
    const k = [], sq = (c, t) => k.push(`<span><i class="sq" style="--z:${c}"></i>${t}</span>`), c = one();
    if (mode === 'off' && c) { sq(O[c].color, `${O[c].name}だけが公用語`); sq(mixc(O[c].color, NONE, .42), 'ほかの言葉も公用語'); }
    if (mode === 'union' && !cur && !tour && c && U[c].k1) { sq(U[c].color, U[c].k1); sq(mixc(U[c].color, NONE, .45), U[c].k2); }
    if (mode === 'union' && tour) { const [a, b] = tour.codes; sq(PICK, '両方に入る'); sq(U[a].color, U[a].name + 'だけ'); sq(U[b].color, U[b].name + 'だけ'); }
    $('#key').hidden = !k.length || !onMap(); $('#key').innerHTML = k.join('');
  }
  $('#layers').addEventListener('click', e => { const b = e.target.closest('[data-layer]'); if (!b) return; const n = b.dataset.layer; layers[n] = !layers[n]; b.setAttribute('aria-pressed', layers[n]); if (n === 'border') map.show('border', layers.border); else marks(); });
  $('#zoom').addEventListener('click', e => { const z = e.target.dataset.zoom; if (z) { if (+z) map.zoomBy(+z); else map.view(HOME[mode] || null); } });
  function focusSpot(id, fromMap) {
    if (mode === 'nation') { const it = item(id); if (it) pick([it.g], null, cur === id && fromMap ? null : id); return; }
    if (mode === 'isles') { if (J[id]) { if (one() !== id) choose(id); } else location.hash = '#nation/jpland/' + id; return; }
    const s = D.sites.concat(D.langSpots).find(x => x.id === id && spots().includes(x)); if (!s) return;
    $$('.spot').forEach(x => x.classList.toggle('on', x.dataset.id === id));
    const el = $(`.spot[data-id="${id}"]`); if (el && fromMap) el.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'nearest', inline: 'center' });
    if (!fromMap) map.view({ lon: s.lon, lat: s.lat, zoom: 4 });
  }

  /* ==== 系統図と断面図 ==== */
  const small = () => innerWidth < 760;
  const pressable = (el, f) => { el.addEventListener('click', e => { const c = e.target.closest('[data-code]'); if (c) f(c.dataset.code, false); }); el.addEventListener('keydown', e => { const c = e.target.closest('[data-code]'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); f(c.dataset.code, true); } }); };
  const refocus = (el, c, key) => { if (key) { const n = $(`[data-code="${c}"][tabindex]`, el); if (n) n.focus({ preventScroll: true }); } };
  pressable($('#tree-fig'), (c, k) => { choose(c); refocus($('#tree-fig'), c, k); });
  pressable($('#sea-fig'), (c, k) => { choose(c); refocus($('#sea-fig'), c, k); });
  /* スマホの縦では、文字が読めるように組みなおした図を使う */
  const upright = matchMedia('(max-width: 760px) and (orientation: portrait)'); upright.addEventListener('change', () => { if (mode === 'tree') drawTree(); if (mode === 'sea') drawSea(); if (mode === 'isles' && map && !sel.length) home(); });
  function drawTree() { $('#tree-fig').innerHTML = faithTree(TREE, { on: faithOn(), small: upright.matches }); }
  function drawSea() {
    const z = SS.at(nmile), c = D.canAt[z], cls = { '○': 'o', '×': 'x', '△': 't' }, box = $('#sea-fig');
    box.innerHTML = seaSection(S, { on: one(), nm: nmile, small: upright.matches }) + `<div class="can"><h2>外国の船にできること<b>${S[z].name}では</b></h2>${D.can.map(([k, n]) => `<div class="${cls[c[k][0]]}"><i>${c[k][0]}</i>${n}<small>${c[k][1]}</small></div>`).join('')}</div>`;
    slider.value = nmile; $('#tm-out').innerHTML = `${Math.round(nmile)}海里<small>約${Math.round(nmile * 1.852)}km</small>`;
  }
  let raf = 0;
  function sail(v) {
    nmile = Math.max(1, Math.min(SS.max, v)); const z = SS.at(nmile);
    if (one() !== z || tour) { tour = null; sel = [z]; mark(); render(); } else drawSea();
  }
  function stop() { cancelAnimationFrame(raf); raf = 0; const b = $('#play'); b.classList.remove('on'); b.setAttribute('aria-label', '船を動かす'); }
  slider.addEventListener('input', () => { stop(); sail(+slider.value); });
  $('#play').addEventListener('click', () => {
    if (raf) { stop(); return; }
    let v = nmile >= SS.max - 1 ? 1 : nmile, last = 0; const b = $('#play'); b.classList.add('on'); b.setAttribute('aria-label', '止める');
    /* 画面での速さが同じになるように、海岸の近くはゆっくり進める */
    const go = t => { const dt = last ? Math.min(60, t - last) : 0; last = t; v += dt * (v < 24 ? .008 : .05); sail(v); if (v < SS.max) raf = requestAnimationFrame(go); else stop(); };
    raf = requestAnimationFrame(go);
  });
  $('#tm-ticks').innerHTML = [[1, '海岸'], [100, '100海里'], [200, '200海里'], [250, '']].map(([v, s]) => `<i style="left:${100 * (v - 1) / 249}%">${s}</i>`).join('');

  /* ==== 図の下の帯 ==== */
  const figCard = k => `<div class="fig wide-f"><h3>${fig.title(k)}</h3>${fig(k)}</div>`;
  const spotCard = (s, sub) => `<button type="button" class="spot${cur === s.id ? ' on' : ''}" data-id="${s.id}"><b>${s.n}</b><small>${sub || s.c}</small><span>${fmt(s.f)}</span></button>`;
  const bar = (attr, n, v, max, color, text, off) => `<button type="button" class="bar" ${attr}${off ? ' disabled' : ''}><span>${n}</span><span class="tr"><i style="--v:${v / max};--z:${color}"></i><b>${text}</b></span></button>`;
  const barCard = (title, rows) => `<div class="bars solo pop"><h3>${title}</h3>${rows}</div>`;
  const FN = [['chr', 23, '約23億人', '#3f7fd6'], ['isl', 20, '約20億人', '#2f9d68'], [null, 19, '約19億人', '#a9b4b8', '特定の宗教なし'], ['hindu', 12, '約12億人', '#e24f7f'], ['bud', 3.2, '約3億人', '#f0912c'], ['jew', .15, '約1500万人', '#8ea1aa']];
  const believers = () => barCard('信者の数をくらべる（2020年）', FN.map(([id, v, t, c, n]) => bar(id ? `data-fg="${id}"` : '', n || (F[id] ? F[id].name : D.faithGroups.find(g => g.id === id).name), v, 23, c, t, !id)).join(''));
  const POP = { eu: 4.5, asean: 7, usmca: 5.2, mercosur: 2.8, au: 15.5, al: 5, opec: 5.1, nato: 9.9, oecd: 14, brics: 39.5 };
  const people = () => barCard('加盟国の人口をくらべる（2025年）', UC.slice().sort((a, b) => POP[b] - POP[a]).map(u => bar(`data-code="${u}"`, U[u].name, POP[u], 39.5, U[u].color, `${POP[u]}億人`)).join(''));
  const speakers = () => barCard('公用語にしている国や地域の数', D.offOrder.map(o => [o, speak(o).filter(k => k !== 'PR').length]).sort((a, b) => b[1] - a[1]).map(([o, v]) => bar(`data-code="${o}"`, O[o].name, v, 56, O[o].color, v)).join(''));
  function drawStrip() {
    let title, html; const c = one();
    if (mode === 'faith' || mode === 'tree') {
      const g = c && D.faithGroups.find(x => x.codes.includes(c)), isl = sel.length && sel.every(x => D.faithGroups[1].codes.includes(x));
      const figs = tour && tour.fig ? [tour.fig, 'build'] : isl ? ['five', 'food'] : ['hindu', 'jew'].includes(c) ? ['food', 'build'] : ['build', 'food'];
      const sp = mode === 'faith' ? spots() : [];
      title = sp.length ? `${c ? F[c].name : '選んだ宗教'}の聖地としくみ<small>場所を押すと、地図が動く</small>` : '宗教と暮らし'; html = sp.map(s => spotCard(s)).join('') + figs.map(figCard).join('') + (g ? '' : believers()) + (sel.length ? '' : figCard('five'));
    } else if (mode === 'lang') {
      const ie = D.langGroups[0].codes, f = tour ? (tour.fig ? [tour.fig] : ['three', 'lima']) : c === 'austro' ? ['lima'] : ie.includes(c) || c === 'ural' || c === 'altai' ? ['three'] : c ? [] : ['three', 'lima'];
      title = c && !tour ? `${L[c].name}の言葉で、目立つ所<small>押すと、地図が動く</small>` : '似ている言葉をくらべる'; html = spots().map(s => spotCard(s)).join('') + f.map(figCard).join('');
    } else if (mode === 'off') { title = '公用語をくらべる<small>押すと、その言葉の地図になる</small>'; html = speakers() + figCard('berlin'); }
    else if (mode === 'nation') {
      const t = c && itemsOf(c), f = c ? (c === 'line' ? ['kinds', 'berlin'] : ['mount', 'river'].includes(c) ? ['kinds'] : c === 'colony' ? ['berlin'] : c === 'jpland' ? ['state'] : []) : ['state', 'kinds', 'berlin'];
      title = c ? `${NA[c].name}の例<small>押すと、地図が動いて説明が出る</small>` : '国と国境のしくみ'; html = (t ? t.map(s => spotCard(s)).join('') : '') + f.map(figCard).join('');
    } else if (mode === 'union') { title = '国家群をくらべる<small>押すと、その地図になる</small>'; html = (c === 'eu' ? figCard('eu') : '') + people() + (c === 'eu' ? '' : figCard('eu')); }
    else { title = '海の広さをくらべる'; const f = tour ? [tour.fig].concat(['miles', 'twelve', 'okino'].filter(k => k !== tour.fig)) : mode === 'sea' ? ['miles', 'twelve', 'fish'] : c === 'okino' ? ['okino', 'twelve'] : ['twelve', 'okino', 'miles']; html = f.map(figCard).join(''); }
    strip.innerHTML = `<h2>${title}</h2><div class="cards figs-row">${html}</div>`;
  }
  strip.addEventListener('click', e => {
    const s = e.target.closest('[data-id]'), c = e.target.closest('[data-code]'), g = e.target.closest('[data-fg]');
    if (s) { focusSpot(s.dataset.id); toMap(); }
    if (c) { choose(c.dataset.code); toMap(); }
    if (g) { const id = g.dataset.fg, x = D.faithGroups.find(y => y.id === id); pick(x ? x.codes : [id]); toMap(); }
  });

  /* ==== 解説 ==== */
  const TOURS = { faith: D.faithTours, tree: D.faithTours, lang: D.langTours, off: D.langTours, nation: D.nationTours, union: D.unionTours, sea: D.seaTours, isles: D.seaTours };
  const tours = () => tourList(TOURS[mode], tour, tourBody);
  const head = (name, sub, color) => `<div class="lf-head" style="${zs(color)}"><h2>${name}</h2>${sub ? `<p>${sub}</p>` : ''}</div>`;
  const dl = L2 => `<dl>${L2.filter(x => x[1]).map(([a, b]) => `<dt>${a}</dt><dd>${fmt(b)}</dd>`).join('')}</dl>`;
  const trap = s => `<p class="p-trap"><b>間違えやすい点</b>${fmt(s)}</p>`;
  const pFig = k => `<figure class="p-fig" style="margin:0 0 16px">${fig(k)}<figcaption>${fig.title(k)}</figcaption></figure>`;
  const link = a => a ? `<a class="p-link" href="${a[0]}">${a[1]}</a>` : '';
  const intro = (h, p, extra) => `<div class="p-intro"><h2>${h}</h2><p>${p}</p></div>${tours()}${extra || ''}`;
  const splits = (t, R) => `<h3 class="p-sec">${t}</h3><ul class="split">${R.map(([a, b]) => `<li style="grid-template-columns:1fr"><span><b>${a}</b><br>${fmt(b)}</span></li>`).join('')}</ul>`;
  const faithRows = () => `<h3 class="p-sec">宗教のまとまり</h3><ul class="split wide-k">${D.faithGroups.map(g => goRow(`data-grp="${g.id}"`, `<i class="box-k" style="${zs(F[g.codes[0]].color)}"></i>`, `<b>${g.name}</b><br>${g.num}`)).join('')}</ul>`;
  const INTRO = {
    faith: () => intro('宗教を選ぶ', '上の帯か地図を押すと、その宗教の地域だけが光り、広まった道と聖地が出る。「キリスト教」などの名前を押すと、まとめて光る。', faithRows() + splits('2つに分けて覚える', [['世界宗教', '[[キリスト教]]・[[イスラム教]]・[[仏教]]。民族をこえて広まった。'], ['民族宗教', '[[ヒンドゥー教]]・[[ユダヤ教]]・[[神道]]など。1つの民族の暮らしと結びついている。']])),
    tree: () => intro('宗教のつながりを見る', '右の名札を押すと、その宗教が、どこから分かれてきたのかが光る。上の3つの宗教は、同じ神を信じるなかま。下の宗教は、インドでうまれたなかま。', faithRows() + `<p class="note"><b>図の見かた</b>${D.treeNote}点線は、教えを受けついだという関係を表す。</p>`),
    lang: () => intro('語族を選ぶ', '語族は、もとが同じ言葉のまとまり。はなれた国が同じ色になっている所には、人の移動の歴史がある。', splits('文字も手がかりになる', [['ラテン文字', '西ヨーロッパ、アメリカ、アフリカの多くの国、[[トルコ]]、[[ベトナム]]'], ['キリル文字', '[[ロシア]]、ブルガリア、セルビア、モンゴルなど'], ['アラビア文字', 'アラブの国ぐに、イラン、パキスタン'], ['そのほか', '漢字、ハングル、デーヴァナーガリー文字（ヒンディー語）など']])),
    off: () => intro('公用語を選ぶ', '公用語は、国が役所や学校で使うと決めた言葉。ヨーロッパの言葉が遠くの国で使われるのは、[[植民地]]だった歴史があるから。'.replace(/\[\[|\]\]/g, ''), ''),
    nation: () => intro('問題の原因か、国境の種類を選ぶ', '地図の色は、対立のおもなもとを表す。じっさいには、いくつもの原因が重なっている。', `<p class="note"><b>民族と国家</b>${fmt('世界の民族は数千といわれ、国は200ほど。だから、ほとんどの国が[[多民族国家]]になる。')}</p>`),
    union: () => intro('国家群か、国を選ぶ', '国家群を選ぶと、加盟国だけが光る。地図で国を押すと、その国が入っている国家群がわかる。', splits('結びつきの強さで分ける', [['いちばん強い', '[[EU]]。人も物もお金も、自由に動く。'], ['貿易を自由にする', '[[USMCA]]、MERCOSUR、ASEAN'], ['話し合う・協力する', '[[OPEC]]、アラブ連盟、AU、OECD、BRICS'], ['軍事で助け合う', '[[NATO]]']])),
    sea: () => intro('範囲を選ぶか、船を動かす', '下のつまみで外国の船を動かすと、岸からの距離によって、できることが変わる。横の長さは、見やすいように縮めてある。', splits('数字で覚える', [['12海里', '[[領海]]。国の主権がおよぶ。'], ['24海里', '[[接続水域]]。取りしまりができる。'], ['200海里', '[[排他的経済水域]]。資源は沿岸の国のもの。']])),
    isles: () => intro('島を選ぶ', '島のまわり200海里までの海が、その島の色で塗ってある。小さな島が、広い海をもたらしていることがわかる。', splits('日本の東西南北のはし', [['東', '[[南鳥島]]（東京都）'], ['西', '[[与那国島]]（沖縄県）'], ['南', '[[沖ノ鳥島]]（東京都）'], ['北', '[[択捉島]]（北海道）']]))
  };
  const other = c => mode === 'faith' ? `<div class="p-btns"><button type="button" class="btn" data-look="${c}">地図を寄せる</button><button type="button" class="btn" data-go="#tree/${c}">系統図で見る</button></div>` : `<div class="p-btns"><button type="button" class="btn" data-go="#faith/${c}">地図で見る</button></div>`;
  const faithPanel = c => { const f = F[c], g = D.faithGroups.find(x => x.codes.includes(c)); return groupUp(g, F[g.codes[0]].color) + head(f.name, g.name, f.color) + `<div class="p-body"><p class="p-catch">${f.catch}</p>${dl([['教え', f.belief], ['暮らし', f.life], ['多い所', f.where], ['広まった理由', f.why]])}${trap(f.trap)}${other(c)}</div>`; };
  const groupPanel = g => head(g.name, g.num, F[g.codes[0]].color) + `<div class="p-body"><p style="margin-bottom:12px">${fmt(g.text)}</p><ul class="facts">${g.facts.map(x => `<li>${fmt(x)}</li>`).join('')}</ul><h3 style="font-size:12.5px;color:var(--ink2);margin-bottom:4px">中のちがい</h3><div class="iss">${g.codes.map(c => `<button type="button" data-code="${c}"><span>${F[c].name}<br><small style="text-align:left;display:block">${F[c].catch}</small></span></button>`).join('')}</div><div class="p-btns"><button type="button" class="btn" data-go="#${mode === 'faith' ? 'tree' : 'faith'}/${g.codes.join('+')}">${mode === 'faith' ? '系統図で見る' : '地図で見る'}</button></div></div>`;
  const langPanel = c => { const l = L[c]; return head(l.name, l.full, l.color) + `<div class="p-body"><p class="p-catch">${l.catch}</p>${dl([['おもな言葉', l.words], ['話されている所', l.where], ['覚えておくこと', l.note]])}${trap(l.trap)}</div>`; };
  const offPanel = c => { const o = O[c]; return head(o.name, `${speak(c).filter(k => k !== 'PR').length}の国や地域の公用語`, o.color) + `<div class="p-body"><p class="p-catch">${o.catch}</p>${dl([['広まった理由', o.why], ['おもな国', o.note]])}${trap(o.trap)}<p style="font-size:12.5px;color:var(--ink2)">法律で定めていなくても、事実上の公用語になっている国（アメリカ、イギリス、オーストラリアなど）をふくめた。</p></div>`; };
  const list = L2 => `<div class="iss">${L2.map(i => `<button type="button" data-item="${i.id}"><span>${i.n}</span><small>${i.c}</small></button>`).join('')}</div>`;
  const nationPanel = c => { const n = NA[c]; return head(n.name, n.kind || '', n.color) + `<div class="p-body"><p class="p-catch">${n.catch}</p><p style="margin-bottom:14px">${fmt(n.text)}</p>${trap(n.trap)}<h3 style="font-size:12.5px;color:var(--ink2)">例を押すと、地図が動く</h3>${list(itemsOf(c))}</div>`; };
  const itemPanel = i => `<button type="button" class="back" data-up>${NA[i.g].name}の一覧へ</button>` + `<div style="margin-top:12px">${head(i.n, i.c, NA[i.g].color)}</div><div class="p-body">${i.kind === 'issue' ? dl([['だれの問題か', i.f], ['なぜおきたか', i.why], ['いま', i.now]]) : i.kind === 'land' ? `<p class="p-rule">${fmt(i.f)}</p>${dl([['これまで', i.why], ['いま', i.now]])}` : `<p class="p-rule">${NA[i.g].kind}</p><p style="margin-bottom:14px">${i.f}。</p>`}${i.t === 'jpland' ? '<p style="font-size:12.5px;color:var(--ink2)">日本政府（外務省）の立場をまとめた。</p>' : ''}</div>`;
  const mem = u => `<div class="mem">${members(u).map(k => `<button type="button" data-land="${k}"${second(u).includes(k) ? ' class="m2"' : ''}>${nm(k)}</button>`).join('')}</div>`;
  const unionPanel = c => { const u = U[c]; return head(u.name, `${u.full}　${u.y}`, u.color) + `<div class="p-body"><p class="p-catch">${u.catch}</p>${dl([['目的', u.aim], ['いま', u.now], ['本部', u.hq]])}${trap(u.trap)}${link(u.link)}<h3 style="font-size:12.5px;color:var(--ink2)">加盟国${c === 'eu' ? '（点線はユーロを使わない国）' : ''}</h3>${mem(c)}</div>`; };
  const landPanel = k => { const u = unionsOf(k), l = langsOf(k); return `<button type="button" class="back" data-home>国家群の地図へ</button><div class="cr-head" style="margin-top:12px"><h2>${nm(k)}</h2><p>${u.length ? `${u.length}の国家群に入っている` : 'ここで扱う10の国家群には、入っていない'}</p></div><div class="p-body"><div class="iss">${u.map(x => `<button type="button" data-code="${x}"><span>${U[x].name}</span><small>${U[x].full}</small></button>`).join('')}</div>${l.length ? dl([['公用語', l.map(o => O[o].name).join('、') + '（英・仏・西・葡・アラビア語のうち）']]) : ''}</div>`; };
  const seaPanel = c => { const s = S[c]; return head(s.name, s.range, s.color) + `<div class="p-body"><p class="p-catch">${s.catch}</p>${dl([[c === 'high' ? 'どの国も' : '沿岸の国は', s.right], ['ほかの国は', s.other]])}${trap(s.trap)}</div>`; };
  const islePanel = c => { const s = J[c]; return head(s.name, s.full, s.color) + `<div class="p-body"><p class="p-catch">${s.catch}</p><p style="margin-bottom:14px">${fmt(s.text)}</p><p class="p-rule">この島${c === 'main' ? 'じま' : ''}に近い海　約${c === 'okino' ? 40 : ZN.sea.area[c][0]}万km²<br><span style="font-weight:500;font-size:13px;color:var(--ink2)">日本の国土は約38万km²${c === 'okino' ? '' : '。海の広さは、この地図で計算した目安'}</span></p>${c === 'north' ? '<div class="p-btns"><button type="button" class="btn" data-go="#nation/jpland/hoppo">領土の問題として見る</button></div>' : ''}</div>`; };
  function tourBody(t) {
    let more = '';
    if (mode === 'faith' || mode === 'tree') more = `<ul class="facts">${sel.map(c => `<li><b>${F[c].name}</b>　${F[c].catch}</li>`).join('')}</ul>${t.tree ? `<div class="p-btns"><button type="button" class="btn" data-go="#${mode === 'tree' ? 'faith' : 'tree'}/${sel.join('+')}">${mode === 'tree' ? '地図で見る' : '3つの宗教のつながりを見る'}</button></div>` : ''}`;
    else if (mode === 'nation' && cur) { const i = item(cur); more = dl([['だれの問題か', i.f], ['いま', i.now]]); }
    else if (mode === 'nation') more = list(itemsOf(sel[0]));
    else if (mode === 'lang' || mode === 'off') more = `<ul class="facts">${sel.map(c => `<li><b>${DICT[mode][c].name}</b>　${DICT[mode][c].catch}</li>`).join('')}</ul>`;
    else if (mode === 'union') { const [a, b] = t.codes, A = members(a), B = members(b), li = (h, K) => `<dt>${h}（${K.length}）</dt><dd>${K.map(nm).join('、')}</dd>`; more = `<dl>${li('両方に入る', A.filter(k => B.includes(k)))}${li(U[a].name + 'だけ', A.filter(k => !B.includes(k)))}${li(U[b].name + 'だけ', B.filter(k => !A.includes(k)))}</dl>`; }
    return `${t.fig ? pFig(t.fig) : ''}${link(t.link)}${more}`;
  }
  const PANEL = { faith: faithPanel, tree: faithPanel, lang: langPanel, off: offPanel, nation: nationPanel, union: unionPanel, sea: seaPanel, isles: islePanel };
  function drawPanel() {
    const c = one(), g = (mode === 'faith' || mode === 'tree') && D.faithGroups.find(x => same(sel, x.codes));
    panel.innerHTML = tour ? INTRO[mode]() : cur && mode === 'nation' ? itemPanel(item(cur)) : cur && mode === 'union' ? landPanel(cur) : g ? groupPanel(g) : c ? PANEL[mode](c) : sel.length ? head(sel.map(x => F[x].name).join('・'), '', F[sel[0]].color) + `<div class="p-body"><ul class="facts">${sel.map(x => `<li><b>${F[x].name}</b>　${F[x].catch}</li>`).join('')}</ul></div>` : INTRO[mode]();
    panelTop(!tour && (cur || sel.length) && ['home', mode === 'union' ? '見どころの一覧へ' : 'すべて表示']); dressKeys(panel);
  }
  const toPanel = () => { if (innerWidth <= 1080) panel.scrollIntoView({ block: 'start' }); };      // 解説が地図の下にある画面では、解説の先頭を見せる
  panel.addEventListener('click', e => {
    const got = k => { const x = e.target.closest(`[data-${k}]`); return x ? x.dataset[k] : null; }; let v;
    if ((v = got('tour')) != null) startTour(TOURS[mode][+v]);
    else if ((v = got('grp')) != null) { pick(D.faithGroups.find(g => g.id === v).codes); toPanel(); }
    else if ((v = got('code')) != null) { choose(v); toMap(); }
    else if ((v = got('item')) != null) { pick([item(v).g], null, v); toMap(); }
    else if ((v = got('land')) != null) { pick([], null, v); toMap(); }
    else if ((v = got('look')) != null) { map.view(F[v].look); toMap(); }
    else if ((v = got('go')) != null) { if (location.hash === v) route(); else location.hash = v; toMap(); }
    else if (got('up') != null) pick(sel);
    else if (got('home') != null) { const back = tour && origin; if (back && back !== mode) enter(back); pick([]); if (back && onMap()) home(); }
  });
  function startTour(t) {
    /* 見どころが別の見かた（公用語、日本の海など）のときは、先に切り替える。閉じるときは、もとの見かた（origin）に戻す */
    const m = t.view && typeof t.view === 'string' ? t.view : mode;
    if (!tour) origin = mode; if (m !== mode) enter(m);
    pick(t.codes || (t.code ? [t.code] : []), t, t.id); if (mode === 'sea' && t.code && SS.mid[t.code]) { nmile = SS.mid[t.code]; drawSea(); }
    const v = t.at || (typeof t.view === 'object' ? t.view : HOME[mode]); if (onMap()) map.view(v || null);
  }
  const toMap = () => { if (innerWidth <= 1080) showFig($$('.stage').find(x => !x.hidden)); };

  /* ==== 描き直し ==== */
  function render() {
    drawLegend(); legend.classList.toggle('has', sel.length > 0);
    $$('[data-code]', legend).forEach(b => b.setAttribute('aria-pressed', sel.includes(b.dataset.code)));
    $$('[data-group]', legend).forEach(b => b.setAttribute('aria-pressed', same(sel, D.faithGroups.find(g => g.id === b.dataset.group).codes)));
    $('#stage').hidden = !onMap(); $('.mapbox').classList.toggle('near', mode === 'isles'); $('#tree-fig').hidden = mode !== 'tree'; $('#sea-fig').hidden = $('#time').hidden = mode !== 'sea';
    $$('#layers [data-layer]').forEach(b => { b.hidden = !b.dataset.for.split(' ').includes(mode) || (mode === 'faith' && b.dataset.layer !== 'border' && !sel.length); b.setAttribute('aria-pressed', layers[b.dataset.layer]); });
    if (onMap()) { map._resize(); paint(); } else if (mode === 'tree') drawTree(); else drawSea();
    drawKey(); drawPanel(); drawStrip(); dressKeys(strip);
    const on = $('[data-code][aria-pressed=true]', legend);
    if (on && legend.scrollWidth > legend.clientWidth) { const b = on.getBoundingClientRect(), r = legend.getBoundingClientRect(); if (b.left < r.left + 8 || b.right > r.right - 8) legend.scrollLeft += b.left - r.left - r.width / 2 + b.width / 2; }
  }

  /* ==== 一覧表 ==== */
  function renderList() {
    const h = (hs, ws) => `<colgroup>${ws.map(w => `<col style="width:${w}">`).join('')}</colgroup><thead><tr>${hs.map(x => `<th>${x}</th>`).join('')}</tr></thead>`;
    const row = (href, n, color, cells) => `<tr><th scope="row"><button type="button" data-open="${href}" style="${zs(color)}"><span class="nm">${n}</span></button></th>${cells.map(c => `<td>${fmt(c)}</td>`).join('')}</tr>`;
    const tbl = (hs, ws, body) => `<div class="box list lf-t"><table>${h(hs, ws)}<tbody>${body}</tbody></table></div>`, sec = (n, k, t) => `<tr class="g"><th colspan="${k}">${n}${t ? `<span class="g-rule">${fmt(t)}</span>` : ''}</th></tr>`;
    $('#list').innerHTML = `<h2>民族・宗教・国家の一覧</h2><p class="lead">赤シートで赤い語が隠れ、押すと1つずつ出る。左の名前を押すと、地図や図で開く。</p>
      <h3>宗教</h3>${tbl(['宗教', '教え', '暮らし', '多い所', '広まった理由', '間違えやすい点'], ['160px', '19%', '19%', '15%', '18%', 'auto'], D.faithGroups.map(g => sec(g.name, 6, g.num) + g.codes.map(c => row('#faith/' + c, F[c].name, F[c].color, [F[c].belief, F[c].life, F[c].where, F[c].why, F[c].trap])).join('')).join(''))}
      <h3>語族</h3>${tbl(['語族', 'おもな言葉', '話されている所', '覚えておくこと', '間違えやすい点'], ['190px', '25%', '20%', '22%', 'auto'], D.langGroups.map(g => sec(g.name, 5) + g.codes.map(c => row('#lang/' + c, L[c].name, L[c].color, [L[c].words, L[c].where, L[c].note, L[c].trap])).join('')).join(''))}
      <h3>公用語</h3>${tbl(['言葉', '広まった理由', 'おもな国', '間違えやすい点'], ['160px', '30%', '32%', 'auto'], D.offOrder.map(c => row('#off/' + c, O[c].name, O[c].color, [O[c].why, O[c].note, O[c].trap])).join(''))}
      <h3>民族問題</h3>${tbl(['場所', '国', 'だれの問題か', 'なぜおきたか', 'いま'], ['190px', '14%', '20%', '28%', 'auto'], D.nationGroups[0].codes.map(g => sec(NA[g].name, 5, NA[g].catch) + D.issues.filter(i => i.g === g).map(i => row(`#nation/${g}/${i.id}`, i.n, NA[g].color, [i.c, i.f, i.why, i.now])).join('')).join(''))}
      <h3>国境と領土</h3>${tbl(['名前', '国・場所', '特徴'], ['240px', '32%', 'auto'], D.nationGroups.slice(1).flatMap(g => g.codes).map(g => sec(NA[g].name, 3, NA[g].kind || NA[g].catch) + itemsOf(g).map(i => row(`#nation/${g}/${i.id}`, i.n, NA[g].color, [i.c, i.f + '。' + (i.why || '')])).join('')).join(''))}
      <h3>国家群</h3>${tbl(['国家群', '正式な名前と本部', '目的', 'いま', '間違えやすい点'], ['150px', '18%', '23%', '23%', 'auto'], D.unionGroups.map(g => sec(g.name, 5) + g.codes.map(c => row('#union/' + c, U[c].name, U[c].color, [`${U[c].full}<br>${U[c].y}<br>${U[c].hq}`, U[c].aim, U[c].now, U[c].trap])).join('')).join(''))}
      <h3>領土と海</h3>${tbl(['範囲', 'どこまで', '沿岸の国は', 'ほかの国は', '間違えやすい点'], ['180px', '20%', '20%', '22%', 'auto'], D.seaOrder.map(c => row('#sea/' + c, S[c].name, S[c].color, [S[c].range.replace(/(\d+海里)/, '[[$1]]'), S[c].right, S[c].other, S[c].trap])).join(''))}
      <h3>用語</h3><div class="box list tm"><table>${h(['用語', '意味'], ['250px', 'auto'])}<tbody>${[...new Set(D.terms.map(t => t[2]))].map(k => sec(k, 2) + D.terms.filter(t => t[2] === k).map(t => `<tr><th scope="row" class="pl">${t[0]}</th><td>${fmt(t[1])}</td></tr>`).join('')).join('')}</tbody></table></div>`;
    dressKeys($('#list'));
    $('#list').onclick = e => { const b = e.target.closest('[data-open]'); if (b) location.hash = b.dataset.open; };
  }

  /* ==== クイズ ==== */
  let Qz = null; const Q = 10;
  const NEAR = { cath: ['prot', 'orth'], prot: ['cath', 'orth'], orth: ['cath', 'prot'], sunni: ['shia', 'hindu'], shia: ['sunni', 'orth'], thera: ['maha', 'tibet', 'hindu'], maha: ['thera', 'tibet'], tibet: ['maha', 'thera'], hindu: ['sikh', 'thera'], jew: ['shia', 'orth'], sikh: ['hindu', 'tibet'], germ: ['latin', 'slav'], latin: ['germ', 'slav'], slav: ['germ', 'altai'], indo: ['drav', 'altai'], altai: ['ural', 'sino'], ural: ['altai', 'slav'], sino: ['tai', 'altai'], austro: ['aa', 'tai'], afro: ['niger', 'indo'], niger: ['afro', 'nilo'], drav: ['indo', 'austro'], indig: ['latin', 'austro'], iso: ['sino', 'altai'], ieo: ['germ', 'slav'], tai: ['aa', 'sino'], aa: ['tai', 'austro'], nilo: ['niger', 'afro'], khoi: ['niger', 'nilo'] };
  const four = (all, c, near) => { const n = shuffle((near || []).filter(x => x !== c && all.includes(x))).slice(0, 2), o = n.concat(shuffle(all.filter(x => x !== c && !n.includes(x)))).slice(0, 3).concat(c); return all.filter(x => o.includes(x)); };
  const plain = s => s.replace(/\[\[|\]\]/g, '');
  /* 「だれの問題か」の文に答えの名前が入っているものは、出さない */
  const WHO = D.issues.filter(i => !plain(i.f).includes(i.n.replace(/人$/, '').slice(0, 3)) && !/バスク/.test(i.n)).map(i => i.id), BD = D.borders.map(b => b.id), SHIP = ['terr', 'cont', 'eez', 'high'];
  /* 系統図の問題では、選択肢の名札を隠す。線だけでは区別できない宗教は、同じなかまを選択肢に入れない */
  const CLOSE = ['cath', 'orth', 'sunni', 'shia', 'thera'], kin = c => D.faithGroups.find(g => g.codes.includes(c)).id;
  function startQuiz() {
    const big = FC.filter(c => c !== 'jew' && c !== 'sikh'), f = shuffle(big), fh = shuffle(FC.filter(c => c !== f[0])), l = shuffle(LC.filter(c => ZN.lang.share[c] >= .4)), lh = shuffle(LC.filter(c => c !== l[0])), i = shuffle(D.issues.map(x => x.id)), w = shuffle(WHO.filter(x => x !== i[0])), u = shuffle(UC), b = shuffle(BD), s = shuffle(SHIP)[0], sh = shuffle(D.seaOrder)[0];
    const iss = D.issues.map(x => x.id), bopt = c => { const t = item(c).t; return four(BD, c, BD.filter(x => item(x).t === t)); };
    const coin = (x, y) => Math.random() < .5 ? x : y, mile = { terr: [2, 11], cont: [14, 23], eez: [40, 190], high: [210, 245] }[s];
    Qz = { i: 0, res: [], ans: null, qs: shuffle([
      { kind: 'fmap', c: f[0], opts: four(FC, f[0], NEAR[f[0]]) }, coin({ kind: 'fhint', c: fh[0], opts: four(FC, fh[0], NEAR[fh[0]]) }, { kind: 'tree', c: fh[0], opts: four(FC.filter(x => x === fh[0] || !CLOSE.includes(fh[0]) || kin(x) !== kin(fh[0])), fh[0], NEAR[fh[0]]) }),
      { kind: 'lmap', c: l[0], opts: four(LC, l[0], NEAR[l[0]]) }, coin({ kind: 'lhint', c: lh[0], opts: four(LC, lh[0], NEAR[lh[0]]) }, (c => ({ kind: 'omap', c, opts: four(D.offOrder, c, []) }))(shuffle(D.offOrder)[0])),
      { kind: 'imap', c: i[0], opts: four(iss, i[0], iss.filter(x => item(x).g === item(i[0]).g)) }, coin({ kind: 'who', c: w[0], opts: four(WHO, w[0], WHO.filter(x => item(x).g === item(w[0]).g)) }, { kind: 'border', c: b[0], opts: bopt(b[0]) }),
      { kind: 'umap', c: u[0], opts: four(UC, u[0], []) }, { kind: 'uhint', c: u[1], opts: four(UC, u[1], []) }, { kind: 'ship', c: s, nm: mile[0] + Math.random() * (mile[1] - mile[0]), opts: SHIP }, { kind: 'shint', c: sh, opts: four(D.seaOrder, sh, []) }
    ]) };
    renderQuiz();
  }
  const best = () => +(store.get('chiri-culture-best') || 0);
  const QD = { fmap: F, fhint: F, tree: F, lmap: L, lhint: L, omap: O, umap: U, uhint: U, ship: S, shint: S }, HREF = { fmap: '#faith/', fhint: '#faith/', tree: '#tree/', lmap: '#lang/', lhint: '#lang/', omap: '#off/', umap: '#union/', uhint: '#union/', ship: '#sea/', shint: '#sea/' };
  const qn = (q, c) => QD[q.kind] ? QD[q.kind][c].name : item(c).n, qlink = q => HREF[q.kind] ? HREF[q.kind] + q.c : `#nation/${item(q.c).g}/${q.c}`;
  const why = q => QD[q.kind] ? `${QD[q.kind][q.c].catch}。` : item(q.c).kind === 'issue' ? plain(item(q.c).why) : `${item(q.c).c}の国境。${item(q.c).f}。`;
  const TITLE = { fmap: '光っている地域に多い宗教は？', fhint: 'この特徴に合う宗教は？', tree: '「？」に入る宗教は？', lmap: '光っている地域の言葉は、どの語族？', lhint: 'この特徴に合う言葉のなかまは？', omap: '光っている国ぐにの公用語は？', imap: '光っている所でおきた問題は？', who: 'この人びとが関係する問題は？', border: '線で示した国境は？', umap: '光っている国ぐにのまとまりは？', uhint: 'この説明に合う国家群は？', ship: '外国の船がいる所は？', shint: 'この説明に合う範囲は？' };
  function renderQuiz() {
    const el = $('#quiz');
    if (!Qz) {
      el.innerHTML = `<h2>民族・宗教・国家クイズ</h2><p class="lead">光っている宗教や語族、系統図の空らん、国境、国家群、船の位置などから10問。間違えた所は、最後に地図や図へ戻って見直せる。</p>
        <button type="button" class="btn main" data-start>10問はじめる</button>${best() ? `<p class="lead" style="margin-top:14px">これまでの最高　${best()} / ${Q}</p>` : ''}`; return;
    }
    if (Qz.i >= Q) {
      const ok = Qz.res.filter(Boolean).length, miss = Qz.qs.filter((q, i) => !Qz.res[i]), up = ok > best(); if (up) store.set('chiri-culture-best', ok);
      el.innerHTML = `<h2>結果</h2><p class="q-score">${ok}<small>/ ${Q}問正解${up ? '　最高記録' : ''}</small></p>
        ${miss.length ? `<ul class="q-miss lf">${miss.map(q => `<li><span><b>${qn(q, q.c)}</b><br>${why(q)}</span><a class="btn" href="${qlink(q)}">${['tree', 'ship', 'shint'].includes(q.kind) ? '図' : '地図'}で見直す</a></li>`).join('')}</ul>` : '<p class="lead">全問正解。</p>'}
        <button type="button" class="btn main" data-start>もう一度</button>`; return;
    }
    const q = Qz.qs[Qz.i], a = Qz.ans, done = a != null, right = a === q.c, hint = { fhint: 1, lhint: 1, uhint: 1, shint: 1, who: 1 }[q.kind], figure = q.kind === 'tree' || q.kind === 'ship';
    el.innerHTML = `<div class="q-bar" role="img" aria-label="${Q}問中${Qz.i + 1}問目">${Qz.qs.map((_, i) => `<i class="${i < Qz.res.length ? (Qz.res[i] ? 'o' : 'x') : i === Qz.i ? 'now' : ''}"></i>`).join('')}</div>
      <div class="box q-card"><h3><small>${Qz.i + 1} / ${Q}</small>${TITLE[q.kind]}</h3>
      ${hint ? `<p class="q-hint">${q.kind === 'who' ? plain(item(q.c).f) + '。' : QD[q.kind][q.c].hint}</p>` : figure ? `<div class="q-fig">${q.kind === 'tree' ? faithTree(TREE, { on: [q.c], ask: done ? null : q.c, hide: q.opts, small: upright.matches }) : seaSection(S, { nm: q.nm, on: done ? q.c : null, ask: !done, small: upright.matches })}</div>` : '<div class="q-map" id="q-map"></div>'}
      <div class="q-opts txt">${q.opts.map(c => `<button type="button" class="opt${done && c === q.c ? ' good' : done && c === a ? ' bad' : ''}" data-ans="${c}"${done ? ' disabled' : ''}>${qn(q, c)}</button>`).join('')}</div>
      <div aria-live="polite">${done ? `<div class="q-next"><p class="say" style="margin:0"><b class="${right ? 'o' : 'x'}">${right ? '正解' : '不正解'}</b>　${right ? '' : `正しくは${qn(q, q.c)}。`}${why(q)}</p><button type="button" class="btn main" data-next style="flex:none">${Qz.i + 1 < Q ? '次へ' : '結果を見る'}</button></div>` : ''}</div></div>`;
    if (figure) { const b = $('.q-fig', el), x = q.kind === 'tree' ? 1 : SS.X(q.nm) / 1100; b.scrollLeft = x * b.scrollWidth - b.clientWidth * (q.kind === 'tree' ? 1 : .5); }
    if (!hint && !figure) {
      const it = item(q.c), o = { center: innerWidth < 700 ? [150, 12] : [155, 12], muted: NONE, tint: .06 }; let m; const box = $('#q-map');
      if (q.kind === 'fmap') m = new GeoMap(box, Object.assign(o, { zones: ZN.faith, colors: Object.fromEntries(FC.map(c => [c, PICK])), active: [q.c], view: 0 }));
      else if (q.kind === 'lmap') m = new GeoMap(box, Object.assign(o, { zones: ZN.lang, colors: Object.fromEntries(LC.map(c => [c, PICK])), active: [q.c] }));
      else if (q.kind === 'imap') { m = new GeoMap(box, Object.assign(o, { zones: ZN.issue, colors: Object.fromEntries(D.issues.map(i => [i.id, PICK])), active: [q.c], center: it.p, zoom: Math.max(1.6, it.z * .6) })); m.setMarkers([{ id: q.c, lon: it.p[0], lat: it.p[1], label: done ? it.n : 'ここ', color: '#ffffff' }]); }
      else if (q.kind === 'border') { m = new GeoMap(box, Object.assign(o, { zones: ZN.issue, colors: Object.fromEntries(D.issues.map(i => [i.id, NONE])), lines: LINES, center: it.p, zoom: Math.max(1.8, it.z * .72) })); m.showLines([q.c]); }
      else { const c = {}, on = q.kind === 'omap' ? speak(q.c) : U[q.c].m.split(' ').concat(q.c === 'eu' ? second('eu') : []); Object.keys(W.rings).forEach(k => { c[k] = NONE; }); on.forEach(k => { c[k] = PICK; }); m = new GeoMap(box, Object.assign(o, { zones: W, colors: c, active: on })); }
      m.show('grid', false); if (q.kind !== 'fmap' && q.kind !== 'lmap') m.show('border', true);
    }
    if (done) { const n = $('[data-next]', el); n.focus({ preventScroll: true }); if (n.getBoundingClientRect().bottom > innerHeight) n.scrollIntoView({ block: 'end', behavior: 'smooth' }); }
  }
  $('#quiz').addEventListener('click', e => {
    if (e.target.closest('[data-start]')) startQuiz();
    const a = e.target.closest('[data-ans]'); if (a && !a.disabled) { Qz.ans = a.dataset.ans; Qz.res.push(Qz.ans === Qz.qs[Qz.i].c); renderQuiz(); }
    if (e.target.closest('[data-next]')) { Qz.i++; Qz.ans = null; renderQuiz(); }
  });

  /* ==== 画面の切り替え（番地がなければ宗教。#start、#faith/cath、#tree/orth、#lang/germ、#off/fr、#nation/rel/pale、#union/eu、#union/JP、#sea/eez、#isles/okino、#list、#quiz） ==== */
  let listed = false, drawn = null;
  function enter(m) {
    const keep = TAB[m] === 'faith' && TAB[mode] === 'faith'; mode = m; tour = null; cur = null; stop(); if (!keep) sel = [];
    $$('.tabs a').forEach(a => { if (a.hash === '#' + TAB[m]) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (drawn !== null && drawn !== m) { layers.names = layers.flows = layers.sites = layers.border = true; }
    drawn = m;
  }
  function route() {
    const [v, arg, id] = location.hash.slice(1).split('/'), name = DICT[v] || ['start', 'list', 'quiz'].includes(v) ? v : 'faith', shown = !!DICT[name];
    $$('.view').forEach(x => x.classList.toggle('on', x.id === 'v-' + (shown ? 'map' : name))); stop();
    if (!shown) $$('.tabs a').forEach(a => { if (a.hash === '#' + name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    window.scrollTo(0, 0);
    if (shown) {
      const first = !map, from = drawn; enter(name);
      if (first) { $('#stage').hidden = false; initMap(); }
      if (arg) { const c = arg.split('+').filter(x => DICT[name][x]); sel = name === 'faith' || name === 'tree' ? FC.filter(x => c.includes(x)) : c.slice(0, 1); if (name === 'union' && !c.length && N[arg]) cur = arg; if (name === 'nation' && id && item(id) && item(id).g === sel[0]) cur = id; } else sel = [];
      if (name === 'sea') nmile = SS.mid[sel[0]] || 6;
      render();
      if (onMap()) { const it = cur && name === 'nation' && item(cur); if (it) map.view({ lon: it.p[0], lat: it.p[1], zoom: it.z }); else if (from !== name || sel.length || HOME[name] || map.aimed) home(one()); }
      if (goTour != null) { startTour(TOURS[mode][+goTour]); toMap(); }
      goTour = null;
    }
    if (name === 'start' && !started) { renderStart(); started = true; }
    if (name === 'list' && !listed) { renderList(); listed = true; }
    if (name === 'quiz') renderQuiz();
  }
  addEventListener('hashchange', route);
  route();
})();
