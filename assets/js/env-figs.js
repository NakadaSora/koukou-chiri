/* 環境問題と災害のグラフと図。envFig('ppm') で SVG の文字列、envFig.title(k) で題名を返す。
 * ppm・temp・hole は実際の値（ENV_STATS）で、指すと年と値が出る（envFig.watch(要素) を1回よぶ）。
 * speed は計算した値。river・two・ph は、しくみをつかむための模式図 */
(function () {
  'use strict';
  const S = window.ENV_STATS, INK = '#1d1d1f', MUTE = '#6e6e73', GRID = '#e8e8ed', PALE = '#f5f5f7', RED = '#d7402f', BLUE = '#2f7fd0', ORG = '#e08a2e', PUR = '#7a5ad0', GRN = '#2f9d77', SEA = '#7db7d9';
  const t = (x, y, s, o) => `<text x="${x}" y="${y}" class="ff-t${o && o.b ? ' ff-b' : ''}${o && o.w ? ' ff-w' : ''}" text-anchor="${(o && o.a) || 'middle'}"${o && (o.s || o.c) ? ` style="${o.s ? `font-size:${o.s}px;` : ''}${o.c ? `fill:${o.c}` : ''}"` : ''}>${s}</text>`;
  const r = (x, y, w, h, c, q) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q == null ? 3 : q}" fill="${c}"/>`;
  const p = (d, c, o) => `<path d="${d}" fill="${c || 'none'}"${o ? ' ' + o : ''}/>`, line = (d, c, w, o) => p(d, 'none', `stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o ? ' ' + o : ''}`);
  const frame = c => r(0, 0, 360, 200, c || PALE, 0), n1 = v => Math.round(v * 10) / 10;
  /* 年ごとの折れ線（bar なら棒）。x は 36〜348、y は 22〜172 */
  const LINES = {
    ppm: { d: S.ppm, y0: 300, y1: 440, tick: [300, 350, 400], unit: 'ppm', color: RED, f: v => v.toFixed(1), end: v => Math.round(v) + 'ppm' },
    temp: { d: S.temp, y0: -.5, y1: 1.6, tick: [0, .5, 1, 1.5], unit: '℃', head: '℃（1880〜1900年の平均との差）', color: RED, bar: true, f: v => (v > 0 ? '+' : '') + v.toFixed(2), end: v => '+' + v.toFixed(1) + '℃' },
    hole: { d: S.ozone, y0: 0, y1: 3200, tick: [0, 1000, 2000, 3000], unit: '万km²', color: PUR, bar: true, f: v => v.toLocaleString(), end: () => '' }
  };
  const X = (L, y) => 40 + (y - L.d[0][0]) / (L.d[L.d.length - 1][0] - L.d[0][0]) * 304, Y = (L, v) => 172 - (v - L.y0) / (L.y1 - L.y0) * 150;
  const chart = (k, bare) => {      // bare: 単位と名前を出さない（クイズ用）
    const L = LINES[k], D = L.d, a = D[0][0], z = D[D.length - 1], w = 304 / (z[0] - a), ys = []; for (let y = Math.ceil(a / 20) * 20; y <= z[0]; y += 20) ys.push(y);
    return `<g data-line="${k}">` + frame() + L.tick.map(v => line(`M36 ${n1(Y(L, v))}H348`, v === 0 && L.bar ? '#8fa2ab' : GRID, 1) + t(33, n1(Y(L, v)) + 4, v.toLocaleString(), { a: 'end', s: 11, c: MUTE })).join('') + (bare ? '' : t(4, 13, L.head || L.unit, { a: 'start', s: 11.5, c: MUTE })) + ys.map(y => t(n1(X(L, y)), 190, y + (y === ys[0] ? '年' : ''), { s: 11.5, c: MUTE })).join('') +
      (L.bar ? D.map(([y, v]) => { const y1 = Y(L, Math.max(v, 0)), h = Math.abs(Y(L, v) - Y(L, 0)); return r(n1(X(L, y) - w * .36), n1(y1), n1(w * .72), n1(Math.max(h, .6)), v < 0 ? '#7fa9c9' : L.color, 0); }).join('') : line('M' + D.map(([y, v]) => `${n1(X(L, y))} ${n1(Y(L, v))}`).join('L'), L.color, 2.4) + `<circle cx="${n1(X(L, z[0]))}" cy="${n1(Y(L, z[1]))}" r="4" fill="${L.color}" stroke="#fff" stroke-width="2"/>` + t(n1(X(L, a)) + 4, n1(Y(L, D[0][1])) + 18, bare ? '' : Math.round(D[0][1]) + 'ppm', { a: 'start', b: 1, s: 13 })) +
      (L.end(z[1]) && !bare ? t(346, n1(Y(L, z[1])) - 9, `${z[0]}年 ${L.end(z[1])}`, { a: 'end', b: 1, s: 13 }) : '') + (k === 'hole' ? t(n1(X(L, 2000)), 20, '2000年が最大', { b: 1, s: 12.5 }) + line(`M${n1(X(L, 2000))} 24V30`, INK, 1.4) : '') + '<g class="ef-hit"></g><rect x="36" y="0" width="318" height="200" fill="transparent"/></g>';
  };
  const F = {
    ppm: ['二酸化炭素の濃さ（ハワイ・マウナロア山）', () => chart('ppm')], temp: ['世界の平均気温の変化', () => chart('temp')], hole: ['オゾンホールの、その年いちばん大きい面積', () => chart('hole')],
    ph: ['pHの数字が小さいほど、酸性が強い', () => { let s = frame(); const C = ['#c2352a', '#d75a2c', '#e58a2f', '#edb53a', '#e9d24b', '#c9d65a', '#86bf66', '#4fa88c'];
      for (let i = 0; i < 8; i++) s += r(14 + i * 41.6, 84, 40, 34, C[i], 2) + t(34 + i * 41.6, 107, i, { b: 1, s: 15, c: i < 2 || i > 6 ? '#fff' : INK }); const x = v => 34 + v * 41.6;
      const m = (v, y, a, b, up) => line(`M${x(v)} ${up ? y + 6 : y - 16}V${up ? 82 : 120}`, INK, 1.4) + t(x(v), up ? y - 12 : y, a, { b: 1, s: 13 }) + t(x(v), up ? y + 3 : y + 16, b, { s: 12, c: MUTE });
      return s + m(2.2, 50, 'レモン汁', '約2', 1) + m(5.6, 50, 'ふつうの雨', '5.6より大きい', 1) + m(5.05, 152, '日本の雨の平均', '5.05（2024年度）') + m(3, 152, '酢', '約3') + t(346, 192, '7が中性', { a: 'end', s: 12, c: MUTE }); }],
    two: ['海溝型と内陸型のちがい', () => { const R = [['', '海溝型', '内陸型'], ['規模', 'M8〜9もある', 'M7くらい'], ['ゆれる範囲', '広い', 'せまい'], ['ゆれ方', '長く続く', '短くはげしい'], ['津波', '来る', '海底なら来る'], ['くり返し', '数十〜数百年', '千年以上']];
      return frame() + R.map((a, j) => { const y = 6 + j * 32; return (j ? r(8, y, 344, 28, j % 2 ? '#ededf0' : '#fff', 4) : '') + a.map((s, i) => s ? t([20, 158, 282][i], y + 19, s, { a: i ? 'middle' : 'start', b: !j || !i, s: j ? 13 : 15, c: !j ? [INK, '#b8341f', '#8a4a26'][i] : INK }) : '').join(''); }).join(''); }],
    speed: ['津波の速さは、海の深さで決まる', () => { const D = [[4000, 713, 'ジェット機'], [500, 252, '新幹線'], [100, 113, '高速道路の車'], [10, 36, '短距離走の選手']];
      return frame() + t(8, 18, '海の深さ', { a: 'start', s: 12, c: MUTE }) + t(92, 18, '速さ（時速）と、同じくらいのもの', { a: 'start', s: 12, c: MUTE }) + D.map(([m, v, s], i) => { const y = 28 + i * 43, w = v / 713 * 150; return t(80, y + 22, m.toLocaleString() + 'm', { a: 'end', b: 1, s: 15 }) + r(90, y + 5, w, 24, BLUE, 3) + t(96 + w, y + 22, `約${Math.round(v / 10) * 10}km`, { a: 'start', b: 1, s: 13.5 }) + t(96 + w, y + 37, s, { a: 'start', s: 11.5, c: MUTE }); }).join(''); }],
    river: ['川の長さと、かたむき（模式図）', bare => { const sx = v => 34 + v / 1300 * 316, sy = v => 172 - v / 2800 * 140, D = [['常願寺川', 56, 2661, RED], ['信濃川', 367, 2475, ORG], ['セーヌ川', 777, 470, GRN], ['ライン川', 1233, 2345, BLUE]];
      return frame() + [0, 1000, 2000].map(v => line(`M34 ${sy(v)}H350`, GRID, 1) + t(31, sy(v) + 4, v.toLocaleString(), { a: 'end', s: 10.5, c: MUTE })).join('') + t(2, 13, '標高（m）', { a: 'start', s: 11, c: MUTE }) + [0, 400, 800, 1200].map(v => t(sx(v), 188, v ? v + (v === 1200 ? 'km' : '') : '海', { s: 11, c: MUTE })).join('') +
        D.map(([n, L, H, c]) => { let d = ''; for (let i = 0; i <= 30; i++) { const u = i / 30; d += `${i ? 'L' : 'M'}${n1(sx(L * u))} ${n1(sy(H * Math.pow(u, n === 'ライン川' ? 6 : 2.3)))}`; } return line(d, c, 3); }).join('') + (bare ? [['ア', 62, 34], ['イ', 138, 52], ['ウ', 216, 138], ['エ', 306, 66]].map(([s, x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="${INK}"/>` + t(x, y + 5, s, { b: 1, w: 1, s: 13 })).join('') : t(56, 32, '常願寺川', { a: 'start', b: 1, s: 13 }) + t(56, 46, '（富山県）56km', { a: 'start', s: 11.5, c: MUTE }) + t(130, 62, '信濃川 367km', { a: 'start', b: 1, s: 13 }) + t(214, 136, 'セーヌ川（フランス）', { b: 1, s: 13 }) + t(316, 82, 'ライン川', { a: 'end', b: 1, s: 13 })); }]
  };
  const envFig = (k, bare) => `<svg viewBox="0 0 360 200" class="tr-g" role="img" aria-label="${bare ? (LINES[k] ? '年ごとの変化のグラフ' : '図') : F[k][0]}">${bare && LINES[k] ? chart(k, 1) : F[k][1](bare)}</svg>`;
  envFig.title = k => F[k][0]; envFig.has = k => !!F[k];
  envFig.watch = el => {
    const off = () => el.querySelectorAll('.ef-hit').forEach(g => { g.innerHTML = ''; });
    el.addEventListener('pointermove', e => {
      const g = e.target.closest && e.target.closest('[data-line]'); if (!g) { off(); return; }
      const L = LINES[g.dataset.line], b = g.ownerSVGElement.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 360, i = Math.max(0, Math.min(L.d.length - 1, Math.round((x - 40) / 304 * (L.d[L.d.length - 1][0] - L.d[0][0]))));
      let q = L.d[i]; const want = L.d[0][0] + i; if (q[0] !== want) q = L.d.reduce((m, d) => Math.abs(d[0] - want) < Math.abs(m[0] - want) ? d : m);
      const px = X(L, q[0]), tx = Math.max(76, Math.min(284, px)), s = `${q[0]}年　${L.f(q[1])}${L.unit}`; g.querySelector('.ef-hit').innerHTML = line(`M${n1(px)} 40V172`, INK, 1.2) + `<circle cx="${n1(px)}" cy="${n1(Y(L, q[1]))}" r="4" fill="${INK}" stroke="#fff" stroke-width="2"/>` + r(tx - 72, 30, 144, 24, INK, 4) + t(tx, 47, s, { b: 1, w: 1, s: 13 });
    });
    el.addEventListener('pointerleave', off);
  };
  window.envFig = envFig;
})();
