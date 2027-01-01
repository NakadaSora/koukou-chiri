/* 農業のページの「食料・水産・林業」。地図・解説・下の帯は、農業地域と作物の画面と同じものを使う（agriculture.js から呼ばれる）
 *   window.foodView(o)  o = { map: () => 地図, legend, panel, strip, layers, mark, toMap, toPanel, bar, after: 描いたあとの位置合わせ } */
window.foodView = function (o) {
  'use strict';
  const { $, $$, fmt, dressKeys, tourList, goRow, shuffle } = window.CHIRI, AT = Object.assign({ SO: [45.5, 4], HT: [-72.6, 19] }, window.CHIRI.AT), D = window.FOOD, I = D.items, S = window.FOOD_STATS, W = window.COUNTRIES, N = W.names, fig = window.foodFig;
  const NONE = '#2e4a59', ORDER = D.groups.flatMap(g => g.codes), MAPS = ORDER.filter(c => S[c]), GR = D.grounds, LANDS = Object.keys(W.rings);
  const { legend, panel, strip } = o, nm = k => N[k] || k, usa = k => nm(k).replace('アメリカ合衆国', 'アメリカ').replace('コンゴ民主共和国', 'コンゴ民主').replace('サウジアラビア', 'サウジ');
  const plain = s => s.replace(/\[\[|\]\]/g, '');
  const pct = v => (v >= 10 ? Math.round(v) : v.toFixed(1)) + '%', groupOf = c => D.groups.find(g => g.codes.includes(c));
  /* その国の、色と順位を決める値。漁獲量などは世界にしめる割合 */
  const val = (c, k) => I[c].share ? (S[c].share[k] || (S[c].v[k] != null ? 0 : null)) : S[c].v[k] == null ? null : S[c].v[k];
  const man = (v, u) => u === 't' ? (v >= 10000 ? (v / 10000).toFixed(2) + '億' : v >= 100 ? Math.round(v).toLocaleString() + '万' : v + '万') + 't' : (v >= 10000 ? (v / 10000).toFixed(1) + '億' : v >= 100 ? Math.round(v).toLocaleString() + '万' : v + '万') + 'm³';
  const show = (c, k) => { const v = S[c].v[k]; return v == null ? '数値なし' : c === 'hunger' ? (v <= 2.5 ? '2.5%未満' : pct(v)) : I[c].share ? man(v, I[c].unit) : Math.round(v) + '%'; };
  const color = (c, v) => { if (v == null) return NONE; let i = 0; while (i < I[c].steps.length && v >= I[c].steps[i]) i++; return I[c].ramp[i]; };
  const sorted = {}, rank = c => sorted[c] || (sorted[c] = LANDS.filter(k => val(c, k)).sort((a, b) => val(c, b) - val(c, a) || S[c].v[b] - S[c].v[a]));
  const rankOf = (c, k) => { const v = val(c, k); return v ? rank(c).findIndex(x => val(c, x) === v) + 1 : 0; };

  let item = null, land = null, tour = null, focus = null;
  const cur = () => item || 'hunger', isSea = () => cur() === 'ground' && !land;

  /* ==== 上の帯 ==== */
  function drawLegend() {
    legend.className = 'legend cr fd';
    legend.innerHTML = D.groups.map(g => `<div class="cg" style="--g:${g.codes.length}"><span>${g.name}</span>${g.codes.map(c => `<button type="button" class="cb" data-food="${c}">${I[c].short}</button>`).join('')}</div>`).join('');
  }
  legend.addEventListener('click', e => { const b = e.target.closest('[data-food]'); if (b) pick(item === b.dataset.food && !land && !tour ? null : b.dataset.food); });

  /* ==== 選ぶ ==== */
  function pick(c, t) { item = c; land = null; tour = t || null; focus = t && t.id || null; o.mark('#food' + (c ? '/' + c : '')); draw(); const g = GR.find(x => x.id === focus); const v = t && t.view || (g && g.view); if (v) o.map().view(v); else o.map().reset(); }
  function pickLand(k) { land = land === k ? null : k; tour = null; focus = null; o.map().reset(); o.mark('#food' + (land ? '/' + land : item ? '/' + item : '')); draw(); }
  function focusGround(id, move) { focus = id; $$('.spot', strip).forEach(x => x.classList.toggle('on', x.dataset.id === id)); marks(); const g = GR.find(x => x.id === id); if (move) o.map().view(g.view); }

  /* ==== 地図 ==== */
  const colorsOf = c => { const q = {}, on = []; LANDS.forEach(k => { const v = S[c] ? val(c, k) : null; q[k] = S[c] ? color(c, v) : NONE; if (v != null && q[k] !== NONE) on.push(k); }); return [q, on]; };
  const namesOf = c => (I[c].names || rank(c).slice(0, 5)).filter(k => AT[k] && S[c].v[k] != null).map(k => ({ lon: AT[k][0], lat: AT[k][1], dodge: true, text: I[c].names ? `${usa(k)} ${show(c, k)}` : `${rankOf(c, k)} ${usa(k)} ${pct(val(c, k))}` }));
  const flowsOf = L => L.map(f => ({ from: f.from, to: f.to, color: f.warm ? '#ff9d8a' : '#8fd8ff', w: 3.4 }));
  function marks() {
    const m = o.map(), c = cur();
    m.setMarkers(isSea() ? GR.map(g => ({ id: g.id, lon: g.lon, lat: g.lat, label: g.n, color: g.id === focus ? '#ffd35c' : '#ffffff' })) : []);
    m.setFlows(isSea() ? flowsOf(D.currents) : []);
    m.setMotion([], land ? (AT[land] ? [{ lon: AT[land][0], lat: AT[land][1], text: nm(land) }] : []) : isSea() || !o.layers.rank ? [] : namesOf(c));
  }
  function draw() {
    const m = o.map(), c = cur();
    $$('[data-food]', legend).forEach(b => b.setAttribute('aria-pressed', item === b.dataset.food && !land));
    const rk = $('[data-layer="rank"]'); rk.hidden = isSea() || !!land; rk.textContent = I[c].names ? '国の名前' : '上位の国';
    if (land) { const q = {}; LANDS.forEach(k => { q[k] = NONE; }); q[land] = '#ffd35c'; m.setZones(W, q); m.setActive([land]); }
    else { const [q, on] = colorsOf(c); m.setZones(W, q); m.setActive(on.length ? on : ['none']); }
    marks(); key(); panel.innerHTML = land ? landPanel(land) : item && !tour ? itemPanel(item) : intro(); drawStrip();
    o.after((land || (item && !tour)) && ['fhome', '重要ポイントの一覧へ']);
  }
  function key() {
    const el = $('#key'), c = cur(); $('#metric').hidden = true; el.hidden = !!land; if (land) return;
    const L = isSea() ? [['ln', '#ff9d8a', '暖流'], ['ln', '#8fd8ff', '寒流']] : I[c].ramp.map((h, i) => ['sq', h, (i ? I[c].steps[i - 1] + '%〜' : I[c].steps[0] + '%未満')]);
    el.innerHTML = (isSea() ? '' : `<span class="cap">${I[c].key}</span>`) + L.map(([k, h, s]) => `<span><i class="${k}" style="--z:${h}"></i>${s}</span>`).join('');
  }
  function tooltip(k) { if (isSea()) return `<b>${nm(k)}</b><small>押すと、この国の食料・水産・林業を表示</small>`; const c = cur(), i = rankOf(c, k); return `<b>${nm(k)}</b><small>${I[c].name}　${show(c, k)}${I[c].share && i ? `（${pct(val(c, k))}、${i}位）` : ''}</small>`; }

  /* ==== 地図の下の帯 ==== */
  const figCard = k => `<div class="fig wide-f"><h3>${fig.title(k)}</h3>${fig(k)}</div>`, spotCard = g => `<button type="button" class="spot${g.id === focus ? ' on' : ''}" data-id="${g.id}"><b>${g.n}</b><small>${g.c}</small>${plain(g.f)}</button>`;
  /* 上位の国の棒。you の国が入らないときは、いちばん下に足す */
  function bars(c, you) {
    const L = rank(c), n = 7, top = L.slice(0, L.indexOf(you) >= n || (you && !L.includes(you)) ? n - 1 : n), rows = top.concat(you && !top.includes(you) ? [you] : []), max = val(c, L[0]);
    return `<div class="bars one fd-b"><h3>${I[c].name}（${S[c].y}年）</h3>${rows.map(k => { const i = rankOf(c, k); return o.bar(`data-land="${k}"`, `${I[c].share && i && k === you && !top.includes(k) ? i + '位 ' : ''}${nm(k)}`, val(c, k) || 0, max, I[c].ramp[3], I[c].share ? `${show(c, k)}　${pct(val(c, k) || 0)}` : show(c, k), k === you ? ' jp' : ''); }).join('')}</div>`;
  }
  function drawStrip() {
    const c = cur(); let title, html;
    if (land) { title = `${nm(land)}の位置<small>国を押すと、その国に変わる</small>`; html = MAPS.filter(x => val(x, land) != null && x !== 'fuel').map(x => bars(x, land)).join(''); }
    else if (isSea()) { title = '主な漁場<small>押すと地図が動く</small>'; html = GR.map(spotCard).join(''); }
    else if (item) { title = `${I[c].name}の${I[c].share ? '多い' : '高い'}国<small>押すと、その国の数字</small>`; html = bars(c, 'JP') + (tour ? I[c].fig.filter(k => k !== tour.fig) : I[c].fig.slice(1)).map(figCard).join(''); }
    else { title = 'しくみを図で見る'; html = ['fields', 'raise', 'usewood', 'forests'].map(figCard).join(''); }
    strip.innerHTML = `<h2>${title}</h2><div class="cards figs-row">${html}</div>`; dressKeys(strip);
  }

  /* ==== 解説 ==== */
  const pFig = k => `<figure class="p-fig">${fig(k)}<figcaption>${fig.title(k)}</figcaption></figure>`, dl = L => `<dl>${L.map(([a, b]) => `<dt>${a}</dt><dd>${fmt(b)}</dd>`).join('')}</dl>`;
  const intro = () => `<div class="p-intro"><h2>見たい数字か、国を選ぶ</h2><p>上の帯で選ぶと、国が数字に応じて光る。地図で国を押すと、その国の食料・漁業・林業の数字がならぶ。</p></div>
    ${tourList(D.tours, tour, t => `${pFig(t.fig)}<div class="p-btns"><button type="button" class="btn" data-food="${t.item}">${I[t.item].name}の説明を見る</button></div>`, { key: 'ftour', home: 'fhome' })}
    ${D.groups.map(g => `<h3 class="p-sec">${g.name}</h3><ul class="split one-k">${g.codes.map(c => goRow(`data-food="${c}"`, '', `<b>${I[c].name}</b><br>${I[c].catch}`)).join('')}</ul>`).join('')}<div style="height:12px"></div>`;
  const itemPanel = c => `<div class="cr-head"><h2>${I[c].name}</h2><p>${groupOf(c).name}</p></div>
    <div class="p-body"><p class="p-catch">${I[c].catch}</p>${I[c].def ? `<p class="p-rule">${fmt(I[c].def)}</p>` : ''}${pFig(I[c].fig[0])}${dl(I[c].rows)}
    ${c === 'ground' ? `<h3 class="fd-h">主な漁場。押すと地図が動く</h3><ul class="nb fd-g">${GR.map(g => `<li><button type="button" data-ground="${g.id}"><b>${g.n}</b><small>${g.c}</small><span>${fmt(g.f)}</span></button></li>`).join('')}</ul>` : ''}
    <p class="p-trap"><b>間違えやすい点</b>${fmt(I[c].trap)}</p></div>`;
  function landPanel(k) {
    const rows = [...MAPS.slice(0, 1), 'kcal', ...MAPS.slice(1)].map(c => c === 'kcal' ? (S.kcal.v[k] ? `<tr><th scope="row">1人1日の食料</th><td><b>${S.kcal.v[k].toLocaleString()}</b> kcal</td><td><small>世界の平均 ${S.kcal.world.toLocaleString()}</small></td></tr>` : '') : `<tr><th scope="row"><button type="button" data-food="${c}">${I[c].name}</button></th><td><b>${show(c, k)}</b></td><td>${I[c].share && val(c, k) ? `<b class="${rankOf(c, k) === 1 ? 'no1' : ''}">${rankOf(c, k)}</b>位 <small>${pct(val(c, k))}</small>` : c === 'fuel' ? `<small>世界は ${S.fuel.world}%</small>` : '<small>—</small>'}</td></tr>`);
    return `${item ? `<button type="button" class="back" data-fback>${I[item].name}の地図へ</button>` : ''}<div class="cr-head"><h2>${nm(k)}</h2><p>食料・水産業・林業の数字（2024年）</p></div>
      <div class="p-body"><table class="rk fd-t"><thead><tr><th>項目</th><th>この国</th><th>世界の中で</th></tr></thead><tbody>${rows.join('')}</tbody></table>
      <div class="p-btns"><button type="button" class="btn" data-go="#crop/${k}">この国の作物を見る</button>${AT[k] ? `<button type="button" class="btn" data-llook="${k}">地図を寄せる</button>` : ''}</div></div>`;
  }
  panel.addEventListener('click', e => {
    const at = k => { const x = e.target.closest(`[data-${k}]`); return x ? x.dataset[k] : null; }; let v;
    if ((v = at('food')) != null) { pick(v); o.toPanel(); }
    if ((v = at('ftour')) != null) { const t = D.tours[+v]; pick(t.item, t); }
    if ((v = at('ground')) != null) { focusGround(v, true); o.toMap(); }
    if (at('fhome') != null) pick(null);
    if (at('fback') != null) pickLand(land);
  });

  /* ==== 一覧表 ==== */
  function list(head) {
    const f = s => fmt(s), top = c => S[c] ? `<ol>${(c === 'self' || c === 'fuel' ? I[c].names.slice().sort((a, b) => val(c, b) - val(c, a)).slice(0, 5) : rank(c).slice(0, 4)).map((k, i) => `<li>${I[c].names ? '' : i + 1 + ' '}${i < 3 && !I[c].names ? `<span class="key">${nm(k)}</span>` : nm(k)} <small>${I[c].share ? pct(val(c, k)) : show(c, k)}</small></li>`).join('')}</ol>` : GR.slice(0, 4).map(g => g.n).join('<br>');
    return `<h3>食料・水産・林業</h3><div class="box list lf-t cr-t"><table>${head(['項目', '主な国', '何の数字か', '理由と特徴', '間違えやすい点'], ['170px', '190px', '18%', 'auto', '24%'])}<tbody>${D.groups.map(g => `<tr class="g"><th colspan="5">${g.name}</th></tr>` + g.codes.map(c => `<tr><th scope="row"><button type="button" class="cn" data-open="#food/${c}"><span class="nm">${I[c].name}</span></button></th><td>${top(c)}</td><td>${I[c].def ? f(I[c].def) : I[c].catch}</td><td>${I[c].rows.map(([a, b]) => `<b>${a}</b>　${f(b)}`).join('<br>')}</td><td>${f(I[c].trap)}</td></tr>`).join('')).join('')}</tbody></table></div>
      <h3>主な漁場</h3><div class="box list tm"><table>${head(['漁場', '場所', '特徴'], ['190px', '230px', 'auto'])}<tbody>${GR.map(g => `<tr><th scope="row" class="pl">${g.n}</th><td>${g.c}</td><td>${f(g.f)}</td></tr>`).join('')}</tbody></table></div>`;
  }

  /* ==== クイズの部品 ==== */
  const NEAR = { hunger: ['fuel', 'self'], self: ['hunger', 'lumber'], catch: ['aqua', 'wood'], aqua: ['catch', 'wood'], wood: ['lumber', 'aqua'], fuel: ['hunger', 'wood'], lumber: ['wood', 'self'] };
  const pickOpts = c => { const n = NEAR[c], r = shuffle(MAPS.filter(x => x !== c && !n.includes(x))).slice(0, 1); return MAPS.filter(x => x === c || n.includes(x) || r.includes(x)); };
  const bank = () => ['food', 'fhint'].flatMap(kind => MAPS.map(c => ({ kind, c, part: 'food' }))).concat(GR.map(g => ({ kind: 'sea', c: g.id, part: 'food' })));
  const opts = q => q.kind === 'sea' ? shuffle([q.c].concat(shuffle(GR.filter(x => x.id !== q.c).map(x => x.id)).slice(0, 3))) : pickOpts(q.c);
  const scale = (c, done) => window.quiz.scale(I[c].ramp.map((h, i) => [h, i ? I[c].steps[i - 1] + '%〜' : I[c].steps[0] + '%未満']), I[c].share ? '少ない' : '低い', I[c].share ? '多い' : '高い', I[c].key, done, I[c].share ? '' : NONE);
  const qnotes = q => q.kind === 'sea' ? [] : [['何の数字か', I[q.c].def]].concat(I[q.c].rows, [['注意', I[q.c].trap]]);
  const ground = id => GR.find(g => g.id === id);

  return {
    I, drawLegend, land: () => land, pickLand, focus: focusGround, marks, tooltip, list, bank, opts, scale, qnotes, colorsOf, ground,
    leave() { const m = o.map(); $('[data-layer="rank"]').textContent = '上位の国'; m.setFlows([]); m.setMarkers([]); },
    open(arg) { if (arg !== undefined) { tour = null; focus = null; o.map().reset(); } if (I[arg]) { item = arg; land = null; } else if (N[arg]) land = arg; else if (arg === '') { item = null; land = null; } draw(); },
    qname: (q, c) => q.kind === 'sea' ? ground(c).n : I[c].name, qlink: q => q.kind === 'sea' ? '#food/ground' : '#food/' + q.c,
    qwhy: q => q.kind === 'sea' ? plain(ground(q.c).f) + '。' : I[q.c].catch + '。'
  };
};
