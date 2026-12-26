/* 宗教の系統図の部品。横は時間、押せる線と名札。
 *   faithTree(宗教ごとの { name, color }, { on: ['cath'], ask: 'orth' }) で SVG の文字列を返す
 *   small はスマホの縦用。横をちぢめて、文字の大きさはそのままにする
 *   on は光らせる宗教（根もとまでの道が光る）、ask はクイズ用で、その名札を「？」にする */
(function () {
  'use strict';
  let S = false, RX = 806;
  const X = y => S ? 14 + (y + 1300) * .0745 : 92 + (y + 1300) * .215, END = 2000;
  const LANE = { prot: 74, cath: 118, orth: 162, jew: 214, sunni: 266, shia: 310, sikh: 366, hindu: 410, thera: 458, maha: 502, tibet: 546 };
  /* 根もとから先までの曲がり角 [年, 段] */
  const ROOT = {
    jew: [[-1200, 'jew']], cath: [[-1200, 'jew'], [30, 'cath']], prot: [[-1200, 'jew'], [30, 'cath'], [1517, 'prot']], orth: [[-1200, 'jew'], [30, 'cath'], [1054, 'orth']],
    sunni: [[-1200, 'jew'], [610, 'sunni']], shia: [[-1200, 'jew'], [610, 'sunni'], [661, 'shia']],
    hindu: [[-1200, 'hindu']], sikh: [[-1200, 'hindu'], [1500, 'sikh']], thera: [[-1200, 'hindu'], [-500, 'thera']], maha: [[-1200, 'hindu'], [-500, 'thera'], [0, 'maha']], tibet: [[-1200, 'hindu'], [-500, 'thera'], [0, 'maha'], [650, 'tibet']]
  };
  const D = 15;     // 曲がるときの横の長さ（画面での幅）
  function trail(pts, from) {
    let d = '', y = LANE[pts[0][1]];
    pts.forEach(([t, l], i) => {
      const x = X(t), y2 = LANE[l];
      if (i < from) { y = y2; return; }
      if (!i) d = `M${x} ${y2}`;
      else d += `${d ? 'L' : 'M'}${x} ${y}C${x + D} ${y} ${x + D * .4} ${y2} ${x + D * 1.7} ${y2}`;
      y = y2;
    });
    return d + `H${RX}`;
  }
  /* 分かれ目。[年, 段（もとの線）, 上の行, 下の行, 書く位置の高さ] */
  const EV = [[30, 'jew', '1世紀', 'イエスの教え', 168], [1054, 'cath', '1054年', '東と西に分かれる', 148], [1517, 'cath', '1517年', '宗教改革', 88], [610, 'jew', '7世紀はじめ', 'ムハンマドの教え', 250], [661, 'sunni', '7世紀後半', '後つぎをめぐり分裂', 296], [-500, 'hindu', '紀元前5世紀ごろ', 'ブッダの教え', 444], [0, 'thera', '1世紀ごろ', 'すべての人の救いを説く', 490], [650, 'maha', '7〜8世紀', 'チベットへ伝わる', 534], [1500, 'hindu', '16世紀はじめ', 'ナーナクが開く', 382]];
  const GROUP = [['キリスト教', '約23億人', 'prot', 'orth', '#8fc0f5'], ['イスラム教', '約20億人', 'sunni', 'shia', '#6fd09b'], ['仏教', '約3億人', 'thera', 'tibet', '#f7c55c']], ONE = { jew: '約1500万人', hindu: '約12億人', sikh: 'パンジャブ地方' };

  /* 線の上の名前。[年, 段, ずらし, 名前, この線を通る宗教] */
  const NAME = [[-1190, 'jew', 24, 'ユダヤ教', 'jew cath prot orth sunni shia'], [210, 'cath', -11, 'キリスト教', 'cath prot orth'], [900, 'sunni', -11, 'イスラム教', 'sunni shia'], [-1190, 'hindu', -11, 'バラモン教', 'hindu sikh thera maha tibet'], [10, 'hindu', -11, 'ヒンドゥー教', 'hindu sikh'], [-390, 'thera', -11, '仏教', 'thera maha tibet']];

  /* スマホの縦用。分かれ目の説明 [年, 1行目, 2行目, 高さ, 左はしからの位置（なければ分かれ目の左）] と、線の上の名前の位置 */
  const EV2 = { 30: ['1世紀　イエスの教え', '', 172], 1054: ['1054年', '東西に分裂', 140], 1517: ['1517年　宗教改革', '', 88], 610: ['7世紀はじめ', 'ムハンマドの教え', 238], 661: ['7世紀後半', '後つぎをめぐり分裂', 287], [-500]: ['紀元前5世紀', 'ブッダの教え', 438, 6], 0: ['1世紀ごろ', 'すべての人の救い', 480], 650: ['7〜8世紀', 'チベットへ伝わる', 525], 1500: ['16世紀はじめ　ナーナクが開く', '', 381] };
  const NM2 = { 'ユダヤ教': [22, 204], '仏教': [107, 446] };

  window.faithTree = (F, o) => {
    o = o || {}; S = !!o.small; RX = S ? 270 : 806; const TW = S ? 114 : 136; const on = o.on && o.on.length ? o.on : null, codes = Object.keys(ROOT), lit = c => !on || on.includes(c);
    const tx = (x, y, s, c, a) => `<text x="${x}" y="${y}" class="${c}" text-anchor="${a || 'start'}">${s}</text>`;
    const ticks = S ? [[-1000, '紀元前1000'], [-500, ''], [0, '紀元'], [500, ''], [1000, '1000'], [1500, ''], [2000, '現在']] : [[-1000, '紀元前1000'], [-500, '紀元前500'], [0, '紀元'], [500, '500'], [1000, '1000'], [1500, '1500'], [2000, '現在']];
    const own = c => trail(ROOT[c], c === 'jew' || c === 'hindu' ? 0 : ROOT[c].length - 1);
    /* イスラム教は、ユダヤ教・キリスト教の教えを受けついだという関係なので、つなぎ目を点線にする */
    const base = codes.map(c => c === 'sunni' ? `<path d="M${X(610)} ${LANE.jew}C${X(610) + D} ${LANE.jew} ${X(610) + D * .4} ${LANE.sunni} ${X(610) + D * 1.7} ${LANE.sunni}" class="ft-l" stroke="${F[c].color}" stroke-dasharray="3 7"/><path d="M${X(610) + D * 1.7} ${LANE.sunni}H${RX}" class="ft-l" stroke="${F[c].color}"/>` : `<path d="${own(c)}" class="ft-l" stroke="${F[c].color}"/>`).join('');
    const hot = on ? on.slice().sort((a, b) => ROOT[a].length - ROOT[b].length).map(c => `<path d="${trail(ROOT[c], 0)}" class="ft-l ft-hot" stroke="${F[c].color}"/>`).join('') : '';
    const evOn = e => !on || on.some(c => ROOT[c].some(([y], i) => i && y === e[0]));
    return `<svg class="ftree${S ? ' sm' : ''}" viewBox="0 0 ${S ? 390 : 1100} 580" role="group" aria-label="宗教の系統図">
      ${ticks.map(([y, s]) => `<path d="M${X(y)} 40V562" class="ft-g"/>${tx(X(y), 30, s, 'ft-y', 'middle')}`).join('')}
      ${S ? tx(6, 58, '西アジア', 'ft-a') + tx(6, 357, 'インド', 'ft-a') : tx(14, LANE.jew - 12, '西アジア', 'ft-a') + tx(14, LANE.hindu - 12, 'インド', 'ft-a')}<path d="M${S ? '6 338H384' : '14 338H1086'}" class="ft-s"/>
      <g class="${on ? 'ft-dim' : ''}">${base}</g>${hot}
      ${NAME.filter(n => !o.ask || n[3] !== F[o.ask].name).map(([y, l, dy, s, cs]) => `<g class="${!on || on.some(c => cs.split(' ').includes(c)) ? '' : 'ft-off'}">${S && NM2[s] ? tx(...NM2[s], s, 'ft-n') : tx(X(y), LANE[l] + dy, s, 'ft-n')}</g>`).join('')}
      ${EV.map(e => `<g class="${evOn(e) ? '' : 'ft-off'}"><circle cx="${X(e[0])}" cy="${LANE[e[1]]}" r="${S ? 5 : 6}" class="ft-d"/>${S ? (([a, b, y, x]) => { const q = x || X(e[0]) - 8, w = x ? 'start' : 'end', [u, v] = a.split('　'); return tx(q, y, `<tspan class="ft-yr">${u}</tspan>${v ? ' ' + v : ''}`, 'ft-e', w) + (b ? tx(q, y + 13, b, 'ft-e', w) : ''); })(EV2[e[0]]) : tx(X(e[0]) - 9, e[4], `<tspan class="ft-yr">${e[2]}</tspan>　${e[3]}`, 'ft-e', 'end')}</g>`).join('')}
      ${codes.map(c => `<g class="ft-c${on && lit(c) ? ' on' : ''}${lit(c) ? '' : ' ft-off'}" ${o.ask ? '' : `data-code="${c}" tabindex="0" role="button" aria-pressed="${!!on && lit(c)}"`}><rect x="${RX}" y="${LANE[c] - 16}" width="${TW}" height="32" rx="6" fill="${o.ask === c ? '#ffffff' : F[c].color}"/><text x="${RX + TW / 2}" y="${LANE[c] + 5.5}" text-anchor="middle" style="fill:${o.ask === c ? '#c93420' : F[c].ink}">${o.ask === c ? '？' : o.ask && (o.hide || []).includes(c) ? '' : F[c].name}</text></g>`).join('')}
      ${o.ask || S ? '' : GROUP.map(([n, m, a, b, c]) => `<path d="M954 ${LANE[a] - 12}h8V${LANE[b] + 12}h-8" fill="none" stroke="${c}" stroke-width="2.4"/>${tx(974, (LANE[a] + LANE[b]) / 2 - 3, n, 'ft-b')}${tx(974, (LANE[a] + LANE[b]) / 2 + 19, m, 'ft-m')}`).join('') + Object.entries(ONE).map(([c, s]) => tx(954, LANE[c] + 6, s, 'ft-m')).join('')}
    </svg>`;
  };
  window.faithTree.root = ROOT;
})();
