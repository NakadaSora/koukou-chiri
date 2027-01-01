/* StatMap — 同じ日本を、いろいろな統計地図で見せる部品（地図と時差のページの「統計地図」）
 *
 *   const m = new StatMap(要素, {
 *     kind: 'choro',        // choro 階級区分図 / mesh メッシュマップ / circle 図形表現図 / dot ドットマップ / iso 等値線図 / flow 流線図 / carto カルトグラム / plain 色をぬらない地図
 *     sub: 'dens',          // 階級区分図は dens 人口密度・pop 人口の合計・wide 人口密度を1,000人ごとに区切る。カルトグラムは carto 人口に合わせた形・real もとの形
 *     small: true,          // 小さな図。名前を出さない
 *     names: true,          // 小さな図でも名前を出す
 *     tooltip(県の番号) {}   // 指したときの説明（HTML）
 *   });
 *   m.set('choro', 'pop')   描き方を変える。色と形は、なめらかに変わる
 *   m.light(['01'])         その県だけを明るくする（空なら、もとにもどす）
 *   StatMap.key('choro', 'dens')   色の見方 [[色, 字], …]
 *   StatMap.P                      県ごとの数 { '01': { n 名前, p 人口, a 面積, d 人口密度, m 東京圏への転入超過 } }
 *
 * データは stat-japan.js（作り方と出どころは tools/build_statmap.py）。座標は km で、面積の正しい図法。沖縄県と奄美は、南東の海へ動かしてある。
 * 北方領土は、人口のデータがないので灰色にする */
(function () {
  'use strict';
  const S = window.STATJP, JN = window.JAPAN.names, { min, max, hypot, sqrt, sin, cos, atan2, PI } = Math;
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, mixn = (a, b, t) => a + (b - a) * t;
  const unpack = d => { const o = new Float32Array(d.length); let x = 0, y = 0; for (let i = 0; i < d.length; i += 2) { x += d[i]; y += d[i + 1]; o[i] = x / S.q; o[i + 1] = y / S.q; } return o; };
  const REAL = S.arcs.map(unpack), CARTO = S.carto.map(unpack), NORTH = S.north.map(unpack), CODES = Object.keys(S.rings).sort(), BOX = { x0: -815, x1: 858, y0: -822, y1: 930 };
  const P = {}; CODES.forEach(k => { const [p, a, m, x, y, cx, cy, qx, qy] = S.pref[k]; P[k] = { n: JN[k], p, a, m, d: k === '01' ? 63.5 : p / a, x, y, cx, cy, qx, qy }; });      // 北海道の密度は、北方領土の面積をのぞいた公表の値
  /* どの線が、県と県の境か（2つの県で使われる線）。海岸線と分けてかく */
  const uses = new Uint8Array(REAL.length); CODES.forEach(k => S.rings[k].forEach(r => r.forEach(a => uses[a < 0 ? ~a : a]++)));

  /* ---- 色。暗い海の上なので、数が大きいほど明るい（ほかの単元の塗り分け地図と同じ）。ギャルモードでは、いちばん暗い色と陸を、紫にそめる（gal.js の色に合わせる） ---- */
  const gal = window.GAL && window.GAL.on, AMBER = [gal ? '#4c2955' : '#2e4a59', '#a07f48', '#cf9531', '#f3bb3a', '#ffeaa0'], LAND = gal ? '#6b4573' : '#4d6672', NONE = '#5f6a70', rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const MESH = [gal ? '#6b4573' : '#3a5a66', '#77745a', '#a8823f', '#e0a53a', '#ffcf5c', '#fff6d2'], MTEXT = ['300人未満', '300〜', '3,000〜', '1.5万〜', '8万〜', '40万人以上'];
  const REGION = [['北海道', '#8fc1e3', [1]], ['東北', '#6fc3b4', [2, 3, 4, 5, 6, 7]], ['関東', '#f3bb3a', [8, 9, 10, 11, 12, 13, 14]], ['中部', '#b79be0', [15, 16, 17, 18, 19, 20, 21, 22, 23]], ['近畿', '#f08a6c', [24, 25, 26, 27, 28, 29, 30]], ['中国', '#9ccf78', [31, 32, 33, 34, 35]], ['四国', '#e6cfa0', [36, 37, 38, 39]], ['九州・沖縄', '#f09abf', [40, 41, 42, 43, 44, 45, 46, 47]]];
  const regionOf = {}; REGION.forEach(([, z, L]) => L.forEach(i => { regionOf[String(i).padStart(2, '0')] = z; }));
  const CUT = {
    dens: { of: k => P[k].d, b: [150, 300, 600, 1000], t: ['150人未満', '150〜', '300〜', '600〜', '1,000人以上'], cap: '1km²当たりの人口' },
    wide: { of: k => P[k].d, b: [1000, 2000, 3000, 4000], t: ['1,000人未満', '1,000〜', '2,000〜', '3,000〜', '4,000人以上'], cap: '1km²当たりの人口（1,000人ごと）' },
    pop: { of: k => P[k].p / 1e4, b: [100, 200, 400, 700], t: ['100万人未満', '100万〜', '200万〜', '400万〜', '700万人以上'], cap: '人口の合計' }
  };
  const FIRST = { choro: 'dens', carto: 'carto' }, subOf = (k, s) => FIRST[k] ? s || FIRST[k] : '';
  const fill = (kind, sub, k) => kind === 'choro' ? AMBER[CUT[sub].b.filter(v => CUT[sub].of(k) >= v).length] : kind === 'carto' ? regionOf[k] : kind === 'mesh' ? (gal ? '#3d1847' : '#1d3b49') : LAND;      // 10km四方の図では、人の住まない所を暗くする

  /* ---- 図形表現図の円。面積が人口に合うように、半径は人口の平方根にする。重なりすぎる円は、少しだけずらす ---- */
  const KR = 74 / sqrt(P['13'].p), CIRC = CODES.map(k => ({ k, r: KR * sqrt(P[k].p), x: P[k].cx, y: P[k].cy, ox: P[k].cx, oy: P[k].cy }));
  for (let n = 0; n < 120; n++) { CIRC.forEach((a, i) => { for (let j = i + 1; j < CIRC.length; j++) { const b = CIRC[j], dx = b.x - a.x, dy = b.y - a.y, d = hypot(dx, dy) || 1, over = .8 * (a.r + b.r) - d; if (over > 0) { const s = over / d * .3, w = b.r / (a.r + b.r); a.x -= dx * s * w; a.y -= dy * s * w; b.x += dx * s * (1 - w); b.y += dy * s * (1 - w); } } }); CIRC.forEach(a => { a.x += (a.ox - a.x) * .04; a.y += (a.oy - a.y) * .04; }); }
  CIRC.sort((a, b) => b.r - a.r);

  /* ---- 桜の等値線。開花日の面から、同じ日の所をむすぶ ---- */
  const DAYS = [[25, '3月25日', '#ffd3df'], [31, '3月31日', '#ffb3c8'], [41, '4月10日', '#ff93b0'], [51, '4月20日', '#f77f9f'], [61, '4月30日', '#e2739b'], [71, '5月10日', '#c76aa0']];
  const LINES = DAYS.map(([v]) => {
    const { x, y, s, n } = S.iso, F = S.iso.v, K = 4, N = (n - 1) * K + 1, h = s / K, f = new Float32Array(N * N), segs = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = min(n - 2, i / K | 0), b = min(n - 2, j / K | 0), u = i / K - a, w = j / K - b, g = (p, q) => F[(b + q) * n + a + p]; f[j * N + i] = (g(0, 0) * (1 - u) + g(1, 0) * u) * (1 - w) + (g(0, 1) * (1 - u) + g(1, 1) * u) * w; }
    for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) {
      const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], e = [];
      for (let q = 0; q < 4; q++) { const [ax, ay] = c[q], [bx, by] = c[(q + 1) % 4], A = f[ay * N + ax], B = f[by * N + bx]; if ((A < v) !== (B < v)) { const t = (v - A) / (B - A); e.push(x + (ax + (bx - ax) * t) * h, y + (ay + (by - ay) * t) * h); } }
      if (e.length >= 4) segs.push(e);
    }
    return segs;
  });
  /* 線の名前を置く所。海岸から90kmの、線の東のはし */
  const SPOT = [[328, -250], [328, -108], [390, 100], [428, 259], [465, 422], [553, 537]];

  /* ---- 流線図。東京圏（東京・神奈川・埼玉・千葉）へ来た人から、出ていった人を引いた数。多い12の道府県だけをかく。BEND は、矢印が重ならないようにするための曲げぐあい ---- */
  const GOAL = [155, -205], BEND = { '40': -.34, '34': -.24, '28': .36, '27': .2, '23': .03, '22': -.24, '15': -.16, '01': -.13, '07': -.02, '04': .2, '08': .06, '09': -.02 }, FLOW = CODES.filter(k => P[k].m > 0).sort((a, b) => P[b].m - P[a].m).slice(0, 12).reverse();

  class StatMap {
    constructor(el, opt) {
      this.el = el; this.opt = Object.assign({ kind: 'choro' }, opt); this.kind = this.opt.kind; this.sub = subOf(this.kind, this.opt.sub); this.on = new Set(); this.now = this.want(); this.t = 1;
      el.classList.add('statmap'); this.cv = el.appendChild(document.createElement('canvas')); this.c = this.cv.getContext('2d'); this.tick = this.tick.bind(this);
      new ResizeObserver(() => this.resize()).observe(el); this.resize(); if (window.GeoMap) window.GeoMap.keep(el, [this.cv], () => this.draw()); if (this.opt.tooltip) this.bind();
    }
    resize() { const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h || (w === this.w && h === this.h)) return; this.w = w; this.h = h; this.dpr = min(2, devicePixelRatio || 1); this.cv.width = w * this.dpr; this.cv.height = h * this.dpr; this.mask = null; this.draw(); }
    /* いまの種類で、色・形・重ねるものがどうなるか */
    want() { const { kind: k, sub: s } = this, o = { form: k === 'carto' && s === 'carto' ? 1 : 0, col: CODES.map(c => rgb(fill(k, s, c))) }; ['mesh', 'circle', 'dot', 'iso', 'flow'].forEach(n => { o[n] = k === n ? 1 : 0; }); return o; }
    set(kind, sub) { sub = subOf(kind, sub); if (kind === this.kind && sub === this.sub) return; this.kind = kind; this.sub = sub; this.from = this.now; this.to = this.want(); this.t = this.t0 = 0; this.hide(); this.kick(); }
    light(L) { this.on = new Set(L || []); this.kick(); }
    kick() { if (!this.raf) this.raf = requestAnimationFrame(this.tick); }
    tick(now) {
      this.raf = 0; if (this.t < 1) { this.t0 = this.t0 || now; this.t = calm.matches || !this.el.offsetParent ? 1 : min(1, (now - this.t0) / 900); const e = ease(this.t), a = this.from, b = this.to, o = { form: mixn(a.form, b.form, e), col: a.col.map((c, i) => c.map((v, j) => mixn(v, b.col[i][j], e))) }; ['mesh', 'circle', 'dot', 'iso', 'flow'].forEach(n => { o[n] = mixn(a[n], b[n], e); }); this.now = this.t < 1 ? o : b; }
      this.draw(); if (this.t < 1) this.kick();
    }
    fit() { const pad = this.opt.small ? 5 : 12, k = min((this.w - pad * 2) / (BOX.x1 - BOX.x0), (this.h - pad * 2) / (BOX.y1 - BOX.y0)); this.V = { k, x: this.w / 2 - (BOX.x0 + BOX.x1) / 2 * k, y: this.h / 2 + (BOX.y0 + BOX.y1) / 2 * k }; }
    X(x) { return this.V.x + x * this.V.k; } Y(y) { return this.V.y - y * this.V.k; }
    path(k) {      // 1つの県の形。線をつないで、ひとつづきの面にする
      const p = new Path2D(), A = this.shape;
      S.rings[k].forEach(r => { let first = true; r.forEach(i => { const d = A[i < 0 ? ~i : i], n = d.length; for (let j = first ? 0 : 2; j < n; j += 2) { const q = i < 0 ? n - 2 - j : j, x = this.X(d[q]), y = this.Y(d[q + 1]); if (first) { p.moveTo(x, y); first = false; } else p.lineTo(x, y); } }); p.closePath(); });
      return p;
    }
    draw() {
      if (!this.w) return; const c = this.c, o = this.now, small = this.opt.small; this.fit(); const k = this.V.k; c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.clearRect(0, 0, this.w, this.h); c.lineJoin = c.lineCap = 'round'; this.font = this.font || getComputedStyle(this.el).fontFamily;
      const f = o.form; this.shape = f <= 0 ? REAL : f >= 1 ? CARTO : REAL.map((a, i) => { const b = CARTO[i], q = new Float32Array(a.length); for (let j = 0; j < a.length; j++) q[j] = a[j] + (b[j] - a[j]) * f; return q; });
      this.paths = {}; CODES.forEach((s, i) => { const p = this.paths[s] = this.path(s), dim = this.on.size && !this.on.has(s); c.globalAlpha = dim ? .3 : 1; c.fillStyle = `rgb(${o.col[i].map(Math.round).join()})`; c.fill(p); }); c.globalAlpha = 1;
      if (f < 1) { c.globalAlpha = (1 - f) * .9; c.fillStyle = NONE; NORTH.forEach(d => { c.beginPath(); for (let i = 0; i < d.length; i += 2) c.lineTo(this.X(d[i]), this.Y(d[i + 1])); c.fill(); }); c.globalAlpha = 1; }
      if (o.mesh > 0) this.mesh(c, k, o.mesh);
      /* 県の境と海岸線 */
      const edge = (want, z, w) => { c.beginPath(); this.shape.forEach((d, i) => { if ((uses[i] > 1) !== want) return; for (let j = 0; j < d.length; j += 2) { const x = this.X(d[j]), y = this.Y(d[j + 1]); if (j) c.lineTo(x, y); else c.moveTo(x, y); } }); c.strokeStyle = z; c.lineWidth = w; c.stroke(); };
      edge(true, 'rgba(8,28,39,.75)', small ? .5 : 1);
      if (o.iso > 0) this.iso(c, k, o.iso);
      if (o.dot > 0) { const r = max(small ? .75 : 1.15, 4.1 * k), D = S.dots; c.globalAlpha = o.dot; c.fillStyle = '#ffe08a'; c.beginPath(); for (let i = 0; i < D.length; i += 2) { const x = this.X(D[i]), y = this.Y(D[i + 1]) - (1 - o.dot) * 14; c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); } c.fill(); c.globalAlpha = 1; }
      if (o.circle > 0) CIRC.forEach(a => { const r = a.r * k * o.circle, dim = this.on.size && !this.on.has(a.k); c.globalAlpha = dim ? .25 : 1; c.beginPath(); c.arc(this.X(mixn(a.ox, a.x, o.circle)), this.Y(mixn(a.oy, a.y, o.circle)), max(.5, r), 0, 7); c.fillStyle = 'rgba(255,186,66,.62)'; c.fill(); c.strokeStyle = '#fff1c9'; c.lineWidth = small ? .7 : 1.2; c.stroke(); c.globalAlpha = 1; });
      if (o.flow > 0) this.flow(c, k, o.flow);
      /* 沖縄県と奄美を、動かした所に置いていることを示す線 */
      c.beginPath(); [[-262, -815], [-262, -715], [150, -560], [330, -360], [520, -360]].forEach(([x, y]) => c.lineTo(this.X(x), this.Y(y))); c.strokeStyle = 'rgba(255,255,255,.34)'; c.lineWidth = small ? .7 : 1; c.stroke();
      if (!small || this.opt.names) this.names(c, k, o);
    }
    mesh(c, k, a) {
      const M = S.mesh, L = MESH.map(() => new Path2D()), R = 6371, l0 = S.lon0 * PI / 180, p0 = S.lat0 * PI / 180, s0 = sin(p0), c0 = cos(p0);
      const at = (lo, la, far) => { const l = lo * PI / 180 - l0, p = la * PI / 180, q = sqrt(2 / (1 + s0 * sin(p) + c0 * cos(p) * cos(l))) * R, x = q * cos(p) * sin(l), y = q * (c0 * sin(p) - s0 * cos(p) * cos(l)); return [this.X(far ? x + S.shift[0] : x), this.Y(far ? y + S.shift[1] : y)]; };
      for (let i = 0; i < M.length; i += 3) for (let j = 0; j < M[i + 2].length; j++) {
        const v = +M[i + 2][j]; if (!v) continue; const la = M[i] / 12, lo = 100 + (M[i + 1] + j) / 8, far = la < 29.1 && lo < 131; if ((lo >= 139 && la < 32) || (lo > 131 && la < 26.5)) continue;
        const q = L[v - 1], A = at(lo, la, far), B = at(lo + .125, la, far), C = at(lo + .125, la + 1 / 12, far), D = at(lo, la + 1 / 12, far); q.moveTo(...A); q.lineTo(...B); q.lineTo(...C); q.lineTo(...D); q.closePath();
      }
      c.globalAlpha = a; L.forEach((p, i) => { c.fillStyle = c.strokeStyle = MESH[i]; c.lineWidth = .35; c.fill(p); c.stroke(p); }); c.globalAlpha = 1;
    }
    /* 線は、陸と、そのまわりの海だけにかく */
    iso(c, k, a) {
      const t = this.tmp || (this.tmp = document.createElement('canvas')), small = this.opt.small; t.width = this.cv.width; t.height = this.cv.height; const g = t.getContext('2d'); g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.lineCap = g.lineJoin = 'round';
      LINES.forEach((L, i) => { g.beginPath(); L.forEach(e => { g.moveTo(this.X(e[0]), this.Y(e[1])); g.lineTo(this.X(e[2]), this.Y(e[3])); }); g.strokeStyle = 'rgba(8,28,39,.7)'; g.lineWidth = small ? 2.6 : 5; g.stroke(); g.strokeStyle = DAYS[i][2]; g.lineWidth = small ? 1.4 : 2.6; g.stroke(); });
      if (!this.mask) { this.mask = document.createElement('canvas'); this.mask.width = t.width; this.mask.height = t.height; const m = this.mask.getContext('2d'); m.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); m.lineJoin = 'round'; m.lineWidth = 190 * k; CODES.forEach(s => { if (s === '47') return; const p = this.paths[s]; if (s !== '46') { m.fill(p); m.stroke(p); } else { m.save(); m.beginPath(); m.rect(0, 0, this.X(-430), this.Y(-700)); m.clip(); m.fill(p); m.stroke(p); m.restore(); } }); }
      g.globalCompositeOperation = 'destination-in'; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.mask, 0, 0); g.globalCompositeOperation = 'source-over';
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = a; c.drawImage(t, 0, 0); c.restore();
      if (!small) { c.globalAlpha = a; S.sakura.forEach(([, x, y]) => { c.beginPath(); c.arc(this.X(x), this.Y(y), max(1.4, 6 * k), 0, 7); c.fillStyle = '#fff'; c.fill(); }); c.globalAlpha = 1; }
    }
    flow(c, k, a) {
      const top = P['23'].m, small = this.opt.small, goal = [this.X(GOAL[0]), this.Y(GOAL[1])], R = 50 * k, heads = [];
      FLOW.forEach(s => {
        const q = P[s], dim = this.on.size && !this.on.has(s), w = max(small ? .8 : 1.6, q.m / top * 40 * k), x0 = this.X(q.cx), y0 = this.Y(q.cy), dx = goal[0] - x0, dy = goal[1] - y0, d = hypot(dx, dy), b = -BEND[s], mx = (x0 + goal[0]) / 2 - dy * b, my = (y0 + goal[1]) / 2 + dx * b, ang = atan2(goal[1] - my, goal[0] - mx), head = (small ? 2.6 : 5) + w * .75, end = [goal[0] - cos(ang) * (R + head), goal[1] - sin(ang) * (R + head)];
        const at = t => { const u = 1 - t; return [u * u * x0 + 2 * u * t * mx + t * t * end[0], u * u * y0 + 2 * u * t * my + t * t * end[1]]; }, n = 24, L = []; for (let i = 0; i <= n; i++) L.push(at(i / n * a));
        const line = (z, lw) => { c.beginPath(); L.forEach(p => c.lineTo(...p)); c.strokeStyle = z; c.lineWidth = lw; c.stroke(); }; c.globalAlpha = dim ? .18 : 1; line('rgba(8,26,36,.75)', w + (small ? 1 : 2.4)); line('#f5b94a', w);
        const [ex, ey] = L[n], [px, py] = L[n - 1], g = atan2(ey - py, ex - px); c.globalAlpha = 1; heads.push([ex, ey, g, head, dim]);
      });
      /* 矢じりは、線の上にまとめてかく */
      heads.forEach(([x, y, g, h, dim]) => { c.globalAlpha = dim ? .18 : 1; c.beginPath(); c.moveTo(x + cos(g) * h, y + sin(g) * h); c.lineTo(x - sin(g) * h * .8, y + cos(g) * h * .8); c.lineTo(x + sin(g) * h * .8, y - cos(g) * h * .8); c.closePath(); c.strokeStyle = 'rgba(8,26,36,.75)'; c.lineWidth = small ? 1 : 2; c.stroke(); c.fillStyle = '#ffe2a0'; c.fill(); });
      c.globalAlpha = a; c.beginPath(); c.arc(goal[0], goal[1], R * .9, 0, 7); c.fillStyle = '#ff8d6b'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = small ? 1 : 2; c.stroke(); c.globalAlpha = 1;
    }
    text(c, s, x, y, a) { const w = c.measureText(s).width, px = a === 'end' ? x - w : a === 'start' ? x : x - w / 2, q = max(4, min(this.w - w - 4, px)); c.lineJoin = 'round'; c.lineWidth = 3.6; c.strokeStyle = 'rgba(9,31,42,.85)'; c.strokeText(s, q, y); c.fillStyle = '#fff'; c.fillText(s, q, y); }
    names(c, k, o) {
      const f = this.w < 560 ? 11.5 : 13.5, big = k > .26; c.font = `600 ${f}px ${this.font}`; const T = (s, x, y, a) => this.text(c, s, this.X(x), this.Y(y) + f * .36, a), show = (w, fn) => { if (w < .6) return; c.globalAlpha = (w - .6) / .4; fn(); c.globalAlpha = 1; };
      show(o.circle, () => CIRC.slice(0, big ? 9 : 5).forEach(a => { if (['11', '12', '14'].includes(a.k) && !big) return; T(P[a.k].n.replace(/[都府県]$/, ''), a.x, a.y); }));
      show(o.iso, () => SPOT.forEach((p, i) => T(DAYS[i][1], p[0] + 12, p[1], 'start')));
      show(o.flow, () => { T('東京圏', GOAL[0] + 58, GOAL[1] - 62, 'start'); [['23', -6, -52, 'end'], ['27', -20, -60], ['04', 40, 10, 'start'], ['40', -10, -50], ['01', 30, 40, 'start']].forEach(([s, x, y, a]) => T(P[s].n.replace(/[都府県]$/, ''), P[s].cx + x, P[s].cy + y, a)); });
      show(this.kind === 'carto' ? (this.sub === 'carto' ? o.form : 1 - o.form) : 0, () => (this.sub === 'carto' ? (big ? ['13', '14', '11', '12', '27', '23', '40', '28', '01'] : ['13', '27', '40', '01']) : ['01', '13', '27', '23', '40']).forEach(s => T(P[s].n.replace(/[都府県]$/, ''), this.sub === 'carto' ? P[s].qx : P[s].x, this.sub === 'carto' ? P[s].qy : P[s].y)));
      show(this.kind === 'choro' ? this.t : 0, () => (this.sub === 'pop' ? ['01', '13', '27', '23'] : ['01', '13', '27', '23', '40']).forEach(s => { const sea = { 13: [200, -330, 'start'], 27: [-245, -470], 23: [-60, -400], 40: [-800, -330, 'start'] }[s]; if (sea && big) { c.beginPath(); c.moveTo(this.X(P[s].cx), this.Y(P[s].cy)); c.lineTo(this.X(sea[0] + (sea[2] ? 6 : 0)), this.Y(sea[1] + 16)); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1; c.stroke(); } T(P[s].n.replace(/[都府県]$/, ''), sea ? sea[0] : P[s].x, sea ? sea[1] : P[s].y, sea && sea[2]); }));
      show(o.dot, () => [['東京', 215, -335, 'start'], ['大阪', big ? -245 : -330, -470], ['名古屋', -70, big ? -400 : -420]].forEach(a => T(...a)));
      if (o.form < .4 && !this.opt.small && big) { c.globalAlpha = .85; c.font = `400 ${f - 1}px ${this.font}`; T('沖縄県と奄美', 330, -730); T('北方領土（データなし）', 668, 690, 'start'); c.globalAlpha = 1; }
    }

    /* 指した県の名前と数 */
    bind() {
      const el = this.el; this.tip = el.appendChild(document.createElement('div')); this.tip.className = 'geomap-tip'; this.tip.hidden = true;
      const hit = e => { const r = el.getBoundingClientRect(), x = (e.clientX - r.left) * this.dpr, y = (e.clientY - r.top) * this.dpr; this.c.setTransform(1, 0, 0, 1, 0, 0); const s = this.dpr; return CODES.find(k => this.c.isPointInPath(this.paths[k], x / s, y / s)) || CODES.map(k => [k, hypot(this.X(P[k].x) - x / s, this.Y(P[k].y) - y / s)]).filter(a => a[1] < 9 && P[a[0]].a < 2500).sort((a, b) => a[1] - b[1]).map(a => a[0])[0]; };
      const show = e => { const k = e.target.closest('.map-ui') ? null : hit(e), html = k && this.opt.tooltip(k); this.tip.hidden = !html; if (!html) return; this.tip.innerHTML = html; const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, w = this.tip.offsetWidth; this.tip.style.transform = `translate(${max(4, x + 16 + w > this.w ? x - 14 - w : x + 16)}px,${max(4, min(this.h - this.tip.offsetHeight - 4, y + 14))}px)`; };
      el.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') show(e); }); el.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') this.hide(); });
      let at = null; el.addEventListener('pointerdown', e => { at = [e.clientX, e.clientY]; }); el.addEventListener('click', e => { if (at && hypot(e.clientX - at[0], e.clientY - at[1]) < 8) show(e); });
      addEventListener('scroll', () => this.hide(), { passive: true });
    }
    hide() { if (this.tip) this.tip.hidden = true; }
  }
  StatMap.P = P; StatMap.CODES = CODES; StatMap.total = S.total;
  StatMap.key = (kind, sub) => { const s = subOf(kind, sub); return kind === 'choro' ? { cap: CUT[s].cap, L: AMBER.map((z, i) => [z, CUT[s].t[i]]) } : kind === 'mesh' ? { cap: '10km四方のます目の中の人口', L: MESH.map((z, i) => [z, MTEXT[i]]) } : kind === 'carto' ? { cap: '', L: REGION.map(([n, z]) => [z, n]) } : { cap: '', L: [] }; };
  window.StatMap = StatMap;
})();
