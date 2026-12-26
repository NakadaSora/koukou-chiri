/* 領土・領海・排他的経済水域の断面図の部品。横の長さは見やすいように縮めてある。
 *   seaSection(範囲ごとの { name, color }, { on: 'terr', nm: 6, ask: true }) で SVG の文字列を返す
 *   nm は外国の船の位置（海岸からの海里）、ask はクイズ用で、範囲の名前をかくす
 *   small はスマホの縦用。横をちぢめて、文字の大きさはそのままにする
 *   seaSection.at(nm) は、その位置の範囲 */
(function () {
  'use strict';
  const STOP = [[0, 236], [12, 400], [24, 532], [200, 880], [260, 1080]], SEA = 196;
  const X = nm => { for (let i = 1; i < STOP.length; i++) if (nm <= STOP[i][0]) { const [a, x] = STOP[i - 1], [b, y] = STOP[i]; return x + (y - x) * (nm - a) / (b - a); } return 1080; };
  const at = nm => nm <= 12 ? 'terr' : nm <= 24 ? 'cont' : nm <= 200 ? 'eez' : 'high';
  const BED = [[236, 196], [300, 236], [400, 262], [532, 276], [620, 296], [700, 352], [880, 378], [1100, 388]];
  const bedY = x => { for (let i = 1; i < BED.length; i++) if (x <= BED[i][0]) { const [a, y] = BED[i - 1], [b, z] = BED[i]; return y + (z - y) * (x - a) / (b - a); } return 388; };
  const water = (a, b, top) => { const xs = [a, ...BED.map(q => q[0]).filter(x => x > a && x < b), b]; return `M${a} ${top || SEA}H${b}` + xs.slice().reverse().map(x => `L${x} ${bedY(x)}`).join('') + 'Z'; };
  const bed = (a, b, k) => { const xs = [a, ...BED.map(q => q[0]).filter(x => x > a && x < b), b]; return 'M' + xs.map(x => `${x} ${bedY(x)}`).join('L') + xs.slice().reverse().map(x => `L${x} ${bedY(x) + k}`).join('') + 'Z'; };
  const LANDP = 'M0 196V120C40 96 70 92 104 104S160 134 190 152S222 184 236 196Z', FLOOR = 'M0 196H236' + BED.map(q => `L${q[0]} ${q[1]}`).join('') + 'V440H0Z';

  /* スマホの縦用の位置。もとの図の点を、390×330 の中へうつす */
  const SX = [[0, 0], [236, 76], [400, 150], [532, 214], [880, 336], [1100, 390]];
  const sx1 = x => { for (let i = 1; i < SX.length; i++) if (x <= SX[i][0]) { const [a, p] = SX[i - 1], [b, q] = SX[i]; return p + (q - p) * (x - a) / (b - a); } return 390; };
  const shrink = d => d.replace(/([MLHVCS])([^MLHVCSZ]*)/g, (m, c, n) => c + (n.match(/-?[\d.]+/g) || []).map((v, i) => (c === 'H' || (c !== 'V' && i % 2 === 0) ? sx1(+v) : +v * .75).toFixed(1)).join(' '));

  window.seaSection = (Z, o) => {
    o = o || {}; if (o.small) return small(Z, o); const on = o.on || null, dim = c => on && on !== c ? ' se-dim' : on === c ? ' on' : '', nm = o.nm == null ? 6 : o.nm, sx = X(nm);
    const tx = (x, y, s, c, a) => `<text x="${x}" y="${y}" class="${c || 'se-t'}" text-anchor="${a || 'middle'}">${s}</text>`;
    const area = (c, d) => `<path d="${d}" fill="${Z[c].color}" class="se-z${dim(c)}"${o.ask ? '' : ` data-code="${c}"`}/>`;
    const name = (c, x, y, s) => o.ask ? '' : `<g class="se-n${dim(c)}" data-code="${c}" tabindex="0" role="button" aria-pressed="${on === c}">${tx(x, y, s || Z[c].name, 'se-b')}</g>`;
    const mile = (x, s, k, y) => `<path d="M${x} ${y + 6}V${SEA}" class="se-m"/>${tx(x, y - 12, s, 'se-b')}${tx(x, y + 2, k, 'se-k')}`;
    const tree = (x, y) => `<path d="M${x - 9} ${y}L${x} ${y - 22}L${x + 9} ${y}Z" fill="#3f7d4a"/>`, house = (x, y) => `<rect x="${x - 9}" y="${y - 12}" width="18" height="12" fill="#fff"/><path d="M${x - 12} ${y - 11}L${x} ${y - 22}L${x + 12} ${y - 11}Z" fill="#c2553f"/>`;
    return `<svg class="seasec" viewBox="0 0 1100 440" role="group" aria-label="領土と海の断面図">
      <defs><linearGradient id="se-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d6486"/><stop offset="1" stop-color="#8cc3dc"/></linearGradient><pattern id="se-h" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V9" stroke="rgba(255,255,255,.5)" stroke-width="3"/></pattern></defs>
      <rect width="1100" height="${SEA}" fill="url(#se-sky)"/>${area('air', `M0 0H400V${SEA}H0Z`)}<path d="M400 0V${SEA}" class="se-m"/>
      <path d="${FLOOR}" fill="#57483a"/>
      ${area('terr', water(236, 400))}${area('eez', water(400, 880))}${area('high', water(880, 1100))}${area('cont', `M400 ${SEA}H532V232H400Z`)}
      ${area('shelf', bed(400, 880, 34))}<path d="${bed(880, 1010, 34)}" fill="url(#se-h)" class="se-x${dim('shelf')}"/>
      ${area('land', LANDP)}<g class="se-x${dim('land')}">${tree(26, 112)}${tree(48, 103)}${house(92, 104)}${house(122, 113)}${tree(154, 132)}</g>
      <path d="M236 ${SEA}H1100" stroke="#fff" stroke-width="2" opacity=".75"/>
      ${o.ask ? '' : mile(400, '12海里', '約22km', 34) + mile(532, '24海里', '約44km', 34) + mile(880, '200海里', '約370km', 34)}
      ${name('air', 214, 60)}${name('land', 82, 164)}${name('terr', 340, 232)}${name('cont', 466, 221)}${name('eez', 720, 262, o.small ? '排他的経済水域' : '排他的経済水域（EEZ）')}${name('high', 992, 262)}${name('shelf', 560, 312)}${o.ask ? '' : tx(940, 412, '条件を満たせば、さらに先へ', 'se-k') + tx(640, 98, '自由に飛べる空', 'se-k')}
      <g class="se-ship" transform="translate(${sx} 0)"><path d="M0 ${SEA + 6}V${bedY(sx) - 4}" class="se-w"/><path d="M-26 ${SEA - 11}H27L18 ${SEA + 5}H-19Z" fill="#fff" stroke="#12232c" stroke-width="2"/><path d="M-15 ${SEA - 12}V${SEA - 25}H2V${SEA - 12}M-9 ${SEA - 26}V${SEA - 35}H-3V${SEA - 26}" fill="#e2553f" stroke="#12232c" stroke-width="2"/>${tx(0, SEA - 44, o.ask ? `海岸から${Math.round(nm)}海里` : '外国の船', 'se-s')}</g>
    </svg>`;
  };
  function small(Z, o) {
    const on = o.on || null, dim = c => on && on !== c ? ' se-dim' : on === c ? ' on' : '', nm = o.nm == null ? 6 : o.nm, sx = sx1(X(nm)), S0 = SEA * .75;
    const tx = (x, y, s, c, a) => `<text x="${x}" y="${y}" class="${c}" text-anchor="${a || 'middle'}">${s}</text>`;
    const area = (c, d) => `<path d="${shrink(d)}" fill="${Z[c].color}" class="se-z${dim(c)}"${o.ask ? '' : ` data-code="${c}"`}/>`;
    const name = (c, x, y, s) => o.ask ? '' : `<g class="se-n${dim(c)}" data-code="${c}" tabindex="0" role="button" aria-pressed="${on === c}">${tx(x, y, s || Z[c].name, 'se-b')}</g>`;
    const mile = (x, s, k) => `<path d="M${x} 34V${S0}" class="se-m"/>${tx(x, 16, s, 'se-b')}${tx(x, 29, k, 'se-k')}`;
    const says = o.ask ? `海岸から${Math.round(nm)}海里` : '外国の船', half = (o.ask ? 52 : 26), lx = Math.max(half + 2, Math.min(388 - half, sx));
    return `<svg class="seasec sm" viewBox="0 0 390 330" role="group" aria-label="領土と海の断面図">
      <defs><linearGradient id="se-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d6486"/><stop offset="1" stop-color="#8cc3dc"/></linearGradient><pattern id="se-h" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V7" stroke="rgba(255,255,255,.5)" stroke-width="2.4"/></pattern></defs>
      <rect width="390" height="${S0}" fill="url(#se-sky)"/>${area('air', `M0 0H400V${SEA}H0Z`)}<path d="M150 0V${S0}" class="se-m"/>
      <path d="${shrink(FLOOR)}" fill="#57483a"/>
      ${area('terr', water(236, 400))}${area('eez', water(400, 880))}${area('high', water(880, 1100))}${area('cont', `M400 ${SEA}H532V236H400Z`)}
      ${area('shelf', bed(400, 880, 34))}<path d="${shrink(bed(880, 1010, 34))}" fill="url(#se-h)" class="se-x${dim('shelf')}"/>
      ${area('land', LANDP)}<path d="M76 ${S0}H390" stroke="#fff" stroke-width="1.6" opacity=".75"/>
      ${o.ask ? '' : mile(150, '12海里', '約22km') + mile(214, '24海里', '約44km') + mile(336, '200海里', '約370km')}
      ${name('air', 70, 52)}${name('land', 28, 122)}${name('terr', 114, 172)}${name('cont', 182, 167)}${name('eez', 276, 196)}${name('high', 364, 196)}${name('shelf', 214, 236)}${o.ask ? '' : tx(386, 316, '条件を満たせば、さらに先へ', 'se-k', 'end') + tx(262, 76, '自由に飛べる空', 'se-k')}
      <g class="se-ship"><path d="M${sx} ${S0 + 5}V${bedY(X(nm)) * .75 - 3}" class="se-w"/><g transform="translate(${sx} ${S0}) scale(.72)"><path d="M-26 -11H27L18 5H-19Z" fill="#fff" stroke="#12232c" stroke-width="2"/><path d="M-15 -12V-25H2V-12M-9 -26V-35H-3V-26" fill="#e2553f" stroke="#12232c" stroke-width="2"/></g>${tx(lx, S0 - 32, says, 'se-s')}</g>
    </svg>`;
  }
  Object.assign(window.seaSection, { at, X, mid: { terr: 6, cont: 18, eez: 110, high: 232 }, max: 250 });
})();
