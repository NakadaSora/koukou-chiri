/* GeoMap — 塗り分け地図の部品（ほかの単元でも使える）
 *
 *   const map = new GeoMap(要素, {
 *     zones: window.CLIMATE_ZONES,          // 境界線データ（tools/build_climate.py が作る形）
 *     colors: { Af: '#c81e4a', ... },       // 区分ごとの色
 *     center: [150, 12], zoom: 1,           // 最初の中心 [経度, 緯度] と倍率
 *     active: ['Cs'],                       // 最初から光らせる区分（省略すると全部）
 *     onPick(code, lonlat) {},              // 陸地を押したとき（海なら code は null）
 *     tooltip(code, lonlat) { return html } // 指したときの説明
 *     four: true                            // 印（setMarkers）の名前を、右と左に置けないときは上と下にも置く
 *     slop: 4                               // 押している間にこのpxまで動いても、地図を動かさずに「押した」とみなす
 *     onPlace() {}                          // 印の位置が変わったとき（印にそえた部品を動かす）
 *     onDraw(c, map) {}                     // 塗り分けの上、緯線と名前の下に、ほかの絵を重ねる（昼と夜など）。描き直しは map.redraw()
 *     around: true                          // 全体の表示で、世界1周分を横にちょうど入れる。縦長の枠では上下に海の色があまる（都市あてゲーム）
 *   });
 *   map.setActive(['Cs'])   選んだ区分だけ光らせる。null で全部
 *   map.setMarkers([{ id, lon, lat, label, color }])
 *   map.show('currents', true)   grid / border / currents / belts / motion
 *   map.view({ lon, lat, zoom }) 表示位置へ動かす。引数なしか zoom: 1 で全体（北の端から南アメリカの南端まで入る）
 *   map.reset()             view() で寄せたままなら全体へ戻す。別のものを選んだときに呼ぶ
 *                           （手で拡大した所と、地図を押して選んだときは動かさない）
 *
 *   線・記号を重ねるとき（大地形のページで使用）:
 *     lines: { q, list: [{ t, a, b, s, d }], colors: { sub: '#...' } }   t は種類、s は三角印の側
 *     clip: false                塗り分けを海まで広げる（プレートの地図）
 *   map.setLines(['sub'])        選んだ種類の線だけ光らせる。null で全部、[] で全部ひかえめ
 *   map.showLines(['p500'])      選んだ種類の線だけを出す（ほかは消す）。null で全部
 *   map.setZones(データ, 色, clip) 塗り分けを入れかえる
 *   map.setMuted('#2e4a59')      選ばれていない陸地の色を変える
 *   map.setLand(true)            塗り分けを海まで広げるとき（clip: false）も、塗り分けのない陸地を描く
 *   map.setSymbols([{ lon, lat, shape, color, name, info }])   三角・丸などの記号（quiet: true で名前を出さない）
 *     avoid() { return [[x0, y0, x1, y1]] }   名前を置かない所（色の見方など、地図に重ねた部品の位置）
 *     onSymbol(記号) {}          記号を押したとき（省略すると説明を出すだけ）
 *     { lon, lat, r: 20, color, name, info } のように r（画面での半径）を書くと、半透明の円になる（都市の人口）
 *   map.setColors({ JP: '#f3bb3a', ... })   同じ塗り分けのまま、色だけを変える（年のつまみなど、続けて変えるとき）
 *     setColors(色, true) なら、同じ色の区分がとなり合う所の細い線を消す（気候区分の「基本」で、気候帯ごとに同じ色でぬるとき）
 *   map.setFlows([{ from: [lon, lat], to: [lon, lat], color, w }])   人の移動などの、曲がった矢印
 *     { path: [[lon, lat], …], color } なら、太い帯（メガロポリス）
 *   map.setMotion([{ code, lon, lat, e, n }], [{ code, lon, lat, text }])  動く向きの矢印と名前（dodge: true で、重なる名前をずらす）
 */
(function () {
  'use strict';
  const RAD = Math.PI / 180;
  const LAT_TOP = 83.5, LAT_BOTTOM = -76;
  const LAT_WHOLE = -57, LON_MOST = 500;      // 全体の表示で必ず入れる南の端（南アメリカの南端）と、そのとき横に並べる経度の上限
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  /* Patterson 図法。緯線が水平なので緯度を読み取りやすく、左右につなげられる */
  function yOf(lat) {
    const p = lat * RAD, p2 = p * p, p4 = p2 * p2;
    return -p * (1.0148 + p4 * (0.23185 + p2 * (-0.14499 + p2 * 0.02406))) / RAD;
  }
  function latOf(y) {
    let a = -90, b = 90;
    for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (yOf(m) > y) a = m; else b = m; }
    return (a + b) / 2;
  }
  const mod = (v, n) => ((v % n) + n) % n;
  const dye = h => (window.GAL && window.GAL.dye[h]) || h;      // ギャルモードの海と陸の色（gal.js）
  const hex = c => { const h = dye(c); return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); };
  const mix = (a, b, t) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',') + ')';

  function decode(d, q) {
    const out = new Float64Array(d.length);
    let x = d[0], y = d[1];
    out[0] = x / q; out[1] = yOf(y / q);
    for (let i = 2; i < d.length; i += 2) {
      x += d[i]; y += d[i + 1];
      out[i] = x / q; out[i + 1] = yOf(y / q);
    }
    return out;
  }
  function addLine(path, p, rev, move) {
    const n = p.length / 2;
    for (let i = 0; i < n; i++) {
      const j = (rev ? n - 1 - i : i) * 2;
      if (i === 0) { if (move) path.moveTo(p[j], p[j + 1]); } else path.lineTo(p[j], p[j + 1]);
    }
  }

  let world = null;
  function getWorld() {
    if (world) return world;
    const W = window.WORLD, land = new Path2D(), coast = new Path2D(), border = new Path2D();
    const open = new Set(W.open);
    W.land.forEach((d, i) => {
      const p = decode(d, W.q);
      addLine(land, p, false, true); land.closePath();
      if (!open.has(i)) { addLine(coast, p, false, true); coast.closePath(); }
    });
    W.coast.forEach(d => addLine(coast, decode(d, W.q), false, true));
    W.border.forEach(d => addLine(border, decode(d, W.q), false, true));
    /* 陸地の形で切り抜くための、世界を n 個つなげた輪郭 */
    const rows = [1, 2, 3].map(n => {
      const p = new Path2D();
      for (let i = -1; i <= n; i++) p.addPath(land, new DOMMatrix([1, 0, 0, 1, i * 360, 0]));
      return p;
    });
    return (world = { land, coast, border, rows });
  }

  const zoneCache = new WeakMap();
  function getZones(Z) {
    if (zoneCache.has(Z)) return zoneCache.get(Z);
    const arcs = Z.arcs.map(d => decode(d, Z.q)), out = {};
    const codes = Object.keys(Z.rings);
    codes.forEach((c, i) => {
      const fill = new Path2D(), edge = new Path2D();
      Z.rings[c].forEach(ring => {
        ring.forEach((a, j) => addLine(fill, arcs[a < 0 ? ~a : a], a < 0, j === 0));
        fill.closePath();
      });
      Z.sides.forEach((s, k) => {
        if (s[0] && s[1] && (s[0] === i + 1 || s[1] === i + 1)) addLine(edge, arcs[k], false, true);
      });
      out[c] = { fill, edge };
    });
    zoneCache.set(Z, out);
    return out;
  }

  /* 海流（代表的なものの模式図） */
  const CURRENTS = [
    ['黒潮（日本海流）', 1, [[123, 18], [123, 24], [128, 29], [134, 32.3], [141, 34.8], [149, 36]], 2.4, 'start', 8, 14],
    ['北太平洋海流', 1, [[152, 38], [166, 41], [180, 42.5], [196, 44], [210, 45.5], [222, 47]], 2.5, 'center', 0, -9],
    ['北赤道海流', 1, [[238, 15], [215, 13], [190, 12.5], [165, 13], [140, 14]], 2, 'center', 0, -9],
    ['南赤道海流', 1, [[268, -6], [240, -5], [210, -5], [183, -8], [166, -11]], 2, 'center', 0, 15],
    ['東オーストラリア海流', 1, [[153, -14], [156, -22], [155, -30], [152.5, -38]], 1.6, 'start', 8, 4],
    ['ブラジル海流', 1, [[-34, -10], [-37, -18], [-43, -26], [-51, -36]], 1.6, 'start', 8, 6],
    ['メキシコ湾流', 1, [[-79.5, 26], [-77, 31], [-72, 36], [-62, 39.5], [-51, 42]], 2, 'start', 4, 15],
    ['北大西洋海流', 1, [[-47, 43], [-35, 48], [-20, 53], [-8, 59.5], [2, 65], [12, 70]], 1.1, 'end', -8, -4],
    ['アガラス海流', 1, [[41, -14], [38.5, -22], [34, -29], [27, -35.5], [19, -38.5]], 2, 'start', 10, 10],
    ['親潮（千島海流）', 0, [[163, 55], [157, 49], [150, 44.5], [144.5, 40.5]], 1, 'start', 8, 2],
    ['カリフォルニア海流', 0, [[-129, 47], [-127, 39], [-122, 31], [-115, 23]], 1.3, 'end', -8, 8],
    ['ペルー海流（フンボルト海流）', 0, [[-78, -46], [-75.5, -35], [-73, -25], [-78, -14], [-85, -6]], 1.2, 'end', -8, 0],
    ['西オーストラリア海流', 0, [[108, -37], [111, -29], [110, -22], [104, -16]], 1, 'end', -8, 4],
    ['ベンゲラ海流', 0, [[15, -35], [12.5, -27], [9.5, -19], [4, -12]], 1.4, 'end', -8, 4],
    ['カナリア海流', 0, [[-12, 40], [-13, 33], [-18.5, 24], [-22, 15]], 1.6, 'end', -8, 0],
    ['ラブラドル海流', 0, [[-60, 66], [-59, 59.5], [-52, 53], [-49, 46.5]], 1.4, 'start', 8, -4],
    ['フォークランド海流', 0, [[-64, -55], [-59, -49], [-56, -41]], 1, 'start', 8, 6],
    ['西風海流（南極環流）', 0, [[45, -50], [75, -51], [105, -53], [135, -56], [165, -58]], 2, 'center', 0, 16]
  ].map(([name, warm, pts, at, align, dx, dy]) => ({ name, warm, at, align, dx, dy, pts: spline(pts) }));

  function spline(p) {
    const out = [], g = i => p[Math.max(0, Math.min(p.length - 1, i))];
    for (let i = 0; i < p.length - 1; i++) {
      for (let s = 0; s < 10; s++) {
        const t = s / 10, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
        const f = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
        out.push([f(0), yOf(f(1))]);
      }
    }
    const e = p[p.length - 1]; out.push([e[0], yOf(e[1])]);
    return out;
  }

  /* 気圧帯（模式図）。shift は 7月 +1、1月 -1 で南北へ動く */
  const BELTS = [
    { name: '亜寒帯低圧帯', note: '雨', lat: 60, half: 4.5, low: 1 },
    { name: '亜熱帯高圧帯', note: '乾燥', lat: 29, half: 6, low: 0 },
    { name: '赤道低圧帯', note: '雨', lat: 0, half: 7, low: 1, k: 1.5 },
    { name: '亜熱帯高圧帯', note: '乾燥', lat: -29, half: 6, low: 0 },
    { name: '亜寒帯低圧帯', note: '雨', lat: -60, half: 4.5, low: 1 }
  ];
  /* 境界の線を、画面上の点列にしておく */
  function getLines(L) {
    if (zoneCache.has(L)) return zoneCache.get(L);
    const list = L.list.map(l => {
      const p = decode(l.d, L.q), path = new Path2D(); addLine(path, p, false, true);
      let x0 = 1e9, x1 = -1e9; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); }
      return { t: l.t, a: l.a, b: l.b, s: l.s, p, path, x0, x1 };
    });
    zoneCache.set(L, list); return list;
  }

  const LINES = [[0, '赤道'], [23.43, '北回帰線'], [-23.43, '南回帰線'], [66.57, '北極圏'], [-66.57, '南極圏']];

  /* メモリが足りないときなど、ブラウザは描いた絵を捨てることがある。もどったら描き直す。Safari は知らせてくれないので、画面にもどったときにも描き直す */
  const live = new Set(), wake = () => live.forEach(x => { if (x.el.isConnected) x.fn(); else live.delete(x); });
  const keep = (el, canvases, fn) => { live.add({ el, fn }); canvases.forEach(c => c.addEventListener('contextrestored', fn)); };      // 図法の地図・街の模型・立体図でも使う（GeoMap.keep）
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); }); addEventListener('pageshow', e => { if (e.persisted) wake(); });

  class GeoMap {
    constructor(el, opt) {
      this.el = el;
      this.opt = Object.assign({ center: [150, 12], zoom: 1, active: null, tint: .1, interactive: true, slop: 4, muted: '#3a5868', sea: '#0f2d3c' }, opt);
      this.opt.muted = dye(this.opt.muted); this.opt.sea = dye(this.opt.sea); this.mutedRgb = hex(this.opt.muted); this.seaRgb = hex(this.opt.sea);
      this.active = this.opt.active ? new Set(this.opt.active) : null;
      this._zones(opt.zones, opt.colors, opt.clip);
      this.lines = opt.lines ? getLines(opt.lines) : []; this.lineOn = opt.lineActive ? new Set(opt.lineActive) : null; this.lineLit = {};
      if (opt.lines) Object.keys(opt.lines.colors).forEach(t => { this.lineLit[t] = !this.lineOn || this.lineOn.has(t) ? 1 : 0; });
      this.symbols = []; this.motion = []; this.names = []; this.flows = [];
      this.layers = { grid: true, border: false, currents: false, belts: false, motion: false };
      this.season = 1; this.seasonNow = 1; this.markers = [];
      this.world = getWorld();

      el.classList.add('geomap');
      this.base = el.appendChild(document.createElement('canvas'));
      this.line = el.appendChild(document.createElement('canvas'));
      this.over = el.appendChild(document.createElement('canvas'));
      this.pins = el.appendChild(document.createElement('div')); this.pins.className = 'geomap-pins';
      this.tip = el.appendChild(document.createElement('div')); this.tip.className = 'geomap-tip'; this.tip.hidden = true;
      this.b = this.base.getContext('2d'); this.l = this.line.getContext('2d'); this.o = this.over.getContext('2d');
      this.lon = this.opt.center[0]; this.y = yOf(this.opt.center[1]); this.zoom = this.opt.zoom;
      this._tick = this._tick.bind(this);
      keep(el, [this.base, this.line, this.over], () => this._again());
      new ResizeObserver(() => this._resize()).observe(el);
      this._resize();
      if (this.opt.interactive) this._bind();
    }

    /* ---- 公開メソッド ---- */
    setActive(codes) {
      if (this.tip) this.tip.hidden = true;
      this.active = codes && codes.length ? new Set(codes) : null;
      this._kick();
    }
    setZones(zones, colors, clip) { this.active = null; this._zones(zones, colors, clip); this.dirty = true; this._kick(); }
    _zones(zones, colors, clip) {
      this.zones = zones ? getZones(zones) : {}; this.codes = Object.keys(this.zones); this.clip = clip !== false; this.rgb = {}; this.lit = {};
      this.codes.forEach(c => { this.rgb[c] = hex(colors[c]); this.lit[c] = !this.active || this.active.has(c) ? 1 : 0; });
    }
    setColors(colors, seal) { this.seal = !!seal; this.codes.forEach(c => { if (colors[c]) this.rgb[c] = hex(colors[c]); }); this.dirty = true; this._kick(); }
    setFlows(list) { this.flows = list; this._kick(); }
    _again() { if (!this.w) return; if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0; this.dirty = true; this._drawLines(); this._kick(); }
    redraw() { this._kick(); }      // onDraw の絵だけが変わったとき
    setLand(on) { this.land = on; this.dirty = true; this._kick(); }
    setMuted(color) { this.opt.muted = dye(color); this.mutedRgb = hex(color); this.dirty = true; this._kick(); }
    setLines(types) { this.lineOn = types ? new Set(types) : null; this._kick(); }
    showLines(types) { this.lineShown = types ? new Set(types) : null; this._kick(); }
    setSymbols(list) { this.symbols = list; this._kick(); }
    setMotion(arrows, names) { this.motion = arrows; this.names = names; this._kick(); }
    show(layer, on) { this.layers[layer] = on; this.dirty = true; if (layer === 'border') this._drawLines(); this._kick(); }
    setSeason(s) { this.season = s; this._kick(); }
    setMarkers(list) {
      this.markers = list; this.pins.textContent = '';
      list.forEach(m => {
        const b = document.createElement(this.opt.onMarker ? 'button' : 'span');
        b.className = 'pin'; b.style.setProperty('--z', m.color);
        if (this.opt.onMarker) { b.type = 'button'; b.onclick = e => { e.stopPropagation(); this._tap(() => this.opt.onMarker(m.id)); }; }
        const t = document.createElement('span'); t.textContent = m.label; b.append(t);
        this.pins.append(b); m.el = b; m.w = t.offsetWidth;
      });
      this._place();
    }
    view(v) {
      this.tip.hidden = true; this.aimed = !!v;
      const lon = v ? v.lon : this.opt.center[0], lat = v ? v.lat : this.opt.center[1];
      const zoom = v ? v.zoom || 1 : 1, whole = zoom <= 1; this.low = whole && lat < -40;
      this.goal = { lon: this.lon + mod(lon - this.lon + 180, 360) - 180, y: whole && !this.low ? this._north() : yOf(lat), zoom: whole ? this.z0 : zoom, whole };
      this._kick();
    }
    reset() { if (this.aimed && !this.tapping) this.view(null); }
    _tap(f) { this.tapping = true; try { f(); } finally { this.tapping = false; } }
    zoomBy(f) {
      const g = this.goal || this;
      this.goal = { lon: g.lon, y: g.y, zoom: Math.max(this.z0, Math.min(14, g.zoom * f)) };
      this._kick();
    }
    /* 動かせない小さな地図で、押した所の区分・境界線・記号 */
    hitAt(e) {
      const r = this.el.getBoundingClientRect(), p = [e.clientX - r.left, e.clientY - r.top];
      return { code: this.codeAt(this.lon + (p[0] - this.w / 2) / this.k, this.y + (p[1] - this.h / 2) / this.k), line: (this.lineAt(p, 15) || {}).t, sym: this.symbolAt(p, 15) };
    }
    codeAt(lon, y) {
      const x = mod(lon + 180, 360) - 180, c = this.b;
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
      let hit = null;
      if (!this.clip || c.isPointInPath(this.world.rows[0], x, y)) hit = this.codes.find(k => c.isPointInPath(this.zones[k].fill, x, y)) || null;
      c.restore();
      return hit;
    }
    /* 画面の点に近い境界線・記号 */
    lineAt(p, reach) {
      let best = reach || 9, hit = null; const X = this.lon + (p[0] - this.w / 2) / this.k, Y = this.y + (p[1] - this.h / 2) / this.k, far = best / this.k;
      this.lines.forEach(l => {
        if (this.lineShown && !this.lineShown.has(l.t)) return;
        for (let m = -720; m <= 720; m += 360) {
          const x = X - m; if (x < l.x0 - far || x > l.x1 + far) continue;
          for (let i = 0; i < l.p.length - 2; i += 2) {
            const ax = l.p[i], ay = l.p[i + 1], dx = l.p[i + 2] - ax, dy = l.p[i + 3] - ay, q = dx * dx + dy * dy;
            const t = q ? Math.max(0, Math.min(1, ((x - ax) * dx + (Y - ay) * dy) / q)) : 0, d = Math.hypot(ax + t * dx - x, ay + t * dy - Y) * this.k;
            if (d < best) { best = d; hit = l; }
          }
        }
      });
      return hit;
    }
    symbolAt(p, reach) {
      let best = reach || 11, hit = null;
      this.symbols.forEach(s => { const [x, y] = this.toScreen(s.lon, s.lat), d = Math.hypot(x - p[0], y - p[1]) - (s.r || 0); if (d < best) { best = d; hit = s; } });
      return hit;
    }
    toScreen(lon, lat) {
      const x = this.w / 2 + (mod(lon - this.lon + 180, 360) - 180) * this.k;
      return [x, this.h / 2 + (yOf(lat) - this.y) * this.k];
    }

    /* ---- 内部 ---- */
    _resize() {
      const w = this.el.clientWidth, h = this.el.clientHeight;
      if (!w || !h || (w === this.w && h === this.h)) return;
      this.w = w; this.h = h; this.dpr = Math.min(2, window.devicePixelRatio || 1);
      [this.base, this.line, this.over].forEach(c => { c.width = w * this.dpr; c.height = h * this.dpr; });
      const whole = this.zoom <= (this.z0 || 1) + .001, top = yOf(LAT_TOP);
      this.k0 = Math.max(w / 360, h / (yOf(LAT_BOTTOM) - top));
      /* 横長の枠では、横を世界1周分に合わせると北と南が切れる。全体の表示（倍率 z0）では、縦が入るまで縮める */
      this.z0 = Math.min(1, (this.opt.around ? w / 360 : Math.max(w / LON_MOST, h / (yOf(LAT_WHOLE) - top))) / this.k0);
      if (whole) { this.zoom = this.z0; if (!this.low) this.y = this._north(); }
      if (this.goal && this.goal.whole) { this.goal.zoom = this.z0; if (!this.low) this.goal.y = this._north(); }
      this.dirty = true; this._clamp(); this._frame(); this._drawLines();
    }
    _north() { return yOf(LAT_TOP) + this.h / 2 / (this.k0 * this.z0); }      // 全体の表示で、北の端が枠の上にそろう中心
    _clamp() {
      this.k = this.k0 * this.zoom;
      const half = this.h / 2 / this.k, a = yOf(LAT_TOP) + half, b = yOf(LAT_BOTTOM) - half;
      this.y = a > b ? (a + b) / 2 : Math.max(a, Math.min(b, this.y));
    }
    _kick() { if (!this.raf) { this.last = 0; this.raf = requestAnimationFrame(this._tick); } }
    _tick(now) {
      const dt = this.last ? Math.min(60, now - this.last) : 16; this.last = now;
      const instant = calm.matches, ease = instant ? 1 : 1 - Math.exp(-dt / 70);
      let more = false;
      this.codes.forEach(c => {
        const to = !this.active || this.active.has(c) ? 1 : 0, d = to - this.lit[c];
        if (d) { this.lit[c] = Math.abs(d) < .01 ? to : this.lit[c] + d * ease; this.dirty = true; more = true; }
      });
      Object.keys(this.lineLit).forEach(t => {
        const to = !this.lineOn || this.lineOn.has(t) ? 1 : 0, d = to - this.lineLit[t];
        if (d) { this.lineLit[t] = Math.abs(d) < .01 ? to : this.lineLit[t] + d * ease; more = true; }
      });
      if (this.goal) {
        const g = this.goal, e = instant ? 1 : 1 - Math.exp(-dt / 130);
        this.lon += (g.lon - this.lon) * e; this.y += (g.y - this.y) * e;
        this.zoom *= Math.pow(g.zoom / this.zoom, e);
        const before = this.y; this._clamp();
        if (Math.abs(g.lon - this.lon) * this.k < .3 && Math.abs(g.zoom / this.zoom - 1) < .002 &&
            (Math.abs(g.y - this.y) * this.k < .3 || before !== this.y)) { this.zoom = g.zoom; this._clamp(); this.goal = null; }
        this._moved(); more = true;
      }
      const ds = this.season - this.seasonNow;
      if (ds) { this.seasonNow = Math.abs(ds) < .01 ? this.season : this.seasonNow + ds * (instant ? 1 : 1 - Math.exp(-dt / 220)); more = true; }
      if (this.layers.currents && !instant && this.el.offsetParent) more = true;
      this._frame(now);
      this.raf = more ? requestAnimationFrame(this._tick) : 0;
    }
    _frame(now) {
      if (!this.w) return;
      if (this.dirty) { this._drawBase(); this._place(); this.dirty = false; }
      this._drawOver(now || 0);
    }
    _copies() {
      const half = this.w / 2 / this.k, out = [];
      for (let n = Math.floor((this.lon - half + 180) / 360); n <= Math.floor((this.lon + half + 180) / 360); n++) out.push(n * 360);
      return out;
    }
    _at(c, dx) {
      const s = this.k * this.dpr;
      c.setTransform(s, 0, 0, s, (this.w / 2 + (dx - this.lon) * this.k) * this.dpr, (this.h / 2 - this.y * this.k) * this.dpr);
    }
    /* 海岸線は描くのに時間がかかるので、地図が動いている間は消し、止まったら描く */
    _moved() {
      this.dirty = true;
      if (!this.settle) { this.l.setTransform(1, 0, 0, 1, 0, 0); this.l.clearRect(0, 0, this.line.width, this.line.height); }
      clearTimeout(this.settle); this.settle = setTimeout(() => this._drawLines(), 90);
    }
    _drawLines() {
      clearTimeout(this.settle); this.settle = 0; if (!this.w) return;
      const c = this.l, k = this.k; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.line.width, this.line.height); c.lineJoin = 'round';
      this._copies().forEach(dx => {
        this._at(c, dx);
        c.strokeStyle = 'rgba(8,28,39,.55)'; c.lineWidth = Math.min(1, .45 + this.zoom * .12) / k; c.stroke(this.world.coast);
        if (this.layers.border) { c.strokeStyle = 'rgba(8,28,39,.75)'; c.lineWidth = Math.min(1.2, .6 + this.zoom * .1) / k; c.stroke(this.world.border); }
      });
    }
    /* 陸の形での切り抜きに clip() は使わない。Safari ではとても重く（1コマ約280ミリ秒。この描き方なら約30ミリ秒）、スマホやタブレットで、押しても光らないことがあった（2026-12-31）。
     * 先に陸をぬり、その上だけに色を重ね（source-atop）、海はあとから陸の下にしく（destination-over） */
    _drawBase() {
      const c = this.b, k = this.k, copies = this._copies();
      c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, this.w, this.h);
      copies.forEach(dx => { this._at(c, dx); c.fillStyle = this.clip || this.land ? this.opt.muted : this.opt.sea; c.fill(this.world.land); });     // 塗り分けのない所も、陸地だとわかるように
      c.globalCompositeOperation = 'source-atop'; c.lineJoin = 'round';
      copies.forEach(dx => this.codes.forEach(code => {
        /* 選ばれていない区分も、ごくわずかに自分の色を残す */
        c.fillStyle = mix(this.mutedRgb, this.rgb[code], this.opt.tint + (1 - this.opt.tint) * this.lit[code]); this._at(c, dx); c.fill(this.zones[code].fill);
        if (this.seal) { c.strokeStyle = c.fillStyle; c.lineWidth = 1.2 / k; c.stroke(this.zones[code].edge); }
      }));
      if (this.clip && this.opt.edges !== false && this.active) copies.forEach(dx => this.active.forEach(code => {      // edges: false なら、光らせた区分のふちの線を引かない
        if (!this.zones[code]) return;
        this._at(c, dx); c.strokeStyle = 'rgba(255,255,255,' + (.75 * this.lit[code]) + ')'; c.lineWidth = Math.max(.6, Math.min(1.3, k * .42)) / k; c.stroke(this.zones[code].edge);
      }));
      c.globalCompositeOperation = 'destination-over';
      if (!this.clip) [...copies].reverse().forEach(dx => [...this.codes].reverse().forEach(code => {
        /* 海の部分は、海の色に自分の色をうすく混ぜる */
        this._at(c, dx); c.fillStyle = mix(this.seaRgb, this.rgb[code], .06 + .36 * this.lit[code]); c.fill(this.zones[code].fill);
      }));
      c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      if (this.layers.grid) {
        c.strokeStyle = 'rgba(190,220,232,.09)'; c.lineWidth = 1; c.beginPath();
        for (let la = -60; la <= 80; la += 20) { const y = Math.round(this.h / 2 + (yOf(la) - this.y) * k) + .5; c.moveTo(0, y); c.lineTo(this.w, y); }
        for (let lo = Math.ceil((this.lon - this.w / 2 / k) / 30) * 30; lo < this.lon + this.w / 2 / k; lo += 30) {
          const x = Math.round(this.w / 2 + (lo - this.lon) * k) + .5; c.moveTo(x, 0); c.lineTo(x, this.h);
        }
        c.stroke();
      }
      c.fillStyle = this.opt.sea; c.fillRect(0, 0, this.w, this.h); c.globalCompositeOperation = 'source-over';
    }
    /* プレートの境界。二重線＝広がる、三角つき＝狭まる（片側は沈み込み、両側は衝突）、破線＝ずれる */
    _drawEdges(c) {
      if (!this.lines.length) return;
      const k = this.k, copies = this._copies(), all = copies.concat(copies[0] - 360, copies[copies.length - 1] + 360), left = this.lon - this.w / 2 / k, right = this.lon + this.w / 2 / k;
      const big = this.w < 560 ? .8 : 1, col = this.opt.lines.colors, focus = this.lineOn && this.lineOn.size, s = Math.min(1.35, .9 + this.zoom * .08) * big;
      const seen = []; all.forEach(dx => this.lines.forEach(l => { if ((!this.lineShown || this.lineShown.has(l.t)) && l.x1 + dx > left - 3 && l.x0 + dx < right + 3) seen.push([l, dx]); }));
      const order = Object.keys(this.lineLit).sort((a, b) => this.lineLit[a] - this.lineLit[b]);
      c.lineJoin = 'round'; c.lineCap = 'butt';
      order.forEach(t => {
        const lit = this.lineLit[t], g = c.globalAlpha, mine = seen.filter(x => x[0].t === t), w = (focus ? 2 + 1.4 * lit : 2.2) * s;
        const pass = (style, width, dash) => { c.strokeStyle = style; mine.forEach(([l, dx]) => { this._at(c, dx); c.lineWidth = width / k; c.setLineDash(dash ? dash.map(v => v * s / k) : []); c.stroke(l.path); }); c.setLineDash([]); };
        c.globalAlpha = .28 + .72 * lit;
        if (focus && lit > .02) { c.globalAlpha = .3 * lit; pass(col[t], w + 9 * s); c.globalAlpha = .28 + .72 * lit; }
        pass('rgba(8,26,36,.8)', w + 2.6 * s);
        if (t === 'spread') { pass(col[t], w + 2 * s); pass('rgba(8,26,36,.95)', Math.max(1, w - 1)); }
        else pass(col[t], w, t === 'slip' ? [8, 4] : null);
        if (t === 'sub' || t === 'col') {
          c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.fillStyle = col[t]; c.strokeStyle = 'rgba(8,26,36,.8)'; c.lineWidth = 1; c.beginPath();
          const gap = 17 * s, h = 7.5 * s, b = 4.6 * s;
          mine.forEach(([l, dx]) => {
            let left2 = gap / 2, n = 0;
            for (let i = 0; i < l.p.length - 2; i += 2) {
              const ax = this.w / 2 + (l.p[i] + dx - this.lon) * k, ay = this.h / 2 + (l.p[i + 1] - this.y) * k, bx = this.w / 2 + (l.p[i + 2] + dx - this.lon) * k, by = this.h / 2 + (l.p[i + 3] - this.y) * k;
              const L = Math.hypot(bx - ax, by - ay); if (!L) continue; const ux = (bx - ax) / L, uy = (by - ay) / L;
              while (left2 <= L) {
                const x = ax + ux * left2, y = ay + uy * left2, sd = t === 'col' ? (n++ % 2 ? 1 : -1) : l.s;
                if (x > -9 && x < this.w + 9 && y > -9 && y < this.h + 9) { c.moveTo(x - ux * b, y - uy * b); c.lineTo(x + uy * h * sd, y - ux * h * sd); c.lineTo(x + ux * b, y + uy * b); }
                left2 += gap;
              }
              left2 -= L;
            }
          });
          c.stroke(); c.fill();
        }
        c.globalAlpha = g;
      });
      c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    /* 出発地から目的地への、曲がった矢印。drift は、1月と7月で気圧帯と一緒に動く緯度。alpha はうすさ */
    _drawFlows(c) {
      const small = this.w < 560;
      this.flows.forEach(f => {
        if (f.path) {     // 都市が帯のようにつながる所
          c.beginPath(); f.path.forEach(([lo, la], i) => { const [x, y] = this.toScreen(lo, la); if (i) c.lineTo(x, y); else c.moveTo(x, y); });
          c.lineCap = c.lineJoin = 'round'; c.globalAlpha = f.dim ? .3 : .78; c.strokeStyle = f.color || '#fff'; c.lineWidth = Math.max(9, Math.min(34, this.zoom * 3.4)) * (small ? .7 : 1); c.stroke(); c.globalAlpha = 1; return;
        }
        const sl = (f.drift || 0) * this.seasonNow, [x0, y] = this.toScreen(f.from[0], f.from[1] + sl), dx = (mod(f.to[0] - f.from[0] + 180, 360) - 180) * this.k, Y = this.toScreen(f.to[0], f.to[1] + sl)[1]; if (Math.hypot(dx, Y - y) < 6) return;
        /* 地図のはしをまたぐ矢印は、反対側にも続きをかく */
        [-360 * this.k, 0, 360 * this.k].forEach(o => {
        const x = x0 + o, X = x + dx; if (Math.max(x, X) < 0 || Math.min(x, X) > this.w) return;
        const b = f.bend == null ? .22 : f.bend, mx = (x + X) / 2 + (Y - y) * b, my = (y + Y) / 2 - (X - x) * b, w = (f.w || 4) * (small ? .7 : 1), a = Math.atan2(Y - my, X - mx), h = w * 1.5 + 4, ex = X - Math.cos(a) * h * .9, ey = Y - Math.sin(a) * h * .9;
        const go = () => { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mx, my, ex, ey); c.stroke(); };
        const head = () => { c.beginPath(); c.moveTo(X, Y); c.lineTo(X - Math.cos(a - .5) * h * 1.35, Y - Math.sin(a - .5) * h * 1.35); c.lineTo(X - Math.cos(a + .5) * h * 1.35, Y - Math.sin(a + .5) * h * 1.35); c.closePath(); };
        c.globalAlpha = f.dim ? .3 : f.alpha || 1; c.lineCap = 'butt'; c.lineJoin = 'round'; c.strokeStyle = 'rgba(8,26,36,.8)'; c.lineWidth = w + 3.4; go(); head(); c.lineWidth = 3.4; c.stroke();
        c.strokeStyle = c.fillStyle = f.color || '#fff'; c.lineWidth = w; go(); head(); c.fill();
        c.beginPath(); c.arc(x, y, w * .8 + 1, 0, 7); c.fill(); c.globalAlpha = 1;
        });
      });
    }
    _drawMotion(c, text, font) {
      const small = this.w < 560, phone = (small && innerWidth < 760) || innerHeight <= 500, on = code => !this.active || !this.codes.includes(code) || this.active.has(code);
      /* スマホでは、名前や前の数字と重なる速さの数字をはぶく */
      const mine = []; if (phone) { c.font = '700 10.5px ' + font; this.names.forEach(n => { if (n.dodge || (n.zoom && this.zoom * this.w / 1000 < n.zoom) || (n.near && this.zoom < n.near)) return; const at = small && n.small ? n.small : [n.lon, n.lat], [x, y] = this.toScreen(at[0], at[1]), w = c.measureText(n.text).width / 2 + 2; mine.push([x - w, y - 11, x + w, y + 4]); }); }
      this.motion.forEach(m => {
        const [x, y] = this.toScreen(m.lon, m.lat), v = Math.hypot(m.e, m.n); if (x < -60 || x > this.w + 60 || y < 0 || y > this.h || v < .5 || (m.zoom && this.zoom < m.zoom)) return;
        const L = (12 + v * 6.5) * (phone ? .5 : small ? .7 : 1), q = phone ? .68 : 1, ux = m.e / v, uy = -m.n / v, ex = x + ux * L, ey = y + uy * L;
        c.globalAlpha = on(m.code) ? 1 : .22; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey);
        c.strokeStyle = 'rgba(8,26,36,.75)'; c.lineWidth = 7 * q; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 3.4 * q; c.stroke();
        c.beginPath(); c.moveTo(ex + ux * 9 * q, ey + uy * 9 * q); c.lineTo(ex - uy * 7 * q, ey + ux * 7 * q); c.lineTo(ex + uy * 7 * q, ey - ux * 7 * q); c.closePath(); c.fillStyle = '#fff'; c.strokeStyle = 'rgba(8,26,36,.75)'; c.lineWidth = 2; c.stroke(); c.fill();
        c.font = '600 ' + (small ? 9 : 11) + 'px ' + font;
        if (phone) { const tw = c.measureText(v.toFixed(0) + 'cm').width, tx = x - ux * 6, ty = y - uy * 6 + (uy > 0 ? -5 : 13), b = [ux > 0 ? tx - tw : tx, ty - 9, ux > 0 ? tx : tx + tw, ty + 2]; if (mine.some(u => b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1])) return; mine.push(b); }
        text(v.toFixed(0) + 'cm', x - ux * 6, y - uy * 6 + (uy > 0 ? -5 : 13), '#fff', ux > 0 ? 'end' : 'start');
      });
      const used = this.markers.filter(m => m.el && !m.el.hidden && m.box).map(m => m.box).concat(this.opt.avoid ? this.opt.avoid() : []), late = [];
      this.names.forEach(n => {
        if (n.dodge) return this._drawDodge(c, text, font, n, used, small, late);
        const at = small && n.small ? n.small : [n.lon, n.lat], [x, y] = this.toScreen(at[0], at[1] + (n.drift || 0) * this.seasonNow); if ((n.zoom && this.zoom * this.w / 1000 < n.zoom) || (n.near && this.zoom < n.near)) return;
        c.globalAlpha = on(n.code) ? n.alpha || 1 : .3; c.font = (n.alpha ? '600 ' : '700 ') + (small ? 10.5 : n.zoom || n.near ? 12.5 : 14) + 'px ' + font; text(n.text, x, y, n.color || '#fff', 'center');
      });
      late.forEach(f => f());
      c.globalAlpha = 1;
    }
    /* 重なる札は、空いている所へずらして線で結ぶ */
    _drawDodge(c, text, font, n, used, small, late) {
      const [x, y] = this.toScreen(n.lon, n.lat); if (x < 0 || x > this.w || y < 0 || y > this.h) return;
      c.font = '700 ' + (small ? 10.5 : 13.5) + 'px ' + font;
      const w = c.measureText(n.text).width / 2 + 5, h = small ? 8 : 10, fit = v => Math.max(w + 2, Math.min(this.w - w - 2, v));
      const at = [[0, 0]]; [1.9, 3.8, 5.7].forEach(d => at.push([0, -d * h], [0, d * h], [w + 16, -d * h * .5], [w + 16, d * h * .5], [-w - 16, -d * h * .5], [-w - 16, d * h * .5]));
      let b = null;
      for (const [dx, dy] of at) {
        const cx = fit(x + dx), cy = y + dy, q = [cx - w, cy - h, cx + w, cy + h, cx, cy];
        if (q[1] < 0 || q[3] > this.h || used.some(u => q[0] < u[2] && q[2] > u[0] && q[1] < u[3] && q[3] > u[1])) continue;
        b = q; break;
      }
      if (!b) return; used.push(b); c.globalAlpha = 1;
      const px = Math.max(b[0], Math.min(b[2], x)), py = Math.max(b[1], Math.min(b[3], y));
      if (Math.hypot(px - x, py - y) > 3) {
        c.beginPath(); c.moveTo(x, y); c.lineTo(px, py); c.strokeStyle = 'rgba(8,26,36,.8)'; c.lineWidth = 4; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.stroke();
        c.beginPath(); c.arc(x, y, 3, 0, 7); c.fillStyle = '#fff'; c.fill();
      }
      late.push(() => text(n.text, b[4], b[5] + (small ? 4 : 5), '#fff', 'center'));      // 線が文字にかからないよう、文字はあとで描く
    }
    _drawSymbols(c, text, font) {
      const r = (this.w < 560 ? 4.4 : 5.4) * Math.min(1.5, .9 + this.zoom * .1);
      const pts = this.symbols.map(s => [s, ...this.toScreen(s.lon, s.lat)]).filter(q => { const m = Math.max(9, q[0].r || 0); return q[1] > -m && q[1] < this.w + m && q[2] > -m && q[2] < this.h + m; });
      pts.forEach(([s, x, y]) => {
        c.beginPath();
        if (s.r) {
          c.arc(x, y, s.r, 0, 7); c.globalAlpha = s.dim ? .3 : .74; c.fillStyle = s.color; c.fill(); c.globalAlpha = s.dim ? .4 : 1; c.lineWidth = 1.4; c.strokeStyle = 'rgba(8,26,36,.9)'; c.stroke(); c.globalAlpha = 1; return;
        }
        if (s.shape === 'tri') { c.moveTo(x, y - r * 1.25); c.lineTo(x + r * 1.15, y + r * .8); c.lineTo(x - r * 1.15, y + r * .8); c.closePath(); }
        else if (s.shape === 'box') c.rect(x - r * .9, y - r * .9, r * 1.8, r * 1.8);
        else if (s.shape === 'dia') { c.moveTo(x, y - r * 1.25); c.lineTo(x + r * 1.25, y); c.lineTo(x, y + r * 1.25); c.lineTo(x - r * 1.25, y); c.closePath(); }
        else c.arc(x, y, r * (s.size || 1), 0, 7);
        c.lineJoin = 'round'; c.strokeStyle = 'rgba(8,26,36,.9)'; c.lineWidth = 4; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 1.8; c.stroke(); c.fillStyle = s.color; c.fill();
      });
      if (this.zoom < 2.6) return;
      c.font = '600 11px ' + font; const used = pts.map(q => [q[1] - 8, q[2] - 8, q[1] + 8, q[2] + 8]);
      pts.forEach(([s, x, y]) => {
        if (s.quiet) return;
        const w = c.measureText(s.name).width, b = [x + 9, y - 8, x + 13 + w, y + 8];
        if (used.some((u, i) => pts[i] && pts[i][0] === s ? false : b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1])) return;
        used.push(b); text(s.name, x + 11, y + 4, '#fff');
      });
    }
    _drawOver(now) {
      const c = this.o, k = this.k;
      c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.clearRect(0, 0, this.w, this.h);
      const Y = lat => this.h / 2 + (yOf(lat) - this.y) * k;
      const font = getComputedStyle(this.el).fontFamily, small = this.w < 560;
      const text = (s, x, y, color, align) => {
        c.textAlign = align || 'start'; c.lineWidth = 3.5; c.lineJoin = 'round';
        c.strokeStyle = 'rgba(9,31,42,.85)'; c.strokeText(s, x, y); c.fillStyle = color; c.fillText(s, x, y);
      };
      this._drawEdges(c);
      if (this.opt.onDraw) { c.save(); this.opt.onDraw(c, this); c.restore(); }
      if (this.flows.length) this._drawFlows(c);
      /* 世界1周分より広く見えているときは、両端のくり返しの部分を暗くする */
      const side = Math.max(0, (this.w - 360 * k) / 2);
      if (side > 1) [[0, 1], [this.w, -1]].forEach(([x, d]) => {
        const g = c.createLinearGradient(x, 0, x + d * (side + 10), 0), sea = this.seaRgb.join(','), t = Math.max(0, 1 - 26 / (side + 10));
        g.addColorStop(0, `rgba(${sea},.72)`); g.addColorStop(t, `rgba(${sea},.72)`); g.addColorStop(1, `rgba(${sea},0)`);
        c.fillStyle = g; c.fillRect(d > 0 ? 0 : this.w - side - 10, 0, side + 10, this.h);
      });
      if (this.layers.belts) {
        c.font = '600 ' + (small ? 10 : 12) + 'px ' + font;
        BELTS.forEach(b => {
          const m = b.lat + this.seasonNow * 6 * (b.k || 1), y0 = Y(m + b.half), y1 = Y(m - b.half);
          c.fillStyle = b.low ? 'rgba(96,190,255,.30)' : 'rgba(255,196,84,.32)'; c.fillRect(0, y0, this.w, y1 - y0);
          c.fillStyle = b.low ? 'rgba(150,215,255,.8)' : 'rgba(255,214,130,.85)';
          c.fillRect(0, y0, this.w, 1); c.fillRect(0, y1 - 1, this.w, 1);
          text(b.name + '（' + b.note + '）', this.w / 2, (y0 + y1) / 2 + 4, '#fff', 'center');
        });
      }
      if (this.layers.grid) {
        c.font = '500 ' + (small ? 9 : 11) + 'px ' + font;
        LINES.forEach(([la, name]) => {
          const y = Math.round(Y(la)) + .5; if (y < 0 || y > this.h) return;
          c.strokeStyle = la ? 'rgba(255,255,255,.34)' : 'rgba(255,255,255,.62)'; c.lineWidth = 1;
          c.setLineDash(la ? [5, 5] : []); c.beginPath(); c.moveTo(0, y); c.lineTo(this.w, y); c.stroke(); c.setLineDash([]);
          if (!this.layers.belts) text(name, 10, y - 5, 'rgba(255,255,255,.85)');
        });
      }
      if (this.layers.currents) {
        const copies = this._copies(), off = calm.matches ? 0 : -(now / 38) % 15;
        c.lineCap = 'round'; c.font = '600 ' + (small ? 9 : 11) + 'px ' + font;
        const labels = [];
        const lines = () => copies.concat(copies[0] - 360, copies[copies.length - 1] + 360).forEach(dx => CURRENTS.forEach(cu => {
          const p = cu.pts.map(q => [this.w / 2 + (q[0] + dx - this.lon) * k, this.h / 2 + (q[1] - this.y) * k]);
          if (p.every(q => q[0] < -30 || q[0] > this.w + 30)) return;
          const col = cu.warm ? '#ff8f78' : '#7fd4ff', n = p.length;
          c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]));
          c.strokeStyle = 'rgba(9,31,42,.55)'; c.lineWidth = 6; c.stroke();
          c.strokeStyle = col; c.lineWidth = 2.6; c.setLineDash([9, 6]); c.lineDashOffset = off; c.stroke(); c.setLineDash([]);
          const a = Math.atan2(p[n - 1][1] - p[n - 3][1], p[n - 1][0] - p[n - 3][0]), [ex, ey] = p[n - 1];
          c.beginPath(); c.moveTo(ex + 9 * Math.cos(a), ey + 9 * Math.sin(a));
          c.lineTo(ex + 7 * Math.cos(a + 2.2), ey + 7 * Math.sin(a + 2.2)); c.lineTo(ex + 7 * Math.cos(a - 2.2), ey + 7 * Math.sin(a - 2.2));
          c.closePath(); c.fillStyle = col; c.fill();
          const m = p[Math.round(cu.at * 10)];
          if (m[0] >= side && m[0] <= this.w - side) labels.push([small && this.zoom < 1.8 ? '' : cu.name, m[0] + cu.dx, m[1] + cu.dy, cu.warm ? '#ffc3b5' : '#c0eaff', cu.align]);
        }));
        if (side > 1) {
          c.save(); c.globalAlpha = .3; c.beginPath(); c.rect(0, 0, side, this.h); c.rect(this.w - side, 0, side, this.h); c.clip(); lines(); c.restore(); labels.length = 0;
          c.save(); c.beginPath(); c.rect(side, 0, this.w - 2 * side, this.h); c.clip(); lines(); c.restore();
        } else lines();
        if (!this.opt.plainCurrents) {
          /* 名前どうしが重なるとき、枠の下にはみ出すときは、上か下へずらす */
          const used = [], H = small ? 11 : 14;
          labels.forEach(l => {
            if (!l[0]) return;
            const w = c.measureText(l[0]).width, x = l[4] === 'center' ? l[1] - w / 2 : l[4] === 'end' || l[4] === 'right' ? l[1] - w : l[1];
            const d = [0, H, -H, 2 * H, -2 * H].find(v => { const y = l[2] + v; return y > H && y < this.h - 5 && !used.some(u => x < u[2] && x + w > u[0] && y - H < u[3] && y > u[1]); });
            if (d === undefined) return; const y = l[2] + d; used.push([x, y - H, x + w, y]); text(l[0], l[1], y, l[3], l[4]);
          });
        }      // plainCurrents: true なら、海流の名前を出さない
      }
      if (this.symbols.length) this._drawSymbols(c, text, font);
      if (this.layers.motion) this._drawMotion(c, text, font);
    }
    _place() {
      /* 地名は右、だめなら左に置く。どちらもほかの点や地名と重なるなら、指したときだけ出す */
      const seen = this.markers.filter(m => {
        if (!m.el) return false;
        [m.x, m.y] = this.toScreen(m.lon, m.lat);
        m.el.hidden = m.x < 4 || m.x > this.w - 4 || m.y < 4 || m.y > this.h - 4;
        m.el.style.transform = 'translate(' + m.x + 'px,' + m.y + 'px)';
        return !m.el.hidden;
      });
      GeoMap.tags(seen, this.w, this.h, this.opt.four).forEach((t, i) => {
        const m = seen[i]; ['left', 'up', 'down'].forEach(s => m.el.classList.toggle(s, !!t && t.side === s)); m.el.classList.toggle('quiet', !t); m.box = t ? t.box : [m.x - 8, m.y - 8, m.x + 8, m.y + 8];
      });
      if (this.opt.onPlace) this.opt.onPlace();
    }
    /* 点（x, y）と名前の幅（w）から、名前を置く向きを決める。右、左の順にためし、four なら上と下にも置く。どこにも置けなければ null */
    static tags(pts, W, H, four) {
      const used = pts.map(m => ({ m, b: [m.x - 8, m.y - 8, m.x + 8, m.y + 8] }));
      return pts.map(m => {
        const free = b => b[0] > 2 && b[2] < W - 2 && !used.some(u => u.m !== m && b[0] < u.b[2] && b[2] > u.b[0] && b[1] < u.b[3] && b[3] > u.b[1]);
        const at = [['right', [m.x, m.y - 10, m.x + m.w + 10, m.y + 10]], ['left', [m.x - m.w - 10, m.y - 10, m.x, m.y + 10]]];
        if (four) at.push(['up', [m.x - m.w / 2 - 2, m.y - 28, m.x + m.w / 2 + 2, m.y - 8]], ['down', [m.x - m.w / 2 - 2, m.y + 8, m.x + m.w / 2 + 2, m.y + 28]]);
        const hit = at.find(([s, b]) => free(b) && (s !== 'up' || b[1] > 2) && (s !== 'down' || b[3] < H - 2)); if (!hit) return null;
        used.push({ m, b: hit[1] }); return { side: hit[0], box: hit[1] };
      });
    }
    _bind() {
      const el = this.el, pts = new Map(); let moved = 0, pinch = 0;
      const pos = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      const geo = p => [this.lon + (p[0] - this.w / 2) / this.k, this.y + (p[1] - this.h / 2) / this.k];
      const zoomAt = (p, f) => {
        const g = geo(p); this.goal = null;
        this.zoom = Math.max(this.z0, Math.min(14, this.zoom * f)); this.k = this.k0 * this.zoom;
        this.lon = g[0] - (p[0] - this.w / 2) / this.k; this.y = g[1] - (p[1] - this.h / 2) / this.k;
        this._clamp(); this._moved(); this._kick();
      };
      el.addEventListener('pointerdown', e => {
        if (e.button || e.target.closest('.pin, .map-ui')) return;
        pts.set(e.pointerId, pos(e)); moved = pts.size > 1 ? 99 : 0; this.goal = null;
        el.setPointerCapture(e.pointerId);
      });
      el.addEventListener('pointermove', e => {
        const p = pos(e), old = pts.get(e.pointerId);
        if (old) {
          if (pts.size === 2) {
            pts.set(e.pointerId, p);
            const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
            if (pinch) zoomAt([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d / pinch);
            pinch = d; return;
          }
          moved += Math.abs(p[0] - old[0]) + Math.abs(p[1] - old[1]);
          if (moved > this.opt.slop) {
            el.classList.add('dragging'); this.tip.hidden = true;
            this.lon -= (p[0] - old[0]) / this.k; this.y -= (p[1] - old[1]) / this.k;
            this._clamp(); this._moved(); this._kick();
          }
          pts.set(e.pointerId, p); return;
        }
        if (e.pointerType === 'touch' || !this.opt.tooltip) return;
        if (e.target.closest('.map-ui')) { this.tip.hidden = true; return; }
        this._hover(p, geo(p));
      });
      const up = e => {
        if (!pts.has(e.pointerId)) return;
        const p = pts.get(e.pointerId); pts.delete(e.pointerId); pinch = 0; el.classList.remove('dragging');
        if (e.type === 'pointerup' && moved <= this.opt.slop && this.opt.onPick) {
          const touch = e.pointerType === 'touch', g = geo(p);
          const sym = this.symbolAt(p, touch ? 18 : 11);
          if (sym) { if (this.opt.onSymbol) { this.tip.hidden = true; this._tap(() => this.opt.onSymbol(sym)); } else this._hover(p, g, touch); return; }
          this._tap(() => this.opt.onPick(this.codeAt(g[0], g[1]), [mod(g[0] + 180, 360) - 180, latOf(g[1])], this.lineAt(p, touch ? 15 : 9)));
        }
      };
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
      el.addEventListener('pointerleave', () => { this.tip.hidden = true; });
      /* ページのスクロールを奪わないよう、拡大は Ctrl / ⌘ + ホイールとトラックパッドのピンチだけ */
      el.addEventListener('wheel', e => {
        if (!e.ctrlKey && !e.metaKey) return;
        e.preventDefault(); zoomAt(pos(e), Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * .012));
      }, { passive: false });
      el.addEventListener('dblclick', e => { if (!e.target.closest('.pin, .map-ui')) zoomAt(pos(e), 1.8); });
      el.tabIndex = 0;
      el.addEventListener('keydown', e => {
        if (e.target !== el) return;
        const s = 40 / this.k, mv = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
        if (mv) { e.preventDefault(); this.goal = null; this.lon += mv[0]; this.y += mv[1]; this._clamp(); this._moved(); this._kick(); }
        if (e.key === '+' || e.key === ';') this.zoomBy(1.5);
        if (e.key === '-') this.zoomBy(1 / 1.5);
      });
    }
    _hover(p, g, touch) {
      const code = this.codeAt(g[0], g[1]), sym = this.symbolAt(p, touch ? 18 : 11), line = sym ? null : this.lineAt(p);
      this.el.classList.toggle('on-land', !!code || !!line || (!!sym && !!this.opt.onSymbol));
      const html = sym ? '<b>' + sym.name + '</b>' + (sym.info ? '<small>' + sym.info + '</small>' : '') : (code || line) && this.opt.tooltip && this.opt.tooltip(code, [mod(g[0] + 180, 360) - 180, latOf(g[1])], line);
      this.tip.hidden = !html; if (!html) return;
      this.tip.innerHTML = html;
      const w = this.tip.offsetWidth, x = p[0] + 16 + w > this.w ? p[0] - 14 - w : p[0] + 16;
      this.tip.style.transform = 'translate(' + x + 'px,' + Math.max(4, Math.min(this.h - this.tip.offsetHeight - 4, p[1] + 14)) + 'px)';
    }
  }
  GeoMap.yOf = yOf;
  GeoMap.keep = keep;
  window.GeoMap = GeoMap;
})();
