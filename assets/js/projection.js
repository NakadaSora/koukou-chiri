/* ProjMap — 図法を切りかえて見せる世界地図の部品（地図と時差のページ）
 *
 *   const m = new ProjMap(要素, {
 *     proj: 'merc',                 // merc メルカトル / sanson サンソン / moll モルワイデ / goode グード / azim 正距方位 / globe 地球儀
 *     center: [139.7, 35.7],        // 正距方位の中心と、地球儀の正面 [経度, 緯度]。ほかの図法では、まん中の経線は lon0（はじめは150）
 *     layers: ['circles'],          // circles 地球の上で同じ大きさの円 / pair グリーンランドとオーストラリア / route 東京からニューヨークへの2つの道 / rings 中心からの距離と方位（正距方位だけ）
 *     points: [{ n, lon, lat }],    // 名前つきの印。under: true なら名前を下に書く
 *     interactive: true,            // 左右に動かせる（地球儀と正距方位は、上下にも）
 *     small: true,                  // 小さな図。名前を出さず、小さな島をはぶく
 *     onMove(中心) {}               // 手で動かして中心が変わったとき
 *   });
 *   m.set('moll')                   図法を変える。形がなめらかに変わる
 *   m.look([-0.1, 51.5])            中心を変える
 *   m.pan(40)                       まん中の経線を変える（メルカトル・サンソン・モルワイデ）
 *   m.show('route', true)
 *   ProjMap.ratio('merc')           その図法で、グリーンランドの面積がオーストラリアの何倍に見えるか
 *   ProjMap.ways                    2つの道のおよその長さ { gc 大圏航路, rh 等角航路 }（km）
 *
 * メルカトル・サンソン・モルワイデは、緯度ごとの横幅 f と高さ g だけで決まるので、f と g を混ぜると途中の形になる。ほかの図法へは、重ねて消しながら変える。
 * 正距方位と地球儀では、中心の反対側をふくむ陸は、外側の円から内側を引いた形にぬる（引かないと、陸と海の色が逆になる）。
 * 地球儀の裏側に入った点は、ふちの上に置く。ふちの近くの点どうしは、ふちにそって近いほうへ回って結ぶ（まっすぐ結ぶと、図を横切る形が出る） */
(function () {
  'use strict';
  const PI = Math.PI, RAD = PI / 180, KM = 6371, { sin, cos, abs, max, min } = Math;
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), dye = h => (window.GAL && window.GAL.dye[h]) || h;
  const TOKYO = [139.7, 35.7], NEWYORK = [-74, 40.7], ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, mixn = (a, b, t) => a + (b - a) * t;
  const near = d => ((d + 180) % 360 + 360) % 360 - 180;

  /* ---- 図法の式 ---- */
  const N = 720, table = fn => { const a = new Float64Array(N + 1); for (let i = 0; i <= N; i++) a[i] = fn((i / 4 - 90) * RAD); return a; };
  const at = (a, la) => { const x = max(0, min(N, (la + 90) * 4)), i = min(N - 1, x | 0); return a[i] + (a[i + 1] - a[i]) * (x - i); };
  const theta = p => { let a = -PI / 2, b = PI / 2; for (let i = 0; i < 48; i++) { const m = (a + b) / 2; if (2 * m + sin(2 * m) < PI * sin(p)) a = m; else b = m; } return (a + b) / 2; };
  const merc = p => { const q = max(-85, min(85, p / RAD)) * RAD; return Math.log(Math.tan(PI / 4 + q / 2)); }, W = 2 * Math.SQRT2 / PI;
  const FAM = {
    merc: { f: table(() => 1), g: table(merc), top: 84, bottom: -70 },
    sanson: { f: table(cos), g: table(p => p), top: 90, bottom: -90 },
    moll: { f: table(p => W * cos(theta(p))), g: table(p => Math.SQRT2 * sin(theta(p))), top: 90, bottom: -90 }
  };
  const JOIN = 40.7366, SHIFT = at(FAM.moll.g, JOIN) - JOIN * RAD;
  const GOODE = { f: table(p => abs(p) <= JOIN * RAD ? cos(p) : W * cos(theta(p))), g: table(p => abs(p) <= JOIN * RAD ? p : Math.SQRT2 * sin(theta(p)) - Math.sign(p) * SHIFT) };
  /* グード図法の花びら [緯度の下, 上, 西のはし, 東のはし, まん中の経線] */
  const PETALS = [[0, 90, -180, -40, -100], [0, 90, -40, 180, 30], [-90, 0, -180, -100, -160], [-90, 0, -100, -20, -60], [-90, 0, -20, 80, 20], [-90, 0, 80, 180, 140]];

  /* ---- 陸の形。[経度, 緯度, …]（度）と、東西南北のはし ---- */
  const shape = d => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < d.length; i += 2) { x0 = min(x0, d[i]); x1 = max(x1, d[i]); y0 = min(y0, d[i + 1]); y1 = max(y1, d[i + 1]); } return { d, x0, x1, y0, y1 }; };
  const unpack = (d, q) => { const o = new Float64Array(d.length); let x = d[0], y = d[1]; o[0] = x / q; o[1] = y / q; for (let i = 2; i < d.length; i += 2) { x += d[i]; y += d[i + 1]; o[i] = x / q; o[i + 1] = y / q; } return o; };
  const inside = (p, lon, lat) => { const d = p.d; let c = false; for (let i = 0, j = d.length - 2; i < d.length; j = i, i += 2) if ((d[i + 1] > lat) !== (d[j + 1] > lat) && lon < (d[j] - d[i]) * (lat - d[i + 1]) / (d[j + 1] - d[i + 1]) + d[i]) c = !c; return c; };
  let LAND = null, GREEN, AUS;
  function land() {
    if (LAND) return LAND;
    const w = window.WORLD; LAND = [];
    w.land.forEach(raw => {
      const p = shape(unpack(raw, w.q)); if (p.y1 < -89) return;
      if (p.y0 < -80 && p.x1 - p.x0 > 350) {      // 南極大陸。180度の経線にそって、南極点まで閉じる
        const d = [...p.d], n = d.length, x = d[n - 2], y = d[n - 1], X = d[0]; for (let a = Math.ceil(y) - 1; a >= -90; a--) d.push(x, a); for (let a = -90; a < y; a++) d.push(X, a); LAND.push(shape(Float64Array.from(d))); return;
      }
      LAND.push(p); if (inside(p, -41, 74)) GREEN = p; if (inside(p, 134, -25)) AUS = p;
    });
    return LAND;
  }
  /* 緯線と経線、同じ大きさの円、2つの道 */
  const line = (n, fn) => { const d = new Float64Array(n * 2 + 2); for (let i = 0; i <= n; i++) { const [x, y] = fn(i / n); d[i * 2] = x; d[i * 2 + 1] = y; } return shape(d); };
  const GRID = [], EQ = line(120, t => [-180 + 360 * t, 0]);
  for (let lo = -180; lo < 180; lo += 30) GRID.push(line(120, t => [lo, -90 + 180 * t])); for (let la = -60; la <= 60; la += 30) if (la) GRID.push(line(180, t => [-180 + 360 * t, la]));
  const unit = ([lo, la]) => [cos(la * RAD) * cos(lo * RAD), cos(la * RAD) * sin(lo * RAD), sin(la * RAD)], angle = (a, b) => { const u = unit(a), v = unit(b); return Math.acos(max(-1, min(1, u[0] * v[0] + u[1] * v[1] + u[2] * v[2]))); };
  const go = ([lo, la], dir, r) => { const p = la * RAD, q = Math.asin(sin(p) * cos(r) + cos(p) * sin(r) * cos(dir)); return [lo + Math.atan2(sin(dir) * sin(r) * cos(p), cos(r) - sin(p) * sin(q)) / RAD, q / RAD]; };
  const CIRCLES = []; [0, 30, -30, 60, -60].forEach(la => { for (let lo = -165; lo < 180; lo += 45) { const c = line(90, t => go([lo, la], t * 2 * PI, 8 * RAD)); c.c = [lo, la]; CIRCLES.push(c); } });
  const D = angle(TOKYO, NEWYORK), gc = (() => { const a = unit(TOKYO), b = unit(NEWYORK); let last = TOKYO[0]; return line(120, t => { const k = sin((1 - t) * D) / sin(D), m = sin(t * D) / sin(D), v = a.map((x, i) => x * k + b[i] * m); last += near(Math.atan2(v[1], v[0]) / RAD - last); return [last, Math.asin(v[2]) / RAD]; }); })();
  const dl = near(NEWYORK[0] - TOKYO[0]), m0 = merc(TOKYO[1] * RAD), m1 = merc(NEWYORK[1] * RAD), rh = line(120, t => [TOKYO[0] + dl * t, (2 * Math.atan(Math.exp(mixn(m0, m1, t))) - PI / 2) / RAD]);
  const ways = { gc: D * KM, rh: Math.hypot(NEWYORK[1] - TOKYO[1], (NEWYORK[1] - TOKYO[1]) * RAD / (m1 - m0) * dl) * RAD * KM };

  /* ---- 図法ごとの描きかた。at(経度, 緯度) → [x, y, 見えるか]（y は上が正）、pieces 切り分けた部分 ---- */
  const flat = (F, lon0) => {
    const pt = (lo, la) => [at(F.f, la) * near(lo - lon0) * RAD, at(F.g, la)];
    return { box: [2 * PI * at(F.f, 0), at(F.g, F.top), at(F.g, F.bottom)], pt, pieces: [{ c: lon0, x: 0, a: -180, b: 180, top: F.top, bottom: F.bottom, F }] };
  };
  const goode = () => {
    const P = PETALS.map(([bottom, top, a, b, c]) => ({ c, x: c * RAD, a: a - c, b: b - c, top, bottom, F: GOODE }));
    return { box: [2 * PI, at(GOODE.g, 90), at(GOODE.g, -90)], pieces: P, pt: (lo, la) => { const l = near(lo), p = P.find(q => (la >= 0 ? q.bottom === 0 : q.top === 0) && l - q.c >= q.a && l - q.c <= q.b) || P[0]; return [p.x + at(GOODE.f, la) * (l - p.c) * RAD, at(GOODE.g, la)]; } };
  };
  const round = (globe, [lo0, la0]) => {
    /* 反対側がちょうど海岸線の上に重なると、陸の内か外かが決まらず、色が逆になる。見えないほど（約100m）ずらして避ける */
    lo0 += .00137; la0 += .00071;
    const s0 = sin(la0 * RAD), c0 = cos(la0 * RAD), R = globe ? 1 : PI;
    const pt = (lo, la) => {
      const d = (lo - lo0) * RAD, p = la * RAD, cp = cos(p), sp = sin(p), z = s0 * sp + c0 * cp * cos(d), x = cp * sin(d), y = c0 * sp - s0 * cp * cos(d);
      if (globe) { if (z >= 0) return [x, y, true]; const h = Math.hypot(x, y) || 1; return [x / h, y / h, false]; }
      const r = Math.hypot(x, y), k = r < 1e-9 ? (z > 0 ? 1 : 0) : Math.atan2(r, z) / r; return [x * k, y * k, true];
    };
    return { box: [2 * R, R, -R], pt, R, globe, anti: [near(lo0 + 180), -la0], pieces: null };
  };

  const areaIn = (pt, p) => { let s = 0, a = pt(p.d[0], p.d[1]); const o = a; for (let i = 2; i < p.d.length; i += 2) { const b = pt(p.d[i], p.d[i + 1]); s += a[0] * b[1] - b[0] * a[1]; a = b; } return abs(s + a[0] * o[1] - o[0] * a[1]) / 2; };

  class ProjMap {
    constructor(el, opt) {
      this.el = el; this.opt = Object.assign({ proj: 'merc', center: TOKYO, lon0: 150, layers: [], points: [] }, opt);
      this.proj = this.opt.proj; this.center = this.opt.center.slice(); this.lon0 = this.opt.lon0; this.layers = new Set(this.opt.layers); this.t = 1; land();
      el.classList.add('projmap'); this.cv = el.appendChild(document.createElement('canvas')); this.c = this.cv.getContext('2d');
      this.tick = this.tick.bind(this); new ResizeObserver(() => this.resize()).observe(el); this.resize(); if (window.GeoMap) window.GeoMap.keep(el, [this.cv], () => this.draw()); if (this.opt.interactive) this.bind();
    }
    resize() {
      const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h || (w === this.w && h === this.h)) return;
      this.w = w; this.h = h; this.dpr = min(2, devicePixelRatio || 1); this.cv.width = w * this.dpr; this.cv.height = h * this.dpr; this.draw();
    }
    set(p) { if (p === this.proj) return; this.from = this.t < 1 && FAM[this.proj] && FAM[this.old] ? this.mid() : null; this.old = this.proj; this.proj = p; this.t = 0; this.t0 = 0; this.kick(); }
    look(c) { this.spin = { a: this.center.slice(), b: [this.center[0] + near(c[0] - this.center[0]), c[1]], t0: 0 }; this.kick(); }
    pan(lon) { if (Math.abs(near(lon - this.lon0)) < .01) return; this.slide = { a: this.lon0, b: this.lon0 + near(lon - this.lon0), t0: 0 }; this.kick(); }
    show(name, on) { if (on) this.layers.add(name); else this.layers.delete(name); this.kick(); }
    setPoints(L) { this.opt.points = L; this.kick(); }
    kick() { if (!this.raf) this.raf = requestAnimationFrame(this.tick); }
    tick(now) {
      this.raf = 0; let more = false; const still = calm.matches || !this.el.offsetParent;
      if (this.t < 1) { this.t0 = this.t0 || now; this.t = still ? 1 : min(1, (now - this.t0) / 900); if (this.t < 1) more = true; else this.from = null; }
      if (this.spin) { const s = this.spin; s.t0 = s.t0 || now; const t = still ? 1 : min(1, (now - s.t0) / 900), e = ease(t); this.center = [mixn(s.a[0], s.b[0], e), mixn(s.a[1], s.b[1], e)]; if (t < 1) more = true; else { this.center[0] = near(this.center[0]); this.spin = null; } }
      if (this.slide) { const s = this.slide; s.t0 = s.t0 || now; const t = still ? 1 : min(1, (now - s.t0) / 900); this.lon0 = mixn(s.a, s.b, ease(t)); if (t < 1) more = true; else { this.lon0 = near(this.lon0); this.slide = null; } }
      this.draw(); if (more) this.kick();
    }
    make(p) { return p === 'goode' ? goode() : p === 'azim' ? round(false, this.center) : p === 'globe' ? round(true, this.center) : flat(FAM[p], this.lon0); }
    mid() { const a = this.from || FAM[this.old], b = FAM[this.proj], e = ease(this.t), mix = (x, y) => x.map((v, i) => mixn(v, y[i], e)); return { f: mix(a.f, b.f), g: mix(a.g, b.g), top: mixn(a.top, b.top, e), bottom: mixn(a.bottom, b.bottom, e) }; }
    /* 枠の中に、図の全体を入れる */
    fit(P) { const pad = this.opt.small ? 6 : this.w < 560 ? 10 : 18, [bw, y1, y0] = P.box, k = min((this.w - pad * 2) / bw, (this.h - pad * 2) / (y1 - y0)); return { k, x: this.w / 2, y: this.h / 2 + (y1 + y0) / 2 * k }; }
    draw() {
      if (!this.w) return; const c = this.c; c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.clearRect(0, 0, this.w, this.h);
      const css = getComputedStyle(this.el); this.font = css.fontFamily; this.sea = css.getPropertyValue('--sea2').trim() || '#1c4256';
      if (this.t >= 1) return this.paint(c, this.make(this.proj), true);
      if ((this.from || FAM[this.old]) && FAM[this.proj]) return this.paint(c, flat(this.mid(), this.lon0), false);
      const e = ease(this.t); [[this.old, 1 - e], [this.proj, e]].forEach(([p, a]) => {
        const t = this.tmp || (this.tmp = document.createElement('canvas')); t.width = this.cv.width; t.height = this.cv.height; const k = t.getContext('2d'); k.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); this.paint(k, this.make(p), false);
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = a; c.drawImage(t, 0, 0); c.restore();
      });
    }

    /* ---- 1つの図法で、全部をかく ---- */
    paint(c, P, names) {
      const V = this.V = this.fit(P), small = this.opt.small, cut = this.w < 400 ? 1.6 : small ? 1.2 : .35, L = land().filter(p => max(p.x1 - p.x0, p.y1 - p.y0) >= cut), on = n => this.layers.has(n);
      const each = fn => P.pieces ? P.pieces.forEach(q => { c.save(); this.edge(c, P, q); c.clip(); fn(q); c.restore(); }) : (c.save(), this.edge(c, P), c.clip(), fn(null), c.restore());
      const outline = () => { if (P.pieces) P.pieces.forEach(q => { this.edge(c, P, q); c.fill(); }); else { this.edge(c, P); c.fill(); } };
      c.lineJoin = c.lineCap = 'round'; c.fillStyle = this.sea; outline();
      each(q => {
        c.strokeStyle = 'rgba(200,228,238,.2)'; c.lineWidth = small ? .6 : 1; c.beginPath(); GRID.forEach(p => this.trace(c, P, q, p)); c.stroke();
        c.fillStyle = dye('#7d939d'); c.beginPath(); this.solid(c, P, q, L); c.fill(P.pieces ? 'nonzero' : 'evenodd');
        c.strokeStyle = 'rgba(8,28,39,.45)'; c.lineWidth = small ? .4 : .7; if (!small) c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1; c.beginPath(); this.trace(c, P, q, EQ); c.stroke();
        if (on('pair')) [[GREEN, '#ff9a7a'], [AUS, '#7fd4ff']].forEach(([p, z]) => { c.fillStyle = z; c.beginPath(); this.solid(c, P, q, [p]); c.fill(P.pieces ? 'nonzero' : 'evenodd'); });
        if (on('circles')) { c.beginPath(); this.solid(c, P, q, CIRCLES); c.fillStyle = 'rgba(255,210,70,.56)'; c.fill(P.pieces ? 'nonzero' : 'evenodd'); c.strokeStyle = '#ffe28a'; c.lineWidth = small ? .9 : 1.4; c.stroke(); }
        if (on('route')) [[rh, '#ff9a7a', [9, 6]], [gc, '#ffe066', []]].forEach(([p, z, dash]) => { c.beginPath(); this.trace(c, P, q, p); c.setLineDash([]); c.strokeStyle = 'rgba(8,26,36,.8)'; c.lineWidth = small ? 4 : 6; c.stroke(); c.setLineDash(small ? dash.map(x => x * .6) : dash); c.strokeStyle = z; c.lineWidth = small ? 2 : 3; c.stroke(); c.setLineDash([]); });
      });
      if (on('rings') && P.R && !P.globe) this.rings(c, P, V);
      if (!names) return;
      const pts = (on('route') ? [{ n: '東京', lon: TOKYO[0], lat: TOKYO[1], under: this.proj !== 'azim' }, { n: 'ニューヨーク', lon: NEWYORK[0], lat: NEWYORK[1], under: this.proj !== 'azim' }] : on('rings') && abs(this.center[0] - TOKYO[0]) < .5 ? [{ n: '東京', lon: TOKYO[0], lat: TOKYO[1] }] : []).concat(this.opt.points);
      const spots = pts.map(p => [p, P.pt(p.lon, p.lat)]).filter(x => x[1][2] !== false).map(([p, [x, y]]) => ({ p, x: V.x + x * V.k, y: V.y - y * V.k }));
      spots.forEach(({ x, y }) => { c.beginPath(); c.arc(x, y, small ? 3 : 5, 0, 7); c.fillStyle = '#fff'; c.strokeStyle = 'rgba(8,26,36,.9)'; c.lineWidth = 2.5; c.stroke(); c.fill(); });
      if (small && !this.opt.names) return;
      const f = this.w < 560 ? 12 : 14; c.font = `600 ${f}px ${this.font}`;
      spots.forEach(({ p, x, y }) => { const w = c.measureText(p.n).width, left = x + w + 14 > this.w; if (p.under) return this.text(c, p.n, max(4, min(this.w - w - 4, x - w / 2)), y + f + 8); this.text(c, p.n, left ? x - 9 - w : x + 9, y + f * .36); });
      if (on('pair') && !small) [['グリーンランド', -41, 74], ['オーストラリア', 134, -25]].forEach(([n, lo, la]) => { const [x, y, ok] = P.pt(lo, la); if (ok === false) return; const w = c.measureText(n).width; this.text(c, n, max(4, min(this.w - w - 4, V.x + x * V.k - w / 2)), V.y - y * V.k + f * .36); });
    }
    text(c, s, x, y) { c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = 'rgba(9,31,42,.88)'; c.strokeText(s, x, y); c.fillStyle = '#fff'; c.fillText(s, x, y); }
    /* 図の外側の線 */
    edge(c, P, q) {
      const V = this.V; c.beginPath(); if (!q) { c.arc(V.x, V.y, P.R * V.k, 0, 2 * PI); return; }
      const X = (l, la) => V.x + (q.x + at(q.F.f, la) * l * RAD) * V.k, Y = la => V.y - at(q.F.g, la) * V.k, n = 60, step = (q.top - q.bottom) / n;
      for (let i = 0; i <= n; i++) c.lineTo(X(q.a, q.bottom + i * step), Y(q.bottom + i * step)); for (let i = n; i >= 0; i--) c.lineTo(X(q.b, q.bottom + i * step), Y(q.bottom + i * step)); c.closePath();
    }
    /* 線を1本なぞる。平らな図では、世界を左右にくり返した分もかいて、外側を切りぬく */
    trace(c, P, q, p, close) {
      const V = this.V, d = p.d, n = d.length;
      if (q) {
        for (let o = -720; o <= 720; o += 360) {
          const s = o - q.c; if (p.x1 + s < q.a - 1 || p.x0 + s > q.b + 1 || p.y1 < q.bottom - 1 || p.y0 > q.top + 1) continue;
          for (let i = 0; i < n; i += 2) { const x = V.x + (q.x + at(q.F.f, d[i + 1]) * (d[i] + s) * RAD) * V.k, y = V.y - at(q.F.g, d[i + 1]) * V.k; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
          if (close) c.closePath();
        }
        return;
      }
      let pen = false, was = null, a = 0, b = 0;
      const put = (x, y) => {
        const h = Math.hypot(x, y), edge = close && h > .97 * P.R ? Math.atan2(y, x) : null;
        if (edge !== null && was !== null) { const t = near((edge - was) / RAD) * RAD, h0 = Math.hypot(a, b), m = Math.ceil(abs(t) / .06); for (let k = 1; k < m; k++) { const g = was + t * k / m, l = (h0 + (h - h0) * k / m) * V.k; c.lineTo(V.x + cos(g) * l, V.y - sin(g) * l); } } was = edge;
        if (pen) c.lineTo(V.x + x * V.k, V.y - y * V.k); else c.moveTo(V.x + x * V.k, V.y - y * V.k); pen = true; a = x; b = y;
      };
      for (let j = 0; j < n + (close ? 2 : 0); j += 2) {
        const i = j % n, [x, y, ok] = P.pt(d[i], d[i + 1]); if (!close && !ok) { pen = false; continue; }
        /* 裏側のまん中の近くでは、となりの点が遠くへ飛ぶので、間をこまかく分けてなぞる */
        if (close && j && Math.hypot(x - a, y - b) > .15 * P.R) { const h = (i || n) - 2; for (let k = 1; k < 40; k++) put(...P.pt(d[h] + (d[i] - d[h]) * k / 40, d[h + 1] + (d[i + 1] - d[h + 1]) * k / 40)); }
        put(x, y);
      }
      if (close) c.closePath();
    }
    solid(c, P, q, L) {
      L.forEach(p => {
        if (P.globe && p.c && angle(p.c, this.center) > 100 * RAD) return;
        if (!q) { const [lo, la] = P.anti; if (la >= p.y0 && la <= p.y1 && [lo - 360, lo, lo + 360].some(x => x >= p.x0 && x <= p.x1 && inside(p, x, la))) { c.moveTo(this.V.x + P.R * this.V.k, this.V.y); c.arc(this.V.x, this.V.y, P.R * this.V.k, 0, 2 * PI); c.closePath(); } }
        this.trace(c, P, q, p, true);
      });
    }
    /* 正距方位。5,000kmごとの円と、東西南北 */
    rings(c, P, V) {
      const f = this.w < 560 ? 11 : 13, R = PI * V.k, small = this.opt.small; c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = small ? .8 : 1.2; c.setLineDash([5, 5]);
      [5000, 10000, 15000].forEach(km => { c.beginPath(); c.arc(V.x, V.y, km / KM * V.k, 0, 7); c.stroke(); }); c.beginPath(); c.moveTo(V.x, V.y - R); c.lineTo(V.x, V.y + R); c.moveTo(V.x - R, V.y); c.lineTo(V.x + R, V.y); c.stroke(); c.setLineDash([]);
      if (this.layers.has('east')) { c.beginPath(); c.moveTo(V.x, V.y); c.lineTo(V.x + 17000 / KM * V.k, V.y); c.strokeStyle = 'rgba(8,26,36,.8)'; c.lineWidth = 7; c.stroke(); c.strokeStyle = '#ffe066'; c.lineWidth = 3.4; c.stroke(); const x = V.x + 17000 / KM * V.k; c.beginPath(); c.moveTo(x + 12, V.y); c.lineTo(x - 3, V.y - 8); c.lineTo(x - 3, V.y + 8); c.closePath(); c.fillStyle = '#ffe066'; c.fill(); }
      if (small && !this.opt.names) return;
      c.font = `600 ${f}px ${this.font}`; (R < 130 ? [10000] : [5000, 10000, 15000]).forEach(km => { const a = PI * .7; this.text(c, km === 5000 ? '5,000km' : km === 10000 ? '1万km' : '1万5,000km', V.x + cos(a) * km / KM * V.k + 3, V.y + sin(a) * km / KM * V.k - 2); });
      const out = V.x + R + 26 < this.w ? 13 : -14; c.font = `600 ${f + 2}px ${this.font}`; [['北', 0, -1], ['東', 1, 0], ['南', 0, 1], ['西', -1, 0]].forEach(([s, x, y]) => this.text(c, s, V.x + x * (R + out) - f / 2 - 1, V.y + y * (R - 14) + f / 2));
    }

    /* 指やマウスで動かす */
    bind() {
      const el = this.el; let p = null, id = null;
      el.style.touchAction = 'pan-y';
      el.addEventListener('pointerdown', e => { if (e.button || e.target.closest('.map-ui') || this.proj === 'goode') return; p = [e.clientX, e.clientY]; id = e.pointerId; el.setPointerCapture(id); });
      el.addEventListener('pointermove', e => {
        if (!p || e.pointerId !== id) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p = [e.clientX, e.clientY]; if (!dx && !dy) return; this.spin = this.slide = null; el.classList.add('dragging');
        const k = this.V.k * RAD; if (FAM[this.proj]) this.lon0 = near(this.lon0 - dx / k); else { this.center = [near(this.center[0] - dx / k / max(.3, cos(this.center[1] * RAD))), max(-89.9, min(89.9, this.center[1] + dy / k))]; if (this.opt.onMove) this.opt.onMove(this.center); }
        this.kick();
      });
      const up = () => { p = null; el.classList.remove('dragging'); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
      el.tabIndex = 0; el.addEventListener('keydown', e => {
        const m = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[e.key]; if (!m || e.target !== el || this.proj === 'goode') return; e.preventDefault();
        if (FAM[this.proj]) this.lon0 = near(this.lon0 + m[0]); else { this.center = [near(this.center[0] + m[0]), max(-89.9, min(89.9, this.center[1] + m[1]))]; if (this.opt.onMove) this.opt.onMove(this.center); } this.kick();
      });
    }
  }
  /* 見た目の面積の比。面積の正しい図法と地球儀は、本当の比 */
  ProjMap.ratio = (p, center) => { land(); const P = p === 'merc' ? flat(FAM.merc, 40) : p === 'azim' ? round(false, center || TOKYO) : { pt: (lo, la) => [lo * RAD, sin(la * RAD)] }; return areaIn(P.pt, GREEN) / areaIn(P.pt, AUS); };
  ProjMap.ways = ways;
  window.ProjMap = ProjMap;
})();
