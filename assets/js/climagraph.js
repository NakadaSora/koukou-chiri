/* 雨温図。入試と同じ形式（左の軸が気温の折れ線、右の軸が降水量の棒）で SVG を返す。
 * 目盛りはどの地点も -40〜40℃ にそろえ、形で見分けられるようにしている。
 *   climagraph(地点, { w, h, lines: [{ v: 18, label: '18℃' }], marks: [月0-11], title: false })
 *   pmax を渡すと、降水量の目盛りの上のはしをその値にする（いくつかの図で目盛りをそろえるとき。テスト問題モード）
 */
(function () {
  'use strict';
  const T0 = -40, T1 = 40, M = 12;
  window.climagraph = function (s, o) {
    o = Object.assign({ w: 260, h: 220, lines: [], marks: [] }, o);
    const big = o.w > 400, f = big ? 13 : 10.5;
    const L = big ? 44 : 30, R = big ? 50 : 34, T = big ? 28 : 22, B = big ? 28 : 20;
    const W = o.w - L - R, H = o.h - T - B, pmax = o.pmax || (s.p && Math.max(...s.p) > 400 ? 800 : 400);
    const x = i => L + W * (i + .5) / M, y = t => T + H * (T1 - t) / (T1 - T0), yp = p => T + H * (1 - p / pmax);
    const bw = Math.min(24, W / M * .62), g = [];
    o.marks.forEach(m => g.push(`<rect class="cg-mark" x="${x(m) - W / M / 2}" y="${T}" width="${W / M}" height="${H}"/>`));
    for (let t = T0; t <= T1; t += 10) {
      const lab = big || t % 20 === 0;
      g.push(`<line class="${t === 0 ? 'cg-zero' : 'cg-grid'}" x1="${L}" x2="${L + W}" y1="${y(t)}" y2="${y(t)}"/>`);
      if (lab) {
        g.push(`<text class="cg-t" x="${L - 6}" y="${y(t) + f * .36}" text-anchor="end" font-size="${f}">${String(t).replace('-', '−')}</text>`);
        if (s.p) g.push(`<text class="cg-t" x="${L + W + 6}" y="${y(t) + f * .36}" font-size="${f}">${(t - T0) / (T1 - T0) * pmax}</text>`);
      }
    }
    g.push(`<text class="cg-t" x="${L - 6}" y="${T - 9}" text-anchor="end" font-size="${f}">℃</text>`);
    if (s.p) g.push(`<text class="cg-t" x="${L + W + 6}" y="${T - 9}" font-size="${f}">mm</text>`);
    if (s.p) s.p.forEach((p, i) => {
      const h = H * p / pmax, r = Math.min(big ? 4 : 2, h, bw / 2), X = x(i) - bw / 2, Y = T + H;
      if (h > .2) g.push(`<path class="cg-bar" d="M${X},${Y}v${-(h - r)}q0,${-r} ${r},${-r}h${bw - 2 * r}q${r},0 ${r},${r}v${h - r}z"/>`);
    });
    o.lines.forEach(l => g.push(`<line class="cg-ref" x1="${L}" x2="${L + W}" y1="${y(l.v)}" y2="${y(l.v)}"/>` +
      `<text class="cg-ref-t" x="${L + 6}" y="${y(l.v) - 5}" font-size="${f}">${l.label}</text>`));
    g.push(`<polyline class="cg-line" points="${s.t.map((t, i) => x(i).toFixed(1) + ',' + y(t).toFixed(1)).join(' ')}"/>`);
    s.t.forEach((t, i) => g.push(`<circle class="cg-dot" cx="${x(i)}" cy="${y(t)}" r="${big ? 4 : 2.4}"/>`));
    for (let i = 0; i < M; i++) {
      if (big || i % 3 === 0 || i === 11) g.push(`<text class="cg-t" x="${x(i)}" y="${T + H + f + 5}" text-anchor="middle" font-size="${f}">${i + 1}</text>`);
      const tip = `${i + 1}月　${s.t[i].toFixed(1).replace('-', '−')}℃` + (s.p ? `　${s.p[i].toFixed(0)}mm` : '');
      g.push(`<rect class="cg-hit" data-tip="${tip}" x="${x(i) - W / M / 2}" y="${T}" width="${W / M}" height="${H}"/>`);
    }
    const say = o.secret ? '雨温図' : s.name + 'の雨温図';
    return `<svg class="cg" viewBox="0 0 ${o.w} ${o.h}" role="img" aria-label="${say}。気温は${s.t.map((t, i) => (i + 1) + '月' + t + '℃').join('、')}${s.p ? '。降水量は' + s.p.map((p, i) => (i + 1) + '月' + Math.round(p) + 'mm').join('、') : ''}">${g.join('')}</svg>`;
  };

  /* 指した月の値を出す */
  let tip;
  document.addEventListener('pointerover', e => {
    const h = e.target.closest && e.target.closest('.cg-hit');
    if (!h) { if (tip) tip.hidden = true; return; }
    if (!tip) { tip = document.body.appendChild(document.createElement('div')); tip.className = 'cg-tip'; }
    tip.textContent = h.dataset.tip; tip.hidden = false;
    const r = h.getBoundingClientRect(), w = tip.offsetWidth;
    tip.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + 'px';
    tip.style.top = Math.max(6, r.top - 34) + 'px';
  });
  addEventListener('scroll', () => { if (tip) tip.hidden = true; }, true);
})();
