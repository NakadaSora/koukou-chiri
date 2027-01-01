/* GisTown — 架空の町で、GIS（地理情報システム）のしくみを見せる部品（地図と時差のページの「GIS」）
 *
 *   const g = new GisTown(要素, {
 *     view: 'flood',     // flood 水につかる避難所 / far 避難所から遠い家 / old 昔の川の上の家 / add 避難所を1つ足す / gnss 衛星で場所を知る / remote 宇宙から調べる
 *     t: 0,              // 0 ばらばらの層 〜 1 ぴったり重ねた地図
 *     step: 4,           // gnss の衛星の数（1〜4）
 *     band: 'rgb',       // remote の光。rgb 目で見える光 / nir 近赤外線 / tir 熱赤外線
 *     small: true,       // 小さな図。名前を出さない（names: true なら出す）
 *     ask: true,         // クイズで答える前の図。答えを光らせない
 *     loop: true,        // ばらばらと重ねた形を、くり返し動かす
 *     foot() {},         // 下にあける高さ（層の入り切りのボタンの分）
 *     onAdd(結果) {}      // add で、避難所を置いたとき
 *   });
 *   g.view('far')  g.set(0.5)  g.play(1)  g.step(3)  g.band('nir')  g.toggle('house', true)  g.add([x, y])
 *   GisTown.info     数えた結果 { shelters 避難所, flooded 水につかる避難所, houses 家, far 避難所から遠い家, rest 水につかる避難所をのぞいたときの遠い家, old 昔の川の上の家, wet 水につかる家 }
 *
 * 町は、幅3.6km・高さ2.3km。地形も家も、このファイルの式と数で決めた、実際にはない町。
 * 層（レイヤー）ごとに、別の板にかいておき、ななめに積んだ形から、真上から見た形へ、少しずつ変えながら重ねる */
(function () {
  'use strict';
  const { min, max, hypot, sin, cos, exp, abs, PI, round, floor } = Math, W = 120, H = 76, M = 30, NEAR = 500 / M;      // 1目もりが30m。避難所から歩いて近い範囲は500m
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, mixn = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => max(a, min(b, v));

  /* ---- 町。線は、点をなめらかにつなぐ ---- */
  const curve = P => { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(P.length - 1, i + 2)]; for (let k = 0; k < 14; k++) { const t = k / 14, q = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); o.push([q(0), q(1)]); } } o.push(P[P.length - 1]); return o; };
  const RIVER = curve([[126, 9], [110, 13], [96, 19], [82, 29], [66, 36], [50, 43], [36, 52], [20, 58], [-6, 66]]), OLD = curve([[97, 18.5], [105, 28], [103, 41], [91, 50], [75, 51], [61, 46], [51, 42.5]]);
  const RAIL = curve([[-6, 72], [30, 71], [74, 63], [126, 55]]), ROADS = [curve([[59, -6], [63, 12], [66, 36], [70, 50], [74, 63], [79, 82]]), curve([[-6, 37], [22, 40], [44, 29], [63, 12], [90, 5], [126, -3]]), curve([[36, 82], [48, 60], [70, 50], [95, 35], [126, 31]])], STA = [74, 63];
  const away = (L, x, y) => { let d = 1e9; for (const p of L) { const q = hypot(p[0] - x, p[1] - y); if (q < d) d = q; } return d; };
  const high = (x, y) => 92 * exp(-((x - 17) ** 2 / 420 + (y - 10) ** 2 / 190)) + 64 * exp(-((x - 43) ** 2 / 190 + (y + 1) ** 2 / 150)) + 46 * exp(-((x - 112) ** 2 / 200 + (y - 76) ** 2 / 60)) + 3 + 2 * sin(x * .11 + y * .07) + abs(y - 40) * .05;
  const GRID = 2, GW = W * GRID, GH = H * GRID, field = fn => { const a = new Float32Array((GW + 1) * (GH + 1)); for (let j = 0; j <= GH; j++) for (let i = 0; i <= GW; i++) a[j * (GW + 1) + i] = fn(i / GRID, j / GRID); return a; }, at = (a, x, y) => a[clamp(round(y * GRID), 0, GH) * (GW + 1) + clamp(round(x * GRID), 0, GW)];
  const smooth = (a, x, y) => { const u = clamp(x * GRID, 0, GW - .001), v = clamp(y * GRID, 0, GH - .001), i = u | 0, j = v | 0, p = u - i, q = v - j, o = j * (GW + 1) + i; return (a[o] * (1 - p) + a[o + 1] * p) * (1 - q) + (a[o + GW + 1] * (1 - p) + a[o + GW + 2] * p) * q; };      // 目もりの間を、なめらかにつなぐ
  let T = null;      // 町の中身。はじめて使うときに1回だけ作る
  function town() {
    if (T) return T;
    let s = 20270101; const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
    const E = field(high), R = field((x, y) => away(RIVER, x, y)), O = field((x, y) => away(OLD, x, y)), F = field((x, y) => { const d = at(R, x, y), south = RIVER.reduce((b, p) => abs(p[0] - x) < b[0] ? [abs(p[0] - x), p[1]] : b, [1e9, 0])[1] < y; return at(E, x, y) > 13 ? 9 : d / (7.2 + (south ? 4.2 : 0) + 2.2 * sin(x * .12 + 1.2)); });
    const wet = (x, y) => at(F, x, y) < 1, old = (x, y) => at(O, x, y) < 3.1, homes = [];
    const near = (x, y) => max(exp(-((x - 74) ** 2 + (y - 60) ** 2) / 420), .8 * exp(-((x - 27) ** 2 / 190 + (y - 42) ** 2 / 34)), .75 * exp(-((x - 98) ** 2 / 200 + (y - 40) ** 2 / 110)), .6 * exp(-((x - 86) ** 2 / 190 + (y - 9) ** 2 / 26)), .62 * exp(-((x - 24) ** 2 / 210 + (y - 68) ** 2 / 34)), .5 * exp(-((x - 62) ** 2 / 90 + (y - 47) ** 2 / 40)), .04);
    for (let n = 0; n < 9000 && homes.length < 190; n++) { const x = 3 + rnd() * (W - 6), y = 3 + rnd() * (H - 6); if (rnd() > near(x, y) || at(E, x, y) > 15 || at(R, x, y) < 3 || away(RAIL, x, y) < 2 || ROADS.some(r => away(r, x, y) < 1.5) || homes.some(h => hypot(h[0] - x, h[1] - y) < 2.3)) continue; homes.push([x, y]); }
    const shelters = [[30, 43.5], [57, 49], [88, 33], [80, 67], [104, 46], [38, 67]];
    return T = { E, R, O, F, wet, old, homes, shelters };
  }
  const safe = () => town().shelters.filter(p => !town().wet(...p)), farOf = S => town().homes.filter(h => S.every(p => hypot(h[0] - p[0], h[1] - p[1]) > NEAR));

  /* ---- 層。下にあるものから順に ---- */
  const LAYERS = { land: ['土地の高さ', '#8fb59a'], flood: ['水につかる範囲', '#6fc0ff'], road: ['道路と線路', '#c9d6dc'], old: ['昔の川（古い地図）', '#f0a868'], house: ['家', '#ffe08a'], shelter: ['避難所', '#7fe3a8'] }, ORDER = Object.keys(LAYERS);
  const VIEWS = { flood: ['land', 'flood', 'road', 'shelter'], far: ['land', 'road', 'house', 'shelter'], old: ['land', 'old', 'road', 'house'], add: ['land', 'flood', 'house', 'shelter'], gnss: [], remote: [] };
  const line = (c, L, k) => { c.beginPath(); L.forEach((p, i) => i ? c.lineTo(p[0] * k, p[1] * k) : c.moveTo(p[0] * k, p[1] * k)); };
  const raster = (fn, q = 1) => { const w = W * q, h = H * q, v = document.createElement('canvas'); v.width = w; v.height = h; const c = v.getContext('2d'), im = c.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = fn((i + .5) / q, (j + .5) / q), o = (j * w + i) * 4; im.data[o] = p[0]; im.data[o + 1] = p[1]; im.data[o + 2] = p[2]; im.data[o + 3] = p[3] == null ? 255 : p[3]; } c.putImageData(im, 0, 0); return v; };
  const mix3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * clamp(t, 0, 1)), RGB = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  /* 避難所の印（家の形に、十字） */
  function pin(c, x, y, r, z, ring) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = z; c.fill(); c.lineWidth = max(1, r * .22); c.strokeStyle = ring || '#fff'; c.stroke(); c.beginPath(); c.moveTo(x - r * .56, y + r * .02); c.lineTo(x, y - r * .54); c.lineTo(x + r * .56, y + r * .02); c.lineTo(x + r * .36, y + r * .02); c.lineTo(x + r * .36, y + r * .5); c.lineTo(x - r * .36, y + r * .5); c.lineTo(x - r * .36, y + r * .02); c.closePath(); c.fillStyle = '#fff'; c.fill(); }
  const IMG = {};      // 土地の色と、水につかる範囲の絵。1回だけ作って使い回す
  const PAINT = {
    land(c, k) {
      const t = town(); IMG.land = IMG.land || raster((x, y) => { const e = at(t.E, x, y), b = floor(e / 12); return mix3([41, 69, 81], [122, 150, 124], min(1, b * .17)); }, GRID);
      c.imageSmoothingEnabled = true; c.drawImage(IMG.land, 0, 0, W * k, H * k); c.strokeStyle = '#5db4e4'; c.lineWidth = 3.4 * k; c.lineCap = 'round'; line(c, RIVER, k); c.stroke();
    },
    flood(c, k) { const t = town(); IMG.flood = IMG.flood || raster((x, y) => { const f = smooth(t.F, x, y); if (f > 1.1) return [0, 0, 0, 0]; const e = clamp((f - .965) / .03, 0, 1), o = clamp((1.05 - f) / .03, 0, 1); return [86 + 104 * e, 176 + 50 * e, 255, mixn(150 + 40 * (1 - f), 215, e) * o]; }, 7); c.drawImage(IMG.flood, 0, 0, W * k, H * k); },
    road(c, k) { ROADS.forEach(r => { line(c, r, k); c.strokeStyle = 'rgba(206,218,224,.85)'; c.lineWidth = 1.05 * k; c.stroke(); }); line(c, RAIL, k); c.strokeStyle = '#f4f7f8'; c.lineWidth = 1.5 * k; c.stroke(); c.setLineDash([2.4 * k, 2.4 * k]); c.strokeStyle = '#20343f'; c.lineWidth = .9 * k; c.stroke(); c.setLineDash([]); c.fillStyle = '#fff'; c.strokeStyle = '#20343f'; c.lineWidth = .5 * k; c.save(); c.translate(STA[0] * k, STA[1] * k); c.rotate(-.14); c.fillRect(-4 * k, -1.5 * k, 8 * k, 3 * k); c.strokeRect(-4 * k, -1.5 * k, 8 * k, 3 * k); c.restore(); },
    old(c, k) { c.lineCap = 'butt'; line(c, OLD, k); c.strokeStyle = 'rgba(240,160,92,.5)'; c.lineWidth = 6.2 * k; c.stroke(); c.setLineDash([2.6 * k, 1.8 * k]); c.lineWidth = .7 * k; c.strokeStyle = '#ffcf9f'; [3.1, -3.1].forEach(o => { c.beginPath(); OLD.forEach((p, i) => { const q = OLD[min(OLD.length - 1, i + 1)], r = OLD[max(0, i - 1)], d = hypot(q[0] - r[0], q[1] - r[1]) || 1, x = (p[0] - (q[1] - r[1]) / d * o) * k, y = (p[1] + (q[0] - r[0]) / d * o) * k; if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke(); }); c.setLineDash([]); },
    house(c, k) { c.fillStyle = '#ffe08a'; c.strokeStyle = 'rgba(20,38,48,.7)'; c.lineWidth = .25 * k; town().homes.forEach(([x, y]) => { c.beginPath(); c.rect((x - .72) * k, (y - .72) * k, 1.44 * k, 1.44 * k); c.fill(); c.stroke(); }); },
    shelter(c, k) { town().shelters.forEach(([x, y]) => pin(c, x * k, y * k, 2.5 * k, '#1f9d63')); }
  };

  /* ---- 衛星 [色, x, y]。真上から見た模式図で、衛星から同じ距離にある所が円になる。ME がいまいる場所 ---- */
  const ME = [66, 42], SATS = [['#ffd76a', 19, 30], ['#8fd8ff', 107, 25], ['#ff9fb6', 79, 69], ['#a9f0b4', 36, 65]].map(s => s.concat(hypot(s[1] - ME[0], s[2] - ME[1])));

  class GisTown {
    constructor(el, opt) {
      this.el = el; this.opt = Object.assign({ view: 'flood', t: 1, step: 4, band: 'rgb' }, opt); this.v = this.opt.view; this.t = this.opt.t; this.n = this.opt.step; this.b = this.opt.band; this.on = new Set(VIEWS[this.v]); this.more = null; this.glow = this.t >= 1 ? 1 : 0; this.sheets = {};
      el.classList.add('gistown'); this.cv = el.appendChild(document.createElement('canvas')); this.c = this.cv.getContext('2d'); this.tick = this.tick.bind(this);
      new ResizeObserver(() => this.resize()).observe(el); this.resize(); if (window.GeoMap) window.GeoMap.keep(el, [this.cv], () => { this.sheets = {}; this.draw(); });
      if (this.opt.onAdd) { el.addEventListener('click', e => { if (this.v !== 'add' || this.t < .98 || e.target.closest('.map-ui')) return; const r = el.getBoundingClientRect(), p = this.P, x = (e.clientX - r.left - p.x) / p.k, y = (e.clientY - r.top - p.y) / p.k; if (x > 1 && y > 1 && x < W - 1 && y < H - 1) this.add([x, y]); }); }
      if (this.opt.loop && !calm.matches) { let run = false; const go = now => { if (!run) return; if (el.offsetParent) { const s = (now / 1000) % 9; const t = s < 1.6 ? 0 : s < 3.4 ? (s - 1.6) / 1.8 : s < 7.6 ? 1 : 1 - (s - 7.6) / 1.4; this.t = t; this.glow = s > 3.4 && s < 7.6 ? min(1, (s - 3.4) / .5) : 0; this.draw(); } requestAnimationFrame(go); }; new IntersectionObserver(E => { const v = E.some(x => x.isIntersecting); if (v && !run) { run = true; requestAnimationFrame(go); } run = v; }).observe(el); }
    }
    resize() { const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h || (w === this.w && h === this.h)) return; this.w = w; this.h = h; this.dpr = min(2, devicePixelRatio || 1); this.cv.width = w * this.dpr; this.cv.height = h * this.dpr; this.sheets = {}; this.draw(); }
    view(v) { this.v = v; this.on = new Set(VIEWS[v]); this.more = null; this.glow = this.t >= 1 ? 1 : 0; this.draw(); }
    toggle(n, yes) { if (yes) this.on.add(n); else this.on.delete(n); this.draw(); }
    set(t) { cancelAnimationFrame(this.raf); this.raf = 0; this.t = clamp(t, 0, 1); this.glow = this.t >= .995 ? 1 : 0; this.draw(); }
    step(n) { this.n = n; this.fade = 0; this.kick(); } band(b) { this.was = this.b; this.b = b; this.fade = 0; this.kick(); }
    add(p) { this.more = p; const S = safe(), L = p && !town().wet(...p) ? S.concat([p]) : S; this.draw(); if (this.opt.onAdd) this.opt.onAdd({ on: !!p, wet: !!p && town().wet(...p), hill: !!p && at(town().E, ...p) > 15, before: farOf(S).length, after: farOf(L).length }); }
    /* 重ねる（1）、ばらす（0） */
    play(to, done) { cancelAnimationFrame(this.raf); if (calm.matches) { this.set(to); if (done) done(); return; } const a = this.t, D = 1500 * max(.35, abs(to - a)); let t0 = 0; const go = now => { t0 = t0 || now; const k = min(1, (now - t0) / D); this.t = mixn(a, to, ease(k)); this.glow = 0; this.draw(); if (this.opt.onTime) this.opt.onTime(this.t); if (k < 1) { this.raf = requestAnimationFrame(go); return; } this.raf = 0; if (to === 1) { this.glow = 0; this.kick(); } if (done) done(); }; this.raf = requestAnimationFrame(go); }
    kick() { if (!this.rg) { this.g0 = 0; this.rg = requestAnimationFrame(this.tick); } }
    tick(now) { this.rg = 0; this.g0 = this.g0 || now; const k = calm.matches ? 1 : min(1, (now - this.g0) / 500); if (this.t >= .995) this.glow = max(this.glow, k); this.fade = k; this.draw(); if (k < 1) this.rg = requestAnimationFrame(this.tick); }

    /* 真上から見たときの、枠の中の置き方 */
    plan() { const pad = this.opt.small ? 4 : 10, h = this.h - (this.opt.foot ? this.opt.foot() : 0), k = min((this.w - pad * 2) / W, (h - pad * 2) / H); return { k, x: (this.w - W * k) / 2, y: (h - H * k) / 2, h }; }
    sheet(n) { if (this.sheets[n]) return this.sheets[n]; const k = this.P.k * this.dpr, v = document.createElement('canvas'); v.width = round(W * k); v.height = round(H * k); const c = v.getContext('2d'); c.lineJoin = c.lineCap = 'round'; PAINT[n](c, k); return this.sheets[n] = v; }
    draw() {
      if (!this.w) return; const c = this.c, P = this.P = this.plan(), small = this.opt.small; if (this.size !== P.k) { this.sheets = {}; this.size = P.k; } this.font = this.font || getComputedStyle(this.el).fontFamily; c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.clearRect(0, 0, this.w, this.h);
      if (this.v === 'gnss') return this.gnss(c, P); if (this.v === 'remote') return this.remote(c, P);
      const L = ORDER.filter(n => this.on.has(n)), e = this.t, n = L.length, k = P.k, tall = !small || this.opt.names, top = small ? 8 : 16, room = P.h - top * 2, side = tall ? (this.w < 560 ? 98 : 124) : 0, slim = min(1, (this.w - side - 12) / ((.7 * W + .3 * H) * k)), A = .7 * slim, B = .3 * slim, D = min(.42, room / (H * k) * .42), gap = n > 1 ? (room - D * H * k) / (n - 1) : 0, wide = (A * W + B * H) * k, x0 = max(6, (this.w - wide - side) / 2) + B * H * k;
      c.save();
      L.forEach((name, i) => {
        const y = top + (n - 1 - i) * gap, m = [mixn(A, 1, e), 0, mixn(-B, 0, e), mixn(D, 1, e), mixn(x0, P.x, e), mixn(y, P.y, e)];
        c.setTransform(this.dpr * m[0], this.dpr * m[1], this.dpr * m[2], this.dpr * m[3], this.dpr * m[4], this.dpr * m[5]);
        if (e < 1 && name !== 'land') { c.globalAlpha = (1 - e); c.fillStyle = 'rgba(150,190,205,.13)'; c.fillRect(0, 0, W * k, H * k); c.strokeStyle = LAYERS[name][1]; c.lineWidth = 1.4; c.strokeRect(0, 0, W * k, H * k); c.globalAlpha = 1; }
        c.drawImage(this.sheet(name), 0, 0, W * k, H * k);
        if (tall && e < .6) { c.globalAlpha = 1 - e / .6; c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); const f = this.w < 560 ? 11.5 : 14, X = m[4] + A * W * k + 8, Y = m[5] + f; c.font = `600 ${f}px ${this.font}`; const name2 = LAYERS[name][0].split('（'); c.fillStyle = LAYERS[name][1]; c.fillText(name2[0], min(X, this.w - c.measureText(name2[0]).width - 4), Y); if (name2[1]) { c.font = `400 ${f - 2}px ${this.font}`; c.fillText('（' + name2[1], X - 4, Y + f + 2); } c.globalAlpha = 1; }
      });
      c.restore(); c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      if (this.glow > 0 && !this.opt.ask) { c.globalAlpha = this.glow; this.answer(c, P); c.globalAlpha = 1; }
    }
    X(x) { return this.P.x + x * this.P.k; } Y(y) { return this.P.y + y * this.P.k; }
    text(c, s, x, y, z, f) { f = f || (this.w < 560 ? 12 : 14.5); c.font = `600 ${f}px ${this.font}`; const w = c.measureText(s).width, q = clamp(x - w / 2, 4, this.w - w - 4); c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = 'rgba(9,31,42,.9)'; c.strokeText(s, q, y); c.fillStyle = z || '#fff'; c.fillText(s, q, y); }
    ring(c, x, y, r, z) { c.beginPath(); c.arc(this.X(x), this.Y(y), r, 0, 7); c.strokeStyle = 'rgba(9,31,42,.8)'; c.lineWidth = this.opt.small ? 4 : 6; c.stroke(); c.strokeStyle = z; c.lineWidth = this.opt.small ? 2 : 3; c.stroke(); }
    /* 重ねてわかったことを、光らせる */
    answer(c, P) {
      const t = town(), k = P.k, small = this.opt.small, RED = '#ff6b57', names = !small || this.opt.names, hot = (L, z) => { c.save(); c.shadowColor = z; c.shadowBlur = 9; L.forEach(([x, y]) => { c.beginPath(); c.rect(this.X(x - 1), this.Y(y - 1), 2 * k, 2 * k); c.fillStyle = z; c.fill(); }); c.restore(); };
      if (this.v === 'flood' && this.on.has('flood') && this.on.has('shelter')) t.shelters.filter(p => t.wet(...p)).forEach(([x, y]) => { this.ring(c, x, y, 5 * k, RED); pin(c, this.X(x), this.Y(y), 2.9 * k, '#e0412c'); if (names) this.text(c, '水につかる', this.X(x), this.Y(y) - 6.4 * k, '#ffd9d2'); });
      if ((this.v === 'far' || this.v === 'add') && this.on.has('shelter')) {
        const plus = this.v === 'add', more = this.more, good = more && !t.wet(...more), S = (plus ? safe() : t.shelters).concat(good ? [more] : []); c.save(); c.beginPath(); c.rect(P.x, P.y, W * k, H * k); c.clip();
        S.forEach(p => { c.beginPath(); c.arc(this.X(p[0]), this.Y(p[1]), NEAR * k, 0, 7); c.fillStyle = p === more ? 'rgba(120,190,255,.2)' : 'rgba(127,227,168,.13)'; c.fill(); c.setLineDash([6, 5]); c.strokeStyle = p === more ? '#fff' : 'rgba(150,240,185,.95)'; c.lineWidth = small ? 1.2 : 1.8; c.stroke(); c.setLineDash([]); }); c.restore();
        if (this.on.has('house')) hot(farOf(S), RED); t.shelters.forEach(([x, y]) => pin(c, this.X(x), this.Y(y), 2.5 * k, plus && t.wet(x, y) ? '#7b858c' : '#1f9d63')); if (more) { pin(c, this.X(more[0]), this.Y(more[1]), 3 * k, good ? '#0071e3' : '#e0412c'); if (!good && names) this.text(c, 'ここも水につかる', this.X(more[0]), this.Y(more[1]) - 5 * k, '#ffd9d2'); }
        if (names && !more) { const p = t.shelters[0]; this.text(c, '500m', this.X(p[0]), this.Y(p[1] - NEAR) + (this.w < 560 ? 4 : 5), '#c8f7d9', this.w < 560 ? 11 : 13); }
      }
      if (this.v === 'old' && this.on.has('old') && this.on.has('house')) hot(t.homes.filter(h => t.old(...h)), RED);
    }
    /* 衛星からの距離で、場所を決める。時計がずれているあいだ（3機まで）は、円が1点で合わない */
    gnss(c, P) {
      const k = P.k, n = this.n, off = n < 4 ? 2.2 : mixn(2.2, 0, this.fade == null ? 1 : this.fade), names = !this.opt.small || this.opt.names; c.globalAlpha = .55; ['land', 'road', 'house'].forEach(s => c.drawImage(this.sheet(s), P.x, P.y, W * k, H * k)); c.globalAlpha = 1;
      c.save(); c.beginPath(); c.rect(P.x, P.y, W * k, H * k); c.clip();
      SATS.slice(0, n).forEach(([z, x, y, r]) => { c.beginPath(); c.arc(this.X(x), this.Y(y), (r + (n > 2 ? off : 0)) * k, 0, 7); c.strokeStyle = 'rgba(9,31,42,.75)'; c.lineWidth = this.opt.small ? 4 : 7; c.stroke(); c.strokeStyle = z; c.lineWidth = this.opt.small ? 1.8 : 3.2; c.stroke(); });
      c.restore();
      /* 衛星の印と、いまいる場所までの距離の線 */
      SATS.slice(0, n).forEach(([z, sx, sy, r]) => { const q = (r + (n > 2 ? off : 0)) / r; c.beginPath(); c.moveTo(this.X(sx), this.Y(sy)); c.lineTo(this.X(sx + (ME[0] - sx) * q), this.Y(sy + (ME[1] - sy) * q)); c.setLineDash([5, 5]); c.strokeStyle = z; c.lineWidth = 1.5; c.stroke(); c.setLineDash([]); });
      SATS.slice(0, n).forEach(([z, sx, sy], i) => { const x = this.X(sx), y = this.Y(sy), s = (this.opt.small ? 1.5 : 1.25) * k; c.save(); c.translate(x, y); c.rotate(-.5); c.fillStyle = z; c.strokeStyle = 'rgba(9,31,42,.9)'; c.lineWidth = 1.4; [[-1.3, -1.3, 2.6, 2.6], [-5.2, -1, 3.2, 2], [2, -1, 3.2, 2]].forEach(b => { c.fillRect(...b.map(v => v * s)); c.strokeRect(...b.map(v => v * s)); }); c.restore(); if (names) this.text(c, `${i + 1}機目`, x, y + 4.6 * k + 6, z, this.w < 560 ? 11 : 13); });
      const spot = (x, y, s, z) => { c.beginPath(); c.arc(this.X(x), this.Y(y), (this.opt.small ? 2.4 : 1.7) * k, 0, 7); c.fillStyle = z; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); if (names && s) this.text(c, s, this.X(x), this.Y(y) + 6.2 * k); };
      if (n === 2) { const p = this.cross(0, 1); p.forEach(q => spot(...q, '', '#ff8d6b')); if (names) this.text(c, 'このどちらか', this.X((p[0][0] + p[1][0]) / 2), this.Y((p[0][1] + p[1][1]) / 2) + 5); }
      if (n === 1 && names) this.text(c, 'この円の上の、どこか', this.X(SATS[0][1] + SATS[0][3] * .72), this.Y(SATS[0][2] - SATS[0][3] * .5));
      if (n === 3) { this.ring(c, ...ME, 5.6 * k, '#fff'); if (names) this.text(c, '1点で合わない', this.X(ME[0]), this.Y(ME[1]) - 7.5 * k); } if (n === 4) spot(...ME, 'いまいる場所', '#0071e3');
    }
    cross(i, j) { const [, x0, y0, r] = SATS[i], [, x1, y1, s] = SATS[j], d = hypot(x1 - x0, y1 - y0), q = (r * r - s * s + d * d) / 2 / d, h = Math.sqrt(max(0, r * r - q * q)), mx = x0 + (x1 - x0) * q / d, my = y0 + (y1 - y0) * q / d; return [[mx + (y1 - y0) * h / d, my - (x1 - x0) * h / d], [mx - (y1 - y0) * h / d, my + (x1 - x0) * h / d]]; }
    /* 宇宙から見た町。光の種類で、見え方が変わる */
    remote(c, P) {
      const t = town(), k = P.k; if (!this.img) {
        const near = new Float32Array(W * H); t.homes.forEach(h => { for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const x = floor(h[0]) + i, y = floor(h[1]) + j; if (x >= 0 && y >= 0 && x < W && y < H) near[y * W + x] += exp(-(i * i + j * j) / 5); } });
        const grain = (x, y) => { const v = sin(floor(x) * 12.9898 + floor(y) * 78.233) * 43758.5453; return v - floor(v); }, kind = (x, y) => { const e = at(t.E, x, y); return at(t.R, x, y) < 2 ? 'water' : ROADS.concat([RAIL]).some(r => away(r, x, y) < .9) ? 'road' : e > 15 ? 'tree' : near[floor(y) * W + floor(x)] > .75 ? 'town' : grain(floor(x / 5), floor(y / 4)) > .45 ? 'rice' : 'field'; };
        const C = { rgb: { water: [38, 78, 104], road: [176, 176, 170], tree: [38, 74, 44], town: [168, 160, 150], rice: [98, 132, 72], field: [150, 138, 92] }, nir: { water: [8, 12, 20], road: [70, 62, 66], tree: [235, 52, 62], town: [92, 84, 92], rice: [255, 104, 104], field: [196, 92, 88] }, tir: { water: [44, 62, 168], road: [255, 196, 70], tree: [64, 122, 178], town: [250, 120, 48], rice: [92, 168, 158], field: [214, 190, 96] } };
        const K = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) K.push(kind(x + .5, y + .5)); this.img = Object.fromEntries(Object.entries(C).map(([b, z]) => [b, raster((x, y) => { const g = (grain(x + 3, y + 7) - .5) * 26; return z[K[floor(y) * W + floor(x)]].map(v => clamp(v + g, 0, 255)); })]));
      }
      c.imageSmoothingEnabled = false; const put = (b, a) => { c.globalAlpha = a; c.drawImage(this.img[b], P.x, P.y, W * k, H * k); c.globalAlpha = 1; }, f = this.fade == null ? 1 : this.fade; if (f < 1 && this.was) put(this.was, 1); put(this.b, f); c.imageSmoothingEnabled = true;
      if (this.opt.small && !this.opt.names) return; ({ rgb: [['森', 20, 14], ['川', 88, 24], ['町', 74, 58]], nir: [['植物は明るい', 24, 14], ['水は暗い', 88, 23]], tir: [['町は熱い', 76, 59], ['川はつめたい', 88, 23], ['森もすずしい', 22, 14]] })[this.b].forEach(([s, x, y]) => this.text(c, s, this.X(x), this.Y(y)));
    }
  }
  GisTown.LAYERS = LAYERS; GisTown.VIEWS = VIEWS;
  Object.defineProperty(GisTown, 'info', { get() { const t = town(), far = farOf(t.shelters); return { shelters: t.shelters.length, flooded: t.shelters.filter(p => t.wet(...p)).length, houses: t.homes.length, far: far.length, rest: farOf(safe()).length, old: t.homes.filter(h => t.old(...h)).length, wet: t.homes.filter(h => t.wet(...h)).length }; } });
  window.GisTown = GisTown;
})();
