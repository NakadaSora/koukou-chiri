/* 流れの図の部品。帯の太さが、金額の大きさを表す
 *   flowFig.country(記録, { by: 'g'（品目）か 'p'（相手国）, sel, name, look, small, ask })   1つの国の輸入と輸出
 *   flowFig.goods(記録, { sel, look, small })                                                1つの品目の、輸出国から輸入国への流れ
 *   look(k) は { n: 名前, c: 色 } を返す。k が '--' なら「その他」
 *   flowFig.read('mach:376:CN23,US18 …')  データの文字列を [{ k, v, t: [[k, 割合]] }] にする
 */
window.flowFig = (function () {
  'use strict';
  const f1 = n => Math.round(n * 10) / 10, REST = '#8fa3ad';
  const read = s => s ? s.split(' ').map(e => { const [k, v, t] = e.split(':'); return { k, v: v / 1000, t: t ? t.split(',').map(x => [x.match(/^\D+/)[0], x.match(/\d+$/)[0] / 100]) : [] }; }) : [];
  const pct = v => { const p = v * 100; return p >= 9.95 ? Math.round(p) : p >= .95 ? p.toFixed(1).replace(/\.0$/, '') : p >= .05 ? p.toFixed(1) : '0'; };
  /* 10億ドル → 億ドル・兆ドル */
  const money = b => b >= 1000 ? `${(b / 1000).toFixed(b >= 10000 ? 1 : 2)}兆ドル` : b >= 10 ? `${Math.round(b * 10).toLocaleString('en-US')}億ドル` : `${f1(b * 10)}億ドル`;
  const ink = h => { const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return .299 * v[0] + .587 * v[1] + .114 * v[2] > 128 ? '#1d1d1f' : '#ffffff'; };
  const band = (x0, a0, a1, x1, b0, b1) => { const m = (x0 + x1) / 2; return `M${f1(x0)} ${f1(a0)}C${f1(m)} ${f1(a0)} ${f1(m)} ${f1(b0)} ${f1(x1)} ${f1(b0)}V${f1(b1)}C${f1(m)} ${f1(b1)} ${f1(m)} ${f1(a1)} ${f1(x0)} ${f1(a1)}Z`; };
  const rect = (x, y, w, h, c, r) => `<rect x="${f1(Math.min(x, x + w))}" y="${f1(y)}" width="${f1(Math.abs(w))}" height="${f1(Math.max(h, 1.5))}" fill="${c}"${r ? ` rx="${r}"` : ''}/>`;
  /* 列の中に、名前が重ならない間かくで並べる */
  function stack(vals, scale, pitch, gap) { const hs = vals.map(v => v * scale), cell = hs.map(h => Math.max(h + gap, pitch)); return { hs, cell, sum: cell.reduce((a, b) => a + b, 0) }; }
  function place(vals, scale, pitch, gap, mid) { const s = stack(vals, scale, pitch, gap); let y = mid - s.sum / 2; return vals.map((v, i) => { const c = y + s.cell[i] / 2, h = s.hs[i]; y += s.cell[i]; return { y0: c - h / 2, y1: c + h / 2, c }; }); }
  function fitScale(sets, pitch, gap, H) { let a = 0, b = 1e6; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (sets.every(v => stack(v, m, pitch, gap).sum <= H)) a = m; else b = m; } return a; }
  const pressed = (k, on, label) => `data-code="${k}" tabindex="0" role="button" aria-pressed="${on}" aria-label="${label}"`;

  /* 長い名前は、文字を小さくして収める */
  const fit = (fs, name, num, room) => f1(Math.min(fs, (room - 7) / (name.length + num.length * .62)));

  function country(R, o) {
    const S = o.small, W = S ? 375 : 1100, top = S ? 34 : 62, H = S ? 300 : 460, cw = S ? 20 : 46, d1 = S ? 50 : 150, lab = S ? 8 : 13, d2 = S ? 196 : 318, d3 = S ? 230 : 366, fs = S ? 12.5 : 15, pitch = S ? 22 : 26, N = S ? 7 : 8;
    const other = o.by === 'g' ? 'p' : 'g', side = {};
    ['m', 'x'].forEach(k => {
      const all = read(R[k + o.by]); let L = all.slice(0, N); const hit = o.sel && all.find(e => e.k === o.sel); if (hit && !L.includes(hit)) L = L.slice(0, N - 1).concat(hit);
      const rest = Math.max(0, 1 - L.reduce((a, e) => a + e.v, 0)); side[k] = { L: L.concat({ k: '--', v: rest, t: [] }), tot: R[k], hit };
    });
    const scale = Math.min(fitScale(['m', 'x'].map(k => side[k].L.map(e => e.v * side[k].tot)), pitch, S ? 4 : 6, H), H / Math.max(R.x, R.m)), mid = top + H / 2;
    const half = (k, x0, dir) => {
      const { L, tot, hit } = side[k], P = place(L.map(e => e.v * tot), scale, pitch, S ? 4 : 6, mid), X = d => x0 + dir * d, an = dir > 0 ? 'start' : 'end', way = k === 'x' ? '輸出' : '輸入'; let y = mid - tot * scale / 2, out = '';
      L.forEach((e, i) => {
        const h = e.v * tot * scale, p = P[i], on = o.sel === e.k, dim = o.sel && !on, l = e.k === '--' ? { n: 'その他', c: REST } : o.look(e.k), c = l.c;
        const body = `<path d="${band(X(0), y, y + h, X(d1), p.y0, p.y1)}" fill="${c}" class="fl-b"/>${rect(X(d1), p.y0, dir * (S ? 5 : 7), p.y1 - p.y0, c)}`; y += h;
        const tx = X(d1 + (S ? 5 : 7) + lab), size = fit(fs, l.n, pct(e.v) + '%', d2 - d1 - (S ? 15 : 24)), num = `<tspan class="fl-p" dx="6">${pct(e.v)}%</tspan>`, name = `<tspan class="fl-w">${l.n}</tspan>`;
        const text = `<text x="${f1(tx)}" y="${f1(p.c + fs * .36)}" text-anchor="${an}" font-size="${size}"${on ? ` style="fill:${ink(c)}"` : ''}>${name}${num}</text>`;
        const pill = on ? rect(X(d1 + (S ? 5 : 7)), p.c - pitch / 2 - 1, dir * (d2 - d1 - 7), pitch + 2, c, 5) : `<rect class="fl-hit" x="${f1(Math.min(X(d1), X(d2)))}" y="${f1(p.c - pitch / 2)}" width="${d2 - d1}" height="${pitch}"/>`;
        out += e.k === '--' ? `<g class="fl-r${dim ? ' fl-dim' : ''}">${body}${text}</g>` : `<g class="fl-n${on ? ' on' : ''}${dim ? ' fl-dim' : ''}" ${pressed(e.k, on, `${way}の${l.n}　${pct(e.v)}%`)}><title>${o.by === 'g' ? way + 'の' + l.n : l.n + (k === 'x' ? 'への輸出' : 'からの輸入')}　約${money(e.v * tot)}（${pct(e.v)}%）</title>${body}${pill}${text}</g>`;
      });
      if (hit) {
        /* 選んだものの中身を、外がわに広げる */
        const i = L.indexOf(hit), c0 = P[i].c, T = hit.t.slice(0, S ? 5 : 6), left = Math.max(0, 1 - T.reduce((a, t) => a + t[1], 0)), V = T.map(t => t[1]).concat(left > .015 ? left : []), Hf = H * (S ? .86 : .8), sc = fitScale([V], pitch, 5, Hf), Q = place(V, sc, pitch, 5, mid); let q = c0 - pitch / 2 - 1; const u = (pitch + 2) / V.reduce((a, b) => a + b, 0);
        out += `<g class="fl-fan">` + V.map((v, n) => {
          const l = n < T.length ? o.look(T[n][0], other) : { n: 'その他', c: REST }, p = Q[n], g = `<path d="${band(X(d2), q, q + v * u, X(d3), p.y0, p.y1)}" fill="${l.c}" class="fl-b"/>${rect(X(d3), p.y0, dir * (S ? 5 : 7), p.y1 - p.y0, l.c)}<text x="${f1(X(d3 + (S ? 10 : 17)))}" y="${f1(p.c + fs * .36)}" text-anchor="${an}" font-size="${fit(fs, l.n, Math.round(v * 100) + '%', S ? W - cw - d3 - 12 : 550 - cw / 2 - d3 - 20)}"><tspan class="fl-w">${l.n}</tspan><tspan class="fl-p" dx="${S ? 4 : 6}">${Math.round(v * 100)}%</tspan></text>`; q += v * u; return g;
        }).join('') + '</g>';
      } else if (o.sel) { const l = o.look(o.sel); const x = f1(X(S ? 366 - cw : 512)); out += `<text class="fl-non" y="${mid - fs * .7}" text-anchor="${dir > 0 ? 'end' : 'start'}" font-size="${fs}"><tspan x="${x}">${o.by === 'g' ? l.n + 'の' + way : l.n + (k === 'x' ? 'への輸出' : 'からの輸入')}は、</tspan><tspan x="${x}" dy="1.45em">ほとんどない</tspan></text>`; }
      else if (!o.ask) out += `<text class="fl-tip" x="${f1(X(S ? 366 - cw : 505))}" y="${mid - 9}" text-anchor="${dir > 0 ? 'end' : 'start'}">${o.by === 'g' ? '品目' : '国'}を押すと、ここに</text><text class="fl-tip" x="${f1(X(S ? 366 - cw : 505))}" y="${mid + 13}" text-anchor="${dir > 0 ? 'end' : 'start'}">${o.by === 'g' ? (k === 'x' ? '売り先の国' : '買い先の国') : (k === 'x' ? '売っている物' : '買っている物')}が広がる</text>`;
      return out;
    };
    const core = (k, x, w) => rect(x, mid - side[k].tot * scale / 2, w, side[k].tot * scale, '#ffffff');
    const svg = (h, inner, label) => `<svg class="flow${S ? ' sm' : ''}" viewBox="0 0 ${W} ${h}" role="group" aria-label="${label}">${inner}</svg>`;
    const diff = R.x - R.m, bal = `${diff >= 0 ? '輸出' : '輸入'}が${money(Math.abs(diff))}多い`;
    if (S) {
      return svg(top + H + 6, `<text x="6" y="20" class="fl-h">輸入<tspan class="fl-p" dx="8">${money(R.m)}</tspan></text>` + core('m', W - cw, cw) + half('m', W - cw, -1), '輸入の流れ') +
        svg(top + H + 6, `<text x="${W - 6}" y="20" text-anchor="end" class="fl-h">輸出<tspan class="fl-p" dx="8">${money(R.x)}</tspan></text>` + core('x', 0, cw) + half('x', cw, 1), '輸出の流れ');
    }
    const xm = W / 2 - cw / 2;
    return svg(top + H + 40, `<text x="20" y="30" class="fl-h">輸入<tspan class="fl-p" dx="10">${money(R.m)}</tspan></text><text x="${W - 20}" y="30" text-anchor="end" class="fl-h">輸出<tspan class="fl-p" dx="10">${money(R.x)}</tspan></text>
      ${half('m', xm, -1)}${half('x', xm + cw, 1)}${core('m', xm, cw / 2)}${core('x', xm + cw / 2, cw / 2)}
      <text x="${W / 2}" y="36" text-anchor="middle" class="fl-c">${o.ask ? '？' : o.name}</text><text x="${W / 2}" y="${top + H + 24}" text-anchor="middle" class="fl-s">${o.ask ? '' : bal}</text>`, `${o.ask ? 'ある国' : o.name}の輸入と輸出の流れ`);
  }

  function goods(G, o) {
    const S = o.small, W = S ? 375 : 1100, top = S ? 34 : 56, H = S ? 400 : 440, w = S ? 8 : 16, xl = S ? 122 : 236, xr = W - xl, fs = S ? 12.5 : 15.5, pitch = S ? 26 : 28, gap = S ? 5 : 9;
    const L = G.x.map(e => ({ k: e[0], v: e[1] / 1000 })), R = G.m.map(e => ({ k: e[0], v: e[1] / 1000 })); [L, R].forEach(a => a.push({ k: '--', v: Math.max(.004, 1 - a.reduce((s, e) => s + e.v, 0)) }));
    const sc = fitScale([L.map(e => e.v), R.map(e => e.v)], pitch, gap, H), mid = top + H / 2, PL = place(L.map(e => e.v), sc, pitch, gap, mid), PR = place(R.map(e => e.v), sc, pitch, gap, mid);
    const yl = Object.fromEntries(L.map((e, i) => [e.k, PL[i].y0])), yr = Object.fromEntries(R.map((e, i) => [e.k, PR[i].y0])), il = L.map(e => e.k), ir = R.map(e => e.k), look = k => k === '--' ? { n: 'その他', c: REST } : o.look(k);
    const F = G.f.map(([i, j, v]) => ({ i, j, v: v / 1000 })).sort((a, b) => ir.indexOf(a.j) - ir.indexOf(b.j)); F.forEach(b => { b.a = yl[b.i]; yl[b.i] += b.v * sc; });
    F.slice().sort((a, b) => il.indexOf(a.i) - il.indexOf(b.i)).forEach(b => { b.b = yr[b.j]; yr[b.j] += b.v * sc; });
    const hit = b => !o.sel || b.i === o.sel || b.j === o.sel;
    const bands = F.sort((a, b) => hit(a) - hit(b)).map(b => `<path class="fl-g${hit(b) ? '' : ' fl-off'}" d="${band(xl + w, b.a, b.a + b.v * sc, xr - w, b.b, b.b + b.v * sc)}" fill="${look(b.i).c}"${b.i === '--' && b.j === '--' ? ' opacity=".5"' : ''}><title>${look(b.i).n}から${look(b.j).n}へ　${pct(b.v)}%</title></path>`).join('');
    const node = (e, p, x, dir, way) => {
      const l = look(e.k), on = o.sel === e.k, dim = o.sel && !on && !F.some(b => hit(b) && (dir < 0 ? b.i : b.j) === e.k), an = dir < 0 ? 'end' : 'start', tx = x + (dir < 0 ? -(S ? 6 : 12) : w + (S ? 6 : 12));
      const body = `${rect(x, p.y0, w, p.y1 - p.y0, dir < 0 ? l.c : '#dbe6eb')}<rect class="fl-hit" x="${dir < 0 ? 0 : x}" y="${f1(p.c - Math.max(pitch, p.y1 - p.y0) / 2)}" width="${xl + w}" height="${f1(Math.max(pitch, p.y1 - p.y0))}"/><text x="${tx}" y="${f1(p.c + fs * .36)}" text-anchor="${an}" font-size="${fit(fs, l.n, pct(e.v) + '%', xl - (S ? 10 : 24))}"><tspan class="fl-w">${l.n}</tspan><tspan class="fl-p" dx="${S ? 4 : 7}">${pct(e.v)}%</tspan></text>`;
      return e.k === '--' ? `<g class="fl-r${dim ? ' fl-dim' : ''}">${body}</g>` : `<g class="fl-n${on ? ' on' : ''}${dim ? ' fl-dim' : ''}" ${pressed(e.k, on, `${way}国の${l.n}　${pct(e.v)}%`)}>${body}</g>`;
    };
    return `<svg class="flow${S ? ' sm' : ''}" viewBox="0 0 ${W} ${top + H + 14}" role="group" aria-label="${o.ask ? 'ある品目' : o.name}の、輸出国から輸入国への流れ"><text x="${S ? 6 : xl + w}" y="${S ? 20 : 30}"${S ? '' : ' text-anchor="end"'} class="fl-h">輸出する国</text><text x="${S ? W - 6 : xr - w}" y="${S ? 20 : 30}"${S ? ' text-anchor="end"' : ''} class="fl-h">輸入する国</text>${S ? '' : `<text x="${W / 2}" y="32" text-anchor="middle" class="fl-c">${o.ask ? '？' : o.name}<tspan class="fl-p" dx="12" style="font-size:15px">${o.ask ? '' : '世界で' + money(G.t)}</tspan></text>`}
      ${bands}${L.map((e, i) => node(e, PL[i], xl, -1, '輸出')).join('')}${R.map((e, i) => node(e, PR[i], xr - w, 1, '輸入')).join('')}</svg>`;
  }
  return { country, goods, read, money, pct };
})();
