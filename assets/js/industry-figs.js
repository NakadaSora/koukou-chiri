/* 資源と工業のしくみの図。indFig('oil') で SVG の文字列を返す。
 * rare・car・mix は実際の統計（resource-stats.js、power.js）、ほかは模式図 */
(function () {
  'use strict';
  const t = (x, y, s, o) => `<text x="${x}" y="${y}" class="ff-t${o && o.b ? ' ff-b' : ''}${o && o.w ? ' ff-w' : ''}" text-anchor="${(o && o.a) || 'middle'}">${s}</text>`;
  const r = (x, y, w, h, c, q) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q == null ? 3 : q}" fill="${c}"/>`;
  const p = (d, c, o) => `<path d="${d}" fill="${c || 'none'}"${o ? ' ' + o : ''}/>`;
  const line = (d, c, w, o) => p(d, 'none', `stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o ? ' ' + o : ''}`);
  const dot = (x, y, q, c, o) => `<circle cx="${x}" cy="${y}" r="${q}" fill="${c}"${o ? ' ' + o : ''}/>`;
  const INK = '#1d1d1f', PALE = '#f5f5f7', SKY = '#eaf4f8', SOIL = '#d9bd8b', ROCK = '#b79b74', DARK = '#8d7758', GRASS = '#93b957', TREE = '#4d8b45', WATER = '#3e8fc4', SEA = '#a9d2e8', RED = '#c8281e', STEEL = '#6e6e73', GOLD = '#e0a52c', COAL = '#39454c', IRON = '#b5533c';
  const arrow = (x1, y1, x2, y2, c, w) => {
    const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, k = 9;
    return line(`M${x1} ${y1}L${x2 - ux * k} ${y2 - uy * k}`, c, w || 2.6) + p(`M${x2} ${y2}L${x2 - ux * k * 1.3 - uy * k * .62} ${y2 - uy * k * 1.3 + ux * k * .62}L${x2 - ux * k * 1.3 + uy * k * .62} ${y2 - uy * k * 1.3 - ux * k * .62}Z`, c);
  };
  const mill = (x, y, s) => { const k = s || 1; return r(x, y - 20 * k, 34 * k, 20 * k, STEEL, 1) + r(x + 4 * k, y - 36 * k, 6 * k, 18 * k, STEEL, 0) + r(x + 15 * k, y - 32 * k, 6 * k, 14 * k, STEEL, 0) + r(x + 5 * k, y - 11 * k, 6 * k, 6 * k, '#ffd35c', 0) + r(x + 16 * k, y - 11 * k, 6 * k, 6 * k, '#ffd35c', 0); };
  const ship = (x, y, c) => p(`M${x} ${y}h52l-7 12h-38z`, c || RED) + r(x + 6, y - 9, 9, 9, '#fff', 1);
  const city = (x, y) => [[0, 38], [13, 56], [27, 30], [39, 46]].map(([a, h]) => r(x + a, y - h, 11, h, STEEL, 1)).join('');
  const heap = (x, y, c, k) => p(`M${x - 15 * (k || 1)} ${y}L${x} ${y - 17 * (k || 1)}L${x + 15 * (k || 1)} ${y}Z`, c);
  const bolt = (x, y, k) => p(`M${x} ${y}l${-9 * k} ${15 * k}h${7 * k}l${-4 * k} ${13 * k}l${13 * k} ${-18 * k}h${-7 * k}l${5 * k} ${-10 * k}z`, '#f2b400');

  const F = {
    oil: ['油田の断面（背斜構造）', () => {
      const arc = (y, h) => `M0 ${y}Q90 ${y} 180 ${y - h}Q270 ${y} 360 ${y}`;
      return r(0, 0, 360, 200, SKY, 0) + p('M0 66H360V200H0Z', SOIL) + p(`M0 122Q90 118 180 74Q270 118 360 122V200H0Z`, ROCK) + p('M0 150Q90 146 180 102Q270 146 360 150V200H0Z', '#7db7d9') + p('M93 135Q140 122 180 102Q220 122 267 135Z', '#2d3338') + p('M143 118Q162 110 180 102Q198 110 217 118Z', '#ffd35c') +
        p('M0 178Q90 174 180 132Q270 174 360 178V200H0Z', DARK) + line('M180 66V126', '#fff', 3) + line('M168 66L180 22L192 66M172 50H188M175 38H185', INK, 2.4) + t(214, 34, '油井', { a: 'start', b: 1 }) + t(62, 98, '水を通さない地層') + t(72, 166, '水') + t(290, 112, '石油をふくむ層', { a: 'middle' }) + line('M284 116L250 130', INK, 1.6) + t(254, 90, 'ガス', { a: 'start', b: 1 }) + line('M252 88L206 110', INK, 1.6) + t(180, 194, '軽い順に、ガス・石油・水と上から重なる', { w: 1 });
    }],
    lng: ['天然ガスの2つの運び方', () => {
      const plant = (x, n) => r(x - 20, 60, 40, 28, STEEL, 3) + dot(x - 8, 60, 9, '#e8edf0') + dot(x + 9, 60, 9, '#e8edf0') + t(x, 34, n, { b: 1 });
      return r(0, 0, 360, 200, PALE, 0) + p('M108 88H250V104H108Z', SEA) + dot(24, 74, 15, '#ffd35c') + t(28, 34, 'ガス田', { b: 1 }) + arrow(42, 74, 62, 74, INK, 2) + plant(88, '液化') + ship(152, 84) + [178, 190].map(x => dot(x, 80, 7, '#fff', `stroke="${RED}" stroke-width="2"`)).join('') + t(180, 34, 'LNG船', { b: 1 }) + arrow(114, 74, 144, 74, INK, 2) + arrow(212, 74, 238, 74, INK, 2) + plant(264, 'ガスにもどす') + city(308, 88) +
        t(156, 124, '約−162℃で液体になり、体積は600分の1') + r(0, 136, 360, 1.5, '#e8e8ed', 0) + dot(24, 164, 15, '#ffd35c') + line('M42 164H296', WATER, 7) + [90, 150, 210, 270].map(x => r(x - 3, 158, 6, 12, STEEL, 1)).join('') + city(306, 178) + t(168, 152, 'パイプライン', { b: 1 }) + t(168, 192, '陸続きなら、気体のまま送る');
    }],
    orebody: ['大地の古さと、とれる資源', () =>
      r(0, 0, 360, 200, SKY, 0) + p('M0 128H118V200H0Z', SOIL) + p('M121 132Q140 104 158 118Q180 92 204 116Q222 104 239 130V200H121Z', '#a9bf83') + p('M242 134L262 92L276 106L300 50L322 96L336 84L360 132V200H242Z', ROCK) + p('M300 50L291 71L300 66L309 72Z', '#fff') + r(119, 0, 2, 200, '#fff', 0) + r(240, 0, 2, 200, '#fff', 0) +
      p('M18 128L32 146H86L100 128Z', IRON) + line('M24 136H94', '#e9c9a0', 1.6) + r(136, 142, 88, 9, COAL, 1) + r(136, 158, 88, 6, COAL, 1) + [[284, 122], [308, 116], [318, 138], [292, 144]].map(([x, y]) => p(`M${x} ${y - 7}l7 7l-7 7l-7 -7z`, '#e58a2b')).join('') +
      t(60, 24, '安定陸塊', { b: 1 }) + t(60, 44, '平ら') + t(180, 24, '古期造山帯', { b: 1 }) + t(180, 44, 'なだらか') + t(284, 24, '新期造山帯', { b: 1 }) + t(272, 44, 'けわしい') + t(60, 180, '鉄鉱石', { b: 1 }) + t(180, 184, '石炭', { b: 1 }) + t(300, 180, '銅・銀', { b: 1 })],
    laterite: ['ボーキサイトのでき方', () =>
      r(0, 0, 360, 200, SKY, 0) + r(0, 76, 360, 34, IRON, 0) + r(0, 110, 360, 40, '#d99a6c', 0) + r(0, 150, 360, 50, DARK, 0) + [40, 74, 108, 142].map(x => line(`M${x} 20l-8 26`, WATER, 2.6)).join('') + p('M206 76V44M206 44', INK) + [200, 236, 272, 308, 340].map((x, i) => r(x - 3, 50, 6, 26, '#7a5a3c', 1) + dot(x, 44 - i % 2 * 6, 15, TREE)).join('') + [64, 124].map(x => arrow(x, 96, x, 140, WATER, 2.6)).join('') +
      t(92, 66, '高温と、大量の雨', { b: 1 }) + t(236, 98, 'アルミニウムが残る', { b: 1, w: 1 }) + t(236, 135, '岩が風化した層') + t(180, 180, 'もとの岩', { w: 1 }) + t(26, 134, '流れる') + t(26, 118, '水に')],
    alum: ['アルミニウムができるまで', () =>
      r(0, 0, 360, 200, PALE, 0) + heap(54, 108, IRON, 2.6) + heap(172, 108, '#e4e9ec', 2) + p('M136 108H208', INK) + r(280, 88, 48, 20, '#aab6bd', 2) + r(288, 74, 32, 14, '#c3ccd1', 2) + arrow(98, 92, 132, 92, INK) + arrow(210, 92, 270, 92, INK) + bolt(240, 34, 1.7) + t(54, 34, 'ボーキサイト', { b: 1 }) + t(172, 34, 'アルミナ', { b: 1 }) + t(304, 34, 'アルミ', { b: 1 }) + t(54, 130, '約4t') + t(172, 130, '約2t') + t(304, 130, '1t') +
      r(16, 146, 328, 42, '#fff4d6', 6) + t(180, 164, '最後に大量の電気を使う') + t(180, 181, 'だから、水力や天然ガスで電気の安い国でつくる')],
    battery: ['電池の材料は、どこから？', () =>
      r(0, 0, 360, 200, PALE, 0) + [['リチウム', 'オーストラリア・チリ', '#8fb4d8'], ['コバルト', 'コンゴ民主共和国', '#6f8fd6'], ['ニッケル', 'インドネシア', '#8fae7a']].map(([n, c, k], i) => r(8, 14 + i * 60, 156, 50, '#fff', 6) + r(8, 14 + i * 60, 7, 50, k, 2) + t(24, 35 + i * 60, n, { a: 'start', b: 1 }) + t(24, 54 + i * 60, c, { a: 'start' }) + arrow(167, 39 + i * 60, 192, 82 + i * 18, INK, 2)).join('') +
      r(196, 76, 58, 46, '#3f9b6b', 5) + r(214, 69, 22, 8, '#3f9b6b', 2) + bolt(226, 84, 1.1) + t(225, 142, '電池', { b: 1 }) + arrow(258, 92, 288, 66, INK, 2) + arrow(258, 106, 288, 132, INK, 2) + r(306, 30, 26, 48, INK, 4) + r(309, 35, 20, 36, SEA, 1) + t(319, 96, 'スマホ') + p('M290 146v-10l10 -2l8 -12h24l10 13l10 2v9z', RED) + dot(304, 146, 6, INK) + dot(338, 146, 6, INK) + t(320, 170, '電気自動車')],
    steel: ['製鉄所は、内陸から臨海部へ', () =>
      r(0, 0, 360, 200, SKY, 0) + p('M0 130Q60 92 108 126L176 132V200H0Z', GRASS) + p('M0 160H176V200H0Z', SOIL) + r(14, 150, 60, 12, COAL, 1) + heap(118, 132, IRON, .9) + mill(70, 128, 1.05) + p('M184 128H268L276 146H360V200H184Z', SOIL) + r(270, 132, 90, 34, SEA, 0) + mill(208, 128, 1.05) + ship(294, 122) + heap(326, 122, IRON, .7) + r(179, 0, 2, 200, '#fff', 0) +
      t(88, 24, '昔：原料のある内陸', { b: 1 }) + t(88, 46, '重い石炭と鉄鉱石のそば') + t(270, 24, '今：港のある臨海部', { b: 1 }) + t(270, 46, '輸入した原料をすぐ使う') + t(44, 181, '石炭') + t(134, 154, '鉄鉱石') + t(270, 186, '製品も、船でそのまま輸出')],
    car: ['自動車の生産台数の移り変わり', bare => {
      const H = window.RES_STATS.car.history, X = y => 40 + (y - 1960) * 4.05, Y = v => 172 - v * .0425, L = [['US', 'アメリカ', '#2f6fd0', 246, 118], ['JP', '日本', '#c8281e', 170, 104], ['DE', 'ドイツ', '#7a8a92', 128, 166], ['CN', '中国', '#d98a12', 250, 56]];
      return r(0, 0, 360, 200, PALE, 0) + [0, 1000, 2000, 3000].map(v => r(40, Y(v) - .5, 312, 1, '#e8e8ed', 0) + t(36, Y(v) + 4, v, { a: 'end' })).join('') + [1960, 1980, 2000, 2020].map(y => t(X(y), 190, y)).join('') + t(4, 14, '万台', { a: 'start' }) +
        L.map(([c, , k]) => line('M' + H.years.map((y, i) => `${X(y).toFixed(1)} ${Y(H[c][i]).toFixed(1)}`).join('L'), k, 3)).join('') + t(256, 66, bare ? 'ウ' : '中国', { b: 1, a: 'end' }) + t(212, 114, bare ? 'ア' : 'アメリカ', { b: 1 }) + t(118, 114, bare ? 'イ' : '日本', { b: 1 }) + t(300, 168, 'ドイツ', { b: 1 }) +
        [['CN', 7]].map(([c, i]) => dot(X(H.years[i]), Y(H[c][i]), 4, '#d98a12')).join('') + t(318, 22, '3453', { b: 1, a: 'end' }) + line('M112 118L122 124', '#c8281e', 2) + line('M204 118L196 128', '#2f6fd0', 2);
    }],
    shift: ['組み立て工場の移り変わり', () => {
      const X = y => 12 + (y - 1950) * 4.4, L = [['日本', 1950, 1985, '#c8281e', 1], ['アジアNIEs', 1965, 1995, '#8a5bc7', 1], ['マレーシア・タイ', 1980, 2008, '#2f7fd6', 1], ['中国', 1988, 2020, '#e9a62a'], ['ベトナム・バングラデシュ', 1998, 2027, '#79c26a']];
      return r(0, 0, 360, 200, PALE, 0) + [1960, 1980, 2000, 2020].map(y => r(X(y), 8, 1, 164, '#e8e8ed', 0) + t(X(y), 190, y)).join('') + L.map(([n, a, b, c, w], i) => { const long = n.length > 9, x = X(a), W = X(b) - x; return r(x, 10 + i * 33, W, 26, c, 5) + (long ? t(x - 6, 28 + i * 33, n, { a: 'end', b: 1 }) : t(x + W / 2, 28 + i * 33, n, { b: 1, w })); }).join('') + t(4, 122, '', { a: 'start' });
    }],
    weber: ['軽くなるか、重くなるか', bare => {
      const box = (x, y, k, c, n, w) => r(x - k / 2, y - k, k, k, c, 3) + t(x, y + 17, n) ;
      return r(0, 0, 360, 200, PALE, 0) + r(0, 99, 360, 1.5, '#e8e8ed', 0) + t(32, 44, '鉄鋼', { b: 1 }) + t(32, 142, 'ビール', { b: 1 }) + box(106, 70, 50, IRON, '鉄鉱石・石炭') + arrow(140, 46, 172, 46, INK) + box(196, 70, 24, '#aab6bd', '鉄') + box(94, 168, 20, GOLD, '大麦') + t(116, 163, '＋') + box(138, 168, 28, SEA, '水') + arrow(158, 150, 178, 150, INK) + box(204, 168, 42, '#e9b949', 'ビール') + (bare ? '' :
        r(238, 18, 114, 62, '#fff1ea', 6) + t(295, 38, '軽くなる') + t(295, 58, '原料のそば', { b: 1 }) + t(295, 74, 'でつくる') + r(238, 116, 114, 62, '#fff7dc', 6) + t(295, 136, '重くなる') + t(295, 156, '飲む人のそば', { b: 1 }) + t(295, 172, 'でつくる'));
    }],
    chain: ['スマートフォンの国際分業', bare => {
      const x = [46, 136, 226, 316], n = ['設計', '部品', '組み立て', '売る'], s = [['アメリカ'], ['台湾・韓国', '日本'], ['中国・インド', 'ベトナム'], ['世界の市場']], c = ['#4a7df0', '#5fae2e', '#e667a5', '#f7c843'];
      return r(0, 0, 360, 200, PALE, 0) + x.map((v, i) => r(v - 38, 52, 76, 58, c[i], 6) + t(v, 34, n[i], { b: 1 }) + s[i].map((q, j) => t(v, 132 + j * 18, q)).join('')).join('') + r(30, 68, 32, 22, '#fff', 2) + r(24, 92, 44, 5, '#fff', 2) + r(120, 66, 32, 30, INK, 3) + [126, 134, 142].map(v => r(v, 61, 3, 5, INK, 0) + r(v, 96, 3, 5, INK, 0)).join('') + r(210, 62, 14, 30, INK, 3) + r(228, 62, 14, 30, INK, 3) + r(204, 94, 44, 5, '#fff', 2) + r(306, 62, 20, 38, INK, 3) + r(309, 66, 14, 28, SEA, 1) +
        [0, 1, 2].map(i => arrow(x[i] + 40, 81, x[i + 1] - 40, 81, INK, 2)).join('') + (bare ? '' : t(180, 184, '得意な国が、少しずつ受けもつ'));
    }],
    plants: ['発電所は、どこにある？', () =>
      r(0, 0, 360, 200, SKY, 0) + p('M0 200V70L34 38L62 74L92 104L124 120H230V200Z', '#a9bf83') + p('M26 46L34 38L46 54L36 52Z', '#fff') + p('M230 120V200H360V134H238Z', SEA) + p('M230 200V120H240L246 200Z', SOIL) + p('M62 92L92 104V118H62Z', WATER) + r(90, 98, 6, 26, '#e4e9ec', 0) + city(136, 120) + mill(196, 120, .85) + p('M104 120q4 -18 4 -26h14q0 8 4 26z', '#fff', `stroke="${STEEL}" stroke-width="1.4"`) + '' +
      [282, 318].map((x, i) => line(`M${x} 140V${84 + i * 8}`, '#fff', 3.4) + [0, 120, 240].map(a => line(`M${x} ${84 + i * 8}l${20 * Math.sin((a + i * 40) * Math.PI / 180)} ${-20 * Math.cos((a + i * 40) * Math.PI / 180)}`, '#fff', 3)).join('')).join('') +
      t(82, 30, '水力は山', { a: 'start', b: 1 }) + line('M96 36L92 94', INK, 1.4) + t(208, 54, '火力は都市の臨海部', { b: 1 }) + line('M212 60L213 82', INK, 1.4) + t(300, 160, '風力は風の強い', { b: 1 }) + t(300, 178, '海や平地', { b: 1 }) + t(114, 148, '原子力は、都市から') + t(114, 166, 'はなれた水辺') + t(114, 188, '地熱は、火山の近く')]
  };
  /* 1位の国の割合。選んだ資源を目立たせる */
  function rare(code) {
    const S = window.RES_STATS, N = window.COUNTRIES.names, R = window.IND.res, base = ['tungsten', 'cobalt', 'rare', 'platinum', 'nickel', 'chrome', 'iron', 'diamond', 'copper', 'gold'];
    let L = base.slice(); if (code && !L.includes(code)) L.splice(L.length - 1, 1, code); L.sort((a, b) => S[b].prod.s[0][1] - S[a].prod.s[0][1]);
    return r(0, 0, 360, 200, PALE, 0) + L.map((c, i) => { const [k, v] = S[c].prod.s[0], y = 6 + i * 19, on = !code || c === code; return t(92, y + 13, R[c].name, { a: 'end', b: c === code }) + r(98, y + 2, v * 1.62, 14, on ? '#d9992c' : '#c3ced3', 3) + t(103 + v * 1.62, y + 13, `${N[k].replace('民主共和国', '民主').replace('共和国', '').replace('合衆国', '')} ${Math.round(v)}%`, { a: 'start', b: c === code }); }).join('');
  }
  /* 発電の内わけ。arg は電源の記号か、国の記号 */
  const SRC = ['coal', 'gas', 'hydro', 'nuke', 'wind', 'geo', 'bio'], color = k => k === 'bio' ? '#a9b4b9' : window.IND.power[k].color;
  function mix(arg, codes) {
    const P = window.POWER, N = window.COUNTRIES.names, L = codes || ['WORLD', 'CN', 'US', 'IN', 'JP', 'DE', 'FR', 'CA', 'BR', 'NO'], h = Math.min(26, 190 / L.length);
    return r(0, 0, 360, 200, PALE, 0) + L.map((c, i) => { let x = 84; const y = 6 + i * h; return t(78, y + h / 2 + 3, c === 'WORLD' ? '世界' : N[c].replace('合衆国', ''), { a: 'end', b: c === arg || c === 'WORLD' }) + P.c[c].slice(0, 7).map((v, j) => { const w = v * 2.68, q = v ? r(x, y + 1, Math.max(0, w - 1), h - 5, color(SRC[j]), 0).replace('/>', ` opacity="${SRC.includes(arg) && arg !== SRC[j] ? .22 : 1}"/>`) + (v >= 14 && (!SRC.includes(arg) || arg === SRC[j]) ? t(x + w / 2, y + h / 2 + 3, Math.round(v), { b: 1 }) : '') : ''; x += w; return q; }).join(''); }).join('');
  }
  const wrap = (title, body, h) => `<svg class="ff" viewBox="0 0 360 ${h || 200}" role="img" aria-label="${title}">${body}</svg>`, T = { rare: '産出1位の国がしめる割合', mix: '発電の内わけ（%）' };
  window.indFig = (k, a, b) => k === 'rare' ? wrap(T.rare, rare(a)) : k === 'mix' ? wrap(T.mix, mix(a, b), b && b.length < 7 ? 12 + b.length * 26 : 200) : wrap(F[k][0], F[k][1](a === true));      // a が true なら、クイズで答える前の図（答えにつながる字を出さない）
  window.indFig.title = k => T[k] || F[k][0];
  window.indFig.kinds = Object.keys(F);
})();
