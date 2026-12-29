/* DayMap — 昼と夜、時刻の帯、日付変更線を重ねた世界地図（地図と時差のページ）。地図そのものは geomap.js
 *
 *   const d = new DayMap(要素, {
 *     t: 1260,            // 日本の時刻（分。21時なら 1260）
 *     season: 3,          // 3 春分・秋分 / 6 夏至 / 12 冬至
 *     hours: true,        // 15度ごとの帯と、いちばん上の時刻
 *     line: true,         // 日付変更線
 *     dates: true,        // 日付変更線の両側の日付
 *     sun: true,          // 太陽が真上にある所の印
 *     geo: { … }          // geomap.js の設定（動かせるか、押したときの動きなど）
 *   });
 *   d.time(1260)  d.setSeason(6)  d.show('line', false)
 *   d.meridians([{ lon: 135, color, text }])   標準時の経線
 *   d.gold(['CN'])                             金色にする国。[] で元にもどす
 *   d.map                                      GeoMap の本体
 *   DayMap.sun(t, season)                      太陽が真上にある所 [経度, 緯度]
 *   DayMap.height([経度, 緯度], t, season)     太陽の高さの sin。0より小さければ夜
 * 明かりは大都市の場所（cities.js）。太陽の位置は、時刻と季節だけから計算した目安（均時差は入れていない） */
(function () {
  'use strict';
  const RAD = Math.PI / 180, { sin, cos, max, min, floor, ceil } = Math, LAND = '#8faeb3', GOLD = '#f2c14e', TILT = { 3: 0, 6: 23.4, 12: -23.4 }, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const mod = (v, n) => ((v % n) + n) % n, near = d => mod(d + 180, 360) - 180;
  const sunLon = t => near(180 - (t - 540) / 4), high = (lon, lat, sl, tilt) => sin(lat * RAD) * sin(tilt * RAD) + cos(lat * RAD) * cos(tilt * RAD) * cos((lon - sl) * RAD);
  const clock = t => `${floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;

  class DayMap {
    constructor(el, o) {
      this.o = Object.assign({ t: 1260, season: 3, hours: true, line: true, dates: true, sun: true }, o); this.t = this.o.t; this.tilt = TILT[this.o.season]; this.mer = [];
      this.colors = Object.fromEntries(Object.keys(window.COUNTRIES.rings).map(k => [k, LAND])); this.pic = document.createElement('canvas');
      this.map = new GeoMap(el, Object.assign({ zones: window.COUNTRIES, colors: this.colors, center: [10, 12], onDraw: (c, m) => this.draw(c, m) }, this.o.geo)); this.map.show('grid', false);
    }
    time(t) { this.t = t; this.map.redraw(); }
    show(k, on) { this.o[k] = on; this.map.redraw(); }
    meridians(L) { this.mer = L; this.map.redraw(); }
    gold(codes) { this.map.setColors(Object.assign({}, this.colors, Object.fromEntries(codes.map(k => [k, GOLD])))); }
    setSeason(s) {
      const a = this.tilt, b = TILT[s], t0 = performance.now(); this.o.season = s; cancelAnimationFrame(this.turn);
      const go = now => { const k = calm.matches ? 1 : min(1, (now - t0) / 700); this.tilt = a + (b - a) * (1 - Math.pow(1 - k, 3)); this.map.redraw(); if (k < 1) this.turn = requestAnimationFrame(go); }; go(calm.matches ? 1e9 : t0);
    }

    draw(c, m) {
      const w = m.w, h = m.h, k = m.k, small = w < 560, sl = sunLon(this.t), left = m.lon - w / 2 / k, right = m.lon + w / 2 / k, X = lon => w / 2 + (lon - m.lon) * k, Y = lat => h / 2 + (GeoMap.yOf(lat) - m.y) * k;
      const copies = (lon, fn) => { for (let x = lon + ceil((left - 12 - lon) / 360) * 360; x < right + 12; x += 360) fn(X(x)); };
      if (this.o.hours) for (let n = floor(left / 15); n <= ceil(right / 15); n++) if (mod(n, 2)) { c.fillStyle = 'rgba(255,255,255,.075)'; c.fillRect(X(n * 15 - 7.5), 0, 15 * k, h); }
      /* 夜の部分を小さな絵にかいて、ひきのばす。うす明かりの所はぼける */
      const cell = 6, W = ceil(w / cell), H = ceil(h / cell), p = this.pic; if (p.width !== W || p.height !== H) { p.width = W; p.height = H; }
      const q = p.getContext('2d'), img = q.createImageData(W, H), sd = sin(this.tilt * RAD), cd = cos(this.tilt * RAD), ch = Array.from({ length: W }, (_, i) => cos((m.lon + (i * cell + cell / 2 - w / 2) / k - sl) * RAD));
      const lats = this.key === [m.y, k, h].join() ? this.lats : (this.key = [m.y, k, h].join(), this.lats = Array.from({ length: H }, (_, j) => { const y = m.y + (j * cell + cell / 2 - h / 2) / k; let a = -90, b = 90; for (let i = 0; i < 24; i++) { const v = (a + b) / 2; if (GeoMap.yOf(v) > y) a = v; else b = v; } return (a + b) / 2 * RAD; }));
      for (let j = 0, i4 = 0; j < H; j++) { const A = sin(lats[j]) * sd, B = cos(lats[j]) * cd; for (let i = 0; i < W; i++, i4 += 4) { const s = A + B * ch[i], n = max(0, min(1, (.06 - s) / .26)), e = n * n * (3 - 2 * n); if (e > .01) { img.data[i4] = 3; img.data[i4 + 1] = 9; img.data[i4 + 2] = 24; img.data[i4 + 3] = 196 * e; } else { img.data[i4] = 255; img.data[i4 + 1] = 240; img.data[i4 + 2] = 190; img.data[i4 + 3] = 46 * max(0, s); } } }
      q.putImageData(img, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(p, 0, 0, W * cell, H * cell);
      const font = getComputedStyle(m.el).fontFamily, text = (s, x, y, col, al) => { c.textAlign = al || 'center'; c.lineJoin = 'round'; c.lineWidth = 3.5; c.strokeStyle = 'rgba(6,18,30,.88)'; c.strokeText(s, x, y); c.fillStyle = col || '#fff'; c.fillText(s, x, y); };

      if (this.o.hours) {
        c.font = `600 ${small ? 10.5 : 12}px ${font}`; const every = k * 15 < 21 ? 3 : k * 15 < 34 ? 2 : 1, T = floor(this.t / 30) * 30;
        for (let n = floor(left / 15); n <= ceil(right / 15); n++) {
          if (mod(n - 9, every)) continue; const t = mod(T + (n - 9) * 60, 1440); text(T % 60 && every === 1 && k * 15 < 42 ? floor(t / 60) + '半' : T % 60 ? clock(t) : floor(t / 60) + '時', X(n * 15), small ? 13 : 17, 'rgba(255,255,255,.92)');
        }
      }
      /* 夜の町の明かり */
      (window.CITIES ? window.CITIES.list : []).forEach(x => { const s = high(x.lo, x.la, sl, this.tilt), a = max(0, min(1, (-.02 - s) / .12)); if (!a) return; const r = (small ? .7 : 1) * (1 + Math.sqrt(x.v[10] || 5) * .3) * min(1.6, m.zoom); copies(x.lo, X0 => { const y = Y(x.la); c.globalAlpha = .26 * a; c.fillStyle = '#ffbf4d'; c.beginPath(); c.arc(X0, y, r * 2.7, 0, 7); c.fill(); c.globalAlpha = a; c.fillStyle = '#ffe9b0'; c.beginPath(); c.arc(X0, y, r, 0, 7); c.fill(); }); }); c.globalAlpha = 1;
      if (this.o.sun) copies(sl, x => { const y = Y(this.tilt), r = small ? 6 : 9, g = c.createRadialGradient(x, y, r, x, y, r * 4.5); g.addColorStop(0, 'rgba(255,222,120,.75)'); g.addColorStop(1, 'rgba(255,222,120,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 4.5, 0, 7); c.fill(); c.fillStyle = '#ffe27a'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); });

      if (this.o.line) copies(180, x => {
        const o = x - X(180), L = window.MAPS.dateline; [['rgba(6,18,30,.75)', 5], ['#ff9fb6', 2.4]].forEach(([s, v]) => { c.beginPath(); L.forEach(([lo, la], i) => i ? c.lineTo(X(lo) + o, Y(la)) : c.moveTo(X(lo) + o, Y(la))); c.lineJoin = 'round'; c.strokeStyle = s; c.lineWidth = v; c.stroke(); });
        if (small && m.zoom < 1.3) return;      // せまい画面の世界全体では、都市の名前と重なるので字を出さない
        c.font = `600 ${small ? 10.5 : 13}px ${font}`; const y = Y(-24); text('日付変更線', x - (small ? 6 : 10), Y(8), '#ffc4d2', 'end'); if (!this.o.dates) return;
        const d = v => 10 + floor((this.t + v * 60) / 1440) + '日'; c.font = `600 ${small ? 13 : 17}px ${font}`; text(d(3), x - (small ? 8 : 14), y, '#fff', 'end'); text(d(-21), x + (small ? 14 : 26) + 7 * k, y, '#fff', 'start');
      });
      this.mer.forEach(v => copies(v.lon, x => { c.setLineDash([]); [['rgba(6,18,30,.7)', 5], [v.color, 2.4]].forEach(([s, z]) => { c.beginPath(); c.moveTo(x, small ? 18 : 24); c.lineTo(x, h); c.strokeStyle = s; c.lineWidth = z; c.stroke(); }); c.font = `600 ${small ? 11 : 13}px ${font}`; const tw = c.measureText(v.text).width / 2 + 4; text(v.text, max(tw, min(w - tw, x)), small ? 30 : 39, v.color); }));
    }
  }
  DayMap.sun = (t, season) => [sunLon(t), TILT[season]]; DayMap.height = ([lon, lat], t, season) => high(lon, lat, sunLon(t), TILT[season]); DayMap.GOLD = GOLD;
  window.DayMap = DayMap;
})();
