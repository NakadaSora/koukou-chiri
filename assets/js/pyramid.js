/* 人口ピラミッドの部品（「人口と都市」のページで使う）。データは pyramids.js と pop-stats.js
 *
 *   PYRAMID.get('JP', 2025)        その国・その年の { m: [男21階級], f: [女21階級] }。値は総人口にしめる割合（%）
 *   PYRAMID.shape('fuji')          5つの型の模式図（fuji 富士山型 / bell 釣鐘型 / pot つぼ型 / star 星型 / gourd ひょうたん型）
 *   PYRAMID.svg(d, 設定)            SVG の文字列。big: true で年齢の目もり付き、ghost で重ねる線、max で横の目もりの最大（%）
 *   PYRAMID.val('JP', 'o', 2027)   pop-stats.js の値（5年ごとの値の間は、直線でつなぐ）
 *   PYRAMID.trans('JP', 2025, 設定) 出生率と死亡率の折れ線
 */
window.PYRAMID = (function () {
  'use strict';
  const P = window.PYR, S = window.POPS, B = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_', G = 21, ROW = G * 4, cache = {};
  const COL = { young: '#37b98a', work: '#5b9df5', old: '#f2a22e' }, GN = { young: '年少人口（15歳未満）', work: '生産年齢人口（15〜64歳）', old: '老年人口（65歳以上）' };
  const group = i => i < 3 ? 'young' : i < 13 ? 'work' : 'old';
  function row(k, n) {
    const id = k + n; if (cache[id]) return cache[id];
    const s = P.c[k], at = i => (B.indexOf(s[i]) * 64 + B.indexOf(s[i + 1])) / 100, a = []; for (let i = 0; i < G * 2; i++) a.push(at(n * ROW + i * 2));
    return cache[id] = a;
  }
  const span = y => { const q = Math.max(0, Math.min(P.n - 1, (y - P.y0) / P.step)), n = Math.min(P.n - 2, q | 0); return [n, q - n]; };
  function get(k, y) { const [n, t] = span(y), a = row(k, n), b = row(k, n + 1), c = a.map((v, i) => v + (b[i] - v) * t); return { m: c.slice(0, G), f: c.slice(G) }; }
  function val(k, key, y) { const L = S.s[k] && S.s[k][key]; if (!L) return null; const q = Math.max(0, Math.min(L.length - 1, (y - S.y0) / S.step)), n = Math.min(L.length - 2, q | 0); return L[n] + (L[n + 1] - L[n]) * (q - n); }
  const typeOf = (k, y) => S.s[k].t[Math.round(Math.max(0, Math.min(30, (y - S.y0) / S.step)))];

  /* 5つの型の模式図。0〜4歳から5歳ごと、男女計の割合 */
  const SH = {
    fuji: [17, 14.6, 12.6, 10.8, 9.2, 7.9, 6.7, 5.6, 4.7, 3.8, 3, 2.3, 1.7, 1.2, .8, .45, .2, .08, 0, 0, 0],
    bell: [6.7, 6.8, 6.9, 6.9, 6.9, 6.9, 6.8, 6.8, 6.7, 6.6, 6.4, 6.1, 5.7, 5, 4, 2.8, 1.6, .7, .2, 0, 0],
    pot: [3.5, 3.8, 4.2, 4.6, 5, 5.5, 6.1, 6.8, 7.4, 7.8, 7.9, 7.6, 7.1, 6.5, 5.7, 4.6, 3.3, 1.8, .7, .2, 0],
    star: [4, 3.6, 3.5, 6.6, 11, 11.4, 10, 8.6, 7.2, 6, 5.1, 4.4, 3.8, 3.2, 2.6, 1.9, 1.1, .5, .15, 0, 0],
    gourd: [5.4, 6.2, 6.7, 5.2, 2.5, 2.4, 3, 4, 5, 5.8, 6.6, 7.4, 8, 7.8, 7, 5.6, 3.9, 2, .8, .2, 0]
  };
  const shape = k => ({ m: SH[k].map(v => v / 2), f: SH[k].map(v => v / 2) });

  /* 全体で max（%）を半分の幅にする。big は年齢と割合の目もり、名前つき */
  function svg(d, o) {
    o = o || {}; const big = o.big, W = big ? 560 : 132, H = big ? 430 : 118, top = big ? 26 : 4, bot = big ? 30 : 4, c0 = W / 2, gap = big ? 23 : 0, max = o.max || 8, h = (H - top - bot) / G, half = c0 - gap - (big ? 26 : 5), X = v => v / max * half, T = [];
    const bars = big && !o.plain ? 1.2 : .7, y = i => H - bot - (i + 1) * h;
    if (big) {
      const st = max > 9 ? 4 : max > 5 ? 2 : 1;
      for (let v = st; v <= max; v += st) [-1, 1].forEach(s => { const x = c0 + s * (gap + X(v)); T.push(`<path d="M${x} ${top}V${H - bot}" class="py-g"/><text x="${x}" y="${H - 11}" class="py-t">${v}${s > 0 && v + st > max ? '%' : ''}</text>`); });
      [0, 15, 30, 45, 65, 80, 100].forEach(a => T.push(`<text x="${c0}" y="${H - bot - a / 5 * h + 4 - (a ? 0 : 3)}" class="py-t">${a}${a === 100 ? '歳' : ''}</text>`));
    }
    const lit = o.lit, side = (L, s) => L.map((v, i) => { const w = X(v); return `<rect x="${(s < 0 ? c0 - gap - w : c0 + gap).toFixed(1)}" y="${(y(i) + bars / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${(h - bars).toFixed(1)}" fill="${COL[group(i)]}"${lit && lit !== group(i) ? ' opacity=".25"' : ''}/>`; }).join('');
    T.push(side(d.m, -1), side(d.f, 1));
    if (o.ghost) [[o.ghost.m, -1], [o.ghost.f, 1]].forEach(([L, s]) => { let p = `M${c0 + s * gap} ${H - bot}`; L.forEach((v, i) => { const x = (c0 + s * (gap + X(v))).toFixed(1); p += `L${x} ${(y(i) + h).toFixed(1)}L${x} ${y(i).toFixed(1)}`; }); T.push(`<path d="${p}L${c0 + s * gap} ${y(G - 1)}" class="py-o"/>`); });
    if (big) T.push(`<text x="${c0 - gap - half / 2}" y="17" class="py-h">男</text><text x="${c0 + gap + half / 2}" y="17" class="py-h">女</text>`);
    else T.push(`<path d="M${c0} ${top}V${H - bot}" class="py-m"/>`);
    return `<svg class="py${big ? ' big' : ''}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.label || '人口ピラミッド'}">${T.join('')}</svg>`;
  }

  /* 出生率と死亡率。間の色は、自然増加（緑）と自然減少（赤） */
  function trans(k, y, o) {
    o = o || {}; const s = S.s[k], W = o.w || 420, H = o.h || 210, l = 36, r = 62, t = 14, b = 24, n = s.b.length, max = Math.max(...s.b, ...s.d) > 36 ? 60 : Math.max(...s.b, ...s.d) > 26 ? 40 : 30;
    const X = i => l + i / (n - 1) * (W - l - r), Y = v => H - b - v / max * (H - t - b), pt = L => L.map((v, i) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`), id = 'c' + k + (o.id || ''), D = s.d.map((v, i) => [X(i), Y(v)]).reverse().map(q => q.map(v => v.toFixed(1)).join(' ')).join('L');
    const x = X((y - S.y0) / S.step), bv = val(k, 'b', y), dv = val(k, 'd', y), e = [Y(s.b[n - 1]), Y(s.d[n - 1])]; if (Math.abs(e[0] - e[1]) < 15) { const m = (e[0] + e[1]) / 2, u = e[0] <= e[1] ? 1 : -1; e[0] = m - 7.5 * u; e[1] = m + 7.5 * u; }
    return `<svg class="tr-g" viewBox="0 0 ${W} ${H}" role="img" aria-label="出生率と死亡率の移り変わり"><defs><clipPath id="${id}a"><path d="M${pt(s.d).join('L')}L${X(n - 1)} 0L${X(0)} 0Z"/></clipPath><clipPath id="${id}b"><path d="M${pt(s.d).join('L')}L${X(n - 1)} ${H}L${X(0)} ${H}Z"/></clipPath></defs>
      ${[0, 1, 2, 3, 4].map(q => q * max / 4).filter(v => Number.isInteger(v)).map(v => `<path d="M${l} ${Y(v)}H${W - r}" class="py-g"/><text x="${l - 6}" y="${Y(v) + 4}" class="py-t" style="text-anchor:end">${v}${v === max ? '‰' : ''}</text>`).join('')}
      ${[1950, 2000, 2050, 2100].map(v => `<text x="${X((v - 1950) / 5)}" y="${H - 6}" class="py-t">${v}</text>`).join('')}<path d="M${X(15)} ${t}V${H - b}" class="py-n"/>
      <path d="M${pt(s.b).join('L')}L${D}Z" fill="#37b98a" opacity=".4" clip-path="url(#${id}a)"/><path d="M${pt(s.b).join('L')}L${D}Z" fill="#ff7a63" opacity=".45" clip-path="url(#${id}b)"/>
      <path d="M${pt(s.b).join('L')}" class="ln-b"/><path d="M${pt(s.d).join('L')}" class="ln-d"/><path d="M${x} ${t}V${H - b}" class="py-now"/><circle cx="${x}" cy="${Y(bv)}" r="4.5" class="ln-bd"/><circle cx="${x}" cy="${Y(dv)}" r="4.5" class="ln-dd"/>
      <text x="${W - r + 6}" y="${e[0] + 4}" class="py-l">出生率</text><text x="${W - r + 6}" y="${e[1] + 4}" class="py-l">死亡率</text></svg>`;
  }
  return { get, val, typeOf, shape, svg, trans, COL, GN, group, has: k => !!P.c[k], stat: k => S.s[k], lands: Object.keys(P.c).filter(k => k !== 'WORLD') };
})();
