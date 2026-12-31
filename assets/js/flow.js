/* 流れの図の部品。帯の太さが、金額の大きさを表す
 *   flowFig.country(記録, { by: 'g'（品目）か 'p'（相手国）, sel, name, look, small, ask, still })   1つの国の輸入と輸出（still は、押せない図）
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

  /* 国をまん中に置き、輸入を左、輸出を右へ広げる。スマホ（small）では、選んだものの中身を、外がわではなく図の下に広げる */
  function country(R, o) {
    const S = o.small, W = S ? 375 : 1100, top = S ? 36 : 62, H = S ? 280 : 460, cw = S ? 24 : 46, d1 = S ? 42 : 150, lab = S ? 7 : 13, d2 = S ? 172 : 318, d3 = 366, bar = S ? 5 : 7, gap = S ? 4 : 6, fs = S ? 12.5 : 15, pitch = S ? 22 : 26, N = S ? 7 : 8;
    const other = o.by === 'g' ? 'p' : 'g', side = {}, G = o.by === 'g', mid = top + H / 2, xm = W / 2 - cw / 2;
    ['m', 'x'].forEach(k => {
      const all = read(R[k + o.by]); let L = all.slice(0, N); const hit = o.sel && all.find(e => e.k === o.sel); if (hit && !L.includes(hit)) L = L.slice(0, N - 1).concat(hit);
      const rest = Math.max(0, 1 - L.reduce((a, e) => a + e.v, 0)); side[k] = { L: L.concat({ k: '--', v: rest, t: [] }), tot: R[k], hit };
    });
    const scale = Math.min(fitScale(['m', 'x'].map(k => side[k].L.map(e => e.v * side[k].tot)), pitch, gap, H), H / Math.max(R.x, R.m));
    const at = dir => d => (dir > 0 ? xm + cw : xm) + dir * d, anchor = dir => dir > 0 ? 'start' : 'end';
    /* 選んだものの中身。a から b までが帯、c0 と h0 は帯の元のまん中と高さ、room は名前に使える幅 */
    const fan = (hit, dir, a, b, c0, h0, m, Hf, room) => {
      const X = at(dir), T = hit.t.slice(0, S ? 5 : 6), left = Math.max(0, 1 - T.reduce((s, t) => s + t[1], 0)), V = T.map(t => t[1]).concat(left > .015 ? left : []), Q = place(V, fitScale([V], pitch, 5, Hf), pitch, 5, m), u = h0 / V.reduce((s, v) => s + v, 0); let q = c0 - h0 / 2;
      return `<g class="fl-fan">` + V.map((v, n) => {
        const l = n < T.length ? o.look(T[n][0], other) : { n: 'その他', c: REST }, p = Q[n], num = Math.round(v * 100) + '%', g = `<path d="${band(X(a), q, q + v * u, X(b), p.y0, p.y1)}" fill="${l.c}" class="fl-b"/>${rect(X(b), p.y0, dir * bar, p.y1 - p.y0, l.c)}<text x="${f1(X(b + bar + (S ? lab : 10)))}" y="${f1(p.c + fs * .36)}" text-anchor="${anchor(dir)}" font-size="${fit(fs, l.n, num, room)}"><tspan class="fl-w">${l.n}</tspan><tspan class="fl-p" dx="6">${num}</tspan></text>`; q += v * u; return g;
      }).join('') + '</g>';
    };
    /* 選んだものの輸入か輸出が、ほとんどないとき */
    const none = (k, dir, x, y) => { const n = o.look(o.sel).n; return `<text class="fl-non" y="${f1(y)}" text-anchor="${dir > 0 ? 'end' : 'start'}" font-size="${fs}"><tspan x="${x}">${G ? n + 'の' + (k === 'x' ? '輸出' : '輸入') : n + (k === 'x' ? 'への輸出' : 'からの輸入')}は、</tspan><tspan x="${x}" dy="1.45em">ほとんどない</tspan></text>`; };
    const half = (k, dir) => {
      const { L, tot, hit } = side[k], P = place(L.map(e => e.v * tot), scale, pitch, gap, mid), X = at(dir), way = k === 'x' ? '輸出' : '輸入'; let y = mid - tot * scale / 2, out = '';
      L.forEach((e, i) => {
        const h = e.v * tot * scale, p = P[i], on = o.sel === e.k, dim = o.sel && !on, l = e.k === '--' ? { n: 'その他', c: REST } : o.look(e.k), c = l.c;
        const body = `<path d="${band(X(0), y, y + h, X(d1), p.y0, p.y1)}" fill="${c}" class="fl-b"/>${rect(X(d1), p.y0, dir * bar, p.y1 - p.y0, c)}`; y += h;
        const size = fit(fs, l.n, pct(e.v) + '%', d2 - d1 - (S ? 14 : 24)), num = `<tspan class="fl-p" dx="6">${pct(e.v)}%</tspan>`, name = `<tspan class="fl-w">${l.n}</tspan>`;
        const text = `<text x="${f1(X(d1 + bar + lab))}" y="${f1(p.c + fs * .36)}" text-anchor="${anchor(dir)}" font-size="${size}"${on ? ` style="fill:${ink(c)}"` : ''}>${name}${num}</text>`;
        const pill = on ? rect(X(d1 + bar), p.c - pitch / 2 - 1, dir * (d2 - d1 - bar), pitch + 2, c, 5) : `<rect class="fl-hit" x="${f1(Math.min(X(d1), X(d2)))}" y="${f1(p.c - pitch / 2)}" width="${d2 - d1}" height="${pitch}"/>`;
        out += e.k === '--' ? `<g class="fl-r${dim ? ' fl-dim' : ''}">${body}${text}</g>` : `<g class="fl-n${on ? ' on' : ''}${dim ? ' fl-dim' : ''}" ${pressed(e.k, on, `${way}の${l.n}　${pct(e.v)}%`)}><title>${G ? way + 'の' + l.n : l.n + (k === 'x' ? 'への輸出' : 'からの輸入')}　約${money(e.v * tot)}（${pct(e.v)}%）</title>${body}${pill}${text}</g>`;
      });
      if (S) return out;
      if (hit) return out + fan(hit, dir, d2, d3, P[L.indexOf(hit)].c, pitch + 2, mid, H * .8, 550 - cw / 2 - d3 - 20);
      if (o.sel) return out + none(k, dir, f1(X(512)), mid - fs * .7);
      const tip = (y, t) => `<text class="fl-tip" x="${f1(X(505))}" y="${y}" text-anchor="${dir > 0 ? 'end' : 'start'}">${t}</text>`;
      return o.ask || o.still ? out : out + tip(mid - 9, `${G ? '品目' : '国'}を押すと、ここに`) + tip(mid + 13, `${G ? (k === 'x' ? '売り先の国' : '買い先の国') : (k === 'x' ? '売っている物' : '買っている物')}が広がる`);
    };
    const core = (k, x) => rect(x, mid - side[k].tot * scale / 2, cw / 2 + (S && k === 'm' ? .8 : 0), side[k].tot * scale, '#ffffff');      // スマホでは、2本の間にすき間の線が見えないように少し重ねる
    const diff = R.x - R.m, bal = `${diff >= 0 ? '輸出' : '輸入'}が${money(Math.abs(diff))}多い`, name = o.ask ? '？' : o.name, foot = top + H + (S ? 18 : 24), ex = S ? 6 : 20, ey = S ? 20 : 30;
    /* スマホで、図の下に出すもの。選ぶ前は使い方、選んだあとは中身（左が輸入、右が輸出） */
    let h = top + H + (S ? 28 : 40), more = '';
    if (S && o.sel) {
      const l = o.look(o.sel), y = h + 6, Hf = pitch * 6, m = y + 32 + Hf / 2, w = Math.min(130, l.n.length * 14 + 24), head = (x, a, t) => `<text x="${x}" y="${y + 17}" text-anchor="${a}" class="fl-u">${t}</text>`;
      more = `<rect x="${f1(W / 2 - w / 2)}" y="${y}" width="${f1(w)}" height="25" rx="5" fill="${l.c}"/><text x="${W / 2}" y="${y + 17.5}" text-anchor="middle" class="fl-w" font-size="${fit(14, l.n, '', w - 5)}" style="fill:${ink(l.c)}">${l.n}</text>` +
        head(ex, 'start', G ? '買い先' : '買っている物') + head(W - ex, 'end', G ? '売り先' : '売っている物') + rect(xm, m - Hf * .42, cw, Hf * .84, l.c) +
        [['m', -1], ['x', 1]].map(([k, dir]) => side[k].hit ? fan(side[k].hit, dir, 0, d1, m, Hf * .84, m, Hf, d2 - d1 - 14) : none(k, dir, dir > 0 ? W - ex : ex, m - fs * .4)).join('');
      h = y + 32 + Hf + 10;
    } else if (S && !o.ask && !o.still) { more = `<text class="fl-tip" x="${W / 2}" y="${h + 12}" text-anchor="middle">${G ? '品目を押すと、買い先と売り先の国' : '国を押すと、買っている物と売っている物'}が下に広がる</text>`; h += 24; }
    return `<svg class="flow${S ? ' sm' : ''}" viewBox="0 0 ${W} ${h}" role="group" aria-label="${o.ask ? 'ある国' : o.name}の輸入と輸出の流れ"><text x="${ex}" y="${ey}" class="fl-h">輸入<tspan class="fl-p" dx="${S ? 6 : 10}">${money(R.m)}</tspan></text><text x="${W - ex}" y="${ey}" text-anchor="end" class="fl-h">輸出<tspan class="fl-p" dx="${S ? 6 : 10}">${money(R.x)}</tspan></text>
      ${half('m', -1)}${half('x', 1)}${core('m', xm)}${core('x', xm + cw / 2)}
      <text x="${W / 2}" y="${S ? 21 : 36}" text-anchor="middle" class="fl-c"${S ? ` style="font-size:${f1(Math.min(17, 116 / name.length))}px"` : ''}>${name}</text><text x="${W / 2}" y="${foot}" text-anchor="middle" class="fl-s">${o.ask ? '' : bal}</text>${more}</svg>`;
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
