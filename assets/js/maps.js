/* 地図と時差のページ。「地図」のタブ（#proj。図法の地図）と、「時差」のタブ（#map）の2つの図。「地図」が先で、ページを開いたときもこちらを出す（2027-01-01、本人の希望）。番地は、前に配ったリンクが切れないように、名前を入れかえても変えていない。文は maps-content.js、昼と夜の地図は daymap.js、図法の地図は projection.js */
(function () {
  'use strict';
  const { $, $$, fmt, inkOn, latlon, shuffle, dressKeys, tourPath, tourList, panelTop, showFig, startSheet, litUp, groupBtn, groupUp, goRow, pickRow, PICK_NOTE } = window.CHIRI;
  const M = window.MAPS, C = M.cities, TZ = window.TIME_ZONES, NAMES = window.COUNTRIES.names, G = M.groups, P = M.projs, PJ = Object.keys(P).filter(k => k !== 'globe');
  const zs = h => `--z:${h};--zi:${inkOn(h)}`, mod = (v, n) => ((v % n) + n) % n, city = id => C.find(c => c.id === id), groupOf = p => G.find(g => g.id === P[p].g), zoneOf = p => groupOf(p).color;
  const JP_C = '#ffd76a', TO_C = '#8fd8ff', phone = () => innerWidth < 760;

  /* ==== 時刻の計算。t は日本の時刻（分）、off はUTCとのずれ（時間） ==== */
  const hm = m => `${m / 60 | 0}時${m % 60 ? (m % 60) + '分' : ''}`, digi = m => `${m / 60 | 0}:${String(m % 60).padStart(2, '0')}`;
  const local = (off, t) => { const v = Math.round(t + (off - 9) * 60); return { day: Math.floor(v / 1440), m: mod(v, 1440) }; };
  const dayName = d => d < 0 ? '前の日' : d > 0 ? '次の日' : '同じ日', dayTag = d => d < 0 ? '前日 ' : d > 0 ? '翌日 ' : '';
  const span = h => { const a = Math.round(Math.abs(h) * 60); return `${a / 60 | 0}時間${a % 60 ? (a % 60) + '分' : ''}`; };
  const meri = d => d === 0 ? '経度0度' : Math.abs(d) === 180 ? '経度180度' : `${d < 0 ? '西経' : '東経'}${Math.abs(d)}度`;
  const utc = o => { const a = Math.round(Math.abs(o) * 60); return (o < 0 ? '−' : o ? '＋' : '') + (a / 60 | 0) + (a % 60 ? ':' + (a % 60) : ''); };
  /* 印や国を、同じ形の組にする。off が1つなら計算を出し、2つ以上なら一覧にする */
  const place = id => { const c = city(id); if (c) return { id, n: c.n, off: [c.off], std: c.std, dst: c.dst, f: c.f, k: c.c }; if (!TZ.std[id]) return null; const o = TZ.std[id]; return { id, n: NAMES[id], off: o, std: o.length === 1 && Math.abs(o[0]) <= 12 ? o[0] * 15 : null, dst: TZ.dst.includes(id) ? 1 : 0, k: id }; };
  /* 経度の差の説明と、差（度） */
  const byLon = std => { const d = Math.abs(135 - std), way = std === 0 ? '相手が経度0度なので、差はそのまま' : std < 0 ? '東経と西経なので、足して' : Math.abs(std) === 180 ? '180から135を引いて' : 'どちらも東経なので、引いて'; return { d, text: `日本は東経135度、相手は${meri(std)}。${way}[[${d}度]]。` }; };

  /* ==== 時差の数直線。o = { dark 暗い地, t 時刻, ask 答えをかくす（クイズ） } ==== */
  function axis(p, W, o) {
    const pad = 22, x = lon => pad + (lon + 180) / 390 * (W - pad - 62), y = 92, big = W > 640, ink = o.dark ? '#fff' : '#1d1d1f', sub = o.dark ? 'rgba(255,255,255,.72)' : '#6e6e73', jp = o.dark ? JP_C : '#b87400', to = o.dark ? TO_C : '#0066cc';
    let s = ''; const T = (px, py, t, c, a, b) => { s += `<text x="${px.toFixed(1)}" y="${py}" text-anchor="${a || 'middle'}" fill="${c || ink}"${b ? ' font-weight="600"' : ''}>${t}</text>`; };
    for (let n = -12; n <= 13; n++) { const t = mod((o.t == null ? 1260 : o.t) + (n - 9) * 60, 1440), night = t < 360 || t >= 1080; s += `<rect x="${(x(n * 15 - 7.5)).toFixed(1)}" y="${y - 7}" width="${(x(15) - x(0) + .3).toFixed(2)}" height="14" fill="${o.ask ? (mod(n, 2) ? '#c9d2d8' : '#dde4e8') : night ? (o.dark ? '#0a1a2b' : '#2b4356') : '#ffd76a'}"${night && o.dark ? ' stroke="rgba(255,255,255,.28)" stroke-width=".7"' : ''}/>`; }
    (big ? [-135, -90, -45, 0, 45, 90, 180] : [-90, 0, 180]).forEach(v => { s += `<path d="M${x(v)} ${y + 7}v5" stroke="${sub}"/>`; T(x(v), y + 25, v === 0 ? '0度' : v === 180 ? '180度' : (v < 0 ? '西経' : '東経') + Math.abs(v), sub); });
    const mark = (lon, name, time, c, a) => { s += `<path d="M${x(lon)} ${y + 9}V${y - 34}" stroke="${c}" stroke-width="2.4"/><circle cx="${x(lon)}" cy="${y}" r="6" fill="${c}" stroke="#fff" stroke-width="2"/>`; const dx = a === 'start' ? 5 : a === 'end' ? -5 : 0; if (lon > 150) { T(x(lon) + 5, y - 29, name, c, 'start', 1); T(x(lon) + 5, y - 13, time, c, 'start', 1); } else T(x(lon) + dx, y - 14, `${name}　${time}`, c, a, 1); };
    const A = x(135), t = o.t == null ? 1260 : o.t, one = p && p.off.length === 1 && p.id !== 'tokyo' && p.id !== 'JP';
    if (one) {
      const lon = p.std == null ? p.off[0] * 15 : p.std, B = x(lon), L = local(p.off[0], t), left = B <= A, sm = Math.abs(A - B), d = Math.abs(135 - lon), dir = Math.sign(B - A);
      mark(135, '日本', digi(t % 1440), jp, left ? 'start' : 'end'); if (sm > 1) mark(lon, p.n, o.ask ? '？' : dayTag(L.day) + digi(L.m), to, x(lon) > 150 ? 'end' : 'start');
      if (sm > 1 && !o.ask) {
        s += `<path d="M${A} ${y - 40}H${B - dir * 7}" stroke="${ink}" stroke-width="1.6"/><path d="M${B} ${y - 40}l${-dir * 10} -5v10z" fill="${ink}"/>`;
        const say = p.std == null ? span(p.off[0] - 9) : `経度の差 ${d}度 ÷ 15 ＝ ${span(d / 15)}`, half = say.length * 7.4, cx = Math.max(half + 4, Math.min(W - half - 4, (A + B) / 2)); T(cx, y - 52, say, ink, 'middle', 1);
      }
    } else {
      mark(135, '日本', digi(t % 1440), jp, 'end'); (p && p.off.length > 1 ? p.off : []).forEach(v => { s += `<circle cx="${x(v * 15)}" cy="${y}" r="5" fill="${to}" stroke="#fff" stroke-width="2"/>`; });
      if (p && p.off.length > 1) T(Math.max(90, Math.min(W - 90, x((p.off[0] + p.off[p.off.length - 1]) * 7.5))), y - 52, `${p.n}の${p.off.length}つの標準時`, to, 'middle', 1);
      else { s += `<path d="M${x(-180)} ${y - 46}H${x(-60)}" stroke="${ink}" stroke-width="1.6"/><path d="M${x(-60) + 9} ${y - 46}l-10 -5v10z" fill="${ink}"/>`; T(x(-180), y - 56, '東へ行くほど、時刻が進む', ink, 'start', 1); }
    }
    return `<svg class="nl${o.dark ? ' dk' : ''}" viewBox="0 0 ${W} 124" role="img" aria-label="経度と時差の数直線">${s}</svg>`;
  }

  /* ==== 見どころの図 ==== */
  const FIGS = {
    spin: () => { const hours = [0, 3, 6, 9, 12, 15, 18, 21].map(h => { const a = (h / 24 * 360 - 270) * Math.PI / 180; return `<text x="${(150 + 102 * Math.cos(a)).toFixed(1)}" y="${(118 - 98 * Math.sin(a) + 5).toFixed(1)}" text-anchor="middle">${h}時</text>`; }).join('');
      return `<svg class="mf" viewBox="0 0 300 236" role="img" aria-label="北極の真上から見た地球"><path d="M150 38A80 80 0 0 1 150 198Z" fill="#0f2d3c" transform="rotate(-90 150 118)"/><path d="M150 38A80 80 0 0 0 150 198Z" fill="#ffd76a" transform="rotate(-90 150 118)"/><circle cx="150" cy="118" r="80" fill="none" stroke="#1d1d1f" stroke-width="1.5"/><circle cx="150" cy="118" r="3.5" fill="#fff" stroke="#1d1d1f" stroke-width="1.4"/>${hours}<path d="M117 151A47 47 0 0 0 183 151" fill="none" stroke="#1d1d1f" stroke-width="2.4"/><path d="M189 145l-13 2 8 9z" fill="#1d1d1f"/><text x="150" y="108" text-anchor="middle" fill="#fff">北極</text></svg><p class="mf-c">北極の真上から見た地球。太陽は下にある。地球は左まわりに回る。</p>`; },
    cross: () => '<div class="ln2"><div><b>西側</b><span>先に次の日になる</span><small>日本、ニュージーランド</small></div><div><b>東側</b><span>まだ前の日</span><small>ハワイ、アメリカ</small></div></div><ul class="ln3"><li>西から東へこえる<b>1日もどす</b></li><li>東から西へこえる<b>1日すすめる</b></li></ul>',
    summer: () => table(['日本が21時のとき', '冬', '夏'], [['ニューヨーク', '7時（14時間）', '8時（13時間）'], ['ロンドン', '12時（9時間）', '13時（8時間）'], ['ホノルル（なし）', '2時（19時間）', '2時（19時間）']]),
    flight: () => table(['', '東京の時計', 'ニューヨークの時計'], [['出発', '10日 11時', '9日 21時'], ['飛んでいる時間', '13時間', '13時間'], ['到着', '11日 0時', '10日 10時']]),
    work: () => { const bar = (n, L) => `<div class="wk"><span>${n}</span><i>${L.map(([a, b]) => `<u style="left:${a / 24 * 100}%;width:${(b - a) / 24 * 100}%"></u>`).join('')}</i></div>`; return `<div class="wks">${bar('アメリカ', [[9, 18]])}${bar('インド', [[0, 7.5], [22.5, 24]])}<p><span>0時</span><span>ニューヨークの時刻</span><span>24時</span></p></div><p class="mf-c">色の所が、朝9時から夕方6時まで。2つの国の仕事の時間は、ほとんど重ならない。</p>`; }
  };
  const table = (h, rows) => `<table class="mt"><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr><th>${r[0]}</th>${r.slice(1).map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

  /* 東京からの距離と方位で、読み取り問題の答えを決める */
  const rad = Math.PI / 180, fromTokyo = ([, lon, lat]) => { const a = 35.7 * rad, b = lat * rad, l = (lon - 139.7) * rad; return { d: Math.acos(Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.cos(b) * Math.cos(l)), z: mod(Math.atan2(Math.sin(l) * Math.cos(b), Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(l)) / rad, 360) }; };
  const farBest = f => { const turn = v => Math.abs(mod(v + 180, 360) - 180), cost = { far: x => -x.d, near: x => x.d, east: x => turn(x.z - 90), north: x => turn(x.z) }[f[1]]; return f.slice(2).sort((a, b) => cost(fromTokyo(a)) - cost(fromTokyo(b)))[0][0]; };
  const plain = window.quiz.plain;

  /* 印の名前に、その都市の時刻をつける */
  const stamp = (d, now, off) => { d.map.markers.forEach(m => { const c = city(m.id), L = local(off(c), now), s = m.el.firstElementChild; s.textContent = `${c.n} ${d.map.w < 560 ? '' : dayTag(L.day)}${digi(L.m)}`; m.w = s.offsetWidth; }); d.map._place(); };

  /* 見どころの道すじ。タブの順に、見どころのある画面をならべる。「次の見どころ」は、この順に進む（common.js の tourPath） */
  tourPath([['#proj', '地図', M.ptours], ['#map', '時差', M.tours]]);

  /* ==== まずこの6つ ==== */
  let goTour = null, fresh = false;
  function renderStart() {
    const F = M.first, names = [['globe', '地球儀'], ['merc', 'メルカトル'], ['moll', 'モルワイデ'], ['azim', '正距方位']];
    const row = ([k, name, text, href]) => k ? ({ href, name, text, cls: 'st-c', mark: G.some(g => g.id === k) ? `<i style="--z:${G.find(g => g.id === k).color}"></i>` : `<b class="st-num">${k}</b>` }) : { href, name, text, cls: 'st-only', mark: '' };
    startSheet($('#start'), {
      lead: '図法は「何が正しいか」だけ、時差は15でわるだけ。名前や計算を覚える前に、6つだけ見ておく。',
      items: F.map(t => ({ title: t.title, text: t.text, world: ['day', 'date'].includes(t.map), rows: t.rows.map(row), go: { href: t.go[0], text: t.go[1], attr: t.go[2] == null ? '' : ` data-go="${t.go[2]}"` },
        lit: t.map === 'circles' ? names.map(([id, name]) => ({ id, name, color: zoneOf(id) })) : t.map === 'pair' ? names.slice(1, 3).map(([id, name]) => ({ id, name, color: zoneOf(id) })) : null })),
      end: '図法ごとの正しいものとくずれるものは「地図」に、時刻を動かして都市ごとの時差を見るのは「時差」にある。', next: ['地図', '動いて']
    });
    $('#start').addEventListener('click', e => { const a = e.target.closest('[data-go]'); if (a) goTour = +a.dataset.go; const l = e.target.closest('a'); fresh = !!l && !l.hash.includes('/'); });
    $$('.st-map').forEach((el, i) => {
      const k = F[i].map;
      if (k === 'day') { const d = new DayMap(el, { t: 420, line: false, geo: { interactive: false, four: true } }); d.map.setMarkers(['tokyo', 'london', 'newyork'].map(id => { const c = city(id); return { id, lon: c.lon, lat: c.lat, label: c.n, color: '#ffffff' }; })); stamp(d, 420, c => c.off);
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { let on = false, last = 0, t = 420, was = 420; const go = now => { if (!on) return; if (el.offsetParent) { t = (t + Math.min(60, now - last) * .06) % 1440; d.time(t); const n = Math.round(t / 30) * 30 % 1440; if (n !== was) stamp(d, was = n, c => c.off); } last = now; requestAnimationFrame(go); }; new IntersectionObserver(E => { const v = E.some(x => x.isIntersecting); if (v && !on) { on = true; last = performance.now(); requestAnimationFrame(go); } on = v; }).observe(el); } }
      if (k === 'date') { const d = new DayMap(el, { t: 1080, hours: false, sun: false, geo: { interactive: false, center: [182, 8], zoom: 1.5 } }); d.map.setMarkers(['tokyo', 'honolulu', 'auckland', 'losangeles'].map(id => { const c = city(id); return { id, lon: c.lon, lat: c.lat, label: c.n, color: '#ffffff' }; })); }
      if (k === 'line') { el.classList.add('st-axis'); const draw = () => { el.innerHTML = axis(place('newyork'), el.clientWidth < 560 ? 420 : 700, { dark: true, t: 1260 }) + axis(place('delhi'), el.clientWidth < 560 ? 420 : 700, { dark: true, t: 1260 }); }; draw(); new ResizeObserver(() => { if (el.clientWidth) draw(); }).observe(el); }
      if (k === 'circles' || k === 'pair') { const m = new ProjMap(el, { proj: k === 'pair' ? 'merc' : 'globe', layers: [k], names: true, center: [120, 25], lon0: k === 'pair' ? 45 : 150 }), base = k === 'pair' ? 'merc' : 'globe'; litUp(el, { play: k === 'circles' ? ['merc', 'moll', 'azim'] : ['moll', 'merc'], light: id => { m.set(id || base); }, hit: () => null }); }
      if (k === 'east') new ProjMap(el, { proj: 'azim', layers: ['rings', 'east'], names: true, small: false, points: [{ n: 'ニューヨーク', lon: -74, lat: 40.7 }, { n: 'サンティアゴ', lon: -70.7, lat: -33.4, under: true }] });
    });
  }

  /* ==== 図 ==== */
  let mode = 'proj', to = null, tour = null, day = null, t = 1260, season = 3, summer = false, raf = 0, pm = null, proj = null, group = null, ptour = null, listed = false, started = false;
  const legend = $('#legend'), panel = $('#panel'), strip = $('#strip'), slider = $('#tm-in'), pst = $('#pstage'), T = () => Math.round(t / 30) * 30;
  const mark = h => { if (location.hash !== h) history.replaceState(null, '', h); };
  const offOf = c => c.off + (summer && c.dst && c.lat > 0 ? 1 : 0);

  /* ---- 上の帯。西から東へならべ、いまの明るさでぬる ---- */
  const ORDER = C.slice().sort((a, b) => a.off - b.off);
  const mixc = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
  const sky = c => { const h = DayMap.height([c.lon, c.lat], t, season); return h > .12 ? '#ffe08a' : h > 0 ? mixc('#f0a35e', '#ffe08a', h / .12) : h > -.18 ? mixc('#1c3a50', '#f0a35e', (h + .18) / .18) : '#1c3a50'; };
  function drawLegend() {
    if (mode === 'map') { legend.className = 'legend lf tz'; legend.innerHTML = `<div class="lg-cells">${ORDER.map(c => `<button type="button" class="lc" data-city="${c.id}" title="${c.n}"><span>${c.br}</span><b class="code"></b></button>`).join('')}</div><div class="lg-tools"><button type="button" id="clear">すべて<wbr>表示</button></div>`; return; }
    legend.className = 'legend lf pj';
    legend.innerHTML = G.map(g => `<div class="lg" style="--s:${g.codes.length}">${groupBtn(g, g.color, g.id === 'dist' ? '中心からの距離と方位' : g.name)}<div class="lg-cells">${g.codes.map(p => `<button type="button" class="lc" data-proj="${p}" title="${P[p].n}" style="--s:1;${zs(g.color)}">${P[p].s}</button>`).join('')}</div></div>`).join('');
  }
  /* 時刻が変わるたびに直す所。印の名前、上の帯、解説の中の時刻 */
  let shown = '';
  function tick() {
    if (day) day.time(t); const now = T(), key = [now, season, summer, to, mode].join(); $('#tm-out').innerHTML = `${hm(now % 1440)}<small>日本の時刻</small>`; slider.setAttribute('aria-valuetext', '日本の時刻 ' + hm(now % 1440)); if (!raf) slider.value = now;
    if (mode !== 'map') return;
    $$('.lc', legend).forEach(b => { const c = city(b.dataset.city), z = sky(c); b.style.setProperty('--z', z); b.style.setProperty('--zi', inkOn(z)); });
    if (key === shown) return; shown = key;
    $$('.lc', legend).forEach(b => { const L = local(offOf(city(b.dataset.city)), now % 1440); b.lastElementChild.innerHTML = `${L.day ? `<small>${L.day < 0 ? '前' : '翌'}</small>` : ''}${digi(L.m)}`; });
    if (day) stamp(day, now % 1440, offOf);
    const p = to && place(to); $$('[data-now]', panel).forEach(e => { const L = local(+e.dataset.now, now % 1440); e.innerHTML = e.dataset.form === 'day' ? dayName(L.day) : e.dataset.form === 'full' ? `${L.day ? dayName(L.day) + 'の' : '同じ日の'}${hm(L.m)}` : hm(L.m); });
    drawStrip(p);
  }
  /* 赤シートのときは、数直線の答えもかくす */
  const sheet = () => document.body.classList.contains('sheet'); let hid = sheet();
  new MutationObserver(() => { if (hid === sheet()) return; hid = sheet(); shown = ''; if (day && mode === 'map') tick(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  function drawStrip(p) {
    if (mode === 'map') { const small = phone(); strip.innerHTML = `<h2>${p ? `日本と${p.n}` : '経度で見る時差'}<small>色は、午前6時から午後6時までの明るい時間</small></h2><div class="nl-box">${axis(p || null, small ? 420 : Math.max(560, Math.min(900, strip.clientWidth - 60)), { t: T() % 1440, ask: sheet() })}</div>`; return; }
    if (strip.dataset.pj) return; strip.dataset.pj = 1; strip.innerHTML = `<h2>同じ円が、どう変わるか<small>押すと、上の図が変わる</small></h2><div class="cards figs-row">${['globe'].concat(PJ).map(p => `<button type="button" class="fig pm" data-proj="${p}"><h3><i class="box-k" style="${zs(zoneOf(p))}"></i>${P[p].s}</h3><div class="pm-m"></div><p>${p === 'globe' ? '全部が正しい' : `正しいのは、${{ merc: '角度', azim: '中心からの距離と方位' }[p] || '面積'}`}</p></button>`).join('')}</div>`;
    $$('.pm', strip).forEach(b => new ProjMap($('.pm-m', b), { proj: b.dataset.proj, layers: ['circles'], small: true }));
  }

  /* ---- 時差の地図 ---- */
  function initDay() {
    day = new DayMap($('#stage'), { t, season, geo: { four: true, slop: 6, tooltip: k => { const p = place(k); if (!p) return NAMES[k] ? `<b>${NAMES[k]}</b>` : ''; return `<b>${p.n}</b><small>${p.off.length > 1 ? `標準時が${p.off.length}つ` : p.off[0] === 9 ? '日本と同じ時刻' : `日本より${span(p.off[0] - 9)}${p.off[0] > 9 ? '進んでいる' : 'おそい'}`}</small>`; },
      onPick: k => { if (!k || !TZ.std[k]) return; const c = C.filter(x => x.c === k), id = k === 'JP' ? 'tokyo' : c.length === 1 && TZ.std[k].length === 1 ? c[0].id : k; choose(to === id ? null : id); }, onMarker: id => choose(to === id ? null : id) } });
    day.map.setMarkers(C.map(c => ({ id: c.id, lon: c.lon, lat: c.lat, label: c.n, color: '#ffffff' })));
  }
  function setLayer(n, on) { if (n === 'border') day.map.show('border', on); else day.show(n, on); $(`[data-layer="${n}"]`).setAttribute('aria-pressed', on); }
  function setSeason(s) { season = s; day.setSeason(s); $$('#season button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.season === s)); shown = ''; tick(); }
  /* 日付変更線の近くの都市は、名前が切れないように地図を東へずらす */
  const home = id => { const c = city(id); if (c && (c.lon > 160 || c.lon < -165)) day.map.view({ lon: 60, lat: 12, zoom: 1 }); else day.map.reset(); };
  function choose(id, keep) { if (!keep) { endTour(); home(id); } to = id; mark('#map' + (id ? '/' + id : '')); render(); }
  function endTour() { if (!tour) return; tour = null; summer = false; day.map.setFlows([]); if (season !== 3) setSeason(3); }
  function openTour(i) {
    stop(); const x = M.tours[i]; tour = x; summer = !!x.dst; day.map.setFlows(x.flight ? [{ from: [139.7, 35.7], to: [-74, 40.7], color: '#ffd76a', w: 4, bend: .25 }] : []);
    to = x.city || null; mark('#map'); run(x.t); setSeason(x.season || 3); render(); day.map.view(x.view || null); if (x.play) setTimeout(() => { if (tour === x) spin(); }, 900);
  }
  /* つまみ。run は決まった時刻まで、spin は回しつづける */
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  function stop() { cancelAnimationFrame(raf); raf = 0; t = T() % 1440; $('#play').classList.remove('on'); $('#play').setAttribute('aria-label', '動かす'); }
  function run(v) { stop(); if (calm.matches) { t = v; tick(); return; } const a = t, t0 = performance.now(), D = Math.max(300, Math.abs(v - a)); const go = now => { const k = Math.min(1, (now - t0) / D); t = a + (v - a) * (1 - Math.pow(1 - k, 3)); if (k === 1) { raf = 0; t = v; tick(); return; } tick(); slider.value = T(); raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go); }
  function spin() { stop(); let last = performance.now(); $('#play').classList.add('on'); $('#play').setAttribute('aria-label', '止める'); const go = now => { t = (t + Math.min(60, now - last) * .1) % 1440; last = now; tick(); slider.value = T(); raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go); }
  $('#play').onclick = () => { if (raf) { stop(); tick(); } else spin(); };
  slider.oninput = () => { stop(); t = +slider.value; tick(); };
  $('#tm-now').onclick = () => { const d = new Date(Date.now() + 9 * 36e5); run(Math.floor((d.getUTCHours() * 60 + d.getUTCMinutes()) / 30) * 30); };
  $('#layers').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.season) setSeason(+b.dataset.season); else setLayer(b.dataset.layer, b.getAttribute('aria-pressed') !== 'true'); });
  $('#zoom').addEventListener('click', e => { const z = e.target.dataset.zoom; if (z) { if (+z) day.map.zoomBy(+z); else day.map.view(null); } });

  /* ---- 図法の地図 ---- */
  const LAY = ['circles', 'pair', 'route', 'rings'];
  let lay = ['circles'], mid = 'tokyo';
  function initProj() { pm = new ProjMap(pst, { proj: 'globe', interactive: true, layers: lay, onMove: c => { mid = null; centers(); key(); $('#c-at') && ($('#c-at').textContent = latlon(c)); } }); $('#center').innerHTML = M.centers.map(([id, n]) => `<button type="button" data-mid="${id}">${n}</button>`).join(''); }
  const about = v => (Math.round(v / 100) * 100).toLocaleString(), smp = (z, d) => `<svg viewBox="0 0 26 10" class="ks"><path d="M1 5H25" stroke="${z}" stroke-width="3"${d ? ' stroke-dasharray="6 4"' : ''}/></svg>`;
  function key() {
    const p = proj || 'globe', k = []; if (lay.includes('circles')) k.push('<span><i class="kc"></i>地球の上では、どれも同じ大きさ</span>');
    if (lay.includes('pair')) { const r = ProjMap.ratio(p, pm.center); k.push(`<span>グリーンランドは、オーストラリアの${p === 'globe' ? '約0.28倍（本当の比）' : r < .3 && P[p].g === 'area' ? '約0.28倍。本当の比と同じ' : `<b>約${r.toFixed(r < 1 ? 2 : 1)}倍</b>に見える（本当は約0.28倍）`}</span>`); }
    if (lay.includes('route')) k.push(`<span>${smp('#ffe066')}最短の道（大圏航路）約${about(ProjMap.ways.gc)}km</span>`, `<span>${smp('#ff9a7a', 1)}角度が一定の道（等角航路）約${about(ProjMap.ways.rh)}km</span>`);
    $('#pkey').innerHTML = k.join(''); $('#pkey').hidden = !k.length;
  }
  function centers() { $('#center').hidden = proj !== 'azim'; $$('#center button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mid === mid)); }
  function setLay(L) { lay = L; LAY.concat('east').forEach(n => pm.show(n, L.includes(n))); $$('#players button').forEach(b => { b.setAttribute('aria-pressed', L.includes(b.dataset.pl)); }); pm.pan(L.includes('pair') ? 45 : 150); key(); }
  function setMid(id) { mid = id; const c = M.centers.find(x => x[0] === id); pm.look([c[2], c[3]]); centers(); setTimeout(key, calm.matches ? 0 : 950); }
  function pickProj(p, keep) { if (!keep) { ptour = null; if (lay.includes('east')) setLay(['circles']); } const was = proj; proj = p; group = null; pm.set(p || 'globe'); if (p === 'azim' && was !== 'azim' && !keep) setMid('tokyo'); $('[data-pl="rings"]').hidden = p !== 'azim'; if (p !== 'azim' && lay.includes('rings')) setLay(lay.filter(x => x !== 'rings' && x !== 'east')); mark('#proj' + (p ? '/' + p : '')); render(); }
  function openPtour(i) { const x = M.ptours[i]; ptour = x; pickProj(x.proj, true); if (x.center || x.proj === 'azim') setMid(x.center || 'tokyo'); setLay(x.layers.concat(x.east ? 'east' : [])); mark('#proj'); render(); }
  $('#players').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const n = b.dataset.pl, on = !lay.includes(n); setLay(on ? lay.filter(x => !(n === 'circles' || n === 'pair' || n === 'route') || x === 'rings').concat(n) : lay.filter(x => x !== n && !(n === 'rings' && x === 'east'))); });
  $('#center').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { setMid(b.dataset.mid); render(); } });

  /* ---- 押したとき ---- */
  legend.addEventListener('click', e => {
    const c = e.target.closest('[data-city]'), p = e.target.closest('[data-proj]'), g = e.target.closest('[data-group]');
    if (c) choose(to === c.dataset.city ? null : c.dataset.city); if (e.target.closest('#clear')) { choose(null); day.map.view(null); }
    if (p) pickProj(proj === p.dataset.proj && !ptour ? null : p.dataset.proj); if (g) pickGroup(g.dataset.group);
  });
  function pickGroup(id) { const g = G.find(x => x.id === id); if (g.codes.length === 1) return pickProj(proj === g.codes[0] && !ptour ? null : g.codes[0]); const off = group === id; pickProj(null); group = off ? null : id; if (group) pm.set(g.codes[1] || g.codes[0]); render(); }
  strip.addEventListener('click', e => { const p = e.target.closest('[data-proj]'); if (p) { pickProj(p.dataset.proj); if (innerWidth <= 1080) showFig(pst); } });
  panel.addEventListener('click', e => {
    const at = k => { const x = e.target.closest(`[data-${k}]`); return x ? x.dataset[k] : null; }; let v;
    const see = f => { if (innerWidth <= 1080) showFig(f); };
    if ((v = at('tour')) != null) { if (mode === 'map') openTour(+v); else openPtour(+v); }
    if (at('home') != null) { if (mode === 'map') { choose(null); day.map.view(null); } else { setLay(['circles']); pickProj(null); } }
    if ((v = at('go')) != null) { choose(v); see($('#stage')); }
    if ((v = at('pick')) != null) pickProj(v); if ((v = at('grp')) != null) pickGroup(v);
    if ((v = at('swap')) != null) { pickProj(v, true); mark('#proj'); if (v === 'azim') setMid('tokyo'); setLay(ptour ? ptour.layers.concat(v === 'azim' ? 'rings' : []) : lay); render(); see(pst); }
    if ((v = at('look')) != null) { const c = C.find(x => x.id === v) || null, z = window.CHIRI.AT[v]; if (c) day.map.view({ lon: c.lon, lat: c.lat, zoom: 2.6 }); else if (z) day.map.view({ lon: z[0], lat: z[1], zoom: 2.2 }); see($('#stage')); }
  });

  /* ==== 解説 ==== */
  const introPanel = () => `<div class="p-intro"><h2>都市か国を選ぶ</h2><p>上の帯か地図を押すと、日本との時差と、その求め方が出る。下のつまみで、日本の時刻を動かせる。</p></div>
    ${tourList(M.tours, tour, tourBody)}
    <h3 class="p-sec">時差の求め方</h3><ol class="tz-steps">${M.steps.map(s => `<li>${s}</li>`).join('')}</ol>
    <h3 class="p-sec">問題によく出る都市</h3><ul class="split wide-k">${['london', 'newyork', 'losangeles', 'delhi', 'sydney', 'honolulu'].map(id => { const c = city(id); return goRow(`data-go="${id}"`, `<span class="tz-d">${c.off > 9 ? '＋' : '−'}${Math.abs(c.off - 9)}</span>`, `<b>${c.n}</b><br>日本より${span(c.off - 9)}${c.off > 9 ? '進んでいる' : 'おそい'}`); }).join('')}</ul>
    <p class="note"><b>数字の見かた</b>左の数字は、日本の時刻に足す時間。サマータイムのあいだは、1時間変わる国がある。</p>`;
  const tourBody = x => `${x.fig ? `<div class="p-fig">${FIGS[x.fig]()}</div>` : ''}${x.city ? `<div class="p-btns"><button type="button" class="btn" data-go="${x.city}">${city(x.city).n}の時差の求め方</button></div>` : ''}`;
  function toPanel(p) {
    if (p.id === 'tokyo' || p.id === 'JP') return `<div class="p-head tz-h"><h2>日本</h2><p>標準時は1つ。協定世界時より9時間進んでいる</p></div><div class="p-body"><p class="p-catch">東経135度の時刻を、全国で使う</p><p>${fmt(city('tokyo').f)}15でわると9なので、経度0度のイギリスより[[9時間]]進んでいる。</p><dl><dt>同じ国の中のちがい</dt><dd>${fmt('根室と那覇では、経度が約18度ちがう。時計は同じでも、夏至のころの日の出は、根室が朝の3時半すぎ、那覇が5時半すぎになる。')}</dd></dl></div>`.replace(/\[\[(.+?)\]\]/g, '<span class="key">$1</span>');
    if (p.off.length > 1) { const a = p.off[0], b = p.off[p.off.length - 1];
      return `<div class="p-head tz-h"><h2>${p.n}</h2><p>標準時が${p.off.length}つある</p></div><div class="p-body"><p class="p-catch">国の東と西で、${span(b - a)}ちがう</p><p>国を分けて、いくつかの標準時を使っている。日本との時差も、場所によってちがう。</p>
        ${table(['協定世界時との差', '日本との差', 'いま'], p.off.slice().reverse().map(o => [utc(o), o === 9 ? '同じ' : `${span(o - 9)}${o > 9 ? '進んでいる' : 'おそい'}`, `<span data-now="${o}" data-form="full"></span>`]))}
        ${p.dst ? '<p class="p-trap"><b>サマータイム</b>夏のあいだ、1時間進める地域がある。</p>' : ''}${C.filter(c => c.c === p.k).length ? `<div class="p-btns">${C.filter(c => c.c === p.k).map(c => `<button type="button" class="btn" data-go="${c.id}">${c.n}</button>`).join('')}</div>` : ''}</div>`; }
    const o = p.off[0], d = o - 9, L = p.std == null ? null : byLon(p.std);
    return `<div class="p-head tz-h"><h2>${p.n}</h2><p>${c0(p)}</p></div>
      <div class="p-body"><div class="tz-two"><div><small>日本</small><b data-now="9"></b></div><div><small>${p.n}<i data-now="${o}" data-form="day"></i></small><b data-now="${o}"></b></div></div>
      <p class="p-catch">${d ? `日本より<span class="key">${span(d)}</span>${d > 0 ? '進んでいる' : 'おそい'}` : '日本と同じ時刻'}</p>
      ${d ? L ? `<ol class="tz-steps"><li>${fmt(L.text)}</li><li>${L.d}÷15＝${+(L.d / 15).toFixed(2)}。時差は<span class="key">${span(L.d / 15)}</span>。</li><li>${d < 0 ? '日本のほうが東にあるので、日本の時刻が進んでいる。' : '日本より東にあるので、日本より進んでいる。'}</li><li>日本が<span data-now="9"></span>なら、${span(d)}${d < 0 ? 'もどして' : '進めて'}、<b data-now="${o}" data-form="full"></b>。</li></ol>` : `<p class="p-rule">日付変更線のすぐ近くなので、経度からは計算できない。日付を西側の国に合わせていて、協定世界時より${span(o)}進んでいる。</p>` : ''}
      ${p.f ? `<dl><dt>この都市の時刻</dt><dd>${fmt(p.f)}</dd></dl>` : ''}
      ${p.dst ? `<p class="p-trap"><b>サマータイムに注意</b>${typeof p.dst === 'string' ? p.dst + '。' : '夏のあいだ、時計を1時間進める。'}そのあいだ、日本との時差は${d < 0 ? span(Math.abs(d) - 1) : span(d + 1)}になる。</p>` : ''}
      <div class="p-btns"><button type="button" class="btn" data-look="${p.id}">地図を寄せる</button>${p.k !== p.id && TZ.std[p.k].length > 1 ? `<button type="button" class="btn" data-go="${p.k}">${NAMES[p.k]}の全部の標準時</button>` : ''}</div></div>`;
  }
  const c0 = p => p.std == null ? `協定世界時より${span(p.off[0])}進んでいる` : p.std === 0 ? '経度0度の時刻' : `${meri(p.std)}の時刻`;
  const ROWS = [['right', '正しいもの'], ['bad', 'くずれるもの'], ['use', '使い道'], ['look', '見分け方']];
  const chip = p => `<span class="tag" style="${zs(zoneOf(p))}">${P[p].s}</span>`;
  const projIntro = () => `<div class="p-intro"><h2>図法を選ぶ</h2><p>丸い地球を平らにするには、何かをくずすしかない。図法の名前は、「何が正しいか」と組にして覚える。図は、指やマウスで動かせる。</p></div>
    ${tourList(M.ptours, ptour, x => x.next ? `<div class="p-btns"><button type="button" class="btn" data-swap="${(proj === x.next[0] ? x.proj : x.next[0])}">${proj === x.next[0] ? P[x.proj].s + 'にもどす' : x.next[1]}</button></div>` : '')}
    <h3 class="p-sec">何が正しいか</h3><ul class="split wide-k">${G.map(g => goRow(`data-grp="${g.id}"`, `<i class="box-k" style="${zs(g.color)}"></i>`, `<b>${g.name}</b><br>${fmt(g.rule)}`)).join('')}</ul>`;
  const projPanel = p => { const x = P[p], g = groupOf(p); return `${groupUp(g, g.color)}<div class="lf-head" style="${zs(g.color)}"><h2>${x.n}</h2><p>${p === 'globe' ? '平らにする前の、本当の形' : g.name}</p></div><div class="p-body"><p class="p-catch">${x.catch}</p><p class="p-rule">${fmt('正しいもの：' + x.right)}</p><dl>${ROWS.slice(1).filter(r => x[r[0]]).map(([k, n]) => `<dt>${n}</dt><dd>${fmt(x[k])}</dd>`).join('')}<dt>なぜこうなるか</dt><dd>${fmt(x.why)}</dd>${x.points ? `<dt>かけない所</dt><dd>${fmt(x.points)}</dd>` : ''}${p === 'azim' ? `<dt>いまの中心</dt><dd id="c-at">${mid ? M.centers.find(c => c[0] === mid)[1] : latlon(pm.center)}</dd>` : ''}</dl><p class="p-trap"><b>間違えやすい点</b>${fmt(x.trap)}</p></div>`; };
  const groupPanel = g => `<div class="lf-head" style="${zs(g.color)}"><h2>${g.name}</h2><p>正積図法</p></div><div class="p-body" style="padding-bottom:4px"><p class="p-rule">${fmt(g.rule)}</p></div><div class="cmp wd" style="padding-top:0">${ROWS.map(([k, n], i) => `<h3>${n}${i ? '' : PICK_NOTE}</h3><ul>${g.codes.map(p => pickRow(p, chip(p), fmt(P[p][k]), !i)).join('')}</ul>`).join('')}</div>`;

  function render() {
    const isMap = mode === 'map'; $('#stage').hidden = !isMap; $('#time').hidden = !isMap; pst.hidden = isMap;
    if (isMap) {
      const p = to && place(to); legend.classList.toggle('has', !!to); $$('.lc', legend).forEach(b => b.setAttribute('aria-pressed', to === b.dataset.city)); $('#clear').disabled = !to && !tour;
      const x = p && p.std != null && p.id !== 'tokyo' && p.id !== 'JP' ? p : null; day.meridians(x ? [{ lon: 135, color: JP_C, text: '東経135度' }].concat(x.std === 135 ? [] : { lon: x.std, color: TO_C, text: meri(x.std) }) : p && (p.id === 'tokyo' || p.id === 'JP') ? [{ lon: 135, color: JP_C, text: '東経135度' }] : []);
      day.gold(tour && tour.codes ? tour.codes : p ? [p.k] : []); day.map.markers.forEach(m => m.el.classList.toggle('on', m.id === to));
      panel.innerHTML = tour || !p ? introPanel() : toPanel(p); shown = ''; tick();
    } else {
      const g = group && G.find(x => x.id === group); legend.classList.toggle('has', !!(proj || g)); $$('[data-proj]', legend).forEach(b => b.setAttribute('aria-pressed', g ? g.codes.includes(b.dataset.proj) : proj === b.dataset.proj)); $$('[data-group]', legend).forEach(b => b.setAttribute('aria-pressed', group === b.dataset.group));
      $('[data-pl="rings"]').hidden = proj !== 'azim'; centers(); key(); panel.innerHTML = g ? groupPanel(g) : ptour || !proj ? projIntro() : projPanel(proj); drawStrip(); $$('.pm', strip).forEach(b => b.classList.toggle('on', b.dataset.proj === proj));
    }
    const on = $('[aria-pressed=true].lc', legend); if (on && legend.scrollWidth > legend.clientWidth) { const b = on.getBoundingClientRect(), r = legend.getBoundingClientRect(), tools = $('.lg-tools', legend); if (b.left < r.left + 8 || b.right > (tools ? tools.getBoundingClientRect().left : r.right) - 8) legend.scrollBy({ left: b.left - r.left - r.width / 2 + b.width / 2, behavior: calm.matches ? 'auto' : 'smooth' }); }
    panelTop(isMap ? !tour && to && ['home', 'すべて表示'] : !ptour && (proj || group) && ['home', '図法の一覧へ']); dressKeys(panel);
  }

  /* ==== 一覧表 ==== */
  function renderList() {
    const head = (hs, ws) => `<colgroup>${ws.map(w => `<col style="width:${w}">`).join('')}</colgroup><thead><tr>${hs.map(h => `<th>${h}</th>`).join('')}</tr></thead>`;
    const th = (href, n, z) => `<th scope="row"><button type="button" data-open="${href}" style="${zs(z)}"><span class="nm">${n}</span></button></th>`;
    $('#list').innerHTML = `<h2>地図と時差の一覧</h2><p class="lead">赤シートで赤い語が隠れ、押すと1つずつ出る。左の名前を押すと地図で開く。</p>
      <h3>地図の図法</h3><div class="box list"><table>${head(['図法', '正しいもの', 'くずれるもの', '使い道', '見分け方', '間違えやすい点'], ['190px', '190px', '190px', '210px', '230px', 'auto'])}<tbody>${G.filter(g => g.id !== 'globe').map(g => `<tr class="g"><th colspan="6">${g.name}<span class="g-rule">${fmt(g.rule)}</span></th></tr>` + g.codes.map(p => `<tr>${th('proj/' + p, P[p].n, g.color)}${['right', 'bad', 'use', 'look', 'trap'].map(k => `<td>${fmt(P[p][k])}</td>`).join('')}</tr>`).join('')).join('')}</tbody></table></div>
      <h3>都市と標準時</h3><div class="box list"><table>${head(['都市', '標準時の経線', '協定世界時との差', '日本との時差', '日本が10日の正午のとき', 'サマータイム'], ['170px', '140px', '140px', '190px', '190px', 'auto'])}<tbody>${ORDER.slice().reverse().map(c => { const L = local(c.off, 720), d = c.off - 9; return `<tr>${th('map/' + c.id, c.n, d > 0 ? '#e0913a' : d < 0 ? '#4d9be6' : '#a9b8c0')}<td>${c.std == null ? '（経度では決めていない）' : `[[${meri(c.std)}]]`}</td><td>${utc(c.off)}</td><td>${d ? `[[${span(d)}]]${d > 0 ? '進んでいる' : 'おそい'}` : 'なし'}</td><td>${10 + L.day}日 ${hm(L.m)}</td><td>${c.dst || 'なし'}</td></tr>`.replace(/\[\[(.+?)\]\]/g, '<span class="key">$1</span>'); }).join('')}</tbody></table></div>
      ${window.quiz.table(M.terms)}`;
    dressKeys($('#list'));
    $('#list').onclick = e => { const b = e.target.closest('[data-open]'); if (b) location.hash = '#' + b.dataset.open; };
  }

  /* ==== クイズ（枠は quiz.js） ==== */
  const Q = M.quiz, when = v => `${10 + Math.floor(v / 1440)}日 ${hm(mod(v, 1440))}`, four = (c, L, sort) => { const o = [c]; L.forEach(x => { if (o.length < 4 && x && !o.includes(x)) o.push(x); }); return sort ? o.sort(sort) : shuffle(o); };
  /* まちがえやすい答え：向きが逆、日付が1日ちがう、1時間ちがう、12時間ちがう */
  const nearTimes = (v, d) => [v - 2 * d * 60, v + (d < 0 ? 1440 : -1440), v + 60, v - 60, v + 720].map(when);
  const CITY = C.filter(c => c.std != null && c.id !== 'tokyo'), RIGHT = { angle: '角度', area: '面積', dist: '中心からの距離と方位', all: '角度・面積・距離のすべて' }, PATH = { gc: '大圏航路', rh: '等角航路', eq: '赤道', dl: '日付変更線' };
  const flight = ([a, b, h, n]) => { const A = city(a), B = city(b), v = h * 60 + n * 60 + (B.off - A.off) * 60; return { v, d: B.off - A.off, say: `${A.n}を10日の${h}時に出た飛行機が、${n}時間飛んで${B.n}に着く。着いたときの、${B.n}の日付と時刻は？　${B.n}は${A.n}より、${span(B.off - A.off)}${B.off > A.off ? '進んでいる' : 'おそい'}。${A.dst || B.dst ? 'サマータイムは考えない。' : ''}` }; };
  const gapOf = ([a, b]) => Math.abs(a - b) / 15;
  /* 理由の図。問題文は maps-content.js の reasons、出し方は quiz.js */
  const whyFig = (w, done) => w.fig === 'table' ? `<div class="wy-s wy-t${done ? '' : ' ask'}">${FIGS[w.table]()}</div>` : w.fig === 'day' ? '<div class="wy-s w"><div class="q-map wy-d"></div></div>'
    : `<div class="wy-s w${w.projs.length > 1 ? ' wy-2' : ''}">${w.projs.map(o => `<div class="q-map pj-q wy-d">${o.cap ? `<span class="wy-c">${o.cap}${done ? `<small>${o.when}</small>` : ''}</span>` : ''}</div>`).join('')}</div>`;
  function whyAfter(w, done, box) {
    const els = $$('.wy-d', box); if (w.fig === 'proj') w.projs.forEach((o, i) => new ProjMap(els[i], { proj: o.proj, layers: o.layers, lon0: o.lon0 == null ? 150 : o.lon0, names: true, points: o.points || [] }));
    if (w.fig !== 'day') return;
    const o = w.day, d = new DayMap(els[0], { t: o.t, season: o.season || 3, hours: !!o.sun && done, sun: !!o.sun, line: !!o.line, dates: done, geo: { interactive: false, center: o.center || [10, 12], zoom: o.zoom || 1 } });
    if (o.gold) d.gold(o.gold === 'dst' ? TZ.dst : o.gold); if (o.mer) d.meridians([{ lon: o.mer[0], color: '#ff9a7a', text: o.mer[1] }]);
    d.map.setMarkers((o.pins || []).map(([lon, lat, a, b], i) => ({ id: 'p' + i, lon, lat, label: done ? b : a, color: '#ffffff' })));
  }
  /* 見直す所の番地 */
  const LINK = q => ({ calc: () => '#map/' + q.city.id, back: () => '#map/' + q.city.id, gap: () => '#start', fly: () => '#map/' + (q.f[0] === 'tokyo' ? q.f[1] : q.f[0]), sun: () => '#map', which: () => '#proj/' + q.c, hint: () => '#proj/' + q.c, right: () => '#proj/' + q.pj, path: () => '#proj/' + q.pj, far: () => '#proj/azim', fact: () => q.f[5] })[q.kind]();
  const renderQuiz = window.quiz({
    key: 'maps', name: '地図と時差クイズ',
    parts: [['proj', '地図の図法'], ['time', '時差の計算'], ['date', '時刻と日付']],
    bank: () => [].concat(
      [0, 1].flatMap(n => CITY.map((c, i) => { const b = Q.base[(i + n * 2 + (n && i % 2)) % 4][0] * 60, v = b + (c.off - 9) * 60; return { kind: 'calc', c: when(v), x: c.id + b / 60, city: c, base: b, v, d: c.off - 9, part: 'time' }; })),
      CITY.map((c, i) => { const b = Q.base[(i + 1) % 4][0] * 60, v = b - (c.off - 9) * 60; return { kind: 'back', c: when(v), x: c.id, city: c, base: b, v, d: 9 - c.off, part: 'time' }; }),
      Q.gaps.map(g => ({ kind: 'gap', c: span(gapOf(g)), x: g.join('_'), g, part: 'time' })), Q.flights.map(f => { const F = flight(f); return { kind: 'fly', c: when(F.v), x: f.join('_'), F, f, part: 'time' }; }),
      [6, 12, 18, 0].map(h => ({ kind: 'sun', c: String(h), part: 'date' })),
      PJ.flatMap(p => [{ kind: 'which', c: p, part: 'proj' }, { kind: 'right', c: P[p].g, x: p, pj: p, part: 'proj' }]), Q.hints.map(([p, s], i) => ({ kind: 'hint', c: p, x: i, s, part: 'proj' })),
      ['merc', 'azim'].flatMap(p => ['gc', 'rh'].map(k => ({ kind: 'path', c: k, x: p, pj: p, part: 'proj' }))), Q.far.map(f => ({ kind: 'far', c: farBest(f), x: f[1], f, part: 'proj' })), Q.facts.map((f, i) => ({ kind: 'fact', c: f[2], x: i, s: f[1], f, part: f[0], noWrite: true }))),
    reasons: M.reasons, whyFig, whyAfter, core: M.core, coreSay: '図法と時差が、なぜそうなるのかを、地図と図で考える。',
    w: { calc: 3, back: 1, gap: 1, fly: 1, sun: 1, which: 1, right: 1, path: 1, far: 1, hint: 1, fact: 2, term: 3 }, text: { fact: '', back: '日付と時刻', gap: '時差', fly: '日付と時刻', hint: '図法の名前' },
    say: q => q.kind === 'back' ? `${q.city.n}が10日の${hm(q.base)}のとき、日本は何日の何時？　${q.city.n}の標準時の経線は、${meri(q.city.std)}。${q.city.dst ? 'サマータイムは考えない。' : ''}` : q.kind === 'gap' ? `標準時の経線が、${meri(q.g[0])}の国と${meri(q.g[1])}の国。2つの国の時刻の差は？` : q.kind === 'fly' ? q.F.say : q.s,
    terms: M.terms, termPart: t => t[2] === '図法' ? 'proj' : 'date', apart: [['正角図法', 'メルカトル図法'], ['正積図法', 'サンソン図法', 'モルワイデ図法', 'グード図法（ホモロサイン図法）'], ['標準時', '協定世界時（UTC）']],
    opts: q => q.kind === 'gap' ? four(q.c, [Math.abs(Math.abs(q.g[0]) - Math.abs(q.g[1])) / 15, (Math.abs(q.g[0]) + Math.abs(q.g[1])) / 15, gapOf(q.g) + 1, gapOf(q.g) - 1, gapOf(q.g) + 2].map(v => v > 0 && span(v)), (a, b) => parseFloat(a) - parseFloat(b)) : ['calc', 'back', 'fly'].includes(q.kind) ? four(q.c, q.kind === 'fly' ? nearTimes(q.F.v, q.F.d) : nearTimes(q.v, q.d))
      : { sun: () => ['0', '6', '12', '18'], which: () => window.quiz.four(PJ, q.c), hint: () => window.quiz.four(PJ, q.c), right: () => Object.keys(RIGHT), path: () => Object.keys(PATH), far: () => q.f.slice(2).map(x => x[0]), fact: () => shuffle([q.c].concat(q.f[3])) }[q.kind](),
    title: q => ({ calc: () => `日本が10日の${hm(q.base)}のとき、${q.city.n}は何日の何時？`, back: () => '日本の日付と時刻を求める', gap: () => '時差を求める', fly: () => '着いたときの日付と時刻を求める', fact: () => '正しいものを選ぶ', sun: () => 'この図のとき、日本は何時ごろ？', which: () => 'この図法はどれ？', right: () => 'この図法で、正しくあらわされるのはどれ？', hint: () => 'この特徴に合う図法はどれ？', path: () => q.c === 'gc' ? '黄色い実線の道はどれ？' : '赤い点線の道はどれ？', far: () => `東京から見て、${q.f[0]}のはどれ？` })[q.kind](),
    body: (q, done) => q.kind === 'calc' ? `<div class="q-nl nl-box">${axis(place(q.city.id), phone() || location.hash.startsWith('#quiz/all') ? 420 : 760, { t: q.base, ask: !done })}${q.city.dst ? '<p>サマータイムは考えない</p>' : ''}</div>` : `<div class="q-map${q.kind === 'sun' ? '' : ' pj-q'}" id="q-map"></div>${q.kind === 'path' && done ? '<p class="wy-k py-k"><span><i style="--z:#ffd54a"></i>大圏航路（実線）</span><span><i style="--z:#ff8a73"></i>等角航路（点線）</span></p>' : ''}`,
    after(q, done) {
      const el = $('#q-map'); if (!el) return;
      if (q.kind === 'sun') { const d = new DayMap(el, { t: +q.c * 60, hours: done, line: false, sun: true, geo: { interactive: false } }); d.map.setMarkers([{ id: 'tokyo', lon: 139.7, lat: 35.7, label: '日本', color: '#ffffff' }]); return; }
      const p = q.pj || (q.kind === 'far' ? 'azim' : q.c);
      new ProjMap(el, { proj: p, layers: q.kind === 'far' ? ['rings'] : q.kind === 'path' ? ['route'] : ['circles'], names: true, points: q.kind === 'far' ? q.f.slice(2).map(([n, lon, lat]) => ({ n, lon, lat, under: ['サンティアゴ'].includes(n) })) : [] });
    },
    qn: (q, c) => ({ sun: () => c + '時ごろ', which: () => P[c].n, hint: () => P[c].n, right: () => RIGHT[c], path: () => PATH[c] }[q.kind] || (() => c))(),
    why: q => ({ calc: () => `${plain(byLon(q.city.std).text)}15でわると${span(q.d)}。${q.d < 0 ? '日本のほうが進んでいるので、もどす' : '日本より進んでいるので、進める'}。`, back: () => `経度の差は${Math.abs(135 - q.city.std)}度で、時差は${span(q.d)}。${q.d > 0 ? '日本のほうが進んでいるので、進める' : '日本のほうがおそいので、もどす'}。`,
      gap: () => `${q.g[0] * q.g[1] < 0 ? '東経と西経なので足して' : q.g[0] * q.g[1] ? '同じ側どうしなので引いて' : '経度0度との差は'}${Math.abs(q.g[0] - q.g[1])}度。15でわる。`, fly: () => `出た都市の時計では、着くのは${when(q.f[2] * 60 + q.f[3] * 60)}。そこから${span(q.F.d)}${q.F.d < 0 ? 'もどす' : '進める'}。`,
      sun: () => ({ 0: '日本は夜のまん中で、太陽は反対側にある。', 6: '日本は、夜から昼に変わる所にある。東の海が明るい。', 12: '太陽が、日本とほぼ同じ経度にある。', 18: '日本は、昼から夜に変わる所にある。西の大陸が明るい。' })[q.c], which: () => plain(P[q.c].look) + '。', fact: () => q.f[4], hint: () => `正しいのは、${plain(P[q.c].right)}。`, right: () => `${P[q.pj].n}。使い道は、${plain(P[q.pj].use)}。`,
      path: () => q.c === 'gc' ? `最短の道。${q.pj === 'merc' ? 'メルカトル図法では、北へふくらんだ曲線になる' : '中心から引いた直線になる'}。` : `羅針盤の角度を一定にたもつ道。${q.pj === 'merc' ? 'メルカトル図法で直線になる' : 'この図では曲がり、遠回りだとわかる'}。`, far: () => ({ far: '中心から外側へ行くほど遠い。', near: '中心に近いほど、東京から近い。', east: '中心から右へ進んだ先にある。ニューヨークは北北東になる。', north: '中心からまっすぐ上へ進んだ先にある。北極をこえて大西洋に出る。' })[q.f[1]] })[q.kind](),
    of: q => ({ calc: () => '日本の時刻から求める', back: () => '日本の時刻を求める', gap: () => '時差を求める', fly: () => '飛行機の時刻', sun: () => '太陽と時刻', far: () => '東京からの方位と距離', right: () => P[q.pj].n, path: () => P[q.pj].n })[q.kind]?.(),
    notes: q => q.kind === 'calc' || q.kind === 'back' ? [['求め方', M.steps.join('。') + '。'], ['この都市', q.city.f], ['サマータイム', q.city.dst ? q.city.dst + '。そのあいだは1時間変わる。' : '']] : q.kind === 'which' || q.kind === 'hint' ? [['使い道', P[q.c].use + '。'], ['注意', P[q.c].trap]] : q.kind === 'right' ? [['くずれるもの', P[q.pj].bad + '。'], ['理由', P[q.pj].why]] : q.kind === 'path' ? [['見分け方', P[q.pj].trap]] : [],
    link: LINK, see: q => { const h = q.kind === 'why' ? q.w.link : LINK(q); return h.startsWith('#start') ? 'まずこの6つ' : h.startsWith('#list') ? '一覧表' : h.startsWith('#proj') ? '地図' : '時差の地図'; }
  });

  /* ==== 画面の切り替え（番地がなければ地図。#proj/merc、#map/newyork、#map/US、#start、#list、#quiz。#time は、前に使った「時差」の番地） ==== */
  let drawn = null;
  function route() {
    const [v, arg] = location.hash.slice(1).split('/'), name = v === 'time' ? 'map' : ['start', 'map', 'list', 'quiz'].includes(v) ? v : 'proj', onMap = name === 'map' || name === 'proj';
    $$('.view').forEach(x => x.classList.toggle('on', x.id === 'v-' + (onMap ? 'map' : name)));
    $$('.tabs a').forEach(a => { if (a.hash === '#' + name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    window.scrollTo(0, 0); if (name !== 'map' && raf) stop();
    if (onMap) {
      mode = name; $('#stage').hidden = name !== 'map'; $('#time').hidden = name !== 'map'; pst.hidden = name === 'map'; if (drawn !== name) { drawn = name; drawLegend(); delete strip.dataset.pj; }
      if (name === 'map') { if (!day) initDay(); else day.map._resize(); if (fresh || arg) { endTour(); if (fresh) day.map.view(null); } if (fresh) to = null; if (arg) { to = place(arg) ? arg : null; home(to); } render(); if (goTour != null) openTour(goTour); }
      else { if (!pm) initProj(); else pm.resize(); if (fresh) { proj = null; ptour = null; group = null; setLay(['circles']); } if (arg) pickProj(P[arg] ? arg : null); else render(); if (goTour != null) openPtour(goTour); }
      fresh = false; goTour = null;
    }
    if (name === 'start' && !started) { renderStart(); started = true; }
    if (name === 'list' && !listed) { renderList(); listed = true; }
    if (name === 'quiz') renderQuiz();
  }
  addEventListener('hashchange', route);
  route();
  window.CHIRI.listSoon(() => { if (!listed) { renderList(); listed = true; } });
})();
