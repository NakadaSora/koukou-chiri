/* 商業・サービス業の図。shopFig('area') で SVG の文字列を返す。area・domi・read・india は模式図
 * shopFig.tri(['JP', 'IN'], 'IN') は三角グラフ。数字は jobs-stats.js。2つ目は強調する国 */
(function () {
  'use strict';
  const t = (x, y, s, o) => `<text x="${x}" y="${y}" class="ff-t${o && o.b ? ' ff-b' : ''}${o && o.w ? ' ff-w' : ''}" text-anchor="${(o && o.a) || 'middle'}"${o && (o.s || o.c) ? ` style="${o.s ? `font-size:${o.s}px;` : ''}${o.c ? `fill:${o.c}` : ''}"` : ''}${o && o.x ? ' ' + o.x : ''}>${s}</text>`;
  const r = (x, y, w, h, c, q, o) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q == null ? 3 : q}" fill="${c}"${o ? ' ' + o : ''}/>`;
  const p = (d, c, o) => `<path d="${d}" fill="${c || 'none'}"${o ? ' ' + o : ''}/>`;
  const line = (d, c, w, o) => p(d, 'none', `stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o ? ' ' + o : ''}`);
  const dot = (x, y, q, c, o) => `<circle cx="${x}" cy="${y}" r="${q}" fill="${c}"${o ? ' ' + o : ''}/>`;
  const INK = '#12232c', PALE = '#f7f9fa', STEEL = '#5d7482', G1 = '#3f9a3a', G2 = '#c9780f', G3 = '#1f78b8', PUR = '#8b5cc4', TEAL = '#2f9d77', GOLD = '#e2a21a';
  const frame = c => r(0, 0, 360, 200, c || PALE, 0);
  const arrow = (x1, y1, x2, y2, c, w) => { const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, k = 7; return line(`M${x1} ${y1}L${x2 - ux * k} ${y2 - uy * k}`, c, w || 3) + p(`M${x2} ${y2}L${x2 - ux * k * 1.5 - uy * k * .75} ${y2 - uy * k * 1.5 + ux * k * .75}L${x2 - ux * k * 1.5 + uy * k * .75} ${y2 - uy * k * 1.5 - ux * k * .75}Z`, c); };

  /* 三角グラフ。左の辺が第3次（下から上へ）、右の辺が第1次（上から下へ）、下の辺が第2次（右から左へ） */
  const X0 = 62, Y0 = 252, S = 268, H = S * Math.sqrt(3) / 2;      // 左下のかど、一辺、高さ
  const at = (a, b) => { const c = 100 - a - b; return [X0 + S * (a + c / 2) / 100, Y0 - H * c / 100]; };      // a 第1次、b 第2次
  const grid = () => {
    const P = (a, b) => at(a, b).map(v => v.toFixed(1)).join(' '); let s = p(`M${P(100, 0)}L${P(0, 100)}L${P(0, 0)}Z`, '#fff');
    for (let v = 20; v < 100; v += 20) s += line(`M${P(v, 0)}L${P(v, 100 - v)}`, '#b9dcb4', 1.1) + line(`M${P(0, v)}L${P(100 - v, v)}`, '#f0cf9f', 1.1) + line(`M${P(0, 100 - v)}L${P(100 - v, 0)}`, '#b4d3ea', 1.1);
    s += line(`M${P(100, 0)}L${P(0, 100)}L${P(0, 0)}Z`, '#8fa3ad', 1.4);
    for (let v = 0; v <= 100; v += 20) { const l = at(0, 100 - v), q = at(v, 0), b = at(100 - v, v); s += t(l[0] - 7, l[1] + 4, v, { a: 'end', s: 11.5, c: G3 }) + t(q[0] + 7, q[1] + 1, v, { a: 'start', s: 11.5, c: G1 }) + t(b[0] + 3, b[1] + 16, v, { s: 11.5, c: G2 }); }
    const m = at(0, 50), n = at(50, 0), o = at(50, 50);
    return s + `<g transform="translate(${m[0] - 52} ${m[1]}) rotate(-60)">${t(0, 0, '第3次産業（%）→', { b: 1, s: 13, c: G3 })}</g><g transform="translate(${n[0] + 52} ${n[1]}) rotate(60)">${t(0, 0, '第1次産業（%）→', { b: 1, s: 13, c: G1 })}</g>` + t(o[0], o[1] + 36, '←第2次産業（%）', { b: 1, s: 13, c: G2 });
  };
  const COL = { JP: '#d7402f', CN: '#8b5cc4', IN: '#c9780f', ET: '#2f7d4a', US: '#1f78b8' }, wrap = (s, label) => `<svg class="ff tri" viewBox="0 0 390 296" role="img" aria-label="${label}">${r(0, 0, 390, 296, PALE, 0)}${s}</svg>`;
  /* 名前を書く所。4か国をならべたときに重ならないように */
  const LAB = { JP: [11, -2, 'start'], CN: [9, -7, 'start'], IN: [-6, 20, 'end'], ET: [-16, -14, 'middle'] };
  /* 1つの国の、年ごとの道すじ */
  const path = (k, name, on, dim) => {
    const L = window.JOBS[k], c = COL[k] || '#d7402f', Q = L.map(([, a, b]) => at(a, b)), e = Q[Q.length - 1], w = LAB[k] || (L[L.length - 1][2] < 14 && L[L.length - 1][3] < 80 ? [-10, -5, 'end'] : [11, -3, 'start']), yr = on ? L.map((l, i) => { const [x, y] = Q[i], far = i === 0 || i === L.length - 1 || Math.hypot(x - Q[i - 1][0], y - Q[i - 1][1]) > 22; return far && i < L.length - 1 ? t(x + 9, y + 4, l[0], { a: 'start', s: 11.5, x: 'paint-order="stroke" stroke="#fff" stroke-width="3"' }) : ''; }).join('') : '';
    return `<g${dim ? ' opacity=".3"' : ''}>` + line(Q.slice(0, -1).concat([e]).map((v, i) => (i ? 'L' : 'M') + v[0].toFixed(1) + ' ' + v[1].toFixed(1)).join(''), c, on ? 3 : 2.2) + Q.slice(0, -1).map(v => dot(v[0].toFixed(1), v[1].toFixed(1), on ? 3.6 : 2.8, '#fff', `stroke="${c}" stroke-width="1.8"`)).join('') + dot(e[0].toFixed(1), e[1].toFixed(1), on ? 6.5 : 5.5, c) + yr + t(e[0] + w[0], e[1] + w[1], name, { a: w[2], b: 1, s: 13.5, c, x: 'paint-order="stroke" stroke="#fff" stroke-width="3.5"' }) + '</g>';
  };
  const bag = (x, y, c) => r(x, y, 14, 13, c, 2) + line(`M${x + 4} ${y}C${x + 4} ${y - 6} ${x + 10} ${y - 6} ${x + 10} ${y}`, c, 1.8), store = (x, y, c) => r(x - 9, y - 6, 18, 13, c, 2) + r(x - 9, y - 9, 18, 5, INK, 1);
  const F = {
    area: ['商圏の広さは、店によってちがう', () => frame() + `<ellipse cx="150" cy="112" rx="142" ry="80" fill="${PUR}" opacity=".16"/><ellipse cx="96" cy="124" rx="52" ry="34" fill="${TEAL}" opacity=".32"/>` + [[210, 88], [238, 122], [196, 148]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="20" ry="13" fill="${GOLD}" opacity=".5"/>` + store(x, y, GOLD)).join('') + store(96, 124, TEAL) + r(138, 66, 24, 32, PUR, 2) + r(144, 56, 12, 12, PUR, 2) +
      t(150, 50, '百貨店', { b: 1, c: '#6a3fa6' }) + t(96, 148, 'スーパー', { b: 1, s: 12.5 }) + t(196, 174, 'コンビニ', { b: 1, s: 12.5 }) + line('M300 14V186', '#d5dee2', 1.5) + t(330, 60, '広い', { b: 1, s: 12.5 }) + t(330, 77, '電車', { s: 12 }) + t(330, 118, '中', { b: 1, s: 12.5 }) + t(330, 135, '車', { s: 12 }) + t(330, 166, 'せまい', { b: 1, s: 12.5 }) + t(330, 183, '徒歩', { s: 12 }) + t(330, 32, '商圏', { b: 1, s: 14 })],
    domi: ['店を集めると、1台で多くの店を回れる', () => {
      const A = [[30, 50], [150, 44], [146, 150], [34, 146]], B = [[238, 92], [268, 72], [302, 80], [318, 112], [292, 136], [254, 130]], go = (L, x, y) => line(`M${x} ${y}` + L.map(q => `L${q[0]} ${q[1]}`).join('') + 'Z', STEEL, 2.6, 'stroke-dasharray="6 5"');
      return frame() + line('M180 12V188', '#d5dee2', 1.5) + go(A, 90, 98) + go(B, 278, 104) + A.concat(B).map(q => store(q[0], q[1], GOLD)).join('') + r(78, 90, 24, 16, INK, 2) + r(266, 96, 24, 16, INK, 2) + t(90, 122, '配送所', { b: 1, s: 12 }) + t(278, 124, '配送所', { b: 1, s: 12, x: 'paint-order="stroke" stroke="#f7f9fa" stroke-width="3"' }) + t(90, 22, '店がはなれている', { b: 1 }) + t(270, 22, '店が集まっている', { b: 1 }) + t(90, 186, '道のりが長い', { s: 12.5 }) + t(270, 170, '道のりが短く、', { s: 12.5 }) + t(270, 187, '1日に何回も届く', { s: 12.5 });
    }],
    india: ['アメリカが夜の間に、インドで仕事が進む', () => {
      const x = h => 66 + h * 11.6, bar = (y, L) => r(66, y, 278.4, 30, '#33505f', 3) + L.map(([a, b, c]) => r(x(a), y, (b - a) * 11.6, 30, c, 2)).join('');
      return frame() + t(10, 24, 'アメリカ東部の時刻で見ると（冬）', { a: 'start', b: 1, s: 13 }) + [0, 6, 12, 18, 24].map(h => line(`M${x(h)} 40V152`, '#d5dee2', 1.2) + t(x(h), 168, h + '時', { s: 12 })).join('') + bar(50, [[9, 17, '#f2b640']]) + bar(108, [[0, 6.5, '#f2b640'], [22.5, 24, '#f2b640']]) + t(60, 70, 'アメリカ', { a: 'end', b: 1, s: 12.5 }) + t(60, 128, 'インド', { a: 'end', b: 1, s: 12.5 }) + t(x(13), 70, '働く時間', { b: 1 }) + t(x(3.25), 128, '働く', { b: 1 }) + t(x(20.5), 70, '夜', { b: 1, w: 1 }) + t(x(14.5), 128, '夜', { b: 1, w: 1 }) + arrow(x(17.2), 84, x(22.4), 106, '#d7402f', 3) + t(x(17.4), 100, 'データを送る', { a: 'end', b: 1, s: 12.5, c: '#b5301f' }) + t(180, 190, '時差は10時間30分', { b: 1, s: 13 });
    }]
  };
  const f = k => k === 'read' ? read() : `<svg class="ff" viewBox="0 0 360 200" role="img" aria-label="${F[k][0]}">${F[k][1]()}</svg>`;
  /* 読み方。日本の2025年の点から、3つの辺へ線を引く */
  function read() {
    const v = window.JOBS.CN[window.JOBS.CN.length - 1], [a, b] = [v[1], v[2]], c = 100 - a - b, o = at(a, b), l = at(0, 100 - c), q = at(a, 0), m = at(100 - b, b);
    return wrap(grid() + arrow(o[0], o[1], l[0], l[1], G3, 2.6) + arrow(o[0], o[1], q[0], q[1], G1, 2.6) + arrow(o[0], o[1], m[0], m[1], G2, 2.6) + dot(o[0], o[1], 6.5, INK) + t(o[0] + 12, o[1] + 20, '中国', { a: 'start', b: 1, x: 'paint-order="stroke" stroke="#fff" stroke-width="3.5"' }) + [[l, c, G3, 30, -14], [q, a, G1, 42, -14], [m, b, G2, 4, -10]].map(([z, n, col, dx, dy]) => r(z[0] + dx - 19, z[1] + dy - 13, 38, 19, col, 4) + t(z[0] + dx, z[1] + dy + 1, Math.round(n) + '%', { b: 1, w: 1, s: 13 })).join(''), '三角グラフの読み方。中国の2025年');
  }
  f.tri = (L, sel, nm) => wrap(grid() + L.slice().sort((a, b) => (a === sel) - (b === sel)).map(k => path(k, nm(k), k === sel || L.length === 1, sel && k !== sel)).join(''), '産業別の就業者の割合の三角グラフ');
  /* クイズ用。点だけを打つ */
  f.point = v => { const [x, y] = at(v[1], v[2]); return wrap(grid() + dot(x, y, 8, '#d7402f') + t(x + 14, y + 5, 'ここ', { a: 'start', b: 1, x: 'paint-order="stroke" stroke="#fff" stroke-width="3.5"' }), '三角グラフの点'); };
  f.title = k => k === 'read' ? '三角グラフの読み方（中国、2025年）' : F[k][0]; f.keys = Object.keys(F).concat('read'); window.shopFig = f;
})();
