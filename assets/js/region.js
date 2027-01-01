/* 地誌のページ。1つの地域を、「なぜ？」3つだけで説明する。文章と数字は ◯◯-content.js（window.REGION）、地域の一覧は regions.js（window.REGIONS）
 *
 * 図の種類（FIG）。どれも動かせない小さな図で、画面に入ったときに1回だけ動く
 *   map    どの地域でも使う地図。塗り分けの上に、川、矢印、気温、人口の点などを重ねる。書き方は FIG.map の前にある表
 *   slope  高い山の断面図。下から順に、気温と作物が変わる（ラテンアメリカ）
 *   wind   季節で逆になる風の矢印と、都市ごとの雨の量（円の面積が雨の量）（南アジア）
 *   crops  農業の区分と、年降水量の線。1つずつ光る（南アジア）
 *   day    昼と夜の世界地図。12時間すすめて、仕事の受けわたしを見せる（南アジア）
 * 動きをへらす設定では、動いたあとの形をはじめから出す */
(function () {
  'use strict';
  const { $, $$, fmt, sum, sign, dressKeys } = window.CHIRI, R = window.REGION, yOf = window.GeoMap.yOf, DARK = 'rgba(8,26,36,.85)', NONE = '#3a5868';
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), small = m => m.w < 560 || m.h < 340, clip = k => Math.max(0, Math.min(1, k)), soft = k => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k, dye = h => (window.GAL && window.GAL.dye[h]) || h;      // dye は、ギャルモードでの海と陸の色

  /* 0から1まで、ms ミリ秒かけて進める。返した関数を呼ぶと止まる */
  const run = (ms, fn) => {
    let id = 0, t0 = 0; if (calm.matches) { fn(1); return () => {}; }
    const go = now => { t0 = t0 || now; const k = clip((now - t0) / ms); fn(k); if (k < 1) id = requestAnimationFrame(go); };
    id = requestAnimationFrame(go); return () => cancelAnimationFrame(id);
  };
  /* 図の半分以上が見えたら、1回だけ呼ぶ */
  const seen = (el, fn) => new IntersectionObserver((E, eye) => { if (E.some(e => e.isIntersecting)) { eye.disconnect(); fn(); } }, { threshold: .6 }).observe(el);

  /* 図の上の切り替え。左から始めて、画面に入ったら右へ動かす（3つあるときは、間をおいて順に）。先に押されたら、何もしない。hold は、はじめの形を見せておく時間 */
  const flip = (el, names, go, hold = 700) => {
    const box = document.createElement('div'), last = names.length - 1; let now = calm.matches ? last : 0, used = false;
    const pick = i => { now = i; $$('button', box).forEach((b, j) => b.setAttribute('aria-pressed', i === j)); go(i); };
    box.className = 'map-ui ui-season'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', '図の切り替え');
    box.innerHTML = names.map((n, i) => `<button type="button" aria-pressed="${i === now}">${n}</button>`).join(''); el.append(box);
    $$('button', box).forEach((b, i) => { b.onclick = () => { used = true; if (i !== now) pick(i); }; });
    const next = i => { if (!used && i <= last) { pick(i); setTimeout(next, 2600, i + 1); } };
    if (!now) seen(el, () => setTimeout(next, hold, 1));
    return now;
  };

  /* ==== 地図の上にかくもの ==== */
  const write = (c, m, s, x, y, o) => {
    c.font = `${o.bold || 600} ${o.size}px ${getComputedStyle(m.el).fontFamily}`; c.textAlign = o.align || 'center'; c.lineJoin = 'round'; c.lineWidth = 3.5;
    const w = c.measureText(s).width, left = o.align === 'start' ? 0 : o.align === 'end' ? w : w / 2; x = Math.max(left + 4, Math.min(m.w - 4 - w + left, x));      // 地図のはしで切れないようにする
    c.strokeStyle = DARK; c.strokeText(s, x, y); c.fillStyle = o.color || '#fff'; c.fillText(s, x, y);
  };
  /* 曲がった矢印。k は、のびた割合（0〜1） */
  const arrow = (c, m, from, to, o) => {
    const [x, y] = m.toScreen(...from), [X, Y] = m.toScreen(...to), mx = (x + X) / 2 + (Y - y) * o.bend, my = (y + Y) / 2 - (X - x) * o.bend, k = o.k; if (k < .04) return;
    const px = mix(x, mx, k), py = mix(y, my, k), ex = mix(px, mix(mx, X, k), k), ey = mix(py, mix(my, Y, k), k), a = Math.atan2(ey - py, ex - px), h = o.w * 2.3 + 5, bx = ex - Math.cos(a) * h * .8, by = ey - Math.sin(a) * h * .8;
    const line = () => { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(px, py, bx, by); c.stroke(); }, head = () => { c.beginPath(); c.moveTo(ex, ey); [-.5, .5].forEach(v => c.lineTo(ex - Math.cos(a + v) * h, ey - Math.sin(a + v) * h)); c.closePath(); };
    c.save(); c.globalAlpha = o.alpha == null ? 1 : o.alpha; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = DARK; c.lineWidth = o.w + 3.4; line(); head(); c.lineWidth = 3.4; c.stroke();
    c.strokeStyle = c.fillStyle = o.color; c.lineWidth = o.w; line(); head(); c.fill(); c.restore();
  };
  /* 山脈は、小さな山の印をならべる */
  const peaks = (c, m, list, h) => {
    c.save(); c.lineJoin = 'round'; c.beginPath();
    list.forEach(d => {
      const p = d.map(([x, y]) => m.toScreen(x, y)); let left = 0;
      for (let i = 0; i < p.length - 1; i++) {
        const [ax, ay] = p[i], [bx, by] = p[i + 1], len = Math.hypot(bx - ax, by - ay);
        while (left <= len) { const x = ax + (bx - ax) * left / len, y = ay + (by - ay) * left / len; c.moveTo(x - h * .8, y + h * .5); c.lineTo(x, y - h * .7); c.lineTo(x + h * .8, y + h * .5); c.closePath(); left += h * 2.3; }
        left -= len;
      }
    });
    c.strokeStyle = DARK; c.lineWidth = 2.4; c.stroke(); c.fillStyle = '#e8f0f2'; c.fill(); c.restore();
  };

  /* 点のならびを、なめらかな線にする（画面の座標） */
  const curve = p => {
    const out = [], g = i => p[Math.max(0, Math.min(p.length - 1, i))];
    for (let i = 0; i < p.length - 1; i++) for (let j = 0; j < 6; j++) {
      const t = j / 6, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
      out.push([0, 1].map(n => .5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t)));
    }
    out.push(p[p.length - 1]); return out;
  };
  /* 線。k は、のびた割合（0〜1）。破線は、のびずに、うすい所から出る */
  const trace = (c, p, k, o) => {
    const path = new Path2D(); let len = 0; p.forEach(([x, y], i) => { if (i) { path.lineTo(x, y); len += Math.hypot(x - p[i - 1][0], y - p[i - 1][1]); } else path.moveTo(x, y); });
    c.save(); c.lineJoin = 'round'; c.lineCap = o.dash ? 'butt' : 'round'; c.globalAlpha = (o.dash ? k : 1) * (o.alpha == null ? 1 : o.alpha); if (!o.dash && k < 1) c.setLineDash([len * k, len * 2]);
    c.strokeStyle = DARK; c.lineWidth = o.w + 2.8; c.stroke(path); if (o.dash) c.setLineDash(o.dash); c.strokeStyle = o.color; c.lineWidth = o.w; c.stroke(path); c.restore();
  };
  const disc = (c, x, y, r, color, alpha) => { const g = c.globalAlpha; c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = color; c.globalAlpha = g * (alpha || 1); c.fill(); c.globalAlpha = g; c.lineWidth = 1.4; c.strokeStyle = DARK; c.stroke(); };
  /* 点のそばに置く、1〜3行の文字。side は right（はじめの値） / left / up 上 / low 下 / mid 点の真ん中 */
  const label = (c, m, rows, x, y, r, side) => {
    rows = rows.filter(q => q.t); const H = rows.map(q => q.size * 1.24), left = side === 'left', flat = left || !side || side === 'right', X = flat ? x + (r + 5) * (left ? -1 : 1) : x;
    let top = side === 'up' ? y - r - 3 - sum(H) : side === 'low' ? y + r + 3 : y - sum(H) / 2;
    rows.forEach((q, i) => { write(c, m, q.t, X, top + H[i] * .82, Object.assign({ align: flat ? left ? 'end' : 'start' : 'center' }, q)); top += H[i]; });
  };
  /* 気温の色。青いほど寒く、赤いほど暑い */
  const HEAT = [[-45, 158, 142, 255], [-20, 104, 170, 255], [-5, 170, 220, 255], [4, 232, 246, 242], [14, 255, 226, 143], [24, 255, 176, 102], [36, 255, 125, 90]];
  const heat = t => { const i = Math.max(1, HEAT.findIndex(q => q[0] >= t)), a = HEAT[i - 1], b = HEAT[i], n = clip((t - a[0]) / (b[0] - a[0])); return `rgb(${[1, 2, 3].map(j => Math.round(mix(a[j], b[j], n))).join(',')})`; };
  const BASE = { climate: () => window.CLIMATE_ZONES, agri: () => window.AGRI_ZONES.zones, land: () => window.LANDFORM_ZONES, faith: () => window.CULTURE_ZONES.faith };
  /* 図の色の見方。ex は [形, 色, 文, いつ見えるか]。形は sq 四角 / dot 丸 / ln 線 / dash 破線 / tri 三角 / dia ひし形 */
  const keyBox = (el, ex, at) => { el.insertAdjacentHTML('beforeend', `<div class="map-key rg-k ${at || 'bl'}">${ex.map(([shape, color, text]) => `<span><i class="k-${shape}" style="--z:${dye(color)}"></i>${text}</span>`).join('')}</div>`); return $$('.rg-k > span', el); };

  /* この地域（box を書いた図では、その範囲）がちょうど入る地図 */
  const land = (el, o, box) => {
    const [x0, y0, x1, y1] = box || R.box, top = yOf(y1), low = yOf(y0), m = new GeoMap(el, Object.assign({ interactive: false, edges: false, tint: 0 }, o));
    const fit = () => { if (!m.w) return; m.lon = (x0 + x1) / 2; m.y = (top + low) / 2; m.zoom = Math.min(m.w / (x1 - x0), m.h / (low - top)) / m.k0; m._clamp(); m._moved(); m._frame(0); };
    m.show('grid', false); fit(); new ResizeObserver(fit).observe(el); return m;
  };
  /* この地域の外側と、ふちの線。地図の座標のままの Path2D にする。経度180度をまたぐ地域のために、東に1周ずらした形も入れる */
  const shape = (lands = R.lands, twice = R.box[2] > 180) => {
    const W = window.COUNTRIES, codes = Object.keys(W.rings), outside = new Path2D(), rim = new Path2D();
    const arcs = W.arcs.map(d => { const o = []; let x = 0, y = 0; for (let i = 0; i < d.length; i += 2) { x += d[i]; y += d[i + 1]; o.push([x / W.q, yOf(y / W.q)]); } return o; });
    outside.rect(-540, -130, 1800, 260);
    (twice ? [0, 360] : [0]).forEach(dx => {
      lands.forEach(k => W.rings[k].forEach(r => { r.forEach((a, j) => (a < 0 ? arcs[~a].slice().reverse() : arcs[a]).forEach(([x, y], i) => i || j ? outside.lineTo(x + dx, y) : outside.moveTo(x + dx, y))); outside.closePath(); }));
      W.sides.forEach((s, i) => { const [a, b] = s.map(n => n && lands.includes(codes[n - 1])); if (s[0] && s[1] && a !== b) arcs[i].forEach(([x, y], j) => j ? rim.lineTo(x + dx, y) : rim.moveTo(x + dx, y)); });
    });
    return { outside, rim };
  };

  const FIG = {
    wind(el, d, tabs) {
      let on = 1, k = 1, stop = () => {};      // on は、いまの季節（0 = 1月、1 = 7月）。k は、切り替わりの進み具合
      const m = land(el, {
        zones: window.COUNTRIES, colors: Object.fromEntries(Object.keys(window.COUNTRIES.rings).map(c => [c, '#5d7f8e'])), muted: '#2e4a59', active: R.lands,      // ギャルモードで色が変わる組（gal.js）から選ぶ
        onDraw(c, m) {
          const s = small(m), wet = soft(on ? k : 1 - k), size = s ? 11 : 13;
          peaks(c, m, d.ranges, s ? 4.6 : 7);
          d.names.forEach(([n, x, y]) => write(c, m, n, ...m.toScreen(x, y), { size, color: '#d5e4e9' }));
          /* 前の風はうすくなって消え、新しい風が、ふき出す所からのびる */
          [0, 1].forEach(i => {
            const now = i === on, grow = now ? soft(clip((k - .22) / .78)) : 1, alpha = now ? 1 : 1 - clip(k / .3); if (!alpha || !grow) return;
            d.wind.forEach(([sea, shore]) => arrow(c, m, i ? sea : shore, i ? shore : sea, { k: grow, alpha, w: s ? 5 : 8, bend: i ? .14 : -.14, color: d.says[i][1] }));
            c.globalAlpha = now ? grow : alpha; write(c, m, d.says[i][0], ...m.toScreen(...d.at), { size: s ? 12.5 : 16, bold: 700, color: d.says[i][1] }); c.globalAlpha = 1;
          });
          const pts = d.rain.map(([n, lon, lat, a, b, side]) => { const v = mix(a, b, wet), [x, y] = m.toScreen(lon, lat); return { n, v, side, x, y, r: Math.sqrt(v) * (s ? .42 : .62) }; });
          pts.forEach(p => { c.beginPath(); c.arc(p.x, p.y, Math.max(1.8, p.r), 0, 7); c.globalAlpha = .82; c.fillStyle = '#5fc6ff'; c.fill(); c.globalAlpha = 1; c.lineWidth = 1.4; c.strokeStyle = DARK; c.stroke(); });
          pts.filter(p => p.side).forEach(p => {
            const mm = Math.round(p.v) + 'mm';
            if (p.side === 'low') return write(c, m, p.n + ' ' + mm, p.x - p.r, p.y + p.r + size + 2, { size, align: 'start' });
            const left = p.side === 'left', x = p.x + (p.r + 6) * (left ? -1 : 1), align = left ? 'end' : 'start';
            if (left && !s) return write(c, m, p.n + ' ' + mm, x, p.y + 4, { size, align });
            write(c, m, p.n, x, p.y - 2, { size, align }); write(c, m, mm, x, p.y + size + 1, { size, align });      // せまい所では2段にする
          });
        }
      });
      on = flip(el, tabs, i => { stop(); on = i; stop = run(1100, v => { k = v; m.redraw(); }); }); m.redraw();
    },

    crops(el, d) {
      const Z = window.AGRI_ZONES, { outside, rim } = shape();
      const m = land(el, {
        zones: Z.zones, colors: Object.fromEntries(Object.keys(Z.zones.rings).map(c => [c, d.colors[c] || NONE])), active: calm.matches ? d.on : ['-'], lines: { q: 50, list: Z.lines, colors: { p500: '#ffffff', p1000: '#ffffff', w100: '#ffffff' } },
        onDraw(c, m) {
          const s = small(m), show = [m.lit.rice, m.lit.field, m.lit.field];
          c.save(); m._at(c, 0); c.globalAlpha = .7; c.fillStyle = m.opt.sea; c.fill(outside, 'evenodd'); c.globalAlpha = 1; c.lineJoin = 'round'; c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.1 / m.k; c.stroke(rim); c.restore();
          d.names.forEach(([n, x, y], i) => { c.globalAlpha = show[i]; write(c, m, n, ...m.toScreen(x, y), { size: s ? 17 : 24, bold: 700 }); }); c.globalAlpha = 1;
        }
      });
      m.showLines([d.line]); m.setMarkers([{ id: 'spot', label: d.spot[0], lon: d.spot[1], lat: d.spot[2], color: '#ffffff' }]);
      el.insertAdjacentHTML('beforeend', `<div class="map-key"><span><i class="ln"></i>${d.key}</span></div>`);
      if (!calm.matches) seen(el, () => { setTimeout(() => m.setActive([d.on[0]]), 600); setTimeout(() => m.setActive(d.on), 1500); });
    },

    day(el, d, tabs) {
      let on = 1, k = 1, stop = () => {};      // on は、いまの向き（d.turns の番号）
      const T = d.turns, world = new DayMap(el, { t: T[1].t, season: 12, hours: false, line: false, dates: false, geo: { interactive: false, center: [6, 12] } }), m = world.map; world.gold([d.gold]);
      m.opt.onDraw = (c, m) => {
        world.draw(c, m);
        const s = small(m), go = T[on], grow = soft(clip((k - .5) / .5)), a = d.at[go.from], b = d.at[go.to], pts = Object.values(d.at).map(([n, lon, lat, off]) => ({ n, off, p: m.toScreen(lon, lat) }));
        arrow(c, m, a.slice(1, 3), b.slice(1, 3), { k: grow * .97, w: s ? 4.5 : 7, bend: on ? -.2 : .2, color: '#ffffff' });
        const [x0, y0] = pts[0].p, [x1, y1] = pts[1].p; c.globalAlpha = grow; write(c, m, go.say, (x0 + x1) / 2, (y0 + y1) / 2 - Math.hypot(x1 - x0, y1 - y0) * .1 - (s ? 11 : 18), { size: s ? 12.5 : 17, bold: 700 }); c.globalAlpha = 1;
        pts.forEach(({ n, off, p: [x, y] }) => {
          const t = ((Math.round((world.t + off) / 10) * 10) % 1440 + 1440) % 1440;
          c.beginPath(); c.arc(x, y, s ? 4.5 : 6, 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2; c.strokeStyle = DARK; c.stroke();
          write(c, m, n, x, y + (s ? 19 : 26), { size: s ? 11 : 13.5 }); write(c, m, `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`, x, y + (s ? 36 : 49), { size: s ? 16 : 21, bold: 700 });
        });
      };
      /* どちらを押しても、時計は12時間すすむ。時刻が止まるころに、矢印がのびる */
      on = flip(el, tabs, i => { stop(); on = i; stop = run(1700, v => { k = v; world.time(T[i].t - 720 + 720 * soft(clip(v / .62))); }); }); world.time(T[on].t);
    }
  };

  /* ==== どの地域でも使う地図（FIG.map） ====
   * 動きは、状態（切り替えの番号。0から）が進むことだけ。切り替えのボタンがない図は、steps の数だけ、ひとりでに進む。
   * 切り替えのボタンは右上（wide の図は左下）。かくれる所があるときは、「なぜ？」のほうに tabsAt: 'br'（右下）か 'tl'（左上）を書く。
   * どの部品も、s（見える状態の番号か、その配列）か since（その状態から先ずっと）を付けると、その間だけ見える。何も付けなければ、いつも見える。
   *   base    塗り分け。書かなければ国。climate 気候 / agri 農業 / land 大地形 / faith 宗教
   *   fill    { 色: '区分か国の記号を、空白でならべる' }。状態ごとに変えるときは配列
   *   box     この図だけの範囲 [西, 南, 東, 北]　　lands 明るくする国（はじめは地域の国ぜんぶ）　　border 国境の線を出す　　line 年降水量などの線（agri-zones.js）　　mask: 0 なら、地域の外を暗くしない
   *   belts   気圧帯 [{ t 名前, lat: [状態ごとの緯度], half 幅の半分, wet 雨の帯か, at 名前の経度（状態ごとの配列でもよい） }]
   *   lines   川や鉄道 [{ d: [[経度, 緯度], …], color, w, dash, flat 直線, name: [文, 経度, 緯度] }]。d のかわりに use: 'n22' と書くと、まっすぐな国境（culture-lines.js の線の名前）、rain: 'p500', at: -100, low: 27 と書くと、その経度を通る年降水量の線（北緯27度より北だけ）になる　　ranges 山脈 [{ d: [点のならび], … }]
   *   arrows  矢印 [{ from, to, w, bend, color, wait おくれて出る（.2まで）, say: [文, 経度, 緯度, 2行目], mid 文を置く向き }]
   *   dots    人口の点 [{ list: [経度, 緯度, 経度, 緯度, …], color, r: [PC, スマホ] }]
   *   circles 円の面積で量を表す [{ list: [[名前, 経度, 緯度, [状態ごとの値], 向き（[PC, スマホ] でもよい）]], k: [PC, スマホ], color, unit, step }]
   *   temps   気温 [{ list: [[名前, 経度, 緯度, [状態ごとの値], 向き]] }]
   *   spots   場所の印 [[名前, 経度, 緯度, 向き, { color, shape, sub 2行目 }]]
   *   names   地名など [[文, 経度, 緯度, { size: 0 小 / 1 中 / 2 大, color, sub 2行目, sm: スマホでの [経度, 緯度]（0 なら出さない） }]]
   *   key     色の見方 [[形, 色, 文, { s }]]　　keyAt 置く所（bl 左下 / br 右下 / tl 左上 / tr 右上） */
  FIG.map = (el, d, tabs) => {
    const n = tabs ? tabs.length : d.steps || 1, last = n - 1, own = !d.base, Z = own ? window.COUNTRIES : BASE[d.base](), codes = Object.keys(Z.rings), lands = d.lands || R.lands, edge = own || d.mask === 0 ? null : shape();
    let on = calm.matches ? last : 0, was = on, k = 1, stop = () => {};
    const has = (o, i) => o.s != null ? [].concat(o.s).includes(i) : i >= (o.since || 0), gone = o => !has(o, on);
    const vis = (o, late) => { const a = has(o, was), b = has(o, on); return a && b ? 1 : b ? soft(clip((k - .2 - (late || 0)) / .6)) : a ? 1 - clip(k / .25) : 0; };
    const now = v => Array.isArray(v) ? mix(v[was], v[on], soft(k)) : v, word = v => Array.isArray(v) ? v[on] : v;
    const points = (a, n) => { const o = []; let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; o.push([x / n, y / n]); } return o; }, L = window.CULTURE_LINES;
    const north = (p, low) => { if (low == null) return p; const runs = [[]]; p.forEach(q => q[1] > low ? runs[runs.length - 1].push(q) : runs.push([])); return runs.sort((a, b) => b.length - a.length)[0]; };      // 南のはしを切りおとす
    const road = (d.lines || []).flatMap(o => !o.use && !o.rain ? [o] : (o.use ? L.list.filter(l => o.use.split(' ').includes(l.a)).map(l => points(l.d, L.q)) : window.AGRI_ZONES.lines.filter(l => l.t === o.rain).map(l => points(l.d, 50)).filter(p => p.some(q => q[0] < o.at) && p.some(q => q[0] > o.at)).map(p => north(p, o.low))).map(p => Object.assign({}, o, { d: p, flat: 1 })));
    const fill = Array.from({ length: n }, (_, i) => (Array.isArray(d.fill) ? d.fill[i] : d.fill) || {});
    const tone = i => { const o = {}; codes.forEach(c => { o[c] = own ? lands.includes(c) ? '#5d7f8e' : '#2e4a59' : NONE; }); Object.entries(fill[i]).forEach(([color, list]) => list.split(' ').forEach(c => { o[c] = color; })); return o; };
    const m = land(el, {
      zones: Z, colors: tone(on), muted: own ? '#2e4a59' : NONE, lines: d.line && { q: 50, list: window.AGRI_ZONES.lines, colors: { p500: '#ffffff', p1000: '#ffffff', w100: '#ffffff' } },
      onDraw(c, m) {
        const s = small(m), px = ([a, b]) => s ? b : a, size = s ? 11 : 13, at = (lon, lat) => m.toScreen(lon, lat);
        const each = (list, fn) => (list || []).forEach(o => { const v = vis(o, o.wait); if (v > .01) { c.globalAlpha = gone(o) ? v : 1; fn(o, gone(o) ? 1 : v, v); c.globalAlpha = 1; } });
        if (edge) { c.save(); m._at(c, 0); c.globalAlpha = .7; c.fillStyle = m.opt.sea; c.fill(edge.outside, 'evenodd'); c.globalAlpha = 1; c.lineJoin = 'round'; c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.1 / m.k; c.stroke(edge.rim); c.restore(); }
        each(d.belts, (o, v, a) => {
          const la = now(o.lat), y0 = at(0, la + o.half)[1], y1 = at(0, la - o.half)[1]; c.globalAlpha = a; c.fillStyle = o.wet ? 'rgba(96,190,255,.34)' : 'rgba(255,196,84,.32)'; c.fillRect(0, y0, m.w, y1 - y0);
          c.fillStyle = o.wet ? 'rgba(170,224,255,.9)' : 'rgba(255,214,130,.9)'; c.fillRect(0, y0, m.w, 1.2); c.fillRect(0, y1 - 1.2, m.w, 1.2); if (o.t) write(c, m, o.t, at(now(o.at), 0)[0], (y0 + y1) / 2 + 5, { size: s ? 12 : 14.5, bold: 700, align: o.align });
        });
        each(road, (o, v) => {
          const p = o.d.map(q => at(...q)), w = (o.w || 3) * (s ? .75 : 1); trace(c, o.flat ? p : curve(p), v, { color: o.color || '#8fd8ff', w, dash: o.dash, alpha: c.globalAlpha });
          if (o.name) { c.globalAlpha *= v; write(c, m, o.name[0], ...at(o.name[1], o.name[2]), { size, color: o.color || '#bfe9ff', align: o.name[3] }); }
        });
        each(d.ranges, (o, v, a) => { c.globalAlpha = a; peaks(c, m, o.d, s ? 4.6 : 7); });
        each(d.arrows, (o, v) => {
          arrow(c, m, o.from, o.to, { k: v, alpha: c.globalAlpha, w: Math.max(s ? 2 : 3, (o.w || 7) * (s ? .64 : 1)), bend: o.bend == null ? .16 : o.bend, color: o.color || '#fff' });
          if (o.say) { c.globalAlpha *= v; const [x, y] = at(o.say[1], o.say[2]); label(c, m, [{ t: o.say[0], size: s ? 12 : 15, bold: 700, color: o.color }, { t: o.say[3], size, color: o.color }], x, y, 0, 'mid' in o ? o.mid : 'low'); }
        });
        each(d.dots, (o, v) => {
          const r = px(o.r || [3.6, 2.2]), N = o.list.length / 2, g = c.globalAlpha; c.fillStyle = o.color || '#fff'; c.strokeStyle = DARK; c.lineWidth = s ? .8 : 1.2;
          for (let i = 0; i < N; i++) { const q = soft(clip(v * 1.7 - .7 * i / N)); if (!q) continue; const [x, y] = at(o.list[2 * i], o.list[2 * i + 1]); c.beginPath(); c.arc(x, y, r * q, 0, 7); c.fill(); c.stroke(); } c.globalAlpha = g;
        });
        each(d.circles, (o, v, a) => {
          const P = o.list.map(([t, lon, lat, q, side]) => { const [x, y] = at(lon, lat), z = now(q); return { t, z, x, y, side: Array.isArray(side) ? px(side) : side, r: Math.max(s ? 1.8 : 2.4, Math.sqrt(z) * px(o.k) * v) }; }).sort((p, q) => q.r - p.r), st = o.step || 1; c.globalAlpha = a;
          P.forEach(p => disc(c, p.x, p.y, p.r, o.color || '#5fc6ff', .82)); P.filter(p => p.side).forEach(p => { const z = (Math.round(p.z / st) * st).toLocaleString('en') + o.unit; label(c, m, [{ t: p.t, size }, { t: z, size: s ? 11 : 14, bold: 700 }], p.x, p.y, p.r, p.side); });
        });
        each(d.temps, (o, v, a) => { c.globalAlpha = a; o.list.forEach(([t, lon, lat, q, side]) => { const z = now(q), [x, y] = at(lon, lat), r = s ? 4.5 : 6; disc(c, x, y, r, heat(z)); label(c, m, [{ t, size }, { t: sign(z.toFixed(1)) + '℃', size: s ? 13 : 17, bold: 700, color: heat(z) }], x, y, r, side); }); });
        each((d.spots || []).map(q => Object.assign({ q }, q[4])), (o, v, a) => {
          const [t, lon, lat, side] = o.q, [x, y] = at(lon, lat), r = s ? 4.4 : 6, color = o.color || '#fff'; c.globalAlpha = a;
          if (!o.shape) disc(c, x, y, r * .85, color); else {
            c.beginPath(); (o.shape === 'tri' ? [[0, -1.2], [1.15, .85], [-1.15, .85]] : o.shape === 'sq' ? [[-.95, -.95], [.95, -.95], [.95, .95], [-.95, .95]] : [[0, -1.3], [1.3, 0], [0, 1.3], [-1.3, 0]]).forEach(([i, j], n) => n ? c.lineTo(x + i * r, y + j * r) : c.moveTo(x + i * r, y + j * r)); c.closePath();
            c.lineJoin = 'round'; c.strokeStyle = DARK; c.lineWidth = 4; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.stroke(); c.fillStyle = color; c.fill();
          }
          label(c, m, [{ t, size }, { t: word(o.sub), size, color: o.hue || color }], x, y, r, side);
        });
        each((d.names || []).map(q => Object.assign({ q }, q[3])), (o, v, a) => {
          if (s && o.sm === 0) return; const [x, y] = at(...(s && o.sm || o.q.slice(1, 3))), z = o.size || 0, b = [[13, 11], [16, 12.5], [24, 17]][z]; c.globalAlpha = a * (o.alpha || 1);
          label(c, m, [{ t: word(o.q[0]), size: px(b), bold: z ? 700 : 600, color: o.color || (z ? '#fff' : '#d5e4e9') }, { t: word(o.sub), size: z ? size : s ? 12.5 : 15, bold: 700, color: o.hue || o.color }], x, y, 0, 'mid');
        });
      }
    }, d.box);
    const spans = d.key ? keyBox(el, d.key, d.keyAt) : [], keys = () => { spans.forEach((q, i) => { q.hidden = !has(d.key[i][3] || {}, on); }); if (spans[0]) spans[0].parentNode.hidden = spans.every(q => q.hidden); };
    /* 塗り分けの色は、前の状態の色から、少しずつ変える */
    const rgb = fill.map((_, i) => { m.setColors(tone(i), own); return Object.assign({}, m.rgb); }), turn = Array.isArray(d.fill), paint = () => { const t = soft(clip(k / .7)); codes.forEach(c => { m.rgb[c] = rgb[was][c].map((v, j) => Math.round(mix(v, rgb[on][c][j], t))); }); m.dirty = true; };
    m.setColors(tone(on), own); if (d.border) m.show('border', true); if (d.line) m.showLines(d.line); keys();
    const go = i => { stop(); was = on; on = i; k = 0; keys(); stop = run(d.ms || 1500, v => { k = v; if (turn) paint(); m.redraw(); }); };
    if (tabs) flip(el, tabs, go, 1500);
    else if (on < last) seen(el, () => { const next = i => { if (i <= last) { go(i); setTimeout(next, (d.ms || 1500) + 350, i + 1); } }; setTimeout(next, 500, 1); });
  };

  /* ==== 高い山の断面図 ====
   *   side  山の形 [[横の位置 0〜1, 標高 m], …]　　belts 標高の帯 [[下の標高, 上の標高, 色, 作物, 2行目]]　　towns 都市 [[名前, 標高, 年平均気温, 向き]]。都市は、山の右がわの、その標高の所に置く */
  FIG.slope = (el, d) => {
    const cv = document.createElement('canvas'), c = cv.getContext('2d'), m = { el, w: 0, h: 0 }; let k = calm.matches ? 1 : 0; el.append(cv);
    const high = x => { const i = Math.max(1, d.side.findIndex(q => q[0] >= x)), [a, p] = d.side[i - 1], [b, q] = d.side[i]; return mix(p, q, clip((x - a) / (b - a))); }, peak = d.side.reduce((a, q) => q[1] > a[1] ? q : a);
    const find = alt => { let a = peak[0], b = 1; for (let i = 0; i < 24; i++) { const x = (a + b) / 2; if (high(x) > alt) a = x; else b = x; } return a; };
    const draw = () => {
      const { w, h } = m, s = small(m), Y = v => h * .93 - v / 6500 * h * .86, level = mix(0, 6600, soft(k)); if (!w) return;
      c.setTransform(m.dpr, 0, 0, m.dpr, 0, 0); c.fillStyle = dye('#0f2d3c'); c.fillRect(0, 0, w, h);
      d.belts.forEach(([lo, hi, color, crop, sub]) => {
        const lit = soft(clip((level - lo) / 900)), P = []; for (let i = 0; i <= 160; i++) { const x = i / 160, v = high(x); if (v > lo) P.push([x * w, Y(Math.min(v, hi))]); }
        [[dye('#3a5868'), 1], [color, lit]].forEach(([f, a]) => { c.globalAlpha = a; c.beginPath(); c.moveTo(P[0][0], Y(lo) + .6); P.forEach(q => c.lineTo(...q)); c.lineTo(P[P.length - 1][0], Y(lo) + .6); c.closePath(); c.fillStyle = f; c.fill(); });
        c.globalAlpha = 1; if (lo) { c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(0, Math.round(Y(lo)) + .5); c.lineTo(w, Math.round(Y(lo)) + .5); c.stroke(); c.setLineDash([]); write(c, m, lo.toLocaleString('en') + 'm', s ? 9 : 18, Y(lo) - 5, { size: s ? 11 : 12.5, align: 'start', color: '#b9ced6' }); }
        const y = Y(Math.min(hi, 5600)) + (Y(lo) - (lo ? 16 : 0) - Y(Math.min(hi, 5600))) / 2 - (s ? 13 : 16); c.globalAlpha = lit; label(c, m, [{ t: crop, size: s ? 13 : 17, bold: 700, color }, { t: sub, size: s ? 11 : 13 }], s ? 9 : 18, y + (s ? 13 : 16), -5, 'right'); c.globalAlpha = 1;
      });
      d.towns.forEach(([t, alt, temp, side]) => { const x = find(alt) * w, y = Y(alt), a = soft(clip((level - alt) / 700)); if (!a) return; c.globalAlpha = a; disc(c, x, y, s ? 4.5 : 6, heat(temp)); label(c, m, [{ t: `${t}（${alt.toLocaleString('en')}m）`, size: s ? 11 : 13 }, { t: temp.toFixed(1) + '℃', size: s ? 14 : 18, bold: 700, color: heat(temp) }], x, y, s ? 4.5 : 6, side); c.globalAlpha = 1; });
    };
    const fit = () => { m.w = el.clientWidth; m.h = el.clientHeight; m.dpr = Math.min(2, devicePixelRatio || 1); cv.width = m.w * m.dpr; cv.height = m.h * m.dpr; draw(); };
    fit(); new ResizeObserver(fit).observe(el); window.GeoMap.keep(el, [cv], draw); if (!k) seen(el, () => setTimeout(() => run(2600, v => { k = v; draw(); }), 500));
  };

  /* ==== 入口（regions.html） ==== 世界地図の地域を押すと、そのページへ進む。一覧の行を指しても、地図の同じ所が明るくなる */
  const gate = $('#rg-map');
  if (gate) {
    const W = window.COUNTRIES, L = window.REGIONS.map(r => Object.assign({ list: r.lands.split(' ') }, r)), rims = L.map(r => shape(r.list, false).rim), home = {}; L.forEach(r => r.list.forEach(c => { home[c] = r; })); let hot = null;
    /* つながりクイズ（arrows.js）の進みぐあい。1問でも解いた地域だけ、一覧に数を出す。全部光った地域は、一覧と、地図の名前のそばに明かりを付ける */
    let way = {}; const lit = r => { const [a, n] = way[r.id] || [[], 1]; return a.length >= n; };
    const tally = () => {
      try { way = JSON.parse(window.CHIRI.store.get('chiri-area')) || {}; } catch (e) { way = {}; } $$('.rg-lit, .rg-list em').forEach(e => e.remove()); const all = L.filter(lit).length;
      L.forEach(r => { const a = $(`.rg-list a[href="${r.id}.html"]`), [ok, n] = way[r.id] || [[]]; if (!a) return; a.classList.toggle('has', !!ok.length); if (ok.length) a.insertAdjacentHTML('beforeend', `<em>${lit(r) ? '<i class="lamp on"></i>' : ''}<b>${ok.length}</b> / ${n}問</em>`); });
      if (all) $('.rg-list').insertAdjacentHTML('beforebegin', `<p class="rg-lit"><i class="lamp on"></i>光った地域<b>${all}</b> / ${L.length}</p>`);
    };
    tally(); addEventListener('pageshow', e => { if (e.persisted) { tally(); m.setColors(tone(), true); } });      // 「戻る」で、前の画面がそのまま出たとき
    const lift = h => '#' + [1, 3, 5].map(i => Math.round(mix(parseInt(h.substr(i, 2), 16), 255, .42)).toString(16).padStart(2, '0')).join(''), tone = () => Object.fromEntries(Object.keys(W.rings).map(c => [c, !home[c] ? '#2e4a59' : home[c] === hot ? lift(hot.color) : home[c].color]));
    const m = land(gate, { zones: W, colors: tone(), muted: '#2e4a59', onDraw(c, m) {
      const s = small(m); c.save(); m._at(c, 0); c.lineJoin = 'round'; c.strokeStyle = 'rgba(10,32,43,.9)'; c.lineWidth = 1.6 / m.k; rims.forEach(p => c.stroke(p)); c.restore();
      L.forEach(r => { const t = r.short || r.name, size = s ? 11 : 15; r.put = [...m.toScreen(...(s && r.sm || r.at)), t.length * size / 2, size * .7]; label(c, m, [{ t, size, bold: 700, color: r.sea && r.color }], r.put[0], r.put[1], 0, 'mid'); if (lit(r)) { const q = size * .3; c.save(); c.shadowColor = '#ffd24a'; c.shadowBlur = size * .8 * (m.dpr || 1); c.fillStyle = '#ffd24a'; c.strokeStyle = 'rgba(8,26,36,.85)'; c.lineWidth = 1.5; c.beginPath(); c.arc(r.put[0], r.put[1] - size * 1.15, q, 0, 6.3); c.fill(); c.shadowBlur = 0; c.stroke(); c.restore(); } });
    } }, [-168, -56, 190, 80]);
    const light = r => { if (r === hot) return; hot = r; m.setColors(tone(), true); gate.style.cursor = r ? 'pointer' : ''; };
    /* 指した所の地域。名前、国の形、名前のすぐまわりの順にさがすので、小さい地域も、名前を押せば進める */
    const find = e => { const b = gate.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, by = pad => L.find(r => r.put && Math.abs(x - r.put[0]) < r.put[2] + pad && Math.abs(y - r.put[1]) < r.put[3] + pad); const c = m.codeAt(m.lon + (x - m.w / 2) / m.k, m.y + (y - m.h / 2) / m.k); return by(0) || (c ? home[c] : by(12)) || null; };
    gate.onpointermove = e => { if (e.pointerType === 'mouse') light(find(e)); }; gate.onpointerleave = () => light(null); gate.onclick = e => { const r = find(e); if (r) location.href = r.id + '.html'; };
    $$('.rg-list a').forEach(a => { const r = L.find(r => r.id + '.html' === a.getAttribute('href')); a.onpointerenter = a.onfocus = () => light(r); a.onpointerleave = a.onblur = () => light(null); });
    return;
  }

  const say = s => fmt(s).replace(/\|/g, '<wbr>'), tail = s => { const [a, b] = s.split('|'); return fmt(a) + (b ? `<span class="rg-nb">${fmt(b)}</span>` : ''); }, para = s => `<p>${tail(s)}</p>`;      // 文の | から後ろは、1行にまとめる
  $('#rg').innerHTML = `<h2>${R.name}の、<wbr>3つの<wbr>「なぜ？」</h2><p class="lead">${tail(R.lead)}</p>
    <ol class="rg-l">${R.why.map((w, i) => `<li class="box"><h3 class="rg-q"><i>${i + 1}</i><span>${say(w.q)}</span></h3><div class="rg-m ${w.fig}${w.wide ? ' rg-w' : ''}${w.tabsAt ? ' rg-' + w.tabsAt : ''}" role="group" aria-label="${w.alt}"></div>
      <div class="rg-a"><p class="rg-an">${say(w.a)}</p>${w.text.map(para).join('')}<a class="rg-go" href="${w.go[0]}">${w.go[1]}</a></div></li>`).join('')}</ol>
    <section class="rg-end"><h3>${R.end.t}</h3>${para(R.end.text)}<a class="rg-go" href="${R.end.go[0]}">${R.end.go[1]}</a></section>
    <nav class="rg-nav" aria-label="ほかの地域"><h3>ほかの地域</h3><p>${window.REGIONS.map(r => r.id === document.body.dataset.unit ? `<b aria-current="page">${r.name}</b>` : `<a href="${r.id}.html">${r.name}</a>`).join('')}</p></nav>`;
  dressKeys($('#rg'));
  $$('.rg-m').forEach((el, i) => FIG[R.why[i].fig](el, R.why[i].d, R.why[i].tabs));
})();
