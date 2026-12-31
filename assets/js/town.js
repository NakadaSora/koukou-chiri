/* Town — 押せる都市と村落の模型（「人口と都市」と、「貿易と交通」の商業で使う）
 *
 *   const t = new Town(要素, { colors: { cbd: '#d7402f', … }, onPick(code) {}, onLabel(code) {}, tooltip(code) { return html } });
 *   t.setScene('jp', 0)        都市の種類と、時代（jp と shop だけ 0〜3）
 *   t.setTime(2.4)             時代を変える。glide(2.4, fn) なら少しずつ
 *   t.setActive(['cbd'])       選んだ地区だけ色を残す。[] で全部
 *   t.setLabels([{ code, text, i, j }])   地区の名前。i, j はマス目の番号
 *   Town.has('jp', 0)          その時代にある地区の記号
 *
 * 都市と村落は 27×27 のマス目。各マスの地区と建物は、下の SCENES の計算で決まる模式図で、実在の場所ではない
 */
(function () {
  'use strict';
  const N = 27, M = 13, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t), ramp = (t, a, b) => ease(clamp((t - a) / (b - a), 0, 1));
  /* マスごとに決まった乱数 */
  const rnd = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + (k || 0) * 74.7) * 43758.5453; return s - Math.floor(s); };
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), css = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
  const toward = (c, d, t) => [mix(c[0], d[0], t), mix(c[1], d[1], t), mix(c[2], d[2], t)];
  const WHITE = [255, 255, 255], BLACK = [16, 32, 42], PALE = [222, 229, 232], GRASS = [186, 208, 146], WATER = [126, 182, 214], ROAD = [214, 221, 224], CROP = [[196, 214, 142], [222, 216, 152], [164, 196, 124]];

  /* ---- 都市の種類。at(di, dj, t) は、中心からのマス数と時代から { z 地区, k 建物の形, h 高さ } を返す ---- */
  const near = (di, dj, list, d) => list.some(([a, b]) => Math.hypot(di - a, dj - b) <= d);
  const farm = (di, dj) => ({ z: null, k: rnd(di, dj, 5) < .14 ? 'wood' : 'farm', h: 0 });
  const JP_SUB = [[-6, 0], [0, -6], [6, -5]], JP_NEW = [[-11, -2], [-3, -11], [9, -10]];
  const SCENES = {
    /* 日本の大都市。t = 0 戦後まもなく、1 高度経済成長、2 1990年ころ、3 今 */
    jp(di, dj, t) {
      const r = Math.hypot(di, dj), s = di + dj, n = rnd(di, dj), box = Math.max(Math.abs(di), Math.abs(dj));
      if (s > 16 + (n > .5 ? 1 : 0)) return { z: null, k: 'sea', h: 0 };
      if ((di === 0 || dj === 0) && r > 1.5 && s < 10 && r < 5 + t * 5 + 3) return { z: null, k: 'rail', h: 0, d: di === 0 ? 'j' : 'i' };
      if (s >= 11 && Math.abs(di - dj) < 13) {
        if (t < .12 + n * .8 && Math.abs(di - dj) > 5) return farm(di, dj);
        return t > 2.35 + n * .5 && !(di < 4 && n < .85) ? n < .34 ? { z: 'rede', k: 'wood', h: 0 } : { z: 'rede', k: 'tower', h: 6 + n * 28 } : { z: 'ind', k: 'fact', h: 8 + n * 5 + t * 1.6 };
      }
      if (box <= 2 || (r < 3.7 && t > 1.4 + n * 1.1)) return { z: 'cbd', k: 'tower', h: (box <= 2 ? 15 : 9) + n * 8 + ramp(t, .5, 2.2) * (box <= 2 ? 44 : 27) + ramp(t, 2.2, 3) * (n > .7 ? 16 : 3) };
      if (near(di, dj, JP_SUB, 1.6) && t > .7 + n * .7) return { z: 'fuku', k: 'tower', h: 12 + ramp(t, .8, 2.3) * (22 + n * 22) };
      if (r < 6.4) return t > 2.3 + n * 1.1 && n < .42 ? { z: 'inner', k: 'tower', h: 24 + n * 40 } : { z: 'inner', k: 'mid', h: 7 + n * 5 + ramp(t, .4, 2) * 5 };
      if (near(di, dj, JP_NEW, 2.3) && t > 1.15 + n * .6) return { z: 'newt', k: 'slab', h: 12 + n * 5 };
      if (di < -2 && dj > 2 && r > 7.4 && r < 13.6) return t > .5 + n * 1.7 && n < .62 ? { z: 'spr', k: 'house', h: 5 } : t > .55 ? { z: 'spr', k: n < .8 ? 'farm' : 'wood', h: 0 } : farm(di, dj);
      return r < 6.4 + ramp(t, .1, 2.1) * 6.2 + n * 1.4 ? { z: 'res', k: 'house', h: 5 + n * 1.5 } : farm(di, dj);
    },
    /* バージェスの同心円モデル */
    ring(di, dj) {
      const r = Math.hypot(di, dj), n = rnd(di, dj);
      if (r < 2.5) return { z: 'cbd', k: 'tower', h: 34 + n * 38 };
      if (r < 4.9) return { z: 'light', k: n < .4 ? 'fact' : 'mid', h: 8 + n * 6 };
      if (r < 7.7) return { z: 'low', k: 'mid', h: 7 + n * 3 };
      if (r < 10.4) return { z: 'high', k: 'house', h: 6 + n * 2 };
      if (r < 13.4) return n < .5 ? { z: 'comm', k: 'house', h: 5 } : { z: 'comm', k: 'wood', h: 0 };
      return farm(di, dj);
    },
    /* ホイトの扇形モデル */
    sector(di, dj) {
      const r = Math.hypot(di, dj), n = rnd(di, dj), a = (Math.atan2(dj, di) * 180 / Math.PI + 360) % 360;
      if (r < 2.5) return { z: 'cbd', k: 'tower', h: 34 + n * 38 };
      if (r > 12.6) return farm(di, dj);
      if (a > 28 && a < 66 || a > 176 && a < 200) return { z: 'light', k: n < .5 ? 'fact' : 'mid', h: 8 + n * 5 };
      if (a >= 66 && a < 112 || a >= 340 || a <= 28 || a >= 200 && a < 226) return { z: 'low', k: 'mid', h: 7 + n * 3 };
      if (a >= 252 && a < 296) return { z: 'high', k: n < .72 ? 'house' : 'wood', h: 6 + n * 2 };
      return { z: 'mid', k: 'house', h: 6 + n * 2 };
    },
    /* ハリスとウルマンの多核モデル */
    multi(di, dj) {
      const n = rnd(di, dj), r = Math.hypot(di, dj);
      const P = [['cbd', -2, -1, .55], ['light', -6, -2, .8], ['low', -4, 5, 1.15], ['low', 3, 3, .9], ['mid', 4, -3, 1.05], ['high', 8, -7, 1.1], ['heavy', 6, 8, 1.05], ['outb', 10, -1, .62], ['comm', -10, -9, 1], ['heavy', -11, 5, .62]];
      let b = null, d = 1e9; P.forEach(p => { const q = Math.hypot(di - p[1], dj - p[2]) / p[3]; if (q < d) { d = q; b = p[0]; } });
      if (d > 5.9 || r > 14.6) return farm(di, dj);
      return { cbd: { z: 'cbd', k: 'tower', h: 34 + n * 38 }, light: { z: 'light', k: n < .5 ? 'fact' : 'mid', h: 8 + n * 5 }, low: { z: 'low', k: 'mid', h: 7 + n * 3 }, mid: { z: 'mid', k: 'house', h: 6 + n * 2 }, high: { z: 'high', k: n < .7 ? 'house' : 'wood', h: 6 + n * 2 }, heavy: { z: 'heavy', k: 'fact', h: 12 + n * 7 }, outb: { z: 'outb', k: 'tower', h: 16 + n * 18 }, comm: { z: 'comm', k: n < .7 ? 'house' : 'wood', h: 5 } }[b];
    },
    /* ヨーロッパの都市 */
    eu(di, dj) {
      const r = Math.hypot(di, dj), n = rnd(di, dj);
      if (r < .5) return { z: 'old', k: 'dome', h: 34 };
      if (r < 1.5) return { z: 'old', k: 'plaza', h: 0 };
      if (r < 4.2) return { z: 'old', k: 'old', h: 13 };
      if (r < 5.1) return { z: null, k: 'boul', h: 0 };
      if (near(di, dj, [[-9, 0]], 2.3)) return { z: 'newb', k: 'tower', h: 34 + n * 38 };
      if (r < 8.2) return { z: 'apt', k: 'old', h: 15 };
      if (r < 10) return { z: 'green', k: 'wood', h: 0 };
      if (near(di, dj, [[1, -12], [11, 2], [-3, 12]], 2.3)) return { z: 'est', k: 'slab', h: 18 + n * 8 };
      return farm(di, dj);
    },
    /* 北アメリカの都市 */
    us(di, dj) {
      const r = Math.hypot(di, dj), n = rnd(di, dj);
      if ((di === 0 || dj === 0) && r > 2 || Math.max(Math.abs(di), Math.abs(dj)) === 9) return { z: null, k: 'road', h: 0, d: Math.abs(di) === 9 && Math.abs(dj) < 9 || di === 0 ? 'j' : 'i' };
      if (r < 2.5) return { z: 'cbd', k: 'tower', h: 48 + n * 52 };
      if (r < 5.6) return di > 0 && dj > 0 ? { z: 'gent', k: 'mid', h: 12 + n * 6 } : n < .22 ? { z: 'slumi', k: 'lot', h: 0 } : { z: 'slumi', k: 'mid', h: 8 + n * 4 };
      if (near(di, dj, [[-9, -1], [1, -9], [9, 1], [-1, 9]], 1.9)) return { z: 'edge', k: n < .45 ? 'mall' : 'tower', h: n < .45 ? 6 : 14 + n * 12 };
      return { z: 'sub', k: n < .6 ? 'house' : 'wood', h: 5 };
    },
    /* 発展途上国の都市 */
    dev(di, dj) {
      const r = Math.hypot(di, dj), n = rnd(di, dj), river = dj - 5 - Math.round(Math.sin(di * .5) * 1.2);
      if (river === 0) return { z: null, k: 'sea', h: 0 };
      if (Math.abs(river) === 1 && Math.abs(di) < 9) return { z: 'slum', k: 'shack', h: 3.6 };
      if (dj === 0 && di > 2) return { z: null, k: 'rail', h: 0, d: 'i' };
      if (Math.abs(dj) === 1 && di > 6 && di < 13) return { z: 'slum', k: 'shack', h: 3.6 };
      if (r < 2.5) return { z: 'cbd', k: 'tower', h: 34 + n * 42 };
      if (di < -2 && di > -10 && dj < 1 && dj > -6) return n < .66 ? { z: 'rich', k: 'house', h: 7 } : { z: 'rich', k: 'wood', h: 0 };
      if (di > 3 && dj > 6 && r < 12) return { z: 'ind', k: 'fact', h: 9 + n * 5 };
      if (r < 7.6) return { z: 'mid', k: 'mid', h: 7 + n * 5 };
      if (near(di, dj, [[3, -10], [10, -6], [-5, 10], [-11, 6], [-8, -10]], 3)) return { z: 'slum', k: 'shack', h: 3.6 };
      return farm(di, dj);
    },
    /* ---- 買い物の場所（貿易と交通の「商業」）。t = 0 1960年ころ、1 1980年ころ、2 2000年ころ、3 今 ---- */
    shop(di, dj, t) {
      const n = rnd(di, dj), r = Math.hypot(di, dj + 1), wide = di === 9 && t > 1.2, by = dj === 7 && t > .55, inR = (a, b, c, d) => di >= a && di <= b && dj >= c && dj <= d;
      if (dj === -5) return Math.abs(di) < 2 ? { z: 'sta', k: 'mall', h: 9 } : { z: null, k: 'rail', h: 0, d: 'i' };
      if (di === -11 && t > 1.5) return { z: null, k: 'road', h: 0, d: 'j' };                                             // 高速道路
      if (inR(-10, -8, 9, 11) && t > 2.3) return di === -8 ? { z: 'net', k: 'park', h: 0 } : { z: 'net', k: 'mall', h: 15 };  // 物流センター
      if (inR(-2, -1, -8, -7) || inR(3, 4, -4, -3)) return inR(3, 4, -4, -3) || t > .8 ? { z: 'dept', k: 'mall', h: 30 + (di + dj & 1) * 4 } : { z: 'res', k: 'mid', h: 7 };
      if (di === 0 && dj > -5 && dj < 5) return { z: 'street', k: 'lane', h: 0 };
      if (Math.abs(di) === 1 && dj > -5 && dj < 5) return t > 1.35 + n * 1.5 && n < .62 ? { z: 'shut', k: 'house', h: 7 } : { z: 'street', k: 'house', h: 8.5 };
      if (by) return { z: null, k: 'road', h: 0, d: 'i' };
      if (wide && dj > 7) return { z: null, k: 'road', h: 0, d: 'j' };
      if (inR(3, 5, 9, 11) && t > 1.5) return { z: 'mall', k: 'mall', h: 13 };                                           // ショッピングセンター
      if ((inR(2, 6, 8, 12) || inR(7, 7, 8, 11)) && t > 1.4) return { z: 'mall', k: 'park', h: 0 };
      if ((dj === 6 || dj === 8) && Math.abs(di) < 12 && t > 1.15 + n * .5 && !(dj === 8 && di > 1 && di < 8)) { const m = (di + 30) % 4; if (m === 0) return { z: 'mall', k: 'mall', h: 6 }; if (m === 1) return { z: 'mall', k: 'park', h: 0 }; }
      if ((inR(-6, -5, 1, 2) || inR(6, 7, 0, 1)) && t > .6) return { z: 'super', k: 'mall', h: 8 };
      if ((inR(-6, -5, 3, 3) || inR(6, 7, 2, 2)) && t > .6) return { z: 'super', k: 'park', h: 0 };
      if (near(di, dj, t > 1.5 ? [[-4, -2], [3, 2], [-8, 0], [9, -2], [-3, 5], [4, 5], [-6, -8], [6, -8], [10, 4], [-10, 4]] : [[-4, -2], [3, 2], [6, -8]], .4) && t > .7) return { z: 'conv', k: 'mall', h: 5.5 };
      if (r < 3.4 && t > 2.4 && n < .3) return { z: 'res', k: 'tower', h: 26 + n * 60 };
      if (r < 5 + ramp(t, .1, 2.1) * 6.5 + n * 1.5 && dj < 7) return r < 4 && n < .5 ? { z: 'res', k: 'mid', h: 7 + n * 5 } : { z: 'res', k: 'house', h: 5 + n * 1.5 };
      return farm(di, dj);
    },
    /* ---- 村落。crop の s は畑の色（0〜2）、d は畝の向き。road の e は土の道 ---- */
    /* 塊村 */
    kai(di, dj) {
      const r = Math.hypot(di, dj), n = rnd(di, dj), a = Math.floor(di / 2), b = Math.floor((dj + (a & 1)) / 3);
      if (di < -8 - n * 1.6 || near(di, dj, [[-5, 4]], 1.1)) return { z: 'kaiW', k: 'wood', h: 0 };
      if (r < 7 && (dj === Math.round(Math.sin(di * .75) * 1.6) || di === Math.round(Math.cos(dj * .7) * 1.4) + 1)) return { z: null, k: 'lane', h: 0 };
      if (r < 3.8 + rnd(di, dj, 2) * 1.9) return { z: 'kaiH', k: 'cot', h: 6.5 };
      return { z: 'kaiF', k: 'crop', h: 0, s: rnd(a, b, 7) * 3 | 0, d: rnd(a, b, 8) < .5 ? 'i' : 'j' };
    },
    /* 路村 */
    ro(di, dj) {
      const a = Math.abs(di), lot = Math.floor((dj + 14) / 2);
      if (a === 0) return { z: null, k: 'road', h: 0, d: 'j', e: 1 };
      if (a === 1 && (dj & 1)) return { z: 'roH', k: 'cot', h: 6.5 };
      if (a < 9) return { z: 'roF', k: 'crop', h: 0, s: (lot + (di > 0 ? 1 : 0)) % 3, d: 'i' };
      return a < 13 ? { z: 'roW', k: 'wood', h: 0 } : { z: null, k: 'farm', h: 0 };
    },
    /* 街村 */
    gai(di, dj) {
      const A = Math.abs(di), n = rnd(di, dj), a = Math.floor(di / 2), b = Math.floor((dj + (a & 1)) / 3);
      if (A === 0) return { z: 'gaiR', k: 'road', h: 0, d: 'j', e: 1 };
      if (A < 3 && Math.abs(dj) < 11.4 - (A > 1 ? n * 3 : 0)) return { z: 'gaiS', k: 'house', h: 6.5 };
      return { z: null, k: 'crop', h: 0, s: rnd(a, b, 7) * 3 | 0, d: rnd(a, b, 8) < .5 ? 'i' : 'j' };
    },
    /* 円村 */
    en(di, dj) {
      const r = Math.hypot(di, dj), w = Math.floor((Math.atan2(dj, di) / Math.PI + 1) * 9);
      if (dj === 0 && di > 1) return { z: null, k: 'road', h: 0, d: 'i', e: 1 };
      if (r < 2.3) return { z: 'enP', k: r < .5 ? 'wood' : 'lawn', h: 0 };
      if (r < 3.7) return { z: 'enH', k: 'cot', h: 6.5 };
      if (r < 11.2) return { z: 'enF', k: 'crop', h: 0, s: w % 3, d: Math.abs(di) > Math.abs(dj) ? 'i' : 'j' };
      return { z: null, k: 'wood', h: 0 };
    },
    /* 散村 */
    san(di, dj) {
      let q = null, e = 1e9; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const x = Math.round(a * 5.2 + rnd(a, b, 3) * 2.2 - 1.1), y = Math.round(b * 5.2 + rnd(a, b, 4) * 2.2 - 1.1), d = Math.hypot(di - x, dj - y); if (d < e) { e = d; q = [x, y, a, b]; } }
      const u = di - q[0], v = dj - q[1];
      if (!u && !v) return { z: 'sanH', k: 'cot', h: 7.5 };
      if (u === 0 && v === 1 || u === -1 && v === 0 || u === -1 && v === 1) return { z: 'sanW', k: 'wood', h: 0 };
      return { z: 'sanF', k: 'crop', h: 0, s: (q[2] + 2 * q[3] + 12) % 3, d: q[2] + q[3] & 1 ? 'i' : 'j' };
    },
    /* タウンシップ制。道と道の間が1マイル四方で、その4分の1が農家1戸の土地 */
    tship(di, dj) {
      const a = Math.abs(di), b = Math.abs(dj); if (a % 13 === 0 || b % 13 === 0) return { z: 'tsR', k: 'road', h: 0, d: a % 13 === 0 ? 'j' : 'i', e: 1 };
      const A = a < 7 ? 0 : 1, B = b < 7 ? 0 : 1, x = A ? 12 : 1, y = B ? 9 : 4;
      if (a === x && b === y) return { z: 'tsH', k: 'cot', h: 7.5 };
      if (a === x && b === y + 1) return { z: 'tsH', k: 'wood', h: 0 };
      return { z: 'tsF', k: 'crop', h: 0, s: (A + B + (di > 0 ? 1 : 0) + (dj > 0 ? 1 : 0)) % 3, d: A + B & 1 ? 'i' : 'j' };
    }
  };

  class Town {
    constructor(el, opt) {
      this.el = el; this.opt = Object.assign({ interactive: true }, opt); this.active = []; this.labels = []; this.t = 0; this.rgb = {};
      Object.keys(opt.colors).forEach(c => { this.rgb[c] = hex(opt.colors[c]); });
      el.classList.add('town'); this.box = el.appendChild(document.createElement('div')); this.box.className = 'town-in';
      this.cv = this.box.appendChild(document.createElement('canvas')); this.c = this.cv.getContext('2d');
      this.tags = this.box.appendChild(document.createElement('div')); this.tags.className = 'town-tags';
      this.tip = this.box.appendChild(document.createElement('div')); this.tip.className = 'geomap-tip'; this.tip.hidden = true;
      this.cells = []; this._tick = this._tick.bind(this);
      new ResizeObserver(() => this._resize()).observe(this.box); if (window.GeoMap) window.GeoMap.keep(el, [this.cv], () => { if (this.w && this.cells.length) this._draw(); });
      if (this.opt.interactive) this._bind();
    }
    static has(scene, t) { const s = new Set(); for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const z = SCENES[scene](i - M, j - M, t).z; if (z) s.add(z); } return s; }
    setScene(key, t) { this.key = key; this.t = t || 0; this.cells = []; this._build(calm.matches); }
    setTime(t) { this.t = t; this._build(false); }
    glide(to, step) {
      const from = this.t, run = this.run = (this.run || 0) + 1, t0 = performance.now(), D = calm.matches ? 1 : 260 + Math.abs(to - from) * 620;
      const go = now => { if (run !== this.run) return; const q = clamp((now - t0) / D, 0, 1); this.setTime(mix(from, to, ease(q))); if (step) step(this.t); if (q < 1) requestAnimationFrame(go); };
      requestAnimationFrame(go);
    }
    setActive(codes) { this.active = codes || []; this._mark(); this._kick(); }
    setLabels(list) {
      this.labels = list; this.tags.textContent = '';
      list.forEach(l => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'tw'; b.dataset.code = l.code; b.style.setProperty('--z', this.opt.colors[l.code]); b.innerHTML = '<i></i><span class="key"></span>'; b.lastChild.textContent = l.text;
        b.onclick = e => { e.stopPropagation(); if (this.opt.onLabel) this.opt.onLabel(l.code); }; this.tags.append(b); l.el = b;
      });
      this._mark(); this._place();
    }

    /* ---- 内部 ---- */
    _build(now) {
      const at = SCENES[this.key], old = this.cells; this.cells = []; const seen = new Set();
      for (let q = 0; q < N * N; q++) {
        const i = q / N | 0, j = q % N, c = at(i - M, j - M, this.t), o = old[q];
        c.i = i; c.j = j; c.now = now ? c.h : o && o.k === c.k && o.z === c.z ? o.now : 0; c.lit = o ? o.lit : 1; this.cells.push(c); if (c.z) seen.add(c.z);
      }
      this.seen = seen; this._mark(); this._place(); this._kick();
    }
    _mark() { const a = this.active; this.labels.forEach(l => { if (!l.el) return; l.el.hidden = !!this.seen && !this.seen.has(l.code); l.el.classList.toggle('on', a.includes(l.code)); l.el.classList.toggle('off', a.length > 0 && !a.includes(l.code)); }); }
    _resize() {
      const w = this.box.clientWidth, h = this.box.clientHeight; if (!w || !h) return;
      this.w = w; this.h = h; this.d = Math.min(2, window.devicePixelRatio || 1); this.cv.width = w * this.d; this.cv.height = h * this.d;
      this.a = Math.min(w * .985 / (2 * N), (h * .985 - 12) / (N + 2.2)); this.x0 = w / 2; this.y0 = h - 12 - this.a * N; this._place(); this._draw();
    }
    /* マス目の位置（小数も可）から画面の位置へ */
    at(i, j, z) { return [this.x0 + (i - j) * this.a, this.y0 + (i + j) * this.a / 2 - (z || 0) * this.a / 15]; }
    _place() {
      if (!this.w || !this.cells.length) return; const on = [];
      this.labels.forEach(l => { if (!l.el) return; const c = this.cells[Math.round(l.i) * N + Math.round(l.j)], [x, y] = this.at(l.i + .5, l.j + .5, l.z == null ? (c ? c.h : 0) : l.z); l.el.style.transform = `translate(${x}px,${y}px)`; l.el.dataset.side = l.left ? 'left' : ''; l.el.classList.toggle('left', !!l.left); if (!l.el.hidden) on.push({ el: l.el, x, y }); });
      if (window.CHIRI) window.CHIRI.tidyTags(on, this.w, this.h);
    }
    _kick() { if (!this.raf) { this.last = 0; this.raf = requestAnimationFrame(this._tick); } }
    _tick(now) {
      const dt = this.last ? Math.min(60, now - this.last) : 16, e = calm.matches ? 1 : 1 - Math.exp(-dt / 110); this.last = now; let more = false;
      this.cells.forEach(c => {
        const L = !this.active.length || this.active.includes(c.z) ? 1 : 0;
        if (Math.abs(c.h - c.now) > .15) { c.now += (c.h - c.now) * e; more = true; } else c.now = c.h;
        if (Math.abs(L - c.lit) > .02) { c.lit += (L - c.lit) * e; more = true; } else c.lit = L;
      });
      this._draw(); this.raf = more ? requestAnimationFrame(this._tick) : 0;
    }
    _poly(p, fill) { const c = this.c; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fillStyle = css(fill); c.fill(); }
    _ground(i, j, col, e) { const g = e == null ? .02 : e; this._poly([this.at(i - g, j - g), this.at(i + 1 + g, j - g), this.at(i + 1 + g, j + 1 + g), this.at(i - g, j + 1 + g)], col); }
    /* 直方体。上・左・右の面を、明るさを変えて塗る */
    _box(x, y, X, Y, h, col, roof) {
      const a = this.at(X, y), b = this.at(X, Y), d = this.at(x, Y), k = h * this.a / 15, up = p => [p[0], p[1] - k], t = this.at(x, y);
      this._poly([d, b, up(b), up(d)], toward(col, BLACK, .26)); this._poly([a, b, up(b), up(a)], toward(col, BLACK, .44)); this._poly([up(t), up(a), up(b), up(d)], roof || toward(col, WHITE, .22));
    }
    /* 屋根のある家 */
    _house(x, y, X, Y, h, col) {
      this._box(x, y, X, Y, h * .62, toward(col, WHITE, .5)); const m = (y + Y) / 2, z = h * .62, a = this.at(x, y, z), b = this.at(X, y, z), c = this.at(X, Y, z), d = this.at(x, Y, z), r0 = this.at(x, m, h * 1.35), r1 = this.at(X, m, h * 1.35);
      this._poly([a, b, r1, r0], toward(col, BLACK, .3)); this._poly([d, c, r1, r0], toward(col, WHITE, .12)); this._poly([b, c, r1], toward(col, BLACK, .4));
    }
    _tree(x, y, col, s) { const [X, Y] = this.at(x, y), r = this.a * (s || .22), c = this.c; c.beginPath(); c.arc(X, Y - r * 1.1, r, 0, 7); c.fillStyle = css(toward(col, BLACK, .12)); c.fill(); c.beginPath(); c.arc(X - r * .25, Y - r * 1.35, r * .62, 0, 7); c.fillStyle = css(toward(col, WHITE, .16)); c.fill(); }
    _cell(q) {
      const { i, j, k } = q, on = q.lit, base = q.z ? this.rgb[q.z] : null, dim = c => on > .98 ? c : toward(PALE, c, .16 + .84 * on), n = rnd(i, j), h = q.now, g = c => dim(c);
      const green = g(toward([92, 158, 84], base || [92, 158, 84], q.z === 'green' ? .5 : 0)), floor = base ? g(toward(base, WHITE, .74)) : g(ROAD);
      if (k === 'sea') return this._ground(i, j, g(toward(WATER, WHITE, n * .08)));
      if (k === 'farm' || k === 'wood') {
        this._ground(i, j, g(toward(base ? toward(GRASS, base, .28) : GRASS, WHITE, n * .16)));
        if (k === 'wood') [[.3, .35], [.7, .4], [.45, .75]].forEach(([a, b], m) => this._tree(i + a, j + b, green, .2 + rnd(i, j, m) * .08));
        else if (n > .45) { const c = this.c; c.strokeStyle = css(g([160, 186, 120])); c.lineWidth = 1; [.3, .6].forEach(a => { const p = this.at(i + a, j + .1), r = this.at(i + a, j + .9); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(r[0], r[1]); c.stroke(); }); }
        return;
      }
      if (k === 'crop' || k === 'lawn') {
        const f = k === 'lawn' ? [168, 200, 126] : CROP[q.s || 0]; this._ground(i, j, g(toward(base ? toward(f, base, .16) : f, WHITE, n * .06))); if (k === 'lawn') return;
        const c = this.c; c.strokeStyle = css(g(toward(f, BLACK, .16))); c.lineWidth = Math.max(.6, this.a * .05);
        [.25, .5, .75].forEach(a => { const u = q.d === 'i' ? this.at(i, j + a) : this.at(i + a, j), v = q.d === 'i' ? this.at(i + 1, j + a) : this.at(i + a, j + 1); c.beginPath(); c.moveTo(u[0], u[1]); c.lineTo(v[0], v[1]); c.stroke(); });
        return;
      }
      if (k === 'lane') return this._ground(i, j, g([226, 216, 190]));
      if (k === 'cot') {
        this._ground(i, j, g([214, 214, 170])); this._tree(i + .84, j + .24, green, .17); this._tree(i + .2, j + .9, green, .17); this._house(i + .16, j + .2, i + .74, j + .68, h, g(base)); return;
      }
      if (k === 'rail' || k === 'road' || k === 'boul') {
        const c = this.c; this._ground(i, j, g(k === 'boul' || q.e ? toward(GRASS, WHITE, .25) : ROAD));
        if (k === 'boul') { this._tree(i + .3, j + .4, green, .17); this._tree(i + .75, j + .7, green, .17); return; }
        const ln = (o, w, col) => { const p = q.d === 'j' ? this.at(i + o, j) : this.at(i, j + o), r = q.d === 'j' ? this.at(i + o, j + 1) : this.at(i + 1, j + o); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(r[0], r[1]); c.lineWidth = w; c.strokeStyle = css(g(col)); c.stroke(); };
        if (q.e) return ln(.5, this.a * .56, [232, 218, 184]);      // 土の道
        if (k === 'rail') { ln(.5, this.a * .22, [70, 84, 92]); c.setLineDash([this.a * .24, this.a * .24]); ln(.5, this.a * .1, WHITE); c.setLineDash([]); } else { ln(.5, this.a * .62, [126, 140, 148]); c.setLineDash([this.a * .3, this.a * .22]); ln(.5, 1.2, WHITE); c.setLineDash([]); }
        return;
      }
      this._ground(i, j, floor); const col = g(base);
      if (k === 'plaza') return;
      if (k === 'lot') { this._tree(i + .5, j + .5, g([150, 160, 120]), .13); return; }
      if (k === 'tower') {
        const two = n > .62, p = two ? [[.12, .12, .5, .88, 1], [.56, .3, .9, .88, .64]] : [[.16, .16, .84, .84, 1]];
        p.forEach(([a, b, A, B, f]) => {
          const H = h * f; this._box(i + a, j + b, i + A, j + B, H, col); if (H < 14) return;
          const c = this.c; c.strokeStyle = css(toward(col, WHITE, .34)); c.lineWidth = Math.max(.6, this.a * .055);
          for (let z = 5; z < H - 2; z += 5.5) { const l = this.at(i + a, j + B, z), m = this.at(i + A, j + B, z), r = this.at(i + A, j + b, z); c.beginPath(); c.moveTo(l[0], l[1]); c.lineTo(m[0], m[1]); c.lineTo(r[0], r[1]); c.stroke(); }
        });
      } else if (k === 'mid') [[.1, .1], [.56, .1], [.1, .56], [.56, .56]].forEach(([a, b], m) => this._box(i + a, j + b, i + a + .34, j + b + .34, h * (.72 + rnd(i, j, m + 1) * .5), col));
      else if (k === 'old') [[.05, .05], [.54, .05], [.05, .54], [.54, .54]].forEach(([a, b]) => this._box(i + a, j + b, i + a + .42, j + b + .42, h, toward(col, WHITE, .42), toward(col, BLACK, .06)));
      else if (k === 'house') [[.1, .1], [.56, .1], [.1, .56], [.56, .56]].forEach(([a, b], m) => { if (rnd(i, j, m + 9) < .1) this._tree(i + a + .18, j + b + .18, green, .15); else this._house(i + a, j + b, i + a + .33, j + b + .33, h, col); });
      else if (k === 'shack') for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const o = rnd(i * 3 + a, j * 3 + b, 3) * .07; this._box(i + .04 + a * .32 + o, j + .04 + b * .32 + o, i + .3 + a * .32 + o, j + .3 + b * .32 + o, h * (.7 + rnd(i * 3 + a, j * 3 + b, 4) * .7), toward(col, WHITE, rnd(i * 3 + a, j * 3 + b, 6) * .34)); }
      else if (k === 'slab') [.1, .42, .74].forEach(b => this._box(i + .08, j + b, i + .92, j + b + .16, h, toward(col, WHITE, .18)));
      else if (k === 'mall') this._box(i + .08, j + .08, i + .92, j + .92, h, col, toward(col, WHITE, .6));
      else if (k === 'park') {      // 駐車場
        const c = this.c; this._ground(i, j, g([176, 187, 193])); c.strokeStyle = css(g(WHITE)); c.lineWidth = Math.max(.6, this.a * .045);
        [.02, .27, .52, .77].forEach((a, m) => { const u = this.at(i + a, j + .12), v = this.at(i + a, j + .88); c.beginPath(); c.moveTo(u[0], u[1]); c.lineTo(v[0], v[1]); c.stroke(); [.14, .54].forEach((b, w) => { const o = rnd(i * 4 + m, j * 2 + w, 5); if (o < .62) this._box(i + a + .04, j + b, i + a + .2, j + b + .3, 2.2, g([[214, 74, 58], [240, 244, 246], [70, 120, 190], [60, 72, 80]][o * 6.4 | 0])); }); });
      }
      else if (k === 'fact') { this._box(i + .08, j + .14, i + .92, j + .86, h * .62, toward(col, WHITE, .2)); if (n > .38) this._box(i + .2, j + .24, i + .34, j + .38, h * 2.1, toward(col, BLACK, .1), [226, 90, 60].map((v, m) => mix(PALE[m], v, on))); }
      else if (k === 'dome') { this._box(i + .16, j + .2, i + .86, j + .8, h * .5, toward(col, WHITE, .55)); const a = this.at(i + .3, j + .36, h * .5), b = this.at(i + .3, j + .36, h * 1.35), w = this.a * .16; this._box(i + .16, j + .24, i + .44, j + .5, h * .85, toward(col, WHITE, .5)); this._poly([[a[0] - w, b[1] + (a[1] - b[1]) * .42], [a[0] + w, b[1] + (a[1] - b[1]) * .42], [b[0], b[1] - 4]], toward(col, BLACK, .3)); }
    }
    _draw() {
      if (!this.w || !this.cells.length) return; const c = this.c, d = this.a * .7;
      c.setTransform(this.d, 0, 0, this.d, 0, 0); c.clearRect(0, 0, this.w, this.h); c.lineCap = 'butt';
      const l = this.at(0, N), b = this.at(N, N), r = this.at(N, 0), dn = p => [p[0], p[1] + d];
      this._poly([l, b, dn(b), dn(l)], [166, 148, 118]); this._poly([b, r, dn(r), dn(b)], [138, 122, 96]);
      for (let s = 0; s <= 2 * (N - 1); s++) for (let i = Math.max(0, s - N + 1); i <= Math.min(N - 1, s); i++) this._cell(this.cells[i * N + s - i]);
    }
    /* 画面の点にあるマス。手前の高い建物を先に調べる */
    cellAt(x, y) {
      const u = (x - this.x0) / this.a, H = this.a / 15;
      for (let s = 2 * (N - 1); s >= 0; s--) for (let i = Math.max(0, s - N + 1); i <= Math.min(N - 1, s); i++) {
        const j = s - i, dx = Math.abs(u - (i - j)); if (dx >= 1) continue;
        const c = this.cells[i * N + j], top = this.y0 + (s / 2 + dx / 2) * this.a - (['house', 'shack', 'cot'].includes(c.k) ? 0 : c.now * .9) * H, low = this.y0 + (s / 2 + 1 - dx / 2) * this.a;
        if (y >= top && y <= low) return c;
      }
      return null;
    }
    hitAt(e) { const r = this.box.getBoundingClientRect(), c = this.cellAt(e.clientX - r.left, e.clientY - r.top); return c && c.z; }
    _bind() {
      const pos = e => { const r = this.box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      this.cv.addEventListener('pointermove', e => {
        if (e.pointerType === 'touch') return; const p = pos(e), c = this.cellAt(p[0], p[1]), html = c && c.z && this.opt.tooltip ? this.opt.tooltip(c.z) : '';
        this.cv.style.cursor = c && c.z ? 'pointer' : ''; this.tip.hidden = !html; if (!html) return;
        this.tip.innerHTML = html; const w = this.tip.offsetWidth, h = this.tip.offsetHeight; this.tip.style.transform = `translate(${clamp(p[0] + 14, 4, this.w - w - 4)}px,${p[1] + 18 + h > this.h ? p[1] - h - 12 : p[1] + 18}px)`;
      });
      this.cv.addEventListener('pointerleave', () => { this.tip.hidden = true; });
      this.cv.addEventListener('click', e => { const p = pos(e), c = this.cellAt(p[0], p[1]); this.tip.hidden = true; this.opt.onPick(c ? c.z : null); });
    }
  }
  window.Town = Town;
})();
