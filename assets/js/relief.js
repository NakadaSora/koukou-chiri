/* Relief — 起伏のある土地を、ななめ上から見た立体図と、真上から見た地形図で描く部品
 *
 *   const r = new Relief(要素, {
 *     scene: window.RELIEF_SCENES.river(),   // 土地の形（terrain-scenes.js が計算して作る）
 *     colors: { fan: '#eda21c', ... },       // 光らせるときの色
 *     onPick(code) {},                       // 押した地形（何もない所なら null）
 *     tooltip(code) { return html },         // 指したときの説明
 *     onLabel(code) {}                       // 名前の札を押したとき
 *   });
 *   r.setScene(scene, { level, active, map, contour })   図を入れかえる
 *   r.setActive(['fan'])         選んだ地形だけ光らせる。null で全部
 *   r.setLabels([{ code, text, x, y, side }])   名前の札
 *   r.setLevel(0.5)              水位・氷の量などを 0〜1 で動かす
 *   r.setMap(true)               真上から見た地形図にする
 *   r.setContour(true)           等高線を引く
 *
 * 座標は、横 0〜210（左→右）、奥行き 0〜100（手前→奥）、高さは同じ目盛り。海面が 0。
 * 外部の部品や WebGL は使わず、画素を1つずつ計算して塗る。
 */
(function () {
  'use strict';
  const W0 = 210, D0 = 100, TILT = 40 * Math.PI / 180, FLAT = Math.PI / 2;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const LIGHT = (() => { const v = [-.62, -.30, .72], l = Math.hypot(...v); return v.map(x => x / l); })();
  const FOG = [214, 229, 236];

  class Relief {
    constructor(el, opt) {
      this.el = el; this.opt = Object.assign({ interactive: true, detail: 2 }, opt);
      el.classList.add('relief');
      this.box = el.appendChild(document.createElement('div')); this.box.className = 'relief-in';
      this.cv = [0, 1].map(() => this.box.appendChild(document.createElement('canvas'))); this.front = 0;
      this.tags = this.box.appendChild(document.createElement('div')); this.tags.className = 'relief-tags';
      this.tip = el.appendChild(document.createElement('div')); this.tip.className = 'geomap-tip'; this.tip.hidden = true;
      this.level = this.opt.level || 0; this.mapT = this.opt.map ? 1 : 0; this.contour = !!this.opt.contour; this.labels = [];
      this.active = this.opt.active && this.opt.active.length ? new Set(this.opt.active) : null;
      this._scene(this.opt.scene);
      new ResizeObserver(() => { const w = this.box.clientWidth; if (w && w !== this.w) this._draw(); }).observe(this.box); if (window.GeoMap) window.GeoMap.keep(el, this.cv, () => { if (this.box.clientWidth) this._draw(); });
      this._draw();
      if (this.opt.interactive) this._bind();
    }

    /* ---- 公開メソッド ---- */
    setScene(scene, o) {
      o = o || {}; this._scene(scene); this.level = o.level || 0; this.active = o.active && o.active.length ? new Set(o.active) : null; if (o.map != null) this.mapT = o.map ? 1 : 0; if (o.contour != null) this.contour = o.contour;
      if (o.colors) this.opt.colors = o.colors; this.tip.hidden = true; this.labels = []; this.tags.textContent = ''; this._draw(true);
    }
    setActive(codes) { this.active = codes && codes.length ? new Set(codes) : null; this.tip.hidden = true; this._draw(true); }
    setLevel(t, done) { this.level = t; if (done) this._draw(); else this._quick(); }
    setContour(on) { this.contour = on; this._draw(true); }
    /* 真上と、ななめ上のあいだを動かす */
    setMap(on, now) {
      this.tip.hidden = true;
      const from = this.mapT, to = on ? 1 : 0; if (from === to) return;
      if (now || calm.matches || !this.w) { this.mapT = to; this._draw(); return; }
      const t0 = performance.now(), run = ++this.run || (this.run = 1);
      const step = now2 => {
        if (run !== this.run) return;
        const k = Math.min(1, (now2 - t0) / 750), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        this.mapT = from + (to - from) * e;
        if (k < 1) { this._paint(this.cv[this.front], .75); this._place(); requestAnimationFrame(step); } else this._draw();
      };
      requestAnimationFrame(step);
    }
    /* 水位などを、なめらかに動かす。time は 0 から 1 までにかける時間（ミリ秒） */
    glide(to, tick, time) {
      clearTimeout(this.late); cancelAnimationFrame(this.raf); this.raf = 0;      // 前の描き直しが残っていると、途中で止められてしまう
      if (calm.matches) { this.setLevel(to, true); if (tick) tick(to); return; }
      const from = this.level, t0 = performance.now(), run = ++this.run || (this.run = 1), ms = time ? time * Math.abs(to - from) : 500 + 900 * Math.abs(to - from);
      const step = n => {
        if (run !== this.run) return;
        const k = Math.max(0, Math.min(1, (n - t0) / ms)); this.level = from + (to - from) * (k * k * (3 - 2 * k)); if (tick) tick(this.level);
        if (k < 1) { this._paint(this.cv[this.front], 1); this._place(); requestAnimationFrame(step); } else this._draw();
      };
      requestAnimationFrame(step);
    }
    setLabels(list) {
      this.labels = list; this.tags.textContent = '';
      list.forEach(m => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'rl' + (m.side ? ' ' + m.side : ''); b.dataset.code = m.code;
        b.style.setProperty('--z', this.opt.colors[m.code]);
        const s = document.createElement('span'); s.className = 'key'; s.textContent = m.text; b.append(document.createElement('i'), s);
        b.onclick = e => { e.stopPropagation(); if (this.opt.onLabel) this.opt.onLabel(m.code); };
        this.tags.append(b); m.el = b;
      });
      this._place();
    }
    /* 画面の点にある地形の記号 */
    codeAt(px, py) {
      const s = this.sc, W = this.w, H = this.h, v = this._view(W, H), gx = Math.max(0, Math.min(s.NX - 1.001, px / W * (s.NX - 1))), i = gx | 0, f = gx - i, top = this.H || s.h;
      const y0 = v.y0 - (top[i] * (1 - f) + top[i + 1] * f) * v.c;
      if (py > y0) { if (py > v.y0 + s.base * v.c) return null; const r = s.front(gx / s.K, (v.y0 - py) / v.c, s.h[i]); return s.codes[r[3] || 0] || null; }
      let prev = y0;
      for (let j = 1; j < s.NY; j++) {
        const n = j * s.NX + i, y = v.y0 - j / s.K * v.s - (top[n] * (1 - f) + top[n + 1] * f) * v.c;
        if (y <= py && y < prev) { const q = (prev - py) / (prev - y) > .5 ? n : n - s.NX; return s.codes[s.id[f > .5 ? q + 1 : q]] || null; }
        if (y < prev) prev = y;
      }
      return null;
    }

    /* 押した点の地形。細い地形も押せるように、何もない所ではまわりも見る。want があれば、それを優先する */
    pickAt(px, py, want) {
      const c = this.codeAt(px, py); if (c && (!want || c === want)) return c;
      const ring = [5, 10]; let hit = c;
      for (const r of ring) for (let k = 0; k < 8; k++) {
        const x = px + r * Math.cos(k * Math.PI / 4), y = py + r * Math.sin(k * Math.PI / 4); if (x < 0 || y < 0 || x >= this.w || y >= this.h) continue;
        const q = this.codeAt(x, y); if (want ? q === want : q) { if (want) return q; if (!hit) hit = q; }
      }
      return hit;
    }

    hitAt(e) { const r = this.box.getBoundingClientRect(); return this.pickAt(e.clientX - r.left, e.clientY - r.top); }

    /* ---- 内部 ---- */
    _scene(s) { this.sc = s; this.C = new Uint8ClampedArray(s.NX * s.NY * 3); this.H = null; }
    _view(W, H) {
      const a = TILT + (FLAT - TILT) * this.mapT, k = W / W0, D = this.sc.NY / this.sc.K;
      const s = Math.sin(a) * k, c = Math.cos(a) * k;
      return { s, c, k, y0: H - this.sc.base * c - (this.mapT * (H - D * k)) / 2 };
    }
    _quick() { if (this.raf) return; this.raf = requestAnimationFrame(() => { this.raf = 0; this._paint(this.cv[this.front], 1); this._place(); clearTimeout(this.late); this.late = setTimeout(() => this._draw(), 160); }); }
    /* きれいに描き直す。fade のときは裏の1枚に描いてから、ふわっと入れかえる */
    _draw(fade) {
      this.w = this.box.clientWidth; this.h = this.box.clientHeight; if (!this.w || !this.h) return;
      this.run = (this.run || 0) + 1; clearTimeout(this.late);
      const a = this.cv[this.front], b = this.cv[1 - this.front];
      if (fade && !calm.matches && a.width > 1) { this._paint(b, this.opt.detail); this.front = 1 - this.front; } else this._paint(a, this.opt.detail);
      this.cv.forEach((c, i) => c.classList.toggle('on', i === this.front));
      this._place();
    }
    _place() {
      const v = this._view(this.w, this.h), s = this.sc;
      this.labels.forEach(m => {
        let x = m.x, z, y = m.y;
        if (m.z != null) { z = m.z; y = 0; if (this.mapT > .5) { m.el.hidden = true; return; } } else { const i = Math.round(y * s.K) * s.NX + Math.round(x * s.K); z = (this.H || s.h)[i]; }
        m.el.hidden = false;
        m.px = x / W0 * this.w; m.py = v.y0 - y * v.s - z * v.c; m.el.style.transform = `translate(${m.px.toFixed(1)}px,${m.py.toFixed(1)}px)`;
        m.el.classList.toggle('off', !!this.active && !this.active.has(m.code)); m.el.classList.toggle('on', !!this.active && this.active.has(m.code));
      });
      if (window.CHIRI) window.CHIRI.tidyTags(this.labels.filter(m => !m.el.hidden).map(m => ({ el: m.el, x: m.px, y: m.py })), this.w, this.h);
    }

    /* 土地の1マスごとの、高さと色。水・氷・光る所をここで重ねる */
    _compose() {
      const s = this.sc, { NX, NY, K, h, bump, id, rgb, ao, noise } = s, n = NX * NY, m = this.mapT, H = this.H || (this.H = new Float32Array(n)), C = this.C;
      const kind = this.kind || (this.kind = new Uint8Array(n)); if (kind.length !== n) this.kind = new Uint8Array(n);
      const kd = this.kind, covers = s.covers.map(c => ({ c, off: c.lift ? c.lift[0] + (c.lift[1] - c.lift[0]) * this.level : 0, arr: c.surf, dep: c.depth || .28, a: hex(c.near), b: hex(c.far) }));
      const up = 1 - m;
      for (let i = 0; i < n; i++) {
        let z = h[i] + bump[i] * up, k = 0;
        for (let q = 0; q < covers.length; q++) { const o = covers[q], sf = (o.arr ? o.arr[i] : 0) + o.off; if (sf > z) { z = sf; k = q + 1; } }
        H[i] = z; kd[i] = k;
      }
      const act = this.active, on = s.codes.map(c => act ? (c && act.has(c) ? 1 : 0) : -1), tint = s.codes.map(c => c ? hex(this.opt.colors[c]) : [255, 255, 255]);
      const sc = K / 2, [lx, ly, lz] = LIGHT, flat = m;
      for (let j = 0; j < NY; j++) {
        const j0 = j ? -NX : 0, j1 = j < NY - 1 ? NX : 0, fog = (j / NY) * (j / NY) * .30 * up;
        for (let x = 0; x < NX; x++) {
          const i = j * NX + x, k = kd[i], p = i * 3;
          const gx = (H[i + (x < NX - 1 ? 1 : 0)] - H[i - (x ? 1 : 0)]) * sc, gy = (H[i + j1] - H[i + j0]) * sc, q = 1 / Math.sqrt(1 + gx * gx + gy * gy);
          let lit = (-gx * lx - gy * ly + lz) * q / lz; lit = .42 + .60 * Math.max(0, lit); if (lit > 1.32) lit = 1.32;
          let r = rgb[p], g = rgb[p + 1], b = rgb[p + 2];
          if (k) {
            const o = covers[k - 1], d = H[i] - h[i], t = 1 - Math.exp(-d * o.dep), al = o.c.ice ? 1 : Math.min(1, .62 + d * .16);
            const v = o.c.ice ? 0 : (noise[i] - .5) * 7;
            r = r * (1 - al) + (o.a[0] + (o.b[0] - o.a[0]) * t + v) * al; g = g * (1 - al) + (o.a[1] + (o.b[1] - o.a[1]) * t + v) * al; b = b * (1 - al) + (o.a[2] + (o.b[2] - o.a[2]) * t + v) * al;
            if (!o.c.ice) lit = 1;
          } else lit *= ao[i];
          lit += (1 - lit) * flat * .72;
          r *= lit; g *= lit; b *= lit;
          if (flat) { const w = flat * (k ? .34 : .46); r += (250 - r) * w; g += (250 - g) * w; b += (246 - b) * w; }
          const code = id[i], o = on[code];
          if (o === 0) { const l = r * .3 + g * .59 + b * .11; r = (r + (l - r) * .72) * .52 + 112; g = (g + (l - g) * .72) * .52 + 119; b = (b + (l - b) * .72) * .52 + 124; }
          else if (o === 1) {
            const c = tint[code], e = (x > 1 && on[id[i - 1]] !== 1) || (x < NX - 2 && on[id[i + 1]] !== 1) || on[id[i + j0]] !== 1 || on[id[i + j1]] !== 1;
            if (e) { r = 255; g = 255; b = 255; } else { const w = k && covers[k - 1].c.flood ? 0 : .50, u = 1 - w; r = r * u + c[0] * w + 8; g = g * u + c[1] * w + 8; b = b * u + c[2] * w + 8; }
          }
          if (fog) { r += (FOG[0] - r) * fog; g += (FOG[1] - g) * fog; b += (FOG[2] - b) * fog; }
          C[p] = r; C[p + 1] = g; C[p + 2] = b;
        }
      }
      this.on = on; this.tint = tint; this.cov = covers;
    }

    /* 1列ずつ、手前から奥へ、見える所だけを塗る */
    _paint(cv, scale) {
      this._compose();
      const s = this.sc, { NX, NY, K, h, base } = s, W = Math.round(this.w * scale), Hh = Math.round(this.h * scale); if (!W || !Hh) return;
      if (cv.width !== W) cv.width = W; if (cv.height !== Hh) cv.height = Hh;
      const ctx = cv.getContext('2d'), img = ctx.createImageData(W, Hh), px = new Uint32Array(img.data.buffer), v = this._view(W, Hh), H = this.H, C = this.C, kd = this.kind;
      const lines = this.contour || this.mapT > .02, lv = lines ? (this.lv && this.lv.length === W * Hh ? this.lv.fill(-30000) : (this.lv = new Int16Array(W * Hh).fill(-30000))) : null, iv = s.interval, act = this.active;
      const ds = v.s / K;
      for (let x = 0; x < W; x++) {
        const gx = Math.min(NX - 1.001, (x + .5) / W * (NX - 1)), i = gx | 0, f = gx - i, e = 1 - f;
        let ya = v.y0 - (H[i] * e + H[i + 1] * f) * v.c, cur = Math.min(Hh, Math.ceil(ya));
        /* 手前の切り口 */
        if (v.c > .02 * v.k) {
          const bot = Math.min(Hh, Math.ceil(v.y0 + base * v.c)), h0 = h[i] * e + h[i + 1] * f, k = kd[f > .5 ? i + 1 : i], ws = H[i] * e + H[i + 1] * f;
          for (let y = Math.max(0, cur); y < bot; y++) {
            const z = (v.y0 - y - .5) / v.c; let c, on = -1, code = 0;
            if (k && z > h0 && !s.glass) {
              const o = this.cov[k - 1], d = Math.min(1, (ws - z) * .09);
              c = o.c.ice ? [214 - d * 46, 233 - d * 34, 243 - d * 22] : o.c.lift && s.key === 'river' ? [143 - d * 44, 180 - d * 38, 194 - d * 34] : [104 - d * 58, 178 - d * 74, 205 - d * 62];
              on = act ? 0 : -1;
            } else { c = s.front(gx / K, z, h0); code = c[3] || 0; on = act ? this.on[code] : -1; }
            let r = c[0], g = c[1], b = c[2];
            if (on === 0) { const l = r * .3 + g * .59 + b * .11; r = (r + (l - r) * .72) * .52 + 104; g = (g + (l - g) * .72) * .52 + 111; b = (b + (l - b) * .72) * .52 + 116; }
            else if (on === 1) { const t = this.tint[code]; r = r * .62 + t[0] * .38; g = g * .62 + t[1] * .38; b = b * .62 + t[2] * .38; }
            px[y * W + x] = 0xff000000 | (b & 255) << 16 | (g & 255) << 8 | (r & 255);
          }
        }
        for (let j = 1; j < NY; j++) {
          const n = j * NX + i, yb = v.y0 - j * ds - (H[n] * e + H[n + 1] * f) * v.c;
          if (yb < cur - .5 && yb < ya) {
            const to = Math.max(0, Math.ceil(yb - .5)), n0 = n - NX, inv = 1 / (ya - yb);
            for (let y = cur - 1; y >= to; y--) {
              let t = (ya - y - .5) * inv; t = t < 0 ? 0 : t > 1 ? 1 : t;
              const a = e * (1 - t), b = f * (1 - t), c = e * t, d = f * t, p0 = n0 * 3, p1 = n * 3;
              const R = C[p0] * a + C[p0 + 3] * b + C[p1] * c + C[p1 + 3] * d, G = C[p0 + 1] * a + C[p0 + 4] * b + C[p1 + 1] * c + C[p1 + 4] * d, B = C[p0 + 2] * a + C[p0 + 5] * b + C[p1 + 2] * c + C[p1 + 5] * d;
              px[y * W + x] = 0xff000000 | B << 16 | G << 8 | R;
              if (lines) lv[y * W + x] = kd[n0] && !this.cov[kd[n0] - 1].c.ice && !this.cov[kd[n0] - 1].c.flood ? -100 : Math.floor((h[n0] * a + h[n0 + 1] * b + h[n] * c + h[n + 1] * d) / iv);
            }
            if (to < cur) cur = to;
          }
          ya = yb;
        }
      }
      if (lines) this._contours(px, lv, W, Hh, Math.max(1, Math.round(scale)), this.contour ? 1 : Math.min(1, this.mapT * 1.4));
      ctx.putImageData(img, 0, 0);
    }
    _contours(px, lv, W, Hh, k, amt) {
      const d = new Uint8Array(px.buffer), big = this.sc.bold || 5;
      for (let y = 0; y < Hh - k * 2; y++) for (let x = 0; x < W - k * 2; x++) {
        const p = y * W + x, a = lv[p]; if (a === -30000) continue;
        let b = lv[p + k]; if (b === a || b === -30000) b = lv[p + k * W];
        let thin = b !== a && b !== -30000, wide = false;
        if (thin) { const hi = Math.max(a, b); wide = hi % big === 0 && a !== -100 && b !== -100; } else {
          let c = lv[p + 2 * k]; if (c === a || c === -30000) c = lv[p + 2 * k * W];
          if (c !== a && c !== -30000 && a !== -100 && c !== -100 && Math.max(a, c) % big === 0) thin = wide = true; else continue;
        }
        const q = p * 4, coast = a === -100 || b === -100, u = (coast ? .75 : wide ? .72 : .5) * amt, cr = coast ? 40 : 128, cg = coast ? 110 : 78, cb = coast ? 150 : 34;
        d[q] += (cr - d[q]) * u; d[q + 1] += (cg - d[q + 1]) * u; d[q + 2] += (cb - d[q + 2]) * u;
      }
    }

    _bind() {
      const at = e => { const r = this.box.getBoundingClientRect(); return this.codeAt(e.clientX - r.left, e.clientY - r.top); };
      this.box.addEventListener('click', e => { if (e.target.closest('.rl')) return; const r = this.box.getBoundingClientRect(); if (this.opt.onPick) this.opt.onPick(this.pickAt(e.clientX - r.left, e.clientY - r.top, this.opt.want)); });
      this.box.addEventListener('pointermove', e => {
        if (e.pointerType === 'touch') return;
        const c = e.target.closest('.rl') ? null : at(e), t = c && this.opt.tooltip && this.opt.tooltip(c);
        this.box.style.cursor = c ? 'pointer' : ''; this.tip.hidden = !t; if (!t) return;
        if (this.tip._c !== t) { this.tip.innerHTML = t; this.tip._c = t; }
        const r = this.el.getBoundingClientRect(), w = this.tip.offsetWidth, hh = this.tip.offsetHeight; let x = e.clientX - r.left + 16, y = e.clientY - r.top - hh - 10;
        if (x + w > r.width - 6) x = e.clientX - r.left - w - 14; if (y < 6) y = e.clientY - r.top + 18;
        this.tip.style.transform = `translate(${x}px,${y}px)`;
      });
      this.box.addEventListener('pointerleave', () => { this.tip.hidden = true; });
    }
  }
  window.Relief = Relief;
})();
