/* 環境問題と災害の「しくみの図」。つまみ（0〜1）に合わせて、原因から結果までを4段階でかく
 *   MECH.fig('warm', t, { k: 1 })   SVG の文字列。k は文字の大きさ（スマホでは大きくする）
 *   MECH.at('warm', t)              スマホで、いま見せたい所の横の位置（0〜1000）
 * 図はどれも横1000・縦460の模式図で、大きさや距離の割合は実際とちがう。
 * 災害のほうの図は mech-dis.js が足す。
 */
window.MECH = (function () {
  'use strict';
  let K = 1;
  const n1 = v => Math.round(v * 10) / 10;
  const cl = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
  const G = (t, a, b) => { const x = cl((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const IN = u => G(u, .34, .8), OUT = u => 1 - G(u, 0, .3);      // 名札の出しかた。前の名札が消えてから、次を出す
  const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mixc = (a, b, t) => { const x = hx(a), y = hx(b); return '#' + x.map((v, i) => Math.round(mix(v, y[i], cl(t, 0, 1))).toString(16).padStart(2, '0')).join(''); };

  /* ---- 線と形 ---- */
  const P = (d, f, o) => `<path d="${d}" fill="${f || 'none'}"${o ? ' ' + o : ''}/>`;
  const L = (d, c, w, o) => P(d, 'none', `stroke="${c}" stroke-width="${n1(w)}" stroke-linecap="round" stroke-linejoin="round"${o ? ' ' + o : ''}`);
  const R = (x, y, w, h, f, r, o) => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(Math.max(0, w))}" height="${n1(Math.max(0, h))}"${r ? ` rx="${r}"` : ''} fill="${f}"${o ? ' ' + o : ''}/>`;
  const C = (x, y, r, f, o) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(Math.max(0, r))}" fill="${f}"${o ? ' ' + o : ''}/>`;
  const E = (x, y, a, b, f, o) => `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(a)}" ry="${n1(b)}" fill="${f}"${o ? ' ' + o : ''}/>`;
  const at = (x, y, s, h, r) => `<g transform="translate(${n1(x)} ${n1(y)})${r ? ` rotate(${n1(r)})` : ''}${s && s !== 1 ? ` scale(${s})` : ''}">${h}</g>`;
  const fade = (o, h) => o <= .01 ? '' : o >= .99 ? h : `<g opacity="${Math.round(o * 100) / 100}">${h}</g>`;
  const poly = (p, close) => p.map(([x, y], i) => (i ? 'L' : 'M') + n1(x) + ' ' + n1(y)).join('') + (close ? 'Z' : '');
  /* 点をなめらかにつなぐ */
  const curve = (p, m) => { const o = [], g = i => p[cl(i, 0, p.length - 1)]; m = m || 8; for (let i = 0; i < p.length - 1; i++) for (let s = 0; s < m; s++) { const t = s / m, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)], f = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); o.push([f(0), f(1)]); } o.push(p[p.length - 1]); return o; };
  const cutTo = (p, q) => { let len = 0; const S = p.slice(1).map((b, i) => Math.hypot(b[0] - p[i][0], b[1] - p[i][1])); len = S.reduce((a, b) => a + b, 0) * q; const o = [p[0]]; for (let i = 0; i < S.length; i++) { if (len <= S[i]) { const u = S[i] ? len / S[i] : 0; o.push([mix(p[i][0], p[i + 1][0], u), mix(p[i][1], p[i + 1][1], u)]); break; } len -= S[i]; o.push(p[i + 1]); } return o; };
  /* 矢印。q は 0〜1 で、どこまでのびたか */
  function arrow(pts, c, w, q, o) {
    q = q == null ? 1 : q; if (q <= .02) return ''; o = o || {}; const p = cutTo(pts.length > 2 ? curve(pts) : pts, q), e = p[p.length - 1]; let i = p.length - 2; while (i > 0 && Math.hypot(e[0] - p[i][0], e[1] - p[i][1]) < w * 1.6) i--;
    const a = Math.atan2(e[1] - p[i][1], e[0] - p[i][0]), h = w * 1.7 + 5, b = [e[0] - Math.cos(a) * h * .8, e[1] - Math.sin(a) * h * .8], body = p.slice(0, i + 1).concat([b]);
    const head = `M${n1(e[0])} ${n1(e[1])}L${n1(e[0] - Math.cos(a - .52) * h * 1.25)} ${n1(e[1] - Math.sin(a - .52) * h * 1.25)}L${n1(e[0] - Math.cos(a + .52) * h * 1.25)} ${n1(e[1] - Math.sin(a + .52) * h * 1.25)}Z`;
    const dash = o.dash ? ` stroke-dasharray="${o.dash}" stroke-dashoffset="${n1(-(o.off || 0))}"` : '';
    return (o.halo === false ? '' : L(poly(body), '#fff', w + 4, 'opacity=".75"') + P(head, '#fff', 'stroke="#fff" stroke-width="4" stroke-linejoin="round" opacity=".75"')) + `<path d="${poly(body)}" fill="none" stroke="${c}" stroke-width="${n1(w)}" stroke-linejoin="round"${dash}/>` + P(head, c);
  }
  /* 動く破線の矢印（風・水の流れ） */
  const flow = (pts, c, w, t, q) => arrow(pts, c, w, q, { dash: `${w * 3} ${w * 1.5}`, off: t * 420 });

  /* ---- 文字 ---- */
  const wide = s => [...s].reduce((a, c) => a + (/[ -~｡-ﾟ]/.test(c) ? .6 : 1), 0);
  const T = (x, y, s, o) => { o = o || {}; if (K > 1.5 && (o.a || 'middle') === 'middle') { const w = wide(s) * (o.s || 16) * K / 2 + 4; x = cl(x, w, 1000 - w); } return `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${o.a || 'middle'}" class="mt${o.h === false ? ' nh' : ''}" style="font-size:${n1((o.s || 16) * K)}px${o.c ? ';fill:' + o.c : ''}">${s}</text>`; };
  /* 名札。to があれば、そこまで線を引く。長いときは | で2行にする */
  function tag(x, y, s, o) {
    o = o || {}; const z = (o.s || 16) * K, ls = s.split('|'), w = Math.max(...ls.map(wide)) * z + 20, h = ls.length * z * 1.32 + 9; x = cl(x, w / 2 + 6, 994 - w / 2); y = cl(y, h / 2 + 6, 454 - h / 2);
    const ln = o.to ? '<g class="ml">' + L(`M${n1(x)} ${n1(y)}L${o.to[0]} ${o.to[1]}`, '#fff', 4.4) + L(`M${n1(x)} ${n1(y)}L${o.to[0]} ${o.to[1]}`, '#12232c', 2) + C(o.to[0], o.to[1], 4.4, '#12232c', 'stroke="#fff" stroke-width="1.6"') + '</g>' : '';
    return ln + `<g class="mg">${R(x - w / 2, y - h / 2, w, h, o.c || '#12232c', 6, 'stroke="#fff" stroke-width="1.4"')}${ls.map((l, i) => `<text x="${n1(x)}" y="${n1(y - h / 2 + 4.5 + z * (.94 + i * 1.32))}" text-anchor="middle" style="font-size:${n1(z)}px">${l}</text>`).join('')}</g>`;
  }

  /* スマホで文字を大きくしたとき、重なる名札は、あとから出たほうだけを残す */
  function thin(svg) {
    const kept = [], hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2, opa = g => { const p = g.parentNode; return p.getAttribute && p.getAttribute('opacity') != null ? +p.getAttribute('opacity') : 1; };
    [...svg.querySelectorAll('.mg')].map(g => [g, g.getBoundingClientRect(), opa(g)]).reverse().forEach(([g, b, o]) => {
      if (!kept.some(k => hit(k, b))) { if (o > .4) kept.push(b); return; }
      g.style.display = 'none'; const l = g.previousElementSibling; if (l && l.classList.contains('ml')) l.style.display = 'none';
    });
    svg.querySelectorAll('.mt').forEach(t => { const b = t.getBoundingClientRect(); if (kept.some(k => hit(k, b))) t.style.display = 'none'; });
  }

  /* ---- 絵の部品（どれも足もとが原点） ---- */
  const cloud = (x, y, s, c, o) => at(x, y, s, P('M-62 18C-84 18 -88 -10 -64 -14C-62 -38 -30 -46 -16 -30C-2 -50 34 -44 36 -20C62 -24 74 14 48 18Z', c || '#fff', o || 'stroke="#a9bfca" stroke-width="1.5"'));
  const house = (x, y, s, c, r) => at(x, y, s, R(-17, -22, 34, 22, '#f3ece0', 0, 'stroke="#5d4a3c" stroke-width="1.2"') + P('M-22 -21L0 -39L22 -21Z', c || '#b5533f', 'stroke="#5d4a3c" stroke-width="1.2" stroke-linejoin="round"') + R(-5, -13, 9, 13, '#7a5a44') + R(7, -16, 7, 7, '#8fb8cc'), r);
  const block = (x, y, w, h, c, r) => { let win = ''; for (let j = 8; j < h - 10; j += 15) for (let i = 7; i < w - 9; i += 13) win += R(i, -h + j, 7, 8, '#dcebf2'); return at(x, y, 1, R(0, -h, w, h, c || '#7f92a0', 1, 'stroke="#43545f" stroke-width="1.2"') + win, r); };
  const tree = (x, y, s, c, bare) => at(x, y, s, R(-2.4, -16, 4.8, 16, '#7a5b3f') + (bare ? L('M0 -14L-9 -27M0 -17L8 -31M0 -13L0 -36M-5 -21L-10 -20M4 -24L11 -25', '#7a5b3f', 2.4) : C(0, -30, 13, c || '#4f8f4a') + C(-9, -22, 9, c || '#4f8f4a') + C(9, -22, 9, c || '#4f8f4a')));
  const pine = (x, y, s, c) => at(x, y, s, R(-2, -8, 4, 8, '#6d5138') + P('M0 -46L10 -28H5L14 -14H7L17 -4H-17L-7 -14H-14L-5 -28H-10Z', c || '#3f7a4c'));
  const factory = (x, y, s) => at(x, y, s, R(-50, -34, 100, 34, '#8b97a0', 0, 'stroke="#47555f" stroke-width="1.4"') + P('M-50 -34L-30 -48V-34L-10 -48V-34L10 -48V-34Z', '#a7b2b9', 'stroke="#47555f" stroke-width="1.4" stroke-linejoin="round"') + R(18, -92, 11, 60, '#b5605a', 0, 'stroke="#5e3431" stroke-width="1.2"') + R(35, -80, 11, 48, '#b5605a', 0, 'stroke="#5e3431" stroke-width="1.2"') + R(-42, -22, 10, 8, '#f6dd8a') + R(-24, -22, 10, 8, '#f6dd8a') + R(-6, -22, 10, 8, '#f6dd8a'));
  const car = (x, y, s, c) => at(x, y, s, P('M-24 -6V-15H-14L-7 -24H10L18 -15H24V-6Z', c || '#d7402f', 'stroke="#3b2622" stroke-width="1.2" stroke-linejoin="round"') + P('M-9 -15L-4 -21H1V-15ZM4 -15V-21H9L14 -15Z', '#dcebf2') + C(-13, -5, 5, '#26343b') + C(13, -5, 5, '#26343b'));
  const man = (x, y, s, c) => at(x, y, s, C(0, -31, 5.4, '#e9b98f', 'stroke="#5d4a3c" stroke-width="1"') + P('M-6.5 -24H6.5L5 -10H-5Z', c || '#3f82e0') + R(-4.6, -11, 4, 11, '#35454f') + R(.6, -11, 4, 11, '#35454f'));
  const cow = (x, y, s, flip) => at(x, y, s, `<g${flip ? ' transform="scale(-1 1)"' : ''}>` + R(-15, -9, 4, 9, '#6b4a35') + R(9, -9, 4, 9, '#6b4a35') + P('M-19 -20Q-18 -25 -8 -24H10Q17 -24 17 -17V-8H-17Q-20 -10 -19 -20Z', '#9a6b4b', 'stroke="#4e3425" stroke-width="1"') + P('M14 -25L22 -29L30 -22L27 -15L16 -16Z', '#86593c', 'stroke="#4e3425" stroke-width="1"') + E(-3, -19, 6, 4, '#f3ece0') + '</g>');
  const fish = (x, y, s, c, r) => at(x, y, s, P('M-22 0Q-6 -13 14 0Q-6 13 -22 0ZM10 0L25 -9V9Z', c || '#e08a2e', 'stroke="#26343b" stroke-width="1.1" stroke-linejoin="round"') + C(-13, -2, 1.9, '#12232c'), r);
  const boat = (x, y, s, r) => at(x, y, s, P('M-42 -12H44L32 8H-32Z', '#35607c', 'stroke="#1c3543" stroke-width="1.4" stroke-linejoin="round"') + R(-16, -30, 28, 18, '#f3f6f7', 1, 'stroke="#1c3543" stroke-width="1.2"') + R(-11, -26, 7, 7, '#7fb0c9') + R(1, -26, 7, 7, '#7fb0c9') + L('M22 -12V-42', '#1c3543', 2.4), r);
  const sun = (x, y, r) => { let s = ''; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; s += `M${n1(x + Math.cos(a) * r * 1.22)} ${n1(y + Math.sin(a) * r * 1.22)}L${n1(x + Math.cos(a) * r * 1.5)} ${n1(y + Math.sin(a) * r * 1.5)}`; } return L(s, '#f2a02e', r * .14) + C(x, y, r, '#ffc93f', 'stroke="#f2a02e" stroke-width="2"'); };
  /* 雨。amt は 0〜1 の強さ */
  const rain = (x0, x1, y0, y1, amt, t, c) => { if (amt <= .02) return ''; let d = ''; const n = Math.round((x1 - x0) / 9 * amt * (y1 - y0) / 120); for (let i = 0; i < n; i++) { const x = mix(x0, x1, rnd(i + 3)), u = (rnd(i + 77) + t * 7) % 1, y = mix(y0, y1 - 14, u); d += `M${n1(x - u * 14)} ${n1(y)}l-3.4 13`; } return L(d, c || '#3b7fb8', 2, 'opacity=".85"'); };
  const snow = (x0, x1, y0, y1, amt, t) => { let s = ''; const n = Math.round((x1 - x0) * (y1 - y0) / 620 * amt); for (let i = 0; i < n; i++) { const u = (rnd(i + 41) + t * 3.4) % 1; s += C(mix(x0, x1, rnd(i + 9)) + Math.sin(u * 9 + i) * 5, mix(y0, y1, u), 2.6 + rnd(i) * 1.8, '#fff', 'stroke="#9db7c6" stroke-width=".8"'); } return s; };
  const smoke = (x, y, t, n, c, dx, o) => { let s = ''; for (let i = 0; i < n; i++) { const u = (i / n + t * 1.6) % 1; s += C(x + u * (dx == null ? 46 : dx) + Math.sin(u * 7 + i) * 4, y - u * 74, 6 + u * 17, c || '#8c979e', `opacity="${n1((1 - u) * (o || .75) * 10) / 10}"`); } return s; };
  const waves = (x0, x1, y, t, c) => { let d = ''; for (let x = x0; x < x1 - 22; x += 46) d += `M${n1(x + (t * 90) % 23)} ${n1(y)}q6 -5 12 0t12 0`; return L(d, c || '#fff', 2, 'opacity=".6"'); };
  const shake = (x, y, r, k) => { let s = ''; for (let i = 1; i <= 3; i++) { const q = r * i / 3; s += L(`M${n1(x - q * .8)} ${n1(y - q * .5)}A${n1(q)} ${n1(q)} 0 0 1 ${n1(x + q * .8)} ${n1(y - q * .5)}`, '#d7402f', 3.4, `opacity="${n1(k * (1.1 - i * .22) * 10) / 10}"`); } return s; };

  let uid = 0;
  const SKY = (a, b) => `<defs><linearGradient id="mk${++uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a || '#bfdcea'}"/><stop offset="1" stop-color="${b || '#edf5f7'}"/></linearGradient></defs>` + R(0, 0, 1000, 460, `url(#mk${uid})`);
  const ground = (d, c, o) => P(d + 'V460H0Z', c || '#c7a56f', o);

  const F = {};
  /* スマホで見せる横の位置。段階のはじめに動いて、あとは止まる */
  const four = (v, t) => { const i = Math.max(0, Math.min(3, Math.ceil(t * 4 - .02) - 1)); return i ? mix(v[i - 1], v[i], G(t, i / 4, i / 4 + .07)) : v[0]; };

  /* ==== 地球温暖化 ==== */
  F.warm = { fx: [250, 604, 266, 800], draw(t) {
    const a = G(t, 0, .22), b = G(t, .25, .48), c = G(t, .5, .74), d = G(t, .76, 1), sea = 372 - d * 24; let s = SKY(mixc('#9fcbe2', '#e6c7a4', d * .7), mixc('#eaf4f8', '#fbeadb', d * .7));
    /* 大気の中の二酸化炭素 */
    s += P('M0 150Q500 86 1000 150V206Q500 142 0 206Z', '#c98a4b', `opacity="${n1((.16 + c * .34) * 100) / 100}"`);
    const N = Math.round(26 + c * 74); for (let i = 0; i < N; i++) { const x = ((i * 137.5) % 990) + 5 + rnd(i) * 8, top = 150 - 64 * (1 - ((x - 500) / 500) ** 2) * .5; s += at(x, top + 8 + rnd(i + 60) * 42, 1, C(-4.6, 0, 3, '#c0392b') + C(4.6, 0, 3, '#c0392b') + C(0, 0, 3.6, '#4a3a33')); }
    s += R(620, sea, 380, 460 - sea, '#5ba6cd') + waves(640, 1000, sea + 12, t);
    /* 氷河の山 */
    s += P(`M872 ${n1(sea + 6)}L930 236L1000 176V460H872Z`, '#9a9189') + P(`M${n1(mix(886, 922, d))} ${n1(mix(330, 268, d))}L930 232L1000 172V${n1(mix(380, 268, d))}Q960 ${n1(mix(382, 280, d))} ${n1(mix(886, 922, d))} ${n1(mix(330, 268, d))}Z`, '#f7fbfd', 'stroke="#a7c6d6" stroke-width="1.6"');
    /* 低い島 */
    s += P('M664 460Q690 352 748 350Q806 352 836 460Z', '#e0cb94') + L('M756 351Q760 322 752 306', '#8a6544', 5) + P('M752 306q-26 -14 -34 6q18 -8 34 -6q-12 -24 6 -28q-4 14 -6 28q18 -18 34 -2q-18 -4 -34 2', '#4f8f4a') + house(722, 352, .8) + fade(d, R(620, sea, 252, 460 - sea, '#5ba6cd', 0, 'opacity=".55"'));
    s += ground('M0 352H596Q622 354 640 460', '#a9bf7c') + P('M0 366H608L640 460H0Z', '#b9966a');
    s += factory(96, 352, 1.05) + factory(214, 352, .8) + car(300, 352, .9) + tree(356, 352, .8) + tree(392, 352, .95) + fade(.25 + c * .75, smoke(122, 252, t, Math.round(3 + c * 6), '#7e868a', 40) + smoke(233, 276, t, Math.round(2 + c * 5), '#7e868a', 36));
    s += sun(86, 58, 32);
    [[150, 100, 256], [196, 88, 336], [256, 78, 410]].forEach(([x, y, X], i) => { s += arrow([[x, y], [X, 344]], '#f2a02e', 8, G(t, i * .04, .16 + i * .04)); });
    s += fade(b, arrow([[436, 340], [456, 40]], '#d7402f', mix(9, 5, c), b)); 
    [[474, 520], [540, 586]].concat(c > .1 ? [[506, 552], [572, 616]] : []).forEach(([x, X], i) => { const q = i < 2 ? b : c; s += arrow([[x, 340], [(x + X) / 2 - 4, 158], [(x + X) / 2 + 12, 158], [X, 336]], '#d7402f', i < 2 ? mix(6, 9, c) : 7, q); });
    s += fade(IN(a), tag(206, 206, '日光は大気を通りぬける')) + fade(IN(b), tag(604, 40, '地面から出た熱の一部は、宇宙へにげる', { to: [456, 66] }) + (c < .5 ? tag(700, 262, '温室効果ガスが、|熱を地表へもどす', { to: [562, 200] }) : ''));
    s += fade(IN(c), tag(178, 420, '化石燃料をもやすと、二酸化炭素がふえる') + tag(742, 262, 'もどる熱がふえる', { to: [600, 214], c: '#a52c1f' }));
    /* 温度計 */
    s += fade(.3 + d * .7, R(842, 40, 16, 104, '#fff', 8, 'stroke="#12232c" stroke-width="2"') + C(850, 152, 15, '#d7402f', 'stroke="#12232c" stroke-width="2"') + R(846.5, 128 - d * 56, 7, 22 + d * 56, '#d7402f', 3)) + fade(IN(d), tag(936, 74, '気温が上がる', { to: [862, 74], c: '#a52c1f' }) + tag(918, 392, '氷河がとける', { to: [938, 280] }) + tag(746, 430, '海面が上がり、低い島が水につかる'));
    return s;
  } };

  /* ==== オゾン層の破壊 ==== */
  let south = null;
  function southMap() {                       // 南極の真上から見た陸地
    if (south != null || !window.WORLD) return south || ''; const W = window.WORLD; let d = '', ice = '';
    W.land.forEach(l => { let x = l[0], y = l[1]; const p = [[x, y]]; for (let i = 2; i < l.length; i += 2) { x += l[i]; y += l[i + 1]; p.push([x, y]); } if (Math.min(...p.map(q => q[1])) / W.q > -8) return; const o = p.map(([a, b]) => { const la = b / W.q * Math.PI / 180, lo = a / W.q * Math.PI / 180, r = la < 0 ? Math.cos(la) : 1; return [r * Math.sin(lo) * 100, -r * Math.cos(lo) * 100]; }).filter((q, i) => i % 2 === 0); if (Math.min(...p.map(q => q[1])) / W.q < -62) ice += poly(o, true); else d += poly(o, true); });
    return (south = P(d, '#c9bfa3') + P(ice, '#f3f8fa'));
  }
  F.ozone = { fx: [200, 262, 330, 450], draw(t) {
    const a = G(t, 0, .22), b = G(t, .24, .48), c = G(t, .5, .74), d = G(t, .76, 1); let s = SKY('#2b4d74', '#d3e9f3');
    s += R(0, 0, 660, 60, '#1b3557', 0, 'opacity=".5"') + ground('M0 396H660', '#a9bf7c') + R(660, 0, 340, 460, '#14303f');
    s += L('M0 268H660', '#fff', 1.6, 'stroke-dasharray="7 7" opacity=".8"') + T(64, 258, '成層圏', { s: 15 }) + T(64, 292, '対流圏', { s: 15 });
    /* オゾン層と穴 */
    const hole = 92 * c, hx0 = 430; s += P(hole < 3 ? 'M0 126H660V178H0Z' : `M0 126H${n1(hx0 - hole)}q10 26 0 52H0ZM660 126H${n1(hx0 + hole)}q-10 26 0 52H660Z`, '#6fd0e8', 'opacity=".55"');
    for (let i = 0; i < 54; i++) { const x = 14 + (i % 27) * 24, y = 138 + (i > 26 ? 26 : 0) + rnd(i) * 6; if (Math.abs(x - hx0) < hole) continue; s += C(x - 4, y + 3, 4, '#2f8fd0') + C(x + 4, y + 3, 4, '#2f8fd0') + C(x, y - 4, 4, '#2f8fd0'); }
    s += tag(108, 104, 'オゾン層', { c: '#1f6f9e' });
    /* 紫外線 */
    const uv = (x, y, w) => { let q = `M${x} ${y}`; for (let i = 0; i < w; i++) q += `q${i % 2 ? -7 : 7} 9 0 18`; return L(q, '#b48cf2', 4.4); };
    s += sun(330, 18, 20); [180, 250, 330, 540, 610].forEach(x => { s += uv(x, 40, 4); }); s += uv(410, 40, c > .5 ? (d > 0 ? Math.round(4 + d * 13) : 6) : 4) + uv(454, 40, c > .5 ? (d > 0 ? Math.round(4 + d * 13) : 6) : 4) + T(504, 44, '紫外線', { s: 15 });
    /* 冷蔵庫とスプレー */
    s += at(70, 396, 1, R(-19, -72, 38, 72, '#eef3f5', 4, 'stroke="#43545f" stroke-width="2"') + L('M-19 -46H19M10 -62V-52M10 -40V-26', '#43545f', 2)) + at(126, 396, 1, R(-11, -40, 22, 40, '#d9538f', 3, 'stroke="#5e2440" stroke-width="1.6"') + R(-5, -50, 10, 10, '#eef3f5', 2, 'stroke="#43545f" stroke-width="1.4"')) + block(180, 396, 44, 58) + house(262, 396, 1);
    /* フロンの粒 */
    const cfc = (x, y) => C(x, y, 7, '#f2a02e', 'stroke="#7a4a08" stroke-width="1.4"') + C(x + 8, y - 5, 5, '#55d69a', 'stroke="#1b6b45" stroke-width="1.2"');
    for (let i = 0; i < 9; i++) { const q = i / 9, up = cl(a * .5 + b * .75 - q * .28, 0, 1), x = mix(100 + (i % 3) * 18, hx0 - 66 + (i % 5) * 32, up), y = mix(344 - (i % 4) * 12, 214 + (i % 3) * 14, up) - (c > 0 ? c * 34 : 0); if (a > q * .7) s += cfc(x, y); }
    if (c > 0) for (let i = 0; i < 8; i++) { const w = i * .785 + t * 9; s += C(hx0 + Math.cos(w) * hole * .82, 152 + Math.sin(w) * 22, 5.4, '#55d69a', 'stroke="#1b6b45" stroke-width="1.4"'); }
    s += man(420, 396, 1.1) + man(456, 396, 1, '#d9538f');
    s += fade(IN(a), tag(152, 432, '冷蔵庫やスプレーに使ったフロンが出る')) + (c < .4 ? fade(IN(b), tag(232, 214, '分解されず、|成層圏まで昇る', { to: [330, 226] })) : '') + fade(IN(c), tag(210, 220, '紫外線で分かれた塩素が、|オゾンをこわす', { to: [hx0 - hole + 6, 170] })) + fade(IN(d), tag(556, 292, '強い紫外線がとどき、|皮膚がんや白内障がふえる', { to: [464, 364], c: '#5a3a99' }));
    /* 南極側から見た地球 */
    const RR = 142, hr = mix(.1, .47, c) * RR; s += at(830, 224, 1, C(0, 0, RR, '#2c6f97', 'stroke="#7fb0c9" stroke-width="2"') + `<g transform="scale(${RR / 100})">${southMap()}</g>` + (c > .01 ? `<g transform="rotate(${n1(t * 40)})">` + E(6, 2, hr * 1.07, hr * .93, '#5a3a99', 'opacity=".62" stroke="#d9c8ff" stroke-width="2.4"') + '</g>' : ''));
    s += T(830, 44, '南極の真上から見た地球', { s: 16, c: '#fff', h: false }) + (c > .3 ? fade(IN(c), tag(830, 410, 'オゾンホール（9〜10月ごろに大きい）', { c: '#5a3a99' })) : T(830, 410, '1970年代まで、穴はなかった', { s: 15, c: '#dbe6eb', h: false }));
    return s;
  } };

  /* ==== 酸性雨 ==== */
  F.acid = { fx: [240, 534, 700, 780], draw(t) {
    const a = G(t, 0, .22), b = G(t, .24, .48), c = G(t, .5, .74), d = G(t, .76, 1), dark = mixc('#ffffff', '#9aa0a0', b); let s = SKY(mixc('#a9d3e8', '#b9c0be', b * .7), '#eef5f6');
    s += P('M540 372L640 214L716 300L742 280L800 372Z', '#8fa287') + ground('M0 372H1000', '#a9bf7c') + R(0, 392, 1000, 68, '#b9966a');
    /* 工場・発電所・自動車 */
    s += factory(88, 372, 1.15) + factory(224, 372, .95) + at(326, 372, 1, P('M-22 0Q-12 -34 -17 -62H17Q12 -34 22 0Z', '#c9d2d6', 'stroke="#5d6b74" stroke-width="1.6"')) + car(386, 390, 1) + car(300, 392, .9, '#3f82e0');
    s += fade(.25 + a * .75, smoke(114, 262, t, 8, '#a08a4a', 70, .9) + smoke(246, 284, t, 7, '#a08a4a', 70, .9) + smoke(326, 312, t, 5, '#c9ced1', 50) + smoke(364, 378, t, 4, '#a08a4a', -30, .5));
    s += L('M470 214V372', '#12232c', 2.4, 'stroke-dasharray="10 8" opacity=".65"') + T(470, 204, '国境', { s: 15 });
    /* 風で流れる */
    for (let i = 0; i < 26; i++) { const u = cl(b * 1.35 - rnd(i) * .35, 0, 1); if (a > .3) s += C(mix(160 + rnd(i + 7) * 200, 590 + rnd(i + 31) * 250, u), mix(210 - rnd(i + 50) * 60, 96 + rnd(i + 12) * 40, u), 4.4, i % 2 ? '#c9a227' : '#c06a2e', `opacity="${.9 * a}"`); }
    s += fade(b, flow([[250, 116], [420, 72], [560, 82]], '#5d7482', 8, t, b));
    s += cloud(620, 96, 1.25, dark) + cloud(756, 84, 1.45, dark) + cloud(876, 104, 1.1, dark) + rain(560, 940, 130, 368, c, t, '#8a7a1e');
    /* 森・湖・石像 */
    [[560, 372], [588, 344], [612, 372], [640, 330], [662, 366], [690, 346], [716, 372]].forEach(([x, y], i) => { const k = G(d, i * .08, .45 + i * .08); s += k > .85 ? tree(x, y, 1, 0, 1) : pine(x, y, 1, mixc('#3f7a4c', '#a8874a', k)); });
    s += P('M752 372H890Q880 432 820 432Q762 430 752 372Z', mixc('#5ba6cd', '#8fb3a6', d)) + fish(800, 396, .8, 0, d * 180) + fish(842, 406, .7, '#c9ced1', d * 170) + fish(812, 416 - d * 34, .6, '#d9538f', d * 180);
    s += at(944, 372, 1.15, R(-17, -14, 34, 14, '#cfd3d2', 0, 'stroke="#7f8a8f" stroke-width="1.4"') + P('M-9 -14Q-12 -40 -7 -50H7Q12 -40 9 -14Z', '#e3e6e4', 'stroke="#7f8a8f" stroke-width="1.4"') + C(0, -58 + d * 3, 8 - d * 2, '#e3e6e4', 'stroke="#7f8a8f" stroke-width="1.4"') + fade(d, L('M-7 -46q4 8 0 14t2 14M5 -48q-4 10 0 16t-2 14M-3 -30l5 5', '#7d7440', 2.6)));
    s += fade(IN(a), tag(190, 426, '硫黄酸化物（SOx）と窒素酸化物（NOx）が出る')) + fade(IN(b), tag(396, 144, '風に乗り、国境をこえる') + (c < .5 ? tag(760, 170, '雲の中で硫酸や硝酸にかわる') : '')) + fade(IN(c), tag(836, 208, 'pH5.6以下の雨がふる', { c: '#6f5f12' })) + fade(IN(d), tag(620, 426, '森がかれる', { to: [636, 366] }) + tag(822, 446, '湖の魚がへる') + tag(944, 270, '石像がとける', { to: [944, 306] }));
    return s;
  } };

  /* ==== 砂漠化 ==== */
  F.desert = { fx: [480, 620, 560, 590], draw(t) {
    const a = G(t, 0, .2), b = G(t, .24, .48), c = G(t, .5, .74), d = G(t, .76, 1), y0 = 330, top = y0 + d * 17; let s = SKY(mixc('#9fd0ea', '#e8cfa2', c * .5 + d * .5), mixc('#f1f6ee', '#f6e6c8', c));
    s += sun(900, 60, 28) + cloud(180, 66, .8 * (1 - c * .3), '#fff');
    s += P(`M0 ${n1(top)}H1000V460H0Z`, mixc('#a77f4f', '#d3b179', c)) + R(0, 372, 1000, 88, '#d8bd8b') + P('M0 372H1000', 'none') + T(66, 362, '土', { s: 15 }) + T(66, 400, '砂や岩', { s: 15 });
    /* 草 */
    let gr = ''; for (let i = 0; i < 130; i++) { const x = rnd(i + 11) * 1000, k = c * 1.15 + b * .22; if (rnd(i + 200) < k) continue; const h = 18 + rnd(i) * 14; gr += `M${n1(x)} ${n1(top)}l-4 ${n1(-h)}M${n1(x)} ${n1(top)}l0 ${n1(-h * 1.2)}M${n1(x)} ${n1(top)}l5 ${n1(-h * .9)}`; } s += L(gr, mixc('#6ea34a', '#b7a14c', b * .7 + c * .3), 2.4);
    /* 木と切り株 */
    [642, 690, 736, 788, 842, 888].forEach((x, i) => { const cut = b > .15 + i * .14; s += cut ? at(x, top, 1.7, R(-4, -8, 8, 8, '#7a5b3f') + E(0, -8, 4.4, 1.8, '#d9bd92')) : tree(x, top, 1.7, '#7d9c45'); });
    s += house(946, top, 1.7, '#c7a56f') + man(884, top, 1.6, '#c0392b') + (b > .3 ? man(812, top, 1.6, '#8a68f2') + at(822, top - 46, 1.7, L('M-9 0H11M-7 -4H13', '#7a5b3f', 3.4)) : '');
    /* 家畜 */
    const n = Math.round(2 + b * 7); for (let i = 0; i < n; i++) s += cow(340 + (i * 83) % 270, top + (i % 3) * 5, 1.25 + (i % 3) * .14, i % 2);
    /* 畑 */
    const w = mix(110, 270, b); let rows = ''; for (let x = 36; x < 30 + w; x += 20) rows += `M${x} ${n1(top)}v${n1(-mix(26, 8, c))}m-7 -4l7 7l7 -7`; s += R(24, top - 3, w, 7, '#8d6236') + L(rows, mixc('#5f9a3c', '#b28f45', c), 3.4);
    /* ひびと、飛ぶ土 */
    if (c > 0) { let k = ''; for (let i = 0; i < 26; i++) { const x = 300 + i * 27; k += `M${x} ${n1(top)}l${n1((rnd(i) - .5) * 12)} ${n1(8 + rnd(i + 5) * 14)}l${n1((rnd(i + 9) - .5) * 14)} 9`; } s += fade(c, L(k, '#7c5a34', 2)); }
    if (d > 0) { let q = ''; for (let i = 0; i < 120; i++) { const u = (rnd(i) + t * 3) % 1; q += C(u * 1000, top - 6 - rnd(i + 90) * 96 * (.4 + u * .6), 2 + rnd(i + 4) * 2, '#b98a48', 'opacity=".8"'); } s += fade(d, q + flow([[250, 250], [470, 226], [700, 236]], '#8a6a3a', 9, t, d) + P(`M0 ${n1(top)}Q70 ${n1(top - 78 * d)} 170 ${n1(top - 12 * d)}Q210 ${n1(top - 2)} 250 ${n1(top)}Z`, '#e4c98f', 'stroke="#b79a5e" stroke-width="1.4"')); }
    s += fade(IN(a) * OUT(b), tag(478, 220, '雨が少なくても、草と家畜がつり合っていた')) + fade(IN(b) * OUT(d), tag(160, 244, '過耕作|畑を休ませない', { to: [160, 306] }) + tag(478, 236, '過放牧|家畜をふやしすぎる', { to: [478, 298] }) + tag(790, 214, '薪の取りすぎ', { to: [818, 282] })) + fade(IN(c), tag(560, 412, '草がなくなり、土がむき出しになる')) + fade(IN(d), tag(486, 176, '風が、土の養分ごと吹き飛ばす', { c: '#7a4f16' }) + tag(200, 432, '作物も草も育たない土地になる', { c: '#7a4f16' }));
    return s;
  } };

  /* ==== 塩害とアラル海 ==== */
  F.aral = { fx: [720, 430, 420, 744], draw(t) {
    const a = G(t, 0, .2), b = G(t, .24, .48), c = G(t, .5, .74), d = G(t, .76, 1), y = 300; let s = SKY('#9fd0ea', mixc('#f1f6ee', '#f4e8d2', c)) + sun(520, 54, 28);
    const lk = 1 - b * .42 - c * .2 - d * .2, wl = mix(414, 306, lk), sal = c * .6 + d * .4;
    s += P('M0 300L60 150L104 208L142 168L206 300Z', '#8f8a86') + P('M44 190L60 150L80 176L68 186L60 178ZM128 186L142 168L158 200L146 196L140 202Z', '#fff');
    s += P(`M0 300H640Q672 300 690 340Q724 414 806 416Q892 414 926 340Q944 300 964 300H1000V460H0Z`, '#cfae7a') + P('M0 330H650Q672 336 688 372Q724 432 806 434Q892 432 926 372Q940 334 1000 330V460H0Z', '#b18c5c', 'opacity=".5"');
    /* 地下水 */
    const gw = mix(428, 322, c * .92); s += P(`M0 ${n1(gw)}H664Q700 ${n1(gw + 60)} 740 460H0Z`, '#5ba6cd', 'opacity=".5"') + L(`M0 ${n1(gw)}H664`, '#2f7199', 2.4, 'stroke-dasharray="9 6"');
    /* 湖。水ぎわの線は、くぼみの形から計算 */
    const wx = (y2) => { const q = cl((416 - y2) / 116, 0, 1); return 116 * Math.pow(q, .42); }; const hw = wx(wl);
    s += P(`M${n1(806 - hw)} ${n1(wl)}H${n1(806 + hw)}Q${n1(806 + hw * .82)} 416 806 416Q${n1(806 - hw * .82)} 416 ${n1(806 - hw)} ${n1(wl)}Z`, '#5ba6cd');
    if (b > .2) s += fade(b, L(`M${n1(806 - 114)} 312Q${n1(806 - 96)} 372 ${n1(806 - hw - 4)} ${n1(Math.min(412, wl + 6))}M${n1(806 + 114)} 312Q${n1(806 + 96)} 372 ${n1(806 + hw + 4)} ${n1(Math.min(412, wl + 6))}`, '#f7f4ea', 6));
    s += boat(b < .12 ? 760 : mix(760, 734, G(b, .1, .6)), Math.min(wl - 2, 372), .85, b < .3 ? 0 : mix(0, 15, G(b, .3, .8)));
    /* 川 */
    s += L('M140 296Q200 296 250 299', '#4d9fc9', 10) + L('M250 299H650', '#4d9fc9', mix(10, 2, b)) + (lk > .5 ? L(`M650 299Q684 306 ${n1(806 - hw + 6)} ${n1(wl + 2)}`, '#4d9fc9', mix(9, 1.5, b)) : '') + flow([[146, 280], [240, 284]], '#2f7199', 5, t, a) + (b < .7 ? fade(1 - b, flow([[520, 284], [640, 284]], '#2f7199', 5, t, a)) : '');
    /* 綿花の畑 */
    const f = mix(.18, 1, b); let cot = ''; for (let x = 262; x < 262 + 330 * f; x += 22) { const wil = c > .3 && rnd(x) < c * .75; cot += at(x, y - 2, .9, L('M0 0V-22M0 -10L-7 -18M0 -13L7 -21', wil ? '#a08a4a' : '#4f8f4a', 2.6) + (wil ? '' : C(-7, -20, 4.6, '#fff', 'stroke="#9fb0b6" stroke-width="1"') + C(7, -23, 4.6, '#fff', 'stroke="#9fb0b6" stroke-width="1"') + C(0, -26, 5, '#fff', 'stroke="#9fb0b6" stroke-width="1"'))); } s += cot;
    if (b > 0 && c < .95) { for (let x = 274; x < 262 + 330 * f; x += 44) s += L(`M${x} 303v${n1(20 + 8 * Math.sin(t * 30 + x))}`, '#2f7199', 3, 'opacity=".8"'); }
    if (c > 0) { for (let x = 286; x < 590; x += 50) s += arrow([[x, gw + 4], [x, 262 - 8 * Math.sin(t * 24 + x)]], '#3f82e0', 3.4, c, { halo: false }); let q = ''; for (let i = 0; i < 90 * sal; i++) q += C(256 + rnd(i) * 344, 301 + rnd(i + 8) * 5, 2.6, '#fff', 'stroke="#c9b98f" stroke-width=".7"'); s += q; }
    if (d > 0) { let q = ''; for (let i = 0; i < 90; i++) { const u = (rnd(i) + t * 3) % 1; q += C(mix(900, 420, u), 330 - u * 90 - rnd(i + 60) * 44, 2.4, i % 2 ? '#fff' : '#c9a86a', 'stroke="#a98f5c" stroke-width=".6"'); } s += fade(d, q + flow([[830, 236], [700, 206], [560, 214]], '#8a6a3a', 8, t, d)); }
    s += tag(94, 412, '山の雪どけ水', { to: [96, 236] }) + fade(IN(a) * OUT(b), tag(806, 252, '川の水が、湖をみたしていた')) + fade(IN(b), (c < .6 ? tag(424, 224, '川の水を綿花の畑へ引く（かんがい）', { to: [424, 270] }) : '') + (d < .5 ? tag(826, K > 1.5 ? 164 : 250, '湖に水がとどかず、小さくなる', { to: [806, Math.round(wl)] }) : '')) + fade(IN(c), tag(360, 432, '水のやりすぎで地下水が上がる', { to: [360, Math.round(gw) + 6] }) + (d < .5 ? tag(420, 210, '水が蒸発し、塩だけが地表に残る（塩害）', { to: [436, 298] }) : '')) + fade(IN(d), tag(744, 166, '干上がった湖の底から、塩と砂が飛ぶ', { c: '#7a4f16' }) + tag(420, 226, '塩害で、作物が育たない', { to: [436, 298], c: '#7a4f16' }));
    return s;
  } };

  /* ==== 熱帯林の減少 ==== */
  F.forest = { fx: [500, 440, 520, 440], draw(t) {
    const b = G(t, .24, .48), c = G(t, .5, .74), d = G(t, .76, 1), a = G(t, 0, .2); let s = SKY('#a9d8ea', '#e6f2ee');
    const X = (u, v) => 60 + u * 9 + (13 - v) * 17 - 60, Y = v => 116 + v * 24.5, road = 6.6;       // u は横のます（0〜88）、v は奥から手前（0〜13）
    s += P('M0 128Q120 92 260 112T560 100T820 108T1000 98V460H0Z', '#3f7d49') + P(`M0 122H1000V460H0Z`, '#4a8a50');
    const br = [10, 26, 42, 58, 72], open = (u, v) => { const e = Math.min(...br.map((q, i) => Math.abs(u - q) + Math.max(0, i * .5 - c * 6)));
      const m = Math.abs(v - road); let k = b * 1.2 > u / 88 && m < .75 + d * .5 ? 1 : 0; const reach = c * (4 + rnd(Math.round(u / 8) * 3 + Math.round(v / 3)) * 4) + d * 5.2; if (c > 0 && e < reach && m < c * 9) k = 1; return k; };
    /* 開けた土地 */
    const quad = (u0, u1, v0, v1, col, o) => P(poly([[X(u0, v0), Y(v0)], [X(u1, v0), Y(v0)], [X(u1, v1), Y(v1)], [X(u0, v1), Y(v1)]], true), col, o);
    const cell = 2; let past = '', crop = '', rowl = ''; if (c > 0) for (let v = 0; v < 13; v++) for (let u = 0; u < 88; u += cell) if (open(u + 1, v + .5)) { const q = poly([[X(u, v), Y(v)], [X(u + cell + .1, v), Y(v)], [X(u + cell + .1, v + 1.05), Y(v + 1.05)], [X(u, v + 1.05), Y(v + 1.05)]], true); if (d > .15 && rnd(Math.floor(u / 16) * 7 + Math.floor(v / 4)) < d * .66) { crop += q; rowl += `M${n1(X(u + .6, v))} ${Y(v)}L${n1(X(u + .6, v + 1))} ${Y(v + 1)}`; } else past += q; }
    s += P(past, '#cdbf7c') + P(crop, '#e0cf62') + L(rowl, '#7fa63a', 2.4);
    if (b > .03) { s += L(`M${n1(X(0, road) - 80)} ${Y(road)}L${n1(X(88 * Math.min(1, b * 1.1), road))} ${Y(road)}`, '#b0805a', 13) + L(`M${n1(X(0, road) - 80)} ${Y(road)}L${n1(X(88 * Math.min(1, b * 1.1), road))} ${Y(road)}`, '#f0e2c8', 2, 'stroke-dasharray="14 12"'); }
    br.forEach((q, i) => { const k = G(c, i * .08, .6 + i * .08); if (k > 0) s += L(`M${n1(X(q, road - road * k))} ${n1(Y(road - road * k))}L${n1(X(q, road + (13 - road) * k))} ${n1(Y(road + (13 - road) * k))}`, '#b0805a', 6); });
    /* 木 */
    for (let v = 0; v < 13; v++) { const A = ['', '', '']; for (let i = -14; i < 50; i++) { const u = i * 2 + rnd(v * 70 + i + 20) * 1.3 - 2, w = v + .5 + (rnd(v * 31 + i * 7 + 140) - .5) * .6; if (u > 0 && open(cl(u, 0, 87), w)) continue; const x = X(u, w), y = Y(w), r = 10.5 + rnd(i * 3 + v + 60) * 4.5; if (x < -14 || x > 1012) continue; A[Math.floor(rnd(i + v * 17 + 30) * 3)] += `M${n1(x - r)} ${n1(y - 11)}a${n1(r)} ${n1(r)} 0 1 0 ${n1(r * 2)} 0a${n1(r)} ${n1(r)} 0 1 0 ${n1(-r * 2)} 0`; } A.forEach((q, i) => { s += P(q, ['#2f7a44', '#3f9150', '#276b3b'][i], 'stroke="#1c4f2b" stroke-width=".9"'); }); }
    /* 川。土が流れこむとにごる */
    s += L('M1000 236Q930 250 900 300T820 392T760 470', '#1c4f2b', 34, 'opacity=".35"') + L('M1000 230Q930 244 900 294T820 386T760 464', mixc('#4d9fc9', '#b98d55', d), 28);
    if (c > .4) [[26, 3.2], [30, 9.6], [44, 10.8], [58, 3.6], [12, 9.4], [62, 9]].forEach(([u, v], i) => { if (i < c * 6) s += cow(X(u + 2, v), Y(v), .72, i % 2); });
    if (c > .2) s += at(X(18, road) + 0, Y(road) + 4, 1, R(-34, -20, 46, 14, '#7a5b3f', 6) + L('M-30 -16H8M-30 -11H8', '#c9a27a', 2) + R(12, -24, 18, 18, '#d7402f', 3) + C(-22, -3, 6, '#26343b') + C(0, -3, 6, '#26343b') + C(21, -3, 6, '#26343b'));
    if (d > 0) [250, 520, 690].forEach((x, i) => { s += arrow([[x, 250 + i * 20], [x + 10, 70]], '#5d6b74', 9, G(d, i * .1, .6 + i * .12)); });
    s += fade(IN(a) * OUT(b), tag(500, 300, '高い木がしげる森。多くの種類の生き物がすむ')) + fade(IN(b) * OUT(c), tag(330, 354, '森に幹線道路が通る', { to: [330, Math.round(Y(road))] })) + fade(IN(c) * OUT(d), tag(560, 62, '道から枝道がのび、牧場にかわる', { to: [476, 150] })) + fade(IN(c), tag(150, 330, '木を切って売る', { to: [Math.round(X(16, road)), Math.round(Y(road)) - 8] })) + fade(IN(d), tag(520, 418, '大豆やアブラヤシの大きな畑になる', { c: '#6f5f12' }) + tag(420, 42, '木がためていた炭素が、二酸化炭素になって出る', { c: '#37474f' }) + tag(898, 196, '土が川へ流れこむ', { to: [912, 272] }));
    return s;
  } };

  /* ==== 海洋プラスチックごみ ==== */
  F.plastic = { fx: [160, 380, 560, 725], draw(t) {
    const a = G(t, 0, .22), b = G(t, .24, .48), c = G(t, .5, .74), d = G(t, .76, 1), y = 196; let s = SKY() + sun(610, 44, 24);
    s += P(`M330 ${y}H1000V460H330Z`, '#6db5d8') + P('M330 300H1000V460H330Z', '#3f86b0', 'opacity=".6"') + P('M330 392H1000V460H330Z', '#2c6890', 'opacity=".6"');
    s += P('M0 150H196Q250 152 300 186Q360 232 430 320Q520 420 700 432T1000 436V460H0Z', '#c7a56f') + P('M0 150H196Q250 152 300 186L330 206H300Q240 168 196 166H0Z', '#a9bf7c') + waves(350, 1000, y + 9, t);
    s += block(22, 150, 44, 74) + block(72, 150, 38, 52, '#a58d7a') + house(142, 150, 1) + man(178, 150, .95);
    s += L('M186 160Q250 164 298 196L344 204', '#4d9fc9', 9);
    /* ごみ。つまみに合わせて、町→川→海→くだける */
    const bottle = (x, yy, k, r) => at(x, yy, k, R(-5, -9, 10, 20, '#e6f4fa', 3, 'stroke="#2f7199" stroke-width="1.6"') + R(-3, -14, 6, 5, '#3f82e0', 1), r), bag = (x, yy, k, r) => at(x, yy, k, P('M-9 -8Q-5 -14 -3 -8H3Q5 -14 9 -8L11 9H-11Z', '#fff', 'stroke="#7f8a8f" stroke-width="1.5" stroke-linejoin="round"'), r);
    const way = curve([[120, 142], [186, 152], [250, 158], [300, 188], [360, y - 2], [520, y], [690, y - 1], [880, y + 1]], 10), pos = u => way[Math.round(cl(u, 0, 1) * (way.length - 1))];
    for (let i = 0; i < 9; i++) { const u = cl(a * .16 + b * (.34 + i * .055) + c * .14 - (1 - a) * i * .02, 0, 1), [x, yy] = pos(u + (i % 3) * .02 * a), k = 1 - c * .55; if (a * 9 > i) s += (i % 2 ? bag : bottle)(x + (i - 4) * 5 * a, yy - 2 + Math.sin(t * 20 + i) * 2, k, i * 47 + t * 200); }
    if (c > 0) { let q = ''; for (let i = 0; i < 130 * c; i++) { const x = 480 + rnd(i) * 470; q += R(x, y + 8 + rnd(i + 70) * (30 + 150 * c), 4.6, 4.6, ['#fff', '#f26fb6', '#ffd35c', '#55d69a'][i % 4], 1, 'stroke="#1c4256" stroke-width=".6"'); } s += q + [570, 640].map(x => L(`M${x} 92q8 12 0 24t0 24t0 24`, '#8a68f2', 4, `opacity="${n1(c)}"`)).join(''); }
    /* 魚から人へ */
    s += fish(mix(700, 640, d), 262, .75, '#e08a2e') + fish(mix(752, 690, d), 284, .75, '#e08a2e') + fish(mix(720, 668, d), 306, .75, '#e08a2e') + fish(mix(900, 800, d), 330, 2, '#5d7482') + boat(872, y + 2, 1) + man(880, y - 10, .8);
    if (d > 0) s += arrow([[664, 288], [742, 324]], '#d7402f', 6, G(d, .1, .5)) + arrow([[806, 312], [848, 270], [866, 214]], '#d7402f', 6, G(d, .5, 1));
    s += fade(IN(a), tag(110, 40, '町でごみが散らばる', { to: [150, 136] })) + fade(IN(b) * OUT(d), tag(330, 118, '雨と川が、海へ運ぶ', { to: [292, 184] })) + fade(IN(c), tag(420, 62, '紫外線と波で、細かくくだける')  + (d < .4 ? tag(650, 372, 'マイクロプラスチック（5mm以下）', { to: [650, 300] }) : '')) + fade(IN(d), tag(560, 380, '小さな魚が食べる', { to: [640, 290] }) + tag(776, 410, '大きな魚が食べる', { to: [792, 350] }) + tag(900, 118, '人の口へも入る', { to: [886, 162], c: '#a52c1f' }));
    return s;
  } };

  return {
    thin, fig(code, t, o) { K = (o && o.k) || 1; return F[code].draw(cl(t, 0, 1)); }, at: (code, t) => four(F[code].fx, t), has: c => !!F[c], add(o) { Object.assign(F, o); }, wide: 1000, high: 460,
    kit: { G, mix, mixc, cl, rnd, P, L, R, C, E, T, at, fade, poly, curve, arrow, flow, tag, cloud, house, block, tree, pine, factory, car, man, cow, fish, boat, sun, rain, snow, smoke, waves, shake, SKY, ground, n1 }
  };
})();
