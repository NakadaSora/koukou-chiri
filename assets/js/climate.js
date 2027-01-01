/* 気候区分のページ */
(function () {
  'use strict';
  const { $, $$, sum, sign, fmt, inkOn, latlon, shuffle, same, store, dressKeys, tourPath, tourList, panelTop, showFig, groupBtn, groupUp, groupHead, goRow, pickRow, PICK_NOTE, startSheet, litUp } = window.CHIRI;
  const { zones: Z, groups: G, tours } = window.CLIMATE, S = window.STATIONS, share = window.CLIMATE_ZONES.share;
  const CODES = Object.keys(Z), groupOf = c => G.find(g => g.codes.includes(c));
  const colors = {}; CODES.forEach(c => { colors[c] = Z[c].color; });
  const zs = c => { const h = Z[c] ? Z[c].color : G.find(g => g.id === c).color; return `--z:${h};--zi:${inkOn(h)}`; };
  const tag = c => `<span class="tag" style="${zs(c)}">${c}</span>`;

  /* ==== 地図 ==== */
  let sel = [], tour = null, focus = null, map;
  const legend = $('#legend'), panel = $('#panel'), strip = $('#strip');

  const short = g => g.name.replace(/（.*/, '');      // 帯のボタンに入る長さの名前
  legend.innerHTML = G.map(g => {
    const s = sum(g.codes.map(c => share[c]));
    return `<div class="lg" style="--s:${s}">${groupBtn(g, g.color, `<span class="code">${g.id}</span>${short(g)}`)}
      <div class="lg-cells">${g.codes.map(c => `<button type="button" class="lc" data-code="${c}" title="${Z[c].name}（陸地の${share[c]}%）" style="--s:${share[c]};${zs(c)}"><span class="code">${c}</span><small>${share[c]}%</small></button>`).join('')}</div></div>`;
  }).join('') + `<div class="lg-tools"><button type="button" id="clear">すべて<wbr>表示</button></div>`;

  legend.addEventListener('click', e => {
    const c = e.target.closest('[data-code]'), g = e.target.closest('[data-group]');
    if (c) toggle(c.dataset.code);
    if (g) { const codes = G.find(x => x.id === g.dataset.group).codes; pick(same(sel, codes) ? [] : codes); }
  });
  $('#clear').onclick = () => { pick([]); map.view(null); };
  const toggle = c => pick(sel.length === 1 && sel[0] === c ? [] : [c]);
  function pick(codes, keepTour) {
    if (!keepTour) { const had = tour; tour = null; if (had) ['currents', 'belts'].forEach(n => setLayer(n, false)); map.reset(); }      // 重要ポイントで寄せた地図と、重ねた線を元に戻す
    focus = null;
    sel = CODES.filter(c => codes.includes(c));
    const h = '#map' + (sel.length ? '/' + sel.join('+') : '');
    if (location.hash !== h) history.replaceState(null, '', h);
    render();
  }

  /* 風の色と、地図にかく矢印（海の上のおもな所だけの模式図）。bend は、北半球で右、南半球で左へ曲がる向き */
  const WIND = { trade: '#9be8a8', west: '#ffb3de' };
  const WINDS = [['trade', [216, 22], [192, 8]], ['trade', [332, 22], [308, 9]], ['trade', [204, -22], [180, -8]], ['trade', [262, -22], [238, -8]], ['trade', [80, -23], [54, -15]], ['trade', [352, -22], [328, -8]],
    ['west', [160, 36], [190, 52]], ['west', [206, 36], [234, 51]], ['west', [318, 36], [352, 51]], ['west', [62, -36], [92, -51]], ['west', [176, -36], [206, -51]], ['west', [256, -36], [284, -50]], ['west', [342, -36], [372, -51]]]
    .map(([k, a, b]) => ({ from: a, to: b, color: WIND[k], w: 5, bend: a[1] > 0 ? .24 : -.24 }));
  const WIND_NAMES = [['trade', 236, 12], ['trade', 103, -17], ['west', 185, 41, { small: [139, 43] }], ['west', 112, -45], ['trade', 218, -17, { zoom: .45 }], ['west', 226, -45, { zoom: .45 }]].map(([k, lon, lat, o]) => Object.assign({ lon, lat, text: k === 'trade' ? '貿易風' : '偏西風', color: WIND[k] }, o));      // zoom .45 は、せまい画面では出さない
  const soft = o => Object.assign({}, o, { drift: 6, alpha: .72 }), SOFT = { flows: WINDS.map(f => Object.assign(soft(f), { w: 2.6 })), names: WIND_NAMES.map(n => Object.assign(soft(n), { zoom: n.zoom || .3 })) };      // 「地図」のタブ用
  /* 重要ポイントの、アジアの季節風。[lon, lat, lon, lat] は夏（海から大陸へ）の向きで、冬は逆 */
  const MONSOON = [[60, 5, 74, 17], [83, 6, 91, 20], [116, 7, 109, 21], [143, 18, 127, 32]];
  function monsoon(s) {
    map.setFlows(MONSOON.map(([a, b, c, d]) => ({ from: s > 0 ? [a, b] : [c, d], to: s > 0 ? [c, d] : [a, b], color: '#ffffff', w: 5 })));
    map.setMotion([], [{ lon: 149, lat: 11, text: s > 0 ? '夏の季節風' : '冬の季節風', color: '#ffffff' }]); map.show('motion', true);
  }
  const windy = () => tour && tour.monsoon && $('[data-layer="belts"]').getAttribute('aria-pressed') !== 'true';
  function setLayer(name, on) {
    map.show(name, on);
    const b = $(`[data-layer="${name}"]`); b.setAttribute('aria-pressed', on);
    if (name === 'belts') { $('#season').hidden = !on; map.setFlows(on ? SOFT.flows : []); map.setMotion([], on ? SOFT.names : []); map.show('motion', on); if (windy()) { $('#season').hidden = false; monsoon(map.season); } }      // 気圧帯には、風の矢印を細くうすく添える
  }
  function setSeason(s) { map.setSeason(s); if (windy()) monsoon(s); $$('#season button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.season === s)); }
  $('#layers').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.season) setSeason(+b.dataset.season); else setLayer(b.dataset.layer, b.getAttribute('aria-pressed') !== 'true');
  });
  $('#zoom').addEventListener('click', e => { const z = e.target.dataset.zoom; if (z) { if (+z) map.zoomBy(+z); else map.view(null); } });

  const tooltip = (c, p) => `<b class="code">${c}</b>　<b>${Z[c].name}</b><small>${latlon(p)}</small>`;
  function initMap() {
    map = new GeoMap($('#stage'), {
      zones: window.CLIMATE_ZONES, colors, tooltip, center: innerWidth < 700 ? [150, 12] : [155, 12],      // 太平洋が真ん中。スマホの縦では、ちょうど世界1周分が画面の幅に入る（climate.css）。150 なら、西の端のアイスランドも東の端のブラジルも欠けない
      onPick: c => { if (c) toggle(c); },
      onMarker: id => {
        focus = id; $$('.card').forEach(x => x.classList.toggle('on', x.dataset.id === id));
        const el = $(`.card[data-id="${id}"]`); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    });
  }

  /* 5つの気候帯を並べるときの代表地点 */
  const REPS = ['シンガポール', 'リヤド', '東京', 'モスクワ', 'ウトキアグヴィク'].map(n => S.find(s => s.name === n));
  function stationsFor() {
    if (!sel.length) return REPS;
    if (tour && tour.cards) return tour.cards.map(n => S.find(s => s.name === n));
    if (sel.length === 1) return S.filter(s => s.k === sel[0]);
    const n = sel.length > 3 ? 1 : 2;
    return sel.flatMap(c => S.filter(s => s.k === c).slice(0, n));
  }
  const card = s => `<article class="card" data-id="${s.id}"><header><span class="sw" style="${zs(s.k)};margin:0"></span>${s.name}<small>${s.country}${sel.length === 1 ? '' : '・' + s.k}</small></header>
    <p>${stat(s)}</p>${climagraph(s, { w: 240, h: 178 })}</article>`;
  const stat = s => `年平均${sign((sum(s.t) / 12).toFixed(1))}℃　` + (s.p ? `年${Math.round(sum(s.p)).toLocaleString()}mm` : '降水量の観測なし');

  function render() {
    const group = G.find(g => g.codes.length > 1 && same(sel, g.codes));
    legend.classList.toggle('has', sel.length > 0);
    $$('[data-code]', legend).forEach(b => b.setAttribute('aria-pressed', sel.includes(b.dataset.code)));
    $$('[data-group]', legend).forEach(b => b.setAttribute('aria-pressed', !!group && group.id === b.dataset.group));
    $('#clear').disabled = !sel.length;
    const st = stationsFor();
    map.setActive(sel);
    if (!tour && sel.length === 1 && sel[0] === 'EF') map.view({ lon: (map.goal || map).lon, lat: -70, zoom: 1 });   // 南極が見える位置へ
    map.setMarkers(sel.length ? st.map(s => ({ id: s.id, lon: s.lon, lat: s.lat, label: s.name, color: colors[s.k] })) : []);
    strip.innerHTML = `<h2>${!sel.length ? '5つの気候帯の雨温図<small>赤い線が気温、青い棒が降水量</small>' : sel.length === 1 ? `${sel[0]} の雨温図${st.length > 1 ? '<small>共通する形をさがす</small>' : ''}` : '雨温図をくらべる'}</h2><div class="cards">${st.map(card).join('')}</div>`;
    panel.innerHTML = tour || !sel.length ? introPanel() : group ? groupPanel(group) : sel.length === 1 ? zonePanel(sel[0]) : comparePanel();
    panelTop(!tour && sel.length && ['home', 'すべて表示']); dressKeys(panel);
    if (sel.length === 1 && legend.scrollWidth > legend.clientWidth) {   // 狭い画面では、選んだ記号を帯の見える所へ。下を書きかえる前に動かすと、最初の1回だけ取り消される
      const b = $(`[data-code="${sel[0]}"]`, legend).getBoundingClientRect(), l = legend.getBoundingClientRect(), end = $('.lg-tools', legend).getBoundingClientRect().left;
      if (b.left < l.left + 8 || b.right > end - 8) legend.scrollBy({ left: b.left - l.left - l.width / 2 + b.width / 2, behavior: 'smooth' });
    }
  }

  /* 重要ポイント「雨温図の読み方」の図。見る所を3つに分け、くらべる町を横にならべる。見る月は黄色。気温は0〜32℃、降水量は0〜240mm に、どの図もそろえる */
  const READ = [
    ['気温の山は、何月？', [['東京', '[[7〜8月]]ごろ', '北半球', { hot: [6, 7] }], ['シドニー', '[[1〜2月]]ごろ', '南半球', { hot: [0, 1] }], ['シンガポール', 'ほとんどない', '赤道の近く', {}]], '南半球の線は、7月ごろが谷になる。サバナは、雨季の月でもわかる。7月ごろなら北半球、1月ごろなら南半球。'],
    ['温帯なら、ほとんど降らないのはいつ？', [['リスボン', '夏に降らない', 'Cs', { rain: 1, hot: [5, 6, 7] }], ['クンミン', '冬に降らない', 'Cw', { rain: 1, hot: [11, 0, 1] }], ['パリ', '一年中降る', 'Cf', { rain: 1 }]]],
    ['Cf なら、いちばん暑い月は何℃？', [['東京', '[[22℃以上]]', 'Cfa', { line: 22, hot: [7] }], ['パリ', '[[22℃未満]]', 'Cfb', { line: 22, hot: [6] }]]]
  ];
  function readMini(s, o, W) {
    const H = 84, B = 66, x = i => 4 + (W - 8) * (i + .5) / 12, y = t => B - 58 * t / 32, w = (W - 8) / 12, top = s.t.indexOf(Math.max(...s.t));
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${s.name}の${o.rain ? '降水量と気温' : '気温'}のグラフ">${(o.hot || []).map(i => `<rect class="cg-mark" x="${x(i) - w / 2}" y="0" width="${w + .3}" height="${B}"/>`).join('')}<line class="cg-zero" x1="4" x2="${W - 4}" y1="${B}" y2="${B}"/>
      ${o.rain ? s.p.map((p, i) => `<rect class="cg-bar" x="${x(i) - w * .34}" y="${B - 58 * p / 240}" width="${w * .68}" height="${58 * p / 240}"/>`).join('') : ''}${o.line ? `<line class="cg-ref" x1="4" x2="${W - 4}" y1="${y(o.line)}" y2="${y(o.line)}"/><text class="cg-ref-t" x="5" y="${y(o.line) - 4}">${o.line}℃</text>` : ''}
      <polyline class="cg-line${o.rain ? ' dim' : ''}" points="${s.t.map((t, i) => x(i).toFixed(1) + ',' + y(t).toFixed(1)).join(' ')}"/>${o.hot && !o.rain ? `<circle class="cg-dot" cx="${x(top)}" cy="${y(s.t[top])}" r="4"/>` : ''}
      ${[0, 6, 11].map(i => `<text class="cg-t" x="${i ? i > 6 ? W - 2 : x(i) : 2}" y="${H - 5}" text-anchor="${i ? i > 6 ? 'end' : 'middle' : 'start'}">${i + 1}月</text>`).join('')}</svg>`;
  }
  const readFig = () => `<div class="p-fig rd">${READ.map(([q, L, more], n) => `<section><h5><b>${n + 1}</b>${q}</h5><div class="rd-g">${L.map(([name, say, is, o]) => `<figure>${readMini(S.find(s => s.name === name), o, L.length > 2 ? 104 : 160)}<figcaption>${fmt(say)}<b>${is}</b><small>${name}</small></figcaption></figure>`).join('')}</div>${more ? `<p>${more}</p>` : ''}</section>`).join('')}</div>`;
  /* 1問の図。答えるまでは、都市の名前をかくす */
  window.POINTS.fig = (id, done) => { const s = S.find(x => x.id === id); return climagraph(s, { w: 340, h: 210, secret: !done }) + (done ? `<p>${s.name}（${s.country}）</p>` : ''); };

  const introPanel = () => `<div class="p-intro"><h2>見たい気候を選ぶ</h2><p>上の帯か地図を押すと、その気候だけが光る。A〜E の文字を押せば、気候帯ごとまとめて選べる。</p></div>
    ${tourList(tours, tour, t => `${t.read ? readFig() : ''}<div class="cmp">${memberRules(t.codes)}</div>`, { mark: t => `<span class="dots">${t.codes.map(c => `<b class="sw" style="${zs(c)}"></b>`).join('')}</span>` })}
    <h3 class="p-sec">5つの気候帯の分かれ目</h3>
    <ul class="split">${G.map(g => goRow(`data-grp="${g.id}"`, `<span class="code" style="${zs(g.id)}">${g.id}</span>`, `<b>${g.name}</b>　${fmt(g.rule)}`)).join('')}</ul>`;

  const ROWS = [['climate', '気温と降水'], ['cause', 'なぜそこに分布するか'], ['veg', '植生'], ['soil', '土壌'], ['life', '農業とくらし'], ['where', '分布']];
  function zonePanel(c) {
    const z = Z[c], has = S.some(s => s.k === c && s.p);
    return `${groupUp(groupOf(c), groupOf(c).color, `${groupOf(c).id} ${short(groupOf(c))}`)}<div class="p-head" style="${zs(c)}"><div class="code">${c}</div><h2>${z.name}</h2><p>${z.alias ? '別名　' + z.alias + '<br>' : ''}${groupOf(c).name}　陸地の${share[c]}%</p></div>
      <div class="p-body"><p class="p-catch">${z.catch}</p><p class="p-rule">${fmt(z.rule)}</p>
      <dl>${ROWS.map(([k, n]) => `<dt>${n}</dt><dd>${fmt(z[k])}</dd>`).join('')}</dl>
      <p class="p-trap"><b>間違えやすい点</b>${fmt(z.trap)}</p>
      <div class="p-btns"><button type="button" class="btn" data-look="${c}">地図を寄せる</button>${has ? `<a class="btn" href="#judge/${S.find(s => s.k === c && s.p).id}">判定を練習する</a>` : ''}</div></div>`;
  }
  const memberRules = codes => `<ul>${codes.map(c => pickRow(c, tag(c), `<b>${Z[c].name}</b><br>${fmt(Z[c].rule)}`, true)).join('')}</ul>`;
  const limitRows = l => `<dt>乾燥限界 r（mm）の求め方</dt><dd>${fmt(l.text)}<table class="r-calc">${l.rows.map(([a, b]) => `<tr><th scope="row">${a}</th><td>${fmt(b)}</td></tr>`).join('')}</table>${fmt(l.eg)}</dd><dt>なぜ季節で式が変わるか</dt><dd>${fmt(l.why)}</dd>`;
  function groupPanel(g) {
    return `<div class="p-head" style="${zs(g.id)}"><div class="code">${g.id}</div><h2>${g.name}</h2><p>陸地の${sum(g.codes.map(c => share[c])).toFixed(1)}%</p></div>
      <div class="p-body"><p class="p-rule">${fmt(g.rule)}</p><dl>${g.limit ? limitRows(g.limit) : ''}<dt>なかの分け方</dt><dd>${fmt(g.split)}</dd><dt>並び方</dt><dd>${fmt(g.order)}</dd></dl></div><div class="cmp" style="padding-top:0"><h3>${g.codes.length}つの気候${PICK_NOTE}</h3>${memberRules(g.codes)}</div>`;
  }
  function comparePanel() {
    return `<div class="p-intro"><h2>${sel.join(' と ')}</h2></div><div class="cmp">
      ${[['rule', '判定の条件']].concat(ROWS).map(([k, n]) => `<h3>${n}</h3><ul>${sel.map(c => pickRow(c, tag(c), fmt(Z[c][k]), k === 'rule')).join('')}</ul>`).join('')}</div>`;
  }
  const toPanel = () => { if (innerWidth <= 1080) panel.scrollIntoView({ block: 'start' }); };      // 解説が地図の下にある画面では、解説の先頭を見せる
  panel.addEventListener('click', e => {
    const t = e.target.closest('[data-tour]'), l = e.target.closest('[data-look]'), q = e.target.closest('[data-grp]');
    if (q) { pick(G.find(g => g.id === q.dataset.grp).codes); toPanel(); }
    const one = e.target.closest('[data-pick]'); if (one) { pick([one.dataset.pick]); toPanel(); }
    if (t) {
      const x = tours[+t.dataset.tour]; tour = x;
      ['currents', 'belts'].forEach(n => setLayer(n, !!x.layers[n]));
      if (x.season) setSeason(x.season);
      pick(x.codes, true); map.view(x.view);
    }
    if (l) { map.view(Z[l.dataset.look].look); if (innerWidth <= 1080) showFig($('#stage')); }
    if (e.target.closest('[data-home]')) { ['currents', 'belts'].forEach(n => setLayer(n, false)); pick([]); map.view(null); }
  });

  /* 重要ポイントの道すじ。タブの順に、重要ポイントのある画面をならべる。「次の重要ポイント」は、この順に進む（common.js の tourPath） */
  tourPath([['#map', '地図', tours]]);

  /* ==== まずこの6つ ==== */
  /* 風が曲がるわけの図。点線は自転がないときの向き、太い線は実際の向き。赤道の真上から見た地球なので、緯度の線は横にまっすぐ */
  function turnFig() {
    const R = 160, cx = 300, cy = 183, y = la => cy - R * Math.sin(la * Math.PI / 180), band = (a, b, cls) => `<rect class="${cls}" x="${cx - R}" y="${y(b)}" width="${2 * R}" height="${y(a) - y(b)}"/>`;
    const wind = (k, x, a, b) => { const d = k === 'trade' ? -78 : 78, y0 = y(a), y1 = y(b); return `<path class="tn-no" d="M${x} ${y0}V${y1}"/><path class="tn" style="stroke:${WIND[k]}" d="M${x} ${y0}Q${x} ${y0 + (y1 - y0) * .72} ${x + d} ${y1}" marker-end="url(#tn-${k})"/>`; };
    const head = k => `<marker id="tn-${k}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="3.4" markerHeight="3.4" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:${WIND[k]}"/></marker>`;
    const side = (la, cls, name) => `<text class="b ${cls}" x="${cx + R + 22}" y="${y(la) + 6}">${name}</text>`, name = (k, x, la, anchor) => `<text class="b" text-anchor="${anchor}" style="fill:${WIND[k]}" x="${x}" y="${y(la) + 6}">${k === 'trade' ? '貿易風' : '偏西風'}</text>`;
    return `<svg class="st-cell" viewBox="0 0 680 366" role="img" aria-label="亜熱帯高圧帯から吹き出す風が、北半球では右へ、南半球では左へ曲がり、赤道側は東からの貿易風、高緯度側は西からの偏西風になる図">
      <defs>${head('trade')}${head('west')}<clipPath id="tn-c"><circle cx="${cx}" cy="${cy}" r="${R}"/></clipPath></defs>
      <circle class="tn-globe" cx="${cx}" cy="${cy}" r="${R}"/>
      <g clip-path="url(#tn-c)">${band(-7, 7, 'low')}${band(23, 35, 'high')}${band(-35, -23, 'high')}${band(55.5, 64.5, 'low')}${band(-64.5, -55.5, 'low')}</g>
      ${wind('west', cx - 34, 33, 56)}${wind('trade', cx + 44, 25, 5)}${wind('trade', cx + 44, -25, -5)}${wind('west', cx - 34, -33, -56)}
      ${name('west', cx - 48, 43, 'end')}${name('trade', cx + 58, 14, 'start')}${name('trade', cx + 58, -14, 'start')}${name('west', cx - 48, -43, 'end')}
      ${side(60, 'lo', '亜寒帯低圧帯')}${side(29, 'hi', '亜熱帯高圧帯')}${side(0, 'lo', '赤道低圧帯')}${side(-29, 'hi', '亜熱帯高圧帯')}${side(-60, 'lo', '亜寒帯低圧帯')}
      <text class="b" x="16" y="34">北半球は右へ</text><text class="b" x="16" y="344">南半球は左へ</text>
    </svg>`;
  }
  /* 低圧帯の雨と高圧帯の乾燥の断面図。横は緯度（1度が7.6）、色は地図の気圧帯の帯と同じ */
  function cellFig() {
    const loop = d => `<path class="cl" d="${d}" marker-end="url(#cl-h)"/><path class="cl-dot" d="${d}"/>`, two = f => f(1) + f(-1), X = (s, v) => 340 + s * v;
    const tree = x => `<path d="M${x} 270v-9"/><circle cx="${x}" cy="255" r="9"/>`;
    const say = (x, y, anchor, rows) => `<text text-anchor="${anchor}">${rows.map((r, i) => `<tspan${i ? '' : ' class="b"'} x="${x}" y="${y + i * 30}">${r}</tspan>`).join('')}</text>`;
    return `<svg class="st-cell" viewBox="0 0 680 366" role="img" aria-label="赤道で上昇した空気が冷えて雨を降らせ、緯度20〜30度で下降して温まり、乾燥させる断面図">
      <defs><marker id="cl-h" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4.4" markerHeight="4.4" orient="auto"><path d="M0 0L10 5L0 10z"/></marker></defs>
      <rect class="low" x="287" y="0" width="106" height="270"/>${two(s => `<rect class="high" x="${X(s, 190) - 38}" y="0" width="76" height="270"/>`)}
      <rect class="soil" y="270" width="680" height="12"/><rect class="wood" x="262" y="270" width="156" height="12"/>${two(s => `<path class="sand" d="M${X(s, 190) - 62} 282v-12q22 -13 44 -3q22 -14 46 0q18 -7 34 3v12z"/>`)}
      <g class="trees">${[284, 304, 376, 396].map(tree).join('')}</g>
      ${two(s => loop(`M340 100Q340 48 ${X(s, 56)} 48H${X(s, 134)}Q${X(s, 190)} 48 ${X(s, 190)} 104V238`) + `<path class="cl back" d="M${X(s, 142)} 252H${X(s, 82)}" marker-end="url(#cl-h)"/>`)}
      ${loop('M340 256V166')}
      <path class="rain" d="M300 150l-9 84M318 150l-9 84M371 150l-9 84M389 150l-9 84"/>
      <path class="cloud" d="M296 142a19 19 0 0 1 2 -38a25 25 0 0 1 44 -15a23 23 0 0 1 38 14a20 20 0 0 1 4 39z"/>
      ${say(404, 170, 'start', ['上昇', '冷える', '雲と雨'])}
      ${two(s => say(X(s, 206), 142, s < 0 ? 'end' : 'start', ['下降', '温まる', '乾燥']))}
      <g text-anchor="middle"><text class="b lo" x="340" y="310">赤道低圧帯</text><text x="340" y="342">緯度0度</text>${two(s => `<text class="b hi" x="${X(s, 190)}" y="310">亜熱帯高圧帯</text><text x="${X(s, 190)}" y="342">${s < 0 ? '南' : '北'}緯20〜30度</text>`)}</g>
    </svg>`;
  }

  const FIGS = { cell: cellFig, turn: turnFig };

  /* 上から読むだけの1枚。図は地図の部品をそのまま使う（動かせない小さな地図）。1つ目の図だけ、A〜E を押すと気候帯が光る */
  function renderStart() {
    const F = window.CLIMATE.first, byGroup = Object.fromEntries(CODES.map(c => [c, groupOf(c).color]));
    const row = (href, id, name, text) => ({ href, mark: `<span class="tag" style="${zs(id)}">${id}</span>`, name, text });
    startSheet($('#start'), {
      lead: `気候区分は全部で${CODES.length}。1つずつ覚える前に、並び方のしくみを${F.length}つだけ見ておく。`,
      items: F.map(t => ({
        title: t.title, text: t.text, world: !t.zoom, one: !t.codes.length,
        over: t.season ? '<div class="map-ui ui-season"><button type="button" data-st="-1" aria-pressed="false">1月</button><button type="button" data-st="1" aria-pressed="true">7月</button></div>' : '',
        lit: t.codes.length ? null : G.map(g => ({ id: g.id, code: g.id, name: g.name, color: g.color })),
        rows: t.codes.length ? t.codes.map(c => row('#map/' + c, c, Z[c].name, t.say ? t.say[c] : Z[c].catch)) : G.map(g => row('#map/' + g.codes.join('+'), g.id, g.name, fmt(g.rule))),
        go: t.codes.length > 1 && !t.say ? { href: '#map/' + CODES.filter(c => t.codes.includes(c)).join('+') } : null,
        why: t.why ? { fig: `<div class="st-fig">${FIGS[t.why.fig]()}</div>`, title: t.why.title, lead: t.why.lead, rows: t.why.rows.map(([k, v], j) => [k, v, t.winds ? WIND[j ? 'west' : 'trade'] : j ? 'hi' : 'lo']) } : null
      })),
      end: `${CODES.length}の気候それぞれの条件・植生・土壌・農業は、「地図」と「一覧表」にある。`
    });
    $$('.st-map').forEach((el, i) => {
      const t = F[i], m = new GeoMap(el, { zones: window.CLIMATE_ZONES, colors, interactive: false, active: t.codes.length ? t.codes : null, center: t.center, zoom: t.zoom || 1 });
      if (!t.codes.length) {      // 自動で光るのは、緯度にそって並ぶ A・C・D・E だけ。赤道から極への順
        m.setColors(byGroup, true); litUp(el, { light: id => m.setActive(id && G.find(g => g.id === id).codes), hit: e => { const c = m.hitAt(e).code; return c && groupOf(c).id; }, play: ['A', 'C', 'D', 'E'] });
      }
      m.season = m.seasonNow = t.season || 0;      // 0 は1年の平均の位置。1月と7月を見くらべるのは4つ目だけ
      if (t.layers) Object.keys(t.layers).forEach(n => m.show(n, true));
      if (t.winds) { m.setFlows(WINDS); m.setMotion([], WIND_NAMES); m.show('motion', true); }
      el.onclick = e => { const b = e.target.closest('[data-st]'); if (b) { m.setSeason(+b.dataset.st); $$('[data-st]', el).forEach(x => x.setAttribute('aria-pressed', x === b)); } };
    });
  }

  /* ==== 判定 ==== */
  /* 地点の数値から、判定の手順を順番に作る。tools/build_climate.py の classify と同じ基準 */
  function analyze(s) {
    const t = s.t, p = s.p, hot = Math.max(...t), cold = Math.min(...t), hm = t.indexOf(hot), cm = t.indexOf(cold);
    const nf = v => sign(v.toFixed(1)) + '℃', mm = v => (Math.round(v * 10) / 10).toLocaleString() + 'mm', steps = [];
    const push = o => steps.push(o);
    push({ q: '最も暖かい月は10℃以上？', why: '10℃に届かないと樹木が育たない。', opts: [['10℃以上', '樹木が育つ'], ['10℃未満', 'E 寒帯']], ans: hot >= 10 ? 0 : 1,
      fact: `最暖月は${hm + 1}月の<b>${nf(hot)}</b>。`, lines: [{ v: 10, label: '10℃' }], marks: [hm] });
    if (hot < 10) {
      push({ q: '最も暖かい月は0℃以上？', why: '夏に地面の氷がとけるかどうか。', opts: [['0℃以上', 'ET'], ['0℃未満', 'EF']], ans: hot >= 0 ? 0 : 1, fact: `最暖月は<b>${nf(hot)}</b>。`, lines: [{ v: 0, label: '0℃' }], marks: [hm] });
      return { steps, code: hot >= 0 ? 'ET' : 'EF' };
    }
    const R = sum(p), tm = sum(t) / 12, N = s.lat >= 0, summer = N ? [3, 4, 5, 6, 7, 8] : [9, 10, 11, 0, 1, 2], winter = [...Array(12).keys()].filter(i => !summer.includes(i));
    const by = (a, f) => a.reduce((x, i) => f(p[i], p[x]) ? i : x, a[0]), lt = (a, b) => a < b, gt = (a, b) => a > b;
    const sd = by(summer, lt), sw = by(summer, gt), wd = by(winter, lt), ww = by(winter, gt);
    const dryS = p[ww] >= 3 * p[sd] && p[sd] < 30 && p[ww] > p[sw], dryW = p[sw] >= 10 * p[wd] && !dryS;
    const add = dryS ? 0 : dryW ? 14 : 7, r = 20 * (tm + add);
    const rTxt = `年平均気温は${nf(tm)}、${dryS ? '冬に雨が多い' : dryW ? '夏に雨が多い' : '年中雨がある'}ので、乾燥限界 r ＝ 20×（${sign(tm.toFixed(1))}${add ? '＋' + add : ''}）＝ <b>${Math.round(r)}mm</b>`;
    push({ q: `年降水量は乾燥限界（${Math.round(r)}mm）以上？`, why: rTxt + '。', opts: [['r 以上', '木が育つ湿り気'], ['r 未満', 'B 乾燥帯']], ans: R >= r ? 0 : 1, fact: `年降水量は<b>${mm(Math.round(R))}</b>。` });
    if (R < r) {
      push({ q: `年降水量は r の半分（${Math.round(r / 2)}mm）以上？`, why: '草原ができるか、砂漠になるか。', opts: [['半分以上', 'BS'], ['半分未満', 'BW']], ans: R >= r / 2 ? 0 : 1, fact: `年降水量は<b>${mm(Math.round(R))}</b>。` });
      return { steps, code: R >= r / 2 ? 'BS' : 'BW' };
    }
    const band = cold >= 18 ? 0 : cold >= -3 ? 1 : 2;
    push({ q: '最も寒い月は何℃？', why: '冬の寒さで A・C・D を分ける。', opts: [['18℃以上', 'A 熱帯'], ['−3〜18℃', 'C 温帯'], ['−3℃未満', 'D 亜寒帯']], ans: band, fact: `最寒月は${cm + 1}月の<b>${nf(cold)}</b>。`, lines: [{ v: 18, label: '18℃' }, { v: -3, label: '−3℃' }], marks: [cm] });
    if (band === 0) {
      const d = p.indexOf(Math.min(...p)), lim = 100 - .04 * R;
      push({ q: '最も雨の少ない月は60mm以上？', why: '乾季があるかどうか。', opts: [['60mm以上', 'Af'], ['60mm未満', '乾季がある']], ans: p[d] >= 60 ? 0 : 1, fact: `最少雨月は${d + 1}月の<b>${mm(p[d])}</b>。`, marks: [d] });
      if (p[d] >= 60) return { steps, code: 'Af' };
      push({ q: '乾季は弱い？ はっきりしている？', why: `境目は 100−0.04×${Math.round(R).toLocaleString()} ＝ <b>${sign(lim.toFixed(1))}mm</b>。最少雨月がこれ以上なら弱い乾季。`, opts: [['境目以上', 'Am'], ['境目未満', 'Aw']], ans: p[d] >= lim ? 0 : 1, fact: `最少雨月は<b>${mm(p[d])}</b>。`, marks: [d] });
      return { steps, code: p[d] >= lim ? 'Am' : 'Aw' };
    }
    const hemi = N ? '北半球なので4〜9月が夏側。' : '南半球なので10〜3月が夏側。';
    if (band === 1) {
      push({ q: '乾くのはいつ？', why: hemi + '夏乾燥は「冬の最多雨月が夏の最少雨月の3倍以上」、冬乾燥は「夏の最多雨月が冬の最少雨月の10倍以上」。', opts: [['夏に乾く', 'Cs'], ['冬に乾く', 'Cw'], ['年中雨', 'Cf']], ans: dryS ? 0 : dryW ? 1 : 2,
        fact: dryS ? `夏の最少は${sd + 1}月の<b>${mm(p[sd])}</b>、冬の最多は${ww + 1}月の<b>${mm(p[ww])}</b>。` : `冬の最少は${wd + 1}月の<b>${mm(p[wd])}</b>、夏の最多は${sw + 1}月の<b>${mm(p[sw])}</b>。`, marks: dryS ? [sd, ww] : [wd, sw] });
      if (dryS) return { steps, code: 'Cs' }; if (dryW) return { steps, code: 'Cw' };
      push({ q: '最も暖かい月は22℃以上？', why: '夏が暑いか、涼しいか。', opts: [['22℃以上', 'Cfa'], ['22℃未満', 'Cfb']], ans: hot >= 22 ? 0 : 1, fact: `最暖月は${hm + 1}月の<b>${nf(hot)}</b>。`, lines: [{ v: 22, label: '22℃' }], marks: [hm] });
      return { steps, code: hot >= 22 ? 'Cfa' : 'Cfb' };
    }
    push({ q: '冬に乾く？ 年中降水がある？', why: hemi + '「夏の最多雨月が冬の最少雨月の10倍以上」なら冬乾燥。', opts: [['冬に乾く', 'Dw'], ['年中降水', 'Df']], ans: dryW ? 0 : 1, fact: `冬の最少は${wd + 1}月の<b>${mm(p[wd])}</b>、夏の最多は${sw + 1}月の<b>${mm(p[sw])}</b>。`, marks: [wd, sw] });
    return { steps, code: dryW ? 'Dw' : 'Df' };
  }

  const JS = S.filter(s => s.p); let J = null;
  function startJudge(id, secret) {
    const s = S.find(x => x.id === id) || JS[Math.random() * JS.length | 0];
    J = Object.assign({ s, secret, at: 0, picks: [], miss: 0 }, analyze(s)); renderJudge();
  }
  function nextRandom() { let s; do { s = JS[Math.random() * JS.length | 0]; } while (J && s === J.s); startJudge(s.id, true); }
  function renderJudge(scroll) {
    const { s, steps, code, at } = J, end = at >= steps.length, hide = J.secret && !end, cur = steps[Math.min(at, steps.length - 1)];
    $('#judge').innerHTML = `<h2>雨温図から気候を決める</h2><p class="lead">上から順に答えていくと、13区分のどれかにたどり着く。間違えたら、その場で読み取る場所がわかる。</p>
      <div class="j-pick"><button type="button" class="btn main" data-rand>別の雨温図を出す</button><label for="j-sel">地点を選ぶ</label>
        <select id="j-sel"><option value="">${hide ? '（地点名は最後にわかる）' : '選んでください'}</option>${G.map(g => `<optgroup label="${g.id} ${g.name}">${S.filter(x => g.codes.includes(x.k)).map(x => `<option value="${x.id}"${!hide && x === s ? ' selected' : ''}>${x.name}（${x.country}）</option>`).join('')}</optgroup>`).join('')}</select></div>
      <div class="judge"><div class="box j-chart"><header><h3>${hide ? 'この地点はどの気候？' : s.name + `<small>${s.country}${s.note ? '・' + s.note : ''}</small>`}</h3>
        <div class="j-sum"><span>年平均<b>${sign((sum(s.t) / 12).toFixed(1))}℃</b></span>${s.p ? `<span>年降水量<b>${Math.round(sum(s.p)).toLocaleString()}mm</b></span>` : '<span>降水量の観測なし</span>'}</div></header>
        ${climagraph(s, { w: 560, h: 430, lines: end ? [] : cur.lines || [], marks: end ? [] : (J.wrong ? cur.marks || [] : []), secret: hide })}
        <details><summary>数値を表で見る</summary><div class="scroll"><table class="num"><tr><th>月</th>${s.t.map((_, i) => `<th>${i + 1}</th>`).join('')}</tr><tr><th>℃</th>${s.t.map(v => `<td>${sign(v.toFixed(1))}</td>`).join('')}</tr>${s.p ? `<tr><th>mm</th>${s.p.map(v => `<td>${Math.round(v)}</td>`).join('')}</tr>` : ''}</table></div></details></div>
      <div class="steps" aria-live="polite">${steps.slice(0, at + 1).map((x, i) => {
        const done = i < at;
        return `<div class="box step${done ? ' done' : ''}"><h3>${i + 1}. ${x.q}</h3><p class="fact">${x.why}</p>
          <div class="opts">${x.opts.map((o, k) => `<button type="button" class="opt${done && k === x.ans ? ' good' : !done && J.wrong === k + 1 ? ' bad' : ''}" data-opt="${k}"${done || J.wrong === k + 1 ? ' disabled' : ''}>${o[0]}${done ? `<small>${o[1]}</small>` : ''}</button>`).join('')}</div>
          ${done ? `<p class="say"><b class="o">正解</b>　${x.fact}</p>` : J.wrong ? `<p class="say"><b class="x">もう一度</b>　${x.marks ? '雨温図の黄色い月を見てみよう。' : ''}${x.fact}</p>` : ''}</div>`;
      }).join('')}
      ${end ? `<div class="answer" style="${zs(code)}"><span class="code">${code}</span><div><h3>${Z[code].name}</h3><p>${s.name}（${s.country}${s.alt > 500 ? '、標高' + s.alt.toLocaleString() + 'm' : ''}）<br>${J.miss ? `まちがい${J.miss}回でたどり着いた` : 'ノーミスで正解'}</p></div></div>
        <div class="p-btns"><button type="button" class="btn main" data-rand>次の雨温図へ</button><a class="btn" href="#map/${code}">${code} を地図で見る</a></div>` : ''}</div></div>`;
    if (scroll) { const l = $('#judge .steps').lastElementChild; if (l.getBoundingClientRect().bottom > innerHeight) l.scrollIntoView({ behavior: 'smooth', block: 'end' }); }
  }
  $('#judge').addEventListener('click', e => {
    if (e.target.closest('[data-rand]')) { history.replaceState(null, '', '#judge'); nextRandom(); $('#judge').scrollIntoView({ block: 'start' }); return; }
    const o = e.target.closest('[data-opt]'); if (!o || o.disabled) return;
    const k = +o.dataset.opt;
    if (k === J.steps[J.at].ans) { J.at++; J.wrong = 0; } else { J.wrong = k + 1; J.miss++; }
    renderJudge(true);
  });
  $('#judge').addEventListener('change', e => { if (e.target.id === 'j-sel' && e.target.value) { history.replaceState(null, '', '#judge/' + e.target.value); startJudge(e.target.value, false); } });

  /* ==== 一覧表 ==== */
  function renderList() {
    $('#list').innerHTML = `<h2>13区分の一覧</h2><p class="lead">赤シートをかけると、赤い語が隠れる。隠れた所を押せば1つずつ確かめられる。記号を押すと地図で開く。</p>
      <div class="box list"><table><colgroup><col style="width:170px"><col style="width:15%"><col style="width:17%"><col style="width:22%"><col style="width:20%"><col></colgroup><thead><tr><th>気候区</th><th>判定の条件</th><th>気温と降水</th><th>植生と土壌</th><th>農業とくらし</th><th>分布</th></tr></thead><tbody>
      ${G.map(g => `<tr class="g"><th colspan="6"><b class="code">${g.id}</b>${g.name}<span class="g-rule">${fmt(g.rule)}</span></th></tr>` + g.codes.map(c => {
        const z = Z[c];
        return `<tr><th scope="row"><button type="button" data-open="${c}" style="${zs(c)}"><span class="code">${c}</span>${z.name}</button></th><td>${fmt(z.rule)}</td><td>${fmt(z.climate)}</td><td>${fmt(z.veg)}<br>${fmt(z.soil)}</td><td>${fmt(z.life)}</td><td>${fmt(z.where)}</td></tr>`;
      }).join('')).join('')}</tbody></table></div>
      ${window.quiz.table(window.CLIMATE.terms)}`;
    dressKeys($('#list'));
    $('#list').onclick = e => { const b = e.target.closest('[data-open]'); if (b) location.hash = '#map/' + b.dataset.open; };
  }

  /* ==== クイズ（枠は quiz.js） ==== */
  /* 似た気候を優先して、紛らわしい選択肢を作る */
  function choices(c) {
    const near = shuffle(groupOf(c).codes.filter(x => x !== c)), far = shuffle(CODES.filter(x => x !== c && !near.includes(x)));
    return CODES.filter(x => [c].concat(near.slice(0, 2), far).slice(0, 4).includes(x));
  }
  /* 雨温図の問題の解説。「判定」のタブと同じ手順（analyze）から、決め手になった所だけを文にする */
  const reason = s => {
    const { steps, code } = analyze(s), txt = h => h.replace(/<[^>]+>/g, ''), n = steps.length, F = k => txt(steps[k].fact), num = q => q.match(/（(.+?)）/)[1], g = code[0];
    if (g === 'E') return `${F(0)}10℃未満なので、E 寒帯。0℃${code === 'ET' ? '以上' : '未満'}なので、${code}。`;
    if (g === 'B') return `${F(1)}乾燥限界の${num(steps[1].q)}より少ないので、B 乾燥帯。その半分の${num(steps[2].q)}${code === 'BS' ? '以上ある' : 'より少ない'}ので、${code}。`;
    if (g === 'A') return `${F(2)}18℃以上なので、A 熱帯。${F(3)}60mm${code === 'Af' ? '以上なので、Af。' : `未満なので、乾季がある。${(m => m[0] === '−' ? '年降水量がとても多く、境目（100−0.04×年降水量）は0mmより低いので、Am。' : `境目（100−0.04×年降水量）の${m}${code === 'Am' ? '以上' : '未満'}なので、${code}。`)(txt(steps[4].why).match(/＝ (.+?mm)/)[1])}`}`;
    const wet = code[1] === 'f', rain = F(3).slice(0, -1);
    return `${F(2)}${g === 'C' ? '−3〜18℃なので、C 温帯' : '−3℃未満なので、D 亜寒帯'}。${rain}${code === 'Cs' ? 'で、3倍以上。夏に乾くので、Cs' : wet ? `で、10倍に届かない。年中${g === 'C' ? '雨' : '降水'}があるので、${g}f` : `で、10倍以上。冬に乾くので、${code}`}。${n > 4 ? `${F(4)}22℃${code === 'Cfa' ? '以上' : '未満'}なので、${code}。` : ''}`;
  };
  /* 理由の図の、空気の動きの断面図。ほかの理由の図は、quiz.js が climate-content.js の reasons からかく */
  const AIR = (() => {
    const X = [70, 300, 560], go = (x, y, X2, Y2) => `<path d="M${x} ${y}L${X2} ${Y2}" marker-end="url(#wy-h)"/>`;
    return `<svg class="wy-a" viewBox="0 0 640 300" role="img" aria-label="赤道から緯度60度までの断面図。アの赤道とウの緯度60度では空気が上昇し、その間のイでは下降する"><defs><marker id="wy-h" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z"/></marker></defs>
      <rect y="222" width="640" height="78"/><g class="go">${go(X[0], 205, X[0], 70)}${go(X[1], 70, X[1], 205)}${go(X[2], 205, X[2], 100)}${go(X[0] + 22, 46, X[1] - 22, 46)}${go(X[1] - 24, 206, X[0] + 24, 206)}${go(X[1] + 24, 206, X[2] - 24, 206)}</g>
      ${['ア', 'イ', 'ウ'].map((t, i) => `<circle cx="${X[i]}" cy="246" r="17"/><text class="k" x="${X[i]}" y="253">${t}</text>`).join('')}<text x="${X[0]}" y="289">赤道</text><text x="${X[2]}" y="289">緯度60度</text><text x="185" y="30">上空</text></svg>`;
  })();
  /* fig が地点番号の並びなら、雨温図をかく。2つ以上なら ア・イ をつける。答えたあとは都市の名前を出す */
  const whyFig = (w, done) => w.fig === 1 ? AIR : w.fig.map((id, i, all) => {
    const s = S.find(x => x.id === id), slim = innerWidth < 700, two = all.length > 1;
    return `<figure class="wy-g">${two || done ? `<figcaption>${two ? 'アイウエ'[i] : ''}${done ? `<small>${s.name}</small>` : ''}</figcaption>` : ''}${climagraph(s, two ? (slim ? { w: 158, h: 176, secret: !done } : { w: 330, h: 250, secret: !done }) : slim ? { w: 330, h: 190, secret: !done } : { w: 330, h: 260, secret: !done })}</figure>`;
  }).join('');
  const renderQuiz = window.quiz({
    key: 'climate', name: '気候区分クイズ',
    parts: [['sys', '気候のしくみ']].concat(G.map(g => [g.id, short(g)])),
    bank: () => ['map', 'hint', 'tap'].flatMap(kind => CODES.map(c => ({ kind, c, part: groupOf(c).id }))).concat(JS.map(s => ({ kind: 'graph', c: s.k, x: s.id, s, part: groupOf(s.k).id }))),
    reasons: window.CLIMATE.reasons, whyMap: (o, done) => Object.assign({ zones: window.CLIMATE_ZONES, colors }, done && o.lit ? { active: o.lit } : null), whyFig,
    core: window.CLIMATE.core, first: window.CLIMATE.firstQuiz, coreSay: 'なぜそこに分布するかを、図と地図で考える。',
    w: { map: 3, graph: 3, hint: 2, tap: 2, term: 3 }, text: { hint: '気候の名前' }, say: q => Z[q.c].hint,
    terms: window.CLIMATE.terms, termPart: t => t[4] || 'sys', apart: window.CLIMATE.apart,
    opts: q => choices(q.c), opt: (q, c) => `<span class="code">${c}</span>${Z[c].name}`,
    title: q => ({ map: '光っている気候はどれ？', graph: 'この雨温図の気候はどれ？', hint: 'この特徴をもつ気候はどれ？', tap: `${q.c}（${Z[q.c].name}）の地域を地図で押す` })[q.kind],
    body: (q, done) => q.kind === 'graph' ? `<div class="q-chart">${climagraph(q.s, { w: 560, h: 380, secret: !done })}</div>` : '<div class="q-map" id="q-map"></div>',
    after(q, done, a, answer) {
      if (q.kind === 'graph') return;
      new GeoMap($('#q-map'), { zones: window.CLIMATE_ZONES, colors, tint: 0, active: q.kind === 'tap' && !done ? null : [q.c],      // 地図を押す問題は、どこを押せるかわかるように、答えるまで全部の色を出す
        center: innerWidth < 700 ? [150, 12] : [155, 12], onPick: c => { if (q.kind === 'tap' && !done && c) answer(c); }, tooltip: done ? tooltip : null });
    },
    qn: (q, c) => `${c}（${Z[c].name}）`, why: q => q.kind === 'graph' ? `${q.s.name}（${q.s.country}）。${reason(q.s)}` : `${Z[q.c].catch}。`,
    notes: q => [['見分け方', Z[q.c].rule + '。'], ['理由', Z[q.c].cause], ['注意', Z[q.c].trap]], link: q => '#map/' + q.c, see: () => '地図'
  });

  /* ==== 画面の切り替え（番地がなければ地図。#map/Cs+Cfb、#start、#judge/地点番号、#list、#quiz） ==== */
  let listed = false, started = false;
  function route() {
    const [v, arg] = location.hash.slice(1).split('/'), name = ['start', 'judge', 'list', 'quiz'].includes(v) ? v : 'map';
    $$('.view').forEach(x => x.classList.toggle('on', x.id === 'v-' + name));
    $$('.tabs a').forEach(a => { if (a.hash === '#' + name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    window.scrollTo(0, 0);
    if (name === 'start' && !started) { renderStart(); started = true; }
    if (name === 'map') {
      if (!map) initMap(); else map._resize();
      const codes = (arg || '').split('+').filter(c => Z[c]);
      if (arg || !strip.innerHTML) { tour = null; pick(codes); }
    }
    if (name === 'judge') { if (arg && S.some(s => s.id === arg)) startJudge(arg, false); else if (!J) nextRandom(); }
    if (name === 'list' && !listed) { renderList(); listed = true; }
    if (name === 'quiz') renderQuiz();
  }
  addEventListener('hashchange', route);
  route();
  window.CHIRI.listSoon(() => { if (!listed) { renderList(); listed = true; } });
})();
