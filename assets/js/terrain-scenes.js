/* 小地形の5つの図の、土地の形を計算して作る（relief.js が描く）
 *   RELIEF_SCENES.river() / coast() / reef() / glacier() / karst() / bosai()（防災の町。environment.html で使う）
 * 横 x は 0〜210、奥行き y は 0（手前）〜100（奥）、海面の高さは 0。
 * 実在の場所ではなく、地形の並び方と形をつかむための模式的な土地。
 */
window.RELIEF_SCENES = (function () {
  'use strict';
  const K = 4, NX = 210 * K + 1, NY = 100 * K + 1, N = NX * NY;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  /* ---- いつも同じ結果になる乱数と、なめらかなでこぼこ ---- */
  const rnd = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const vn = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    return lerp(lerp(rnd(i, j), rnd(i + 1, j), u), lerp(rnd(i, j + 1), rnd(i + 1, j + 1), u), v);
  };
  const fbm = (x, y, n) => { let a = .5, s = 0, t = 0; for (let k = 0; k < n; k++) { s += a * vn(x, y); t += a; a *= .5; x = x * 2.03 + 17.3; y = y * 2.03 + 9.1; } return s / t; };
  const ridge = (x, y, n) => { let a = .5, s = 0, t = 0; for (let k = 0; k < n; k++) { const v = 1 - Math.abs(2 * vn(x, y) - 1); s += a * v * v; t += a; a *= .5; x = x * 2.03 + 31.7; y = y * 2.03 + 5.3; } return s / t; };

  /* ---- 曲線と、そこからの距離 ---- */
  function curve(pts, step) {
    const out = [], P = i => pts[clamp(i, 0, pts.length - 1)];
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)], n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / (step || 1.1)));
      for (let k = 0; k < n; k++) { const t = k / n, q = z => .5 * (2 * b[z] + (c[z] - a[z]) * t + (2 * a[z] - 5 * b[z] + 4 * c[z] - d[z]) * t * t + (3 * b[z] - a[z] - 3 * c[z] + d[z]) * t * t * t); out.push([q(0), q(1)]); }
    }
    out.push(pts[pts.length - 1]); return out;
  }
  /* 折れ線からの距離 d と、はじめからの割合 t。R より遠い所は R */
  function near(pts, R) {
    const d = new Float32Array(N).fill(R), t = new Float32Array(N); let L = 0; const acc = [0];
    for (let i = 1; i < pts.length; i++) acc.push(L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1e-6;
      const x0 = Math.max(0, Math.floor((Math.min(ax, bx) - R) * K)), x1 = Math.min(NX - 1, Math.ceil((Math.max(ax, bx) + R) * K)), y0 = Math.max(0, Math.floor((Math.min(ay, by) - R) * K)), y1 = Math.min(NY - 1, Math.ceil((Math.max(ay, by) + R) * K));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x / K - ax, py = y / K - ay, u = clamp((px * dx + py * dy) / l2, 0, 1), q = Math.hypot(px - u * dx, py - u * dy), n = y * NX + x;
        if (q < d[n]) { d[n] = q; t[n] = (acc[i - 1] + (acc[i] - acc[i - 1]) * u) / L; }
      }
    }
    return { d, t, L };
  }
  const along = (pts, gap, fn) => { let left = 0; for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], dx = pts[i][0] - a, dy = pts[i][1] - b, l = Math.hypot(dx, dy); while (left < l) { fn(a + dx * left / l, b + dy * left / l, dx / l, dy / l); left += gap; } left -= l; } };

  /* ---- 土地の入れ物 ---- */
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const COL = {}; Object.entries({ forest: '#5b8a52', forest2: '#477345', grass: '#a3bf74', plain: '#bccb8c', rock: '#a39a8f', rock2: '#857d76', gravel: '#ddd5bf', sand: '#ecdfb4', wet: '#d3c597', snow: '#f8fbfd', river: '#4d9fc9', lake: '#3f93bd', field: '#cdb87e', field2: '#b7a067', leaf: '#a8bd68', road: '#f0ebdf', lime: '#dedcd3', lime2: '#c3c0b5', mud: '#8d9a84', bed: '#c9bd93' }).forEach(([k, v]) => { COL[k] = hex(v); });
  function land(key, codes, o) {
    const s = Object.assign({ key, NX, NY, K, codes: [''].concat(codes), h: new Float32Array(N), bump: new Float32Array(N), id: new Uint8Array(N), rgb: new Uint8ClampedArray(N * 3), ao: new Float32Array(N).fill(1), noise: new Float32Array(N), covers: [], base: 10, interval: 2 }, o);
    s.n = {}; s.codes.forEach((c, i) => { s.n[c] = i; });
    s.put = (i, c, k) => { const p = i * 3; s.rgb[p] = c[0] * k; s.rgb[p + 1] = c[1] * k; s.rgb[p + 2] = c[2] * k; };
    s.mix = (i, c, t) => { const p = i * 3; for (let q = 0; q < 3; q++) s.rgb[p + q] += (c[q] - s.rgb[p + q]) * t; };
    s.at = (x, y) => clamp(Math.round(y * K), 0, NY - 1) * NX + clamp(Math.round(x * K), 0, NX - 1);
    s.each = fn => { for (let j = 0, i = 0; j < NY; j++) for (let k = 0; k < NX; k++, i++) fn(i, k / K, j / K); };
    s.each((i, x, y) => { s.noise[i] = fbm(x * .55, y * .55, 3); });
    return s;
  }
  /* 日かげと、谷の暗さ */
  function finish(s) {
    const { h, ao, bump } = s, sh = new Float32Array(h), R = 7;
    for (let k = 1; k < NX; k++) for (let j = 0; j < NY; j++) { const i = j * NX + k, a = sh[i - 1], b = sh[Math.min(NY - 1, Math.max(0, j - 1)) * NX + k - 1]; sh[i] = Math.max(h[i], a * .65 + b * .35 - .30); }
    const tmp = new Float32Array(N), bl = new Float32Array(N);
    for (let j = 0; j < NY; j++) { let a = 0; const o = j * NX; for (let k = -R; k < NX; k++) { if (k + R < NX) a += h[o + k + R]; if (k - R - 1 >= 0) a -= h[o + k - R - 1]; if (k >= 0) tmp[o + k] = a / (Math.min(NX - 1, k + R) - Math.max(0, k - R) + 1); } }
    for (let k = 0; k < NX; k++) { let a = 0; for (let j = -R; j < NY; j++) { if (j + R < NY) a += tmp[(j + R) * NX + k]; if (j - R - 1 >= 0) a -= tmp[(j - R - 1) * NX + k]; if (j >= 0) bl[j * NX + k] = a / (Math.min(NY - 1, j + R) - Math.max(0, j - R) + 1); } }
    for (let i = 0; i < N; i++) ao[i] = (1 - .30 * smooth(0, 1.6, sh[i] - h[i])) * clamp(1 + (h[i] - bl[i]) * .11, .70, 1.10) * (bump[i] > 0 ? .9 + Math.min(.2, bump[i] * .13) : 1);
    delete s.put; delete s.mix; delete s.each; return s;
  }

  /* ---- 木・家・田畑 ---- */
  const tree = (x, y, size, thin) => { let m = 0; const u = x / size, v = y / size, a = Math.floor(u), b = Math.floor(v); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) { if (thin && rnd(i * 7 + 3, j * 5 + 11) < thin) continue; const dx = u - i - .2 - .6 * rnd(i, j), dy = v - j - .2 - .6 * rnd(j + 91, i), q = 1 - (dx * dx + dy * dy) * 2.9; if (q > m) m = q; } return m; };
  function woods(s, i, x, y, dark, thin) { const t = tree(x, y, 1.5, thin); if (t <= 0) return 0; s.bump[i] = Math.sqrt(t) * 1.15; const v = rnd(Math.floor(x / 1.5), Math.floor(y / 1.5)); s.put(i, dark ? COL.forest2 : COL.forest, .84 + .16 * t + .12 * v); return t; }
  const ROOFS = ['#8a5748', '#5e6c76', '#74685f', '#a0644f', '#4f6370'].map(hex);
  function house(s, x, y, w, d, ok) {
    const c = ROOFS[Math.floor(rnd(x * 13, y * 17) * 5)];
    for (let b = -d; b <= d; b += 1 / K) for (let a = -w; a <= w; a += 1 / K) { const i = s.at(x + a, y + b); if (ok && !ok(i)) continue; s.bump[i] = .75 + .55 * (1 - Math.abs(b) / d); s.put(i, c, b < 0 ? 1.1 : .92); }
  }
  /* 区画の線は明るく。種類ごとに色を散らす */
  function plots(x, y, a, w, d) { const u = x * Math.cos(a) - y * Math.sin(a), v = x * Math.sin(a) + y * Math.cos(a), i = Math.floor(u / w), j = Math.floor(v / d), e = Math.min(u - i * w, v - j * d); return { r: rnd(i, j), edge: e < .26, u, v }; }
  const PADDY = ['#a9cf93', '#98c587', '#b9d79a', '#8fbf8e', '#c3da9f'].map(hex), DRY = ['#cdb87e', '#b9a469', '#a9bb6b', '#d6c48d', '#97ad5e'].map(hex);
  const paddy = (s, i, x, y, a) => { const p = plots(x, y, a, 4.6, 2.9); s.put(i, PADDY[p.r * 5 | 0], 1); if (p.edge) s.mix(i, COL.road, .5); };
  const dry = (s, i, x, y, a) => { const p = plots(x, y, a, 3.6, 2.7); s.put(i, DRY[p.r * 5 | 0], .97 + .06 * Math.sin(p.v * 9)); if (p.edge) s.mix(i, COL.road, .5); };
  function orchard(s, i, x, y, a) { const u = x * Math.cos(a) - y * Math.sin(a), v = x * Math.sin(a) + y * Math.cos(a), p = ((u / 1.5 % 1) + 1) % 1 - .5, q = ((v / 1.5 % 1) + 1) % 1 - .5, t = 1 - (p * p + q * q) * 8; s.put(i, t > 0 ? COL.leaf : COL.field, t > 0 ? .74 + .2 * t : 1.04); if (t > 0) s.bump[i] = .75 * Math.sqrt(t); }
  const strata = (bands, wob) => (x, z, h) => { const d = h - z + (wob ? (vn(x * .16, 3) - .5) * wob : 0); let c = bands[bands.length - 1]; for (const b of bands) if (d < b[0]) { c = b; break; } return c; };

  /* ==== 1 河川：山から海まで ==== */
  function river() {
    const s = land('river', ['vvalley', 'vfloor', 'fantop', 'fanmid', 'fanend', 'levee', 'swamp', 'oxbow', 'delta', 'terrace', 'upland'], { interval: 1.5 }), { h, id, n } = s;
    const up = curve([[37, 104], [42, 94], [35, 85], [42, 75], [44, 65]]), wash = curve([[44, 65], [49, 57], [57, 49], [66, 42]]);
    const low = curve([[66, 42], [73, 34.5], [81, 36], [87, 45], [95.5, 44.5], [100, 34], [107, 28.5], [116, 32], [120, 41.5], [129, 43.5], [136, 35.5], [145, 30], [155, 33]]);
    const arms = [[[155, 33], [163, 38], [174, 42], [186, 44]], [[155, 33], [166, 31], [178, 29], [192, 29]], [[155, 33], [162, 26], [171, 19], [181, 14]]].map(a => curve(a));
    const trib = curve([[141, 104], [136, 93], [132, 84], [124, 76], [121, 67], [113, 58], [111, 48], [113, 41], [113, 31]]), flat = curve([[82, 104], [86, 92], [80, 80], [84, 68], [87, 56], [90, 50], [91, 46]]);
    const ox = curve([[122, 24], [118.6, 20.5], [120, 15.4], [126, 13.4], [131.6, 15.6], [132.8, 20.6], [129.6, 24]]), ox2 = curve([[76, 27.5], [73, 24], [76, 19.5], [81, 19.2], [84, 23], [82.4, 27.4]]);
    const dU = near(up, 24), dW = near(wash, 6), dL = near(low, 22), dA = arms.map(a => near(a, 14)), dT = near(trib, 26), dF = near(flat, 20), dO = near(ox, 5), dO2 = near(ox2, 5), gully = near(curve([[167, 54], [169, 63], [165, 72], [169, 82]]), 7), gully2 = near(curve([[195, 54], [193, 61], [196, 68]]), 6);
    const plainAt = (x, y) => 1.0 + .009 * (170 - x) + .008 * y, surf = new Float32Array(N), sea = new Float32Array(N);
    const FA = [44, 66], FR = 29;
    s.each((i, x, y) => {
      const ns = s.noise[i], big = fbm(x * .06, y * .06, 3), p = plainAt(x, y);
      const cx = lerp(166 + 5 * Math.sin(y * .13) + 6 * (big - .5), 260, smooth(50, 60, y)), da = Math.min(dA[0].d[i], dA[1].d[i], dA[2].d[i]);
      const shore = Math.max(cx - x, 6.6 + 3 * (ns - .5) - da);
      let z = p + (ns - .5) * .1, code = 0, mat = 'plain';
      /* 山 */
      const foot = lerp(56, 68, smooth(8, 44, x)) + 5 * smooth(56, 72, x) + 6 * (big - .5) - 2, rg = ridge(x * .034 + 2, y * .034 + 5, 4), mt = smooth(0, 26, y - foot) * smooth(152, 138, x + (big - .5) * 10);
      z += mt * (7 + 27 * rg) + smooth(0, 5, y - foot) * smooth(152, 146, x) * 2.4;
      /* V字谷 */
      const bedU = 6.5 + Math.max(0, y - 66) * .24;
      if (y > 60 && dU.d[i] < 23) { const v = bedU + dU.d[i] * 1.75 + (ns - .5) * 1.6; if (v < z) { z = v; if (dU.d[i] < 9.5 && y > 71) code = n.vvalley; } }
      /* 扇状地 */
      const fx = x - FA[0], fy = y - FA[1], fr = Math.hypot(fx, fy * 1.04) * (1 + .10 * (big - .5) * 2), fan = fy < 4 && fr < FR + 1;
      if (fan) { const v = p + 8.2 * Math.pow(Math.max(0, 1 - fr / FR), 1.05) + (ns - .5) * .3; if (v > z - .2 || (fr < 9 && y < 68)) { z = Math.max(z, v); code = fr < 9 ? n.fantop : fr < 22 ? n.fanmid : n.fanend; } }
      /* 谷底平野 */
      if (y > 60) { const bed = p + .6 + Math.max(0, y - 64) * .10, d = dF.d[i], v = d < 5.2 ? bed + (ns - .5) * .2 : bed + (d - 5.2) * 1.9; if (v < z) { z = v; if (d < 5.6 && y > 69) code = n.vfloor; } }
      /* 段丘 */
      if (y > 50) {
        const d = dT.d[i], bed = p + Math.max(0, y - 50) * .055, side = trib[Math.min(trib.length - 1, Math.round(dT.t[i] * (trib.length - 1)))][0] > x, w = (vn(y * .13, side ? 4 : 9) - .5) * 2.4;
        const st = (a, b, r) => r * smooth(0, .9, d - a - w * b), v = bed + st(3.4, .3, 2.3) + st(8.8, .9, 2.6) + st(15, 1, 2.9) + Math.max(0, d - 21) * 1.2 + (ns - .5) * .22, edge = smooth(50, 60, y + (vn(x * .13, 7) - .5) * 7 + (x - 110) * .12);
        if (d < 25) { const t = lerp(z, v, edge); if (d < 21 || t < z) { if (d < 21.5 + w) { z = t; if (edge > .2 && d > 2.8) code = n.terrace; } else z = Math.min(z, t); } }
      }
      /* 台地 */
      const ue = 56 + 5 * (vn(x * .09, 2) - .5) + 1.6 * (ns - .5), ul = 149 + 5 * (vn(3, y * .09) - .5), uh = smooth(0, 1.7, Math.min(y - ue, x - ul));
      if (uh > 0) { const gd = Math.min(gully.d[i], gully2.d[i]), t = p + (8.5 - p) * uh * smooth(1.2, 3.4, gd) + (ns - .5) * .12; if (t > z || uh > .5) { z = Math.max(p, t); code = n.upland; if (gd < 1.5) mat = 'gully'; } }
      /* 氾濫原 */
      const dl = dL.d[i], w = 1.15 + .3 * ns, open = y < 56 && !code;
      if (dl < 21.5 && (open || dl < 5) && x < 160) {
        if (dl < w) { z = p - .55; mat = 'river'; code = 0; } else if (dl < 4.6 + 1.1 * (ns - .5)) { z = p + 1.75 * smooth(w, w + .7, dl) * smooth(5, 3, dl); code = n.levee; }
        else if (open && x > 60 + Math.abs(y - 37) * .5 + 16 * (big - .5) && x < 172 && dl < 17 + 7 * (big - .5) && shore > 2) { z = p - .35; code = n.swamp; }
      }
      const od = Math.min(dO.d[i], dO2.d[i]);
      if (od < 2.2 && y < 58 && dl > 3) { if (od < 1.25) { z = p - .7; mat = 'river'; code = n.oxbow; } else { z = p + .5; if (od < 1.8) code = n.oxbow; } }
      /* 川筋 */
      if (y > 60 && dU.d[i] < .75) { z = Math.min(z, bedU); mat = 'river'; }
      if (fan && dW.d[i] < 1.5 && fr > 3) { z -= .5; mat = fr > 20 ? 'river' : 'wash'; }
      if (y > 34 && dF.d[i] < .6 && !(dl < 1.4)) { z -= .3; mat = 'river'; }
      if (y > 36 && dT.d[i] < 1.05 && !(dl < 1.4)) { z = Math.min(z, p + Math.max(0, y - 50) * .055 - .35); mat = 'river'; if (code === n.terrace) code = 0; }
      /* 海と三角州 */
      if (y < 57 && !(uh > .3)) {
        if (shore < 5) { const t = shore > 0 ? .28 + Math.min(p, shore * .22) : Math.max(-9, shore * .42 - .4); z = Math.min(z, t); }
        if (da < 1.05 && x > 154) { z = Math.min(z, .02) - .25; if (shore > 0) mat = 'river'; }
        const dd = Math.hypot(x - 155, (y - 31) * 1.1); if (shore > -.4 && dd < 44 && x > 156.5 + Math.abs(y - 32) * .42 + 5 * (big - .5) && y > 5 && y < 52) code = n.delta; else if (shore <= 0) code = 0;
      }
      h[i] = z; id[i] = code; surf[i] = y < 57 && x > 56 && code !== n.upland && shore > 0 ? p - 1.5 * smooth(9, 0, shore) - 2.8 * smooth(14, 21, dl + 6 * (big - .5)) : -60; sea[i] = x > 140 ? 0 : -60;
      /* 色 */
      if (mat === 'river') s.put(i, COL.river, 1); else if (mat === 'wash') s.put(i, COL.gravel, .94 + .12 * ns);
      else if (mat === 'gully') paddy(s, i, x, y, .3);
      else if (code === n.vvalley || (mt > .05 && !code)) { const rock = smooth(.62, .8, ns + mt * .1); s.put(i, COL.forest, .9); if (rock > .5) s.put(i, COL.rock, .95); else woods(s, i, x, y, rnd(Math.floor(x / 6), Math.floor(y / 6)) > .5); }
      else if (code === n.vfloor) dF.d[i] < 4.6 ? paddy(s, i, x, y, .15) : s.put(i, COL.grass, 1);
      else if (code === n.fantop) { s.put(i, COL.gravel, .92 + .1 * ns); if (dW.d[i] > 2.4 && ns > .46) woods(s, i, x, y, 0, .4); }
      else if (code === n.fanmid) dW.d[i] < 2.4 ? s.put(i, COL.gravel, 1) : orchard(s, i, x, y, .5);
      else if (code === n.fanend) fr < 24.5 ? dry(s, i, x, y, .5) : paddy(s, i, x, y, .5);
      else if (code === n.levee) dry(s, i, x, y, .12);
      else if (code === n.oxbow) s.put(i, COL.grass, .92);
      else if (code === n.terrace) { const d = dT.d[i]; d < 8 ? paddy(s, i, x, y, .1) : dry(s, i, x, y, .1); }
      else if (code === n.upland) { if (uh < .97 || (Math.min(gully.d[i], gully2.d[i]) < 3.4)) { s.put(i, COL.forest, .95); woods(s, i, x, y, 0); } else if (fbm(x * .07 + 9, y * .07, 2) > .57) { s.put(i, COL.forest, .95); woods(s, i, x, y, 1); } else if (fbm(x * .05, y * .06 + 30, 2) > .54) { const v = Math.sin((x * .25 + y) * 4.2); s.put(i, v > -.1 ? COL.leaf : COL.field, v > -.1 ? .74 : .95); if (v > -.1) s.bump[i] = .35; } else dry(s, i, x, y, -.12); }
      else if (code === n.delta) shore < 1.1 ? s.put(i, COL.sand, .96) : paddy(s, i, x, y, -.15);
      else if (y < 57 && shore < 1.6) s.put(i, shore < 0 ? COL.bed : COL.sand, 1);
      else paddy(s, i, x, y, code === n.swamp ? .12 : -.08);
    });
    const only = c => i => id[i] === c;
    along(low, 2.6, (x, y, dx, dy) => { [3.0, -3.0].forEach((o, k) => { if (rnd(x * 9, y * 9 + k) > .34) house(s, x - dy * o, y + dx * o, .8, .6, only(n.levee)); }); });
    for (let a = -2.9; a < -.35; a += .11) for (const r of [24.4, 26]) if (rnd(a * 90, r) > .3) house(s, FA[0] + Math.cos(a) * r, FA[1] + Math.sin(a) * r, .8, .6, only(n.fanend));
    for (let k = 0; k < 46; k++) { const x = 152 + rnd(k, 1) * 56, y = 62 + rnd(k, 2) * 36; house(s, x, y, .8, .6, i => id[i] === n.upland && s.bump[i] === 0 && h[i] > plainAt(x, y) + 7); }
    along(trib, 3.2, (x, y, dx, dy) => { if (y > 56) [10.6, -10.8].forEach((o, k) => { if (rnd(x * 5, y * 5 + k) > .45) house(s, x - dy * o, y + dx * o, .75, .55, only(n.terrace)); }); });
    along(flat, 4, (x, y, dx) => { if (y > 72 && rnd(x * 3, y * 3) > .3) house(s, x + 4, y, .7, .5, only(n.vfloor)); });
    s.covers = [{ surf: sea, near: '#7cc4cf', far: '#256f97', depth: .30 }, { surf: surf, lift: [-1.6, 1.15], near: '#8fb4c2', far: '#5a8ba0', depth: .8, flood: 1 }];
    const g = strata([[1.2, 176, 158, 112], [3.4, 201, 184, 140], [6, 186, 166, 124], [99, 158, 146, 124]], 1.6); s.front = (x, z, hh) => { const b = g(x, z, hh); return [b[1], b[2], b[3], 0]; };
    return finish(s);
  }

  /* ==== 2 海岸：沈んだ海岸、砂の地形、持ち上がった海岸 ==== */
  function coast() {
    const s = land('coast', ['ria', 'estuary', 'spit', 'bar', 'lagoon', 'tombolo', 'dune', 'cplain', 'mterrace', 'cliff', 'bench'], { interval: 2, level0: .5 }), { h, id, n } = s;
    const SH = [[50, 53], [60, 53], [70, 53], [79, 50], [84, 46], [88, 50], [94, 58], [101, 62], [108, 59], [113, 51], [117, 45], [121, 48], [127, 55], [134, 57], [141, 54], [150, 50], [160, 48], [172, 47], [181, 46], [186, 43], [198, 41], [212, 43]];
    const shoreAt = x => { let i = 1; while (i < SH.length - 1 && SH[i][0] < x) i++; const [a, b] = SH[i - 1], [c, d] = SH[i], t = clamp((x - a) / (c - a), 0, 1); return lerp(b, d, t * t * (3 - 2 * t)); };
    const V = [[[15, 24], [17, 40], [12, 53], [16, 67], [13, 84], [15, 96]], [[17, 40], [25, 49], [27, 60], [24, 72]], [[12, 53], [4, 62], [3, 74]], [[37, 24], [35, 40], [40, 53], [36, 67], [40, 82], [37, 96]], [[40, 53], [48, 60], [50, 71]], [[35, 40], [29, 45], [30, 52]]].map(a => near(curve(a), 20));
    const tb = near(curve([[72, 31], [73.5, 42], [71, 55]]), 7), br = curve([[84, 46], [92, 42.6], [101, 41.4], [110, 42.4], [117, 45.5]]), dB = near(br, 6), sp = curve([[118, 45], [124, 40.6], [131, 38.6], [138, 39.6], [142, 43.5], [140.6, 47.6]]), dS = near(sp, 6);
    const es = near(curve([[153, 40], [153.4, 52], [150, 63], [153, 75], [149, 87], [152, 104]]), 12), brY = x => { let b = 45; for (const p of br) if (p[0] <= x) b = p[1]; return b; };
    const mouth = y => .75 + 8.4 * Math.pow(clamp((82 - y) / 36, 0, 1), 1.9);
    s.each((i, x, y) => {
      const ns = s.noise[i], big = fbm(x * .06 + 40, y * .06, 3), L = y - shoreAt(x) + (ns - .5) * 1.6; let z, code = 0, mat = '';
      /* 右側のふつうの海岸 */
      z = L > 0 ? .3 + Math.min(1.3, L * .11) : Math.max(-10.5, -.5 + L * .27);
      const hill = smooth(0, 24, y - 77 - 9 * (big - .5)) * smooth(1, 11.9, es.d[i]); z += hill * (5 + 17 * ridge(x * .036 + 8, y * .036, 4)); if (hill > .06) mat = 'wood';
      for (const [cx, cy, hh, rr] of [[85, 50, 5.5, 7], [117.5, 49, 6, 7]]) { const q = Math.hypot(x - cx, (y - cy) * .8) / rr; if (q < 1) { const v = hh * Math.pow(1 - q * q, 1.4); if (v > z) { z = v; mat = 'wood'; } } }
      /* リアス海岸 */
      const rw = smooth(60, 52, x + 6 * (big - .5));
      if (rw > 0) {
        let dv = 20; for (const v of V) if (v.d[i] < dv) dv = v.d[i];
        const rg = ridge(x * .045 + 1, y * .045 + 7, 4), bed = -10 + (y - 24) * .235, m = Math.min(6 + 11 * rg + smooth(60, 96, y) * 5, (y - 25 + 9 * (big - .5)) * 1.0 - 2.5), v = Math.min(m, bed + dv * 1.7 + (ns - .5) * 1.5), t = Math.max(v, -10.5);
        z = lerp(z, t, rw); mat = 'wood'; if (rw > .5 && y > 27 && y < 71 + 5 * (big - .5)) code = n.ria;
      }
      /* 陸繋島と砂の橋 */
      const it = Math.hypot(x - 72, (y - 24) * 1.1) / (8.6 * (1 + .3 * (big - .5) + .1 * (ns - .5)));
      if (it < 1.35) { const v = it < 1 ? 9.5 * Math.pow(1 - it * it, .75) + .3 : -(it - 1) * 9; if (v > z) { z = v; mat = 'wood'; } if (it < 1.05) code = n.tombolo; }
      const tw = 1.9 + 2.2 * Math.pow(Math.abs(tb.t[i] * 2 - 1), 2); if (tb.d[i] < tw + 2 && it > .9) { const v = tb.d[i] < tw ? .75 : .75 - (tb.d[i] - tw) * 1.5; if (v > z) { z = v; if (tb.d[i] < tw + .5) { mat = 'sand'; code = n.tombolo; } } }
      /* 砂州とラグーン */
      if (x > 83 && x < 119) {
        const gap = dB.t[i] > .73 && dB.t[i] < .79, v = gap ? -1 : dB.d[i] < 1.6 ? .85 : .85 - (dB.d[i] - 1.6) * 1.2;
        if (dB.d[i] < 5 && v > z) { z = v; if (dB.d[i] < 2.1 && !gap) { mat = dB.d[i] < .8 ? 'pine' : 'sand'; code = n.bar; } }
        else if (y > brY(x) + 1 && z < .1 && x > 85 && x < 117) { z = Math.max(z, -1.8); if (z < .02) code = n.lagoon; }
      }
      /* 砂嘴 */
      if (dS.d[i] < 5) { const w = 1.35 + .9 * smooth(.5, .9, dS.t[i]), v = dS.d[i] < w ? .85 : .85 - (dS.d[i] - w) * 1.1; if (v > z) { z = v; if (dS.d[i] < w + .5) { mat = dS.d[i] < .7 ? 'pine' : 'sand'; code = n.spit; } } }
      /* エスチュアリ */
      const ew = mouth(y), ed = es.d[i];
      if (y > 28 && ed < ew + 5) { if (ed < ew) { const v = lerp(-3.2, -.4, smooth(46, 80, y)) * smooth(ew, ew * .4, ed) * smooth(28, 54, y) - .25 * smooth(40, 52, y); z = Math.min(z, y > 84 ? Math.max(v, .2) : v); mat = y > 80 ? 'river' : 'bed'; } if (y > 44 && y < 82 && ed < ew + .6) code = n.estuary; }
      /* 海岸平野と砂丘 */
      if (x > 162 && x < 184 && !code) {
        const e = smooth(162, 165, x) * smooth(184, 181, x + 3 * (big - .5));
        if (e > .5 && L > .8 && L < 7.6) { const d = fbm(x * .20, y * .32 + 4, 2); z += e * 4.2 * smooth(.8, 3.4, L) * smooth(7.6, 4.6, L) * Math.pow(d, 1.3) * 1.3; mat = 'dune'; code = n.dune; }
        else if (e > .5 && L >= 7.6 && y < 76 + 6 * (big - .5)) { z = .9 + L * .035 + .22 * Math.sin(L * 1.25); code = n.cplain; mat = 'field'; }
      }
      /* 海岸段丘・海食崖・海食台 */
      const te = smooth(182, 185, x + 3 * (vn(y * .2, 5) - .5));
      if (te > 0) {
        const c2 = 63 + 6 * (vn(x * .12, 12) - .5), c3 = 82 + 6 * (big - .5), t = L > -.2 ? 8.2 * smooth(-.2, 1.1, L) + 6.4 * smooth(c2, c2 + 2.2, y) + (y > c3 ? (y - c3) * .34 * (1 + ridge(x * .05, y * .05, 3)) : 0) + (ns - .5) * .2 : L > -10 + 3 * (big - .5) ? -.42 + .75 * smooth(.56, .74, ns) : Math.max(-10.5, -.6 + (L + 9) * 1.1);
        z = lerp(z, t, te); mat = '';
        if (te > .5) { if (L > 1.5 && y < c3 + 2) { code = n.mterrace; mat = y > c2 - .3 && y < c2 + 2.4 ? 'wood' : 'field'; } else if (L > -.9 && L <= 1.5) { code = n.cliff; mat = 'cliff'; } else if (L <= -.9 && L > -10 + 3 * (big - .5)) { code = n.bench; mat = 'bench'; } else if (y > c3) mat = 'wood'; }
        else if (te > .06 && L > 0) mat = 'wood';
      }
      h[i] = z; id[i] = code;
      if (mat === 'river' || (mat === 'bed' && y > 80)) s.put(i, COL.river, 1);
      else if (mat === 'cliff') { s.put(i, COL.rock, .92 + .2 * ns); if (((z * 1.3) % 1 + 1) % 1 < .3) s.mix(i, COL.rock2, .8); }
      else if (mat === 'bench') { s.put(i, COL.rock2, .86 + .3 * ns); if (Math.sin((x * .5 + y) * 3.4) > .5) s.mix(i, COL.rock, .7); }
      else if (z < .02 && mat !== 'dune') { s.put(i, COL.bed, .96 + .1 * ns); if (rw > .5) s.mix(i, COL.mud, .5); }
      else if (mat === 'dune') { s.put(i, COL.sand, 1.02); if (Math.sin((x * .3 + y) * 5) > .75) s.mix(i, COL.wet, .5); }
      else if (mat === 'sand') s.put(i, COL.sand, 1);
      else if (mat === 'pine') { s.put(i, COL.sand, .95); woods(s, i, x, y, 1, .15); }
      else if (mat === 'wood') { if (z < .55) s.put(i, COL.sand, .95); else { s.put(i, COL.forest, .92); woods(s, i, x, y, rnd(Math.floor(x / 6), Math.floor(y / 6)) > .5); } }
      else if (L > 0 && L < 2.4 && z < 1) s.put(i, COL.sand, 1);
      else if (code === n.mterrace) dry(s, i, x, y, .08);
      else if (code === n.cplain) Math.sin(L * 1.25) > -.1 ? dry(s, i, x, y, 0) : paddy(s, i, x, y, 0);
      else paddy(s, i, x, y, .06);
    });
    const dryLand = i => h[i] > .25 && s.bump[i] < .5;
    for (let k = 0; k < 95; k++) { const x = 143 + rnd(k, 3) * 20, y = 56 + rnd(k, 4) * 20; if (es.d[s.at(x, y)] > mouth(y) + 1.3 && x < 165 && es.d[s.at(x, y)] < 11.9) house(s, x, y, .75, .6, i => dryLand(i) && id[i] !== n.estuary); }
    for (let k = 0; k < 11; k++) { const x = 166 + rnd(k, 5) * 15, y = 58 + rnd(k, 6) * 16; house(s, x, y, .7, .55, i => id[i] === n.cplain); }
    for (let k = 0; k < 26; k++) { const x = 187 + rnd(k, 7) * 22, y = 46 + rnd(k, 8) * 12; house(s, x, y, .7, .55, i => id[i] === n.mterrace && s.bump[i] === 0); }
    for (let k = 0; k < 16; k++) house(s, 66 + rnd(k, 9) * 13, 56.5 + rnd(k, 10) * 6, .7, .55, dryLand);
    [[16, 70], [18, 71.5], [37, 71], [39, 72], [27.5, 62], [50, 70]].forEach(([x, y]) => house(s, x, y, .75, .6, i => h[i] > .2 && h[i] < 5));
    s.covers = [{ lift: [-8, 8], near: '#86cdd3', far: '#246c97', depth: .34 }];
    const g = strata([[1.6, 201, 187, 146], [4.4, 178, 163, 126], [99, 152, 143, 128]], 1.6); s.front = (x, z, hh) => { const b = g(x, z, hh); return [b[1], b[2], b[3], 0]; }; s.base = 13;
    return finish(s);
  }

  /* ==== 3 サンゴ礁：島が沈むにつれて変わる3つの形 ==== */
  function reef() {
    const s = land('reef', ['fringing', 'barrier', 'atoll', 'rlagoon'], { base: 27, interval: 2, glass: true }), { h, id, n } = s;
    s.each((i, x, y) => {
      const ns = s.noise[i]; let z = -13 + (ns - .5) * .8, code = 0, mat = 'bed';
      [[35, 45, 0], [105, 45, 1], [175, 45, 2]].forEach(([cx, cy, k]) => {
        const dx = x - cx, dy = (y - cy) * 1.06, d0 = Math.hypot(dx, dy); if (d0 > 36) return;
        const a = Math.atan2(dy, dx), w = 1 + .22 * (vn(Math.cos(a) * 1.7 + 5 + k * 9, Math.sin(a) * 1.7 + 5) - .5), d = d0 / w + (ns - .5) * .9, crest = [25, 27, 27.5][k], inner = [18.5, 22.4, 22.6][k], isl = [18.5, 10.5, -9][k], top = [27, 15, 0][k];
        const passA = k === 1 ? [-1.1, 2.5] : k === 2 ? [-2.0, .4] : [], pass = passA.some(q => Math.abs(Math.atan2(Math.sin(a - q), Math.cos(a - q))) < .06);
        let v = -20, c = 0, m = '';
        if (d < isl) { v = .35 + top * Math.pow(Math.max(0, 1 - d / isl), 1.15) * (1 + .5 * (ridge(x * .07, y * .07 + k * 5, 3) - .5)); m = v < .75 ? 'sand' : 'isle'; }
        else if (d < inner) { v = k ? Math.max(-2.7 + (ns - .5) * .7, k === 1 ? -.2 - (d - isl) * .9 : -9, -.4 - (inner - d) * 1.6) : -.35; if (k) { c = n.rlagoon; m = 'floor'; } }
        else if (d < crest) { v = -.32 + (ns - .5) * .3; m = 'reef'; c = [n.fringing, n.barrier, n.atoll][k];
          if (k === 2 && !pass && vn(a * 2.6 + 9, 4) > .40 && d > inner + 1.1 && d < crest - 1.4) { v = .75; m = 'motu'; }
          if (k === 1 && !pass && vn(a * 3.1 + 3, 8) > .66 && d > inner + 1.4 && d < crest - 1.3) { v = .6; m = 'motu'; }
          if (d > crest - .8) m = 'surf'; if (pass) { v = -2.4; m = 'floor'; c = n.rlagoon; } }
        else { v = -.6 - (d - crest) * 2.2; m = 'slope'; }
        if (v > z) { z = v; code = c; mat = m; }
      });
      h[i] = z; id[i] = code;
      if (mat === 'isle') { s.put(i, COL.forest, .95); woods(s, i, x, y, ns > .55); if (z > 12 && ns > .58) { s.put(i, COL.rock2, .9); s.bump[i] = 0; } }
      else if (mat === 'sand') s.put(i, COL.sand, 1.04);
      else if (mat === 'motu') { s.put(i, COL.sand, 1.03); woods(s, i, x, y, 0, .3); }
      else if (mat === 'surf') s.put(i, [246, 252, 252], 1);
      else if (mat === 'reef') s.put(i, ns > .52 ? [206, 176, 128] : [180, 178, 122], 1);
      else if (mat === 'floor') s.put(i, [232, 224, 190], 1);
      else s.put(i, [120, 140, 150], 1);
    });
    for (let k = 0; k < 16; k++) { const a = -2.7 + k * .15; house(s, 35 + Math.cos(a) * 17.2, 45 + Math.sin(a) * 16.4, .7, .55, i => h[i] > .3 && h[i] < 2.6); }
    s.covers = [{ near: '#93e2d6', far: '#1c70a8', depth: .21 }];
    /* 手前は、島のまんなかで切った海の中のようす。火山の島が沈み、サンゴ礁の石灰岩が厚くなる */
    s.front = (x, z) => {
      const k = Math.min(2, Math.floor(x / 70)), w = (vn(x * .3, z * .3 + k * 7) - .5) * 1.4, d = Math.abs(x - [35, 105, 175][k]) + w * .5, crest = [25, 27, 27.5][k], inner = [18.5, 22.4, 22.6][k];
      const vol = [18.5 - d, 10.2 - d, -9 - d * .42][k] * [1, .82, 1][k] + w * .5, reef = d < inner ? (k ? -2.8 : -.3) : d < crest ? -.35 : -.6 - (d - crest) * 2.7;
      if (z < -23.4 + w * .4) return [150, 140, 122, 0];
      if (z < vol) return ((x * .8 + z) % 6 + 6) % 6 < .3 ? [92, 88, 92, 0] : [108, 103, 106, 0];
      if (z < reef) return [238 + w * 6, 222 + w * 6, 184 + w * 6, [n.fringing, n.barrier, n.atoll][k]];
      const t = Math.min(1, -z / 24); return [108 - t * 74, 190 - t * 92, 212 - t * 62, 0];
    };
    return finish(s);
  }

  /* ==== 4 氷河：高い山、フィヨルド、大陸氷河のあと ==== */
  function glacier() {
    const s = land('glacier', ['horn', 'cirque', 'uvalley', 'fjord', 'moraine', 'glake', 'drumlin', 'esker'], { interval: 3, base: 11 }), { h, id, n } = s;
    const F = near(curve([[36, 106], [31, 90], [25, 74], [28, 56], [21, 38], [24, 20], [21, -6]]), 34), U = near(curve([[80, 77], [88, 67], [97, 57], [102, 47], [104, 38]]), 22), mo = near(curve([[86, 41], [89, 30], [97, 23.5], [108, 22.5], [118, 28], [122, 39]]), 6);
    const tm = near(curve([[126, 19], [142, 12], [162, 15], [184, 10], [214, 15]]), 8), ek = near(curve([[199, 100], [190, 88], [195, 76], [185, 64], [191, 52], [183, 40], [186, 30]]), 5), out = near(curve([[104, 30], [105, 22], [109, 12], [106, -4]]), 4);
    const CQ = [[80, 77, 14, 7.6], [59, 77, 16.2, 7], [97, 86, 14, 6.6]], DR = [[140, 78], [154, 84], [147, 66], [161, 71], [172, 80], [138, 53], [153, 53], [168, 58], [160, 41], [145, 38], [174, 44]];
    const ice = new Float32Array(N);
    s.each((i, x, y) => {
      const ns = s.noise[i], big = fbm(x * .05 + 11, y * .05 + 3, 3), low = 1.5 + .7 * (big - .5) + (ns - .5) * .15; let z = low, code = 0, mat = '', gl = -60;
      const rg = ridge(x * .036 + 3, y * .036 + 1, 4), foot = lerp(-20, 47, smooth(42, 60, x)) + 7 * (big - .5), mt = smooth(0, 9, y - foot) * smooth(130, 116, x + 8 * (big - .5));
      let m = 12 + 13 * rg + smooth(55, 92, y) * 4; m += 0;
      /* ホルン */
      const hd = Math.hypot(x - 70, (y - 86) * 1.05), ha = Math.atan2(y - 86, x - 70); m = Math.max(m - smooth(17, 4, hd) * 6, 12 + 25.5 * Math.exp(-hd / (7.2 + 2.2 * Math.cos(ha * 3 + .4)))) + (hd < 12 ? (ns - .5) * 1.6 : 0);
      z = lerp(low, m, mt); if (mt > .04) mat = 'mount'; if (hd < 8.5) code = n.horn;
      /* カール */
      CQ.forEach(([cx, cy, fl, r], k) => { const d = Math.hypot(x - cx, y - cy), q = y < cy ? Math.max(0, cy - y) * .35 : 0, v = fl - q + Math.pow(Math.max(0, d - r * .55), 1.75) * .95; if (d < r * 2 && v < z) { z = v; if (d < r * 1.22) { code = n.cirque; mat = d < r * .55 ? (k === 1 ? 'lake' : 'ice') : 'wall'; if (mat !== 'wall') z = fl - q * .4; } } if (d < r * 1.7) gl = Math.max(gl, fl + 8.5 - d * .3); });
      /* U字谷 */
      { const d = U.d[i], t = U.t[i], fl = lerp(12, 1.9, smooth(0, .85, t)), v = fl + Math.pow(Math.max(0, d - 5.4), 2) * .62; if (d < 16 && v < z && y < 80) { z = v; if (t > .16 && d < 10.4 && y > 44) { code = n.uvalley; mat = d < 5.6 ? 'floor' : 'wall'; } } if (d < 13 && y > 25) gl = Math.max(gl, fl + lerp(13, 7.5, t) - Math.pow(d / 13, 2) * 2.5); }
      /* フィヨルド */
      { const d = F.d[i], fl = -8 + smooth(76, 104, y) * 13, v = fl + Math.pow(Math.max(0, d - 4.4), 1.95) * .56; if (d < 16 && v < z && x < 60) { z = v; if (d < 9.8 && y < 90) { code = n.fjord; mat = 'wall'; } else if (y >= 90 && d < 6) mat = 'floor'; } if (d < 14) gl = Math.max(gl, 7.5 + y * .06 - Math.pow(d / 14, 2) * 2); }
      /* 平地：モレーンと湖 */
      if (mt < .3) {
        const ld = Math.hypot((x - 104) / 13.5, (y - 34) / 8.6) + (big - .5) * .3;
        if (ld < 1 && y < 47) { z = 1.0; mat = 'lake'; code = n.glake; }
        const lump = .75 + .5 * fbm(x * .22, y * .22, 2), g1 = mo.d[i] < 3.6 && out.d[i] > 1.2, g2 = tm.d[i] < 4.4;
        if (g1 || g2) { const w = g1 ? 3.6 : 4.4, dd = g1 ? mo.d[i] : tm.d[i], v = low + (g1 ? 3.3 : 4) * lump * Math.pow(Math.cos(dd / w * 1.57), 1.2); if (v > z) { z = v; code = n.moraine; mat = 'till'; } }
        if (x > 124) {
          let q = 0; for (const [a, b] of DR) { const u = (x - a) * .52 - (y - b) * .854, w = (x - a) * .854 + (y - b) * .52, e = Math.pow(u / (u > 0 ? 8.4 : 5.2), 2) + Math.pow(w / 2.9, 2); if (e < 1) q = Math.max(q, 3.6 * Math.pow(1 - e, .7)); }
          if (q > .1) { z = low + q; code = n.drumlin; mat = 'hill'; }
          else if (ek.d[i] < 1.9) { z = low + 3 * Math.cos(ek.d[i] / 1.9 * 1.5); code = n.esker; mat = 'esk'; }
          else if (!code && y > 21 && fbm(x * .085 + 3, y * .10 + 60, 3) < .385 + smooth(150, 200, x) * .035) { z = 1.0; mat = 'lake'; code = n.glake; }
          gl = Math.max(gl, low + 13 * Math.sqrt(clamp((y - 13 + 3 * (big - .5)) / 75, 0, 1)) - 11 * Math.pow(smooth(158, 121, x), 1.5) + (ns - .5) * .5);
        }
        if (out.d[i] < .8 && y < 27) { z = Math.min(z, 1.0); mat = 'lake'; code = 0; }
      }
      h[i] = z; id[i] = code; ice[i] = gl;
      if (mat === 'lake') s.put(i, COL.lake, 1);
      else if (mat === 'ice') s.put(i, [222, 238, 247], 1);
      else if (z < .02) s.put(i, COL.rock2, .8);
      else if (mat === 'till') { s.put(i, [186, 172, 138], .95 + .12 * ns); if (ns > .44) woods(s, i, x, y, 1, .35); }
      else if (mat === 'esk') s.put(i, [214, 198, 156], 1), ek.d[i] < 1 && woods(s, i, x, y, 1, .3);
      else if (mat === 'hill') { const p = plots(x, y, .55, 6, 3.4); s.put(i, p.r > .5 ? [156, 192, 112] : [176, 203, 124], 1); if (p.edge) s.mix(i, COL.forest, .45); }
      else if (mt > .04) {
        const snow = smooth(17.5, 20.5, z + (ns - .5) * 5) , green = smooth(13.5, 9, z + (ns - .5) * 5) * (mat === 'wall' ? .55 : 1);
        s.put(i, COL.rock, .86 + .24 * ns); if (green > .3) { s.mix(i, COL.grass, Math.min(1, green * 1.2)); if (green > .55 && ns > .40 && mat !== 'floor') woods(s, i, x, y, 1, .2); } if (snow > .4) { s.put(i, COL.snow, 1); s.bump[i] = 0; }
        if (mat === 'floor' && U.d[i] < .5) s.put(i, COL.river, 1);
      } else if (x < 118 + 22 * (big - .3)) fbm(x * .1, y * .1 + 9, 2) > .52 ? (s.put(i, COL.grass, .95), woods(s, i, x, y, 1, .1)) : dry(s, i, x, y, .1);
      else fbm(x * .09 + 20, y * .11, 2) > .50 ? (s.put(i, COL.grass, .92), woods(s, i, x, y, 1, .08)) : s.put(i, COL.grass, 1);
    });
    for (let k = 0; k < 22; k++) { const x = 66 + rnd(k, 1) * 52, y = 8 + rnd(k, 2) * 12; house(s, x, y, .75, .6, i => s.bump[i] === 0 && h[i] < 3 && !id[i]); }
    for (let k = 0; k < 9; k++) { const t = .5 + k * .05; house(s, 97 + k * .8 + (k % 2 ? 2 : -2), 57 - k * 1.5, .6, .5, i => id[i] === n.uvalley && h[i] < 5); }
    s.covers = [{ surf: null, near: '#6db4c4', far: '#1f5f86', depth: .22 }, { surf: ice, lift: [-19, 0], near: '#dcebf3', far: '#c6dcea', depth: .12, ice: 1 }];
    s.front = (x, z, hh) => { const d = hh - z, q = ((x * .9 + z * .5) % 9 + 9) % 9 < .35 ? .9 : 1; return x > 62 && d < 2.4 ? [188, 174, 140, 0] : [150 * q, 146 * q, 142 * q, x < 34 && hh < 8 && d < 1.6 ? n.fjord : 0]; };
    return finish(s);
  }

  /* ==== 5 カルスト：石灰岩が溶けた土地と、地下の洞窟 ==== */
  function karst() {
    const s = land('karst', ['doline', 'uvala', 'polje', 'karren', 'tower', 'cave'], { base: 25, interval: 1.5 }), { h, id, n } = s, TOP = 10.5;
    const DO = [[22, 25, 4.6], [36, 40, 4], [15, 45, 5], [47, 22, 3.8], [44, 56, 4.4], [24, 62, 3.8], [31, 1.5, 4.6]], UV = [[64, 30, 5], [71, 34, 5.8], [79, 31, 5.2], [72, 27, 4.4]];
    const TW = [[166, 80, 5.4, 21], [178, 89, 6.2, 25], [190, 78, 5.4, 20], [203, 87, 6.4, 25], [160, 63, 4.6, 16], [174, 60, 4.8, 17], [188, 59, 5, 19], [203, 64, 5.4, 20], [197, 38, 4, 13], [208, 44, 4.4, 14], [165, 40, 3.8, 12], [178, 74, 3.6, 13]];
    const rv = near(curve([[214, 74], [197, 70], [182, 67], [169, 70], [166, 52], [178, 46], [186, 34], [177, 20], [184, 8], [180, -4]]), 6), st = near(curve([[98, 64], [106, 56], [114, 52], [121, 43], [128, 38]]), 5);
    s.each((i, x, y) => {
      const ns = s.noise[i], big = fbm(x * .05 + 21, y * .05 + 8, 3), pl = smooth(156, 146, x + 9 * (big - .5) + (ns - .5) * 3); let code = 0, mat = 'grass';
      const lowz = .9 + (ns - .5) * .1; let z = lerp(lowz, TOP + 2.2 * (big - .5) + (ns - .5) * .3 + smooth(74, 100, y) * 2.5, pl); if (pl < .97) mat = pl > .04 ? 'edge' : 'paddy';
      let q = 0, u = 0; for (const [a, b, r] of DO) { const d = Math.hypot(x - a, y - b) / r + (ns - .5) * .12; if (d < 1) { q = Math.max(q, 4.2 * (1 - d * d)); } } for (const [a, b, r] of UV) { const d = Math.hypot(x - a, y - b) / r + (ns - .5) * .10; if (d < 1) u = Math.max(u, 5 * (1 - Math.pow(d, 2.6))); }
      if (q > .05) { z -= q; code = n.doline; mat = q > 2.9 ? 'soil' : 'grass'; } if (u > .05) { z -= u; code = n.uvala; mat = u > 4.1 ? 'soil' : 'grass'; }
      const pd = Math.pow(Math.pow(Math.abs(x - 114) / 26, 2.6) + Math.pow(Math.abs(y - 49) / 23, 2.6), 1 / 2.6) + .34 * (big - .5) + .05 * (ns - .5), pw = smooth(1.02, .88, pd);
      if (pw > 0) { z = lerp(z, 2.6 + (ns - .5) * .1, pw); code = n.polje; mat = pw > .97 ? 'polje' : 'edge'; if (st.d[i] < .7 && st.t[i] < .995) { z -= .35; mat = 'river'; } const pn = Math.hypot(x - 128.6, y - 37.6); if (pn < 1.9) { z -= 2.6 * (1 - pn / 1.9); mat = pn < 1.1 ? 'hole' : 'edge'; } }
      const kr = Math.hypot((x - 58) / 25, (y - 80) / 12) + .5 * (big - .5); if (kr < 1 && !code) { code = n.karren; mat = 'karren'; }
      for (const [a, b, r, hh] of TW) { const d = Math.hypot(x - a, (y - b) * 1.05) / (r * (1 + .5 * (vn(x * .22, y * .22) - .5))); if (d < 1) { const v = lowz + hh * Math.pow(1 - Math.pow(d, 3.2), .8) * (1 + .22 * (ns - .5)); if (v > z) { z = v; code = n.tower; mat = 'tower'; } } }
      if (pl < .03 && code !== n.tower && rv.d[i] < 1.7) { z = .3; mat = 'river'; }
      h[i] = z; id[i] = code;
      if (mat === 'river') s.put(i, COL.river, 1); else if (mat === 'hole') s.put(i, [48, 60, 66], 1);
      else if (mat === 'paddy') paddy(s, i, x, y, .1);
      else if (mat === 'polje') fbm(x * .11, y * .11, 2) > .60 ? paddy(s, i, x, y, .3) : dry(s, i, x, y, .3);
      else if (mat === 'soil') { s.put(i, [176, 112, 76], .96 + .1 * ns); if (Math.sin(y * 7) > .3) s.mix(i, COL.leaf, .55); }
      else if (mat === 'tower') s.put(i, COL.forest, .95);
      else if (mat === 'edge') { s.put(i, COL.lime2, .95 + .1 * ns); if (ns > .47) { s.put(i, COL.forest, .95); woods(s, i, x, y, 0, .2); } }
      else { s.put(i, COL.grass, .97 + .08 * (ns - .5)); if (mat === 'karren') { const t = tree(x, y, 1.75, .12); if (t > .12) { s.put(i, COL.lime, .92 + .16 * t); s.bump[i] = .35 + 1.25 * t; } } else if (!code && ns > .70) woods(s, i, x, y, 0, .2); else if (!code && ns < .24) { s.put(i, COL.lime, 1); s.bump[i] = .3; } }
    });
    s.each((i, x, y) => { if (id[i] !== n.tower) return; const g = Math.hypot(h[Math.min(N - 1, i + 1)] - h[Math.max(0, i - 1)], h[Math.min(N - 1, i + NX)] - h[Math.max(0, i - NX)]) * K / 2; if (g > 4.2 && s.noise[i] > .40) s.put(i, COL.lime, .9 + .2 * s.noise[i]); else woods(s, i, x, y, s.noise[i] > .5); });
    for (let k = 0; k < 26; k++) house(s, 100 + rnd(k, 1) * 14, 38 + rnd(k, 2) * 9, .75, .6, i => id[i] === n.polje && h[i] < 3);
    for (let k = 0; k < 18; k++) house(s, 168 + rnd(k, 3) * 34, 14 + rnd(k, 4) * 14, .75, .6, i => !id[i] && h[i] < 2 && rv.d[i] > 2.6);
    s.covers = [];
    /* 切り口：石灰岩と洞窟 */
    const room = (x, z) => Math.max(1 - Math.pow((x - 42) / 27, 2) - Math.pow((z + 5.5) / 10, 2), 1 - Math.pow((x - 86) / 24, 2) - Math.pow((z + 9) / 6.2, 2), 1 - Math.pow((x - 124) / 22, 2) - Math.pow((z + 12.6) / 2.6, 2)) + (vn(x * .22, z * .25) - .5) * .5;
    s.front = (x, z, hh) => {
      if (z < -18.5 + 1.4 * (vn(x * .06, 9) - .5)) return [138, 128, 116, 0];
      if (x > 150 + (hh - z) * 1.6) return hh - z < 1.8 ? [188, 172, 128, 0] : [205, 200, 188, 0];
      const shaft = Math.abs(x - 31 - (vn(z * .4, 2) - .5) * 1.6) < .55 && z < hh && z > 1, c = room(x, z);
      if (c > 0 || shaft) {
        if (z < -12.4 && !shaft) return [58, 140, 178, n.cave];
        const u = x / 3.1, a = Math.floor(u), f = Math.abs(u - a - .5) * 2, len = rnd(a, 3);
        /* つらら石は天井から、石筍は床から */
        let up = 0; for (let q = .25; q < 7.5; q += .25) if (room(x, z + q) <= 0) { up = q; break; } let dn = 0; for (let q = .25; q < 3.6; q += .25) if (room(x, z - q) <= 0) { dn = q; break; }
        if (!shaft && up && up < 7.2 * len * len * Math.pow(1 - f, .8)) return [240, 226, 190, n.cave]; if (!shaft && dn && len > .55 && dn < 3.4 * len * (1 - f)) return [228, 212, 174, n.cave];
        const u2 = x / 1.15, a2 = Math.floor(u2), f2 = Math.abs(u2 - a2 - .5) * 2; if (!shaft && up && up < 2.6 * rnd(a2, 9) * (1 - f2)) return [232, 218, 186, n.cave];
        const k = clamp(1.05 - c * .4, .7, 1.05); return [66 * k, 84 * k, 96 * k, n.cave];
      }
      const bed = ((z + (vn(x * .08, 1) - .5) * 1.4) % 2.7 + 2.7) % 2.7 < .22, jt = ((x + (Math.floor(z / 2.7) % 2) * 3.1) % 6.2 + 6.2) % 6.2 < .22, k = bed || jt ? .84 : .97 + .05 * (vn(x * .7, z * .9) - .5); return [221 * k, 215 * k, 200 * k, 0];
    };
    return finish(s);
  }

  /* ==== 6 防災の町：土地の種類と、災害の起こりやすさ（environment.html で使う） ==== */
  function bosai() {
    const s = land('bosai', ['valley', 'fan', 'cliff', 'slip', 'upland', 'levee', 'back', 'oldriver', 'fill', 'low'], { interval: 1.5 }), { h, id, n } = s;
    const main = curve([[106, 104], [101, 92], [104, 79], [98, 67], [92, 55], [97, 45], [110, 40], [124, 45], [138, 45], [150, 38], [163, 35], [178, 35]]), old = curve([[100, 40], [102, 29], [110, 20], [121, 19], [129, 27], [131, 39]]), ravine = curve([[36, 104], [40, 93], [34, 83], [39, 73], [41, 63]]);
    const dM = near(main, 26), dO = near(old, 5), dV = near(ravine, 16), FA = [41, 64], FR = 19, sea = new Float32Array(N), surf = new Float32Array(N);
    const plainAt = (x, y) => 1.0 + .010 * (172 - x) + .010 * y;
    const inFill = (x, y) => x > 171 && x < 201 && y > 6 && y < 28.5 && x - y < 188 && x + y < 222;
    s.each((i, x, y) => {
      const ns = s.noise[i], big = fbm(x * .06 + 7, y * .06, 3), p = plainAt(x, y), cx = 174 + 2.4 * Math.sin(y * .11) + 2 * (big - .5), shore = cx - x; let z = p + (ns - .5) * .1, code = 0, mat = 'plain';
      /* 山と、谷 */
      const foot = lerp(50, 65, smooth(6, 40, x)) + 5 * (big - .5), rg = ridge(x * .036 + 9, y * .036 + 2, 4), mt = smooth(0, 24, y - foot) * smooth(97, 82, x + (big - .5) * 8);
      z += mt * (8 + 27 * rg) + smooth(0, 5, y - foot) * smooth(97, 90, x) * 2.6;
      if (y > 60 && dV.d[i] < 15.5) { const v = 7.4 + Math.max(0, y - 64) * .3 + dV.d[i] * 1.7 + (ns - .5) * 1.4; if (v < z) { z = v; if (dV.d[i] < 7.5 && y > 68) code = n.valley; } }
      /* 谷の出口 */
      const fx = x - FA[0], fy = y - FA[1], fr = Math.hypot(fx, fy * 1.04) * (1 + .12 * (big - .5) * 2);
      if (fy < 5 && fr < FR) { const v = p + 7 * Math.pow(1 - fr / FR, 1.1) + (ns - .5) * .25; if (v > z - .3 || (fr < 8 && y < 68)) { z = Math.max(z, v); code = n.fan; } }
      /* 地すべりの起こりやすい、ゆるい斜面（棚田） */
      const sl = smooth(0, 3, Math.min(x - 62, 86 - x)) * smooth(0, 3, Math.min(y - 65, 90 - y + (big - .5) * 6)); if (sl > 0 && code !== n.valley) { const st = Math.floor((y - 64 + 2.4 * Math.sin(x * .32)) / 2.6), v = p + 1.2 + st * 1.02 + (ns - .5) * .3; z = lerp(z, v, sl); if (sl > .9) { code = n.slip; mat = 'step'; } }
      /* 台地と、がけ */
      const ue = 60 + 4 * (vn(x * .09, 5) - .5) + 1.4 * (ns - .5), ul = 116 + 4 * (vn(4, y * .09) - .5), ur = 172 + 4 * (vn(8, y * .1) - .5), e = Math.min(y - ue, x - ul, ur - x), uh = smooth(0, 2.2, e);
      if (uh > 0) z = p + (14 - p) * uh + (ns - .5) * .12; if (e > -4.2 && x > 108 && x < 178 && y > 50 && !(dM.d[i] < 3)) code = e < 3 ? n.cliff : n.upland; if (e > 0 && e < 2.2) mat = 'steep';
      /* 川ぞいの低地 */
      const dl = dM.d[i], w = 1.25 + .3 * ns, open = y < 57 && !code;
      if (dl < 21 && (open || dl < 4.4) && x < 172) {
        if (dl < w) { z = Math.min(p, z) - .6; mat = 'river'; code = 0; }
        else if (dl < 4.6 + 1 * (ns - .5) && y < 74) { z = p + 1.7 * smooth(w, w + .7, dl) * smooth(5, 3, dl); code = n.levee; }
        }
      if (open && !code && mat !== 'river' && mt < .02 && x < 172) { code = n.back; z = p - .35; }
      if (dO.d[i] < 2.9 && dl > 4.2 && y < 50) { z = p - .75 * smooth(2.9, 1.9, dO.d[i]); code = n.oldriver; mat = 'plain'; }
      if (y > 62 && dV.d[i] < .8) { z = Math.min(z, 7.4 + Math.max(0, y - 64) * .3); mat = 'river'; } if (code === n.fan && Math.abs(fx + fy * .1) < .7 && fr > 1) { z -= .3; mat = 'river'; }
      /* 海岸 */
      if (!(uh > .2)) {
        if (shore < 5) z = Math.min(z, shore > 0 ? .5 + shore * .2 : Math.max(-9, shore * .4 - .4));
        if (x > 146 + 5 * (big - .5) && x < 171.6 && y > 5 && y < 31 && dl > 4.6) { z = .3 + (ns - .5) * .08; code = n.low; if (x > 170) { z = 1.9; mat = 'wall'; } }
        if (x > 163 && dl < 1.7) { z = -.7; mat = shore > 0 ? 'river' : mat; code = 0; }
        if (inFill(x, y)) { z = 1.7; code = n.fill; mat = 'fill'; }
      }
      if (y < 58 && shore < -.2 && code !== n.fill) code = 0;
      h[i] = z; id[i] = code; sea[i] = shore < 0 || code === n.fill ? 0 : code === n.low ? -1.6 : -.045 * shore; surf[i] = shore < 3 || code === n.fill ? -30 : code === n.low ? .3 : p;
      /* 色 */
      if (mat === 'river') s.put(i, COL.river, 1); else if (mat === 'wall') s.put(i, COL.rock, 1.05);
      else if (mat === 'fill') { const u = Math.min(x - 171, 201 - x, y - 6, 28.5 - y); s.put(i, u < .8 ? COL.rock : COL.lime, u < .8 ? 1 : .98 + .04 * ns); if (Math.abs(y - 17.4) < .5 || Math.abs(x - 185) < .5) s.put(i, COL.road, 1); }
      else if (mat === 'steep') { if (ns > .55) s.put(i, COL.rock, .96); else { s.put(i, COL.forest2, .95); woods(s, i, x, y, 1); } }
      else if (mat === 'step') { s.put(i, PADDY[Math.floor(rnd(Math.floor((y - 64 + 2.4 * Math.sin(x * .32)) / 2.6), Math.floor(x / 5)) * 5)], 1); if (((y - 64 + 2.4 * Math.sin(x * .32)) / 2.6) % 1 < .2) s.mix(i, COL.forest, .6); }
      else if (code === n.valley || (mt > .05 && !code)) { s.put(i, COL.forest, .9); if (ns + mt * .1 > .74) s.put(i, COL.rock, .95); else woods(s, i, x, y, rnd(Math.floor(x / 6), Math.floor(y / 6)) > .5); }
      else if (code === n.fan) fr < 5 ? s.put(i, COL.gravel, .96) : orchard(s, i, x, y, .4);
      else if (code === n.upland) { if (fbm(x * .08 + 3, y * .08, 2) > .6) { s.put(i, COL.forest, .95); woods(s, i, x, y, 0); } else dry(s, i, x, y, -.12); }
      else if (code === n.cliff) e > 0 ? (s.put(i, COL.forest, .95), woods(s, i, x, y, 0, .3)) : s.put(i, COL.grass, 1);
      else if (code === n.levee) dry(s, i, x, y, .12); else if (code === n.oldriver) s.put(i, COL.grass, .97);
      else if (y < 57 && shore < 1.8) s.put(i, shore < 0 ? COL.bed : COL.sand, 1);
      else if (code === n.low) paddy(s, i, x, y, .02); else paddy(s, i, x, y, code === n.back ? .1 : -.08);
    });
    const only = (...c) => i => c.includes(id[i]) && s.bump[i] === 0 || false, own = (...c) => i => c.includes(id[i]);
    along(main, 2.5, (x, y, dx, dy) => { [3.1, -3.1].forEach((o, k) => { if (rnd(x * 9, y * 9 + k) > .3) house(s, x - dy * o, y + dx * o, .8, .6, own(n.levee)); }); });
    along(old, 2.2, (x, y, dx, dy) => { [1.4, -1.4].forEach((o, k) => { if (rnd(x * 7, y * 7 + k) > .25) house(s, x - dy * o, y + dx * o, .72, .55, own(n.oldriver)); }); });
    for (let r = 7; r < 18; r += 3) for (let a = -2.85; a < -.3; a += 2.3 / r) if (rnd(a * 90, r) > .35) house(s, FA[0] + Math.cos(a) * r, FA[1] + Math.sin(a) * r, .8, .6, own(n.fan));
    for (let a = 122; a < 170; a += 2.7) for (let b = 65; b < 97; b += 2.9) if (rnd(a * 3, b * 5) > .42 && a - 122 + (b - 65) * .4 < 40) house(s, a, b, .85, .62, i => id[i] === n.upland && h[i] > 13);
    for (let a = 119; a < 172; a += 2.6) if (rnd(a, 4) > .25) { const y = 60 + 4 * (vn(a * .09, 5) - .5) - 2.6; house(s, a, y, .8, .55, own(n.cliff)); }
    for (let a = 150; a < 170; a += 2.4) for (let b = 7; b < 30; b += 2.5) if (rnd(a * 5, b * 3) > .32) house(s, a, b, .78, .58, own(n.low));
    for (let a = 72; a < 92; a += 2.5) for (let b = 26; b < 38; b += 2.7) if (rnd(a * 7, b * 11) > .45) house(s, a, b, .78, .56, own(n.back));
    for (let k = 0; k < 7; k++) house(s, 66 + rnd(k, 8) * 18, 68 + rnd(k, 9) * 17, .75, .55, own(n.slip));
    /* 埋立地の倉庫とタンク */
    const big = (x, y, w, d, c, t) => { for (let b = -d; b <= d; b += 1 / K) for (let a = -w; a <= w; a += 1 / K) { const i = s.at(x + a, y + b); if (id[i] !== n.fill) continue; s.bump[i] = t; s.put(i, hex(c), b < 0 ? 1.06 : .95); } };
    [[175, 11, '#8fa3ad'], [180.5, 11, '#a58d7a'], [175, 22, '#7d95a3'], [180.5, 22.6, '#9aa7ae'], [175.5, 25.6, '#a58d7a']].forEach(([x, y, c]) => big(x, y, 2, 1.1, c, 1.7));
    [[189, 11.5], [193.5, 11.5], [189, 14.6], [189, 21], [193.5, 21], [193.5, 24.4], [189, 24.4]].forEach(([x, y]) => { for (let b = -1.5; b <= 1.5; b += 1 / K) for (let a = -1.5; a <= 1.5; a += 1 / K) if (a * a + b * b < 2.2) { const i = s.at(x + a, y + b); if (id[i] !== n.fill) continue; s.bump[i] = 1.7; s.put(i, COL.snow, a < 0 ? 1 : .9); } });
    /* 水は、どの災害を見るかで入れかえる（environment.js） */
    s.water = { calm: [{ surf: sea, near: '#7cc4cf', far: '#256f97', depth: .30 }], flood: [{ surf: sea, near: '#7cc4cf', far: '#256f97', depth: .30 }, { surf, lift: [-1.6, 2.2], near: '#93b7bd', far: '#5a8fa3', depth: .8, flood: 1 }], wave: [{ surf: sea, lift: [0, 7], near: '#5f9fb4', far: '#256f97', depth: .30, flood: 1 }] };
    s.covers = s.water.calm;
    const g = strata([[1.2, 176, 158, 112], [3.4, 201, 184, 140], [6, 186, 166, 124], [99, 158, 146, 124]], 1.6); s.front = (x, z, hh) => { const b = g(x, z, hh); return [b[1], b[2], b[3], 0]; };
    return finish(s);
  }

  const cache = {}, MAKE = { river, coast, reef, glacier, karst, bosai }; const out = {};
  Object.keys(MAKE).forEach(k => { out[k] = () => cache[k] || (cache[k] = MAKE[k]()); });
  return out;
})();
