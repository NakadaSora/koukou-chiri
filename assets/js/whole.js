/* 地誌を1枚で見るページ（america.html、china-whole.html など）
 * 地図のとなりに、位置をそろえた断面図を置く。東西の線で切るときは地図の下、南北の線で切るとき（R.turn）は地図の右。文章を読み進めると、地形、雨、農業、人、工業が、同じ図の上に重なっていく。
 * いちばん下の、まとめの図とクイズ（#quiz）は arrows.js
 * 中身は whole-◯◯.js（window.WHOLE。書き方は whole-us.js のはじめ）、断面の数字は whole-◯◯-cut.js（window.WHOLE_CUT）、起伏の絵は assets/whole/。あとの2つは tools/build_whole.py が作る
 * 動きをへらす設定では、動いたあとの形をすぐに出す */
(function () {
  'use strict';
  const { $, $$, fmt, dressKeys, inkOn } = window.CHIRI, R = window.WHOLE, CUT = window.WHOLE_CUT, yOf = window.GeoMap.yOf, PIC = R.pic, LAST = R.steps.length - 1, TOPIC = R.topics || ['地形', '気候', '農業', '工業', '人'], SINCE = R.since || [0, 1, 3, 4, 5], TURN = !!R.turn;      // SINCE は、断面図の 標高・雨・農業・人・工業 が、どの場面から出るか
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), clip = k => Math.max(0, Math.min(1, k)), soft = k => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k, dye = h => (window.GAL && window.GAL.dye[h]) || h;      // dye は、ギャルモードでの海と陸の色
  let B = R.box;      // 地図の範囲 [西, 南, 東, 北]。R.boxSm があれば、小さい画面ではそちら
  const DARK = 'rgba(8,26,36,.85)';
  const WET = [[100, '#c08a35'], [250, '#d9ad52'], [400, '#e6cd86'], [500, '#e4e2bd'], [650, '#a9d4cb'], [900, '#6bb9d4'], [1200, '#3f92cf'], [1700, '#2f6bbd'], [2600, '#2b4c9c']];      // 雨の色。500mm を境に、黄色から青へ変わる
  const TINT = R.tint || [[0, '#2c7a63'], [180, '#4f9a63'], [450, '#9db560'], [900, '#dcc163'], [1500, '#dd9d50'], [2200, '#c4703f'], [2900, '#b98468'], [3500, '#f2e3d2'], [4200, '#ffffff']];

  const SHARE = [[0, '#46616f'], [5, '#55688a'], [12, '#7a6bb0'], [25, '#a77dd4'], [40, '#d0a0f0'], [60, '#eccfff'], [85, '#fdf3ff']];      // 人の割合（%）の色。下地の絵（build_whole.py）と同じ
  const CROWD = R.crowds || [[0, '#34505e'], [10, '#4b6078'], [40, '#7a6bb0'], [100, '#a77dd4'], [200, '#d0a0f0'], [500, '#fdf3ff'], [9999, '#fdf3ff']];      // 断面図の、1km²の人数の色

  const hue = (L, v) => { const n = L.findIndex(q => q[0] >= v), i = n < 0 ? L.length - 1 : Math.max(1, n), [a, p] = L[i - 1], [b, q] = L[i], k = clip((v - a) / (b - a)); return `rgb(${[1, 3, 5].map(n => Math.round(mix(parseInt(p.substr(n, 2), 16), parseInt(q.substr(n, 2), 16), k))).join(',')})`; };

  /* ==== 文章 ==== */
  const say = s => fmt(s).replace(/\|/g, '<wbr>'), tail = s => { const [a, b] = s.split('|'); return fmt(a) + (b ? `<span class="rg-nb">${fmt(b)}</span>` : ''); };
  $('#wh').innerHTML = `<h2>${say(R.title)}</h2><p class="lead">${tail(R.lead)}</p><a class="rg-go wh-go" href="#quiz">最後に、クイズが${R.links.length}問</a>
    <div class="wh-b"><div class="wh-f" role="group" aria-label="${R.alt}"><canvas></canvas><div class="geomap-tip" hidden></div></div>
    <ol class="wh-l">${R.steps.map((s, i) => `<li${i ? '' : ' class="on"'}><p class="wh-r">${s.rel.map(t => `<span>${t}</span>`).join('<i></i>')}</p><h3>${say(s.t)}</h3>${s.text.map(t => `<p>${tail(t)}</p>`).join('')}${i === LAST ? `<p>${tail(R.hint)}</p>` : ''}</li>`).join('')}</ol></div>
    <section class="wh-q" id="quiz"></section>
    <section class="rg-end"><h3>${R.end.t}</h3>${R.end.go.map(([h, t]) => `<a class="rg-go" href="${h}">${t}</a>`).join('')}</section>`;
  dressKeys($('#wh'));

  /* ==== 図の大きさと位置 ==== m は、いまの大きさ。w・h 図の横と縦 / k 経度1度のpx / mw・mh 地図の横と縦 / sh 断面図の深さ / f 断面図の倍率 / s 小さい画面か
   * 断面図の中の位置は、線にそった位置 a（東西の線は左から、南北の線は上から）と、空からの深さ b で表す。pt が、それを図の上の位置に変える */
  const el = $('.wh-f'), cv = $('canvas', el), c = cv.getContext('2d'), tip = $('.geomap-tip', el), m = { w: 0 };
  const X = lon => (lon - B[0]) * m.k, Y = lat => (yOf(lat) - yOf(B[3])) * m.k, at = (lon, lat) => [X(lon), Y(lat)];
  const up = v => (91 - v * R.tall) * m.f, sky = v => (8 + v * POUR) * m.f, row = i => (95 + i * 18.5) * m.f, THICK = 15, POUR = R.pour || .04, RD = CUT.rd || 1;      // 断面図の、標高・雨・下の帯の深さ。POUR は雨1mmの長さ、RD は雨と人口の区切り（度）
  const along = TURN ? Y : X, pt = (a, b) => TURN ? [m.w - b, a] : [a, m.mh + b], slab = (a, z, b, d) => { const [x, y] = pt(a, b), [i, j] = pt(z, d); return [Math.min(x, i), Math.min(y, j), Math.abs(i - x), Math.abs(j - y)]; };
  const height = lon => { const i = (lon - CUT.x) / CUT.d, a = Math.floor(i); return i < 0 || i > CUT.h.length - 1 ? 0 : mix(CUT.h[a], CUT.h[Math.min(CUT.h.length - 1, a + 1)], i - a); };
  const rainAt = lon => { const i = clip(((lon - CUT.rx) / RD - .5) / (CUT.rain.length - 1)) * (CUT.rain.length - 1), a = Math.floor(i); return mix(CUT.rain[a], CUT.rain[Math.min(CUT.rain.length - 1, a + 1)], i - a); };
  const EAST = CUT.x + CUT.d * (CUT.h.length - 1);

  /* ==== 地図の下地 ==== 大きさが決まったときに1回だけ描いて、あとは重ねるだけ */
  const arcs = Z => Z.pts || (Z.pts = Z.arcs.map(d => { const o = []; let x = 0, y = 0; for (let i = 0; i < d.length; i += 2) { x += d[i]; y += d[i + 1]; o.push([x / Z.q, yOf(y / Z.q)]); } return o; }));
  const area = (Z, keys) => { const p = new Path2D(), A = arcs(Z); keys.forEach(k => Z.rings[k].forEach(r => { r.forEach((a, j) => (a < 0 ? A[~a].slice().reverse() : A[a]).forEach(([x, y], i) => i || j ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); })); if (R.wrap && Z !== CUT.prov) p.addPath(new Path2D(p), new DOMMatrix([1, 0, 0, 1, 360, 0])); return p; };      // wrap は、経度180度をまたぐ地域（ロシア）
  const OWN = [].concat(R.home), home = area(window.COUNTRIES, OWN), outside = new Path2D(); outside.rect(-540, -130, 1800, 260); outside.addPath(area(window.COUNTRIES, Object.keys(window.COUNTRIES.rings)));
  let left = R.pics.length; const img = {}; R.pics.forEach(n => { const i = img[n] = new Image(); i.onload = i.onerror = () => { if (!--left) { bake(); draw(); } }; i.src = `assets/whole/${R.id}-${n}.webp`; });      // 絵がそろってから、1回だけ描き直す
  /* いくつもの国をまとめるときは、国と国の間の線だけを細くする。経度180度の所の、つなぎ目の線は引かない */
  const rim = new Path2D(), inner = new Path2D(), many = OWN.length > 1 || R.wrap; if (many) {
    const code = Object.keys(window.COUNTRIES.rings), A = arcs(window.COUNTRIES), seam = x => Math.abs(x) > 179.95;
    window.COUNTRIES.sides.forEach((q, i) => { const n = q.filter(k => k && OWN.includes(code[k - 1])).length; if (n) A[i].forEach(([x, y], j) => (n > 1 ? inner : rim)[j && !(seam(x) && seam(A[i][j - 1][0])) ? 'lineTo' : 'moveTo'](x, y)); });
    if (R.wrap) rim.addPath(new Path2D(rim), new DOMMatrix([1, 0, 0, 1, 360, 0]));
  }
  const lakes = new Path2D(); CUT.lakes.forEach(q => { q.forEach(([x, y], i) => i ? lakes.lineTo(x, yOf(y)) : lakes.moveTo(x, yOf(y))); lakes.closePath(); });
  const whole = (x, h) => { x.fillStyle = dye(h); x.fill(home); };
  /* 下地の塗り方。中身（R.bases）の1つに、下のどれか1つを書く
   *   img 絵の名前（bg その下の色） / climate 1（気候帯）か 2（気候区。Af や Cs の1つずつ） / agri { 農業の区分: 色 } / prov [[色, [省の記号…]]…]（bg ほかの省の色） / land [[色, [国の記号…]]…]（bg ほかの国の色） / shapes [[色, 点のならび, 1なら角を丸める]…] */
  const KIND = {
    img(x, b) { whole(x, b.bg || '#5d7f8e'); if (img[b.img].naturalWidth) lay(x, img[b.img]); },
    climate(x, b) { const paint = (h, k) => { x.fillStyle = h; x.fill(area(window.CLIMATE_ZONES, k)); }; b.climate === 1 ? window.CLIMATE.groups.forEach(g => paint(g.color, g.codes)) : Object.keys(window.CLIMATE_ZONES.rings).forEach(k => paint(window.CLIMATE.zones[k].color, [k])); },
    agri(x, b) { whole(x, '#5d7f8e'); Object.entries(b.agri).forEach(([k, h]) => { x.fillStyle = h; x.fill(area(window.AGRI_ZONES.zones, [k])); }); },
    prov(x, b, Z = CUT.prov, list = b.prov) { whole(x, b.bg || '#46616f'); x.lineJoin = 'round'; list.forEach(([h, k]) => { const p = area(Z, k); x.fillStyle = x.strokeStyle = h; x.lineWidth = .16; x.stroke(p); x.fill(p); }); x.strokeStyle = 'rgba(255,255,255,.32)'; x.lineWidth = .8 / m.k; list.forEach(([, k]) => k.forEach(n => x.stroke(area(Z, [n])))); },
    land(x, b) { KIND.prov(x, b, window.COUNTRIES, b.land); },
    shapes(x, b) {
      whole(x, b.bg || '#5d7f8e');
      b.shapes.forEach(([h, L, round]) => {
        const p = new Path2D(); x.fillStyle = h; if (!round) L.forEach(([a, b], i) => i ? p.lineTo(a, yOf(b)) : p.moveTo(a, yOf(b)));
        else L.forEach(([a, b], i, q) => { const n = q[(i + 1) % q.length], e = [(a + n[0]) / 2, yOf((b + n[1]) / 2)]; if (!i) { const z = q[q.length - 1]; p.moveTo((a + z[0]) / 2, yOf((b + z[1]) / 2)); } p.quadraticCurveTo(a, yOf(b), ...e); });
        x.fill(p);
      });
    }
  };
  const PAINT = {}; Object.entries(R.bases).forEach(([k, b]) => { const kind = Object.keys(KIND).find(n => b[n]); PAINT[k] = x => KIND[kind](x, b); });
  const lay = (x, i) => x.drawImage(i, PIC[0], yOf(PIC[3]), PIC[2] - PIC[0], yOf(PIC[1]) - yOf(PIC[3]));
  /* 下地の絵は、いま要る分だけをすぐに作り、残りは1枚ずつあとで作る（まとめて作ると、開いたときに止まる） */
  let pics = {}, sea = null, later = 0;
  const pic = fn => { const S = m.k * m.dpr, q = document.createElement('canvas'), x = q.getContext('2d'); q.width = m.mw * m.dpr; q.height = m.mh * m.dpr; x.setTransform(S, 0, 0, S, -B[0] * S, -yOf(B[3]) * S); fn(x); return q; };
  const relief = (x, a) => { if (!img.shade.naturalWidth) return; x.globalAlpha = a; x.globalCompositeOperation = 'hard-light'; lay(x, img.shade); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; };
  const land = (x, k, z, plain) => {      // z は、経度1度のpx / plain は、まわりの国の起伏を描かないとき
    x.fillStyle = dye('#2e4a59'); x.fillRect(PIC[0] - 10, -130, PIC[2] - PIC[0] + 20, 260); if (!plain) relief(x, .4);
    x.save(); x.clip(home); PAINT[k](x); relief(x, 1); x.restore();
    x.lineJoin = 'round'; x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 1.6 / z; x.stroke(many ? rim : home);      // 海の側の半分は、次の海でかくれる
    if (many) { x.strokeStyle = 'rgba(255,255,255,.42)'; x.lineWidth = .8 / z; x.stroke(inner); }
  }, water = (x, z) => { x.fillStyle = dye('#0f2d3c'); x.fill(outside, 'evenodd'); x.fill(lakes); x.strokeStyle = 'rgba(255,255,255,.3)'; x.lineWidth = .8 / z; x.stroke(lakes); };
  const base = k => pics[k] || (pics[k] = pic(x => {
    land(x, k, m.k); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(sea, 0, 0); x.restore();
  }));
  const bake = () => {
    if (!m.w) return; clearTimeout(later); pics = {};
    sea = pic(x => water(x, m.k));
    stack.forEach(([n]) => base(n)); const more = () => { const k = Object.keys(PAINT).find(k => !pics[k]); if (k) { base(k); later = setTimeout(more, 50); } }; later = setTimeout(more, 300); site();
  };
  /* クイズの問いの下の、小さい地図（arrows.js が使う）。問いに出てくる町 P を光らせ、目印の町を添える。答えの手がかりになるもの（資源など）は出さない
   * P は { t 名前, sub 2行目, at [経度, 緯度], box [西, 南, 東, 北], near { 目印の町: [経度, 緯度]… } }。字は、P は点の右、目印は点の左 */
  let site = () => {}; R.site = (q, P) => {
    site = () => {
      const w = q.clientWidth, d = Math.min(2, devicePixelRatio || 1), [l, s, r, n] = P.box, z = w / (r - l), h = Math.round((yOf(s) - yOf(n)) * z), x = q.getContext('2d'); if (!q.isConnected || !w) return;
      q.width = w * d; q.height = h * d; x.setTransform(z * d, 0, 0, z * d, -l * z * d, -yOf(n) * z * d); land(x, 'terrain', z, l < PIC[0] || r > PIC[2]); water(x, z);      // 絵（R.pic）より広い地図では、まわりの国の起伏が途中で切れるので、描かない
      x.setTransform(d, 0, 0, d, 0, 0); x.fillStyle = dye('#0f2d3c'); x.globalAlpha = .34; x.fillRect(0, 0, w, h); x.globalAlpha = 1; x.lineJoin = 'round';
      const to = (a, b) => [(a - l) * z, (yOf(b) - yOf(n)) * z], font = getComputedStyle(q).fontFamily, text = (t, a, b, size, color, align) => { x.font = `600 ${size}px ${font}`; x.textAlign = align; x.strokeStyle = DARK; x.lineWidth = 4; x.strokeText(t, a, b); x.fillStyle = color; x.fillText(t, a, b); };
      const dot = (a, b, r, color) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.strokeStyle = DARK; x.lineWidth = 4; x.stroke(); x.fillStyle = color; x.fill(); };
      Object.entries(P.near).forEach(([t, p]) => { const [a, b] = to(...p); dot(a, b, 3.4, '#fff'); text(t, a - 9, b + 4.6, 13, '#fff', 'right'); });
      const [a, b] = to(...P.at), g = x.createRadialGradient(a, b, 0, a, b, 26); g.addColorStop(0, 'rgba(255,238,170,.95)'); g.addColorStop(.3, 'rgba(255,214,110,.5)'); g.addColorStop(1, 'rgba(255,200,80,0)'); x.fillStyle = g; x.beginPath(); x.arc(a, b, 26, 0, 7); x.fill();
      dot(a, b, 5.4, '#ffd24a'); text(P.t, a + 13, b + (P.sub ? 0 : 6), 17, '#ffd24a', 'left'); if (P.sub) text(P.sub, a + 13, b + 17, 13, '#fff', 'left');
    }; site();
  };

  /* ==== 図に重ねるもの ==== */
  let edge = 0;      // 字を置いてよい右はし。南北の断面図のときの地図の部品は、地図の中まで
  const write = (s, x, y, o) => {
    c.font = `${o.bold || 600} ${o.size}px ${m.font}`; c.textAlign = o.align || 'center'; c.lineJoin = 'round'; c.lineWidth = 3.5;
    const w = c.measureText(s).width, left = o.align === 'start' ? 0 : o.align === 'end' ? w : w / 2; x = Math.max(left + 4, Math.min(edge - 4 - w + left, x));      // はしで切れないようにする
    c.strokeStyle = DARK; c.strokeText(s, x, y); c.fillStyle = o.color || '#fff'; c.fillText(s, x, y);
  };
  /* たてに書く字。のばす音は向きを変え、小さい字は右上に寄せる。x はまん中、y は上のはし */
  const LINE = 1.06, tate = (s, x, y, o) => {
    c.font = `${o.bold || 600} ${o.size}px ${m.font}`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 3.2; c.strokeStyle = DARK;
    const put = fn => [...s].forEach((q, i) => { const Y0 = y + (i + .5) * o.size * LINE, small = 'ァィゥェォッャュョ'.includes(q) ? o.size * .1 : 0; c.save(); c.translate(x + small, Y0 - small); if ('ー〜（）'.includes(q)) c.rotate(Math.PI / 2); fn(q, 0, o.size * .36); c.restore(); });
    if (!o.flat) put((q, a, b) => c.strokeText(q, a, b)); c.fillStyle = o.color || '#fff'; put((q, a, b) => c.fillText(q, a, b));
  };
  /* 点のそばの、1〜2行の文字 */
  const label = (rows, x, y, r, side, align) => {
    rows = rows.filter(q => q.t); const H = rows.map(q => q.size * 1.24), all = H.reduce((a, b) => a + b, 0), left = side === 'left', flat = left || side === 'right', X0 = flat ? x + (r + 5) * (left ? -1 : 1) : x;
    let top = side === 'up' ? y - r - 3 - all : side === 'low' ? y + r + 3 : y - all / 2;
    rows.forEach((q, i) => { write(q.t, X0, top + H[i] * .82, Object.assign({ align: align || (flat ? left ? 'end' : 'start' : 'center') }, q)); top += H[i]; });
  };
  /* 曲がった矢印。k は、のびた割合（0〜1） */
  const arrow = (from, to, o) => {
    const [x, y] = at(...from), [X1, Y1] = at(...to), mx = (x + X1) / 2 + (Y1 - y) * o.bend, my = (y + Y1) / 2 - (X1 - x) * o.bend, k = o.k; if (k < .04) return;
    const px = mix(x, mx, k), py = mix(y, my, k), ex = mix(px, mix(mx, X1, k), k), ey = mix(py, mix(my, Y1, k), k), a = Math.atan2(ey - py, ex - px), h = o.w * 2.1 + 4, bx = ex - Math.cos(a) * h * .8, by = ey - Math.sin(a) * h * .8;
    const line = () => { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(px, py, bx, by); c.stroke(); }, head = () => { c.beginPath(); c.moveTo(ex, ey); [-.5, .5].forEach(v => c.lineTo(ex - Math.cos(a + v) * h, ey - Math.sin(a + v) * h)); c.closePath(); };
    c.lineCap = c.lineJoin = 'round'; c.strokeStyle = DARK; c.lineWidth = o.w + 3.4; line(); head(); c.lineWidth = 3.4; c.stroke(); c.strokeStyle = c.fillStyle = o.color; c.lineWidth = o.w; line(); head(); c.fill();
  };
  const curve = p => {
    const out = [], g = i => p[Math.max(0, Math.min(p.length - 1, i))];
    for (let i = 0; i < p.length - 1; i++) for (let j = 0; j < 6; j++) { const t = j / 6, [a, b, d, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; out.push([0, 1].map(n => .5 * (2 * b[n] + (d[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * d[n] - e[n]) * t * t + (3 * b[n] - a[n] - 3 * d[n] + e[n]) * t * t * t))); }
    out.push(p[p.length - 1]); return out;
  };
  const trace = (p, k, o) => {
    const path = new Path2D(); let len = 0; p.forEach(([x, y], i) => { if (i) { path.lineTo(x, y); len += Math.hypot(x - p[i - 1][0], y - p[i - 1][1]); } else path.moveTo(x, y); });
    c.save(); c.lineJoin = 'round'; c.lineCap = o.dash ? 'butt' : 'round'; if (o.dash) c.globalAlpha *= k; else if (k < 1) c.setLineDash([len * k, len * 2]);
    if (!o.thin) { c.strokeStyle = DARK; c.lineWidth = o.w + 2.6; c.stroke(path); } if (o.dash) c.setLineDash(o.dash); c.strokeStyle = o.color; c.lineWidth = o.w; c.stroke(path); c.restore();
  };
  const SHAPE = { tri: [[0, -1.25], [1.2, .85], [-1.2, .85]], sq: [[-1, -1], [1, -1], [1, 1], [-1, 1]] };
  const stamp = (x, y, r, o) => {
    if (o.glow) { const g = c.createRadialGradient(x, y, 0, x, y, o.glow * (m.s ? .72 : 1) * o.k); g.addColorStop(0, 'rgba(255,238,170,.95)'); g.addColorStop(.3, 'rgba(255,214,110,.5)'); g.addColorStop(1, 'rgba(255,200,80,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, o.glow * o.k, 0, 7); c.fill(); }
    c.beginPath(); if (o.shape) SHAPE[o.shape].forEach(([i, j], n) => n ? c.lineTo(x + i * r, y + j * r) : c.moveTo(x + i * r, y + j * r)); else c.arc(x, y, r * .8, 0, 7); c.closePath();
    c.lineJoin = 'round'; c.strokeStyle = DARK; c.lineWidth = 4; c.stroke(); if (o.shape) { c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.stroke(); } c.fillStyle = o.shape ? o.color : '#fff'; c.fill();
  };

  /* 部品の形（whole-us.js の parts の k）。v は、出てきた割合（0〜1）
   *   line 線 d 点のならび / dash 破線 / down 断面図の下まで / thin ふちなし　　wet 年降水量500mmの線　　scale 色の見方 at 左はし・t 両はしの文字・name 上に書く名前・share 割合の色・tint 色のならび（どちらもなければ雨の色）・high 右はしの値
   *   arrow 矢印 from・to・w・bend　　name 地名など at・sm（小さい画面での位置）・size（0 小 / 1 大）・sub 2行目（tSm・subSm は小さい画面での文。空なら出さない）　　spot 場所の印 side 文字の向き / shape 形 / glow 光の大きさ
   *   area まわりの国をうすくぬる of 国の記号・color
   *   ns 南北の線（CUT.ns）の雨と作物を、地図の右はしに、緯度をそろえて出す name 見出し・top 見出しの緯度・mm 目もりの線・crops [[南, 北, 色]…]
   *   cut 断面図の上の名前 at・sm 経度（南北の断面図では緯度）・up 標高（upSm は小さい画面での高さ）　　span 断面図の、はばを示す線 from・to　　mark 断面図の地面につける印
   *   どれにも big: 1 を付けると、大きい画面だけに出る */
  const say2 = p => m.s && 'tSm' in p ? p.tSm : p.t;
  const PART = {
    line(p, v) { const q = p.d.map(z => at(...z)); if (p.down) q.push(TURN ? [m.w, q[q.length - 1][1]] : [q[q.length - 1][0], m.mh + row(2) + THICK * m.f]); trace(p.dash ? q : curve(q), v, { color: p.color, w: p.w * (m.s ? .8 : 1), dash: p.dash, thin: p.thin }); },
    wet(p, v) { trace(curve(CUT.wet.map(z => at(...z))), v, { color: p.color, w: p.w * (m.s ? .8 : 1) }); },
    scale(p) {
      const [x, y] = at(...(m.s && p.sm || p.at)), z = m.s ? 10.5 : 12.5, w = m.s ? 40 : 64, o = { size: z, align: 'start', color: '#d5e4e9' }, L = p.tint || (p.share ? SHARE : WET), low = L[0][0], high = p.high || (p.share ? 60 : 1700);
      if (p.name) write(p.name, x, y - z * 1.05, o); write(p.t[0], x, y + z * .36, o); const a = x + c.measureText(p.t[0]).width + 5, g = c.createLinearGradient(a, 0, a + w, 0);
      L.forEach(([n, h]) => { if (n <= high) g.addColorStop((n - low) / (high - low), h); }); c.fillStyle = g; c.fillRect(a, y - 4, w, 8); write(p.t[1], a + w + 5, y + z * .36, o);
    },
    arrow(p, v) { arrow(p.from, p.to, { k: v, w: p.w * (m.s ? .62 : 1), bend: p.bend, color: p.color }); },
    name(p) { const [x, y] = at(...(m.s && p.sm || p.at)), z = p.size ? m.s ? 12.5 : 16.5 : m.s ? 11 : 13; label([{ t: say2(p), size: z, bold: p.size ? 700 : 600, color: p.color || (p.size ? '#fff' : '#d5e4e9') }, { t: m.s && 'subSm' in p ? p.subSm : p.sub, size: m.s ? 11 : 13.5, color: p.color }], x, y, 0, 'mid', p.align); },
    spot(p, v) { const [x, y] = at(...p.at); stamp(x, y, m.s ? 4.2 : 5.8, { shape: p.shape, color: p.color, glow: p.glow, k: v }); label([{ t: say2(p), size: m.s ? 11.5 : 14, bold: 700 }, { t: m.s && 'subSm' in p ? p.subSm : p.sub, size: m.s ? 11 : 13, color: '#ffe08a' }], x, y, m.s ? 4 : 6, m.s && p.sideSm || p.side); },
    area(p, v) { const S = m.dpr * m.k, q = p.shape2 || (p.shape2 = area(window.COUNTRIES, p.of)); c.globalAlpha *= v * .62; c.setTransform(S, 0, 0, S, -B[0] * S, -yOf(B[3]) * S); c.fillStyle = p.color; c.fill(q); c.strokeStyle = 'rgba(8,26,36,.6)'; c.lineWidth = 1 / m.k; c.stroke(q); },
    ns(p, v) {
      const z = CUT.ns, f = m.f, n = z.rain.length, w = 9 * f, e = m.w - 4 * f, a = e - w - 2, len = mm => mm * POUR * f, y = [Y(z.y + n), Y(z.y)], g = c.createLinearGradient(a - len(2300), 0, a - len(900), 0);
      g.addColorStop(0, 'rgba(10,32,43,0)'); g.addColorStop(1, 'rgba(10,32,43,.78)'); c.fillStyle = g; c.fillRect(a - len(2300), 0, m.w, m.mh);
      z.rain.forEach((mm, i) => { const t = Y(z.y + i + 1), h = Y(z.y + i) - t, l = len(mm) * soft(clip(v * 1.8 - .8 * i / n)); if (l < 1) return; c.fillStyle = hue(WET, mm); c.beginPath(); c.roundRect ? c.roundRect(a - l, t + h * .18, l, h * .64, [h * .32, 0, 0, h * .32]) : c.rect(a - l, t + h * .18, l, h * .64); c.fill(); });
      p.crops.forEach(([s, t, h]) => { c.fillStyle = h; c.fillRect(e - w, Y(t) + .5, w, Y(s) - Y(t) - 1); });
      const x = a - len(p.mm); c.strokeStyle = '#fff'; c.lineWidth = m.s ? 1.2 : 1.6; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(x, y[0]); c.lineTo(x, y[1] + 2); c.stroke(); c.setLineDash([]);
      write(p.mm + 'mm', x, y[1] + (m.s ? 13 : 19), { size: m.s ? 10.5 : 12.5 }); write(p.name, m.w, Y(p.top), { size: m.s ? 10.5 : 13, align: 'end', color: '#d5e4e9' });
    },
    cut(p) { const [x, y] = pt(along(m.s && p.sm || p.at), up(m.s && p.upSm || p.up)), o = { size: m.s ? 11 : 13 }; TURN ? write(say2(p), x + 4 * m.f, y + o.size * .36, Object.assign(o, { align: 'start' })) : write(say2(p), x, y - 4 * m.f, o); },
    span(p, v) {
      const a = along(p.from), b = mix(a, along(p.to), v), d = up(p.up) + 6 * m.f, t = 4 * m.f, L = (...q) => q.forEach((z, i) => c[i ? 'lineTo' : 'moveTo'](...pt(...z))); c.strokeStyle = '#ffe9b0'; c.lineWidth = m.s ? 1.4 : 1.8; c.lineCap = 'round'; c.beginPath(); L([a, d - t], [a, d + t]); L([a, d], [b, d]); L([b, d - t], [b, d + t]); c.stroke();
      const [x, y] = pt((a + along(p.to)) / 2, d - 6 * m.f), o = { size: m.s ? 11 : 13.5, color: '#ffe9b0' }; TURN ? write(say2(p), x, y + o.size * .36, Object.assign(o, { align: 'start' })) : write(say2(p), x, y, o);
    },
    mark(p) { const [x, y] = pt(along(p.at), up(height(p.at)) + 3 * m.f), z = m.s ? 10.5 : 12.5; stamp(x, y, m.s ? 3.6 : 5, { shape: p.shape, color: p.color }); TURN ? write(say2(p), x + 9 * m.f, y + z * .36, { size: z, align: 'start' }) : write(say2(p), x, y - 9 * m.f, { size: z }); }
  };

  /* 断面図。雨は空から地面へのびる棒、地面は高さの色、その下に農業、人、工業の帯 */
  const HEAD = 6, side = (t, i) => {      // 段の名前。東西の断面図では左、南北の断面図では上
    const z = m.side; if (TURN) return tate(t, m.w - (i === 'rain' ? sky(0) + z * .7 : i === 'land' ? up(0) - z * .7 : row(i) + THICK * m.f / 2), along(Math.max(EAST, CUT.rx + CUT.rain.length * RD - .2)) - HEAD - t.length * z * LINE, { size: z, bold: 700 });
    write(t, 4, m.mh + (i === 'rain' ? sky(0) + z : i === 'land' ? up(0) - 4 : row(i) + 11.5 * m.f), { size: z, bold: 700, align: 'start' });
  };
  /* 目もりの線と、そのはしの数字。low は、南北の断面図で数字を2行目に下げるとき */
  const ruler = (b, t, o, low) => { const q = pt(along(CUT.x) + (TURN ? 2 : 0), b), z = pt(along(EAST) + (o.over || 0), b); c.strokeStyle = o.line; c.lineWidth = o.w; c.setLineDash(o.dash); c.beginPath(); c.moveTo(...q); c.lineTo(...z); c.stroke(); c.setLineDash([]); const n = m.s ? 10.5 : 12.5; TURN ? write(t, q[0], q[1] + n * (low ? 2.2 : 1.05), { size: n, color: o.color }) : write(t, along(EAST) + Math.max(4, along(CUT.rx + (CUT.rain.length - .18) * RD) - along(EAST) + 3), z[1] + 4, { size: n, align: 'start', color: o.color }); };
  const START = TURN ? EAST : CUT.x, END = TURN ? CUT.x : EAST, FROM = i => TURN ? 1 - i : i, fade = (p, q) => TURN ? c.createLinearGradient(0, p, 0, q) : c.createLinearGradient(p, 0, q, 0);      // START は、現れはじめるほう（西か北）
  const CUTS = [
    { since: SINCE[0], ms: 1500, draw(v) {
      /* これから入る所を、うすく出しておく */
      c.fillStyle = 'rgba(255,255,255,.07)'; [0, 1, 2].forEach(i => c.fillRect(...slab(along(CUT.x), along(EAST), row(i), row(i) + THICK * m.f))); c.globalAlpha = .62; side('雨', 'rain'); [2, 4, 3].forEach((t, i) => side(TOPIC[t], i)); c.globalAlpha = 1;
      const top = TINT[TINT.length - 1][0], g = c.createLinearGradient(...pt(0, up(top)), ...pt(0, up(0))), p = new Path2D(), ridge = new Path2D(); TINT.forEach(([a, h]) => g.addColorStop(1 - a / top, h)); p.moveTo(...pt(along(CUT.x), up(0)));
      CUT.h.forEach((h, i) => { const q = pt(along(CUT.x + i * CUT.d), up(h * soft(clip(v * 1.8 - .8 * FROM(i / CUT.h.length))))); p.lineTo(...q); i ? ridge.lineTo(...q) : ridge.moveTo(...q); }); p.lineTo(...pt(along(EAST), up(0))); p.closePath();
      c.fillStyle = g; c.fill(p); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = m.s ? 1 : 1.4; c.lineJoin = 'round'; c.stroke(ridge);
      c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 1; c.beginPath(); c.moveTo(...pt(0, up(0) + .5)); c.lineTo(...pt(TURN ? m.h : m.w, up(0) + .5)); c.stroke();
      side('標高', 'land'); ruler(up(R.mark), R.mark + 'm', { line: 'rgba(255,255,255,.5)', w: 1, dash: [3, 4], color: '#b9ced6' }, 1);
    } },
    { since: SINCE[1], wait: 500, ms: 1900, draw(v) {
      const n = CUT.rain.length;
      CUT.rain.forEach((mm, i) => {
        const z = CUT.rx + i * RD, a = along(z + RD / 2), w = Math.min(TURN ? 9 * m.f : 99, Math.abs(along(z + RD) - along(z)) * .64), h = (sky(mm) - sky(0)) * soft(clip(v * 1.8 - .8 * FROM(i / n))); if (h < 1) return; const q = slab(a - w / 2, a + w / 2, sky(0), sky(0) + h);
        c.fillStyle = hue(WET, mm); c.beginPath(); c.roundRect ? c.roundRect(...q, TURN ? [w / 2, 0, 0, w / 2] : [0, 0, w / 2, w / 2]) : c.rect(...q); c.fill();
      });
      side('雨', 'rain'); ruler(sky(R.wet), R.wet + 'mm', { line: '#fff', w: m.s ? 1.2 : 1.6, dash: [4, 3], over: 2 * !TURN });
    } },
    { since: SINCE[2], top: 1, wait: 300, ms: 1500, draw(v) { band(R.crops, 0, v); side(TOPIC[2], 0); } },
    { since: SINCE[3], top: 1, wait: 700, ms: 1600, draw(v) { crowd(v); side(TOPIC[4], 1); } },
    { since: SINCE[4], top: 1, wait: 1200, ms: 900, draw(v) { band(R.works.filter(q => now >= q[4] && now <= (q[6] || LAST)), 2, v); side(TOPIC[3], 2); } }
  ];
  /* 帯。名前は中に書き、入らなければ、となりの空いている所に出す（農業の帯は、入らなければ出さない） */
  const band = (list, i, v) => {
    const b = row(i), h = THICK * m.f, A = along(START), Z = along(END), size = m.s ? 10.5 : 13; c.save(); c.beginPath(); c.rect(...slab(TURN ? A : 0, mix(A, Z, v), b - 2, b + h + 2)); c.clip();
    const full = list.map(([p, q]) => [along(p), along(q)].sort((x, y) => x - y)), taken = full.map(q => [...q]); list.forEach((q, j) => { c.fillStyle = q[2]; c.fillRect(...slab(full[j][0], full[j][1] - 1, b, b + h)); });
    c.font = `600 ${size}px ${m.font}`; const long = s => TURN ? s.length * size * LINE : c.measureText(s).width, put = (s, a, color) => { if (TURN) tate(s, m.w - b - h / 2, a, { size, color, flat: 1 }); else { c.textAlign = 'start'; c.fillStyle = color; c.fillText(s, a, m.mh + b + h * .5 + (m.s ? 3.8 : 4.7)); } };
    list.forEach(([, , color, t], j) => {
      if (!t) return; const s = t.split('|'), [p, q] = full[j], into = s.find(x => long(x) < q - p - 1); if (into) return put(into, (p + q - long(into)) / 2, inkOn(color)); if (!i) return;
      const free = (a, z) => a >= A - 1 && z <= Z + 1 && !taken.some((x, n) => n !== j && x[0] < z && x[1] > a); for (const x of s) for (const a of [q + 5, p - 6 - long(x)]) if (free(a - 2, a + long(x) + 2)) { taken.push([a - 2, a + long(x) + 2]); return put(x, a, color); }
    }); c.restore();
  };

  /* 人の段。1度ごとの人口密度を、町の明かりのような明るさで見せる */
  const crowd = v => {
    const b = row(1), h = THICK * m.f, A = along(START), Z = along(END); c.save(); c.beginPath(); c.rect(...slab(A, mix(A, Z, v), b, b + h)); c.clip(); const n = CUT.ppl.length, p = along(CUT.rx), q = along(CUT.rx + n * RD), g = fade(p, q);
    CUT.ppl.forEach((z, i) => g.addColorStop((along(CUT.rx + (i + .5) * RD) - p) / (q - p), hue(CROWD, z))); c.fillStyle = g; c.fillRect(...slab(A, Z, b, b + h));
    R.crowd.forEach(([z, t]) => { const size = m.s ? 10.5 : 13; TURN ? tate(t, m.w - b - h / 2, along(z) - t.length * size * LINE / 2, { size }) : write(t, along(z), m.mh + b + h * .5 + (m.s ? 3.8 : 4.7), { size }); }); c.restore();
  };

  /* ==== 状態と動き ==== now は、いまの状態。部品は1つずつ、出る（a と v が1へ）か、消える（a が0へ） */
  let now = 0, raf = 0, last = 0, veil = 0, scan = null, sweep = 0; const stack = [['terrain', 1]];
  const all = [...CUTS.filter(p => !p.top), ...R.parts.map(p => Object.assign({ draw(v) { if (p.big && m.s) return; if (!['cut', 'span', 'mark'].includes(p.k)) { edge = m.mw; if (!p.down) { c.beginPath(); c.rect(0, 0, m.mw, m.mh); c.clip(); } } PART[p.k](p, v); edge = m.w; } }, p)), ...CUTS.filter(p => p.top)].map(p => Object.assign(p, { on: i => p.since != null ? i >= p.since : [].concat(p.s).includes(i), a: 0, v: 0, hold: p.wait || 0 }));
  const draw = () => {
    if (!m.w) return; c.setTransform(m.dpr, 0, 0, m.dpr, 0, 0); c.globalAlpha = 1;
    stack.forEach(([n, a]) => { if (pics[n]) { c.globalAlpha = a; c.drawImage(pics[n], 0, 0, m.mw, m.mh); } }); c.globalAlpha = 1; edge = m.w;
    if (veil) { c.fillStyle = dye('#0f2d3c'); c.globalAlpha = veil; c.fillRect(0, 0, m.mw, m.mh); c.globalAlpha = 1; }
    const P = TURN ? [m.mw, 0, m.sh, m.h] : [0, m.mh, m.w, m.sh]; c.fillStyle = dye('#0f2d3c'); c.fillRect(...P); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(...P);
    all.forEach(p => { if (p.a > .01) { c.save(); c.globalAlpha = p.a; p.draw(soft(p.v)); c.restore(); } });
    if (scan != null) {
      const a = along(scan); c.strokeStyle = DARK; c.lineWidth = 4; c.beginPath(); if (TURN) { c.moveTo(0, a); c.lineTo(m.w, a); } else { c.moveTo(a, 0); c.lineTo(a, m.h); } c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 1.8; c.stroke();
      [TURN ? [X(R.cut), a] : [a, Y(R.cut)], pt(a, up(height(scan)))].forEach(q => { c.beginPath(); c.arc(...q, m.s ? 4 : 5, 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2; c.strokeStyle = DARK; c.stroke(); });
    }
  };
  const tick = t => {
    const dt = last ? Math.min(60, t - last) : 16, quick = calm.matches; last = t; let more = false;
    const go = (from, to, ms) => { if (from === to) return to; if (quick) return to; const q = from + Math.sign(to - from) * dt / ms; more = true; return to > from ? Math.min(to, q) : Math.max(to, q); };
    all.forEach(p => { if (p.on(now)) { if (p.hold > 0 && !quick) { p.hold -= dt; more = true; return; } p.a = go(p.a, 1, 260); p.v = go(p.v, 1, p.ms || 900); } else { p.a = go(p.a, 0, 220); if (!p.a) { p.v = 0; p.hold = p.wait || 0; } } });
    const top = stack[stack.length - 1]; top[1] = go(top[1], 1, 650); if (top[1] === 1) stack.splice(0, stack.length - 1);
    veil = go(veil, R.steps[now].veil || 0, 1200);
    if (sweep) { sweep = Math.min(1, sweep + dt / 5200); show(mix(...R.sweep, sweep)); if (sweep === 1) { sweep = 0; setTimeout(() => { if (!held) show(null); }, 1400); } else more = true; }
    draw(); raf = more ? requestAnimationFrame(tick) : 0;
  };
  const kick = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
  const state = i => { if (i === now) return; now = i; const b = R.steps[i].base; if (stack[stack.length - 1][0] !== b) { if (sea) base(b); stack.push([b, 0]); } kick(); };

  /* ==== 図をなぞる ==== 縦の線の所の、標高、雨、農業、人、工業を出す */
  let held = false;
  const show = lon => {
    scan = lon == null ? null : Math.max(CUT.x + .1, Math.min(EAST - .1, lon)); tip.hidden = scan == null; if (scan == null) return kick();
    const pick = L => L.find(q => scan >= q[0] && scan < q[1]), crop = pick(R.crops), work = R.works.filter(q => scan >= q[0] && scan < q[1]).pop(), near = pick(R.near), r = (v, n) => Math.round(v / n) * n, ppl = CUT.ppl[Math.max(0, Math.min(CUT.ppl.length - 1, Math.floor((scan - CUT.rx) / RD)))];
    tip.innerHTML = `<b>${TURN ? scan < 0 ? '南緯' : '北緯' : scan < 0 || scan > 180 ? '西経' : '東経'}${Math.round(scan > 180 ? 360 - scan : Math.abs(scan))}度</b>${near ? `<span>${near[2]}</span>` : ''}<dl><dt>標高</dt><dd>${r(height(scan), height(scan) < 100 ? 10 : 50)}m</dd><dt>雨</dt><dd>1年に${r(rainAt(scan), 10)}mm</dd><dt>${TOPIC[2]}</dt><dd>${crop ? crop[4] || crop[3].split('|')[0] : 'なし'}</dd><dt>${TOPIC[4]}</dt><dd>1km²に${ppl < 1 ? '1人未満' : `約${r(ppl, ppl < 10 ? 1 : ppl < 100 ? 5 : 10)}人`}</dd><dt>${TOPIC[3]}</dt><dd>${work ? work[5] : R.none || '大きな工業地域はない'}</dd></dl>`;
    const a = along(scan), z = TURN ? tip.offsetHeight : tip.offsetWidth, on = a + 14 + z < (TURN ? m.h : m.w) - 6 ? a + 14 : Math.max(6, a - 14 - z); tip.style.transform = TURN ? `translate(8px, ${on}px)` : `translate(${on}px, 8px)`; kick();
  };
  let rest = 0; const latAt = y => { let a = -90, b = 90; for (let i = 0; i < 24; i++) { const n = (a + b) / 2; if (yOf(n) > y) a = n; else b = n; } return a; };
  const point = e => { const q = el.getBoundingClientRect(); sweep = 0; clearTimeout(rest); show(TURN ? latAt(yOf(B[3]) + (e.clientY - q.top) / m.k) : B[0] + (e.clientX - q.left) / m.k); };
  el.onpointerdown = e => { held = true; point(e); }; el.onpointermove = e => { if (e.pointerType === 'mouse' || held) { held = true; point(e); } };
  el.onpointerleave = el.onpointercancel = e => { held = false; clearTimeout(rest); if (TURN && e.pointerType !== 'mouse') rest = setTimeout(() => show(null), 3500); else show(null); };      // 南北の断面図では、指でなぞるとページが動くので、押した所の数字をしばらく残す

  /* ==== 読んでいる所に合わせて、図を変える ==== */
  const steps = $$('.wh-l > li'); let step = 0, swept = false;
  const read = () => {
    const f = el.getBoundingClientRect(), under = steps[0].getBoundingClientRect().left < f.right, line = under ? f.bottom + (innerHeight - f.bottom) * .62 : innerHeight * .68;
    let i = 0; steps.forEach((s, j) => { if (s.firstElementChild.getBoundingClientRect().top < line) i = j; }); if (i === step) return;
    step = i; steps.forEach((s, j) => s.classList.toggle('on', j === i)); if (!held) show(null); sweep = 0; state(i);
    if (i === LAST && !swept && !calm.matches) { swept = true; setTimeout(() => { if (step === LAST && !held) { sweep = .001; kick(); } }, 1500); }
  };
  addEventListener('scroll', read, { passive: true }); addEventListener('resize', read);
  const jump = R.jump = i => {      // china-whole.html#s3 のように開くと、3の場面（0から）から始まる。クイズの「説明を見る」と、確認用の一覧（check-region.html）が使う
    const s = steps[typeof i === 'number' ? i : (location.hash.match(/^#s(\d)$/) || [])[1]]; if (!s) return; const b = s.getBoundingClientRect(), f = el.getBoundingClientRect(), under = b.left < f.right;      // 縦に長い画面では、次の場面まで「読んでいる所」に入らない高さに止める
    scrollTo({ left: 0, top: scrollY + b.top - (under ? Math.max(f.height, f.height + (innerHeight - f.height) * .62 - b.height - 20) : Math.max(90, (innerHeight - b.height) / 2)), behavior: 'instant' }); read();
  }; addEventListener('hashchange', jump);

  const fit = () => {
    const w = el.clientWidth, dpr = Math.min(2, window.devicePixelRatio || 1); if (!w || (w === m.w && dpr === m.dpr)) return;
    m.w = w; m.dpr = dpr; m.s = w < 560; B = m.s && R.boxSm || R.box; m.f = m.s ? TURN ? Math.max(.84, Math.min(1.1, w / 390)) : 1 : Math.max(1.2, Math.min(1.55, w / 460)); m.sh = Math.round(151.5 * m.f); m.mw = TURN ? w - m.sh : w; m.k = m.mw / (B[2] - B[0]); m.mh = Math.round((yOf(B[1]) - yOf(B[3])) * m.k); m.h = TURN ? m.mh : m.mh + m.sh; m.font = getComputedStyle(el).fontFamily; m.side = TURN ? m.s ? 12.5 : 16 : m.s ? Math.max(11, Math.min(13.5, (X(CUT.x) - 6) / 2)) : 17;      // side は、断面図の左の字の大きさ。小さい画面では、断面図にかからない大きさまで
    el.style.height = m.h + 'px'; el.style.setProperty('--h', m.h + 'px'); cv.width = w * dpr; cv.height = m.h * dpr; bake(); draw(); read();
  };
  if (R.fit) el.style.setProperty('--fit', R.fit);
  fit(); new ResizeObserver(fit).observe(el); window.GeoMap.keep(el, [cv], () => { bake(); draw(); }); read(); jump(); kick();
})();
