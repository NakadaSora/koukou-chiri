/* 農業のしくみの図。farmFig('qanat') で SVG の文字列を返す。
 * 数字のある図のうち、yield（FAOSTAT の小麦の収量）、climate（主な産地の気温と雨）、medyear（リスボンの雨）は実際の値、ほかは模式図 */
(function () {
  'use strict';
  const t = (x, y, s, o) => `<text x="${x}" y="${y}" class="ff-t${o && o.b ? ' ff-b' : ''}${o && o.w ? ' ff-w' : ''}" text-anchor="${(o && o.a) || 'middle'}">${s}</text>`;
  const r = (x, y, w, h, c, q) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q == null ? 3 : q}" fill="${c}"/>`;
  const p = (d, c, o) => `<path d="${d}" fill="${c || 'none'}"${o ? ' ' + o : ''}/>`;
  const line = (d, c, w, o) => p(d, 'none', `stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o ? ' ' + o : ''}`);
  const INK = '#1d1d1f', SOIL = '#d9bd8b', ROCK = '#b79b74', DARK = '#8d7758', GRASS = '#93b957', TREE = '#4d8b45', WATER = '#3e8fc4', SNOW = '#ffffff', WHEAT = '#dfbb55', RICE = '#6792e3', RED = '#c8281e';
  const arrow = (x1, y1, x2, y2, c, w) => {
    const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, k = 9;
    return line(`M${x1} ${y1}L${x2 - ux * k} ${y2 - uy * k}`, c, w || 2.6) + p(`M${x2} ${y2}L${x2 - ux * k * 1.3 - uy * k * .62} ${y2 - uy * k * 1.3 + ux * k * .62}L${x2 - ux * k * 1.3 + uy * k * .62} ${y2 - uy * k * 1.3 - ux * k * .62}Z`, c);
  };
  const tent = (x, y) => p(`M${x - 13} ${y}V${y - 8}Q${x} ${y - 21} ${x + 13} ${y - 8}V${y}Z`, '#fff', `stroke="${INK}" stroke-width="1.4"`) + r(x - 3, y - 8, 6, 8, RED, 0);
  const house = (x, y, c) => r(x - 9, y - 11, 18, 11, '#fff', 0) + p(`M${x - 12} ${y - 10}L${x} ${y - 20}L${x + 12} ${y - 10}Z`, c || RED);
  const tree = (x, y, s) => p(`M${x} ${y - 24 * (s || 1)}L${x + 8 * (s || 1)} ${y}H${x - 8 * (s || 1)}Z`, TREE);
  const beast = (x, y, c) => p(`M${x - 8} ${y - 9}h12l3 -4 4 2 -2 4 -2 1v6h-2.5v-4h-7v4h-2.5z`, c || INK);
  const months = (x, w, y) => Array.from({ length: 12 }, (_, i) => t(x + w * (i + .5), y, i + 1)).join('');
  /* 月をまたぐ帯。a 月から b 月まで。b<a なら年をまたぐ */
  const span = (x, w, y, h, a, b, c) => a <= b ? r(x + w * (a - 1), y, w * (b - a + 1), h, c, 4) : r(x, y, w * b, h, c, 4) + r(x + w * (a - 1), y, w * (13 - a), h, c, 4);

  const F = {
    move: ['遊牧と移牧のちがい', () =>
      r(0, 0, 360, 200, '#f3f0e6', 0) + p('M0 150H172V200H0Z', SOIL) + [22, 86, 150].map(x => p(`M${x - 24} 150Q${x} 138 ${x + 22} 150Z`, GRASS)).join('') + tent(22, 146) + beast(50, 148) + tent(146, 146) + beast(116, 148) +
      line('M30 112Q84 82 138 112', RED, 2.6) + p('M144 116L130 114L137 103Z', RED) + t(86, 24, '遊牧', { b: 1 }) + t(86, 44, '水平に動く') + t(86, 76, '家も家族も移る') + t(86, 182, '草がなくなると次の草地へ') +
      r(179, 0, 2, 200, '#fff', 0) + p('M181 200V160L232 150L282 62L302 52L324 70L360 118V200Z', ROCK) + p('M282 62L302 52L324 70L318 76L304 66L288 74Z', SNOW) + p('M236 143L262 97L274 102L252 148Z', GRASS) + house(206, 155, '#6e6e73') + beast(258, 118) +
      arrow(212, 128, 240, 92, RED) + t(216, 24, '移牧', { b: 1 }) + t(224, 44, '上下に動く') + t(338, 40, '夏は高地', { a: 'end' }) + t(220, 182, '冬はふもと')],
    burn: ['焼畑のめぐり', () => {
      const x = [48, 136, 224, 312], n = ['森を焼く', '作物をつくる', '休ませる', '森がもどる'], s = ['灰が肥料', '2〜3年', '草がはえる', '十数年後'];
      return r(0, 0, 360, 200, '#f3f0e6', 0) + x.map((c, i) => r(c - 38, 62, 76, 62, ['#5b4a3a', '#b98a52', '#c6cf8a', '#a9c98c'][i], 4) + t(c, 28, n[i], { b: 1 }) + t(c, 48, s[i])).join('') +
        [28, 48, 68].map(c => p(`M${c} 100q-10 -12 0 -28q2 9 7 12q6 8 -2 16z`, '#f07b2a')).join('') + [112, 128, 144, 160].map(c => line(`M${c} 112V96M${c} 102l-6 -7M${c} 102l6 -7`, TREE, 2.6)).join('') + [204, 224, 244].map(c => line(`M${c} 112l-4 -9M${c} 112V101M${c} 112l4 -9`, TREE, 2)).join('') +
        [288, 304, 322, 336].map((c, i) => tree(c, 114, i % 2 ? 1.3 : 1.05)).join('') + x.slice(0, 3).map(c => arrow(c + 39, 93, c + 50, 93, INK, 2)).join('') + line('M312 134V152H48V142', RED, 2.6) + p('M48 130L41 143H55Z', RED) + t(180, 176, '森がもどったら、また焼く') + t(180, 193, '人口がふえて休みが短くなると、土がやせる');
    }],
    qanat: ['カナート（地下水路）の断面', () =>
      r(0, 0, 360, 200, '#eaf4f8', 0) + p('M0 200V44L40 28L78 62L120 82L360 116V200Z', SOIL) + p('M0 44L40 28L62 48L44 46L30 54L14 48L0 56Z', SNOW) + p('M0 200V104Q60 112 96 124L200 200Z', '#9cc9e4') + p('M0 200V176L120 200Z', ROCK) + line('M84 128L300 114', WATER, 6) +
      [112, 146, 180, 214, 248].map(x => line(`M${x} ${80 + (x - 112) * .143}V${126 - (x - 84) * .065}`, '#6d5536', 4)).join('') + [306, 322, 338, 352].map(x => line(`M${x} ${108 + (x - 306) * .14}v-9M${x} ${102 + (x - 306) * .14}l-4 -4M${x} ${102 + (x - 306) * .14}l4 -4`, TREE, 2.4)).join('') + house(288, 106) +
      t(98, 26, '山の雪や雨', { a: 'start' }) + t(180, 62, 'たて穴（掘るとき、手入れのとき）') + t(322, 86, '畑と村', { b: 1 }) + t(238, 144, '地下の水路。蒸発しない', { b: 1 }) + t(56, 160, '地下水')],
    double: ['二期作と二毛作', () => {
      const x = 74, w = 23; return r(0, 0, 360, 200, '#f5f5f7', 0) + Array.from({ length: 13 }, (_, i) => r(x + w * i - .5, 34, 1, 126, '#e8e8ed', 0)).join('') + months(x, w, 26) + t(37, 72, '二期作', { b: 1 }) + t(37, 132, '二毛作', { b: 1 }) +
        span(x, w, 50, 34, 3, 6, RICE) + span(x, w, 50, 34, 7, 11, RICE) + t(x + w * 4, 72, '稲', { b: 1, w: 1 }) + t(x + w * 8.5, 72, '稲', { b: 1, w: 1 }) + span(x, w, 110, 34, 6, 10, RICE) + span(x, w, 110, 34, 11, 5, WHEAT) + t(x + w * 7.5, 132, '稲', { b: 1, w: 1 }) + t(x + w * 2.5, 132, '小麦', { b: 1 }) + t(x + w * 11, 132, '小麦', { b: 1 }) +
        t(180, 182, '月は例。同じ作物を2回か、ちがう作物を順にか');
    }],
    rotate: ['三圃式農業から輪作へ', bare => {
      const C = { 小麦: WHEAT, 大麦: '#d9d08a', 休閑: '#d3dbdf', かぶ: '#d993ba', 牧草: '#94c794' }, A = ['小麦', '大麦', '休閑'], B = ['小麦', 'かぶ', '大麦', '牧草'];
      const grid = (L, x, w, h) => L.map((_, y) => L.map((__, k) => { const n = L[(k + y) % L.length]; return r(x + k * w, 58 + y * h, w - 3, h - 3, C[n]) + t(x + k * w + w / 2 - 1.5, 58 + y * h + h / 2 + 3, n); }).join('')).join('');
      return r(0, 0, 360, 200, '#f5f5f7', 0) + t(66, 22, '三圃式農業', { b: 1 }) + t(66, 44, '3年に1度休む') + grid(A, 6, 40, 38) + arrow(134, 114, 162, 114, RED, 3) + t(264, 22, '輪作（混合農業）', { b: 1 }) + t(264, 44, bare ? '休みなし' : '休みなし。家畜のえさがふえる') + grid(B, 172, 46, 29) + t(66, 190, '下へ1年ずつ進む') + (bare ? '' : t(264, 190, 'かぶと牧草がえさになる'));
    }],
    medyear: ['リスボンの雨と、農作業', () => {
      const R = [95.8, 76.3, 73.7, 71.7, 51.7, 16.3, 2.3, 7.6, 35.5, 100.1, 132.0, 99.6], x = 74, w = 23;      // stations.js のリスボン
      return r(0, 0, 360, 200, '#f5f5f7', 0) + r(x + w * 5, 8, w * 4, 172, '#fdebd3', 0) + R.map((v, i) => r(x + w * i + 3, 92 - v * .56, w - 6, Math.max(1, v * .56), WATER, 2)).join('') + t(37, 62, '雨', { b: 1 }) + months(x, w, 109) + span(x, w, 118, 24, 11, 5, WHEAT) + t(37, 135, '小麦', { b: 1 }) + t(x + w * 2.5, 135, '育つ') + span(x, w, 150, 24, 5, 12, '#94c794') + t(37, 167, '木の実', { b: 1 }) + t(x + w * 8, 167, '育って、秋に収穫') + t(x + w * 7, 30, '夏は乾燥', { b: 1 }) + t(180, 194, '木の実はオリーブとぶどう');
    }],
    distance: ['市場からの距離と園芸農業', () =>
      r(0, 0, 360, 200, '#eef4ea', 0) + r(0, 116, 360, 12, '#9aa7ad', 0) + [20, 60, 100, 140, 180, 220, 260, 300, 340].map(x => r(x, 121, 16, 2, '#fff', 0)).join('') + [[10, 60], [28, 84], [46, 48], [62, 74]].map(([x, h]) => r(x, 116 - h, 15, h, '#6e6e73', 1)).join('') +
      [98, 112, 126, 140].map(x => r(x, 92, 10, 22, GRASS, 2)).join('') + p('M262 114V92Q290 72 318 92V114Z', '#dff1f8', `stroke="#7c8d96" stroke-width="1.6"`) + [276, 290, 304].map(x => line(`M${x} 112V98M${x} 103l-4 -4M${x} 103l4 -4`, TREE, 2.4)).join('') +
      r(196, 100, 26, 14, RED, 2) + r(186, 105, 10, 9, INK, 2) + `<circle cx="193" cy="115" r="3.6" fill="${INK}"/><circle cx="214" cy="115" r="3.6" fill="${INK}"/>` +
      t(50, 24, '都市（市場）', { b: 1 }) + t(124, 60, '近郊農業', { b: 1 }) + t(124, 80, '新しさ') + t(290, 38, '輸送園芸', { b: 1 }) + t(290, 58, '時期をずらす') + t(180, 152, '遠い産地は、暖かさや涼しさを使い、') + t(180, 172, '都市の近くで品薄な時期に出荷する')],
    pivot: ['センターピボット', () =>
      r(0, 0, 360, 200, '#eaf4f8', 0) + r(0, 0, 150, 200, '#d8c08e', 0) + [[38, 52], [112, 52], [38, 126], [112, 126]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="34" fill="${[GRASS, WHEAT, WHEAT, GRASS][i]}"/>` + line(`M${x} ${y}L${x + 33 * Math.cos(i * 1.3 - .5)} ${y + 33 * Math.sin(i * 1.3 - .5)}`, '#fff', 3) + `<circle cx="${x}" cy="${y}" r="3.4" fill="${INK}"/>`).join('') + t(75, 184, '空から見た畑') +
      r(150, 104, 210, 96, SOIL, 0) + r(150, 146, 210, 36, '#7db7d9', 0) + r(150, 182, 210, 18, DARK, 0) + r(149, 0, 2, 200, '#fff', 0) + line('M176 160V62', '#6e6e73', 4) + line('M176 64L344 64', '#6e6e73', 4) + [232, 288, 342].map(x => line(`M${x} 64V98`, '#6e6e73', 2.6) + `<circle cx="${x}" cy="99" r="4.6" fill="${INK}"/>`).join('') +
      [196, 212, 250, 268, 306, 322].map(x => line(`M${x} 68l-4 14M${x} 68l4 14`, WATER, 1.8, 'stroke-dasharray="3 4"')).join('') + [192, 208, 222, 246, 262, 276, 302, 318, 330].map(x => line(`M${x} 104v-10`, TREE, 2.4)).join('') + t(258, 28, '長い腕が回って水をまく', { b: 1 }) + t(258, 169, '地下水（帯水層）') + t(258, 128, 'くみすぎると水位が下がる')],
    yield: ['小麦1haあたりの収量（t）', () => {
      const Y = window.CROP_STATS.wheat.yield, N = window.COUNTRIES.names, L = ['GB', 'DE', 'FR', 'CN', 'IN', 'US', 'AU', 'KZ'], S = ['GB', 'DE', 'FR'], G = ['US', 'AU', 'KZ'];
      return r(0, 0, 360, 200, '#f5f5f7', 0) + L.map((c, i) => t(104, 21 + i * 21, N[c].replace('合衆国', ''), { a: 'end' }) + r(110, 9 + i * 21, Y[c] * 26, 15, S.includes(c) ? '#5d7e38' : G.includes(c) ? '#db9341' : '#8fa1aa', 3) + t(116 + Y[c] * 26, 21 + i * 21, Y[c].toFixed(1), { a: 'start', b: 1 })).join('') +
        r(216, 186, 11, 11, '#5d7e38', 2) + t(230, 196, '混合農業', { a: 'start' }) + r(290, 186, 11, 11, '#db9341', 2) + t(304, 196, '企業的', { a: 'start' }) + t(8, 196, '2022〜24年の平均', { a: 'start' });
    }],
    artesian: ['グレートアーテジアン盆地の断面', () =>
      r(0, 0, 360, 200, '#eaf4f8', 0) + p('M0 200V92H226Q262 88 286 58L306 46L330 72L360 96V200Z', SOIL) + p('M0 140Q150 142 226 118Q262 104 288 60L306 50L312 56Q286 112 240 138Q170 168 0 168Z', '#7db7d9') + p('M0 168Q170 168 240 138Q286 112 312 56L330 72L360 96V200H0Z', DARK) +
      line('M104 146V70', '#6e6e73', 5) + line('M104 72q-12 -14 -20 -2M104 72q12 -14 20 -2', WATER, 3) + r(136, 84, 34, 8, WATER, 2) + beast(186, 92) + beast(214, 92) + [288, 304, 320].map(x => line(`M${x} 14l-5 16`, WATER, 2.4)).join('') +
      t(72, 30, '掘り抜き井戸', { b: 1 }) + t(72, 50, '自分でふき出す') + t(200, 68, '家畜の水') + t(284, 44, '雨', { a: 'end', b: 1 }) + t(96, 160, '水を通す地層（地下水）') + t(110, 116, '水を通さない地層') + t(180, 190, '塩分があり、作物の灌漑には向かない', { w: 1 })],
    coast: ['プランテーションのしくみ', () =>
      r(0, 0, 360, 200, '#cfe4ef', 0) + p('M0 0H168Q196 60 176 104Q160 150 186 200H0Z', '#cddfa8') + [92, 114, 136].map(x => [66, 88, 110, 132].map(y => `<circle cx="${x}" cy="${y}" r="8" fill="${TREE}"/>`).join('')).join('') + [18, 38].map(x => [92, 108].map(y => r(x, y, 15, 11, WHEAT, 2)).join('')).join('') + house(34, 80, '#6e6e73') + r(164, 92, 22, 8, '#6e6e73', 1) +
      p('M212 104h54l-8 14h-38z', RED) + r(224, 92, 12, 12, '#fff', 1) + r(240, 95, 14, 9, '#6e6e73', 1) + arrow(196, 78, 292, 60, RED, 3) + arrow(292, 140, 196, 146, WATER, 3) +
      t(114, 28, '大農園', { b: 1 }) + t(114, 46, '1つの作物だけ') + t(34, 146, '自分たちの') + t(34, 164, '食べ物の畑') + t(326, 58, '先進国', { b: 1 }) + t(244, 48, '商品作物') + t(258, 168, '食料・工業製品') + t(130, 188, '値段は国際市場で決まる')],
    thunen: ['チューネンの考え（孤立国）', () => {
      const L = [['牧畜', '#e3cfa6'], ['三圃式', '#dfbb55'], ['穀草式', '#cdd38c'], ['輪栽式', '#94c794'], ['林業', '#5d7e38'], ['園芸・酪農', '#e6b5cd']];
      return r(0, 0, 360, 200, '#f5f5f7', 0) + L.map(([, c], i) => { const R = 168 - i * 26; return p(`M${180 - R} 178A${R} ${R} 0 0 1 ${180 + R} 178Z`, c, 'stroke="#fff" stroke-width="2"'); }).join('') + `<circle cx="180" cy="178" r="9" fill="${INK}"/>` +
        L.map(([n], i) => t(180, 178 - (168 - i * 26) + (i === 5 ? 18 : 18), n, { b: i === 5, w: i === 4 })).join('') + t(180, 196, '市場（都市）から遠いほど、輸送費がかかる');
    }],
    wheatcal: ['小麦の収穫期（おおよその月）', () => {
      const L = [['インド', 3, 5], ['中国', 5, 7], ['アメリカ（冬小麦）', 5, 7], ['フランス', 7, 8], ['ロシア・ウクライナ', 7, 8], ['カナダ（春小麦）', 8, 9], ['オーストラリア', 11, 1], ['アルゼンチン', 11, 1]], x = 128, w = 19;
      return r(0, 0, 360, 200, '#f5f5f7', 0) + Array.from({ length: 13 }, (_, i) => r(x + w * i - .5, 24, 1, 156, '#e8e8ed', 0)).join('') + months(x, w, 17) + L.map(([n, a, b], i) => t(122, 39 + i * 19.4, n, { a: 'end' }) + span(x, w, 27 + i * 19.4, 14, a, b, i > 5 ? RED : WHEAT)).join('') + r(150, 185, 11, 11, WHEAT, 2) + t(165, 195, '北半球', { a: 'start' }) + r(230, 185, 11, 11, RED, 2) + t(245, 195, '南半球', { a: 'start' });
    }]
  };
  /* 主な産地の年平均気温と年降水量。選んだ作物の産地だけを光らせる */
  function climate(code) {
    const C = window.CROP_CLIMATE, X = v => 34 + Math.min(3600, v) * .0885, Y = v => 172 - v * 5.1, used = [];
    used.push([34, 2, 136, 18], [262, 154, 360, 172]);
    const all = window.AGRI.cropPlaces, on = all.filter(q => q.of.includes(code)), dot = (q, a) => `<circle cx="${X(C[q.id][1])}" cy="${Y(C[q.id][0])}" r="${a ? 5.6 : 3.4}" fill="${a ? '#db9341' : '#c3ced3'}"${a ? ' stroke="#fff" stroke-width="1.6"' : ''}><title>${q.n}　${C[q.id][0]}℃、${C[q.id][1].toLocaleString()}mm</title></circle>`;
    const label = q => {
      const x = X(C[q.id][1]), y = Y(C[q.id][0]), n = q.n.replace(/（.*?）|の(沿岸|高地|平野|中下流|流域)$/g, ''), w = n.length * 12.4;
      for (const [dx, dy, a] of [[9, 4, 'start'], [-9, 4, 'end'], [0, -10, 'middle'], [0, 20, 'middle']]) {
        const l = a === 'start' ? x + dx : a === 'end' ? x + dx - w : x - w / 2, b = [l, y + dy - 11, l + w, y + dy + 3];
        if (b[0] < 34 || b[2] > 358 || b[1] < 2 || b[3] > 172 || used.some(u => b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1])) continue;
        used.push(b); return t(x + dx, y + dy, n, { a });
      }
      return '';
    };
    on.forEach(q => used.push([X(C[q.id][1]) - 7, Y(C[q.id][0]) - 7, X(C[q.id][1]) + 7, Y(C[q.id][0]) + 7]));
    return r(0, 0, 360, 200, '#f5f5f7', 0) + [0, 10, 20, 30].map(v => r(34, Y(v) - .5, 322, 1, '#e8e8ed', 0) + t(29, Y(v) + 4, v, { a: 'end' })).join('') + [500, 1000, 2000, 3000].map(v => r(X(v) - .5, 19, 1, 153, '#e8e8ed', 0) + t(X(v), 187, v)).join('') +
      all.filter(q => !on.includes(q)).map(q => dot(q)).join('') + on.map(q => dot(q, 1)).join('') + on.map(label).join('') + t(38, 14, '年平均気温（℃）', { a: 'start' }) + t(356, 167, '年降水量（mm）', { a: 'end' });
  }
  /* 入口のタブで使う、雨の量と農業の断面図（模式図）。左ほど乾き、右ほど雨が多い。見た目は start.css の .st-cell */
  function rain() {
    const cloud = 'M-46 32a19 19 0 0 1 2 -38a25 25 0 0 1 44 -15a23 23 0 0 1 38 14a20 20 0 0 1 4 39z', at = (x, y, s) => `<path class="cloud" transform="translate(${x} ${y}) scale(${s})" d="${cloud}"/>`;
    const drops = (L, y, h) => `<path class="rain" d="${L.map(x => `M${x} ${y}l${-h * .1} ${h}`).join('')}"/>`, X = [85, 255, 425, 595];
    const sheep = (x, y) => `<path d="M${x - 9} ${y}v-9M${x - 3} ${y}v-9M${x + 5} ${y}v-9M${x + 10} ${y}v-9" stroke="#20313a" stroke-width="2.6"/><ellipse cx="${x}" cy="${y - 15}" rx="15" ry="9.5" fill="#fff"/><circle cx="${x + 15}" cy="${y - 20}" r="5.5" fill="#20313a"/>`;
    const palm = x => `<path d="M${x} 262q5 -26 -1 -50" fill="none" stroke="#8a6a3c" stroke-width="5"/><path d="M${x} 212q-14 -14 -27 -3M${x} 212q-17 -1 -23 14M${x} 212q14 -14 27 -3M${x} 212q17 -1 23 14M${x} 212q1 -12 -5 -20" fill="none" stroke="#4fae6d" stroke-width="5" stroke-linecap="round"/>`;
    const wheat = Array.from({ length: 13 }, (_, i) => 354 + i * 11.8), rice = Array.from({ length: 11 }, (_, i) => 526 + i * 13.8);
    return `<svg class="st-cell" viewBox="0 0 680 366" role="img" aria-label="年降水量と農業の関係。250mm未満の砂漠はオアシス農業、250から500mmの草原は遊牧や牧畜、500から1000mmは畑作、1000mm以上は稲作">
      ${['dry', 'wet1', 'wet2', 'wet3'].map((c, i) => `<rect class="${c}" x="${i * 170}" width="170" height="270"/>`).join('')}
      <circle cx="85" cy="104" r="21" fill="#ffd35c"/><path d="M85 66v-12M85 142v12M47 104h-12M123 104h12M58 77l-8 -8M112 77l8 -8M58 131l-8 8M112 131l8 8" stroke="#ffd35c" stroke-width="4" stroke-linecap="round"/>
      ${at(255, 96, .72)}${drops([240, 268], 128, 40)}${at(425, 96, .95)}${drops([396, 416, 436, 456], 134, 62)}${at(562, 92, .84)}${at(630, 98, .84)}${drops([534, 552, 570, 588, 606, 624, 642, 660], 136, 78)}
      <path d="M0 282v-14q30 -16 64 -4q34 -14 62 1q22 -8 44 1v16z" fill="#dcae45"/><ellipse cx="112" cy="268" rx="34" ry="6" fill="#55b4e6"/>${palm(72)}${palm(136)}
      <rect x="170" y="266" width="170" height="16" fill="#8aa65a"/><path d="${[186, 200, 268, 284, 322].map(x => `M${x} 267l-3 -9M${x} 267l3 -9`).join('')}" stroke="#a9c873" stroke-width="2.4"/>
      <path d="M196 266v-15q19 -21 38 0v15z" fill="#fff"/><path d="M210 266v-12h10v12z" fill="#c8281e"/>${sheep(262, 266)}${sheep(306, 266)}
      <rect x="340" y="266" width="170" height="16" fill="#8d6b3f"/><path d="${wheat.map(x => `M${x} 267v-26`).join('')}" stroke="#e8b93a" stroke-width="2.4"/><path d="${wheat.map(x => `M${x} 243v-13`).join('')}" stroke="#ffd867" stroke-width="6" stroke-linecap="round"/>
      <rect x="510" y="264" width="170" height="18" fill="#3e8fc4"/><path d="${rice.map(x => `M${x} 267l-5 -17M${x} 267v-21M${x} 267l5 -17`).join('')}" stroke="#7fd06f" stroke-width="2.6" stroke-linecap="round"/>
      <path class="cut" d="M170 48V292M340 48V292M510 48V292"/>
      <g text-anchor="middle">${['砂漠', '草原', '畑', '水田'].map((n, i) => `<text x="${X[i]}" y="36">${n}</text>`).join('')}${['250mm', '500mm', '1000mm'].map((n, i) => `<text x="${170 * (i + 1)}" y="313">${n}</text>`).join('')}${['オアシス農業', '遊牧・牧畜', '畑作', '稲作'].map((n, i) => `<text class="b" x="${X[i]}" y="349">${n}</text>`).join('')}</g><text x="10" y="313">年降水量</text>
    </svg>`;
  }
  const wrap = (title, body) => `<svg class="ff" viewBox="0 0 360 200" role="img" aria-label="${title}">${body}</svg>`;
  window.farmFig = (k, arg) => k === 'climate' ? wrap('主な産地の気温と雨', climate(arg)) : wrap(F[k][0], F[k][1](arg));      // rotate の arg は、クイズで理由の文を出さないとき true
  window.farmFig.title = k => k === 'climate' ? '主な産地の気温と雨' : F[k][0];
  window.farmFig.kinds = Object.keys(F); window.farmFig.rain = rain;
})();
