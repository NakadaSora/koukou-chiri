/* 日本の災害の「しくみの図」10種類。使い方は mech.js と同じ（MECH.fig('trench', 0.5)） */
(function () {
  'use strict';
  const { G, mix, mixc, cl, rnd, P, L, R, C, E, T, at, fade, poly, curve, arrow, flow, tag, cloud, house, block, tree, pine, car, man, fish, boat, sun, rain, snow, smoke, waves, shake, SKY, n1 } = window.MECH.kit;
  const SEA = '#5ba6cd', RED = '#a52c1f', F = {}, range = (a, b, d) => { const o = []; for (let x = a; x <= b; x += d) o.push(x); return o; };
  const IN = u => G(u, .34, .8), OUT = u => 1 - G(u, 0, .3); /* 説明の札は、前のものが消えてから出す */
  const steps = t => [G(t, 0, .22), G(t, .26, .48), G(t, .51, .74), G(t, .76, 1)];
  /* 稲。k は実の入り具合 0〜1、w は病気や水びたし */
  const rice = (x, y, s, k, col) => at(x, y, s, L('M0 0Q-2 -14 -9 -21M0 0Q0 -16 1 -26M0 0Q3 -14 9 -20', col || '#5f9a3c', 2.2) + (k > .05 ? C(-10, -19, 3 * k, '#e0b93a') + C(-8, -16, 3 * k, '#e0b93a') + C(3, -24, 3 * k, '#e0b93a') + C(11, -17, 3 * k, '#e0b93a') + C(9, -14, 3 * k, '#e0b93a') : ''));

  /* ==== 海溝型の地震 ==== */
  F.trench = { fx: [740, 340, 500, 575], draw(t) {
    const [a, b, c, d] = steps(t), jit = c > .05 && c < .95 ? Math.sin(t * 520) * 4 * Math.sin(c * Math.PI) : 0; let s = SKY();
    /* ひずみ：引きずりこまれるときは先が下がり、はね上がると上がる */
    const tip = b * 26 * (1 - c) - c * 16, dy = x => { const u = G(x, 330, 580), h = G(x, 150, 330) * (1 - G(x, 330, 470)); return u * tip - h * (b * 13 * (1 - c) - c * 5); };
    const slab = x => x >= 600 ? 292 : 292 + Math.pow((600 - x) / 360, 1.35) * 168, xs = range(0, 580, 10), g0 = x => x < 180 ? mix(150, 168, x / 180) : x < 300 ? mix(168, 194, G(x, 180, 300)) : mix(194, 262, G(x, 296, 590));
    const top = xs.map(x => [x + G(x, 330, 580) * (-14 * b * (1 - c)) + jit * .5, g0(x) + dy(x) + jit]), sl = range(0, 1000, 20).map(x => [x, slab(x)]).filter(p => p[1] < 470);
    /* 海 */
    const sea = x => { const u = x - 520; let h = -Math.exp(-(u * u) / 9000) * 26 * c * (1 - d); [-1, 1].forEach(k => { const m = 520 + k * d * (k < 0 ? 190 : 330), v = x - m; h -= Math.exp(-(v * v) / 1500) * 17 * d * (k < 0 ? 1.25 : 1); }); return 190 + h; };
    s += P(poly(range(286, 1000, 8).map(x => [x, sea(x)])) + 'V460H286Z', SEA) + L(poly(range(300, 1000, 8).map(x => [x, sea(x)])), '#fff', 3, 'opacity=".75"');
    /* マントルと2枚のプレート */
    s += P(poly(sl) + 'L1000 460H200Z', '#d98a5a') + P(poly(sl.concat(sl.slice().reverse().map(([x, y]) => [x, y + 46])), true), '#7d8f8a', 'stroke="#46544f" stroke-width="2"') + P(poly(sl.concat(sl.slice().reverse().map(([x, y]) => [x, y + 9])), true), '#4f6660');
    const back = sl.filter(p => p[0] <= 590).reverse(); s += P(poly(top.concat(back)) + 'L0 460V150Z', '#c7a56f', 'stroke="#7a5b34" stroke-width="2"') + L(poly(top.filter(p => p[0] < 304)), '#8fbf6a', 7);
    [70, 250].forEach(y => { s += L(poly(xs.filter(x => slab(x) > g0(x) + y * .3 + 24 && x < 520).map(x => [x, g0(x) + dy(x) + y * .3 + 20])), '#a98556', 2, 'opacity=".7"'); });
    s += pine(40, 156, 1) + pine(76, 160, .8) + block(150, 172 + dy(160) + jit, 34, 48, '#8b97a0', jit * .8) + house(230, 180 + dy(230) + jit, .9, 0, jit) + house(272, 190 + dy(272) + jit, .8, 0, jit);
    s += boat(660, sea(660) + 2, .8);
    for (let i = 0; i < 3; i++) s += arrow([[960 - i * 120 - (t * 260) % 40, 316], [890 - i * 120 - (t * 260) % 40, 316]], '#fff', 6, 1, { halo: false });
    s += arrow([[470, slab(470) + 24], [400, slab(400) + 25]], '#fff', 6, 1, { halo: false });
    if (b > 0 && c < .3) s += fade(b * (1 - c * 3), arrow([[566, 216], [540, 262]], '#d7402f', 8, b) + arrow([[210, 216], [276, 216]], '#d7402f', 6, b));
    if (c > 0) s += fade(c, arrow([[524, 280], [552, 196]], '#d7402f', 10, c)) + (d < .9 ? shake(470, 268, 120, c * (1 - d * .8)) : '');
    if (d > 0) s += arrow([[430, 168], [340, 168]], '#1f6f9e', 7, d) + arrow([[700, 168], [800, 168]], '#1f6f9e', 7, d);
    s += tag(90, 330, '陸のプレート', { c: '#7a4f16' }) + tag(850, 272, '海のプレート', { c: '#37474f' }) + fade(IN(a) * OUT(b), tag(846, 400, '海のプレートが、毎年数cmずつ沈みこむ')) + fade(IN(a) * OUT(d), tag(664, 232, '海溝', { to: [596, 288] })) + fade(IN(b) * OUT(c), tag(330, 90, '陸のプレートの先が引きずりこまれ、ひずみがたまる', { to: [470, 246] })) + fade(c, d < .4 ? tag(420, 92, '限界になると、先がはね上がる＝地震', { to: [532, 256], c: RED }) : '') + fade(IN(d), tag(520, 92, '海底が動いて、海水ごと持ち上がる＝津波', { to: [420, Math.round(sea(420))], c: '#1f6f9e' }));
    return s;
  } };

  /* ==== 内陸の地震 ==== */
  F.inland = { fx: [294, 660, 655, 512], draw(t) {
    const [a, b, c, d] = steps(t), jit = c > .03 && c < .97 ? Math.sin(t * 500) * 4 * Math.sin(c * Math.PI) : 0, y = 218; let s = SKY(); const up = 6 * b + 22 * c, off = up * .72;
    s += sun(900, 52, 26);
    /* 断層は、地表の (560,218) から左下へ。左の岩盤が乗り上げる */
    const fx = yy => 560 - (yy - y) * .72, bands = [[y, 246, '#b98f5c'], [246, 296, '#c9a977'], [296, 340, '#a98a63'], [340, 392, '#bda07a'], [392, 510, '#94795a']];
    bands.forEach(([p, q, col]) => { s += P(`M${n1(fx(p))} ${p}H1000V${q}H${n1(fx(q))}Z`, col); });
    let L1 = ''; bands.forEach(([p, q, col]) => { L1 += P(`M-20 ${p}H${n1(fx(p))}L${n1(fx(q))} ${q}H-20Z`, col); });
    L1 += L(`M-20 ${y}H560`, '#8fbf6a', 9) + P('M20 218L96 118L150 176L196 128L272 218Z', '#7f9a78') + P('M96 118L78 142L98 138L112 134Z', '#dfe7e2') + pine(60, 206, .8) + pine(120, 206, .9) + pine(212, 208, .9);
    const fall = G(d, 0, .7), rot = c * 8 + jit; L1 += house(330, 216, 1.15, 0, jit) + house(392, 216, 1.15, '#5e6c76', rot * .5) + house(456, 216 + fall * 6, 1.2, 0, rot + fall * 14) + block(496, 216, 36, 60, 0, -rot * .6 - fall * 5);
    if (d > 0) L1 += fade(d, P(`M176 142Q200 ${n1(150 + 10 * d)} 226 ${n1(mix(170, 214, d))}Q250 ${n1(mix(180, 226, d))} 280 218L240 ${n1(mix(170, 200, d))}Z`, '#a97d4c', 'stroke="#6e4d2a" stroke-width="1.4"'));
    s += L(`M560 ${y}H1000`, '#8fbf6a', 9) + house(640, 216, 1.1, 0, jit * .5) + house(700, 216, 1.1, '#5e6c76', jit * .4) + tree(760, 214, 1) + tree(800, 214, 1.1) + block(850, 214, 40, 66, 0, jit * .2) + house(930, 216, 1, 0, jit * .2);
    s += `<g transform="translate(${n1(off + jit)} ${n1(-up + jit * .5)})">${L1}</g>`;
    s += L(`M560 ${n1(y - 2)}L${n1(fx(466))} 466`, b > .3 ? '#d7402f' : '#3a2c20', 4 + c * 2, b > .3 ? '' : 'stroke-dasharray="10 7"');
    const hx = fx(372); if (c > 0) s += fade(c, shake(hx, 360, 150, 1) + C(hx, 372, 9, '#d7402f', 'stroke="#fff" stroke-width="3"'));
    s += arrow([[26, 430], [130, 430]], '#12232c', 12, a) + arrow([[974, 430], [870, 430]], '#12232c', 12, a);
    if (b > 0) s += arrow([[fx(300) - 40, 316], [fx(260) - 40, 276]], '#fff', 6, b, { halo: false }) + arrow([[fx(280) + 44, 296], [fx(320) + 44, 336]], '#fff', 6, b, { halo: false });
    s += fade(IN(a), tag(216, 390, 'プレートの動きが、内陸の岩盤もおす')) + fade(IN(b), tag(752, 292, '古い割れ目（活断層）がずれ動く', { to: [n1(fx(306)), 306], c: RED })) + fade(IN(c), tag(720, 372, '震源が浅いので、真上がはげしくゆれる', { to: [n1(hx), 372] })) + fade(IN(d), tag(610, 60, '地表に段差（断層のずれ）が出る', { to: [566, 204] }) + tag(200, 60, '山くずれ', { to: [226, 160] }) + tag(436, 106, '古い建物がたおれる', { to: [466, 160] }));
    return s;
  } };

  /* ==== 液状化 ==== */
  F.liquid = { fx: [415, 316, 390, 366], draw(t) {
    const [a, b, c, d] = steps(t), jit = b > .03 && c < .9 ? Math.sin(t * 520) * 5 * (b < 1 ? 1 : 1 - c) : 0, sink = c * 10 + d * 12, y = 170; let s = SKY();
    const gy = y + d * 14; s += P(`M0 ${n1(gy)}H640V460H0Z`, '#d9c08c') + P(`M0 ${n1(y + 44)}H640V400H0Z`, mixc('#a7b8a6', '#7fa3b0', b)) + R(0, 392, 640, 68, '#8f7a5c');
    let dots = ''; for (let i = 0; i < 230; i++) dots += C(rnd(i) * 636 + 2, gy + 12 + rnd(i + 400) * (212 - d * 6), 2.2, '#8a7146', 'opacity=".7"'); s += dots;
    s += L(`M0 ${y + 44}H640`, '#2f7199', 2.4, 'stroke-dasharray="10 6"') + `<g transform="translate(${n1(jit)} 0)">`;
    s += block(120, gy + sink * 2.3 + 6, 72, 112, '#8b97a0', c * 9 + d * 3) + house(292, gy + sink * .9, 1.6, 0, -c * 5) + at(382, gy + sink * .8, 1, R(-3, -112, 6, 112, '#5d6b74') + L('M-20 -98H20M-15 -84H15', '#5d6b74', 4), c * 13);
    s += P(`M-10 ${n1(gy)}H650V${n1(y + 44)}H-10Z`, '#d9c08c', 'opacity=".72"') + P(`M-10 ${n1(y + 44)}H650V${y + 90}H-10Z`, '#7fa3b0', 'opacity=".72"');
    /* マンホール。軽いので、うき上がる */
    const m = c * 40 + d * 12; s += at(496, y + 76 - m, 1, R(-20, -76, 40, 92, '#b9c2c7', 2, 'stroke="#43545f" stroke-width="2"') + R(-26, -82, 52, 8, '#5d6b74', 2)) + L(`M420 ${n1(y + 76)}Q460 ${n1(y + 80)} 476 ${n1(y + 78 - m)}`, '#b9c2c7', 11) + car(576, gy + sink * 1.5, 1.4, '#3f82e0') + '</g>';
    /* 砂まじりの水がふき出す */
    if (c > 0) [232, 340, 440].forEach((x, i) => { const q = G(c, i * .15, .6 + i * .12) * (1 - d * .8); s += L(`M${x} ${y + 60}V${n1(gy - 4)}`, '#8f7f58', 5 * q) + P(`M${x - 6} ${n1(gy)}Q${x - 26} ${n1(gy - 34 * q)} ${x} ${n1(gy - 46 * q)}Q${x + 26} ${n1(gy - 34 * q)} ${x + 6} ${n1(gy)}Z`, '#a5946a') + P(`M${x - 34} ${n1(gy + 2)}Q${x} ${n1(gy - 14 * c)} ${x + 34} ${n1(gy + 2)}Z`, '#a5946a'); });
    if (d > 0) s += fade(d, P(`M0 ${n1(gy - 8)}H640V${n1(gy + 2)}H0Z`, '#9bb6b4', 'opacity=".85"'));
    if (b > 0 && b * (1 - c) > .05) s += fade(b * (1 - c), arrow([[26, 432], [90, 432]], '#d7402f', 8) + arrow([[90, 432], [26, 432]], '#d7402f', 8));
    /* 虫めがね：砂つぶと水 */
    const mx = 816, my = 236, r = 142; s += R(640, 0, 360, 460, '#14303f') + L(`M560 300L${mx - r * .9} ${my + 50}`, '#fff', 3) + C(560, 300, 15, 'none', 'stroke="#fff" stroke-width="4"') + `<clipPath id="lqc"><circle cx="${mx}" cy="${my}" r="${r}"/></clipPath><g clip-path="url(#lqc)">` + R(mx - r, my - r, r * 2, r * 2, '#8cc3dd');
    const pack = [], q = 27; for (let j = 0; j < 9; j++) for (let i = 0; i < 12; i++) pack.push([i, j]);
    pack.forEach(([i, j], k) => { const loose = [mx - 160 + i * 31 + (j % 2) * 14, my + 146 - j * 33], tight = [mx - 160 + i * 28 + (j % 2) * 14, my + 146 - j * 24.4], wob = [Math.sin(t * 60 + k) * 7, Math.cos(t * 50 + k * 2) * 7], fl = b * (1 - d), x = mix(loose[0], tight[0], d) + wob[0] * fl + (rnd(k) - .5) * 10 * fl, yy = mix(loose[1], tight[1], d) + wob[1] * fl - rnd(k + 30) * 16 * fl; s += C(x, yy, mix(16.4, 13.4, Math.max(fl, d * .35)), '#dcc48f', 'stroke="#8a7146" stroke-width="1.6"'); });
    s += '</g>' + C(mx, my, r, 'none', 'stroke="#fff" stroke-width="7"') + tag(816, 410, d > .5 ? 'ゆれがおさまると、砂がしずむ' : b > .5 ? '砂つぶがはなれ、水にうく' : '砂つぶどうしが、支え合っている', { c: '#1c4256' }) + T(816, 60, '地下のようす', { s: 17, c: '#fff', h: false });
    s += fade(IN(a) * OUT(b), tag(300, 330, '水をふくんだ、ゆるい砂の層', { c: '#1f6f9e' }) + tag(520, 60, 'マンホール', { to: [496, 160] })) + fade(IN(b) * OUT(c), tag(300, 330, '強いゆれで、砂の層がどろどろの液体のようになる', { c: RED })) + fade(IN(c) * OUT(d), tag(136, 40, '重い建物は、かたむいてしずむ', { to: [164, 104] }) + tag(490, 80, '軽いマンホールは、うき上がる', { to: [496, 126] }) + tag(330, 330, '砂まじりの水がふき出す', { to: [340, 160] })) + fade(IN(d), tag(320, 330, '地面全体が下がり、水がたまる（地盤沈下）', { to: [420, Math.round(gy) + 2] }));
    return s;
  } };

  /* ==== 津波 ==== */
  F.tsunami = { fx: [740, 640, 476, 316], draw(t) {
    const [a, b, c, d] = steps(t); let s = SKY(); const y0 = 206;
    const floor = x => x < 214 ? mix(118, 200, G(x, 60, 214)) : x < 470 ? mix(200, 258, (x - 214) / 256) : x < 640 ? mix(258, 414, G(x, 470, 650)) : 414;
    const pos = cl(b * .56 + c * .3 + d * .14, 0, 1), cx = mix(860, 236, pos), amp = a * (1 - G(d, .5, 1) * .25) * (cx > 640 ? 11 : mix(74, 11, G(cx, 236, 640))), wd = cx > 640 ? 100 : mix(38, 100, G(cx, 236, 640));
    const lift = a * 26, sea = x => { const v = x - cx, front = v < 0 ? wd * .62 : wd; return y0 - amp * Math.exp(-(v * v) / (2 * front * front)) - (d > 0 && x < cx ? 0 : 0); };
    /* 海底の盛り上がり */
    const fl = x => floor(x) - (x > 760 ? lift * G(x, 780, 806) : 0), run = G(d, .1, 1) * 128;
    s += P(poly(range(200, 1000, 6).map(x => [x, sea(x)])) + 'V460H200Z', SEA) + P(poly(range(480, 1000, 10).map(x => [x, Math.max(sea(x) + 60, 276)])) + 'V460H480Z', '#2f7199', 'opacity=".5"') + L(poly(range(214, 1000, 6).map(x => [x, sea(x)])), '#fff', 3.4, 'opacity=".85"');
    const surf = range(214 - run, 238, 6).map(x => [x, Math.min(floor(x) - 2, mix(floor(214 - run) - 2, sea(236), Math.pow(Math.max(0, x - 214 + run) / (run + 22), .8)))]), wash = poly(surf) + `L238 ${n1(floor(238) + 2)}` + range(214 - run, 232, 6).reverse().map(x => `L${n1(x)} ${n1(floor(x) + 3)}`).join('') + 'Z';
    if (d > 0) s += P(wash, '#4f93b8') + L(poly(surf), '#fff', 3);
    s += P(poly(range(0, 1000, 5).map(x => [x, fl(x)])) + 'V460H0Z', '#c7a56f') + L(poly(range(0, 206, 5).map(x => [x, floor(x)])), '#8fbf6a', 7);
    s += L('M784 460L806 390', '#3a2c20', 4) + (a > 0 ? arrow([[900, 446], [900, 402]], '#d7402f', 9, a) + (b < .5 ? arrow([[900, 380], [900, 226]], '#1f6f9e', 7, a) : '') : '');
    s += pine(18, 118, .9) + block(28, 120, 30, 40) + house(98, 136, .85) + house(140, 160 , .85, '#5e6c76', d * 8) + house(180, 186 - d * 12, .85, 0, d * 26) + man(74, 124, .8, '#d7402f') + (d > .4 ? arrow([[92, 92], [58, 72]], '#17805a', 6, G(d, .4, .8)) : '');
    if (d > 0) s += fade(d, P(wash, '#4f93b8', 'opacity=".55"'));
    if (b > 0 && b * (1 - c) > .05) s += arrow([[cx - 20, 182], [cx - 150, 182]], '#1f6f9e', 10, 1); if (c * (1 - d) > .05) s += arrow([[cx - 40, 166], [cx - 86, 166]], '#1f6f9e', 10, 1);
    s += tag(620, 338, '深さ 約4000m', { s: 14, c: '#37474f', to: [700, 412] }) + tag(410, 330, '浅い海', { s: 14, c: '#37474f', to: [400, 244] });
    s += fade(IN(a) * OUT(b), tag(700, 120, '海底が動き、海水全体が持ち上がる', { to: [860, 192], c: RED })) + fade(IN(b) * OUT(c), tag(640, 120, '深い海：時速700kmほど（飛行機なみ）。高さは低い')) + fade(IN(c) * OUT(d), tag(476, 96, '浅い海：おそくなり、後ろの波が追いついて高くなる')) + fade(IN(d), tag(400, 110, '陸をかけ上がる。何度もくり返しくる', { to: [190, 172], c: RED }) + tag(130, 34, '高い所へにげる', { to: [66, 78], c: '#17805a' }));
    /* V字形の湾を上から見た図 */
    if (c > 0) s += fade(c, at(780, 60, 1, R(-10, -48, 224, 158, '#14303f', 8, 'stroke="#fff" stroke-width="2"') + P('M0 -38H204V100H0Z', '#8fbf6a') + P('M204 -34Q120 -20 62 18Q40 31 62 44Q120 82 204 96Z', SEA) + [0, 1, 2].map(i => { const u = (t * 5 + i / 3) % 1, x = mix(196, 74, u), h = mix(56, 9, u); return L(`M${n1(x)} ${n1(31 - h)}Q${n1(x - 12)} 31 ${n1(x)} ${n1(31 + h)}`, '#fff', mix(2.4, 7, u)); }).join('')) + tag(882, 190, 'V字形の湾（リアス海岸）の奥で高くなる', { s: 14, c: '#1f6f9e' }));
    return s;
  } };

  /* ==== 火山の噴火 ==== */
  F.volcano = { fx: [620, 600, 560, 262], draw(t) {
    const [a, b, c, d] = steps(t), mt = d > 0 ? d : 0; let s = SKY(mixc('#a9d3e8', '#9aa3a6', b * .55), mixc('#eef6f8', '#dcdad2', b * .6));
    s += P('M0 330H1000V460H0Z', '#b18c5c') + L('M0 332H1000', '#8fbf6a', 8) + P('M196 332Q340 300 430 138L452 118H494L516 138Q610 300 770 332Z', '#8f8a80') + P('M388 212Q420 160 430 138L452 118H494L516 138Q526 158 556 210Q470 232 388 212Z', '#7a736b');
    /* マグマだまり */
    s += E(474, 420, 96 + a * 22, 26 + a * 8, '#d7402f', 'stroke="#8c1f14" stroke-width="3"') + E(474, 418, 66 + a * 16, 14 + a * 6, '#f2a02e') + L(`M474 400V${n1(mix(392, 122, cl(a * .62 + b * .5, 0, 1)))}`, '#e2562f', 15) + (a > 0 ? range(0, 7, 1).map(i => { const u = (rnd(i) + t * 4) % 1; return C(474 + Math.sin(i * 9) * 5, mix(400, mix(392, 130, a * .7), u), 3.6, '#ffe6a8'); }).join('') : '');
    /* 噴煙と火山灰 */
    if (b > 0) { let q = ''; for (let i = 0; i < 26; i++) { const u = i / 26, z = b * 1.05; if (u > z) continue; const w = 15 + u * 46; q += C(474 + Math.sin(i * 2.3 + t * 26) * w * .5 + u * u * 40, 116 - u * 84, w * .62, ['#5e6468', '#737a7e', '#8a9195'][i % 3]); } s += q; for (let i = 0; i < 9; i++) { const u = (rnd(i) + t * 3) % 1, k = (rnd(i + 5) - .5) * 2; if (b > .2) s += C(474 + k * 190 * u, 118 - 96 * Math.sin(u * Math.PI) * (.6 + rnd(i + 8) * .5) + u * 130, 5 + rnd(i + 2) * 4, '#4a3a33', 'stroke="#d7402f" stroke-width="1.4"'); } }
    if (c > 0) {
      let q = ''; for (let i = 0; i < 24; i++) { const u = i / 24; if (u > c) break; q += C(mix(530, 990, u), 44 + Math.sin(i * 1.9) * 12 + u * 26, 30 - u * 4, ['#737a7e', '#8a9195', '#9da4a8'][i % 3], 'opacity=".85"'); } s += q; let ash = ''; for (let i = 0; i < 150 * c; i++) ash += C(640 + rnd(i) * 356, 96 + ((rnd(i + 9) + t * 4) % 1) * 232, 1.7, '#5e6468'); s += ash + R(600, 326, 400, 5 * c, '#9a9d9e');
      /* 溶岩流（左）と火砕流（右） */
      s += L(poly(curve([[452, 120], [424, 176], [404, 214], [372, 256], [340, 284]]).slice(0, Math.max(2, Math.round(33 * c)))), '#d7402f', 17) + L(poly(curve([[452, 120], [424, 176], [404, 214], [372, 256], [340, 284]]).slice(0, Math.max(2, Math.round(33 * c)))), '#f2a02e', 6);
      const pf = curve([[500, 124], [534, 178], [570, 236], [624, 290], [700, 320]]); for (let i = 0; i < 22; i++) { const u = i / 22; if (u > c) break; const p = pf[Math.round(u * (pf.length - 1))]; s += C(p[0] + 8, p[1] - 12 - u * 10, 13 + u * 14, ['#8c7d74', '#a29289', '#776a62'][i % 3], 'opacity=".94"'); }
    }
    s += arrow([[610, 22], [760, 22]], '#5d7482', 7, c);
    [[820, 0], [866, 1], [912, 0], [958, 1]].forEach(([x, k]) => { s += rice(x, 330, 1.1, .7 * (1 - c), mixc('#5f9a3c', '#8f9180', c)); });
    s += house(110, 330, 1.1) + house(56, 330, 1, '#5e6c76') + tree(162, 330, .9) + house(770, 330, 1);
    /* 雨のあとの土石流 */
    if (d > 0) s += cloud(250, 60, 1.2, '#8c979e') + cloud(160, 78, .9, '#8c979e') + rain(110, 380, 92, 300, d, t) + L(poly(curve([[420, 200], [360, 262], [280, 306], [200, 324], [120, 330]]).slice(0, Math.max(2, Math.round(33 * d)))), '#8a6a43', 19) + range(0, 9, 1).map(i => { const p = curve([[420, 200], [360, 262], [280, 306], [200, 324], [120, 330]]), u = ((i / 9 + t * 4) % 1) * d; const q = p[Math.round(u * (p.length - 1))]; return C(q[0], q[1] - 3, 5.5, '#5d5650', 'stroke="#33302d" stroke-width="1"'); }).join('');
    s += fade(IN(a) * OUT(b), tag(700, 408, 'マグマが上がり、ガスの力が高まる', { to: [560, 412] })) + fade(IN(b) * OUT(c), tag(690, 110, 'ガスとともに、マグマがふき出す', { to: [506, 96], c: RED }) + tag(300, 66, '噴石', { to: [398, 96] })) + fade(IN(c), tag(214, 236, '溶岩流', { to: [360, 262], c: RED }) + tag(676, 224, '火砕流（時速100km以上）', { to: [596, 256], c: RED }) + tag(860, 128, '火山灰は、西風で東へ流れる', { to: [840, 70] })) + fade(IN(d), tag(210, 404, '雨がふると、灰や石が土石流になって下る', { to: [214, 326], c: '#7a4f16' }));
    return s;
  } };

  /* ==== 台風と高潮 ==== */
  F.typhoon = { fx: [556, 525, 440, 340], draw(t) {
    const [a, b, c, d] = steps(t); let s = SKY(mixc('#a9d3e8', '#7f929c', a * .5 + c * .5), mixc('#eef6f8', '#c7d3d6', a * .5 + c * .5));
    const base = 306, tx = mix(860, 610, b * .6 + c * .4), sea = x => base - b * 16 * Math.exp(-Math.pow((x - tx) / 210, 2)) - c * 40 * Math.pow(cl((1000 - x) / 750, 0, 1), 1.6) - d * 22, wall = 252;
    const lv = sea(262), over = d > .3 ? G(d, .3, 1) : 0;
    /* 海 */
    s += P(poly(range(250, 1000, 10).map(x => [x, sea(x) + Math.sin(x * .07 + t * 60) * (1 + c * 3.4)])) + 'V460H250Z', SEA) + L(poly(range(262, 1000, 10).map(x => [x, sea(x) + Math.sin(x * .07 + t * 60) * (1 + c * 3.4)])), '#fff', 2.6, 'opacity=".8"') + P('M250 340Q420 420 700 436T1000 444V460H250Z', '#c7a56f');
    s += L(`M250 ${base}H1000`, '#12232c', 1.8, 'stroke-dasharray="9 7" opacity=".55"') + T(962, base + 20, 'ふだんの海面', { s: 13.5, a: 'end' });
    /* 低い町と堤防 */
    s += P('M0 334H236L250 340V460H0Z', '#c7a56f') + L('M0 336H238', '#8fbf6a', 7) + P(`M236 ${wall}H256L272 460H222Z`, '#a9b2b7', 'stroke="#5d6b74" stroke-width="2"');
    s += block(16, 334, 40, 78) + house(92, 334, 1.2) + house(146, 334, 1.2, '#5e6c76') + house(198, 334, 1.1);
    if (over > 0) s += P(`M0 ${n1(334 - over * 34)}H238V338H0Z`, '#4f93b8', 'opacity=".78"') + L(`M0 ${n1(334 - over * 34)}H238`, '#fff', 2, 'opacity=".8"') + P(`M262 ${n1(lv)}Q240 ${n1(wall - 16)} 226 ${n1(wall + 22)}Q216 ${n1(320 - over * 30)} 206 ${n1(334 - over * 30)}H238V${wall}H262Z`, '#5ba6cd', 'stroke="#fff" stroke-width="1.6"');
    /* 台風のうず */
    let sp = ''; for (let k = 0; k < 3; k++) { const p = []; for (let i = 0; i <= 26; i++) { const u = i / 26, w = k * 2.094 - u * 3.6 - t * 14; p.push([Math.cos(w) * (14 + u * 124), Math.sin(w) * (5 + u * 33)]); } sp += L(poly(p), '#fff', 23 - k * 2, 'opacity=".95"') + L(poly(p), '#9fb4be', 3, 'opacity=".9"'); }
    s += at(tx, 86, 1, fade(.35 + a * .65, E(0, 0, 142, 40, '#dfe8ec', 'opacity=".9"') + sp + E(0, 0, 14, 6, '#4f7f98', 'stroke="#fff" stroke-width="2"')));
    s += rain(tx - 130, tx + 130, 122, base - 10, a * .8, t);
    if (a > 0 && b < .95) [780, 860, 940].forEach((x, i) => { s += fade(1 - b, arrow([[x, 298], [x - 10 + Math.sin(t * 40 + i) * 5, 218], [x - 26, 150]], '#d7402f', 6, a)); });
    if (b > 0) s += arrow([[tx, base + 40], [tx, sea(tx) + 6]], '#fff', 9, b, { halo: false });
    if (c > 0) [[186, 0], [220, 40]].forEach(([y, o]) => { s += flow([[560 + o, y], [430 + o, y + 6], [300 + o, y]], '#26404d', 9, t, c); });
    /* 高さの内わけ */
    const hB = 24 * b, hC = 40 * c, hD = 26 * d, X = 912; if (b > 0) s += fade(G(b, 0, .3), R(X - 60, 336, 140, 112, '#fff', 6, 'opacity=".92"') + R(X - 48, 436 - hB, 30, hB, '#8a68f2') + R(X - 48, 436 - hB - hC, 30, hC, '#d7402f') + R(X - 48, 436 - hB - hC - hD, 30, hD, '#3b9ff2') + (hB > 9 ? T(X - 10, 434 - hB / 2 + 2, '吸い上げ', { a: 'start', s: 13 }) : '') + (hC > 9 ? T(X - 10, 436 - hB - hC / 2 + 4, 'ふき寄せ', { a: 'start', s: 13 }) : '') + (hD > 9 ? T(X - 10, 436 - hB - hC - hD / 2 + 4, '満潮', { a: 'start', s: 13 }) : ''));
    s += fade(IN(a) * OUT(b), tag(556, 190, 'あたたかい海の水蒸気が、台風のエネルギーになる', { to: [772, 230] })) + fade(IN(b) * OUT(c), tag(n1(tx - 150), 386, '気圧が低いので、海面が吸い上げられる', { to: [n1(tx), 330], c: '#5a3a99' })) + fade(IN(c) * OUT(d), tag(470, 158, '強い風が、湾の奥へ海水をふき寄せる', { c: RED })) + fade(IN(d), tag(440, 150, '満潮と重なると、堤防をこえる', { to: [262, Math.round(lv) + 4], c: RED }) + tag(116, 208, '低い土地が水につかる', { to: [120, 316] }));
    return s;
  } };

  /* ==== 豪雨と洪水 ==== */
  F.rain = { fx: [500, 560, 650, 600], draw(t) {
    const [a, b, c, d] = steps(t), g = 330; let s = SKY(mixc('#a9d3e8', '#83949c', a), mixc('#eef6f8', '#ccd6d8', a));
    s += P('M250 330L372 190L440 240L520 150L604 236L660 200L790 330Z', '#7f9a78') + P('M250 330L372 190L402 214L440 330ZM520 150L550 182L520 330H470Z', '#8fa886', 'opacity=".7"');
    if (b > 0) s += fade(b, L('M520 160Q508 210 530 250T514 330M392 212Q430 260 470 282T505 330M650 212Q600 262 560 284T524 330', '#4d9fc9', 6)) + [[[440, 268], [500, 316]], [[600, 262], [540, 314]]].map(p => arrow(p, '#1f6f9e', 6, b)).join('');
    /* 地面：左の町（内水）、堤防、川、堤防、右の町（外水）。川底は町より高い */
    const br = c > .15 ? G(c, .15, .7) : 0, rl = mix(344, 286, b) + d * 8;
    s += P(`M0 ${g + 6}H404L430 282H452L476 350H552L576 282H598L${n1(mix(624, 598, 0))} ${g + 6}H1000V460H0Z`, '#c7a56f') + L(`M0 ${g + 6}H402`, '#8fbf6a', 7) + L(`M626 ${g + 6}H1000`, '#8fbf6a', 7);
    s += P(`M${n1(452 + (rl - 282) * .353)} ${n1(rl)}H${n1(576 - (rl - 282) * .353)}L552 350H476Z`, mixc('#5ba6cd', '#8f9a7c', b * .7)) + L(`M${n1(454 + (rl - 282) * .353)} ${n1(rl)}H${n1(574 - (rl - 282) * .353)}`, '#fff', 2.4, 'opacity=".8"');
    if (br > 0) s += P(`M576 282H598L${n1(598 + 26 * br)} ${n1(mix(282, g + 6, br))}L624 ${g + 6}H560L566 ${n1(mix(282, 312, br))}Z`, mixc('#c7a56f', '#8f9a7c', br)) + P(`M560 ${n1(rl)}Q600 ${n1(rl - 2)} 622 ${n1(g - 8)}Q640 ${n1(g + 2)} 690 ${g + 4}L560 ${n1(rl + 34)}Z`, '#8f9a7c');
    /* 町 */
    s += block(30, g + 4, 48, 84) + house(118, g + 4, 1.35) + house(182, g + 4, 1.35, '#5e6c76') + block(226, g + 4, 40, 62, '#a58d7a') + house(320, g + 4, 1.3) + tree(368, g + 4, .8);
    s += house(690, g + 4, 1.4, 0, br * 5) + house(760, g + 4, 1.4, '#5e6c76') + car(824, g + 4, 1.2) + house(886, g + 4, 1.4) + block(934, g + 4, 48, 76);
    /* 下水道と、あふれた水 */
    s += L('M150 336V388H470V356M270 336V388M60 336V388H150', '#43545f', 13) + L('M150 336V388H470V356M270 336V388M60 336V388H150', d > 0 || c > .3 ? '#8f9a7c' : '#b9d6e4', 7);
    const inw = Math.max(c * .4, d) * 27, ex = Math.max(c * .55, d) * 48; if (c > 0) s += P(`M0 ${n1(g + 5 - inw)}H${n1(404 + inw * .4)}L404 ${g + 6}H0Z`, '#7fa0a6', 'opacity=".82"') + P(`M${n1(622 - ex * .42)} ${n1(g + 5 - ex)}H1000V${g + 6}H622Z`, '#8f9a7c', 'opacity=".86"') + L(`M${n1(622 - ex * .42)} ${n1(g + 5 - ex)}H1000`, '#fff', 2.2, 'opacity=".8"');
    range(0, 6, 1).forEach(i => { s += cloud(110 + i * 156 - 40 * (1 - a), 52 + (i % 2) * 14, 1.25, mixc('#ffffff', '#76838a', a)); }); s += rain(20, 990, 84, 318, a * (1 - d * .55), t);
    s += fade(IN(a) * OUT(b), tag(500, 142, '前線や線状降水帯で、同じ所に大雨がふり続く')) + fade(IN(b) * OUT(c), tag(500, 126, '日本の川は短くて急。雨が一気に集まる', { to: [522, 230] }) + tag(700, 244, '川の水位が上がる', { to: [530, Math.round(rl) + 4] })) + fade(IN(c), tag(740, 224, d > .5 ? '川の水があふれる（外水氾濫）' : '堤防がくずれ、川の水が流れ出す', { to: [612, 316], c: RED })) + fade(IN(d), tag(196, 224, '下水があふれる（内水氾濫）', { to: [150, 322], c: '#1f6f9e' }) + tag(520, 434, '川底が町より高い所もある（天井川）'));
    return s;
  } };

  /* ==== 土砂災害 ==== */
  F.slide = { fx: [500, 262, 740, 500], draw(t) {
    const [a, b, c, d] = steps(t), wet = mixc('#c7a56f', '#93744c', a), mv = cl(c * .55 + d * .45, 0, 1); let s = SKY(mixc('#a9d3e8', '#83949c', a), '#e3eaeb');
    [333.3, 666.6].forEach(x => { s += ''; });
    /* 1 がけ崩れ */
    const q = G(mv, 0, .45); s += P(`M0 116H130L${n1(mix(196, 176, q))} ${n1(mix(140, 200, q))}L214 372H0Z`, wet) + P('M0 376H330V460H0Z', '#b18c5c') + L('M0 118H128', '#8fbf6a', 8) + pine(34, 114, 1) + pine(76, 114, .9);
    if (b > 0 && q < .6) s += fade(b * (1 - q), L('M132 118l6 24l-8 26l10 30', '#3a2c20', 4)); s += at(mix(0, 84, q), mix(0, 214, q), 1, P(`M132 116L${n1(196)} 140L212 330L180 300L140 200Z`, wet, 'stroke="#6e4d2a" stroke-width="1.6"') + pine(158, 122, .9), 0).replace('<g ', `<g opacity="${n1(1 - G(q, .55, 1))}" `);
    s += house(276 + q * 8, 376, 1.5, 0, q * 12); if (q > .3) s += fade(G(q, .3, .9), P('M170 378Q206 292 236 300Q270 306 304 378Z', '#93744c', 'stroke="#6e4d2a" stroke-width="2"') + C(236, 350, 11, '#7f7468') + C(262, 364, 8, '#7f7468') + C(210, 362, 8, '#7f7468'));
    /* 2 地すべり */
    const m = G(mv, .2, 1); s += P('M340 176Q420 184 480 232T660 372H660V376H340Z', '#b18c5c') + P('M340 376H664V460H340Z', '#b18c5c') + L(poly(curve([[372, 214], [420, 262], [500, 318], [616, 362]])), '#4f6f86', 9) + `<g transform="translate(${n1(m * 30)} ${n1(m * 26)})">` + P('M372 180Q430 190 484 234T618 350L600 358Q500 316 420 262L372 214Z', wet, 'stroke="#6e4d2a" stroke-width="1.6"') + L('M374 180Q430 190 484 234T616 348', '#8fbf6a', 7) + house(440, 206, 1, 0, 14) + tree(508, 256, .8) + house(556, 300, .95, '#5e6c76', 18) + '</g>' + L('M340 178H372', '#8fbf6a', 7);
    if (b > 0) s += fade(b, L('M366 178l3 22l-4 14', '#3a2c20', 4)); if (m > .03) s += P(`M372 180L${n1(372 + m * 30)} ${n1(180 + m * 26)}V${n1(214 + m * 26)}L372 214Z`, '#8a6a43');
    /* 3 土石流 */
    const f = G(mv, .1, .95), way = curve([[748, 132], [780, 196], [812, 262], [860, 320], [930, 366]]); s += P('M676 376L700 210L742 96L790 150L842 88L900 210L1000 330V376Z', '#7f9a78') + P('M742 96L748 132L780 196L812 262L860 320L930 366L990 376H800L770 300L744 220Z', '#a98f68') + P('M676 376H1000V460H676Z', '#b18c5c') + pine(716, 214, .9) + pine(704, 280, .9) + pine(860, 190, .9) + pine(896, 262, .9) + pine(838, 134, .7);
    s += L(poly(way), '#4d9fc9', mix(3, 8, a) * (1 - b * .6)); s += house(900, 376, 1.2, 0, G(f, .7, 1) * 20) + house(958, 376, 1.2, '#5e6c76', G(f, .8, 1) * 12);
    if (f > .02) s += L(poly(way.slice(0, Math.max(2, Math.round(way.length * f)))), '#8a6a43', 27) + range(0, 15, 1).map(i => { const u = cl(f * ((i / 15 + t * 3) % 1), 0, 1), p = way[Math.round(u * (way.length - 1))]; return C(p[0] + (rnd(i) - .5) * 17, p[1] + (rnd(i + 4) - .5) * 13, 5.5 + rnd(i) * 5, i % 3 ? '#7f7468' : '#5d5650', 'stroke="#3a332d" stroke-width="1.2"'); }).join('') + (f > .9 ? P('M856 378Q900 346 950 356Q986 362 998 378Z', '#8a6a43', 'opacity=".9"') : '');
    s += R(331, 0, 7, 460, '#fff') + R(665, 0, 7, 460, '#fff');
    [70, 170, 270, 400, 500, 600, 730, 830, 930].forEach((x, i) => { s += cloud(x, 40 + (i % 2) * 8, .85, mixc('#ffffff', '#76838a', a)); }); s += rain(8, 992, 64, 366, a * .8, t);
    if (a > 0) s += fade(a * (1 - c), [[60, 150], [100, 168], [400, 214], [460, 244], [530, 300]].map(([x, y]) => arrow([[x, y], [x, y + 36]], '#3f82e0', 4.4, 1, { halo: false })).join(''));
    s += tag(166, 428, 'がけ崩れ', { s: 18 }) + tag(500, 428, '地すべり', { s: 18 }) + tag(834, 428, '土石流', { s: 18 });
    s += fade(IN(a) * OUT(b), tag(500, 122, '大雨が、地面にしみこむ')) + fade(IN(b) * OUT(c), tag(166, 246, 'ひびわれ', { to: [140, 176] }) + tag(540, 150, '水を通さない粘土の層に、水がたまる', { to: [470, 300] }) + tag(834, 246, '川の水が急にへる', { to: [800, 236] })) + fade(IN(c), tag(226, 122, '急ながけが、一気にくずれる', { s: 15, c: RED }) + tag(502, 122, '広い範囲が、ゆっくり動く', { s: 15, c: RED }) + tag(836, 122, '土と石と水が、谷をかけ下る', { s: 15, c: RED }));
    return s;
  } };

  /* ==== 大雪 ==== */
  F.snow = { fx: [260, 330, 500, 740], draw(t) {
    const [a, b, c, d] = steps(t), y = 340; let s = SKY('#a9c9dc', '#eef4f7'); s += fade(.4 + d * .6, sun(918, 70, 26));
    s += R(0, 0, 1000, 460, 'none') + P(`M170 ${y}H470V460H170Z`, SEA) + waves(182, 466, y + 9, t) + P(`M780 ${y}H1000V460H780Z`, '#4f93b8') + waves(900, 990, y + 9, t);
    s += P(`M0 318Q100 316 160 330L184 ${y + 24}L196 460H0Z`, '#b9b3a6') + L('M0 318Q100 316 156 328', '#f4f8fa', 9);
    s += P(`M440 460L462 ${y - 4}H540Q576 332 616 208L640 168L662 206Q700 326 742 ${y - 6}H880L906 460Z`, '#a99a7c') + P('M580 296Q600 254 616 208L640 168L662 206Q676 250 690 290Z', '#8f8a80');
    /* 積もった雪 */
    if (c > 0) s += fade(c, P(`M462 ${y - 2}V${n1(y - 4 - 20 * c)}H536Q570 ${n1(330 - 18 * c)} 610 ${n1(208 - 6 * c)}L640 ${n1(168 - 8 * c)}L654 188L640 192Q596 316 544 ${y}Z`, '#fff', 'stroke="#a9c4d2" stroke-width="1.6"'));
    s += house(486, y - 4 , 1.1) + (c > .3 ? fade(c, P(`M464 ${y - 25}L486 ${y - 48 - 6 * c}L510 ${y - 25}Z`, '#fff', 'stroke="#a9c4d2" stroke-width="1.4"')) : '') + house(782, y - 6, 1.1) + block(818, y - 6, 34, 54) + tree(746, y - 6, .7);
    s += T(70, 372, 'シベリア', { s: 16 }) + T(318, 420, '日本海', { s: 17, c: '#fff', h: false }) + T(500, 392, '日本海側', { s: 15 }) + T(640, 392, '山地', { s: 15 }) + T(808, 392, '太平洋側', { s: 15 });
    /* 風と雲 */
    s += arrow([[20, 236], [120, 244], [206, 256]], '#3f82e0', 13, a) + arrow([[36, 280], [120, 284], [196, 292]], '#3f82e0', 9, a);
    if (b > 0) { [214, 270, 326, 382, 436].forEach((x, i) => { const q = G(b, i * .12, .5 + i * .12); s += arrow([[x, y - 2], [x + 8, y - 24 - i * 5], [x + 18, y - 48 - i * 9]], '#d7402f', 5, q); s += fade(q, cloud(x + 26, 262 - i * 22, .5 + i * .16, mixc('#ffffff', '#c3ccd1', i / 4 * .8))); }); }
    if (c > 0) s += fade(c, cloud(560, 142, 1.35, '#aab5bb') + cloud(478, 158, 1.2, '#b7c1c6')) + snow(446, 640, 176, y - 24, c, t) + arrow([[470, 262], [548, 232], [610, 160]], '#3f82e0', 11, c);
    if (d > 0) s += flow([[664, 158], [720, 236], [812, 268], [950, 266]], '#e08a2e', 11, t, d);
    s += fade(IN(a) * OUT(b), tag(150, 190, 'シベリア高気圧から、冷たく乾いた北西の季節風')) + fade(IN(b) * OUT(c), tag(330, 118, '日本海（暖流の対馬海流）から、|水蒸気をもらって雲になる', { to: [340, 306] })) + fade(IN(c), tag(500, 60, '山にぶつかって上がり、日本海側に大雪をふらせる', { to: [560, 116] })) + fade(IN(d), tag(850, 200, '太平洋側は、乾いた風と晴れ', { to: [850, 262], c: '#8a4f0a' }));
    return s;
  } };

  /* ==== やませと冷害 ==== */
  F.cold = { fx: [740, 680, 510, 590], draw(t) {
    const [a, b, c, d] = steps(t), y = 340; let s = SKY('#a9c9dc', '#eef4f7'); s += sun(120, 62, 28);
    s += P(`M0 ${y}H150V460H0Z`, SEA) + waves(4, 120, y + 9, t) + P(`M640 ${y}H1000V460H640Z`, '#3f7fa6') + waves(664, 990, y + 9, t);
    s += P(`M130 460L156 ${y - 4}H290Q340 330 384 214L408 176L432 214Q470 322 512 ${y - 6}H640L668 460Z`, '#b18c5c') + P('M340 306Q366 262 384 214L408 176L432 214Q446 258 462 300Z', '#7f9a78') + L(`M158 ${y - 3}H288M514 ${y - 4}H638`, '#8fbf6a', 7);
    /* 稲。太平洋側は実らない */
    range(176, 280, 20).forEach(x => { s += rice(x, y - 4, 1.2, G(t, .3, .95), mixc('#5f9a3c', '#c9a227', d * .8)); }); range(530, 630, 20).forEach(x => { s += rice(x, y - 5, 1.2, 0, mixc('#5f9a3c', '#8b9a6a', c)); });
    s += T(222, 392, '日本海側', { s: 15 }) + T(406, 392, '奥羽山脈', { s: 15 }) + T(576, 392, '太平洋側', { s: 15 }) + T(812, 420, '親潮（寒流）', { s: 17, c: '#fff', h: false });
    s += fade(.25 + a * .75, E(912, 86, 76, 48, '#dfeaf5', 'stroke="#3f82e0" stroke-width="4"') + T(912, 80, '高', { s: 26, c: '#1f5fae' }) + T(912, 104, 'オホーツク海高気圧', { s: 13, c: '#1f5fae' }));
    if (b > 0) s += flow([[930, 196], [820, 262], [680, 280]], '#3f82e0', 13, t, b) + flow([[960, 250], [860, 300], [700, 312]], '#3f82e0', 9, t, b);
    /* 霧と低い雲 */
    if (c > 0) s += fade(c, cloud(520, 214, 1.15, '#d3dade') + cloud(612, 206, 1.3, '#c7d0d5') + cloud(700, 220, 1.1, '#d3dade') + P(`M470 ${y - 4}Q488 262 560 274Q660 262 740 286V${y}Z`, '#e6ecef', 'opacity=".72"')) + arrow([[660, 262], [560, 250], [462, 232]], '#3f82e0', 9, c);
    if (d > 0) s += arrow([[392, 172], [330, 232], [250, 276]], '#e08a2e', 9, d) + man(500, y - 5, 1.1, '#17805a');
    s += fade(IN(a) * OUT(b), tag(700, 130, '夏に、北の海の冷たい高気圧が居すわる', { to: [838, 92] })) + fade(IN(b) * OUT(c), tag(660, 180, '親潮の上をふく、冷たくしめった北東の風＝やませ', { to: [800, 268] })) + fade(IN(c) * OUT(d), tag(560, 128, '霧や低い雲がかかり、日照不足と低温になる')) + fade(IN(d), tag(590, 128, '稲の花が受粉できず、実らない（冷害）', { to: [580, 318], c: RED }) + tag(210, 178, '山をこえた日本海側は、晴れてあたたかい', { to: [240, 262], c: '#8a4f0a' }));
    return s;
  } };

  window.MECH.add(F);
})();
