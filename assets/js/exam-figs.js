/* ドパ地理模試の図（exam.html）。examFig[種類](図) で HTML の文字列を返す。数字と記号は exam-content.js
 * 地図（map・quake）は枠だけを返し、枠ができてから examFig.draw(枠, 図) で中を描く（exam.js と、確認用の一覧 tools/check_page.html から呼ぶ） */
(function () {
  'use strict';
  const { sign, inkOn } = window.CHIRI, phone = matchMedia('(max-width: 760px)');
  const txt = (x, y, s, o = '') => `<text x="${(+x).toFixed(1)}" y="${(+y).toFixed(1)}" ${o}>${s}</text>`;
  const svg = (W, H, label, body, cls = '') => `<svg class="ex-svg ${cls}" viewBox="0 0 ${W} ${H}" style="max-width:${W}px" role="img" aria-label="${label}">${body}</svg>`;
  const steps = a => { const o = []; for (let v = a.min; v <= a.max + 1e-9; v += a.step) o.push(+v.toFixed(3)); return o; };
  const COL = ['#1f78b8', '#d7502f', '#2f8f5b', '#8b5cc4'];

  /* 散布図。x と y は { name, min, max, step } */
  function scatter(f) {
    const W = phone.matches ? 320 : 480, H = phone.matches ? 260 : 300, l = Math.max(48, 26 + 8 * String(f.y.max).length), r = 16, t = 14, b = 42, X = v => l + (v - f.x.min) / (f.x.max - f.x.min) * (W - l - r), Y = v => t + (f.y.max - v) / (f.y.max - f.y.min) * (H - t - b);
    const cls = (v, a) => v === 0 || (a.min > 0 && v === a.min) ? 'z' : 'g';
    return svg(W, H, f.pts.map(p => `${p[0]} ${f.x.name}${p[1]} ${f.y.name}${p[2]}`).join('、'),
      steps(f.x).map(v => `<path d="M${X(v)} ${t}V${H - b}" class="${cls(v, f.x)}"/>${txt(X(v), H - b + 16, sign(v), 'text-anchor="middle"')}`).join('') + steps(f.y).map(v => `<path d="M${l} ${Y(v)}H${W - r}" class="${cls(v, f.y)}"/>${txt(l - 7, Y(v) + 4, sign(v), 'text-anchor="end"')}`).join('') +
      txt((l + W - r) / 2, H - 6, f.x.name, 'text-anchor="middle" class="n"') + `<text class="n" text-anchor="middle" transform="translate(11 ${(t + H - b) / 2}) rotate(-90)">${f.y.name}</text>` +
      f.pts.map(p => { const left = X(p[1]) > W - r - 34; return `<circle cx="${X(p[1])}" cy="${Y(p[2])}" r="6"/>${txt(X(p[1]) + (left ? -11 : 11), Y(p[2]) + 5, p[0], `class="k${/[①-⑳]/.test(p[0]) ? ' num' : ''}"${left ? ' text-anchor="end"' : ''}`)}`; }).join(''));
  }

  /* 折れ線。xs は年、list は [記号, 値の配列]。from の年からあとは点線（予測） */
  function lines(f) {
    const W = phone.matches ? 320 : 520, H = phone.matches ? 250 : 290, l = 40, r = 30, t = 26, b = 30, N = f.xs.length, X = i => l + i / (N - 1) * (W - l - r), Y = v => t + (f.y.max - v) / (f.y.max - f.y.min) * (H - t - b), cut = f.from ? f.xs.indexOf(f.from) : N - 1;
    const path = (L, a, z) => L.slice(a, z + 1).map((v, i) => `${i ? 'L' : 'M'}${X(a + i).toFixed(1)} ${Y(v).toFixed(1)}`).join(''), ends = f.list.map(([k, L], i) => ({ k, i, y: Y(L[N - 1]) + 6 })).sort((p, q) => p.y - q.y);
    ends.forEach((e, i) => { if (i && e.y - ends[i - 1].y < 20) e.y = ends[i - 1].y + 20; });
    return svg(W, H, `${f.y.name}の折れ線グラフ。` + f.list.map(([k, L]) => `${k}は${f.xs[0]}年に${L[0]}、${f.xs[N - 1]}年に${L[N - 1]}`).join('、'),
      steps(f.y).map(v => `<path d="M${l} ${Y(v)}H${W - r}" class="${v === f.y.min ? 'z' : 'g'}"/>${txt(l - 7, Y(v) + 4, v, 'text-anchor="end"')}`).join('') + f.xs.map((y, i) => y % f.tick ? '' : txt(X(i), H - 9, y, 'text-anchor="middle"')).join('') + txt(4, 13, f.y.name, 'class="n"') +
      f.list.map(([, L], i) => `<path d="${path(L, 0, cut)}" class="l" style="stroke:${COL[i]}"/>${cut < N - 1 ? `<path d="${path(L, cut, N - 1)}" class="l" stroke-dasharray="5 5" style="stroke:${COL[i]}"/>` : ''}`).join('') + ends.map(e => txt(W - r + 9, e.y, e.k, `class="k" style="fill:${COL[e.i]}"`)).join(''));
  }

  /* 三角グラフ。左の辺が第3次、右の辺が第1次、下の辺が第2次（貿易と交通の「産業の地図」と同じ向き） */
  function tri(f) {
    const W = 340, H = 290, x0 = 48, y0 = 246, s = 244, h = s * Math.sqrt(3) / 2, at = (a, b) => { const c = 100 - a - b; return [x0 + s * (a + c / 2) / 100, y0 - h * c / 100]; }, P = (a, b) => at(a, b).map(v => v.toFixed(1)).join(' ');
    let g = ''; for (let v = 20; v < 100; v += 20) g += `<path class="g" d="M${P(v, 0)}L${P(v, 100 - v)}M${P(0, v)}L${P(100 - v, v)}M${P(0, 100 - v)}L${P(100 - v, 0)}"/>`;
    g += `<path class="z" d="M${P(100, 0)}L${P(0, 100)}L${P(0, 0)}Z"/>`;
    for (let v = 0; v <= 100; v += 20) { const l = at(0, 100 - v), q = at(v, 0), b = at(100 - v, v); g += txt(l[0] - 7, l[1] + 4, v, 'text-anchor="end"') + txt(q[0] + 7, q[1] + 1, v) + txt(b[0] + 3, b[1] + 16, v, 'text-anchor="middle"'); }
    const m = at(0, 50), n = at(50, 0), o = at(50, 50), side = (x, y, d, w) => `<text class="n" text-anchor="middle" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${d})">${w}</text>`;
    return svg(W, H, f.pts.map(p => `${p[0]} 第1次産業${p[1]}% 第2次産業${p[2]}% 第3次産業${p[3]}%`).join('、'), g + side(m[0] - 40, m[1] - 4, -60, '第3次産業（%）') + side(n[0] + 40, n[1] - 4, 60, '第1次産業（%）') + side(o[0], o[1] + 36, 0, '第2次産業（%）') +
      f.pts.map(p => { const [x, y] = at(p[1], p[2]); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6"/>${txt(x + 11, y + 5, p[0], 'class="k halo"')}`; }).join(''));
  }

  /* 川の、海からの距離と標高（模式図）。list は [記号, 長さ km, 水源の標高 m, 曲がり方]。曲がり方が大きいほど、海に近い緩やかな所が長い */
  function slope(f) {
    const W = phone.matches ? 320 : 520, H = phone.matches ? 260 : 300, l = 50, r = 20, t = 30, b = 44, X = v => l + v / f.x.max * (W - l - r), Y = v => t + (f.y.max - v) / f.y.max * (H - t - b), end = f.list.length - 1;
    return svg(W, H, f.list.map(([k, L, h]) => `${k}は長さ${L}km、水源の標高${h}m`).join('、'),
      steps(f.y).map(v => `<path d="M${l} ${Y(v)}H${W - r}" class="${v ? 'g' : 'z'}"/>${txt(l - 7, Y(v) + 4, v.toLocaleString(), 'text-anchor="end"')}`).join('') + steps(f.x).map(v => txt(X(v), H - b + 17, v.toLocaleString(), 'text-anchor="middle"')).join('') + txt(4, 14, f.y.name, 'class="n"') + txt((l + W - r) / 2, H - 6, f.x.name, 'text-anchor="middle" class="n"') +
      f.list.map(([k, L, h, q], i) => `<path d="${Array.from({ length: 61 }, (_, j) => `${j ? 'L' : 'M'}${X(L * j / 60).toFixed(1)} ${Y(h * (j / 60) ** q).toFixed(1)}`).join('')}" class="l" style="stroke:${COL[i]}"/>${txt(X(L) + (i === end ? -10 : 9), Y(h) + 5, k, `class="k" style="fill:${COL[i]}"${i === end ? ' text-anchor="end"' : ''}`)}`).join(''));
  }

  function pyramid([k, m, w]) {
    const W = phone.matches ? 160 : 270, H = phone.matches ? 210 : 260, gap = 13, t = 18, b = 22, max = 6, h = (H - t - b) / 21, half = W / 2 - gap - (phone.matches ? 11 : 8), X = v => v / max * half, c = W / 2, y = i => H - b - (i + 1) * h;
    const side = (L, s) => L.map((v, i) => `<rect x="${(s < 0 ? c - gap - X(v) : c + gap).toFixed(1)}" y="${(y(i) + .5).toFixed(1)}" width="${X(v).toFixed(1)}" height="${(h - 1).toFixed(1)}"/>`).join(''), sum = f => m.concat(w).filter((v, i) => f(i % 21)).reduce((a, v) => a + v, 0).toFixed(0);
    return `<figure><figcaption>${k}</figcaption>${svg(W, H, `${k}の人口ピラミッド。15歳未満は${sum(i => i < 3)}%、65歳以上は${sum(i => i > 12)}%`,
      [2, 4, 6].map(v => [-1, 1].map(s => `<path d="M${c + s * (gap + X(v))} ${t}V${H - b}" class="g"/>${txt(c + s * (gap + X(v)), H - 7, v + (v === 6 && s > 0 ? '%' : ''), 'text-anchor="middle"')}`).join('')).join('') +
      side(m, -1) + side(w, 1) + [0, 20, 40, 60, 80].map(a => txt(c, H - b - a / 5 * h + (a ? 4 : 0), a, 'text-anchor="middle"')).join('') + txt(c - gap - half / 2, 11, '男', 'text-anchor="middle" class="n"') + txt(c + gap + half / 2, 11, '女', 'text-anchor="middle" class="n"') + txt(c, 11, '歳', 'text-anchor="middle"'), 'pyr')}</figure>`;
  }

  /* 帯。値は%で、low より細い所には数字を書かない */
  const strip = (L, keys, low) => `<div class="b">${L.map((v, i) => v ? `<i style="flex:${v};--z:${keys[i][1]};--zi:${inkOn(keys[i][1])}" title="${keys[i][0]} ${v}%">${v >= low ? Math.round(v) : ''}</i>` : '').join('')}</div>`;
  const keyList = (keys, unit) => `<ul class="ex-keys">${keys.map(([n, c]) => `<li><i class="sw" style="--z:${c}"></i>${n}</li>`).join('')}${unit ? `<li>（${unit}）</li>` : ''}</ul>`;
  const bars = f => `<div class="ex-bars">${f.rows.map(([k, L, sum]) => `<div class="r"><b>${k}</b>${strip(L, f.keys, f.low)}${sum ? `<small>${sum}</small>` : ''}</div>`).join('')}${keyList(f.keys, '%')}</div>`;

  /* 2つの年を比べる図。○が古い年、●が新しい年 */
  function gap(f) {
    const W = phone.matches ? 320 : 560, rh = 38, l = phone.matches ? 70 : 90, r = 22, t = 10, H = t + rh * f.rows.length + 26, X = v => l + v / 100 * (W - l - r);
    return svg(W, H, f.rows.map(([k, a, b]) => `${k}は${f.years[0]}年に${a}%、${f.years[1]}年に${b}%`).join('、'), [0, 20, 40, 60, 80, 100].map(v => `<path d="M${X(v)} ${t}V${H - 24}" class="${v ? 'g' : 'z'}"/>${txt(X(v), H - 7, v + (v === 100 ? '%' : ''), 'text-anchor="middle"')}`).join('') +
      f.rows.map(([k, a, b], i) => { const y = t + rh * (i + .5); return `${txt(l - 12, y + 5, k, 'class="k s" text-anchor="end"')}<path d="M${X(a)} ${y}H${X(b)}" class="l" style="stroke:#86868b"/><circle cx="${X(a)}" cy="${y}" r="6.5" class="old"/><circle cx="${X(b)}" cy="${y}" r="6.5"/>`; }).join('')) + `<ul class="ex-keys mid"><li><i class="dot old"></i>${f.years[0]}年</li><li><i class="dot"></i>${f.years[1]}年</li></ul>`;
  }

  const table = f => `<div class="ex-tabs"><table class="ex-tab${f.keep ? ' keep' : ''}"><thead><tr>${f.head.map((h, i) => `<th scope="col"${i ? '' : ' class="f"'}>${h}</th>`).join('')}</tr></thead><tbody>${f.rows.map(R => `<tr>${R.map((c, i) => i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;

  /* 地点の印。スマホでは図が小さくなるので、印を大きく描く */
  const spot = ([k, x, y]) => { const q = phone.matches ? 24 : 14; return `<circle cx="${x}" cy="${y}" r="${q}" class="spot"/><text x="${x}" y="${y + q * .38}" text-anchor="middle" class="spot-t" style="font-size:${q * 1.15}px">${k}</text>`; };
  const RIVER = [['山地', '#b59b78'], ['谷の口から広がる斜面', '#ecc98d'], ['川沿いの、まわりより少し高い土地', '#f6e7a8'], ['そのほかの低い土地', '#c5dfc9'], ['川と海', '#6fb3dc']];
  /* 川が山から海へ出るまでの模式図（上から見た形） */
  function river(f) {
    const [M, F, L, B, S] = RIVER.map(r => r[1]), way = 'M268 168C300 120 332 104 366 132S404 214 446 210S488 142 522 150';
    const hill = (x, y, w, h) => `<path d="M${x - w} ${y}L${x} ${y - h}L${x + w} ${y}Z" style="fill:#a1865f"/><path d="M${x} ${y - h}L${x + w} ${y}H${x + w * .12}Z" style="fill:#8d7350"/>`;
    const fan = q => { const a = 50 * Math.PI / 180; return `M150 160L${(150 + q * Math.cos(a)).toFixed(1)} ${(160 - q * Math.sin(a)).toFixed(1)}A${q} ${q} 0 0 1 ${(150 + q * Math.cos(a)).toFixed(1)} ${(160 + q * Math.sin(a)).toFixed(1)}Z`; };
    return svg(720, 320, '川が山から海へ出るまでの模式図。' + f.pins.map(p => p[0]).join('、') + 'の地点を示す', `<rect width="720" height="320" rx="12" style="fill:${B}"/>
      <path d="M606 0C592 40 604 74 588 102C604 112 634 116 654 134C664 146 662 160 652 170C634 186 606 188 590 204C602 240 584 280 596 320H720V0Z" style="fill:${S}"/>
      <path d="M0 0H196C170 40 188 84 158 122L128 146V174L158 200C186 236 168 284 194 320H0Z" style="fill:${M}"/>${[[40, 84, 34, 46], [104, 62, 34, 44], [150, 96, 20, 28], [46, 268, 36, 48], [110, 290, 34, 44], [140, 236, 22, 30], [30, 140, 22, 26]].map(a => hill(...a)).join('')}
      <path d="${fan(126)}" style="fill:${F}"/>${[42, 72, 100].map(q => { const a = 50 * Math.PI / 180; return `<path d="M${(150 + q * Math.cos(a)).toFixed(1)} ${(160 - q * Math.sin(a)).toFixed(1)}A${q} ${q} 0 0 1 ${(150 + q * Math.cos(a)).toFixed(1)} ${(160 + q * Math.sin(a)).toFixed(1)}" style="stroke:#b88f4d;stroke-width:1.2"/>`; }).join('')}
      <path d="${way}" style="stroke:${L};stroke-width:42;stroke-linecap:round"/><path d="M0 172C50 150 100 172 150 160C190 152 230 176 268 168" style="stroke:${S};stroke-width:6"/><path d="M160 160C196 153 232 175 266 168" style="stroke:${F};stroke-width:2.4;stroke-dasharray:7 6"/><path d="${way}" style="stroke:${S};stroke-width:10;stroke-linecap:round"/>
      <path d="M522 150C556 148 580 130 618 122M522 150C560 156 600 152 656 152M522 150C556 160 580 178 612 186" style="stroke:${S};stroke-width:6;stroke-linecap:round"/>${f.pins.map(spot).join('')}`, 'pic') + keyList(RIVER);
  }

  /* 山のふもとの地下水を、地下の水路で集落まで引くしくみ（たての断面） */
  function qanat() {
    const big = phone.matches, fs = big ? 25 : 15, G = x => 34 + 164 * (1 - (1 - x / 720) ** 2), T = x => 172 + (x - 96) * (G(600) - 172) / 504, pts = Array.from({ length: 37 }, (_, i) => `${i * 20} ${G(i * 20).toFixed(1)}`).join('L');
    const shaft = x => `<path d="M${x} ${G(x) - 1}V${T(x)}" style="stroke:#fff;stroke-width:7"/><path d="M${x - 14} ${G(x) - 1}Q${x - 9} ${G(x) - 11} ${x - 4} ${G(x) - 1}M${x + 4} ${G(x) - 1}Q${x + 9} ${G(x) - 11} ${x + 14} ${G(x) - 1}" style="stroke:#8d7350;stroke-width:3"/>`, say = (x, y, s, a = 'middle') => txt(x, y, s, `class="n halo" text-anchor="${a}" style="font-size:${fs}px"`);
    return svg(720, 290, '山のふもとの地下水から、地下の水路が集落まで延び、地表に縦穴が並ぶ断面図', `<rect width="720" height="290" rx="12" style="fill:#eaf4fb"/><path d="M0 290L${pts}V290Z" style="fill:#dfc08f"/><path d="M0 290V118C110 132 200 158 330 192C420 212 560 236 720 246V290Z" style="fill:#7dbbe0;opacity:.75"/>
      ${[170, 236, 302, 368, 434, 500, 554].map(shaft).join('')}<path d="M96 172L600 ${G(600).toFixed(1)}" style="stroke:#fff;stroke-width:11;stroke-linecap:round"/><path d="M96 174L604 ${(G(600) + 2).toFixed(1)}" style="stroke:#2f86c4;stroke-width:5;stroke-linecap:round"/>
      ${[628, 650, 672, 694].map(x => `<path d="M${x} ${G(x)}V${G(x) - 20}" style="stroke:#7a5a34;stroke-width:3"/><circle cx="${x}" cy="${G(x) - 24}" r="10" style="fill:#4f9a4a"/>`).join('')}
      ${say(16, big ? 32 : 24, '山のふもと', 'start')}<path d="M${big ? 330 : 336} ${big ? 74 : 92}L${big ? 306 : 308} ${(G(302) - 8).toFixed(0)}" style="stroke:var(--ink);stroke-width:1.5"/>${say(352, big ? 66 : 84, '縦穴')}<path d="M352 ${big ? 224 : 214}V${(T(352) + 7).toFixed(0)}" style="stroke:var(--ink);stroke-width:1.5"/>${say(352, big ? 250 : 232, '地下の水路')}${say(24, 262, '地下水', 'start')}${say(704, big ? 146 : 152, '集落と畑', 'end')}`, 'pic');
  }

  /* ==== 地図の中 ==== */
  const TALL = 186.1;      // geomap.js の地図の、北のはしから南のはしまでの高さ（経度の度で数えたもの）
  /* プレートの境界。種類は答えになるので、三角の印をはずして1色の線にする */
  const edges = () => { const P = window.PLATES; return { q: P.zones.q, list: P.lines.map(l => ({ t: 'edge', a: l.a, b: l.b, s: 0, d: l.d })), colors: { edge: '#ffd35c' } }; };
  /* 航路などの線 [色, [経度, 緯度] の列, 1 ならなめらかに] を、geomap.js の lines の形にする */
  function ways(L) {
    const q = 20, smooth = p => p.flatMap((b, i) => { const g = n => p[Math.max(0, Math.min(p.length - 1, n))], a = g(i - 1), c = g(i + 1), d = g(i + 2); return i === p.length - 1 ? [b] : [0, 1, 2, 3, 4, 5].map(n => { const t = n / 6; return [0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)); }); });
    const code = p => { let x = 0, y = 0; return p.flatMap(([a, b]) => { const u = Math.round(a * q), v = Math.round(b * q), o = [u - x, v - y]; x = u; y = v; return o; }); };
    return { q, list: L.map(([, p, soft], i) => ({ t: 'w' + i, s: 0, d: code(soft ? smooth(p) : p) })), colors: Object.fromEntries(L.map(([c], i) => ['w' + i, c])) };
  }
  function draw(el, f) {
    /* view は [中心の経度, 緯度, 必ず入れる横の幅, 必ず入れる高さ]。どの形の枠でも、両方が入る倍率にする */
    const [lon, lat, span, tall = 0] = f.view, k = el.clientHeight / el.clientWidth, m = new window.GeoMap(el, { interactive: false, four: true, center: [lon, lat], zoom: 1 / Math.max(span, tall / k) / Math.max(1 / 360, k / TALL), lines: f.plates ? edges() : f.ways ? ways(f.ways) : null });
    m.show('grid', !!f.grid); if (f.border) m.show('border', true);
    if (f.type === 'quake') { m.setSymbols(window.ENV_STATS.quakes.map(q => ({ lon: q[0], lat: q[1], color: f.keys[q[2] < f.cut[0] ? 0 : q[2] < f.cut[1] ? 1 : 2][1], size: q[3] >= 7 ? .8 : .52, name: '', info: '', quiet: true })).sort((a, b) => b.size - a.size)); return; }
    m.setMarkers(f.pins.map(([label, lon, lat]) => ({ id: label, lon, lat, label, color: '#ffffff' })));
    f.pins.forEach((p, i) => { if (p[3] || f.flow) m.markers[i].el.classList.add(p[3] ? 'way' : 'below'); });      // 航路の名前は、点を打たずに線の上へ。矢印のある図の都市名は、矢印に重ならないように点の下へ
    if (f.flow) {      // 矢印の先が都市の点に隠れないように、点の手前で止める（.22 は、setFlows の曲がり方のはじめの値）
      const [from, [lon, lat], color] = f.flow, [x, y] = m.toScreen(...from), [X, Y] = m.toScreen(lon, lat), a = Math.atan2((Y - y) / 2 + (X - x) * .22, (X - x) / 2 - (Y - y) * .22), d = 10 / m.k;
      m.setFlows([{ from, to: [lon - Math.cos(a) * d, lat + Math.sin(a) * d], color }]);
    }
  }

  window.examFig = {
    map: f => `<div class="ex-map" role="img" aria-label="${f.cap}"></div>`, quake: f => `<div class="ex-map" role="img" aria-label="${f.cap}"></div>` + keyList(f.keys),
    climate: (f, o) => window.climagraph(f, { w: phone.matches ? 158 : 300, h: phone.matches ? 176 : 230, pmax: o.pmax || 480, secret: true }),
    pyramids: f => `<div class="ex-pyrs">${f.list.map(pyramid).join('')}</div>`, scatter, lines, slope, tri, bars, gap, table, river, qanat, strip, keyList, draw
  };
})();
