/* 商業のタブの中身。貿易と交通（trade.js）から呼ぶ
 *   const S = shopView({ head, dl, trap, splits, intro, bar, barCard, tourLink, nm });
 *   買い物の場所（#shop/時代か店）は town.js の街の模型、産業の地図（#serv/産業/国）は trade.js の地図に色をわたす */
(function () {
  'use strict';
  const { $, $$, fmt, shuffle, dressKeys } = window.CHIRI, D = window.SHOP, J = window.JOBS, fig = window.shopFig, Town = window.Town;
  const I = D.items, ERA = D.groups[0].codes, KIND = D.groups[1].codes, JC = D.jobGroups[0].codes, plain = s => s.replace(/\[\[|\]\]/g, '');
  const COLORS = Object.fromEntries(KIND.map(k => [k, I[k].color]).concat(Object.entries(D.extra).map(([k, v]) => [k, v.color]))), zoneName = z => (I[z] || D.extra[z]).name;
  const last = k => J[k][J[k].length - 1], val = (x, k) => J[k] ? last(k)[D.jobs[x].i] : null, pc = v => (v < 10 ? v.toFixed(1) : Math.round(v)) + '%';

  window.shopView = function (h) {
    let town = null, when = 3, first = true;
    const isEra = c => ERA.includes(c), seen = (t, z) => Town.has('shop', t).has(z);

    /* ---- 模型。sel は時代か店の記号。店を選んだとき、いまの時代に無ければ、ふえ始めた時代へ動かす ---- */
    function draw(sel) {
      const to = isEra(sel) ? I[sel].t : !sel ? 3 : seen(when, sel) ? when : I[sel].t;
      if (!town) {
        town = new Town($('#shop-box'), { colors: COLORS, interactive: true, onPick: z => h.pick(z && I[z] ? z : null), onLabel: z => { if (I[z]) h.pick(z); }, tooltip: z => `<b>${zoneName(z)}</b>${I[z] ? `<small>${I[z].catch}</small>` : ''}` });
        town.setScene('shop', to); when = to;
        town.setLabels(KIND.concat('sta', 'shut').filter(k => D.at[k] || k === 'sta').map(k => ({ code: k, text: zoneName(k), i: (D.at[k] || [13, 8])[0], j: (D.at[k] || [13, 8])[1], left: D.left.includes(k) })));
      }
      town._resize();
      town.setActive(sel && !isEra(sel) ? [sel] : []);
      if (to !== when) { when = to; town.glide(to); }
      $('#shop-when').textContent = I[ERA[when]].name + (when === 3 ? '' : 'の街');
      const b = $('#shop-box'); if (first) { b.scrollLeft = (b.scrollWidth - b.clientWidth) / 2; first = false; }
      const l = sel && !isEra(sel) && $(`#shop-box .tw[data-code="${sel}"]`);
      if (l && b.scrollWidth > b.clientWidth) { const r = l.lastChild.getBoundingClientRect(), q = b.getBoundingClientRect(); b.scrollLeft += (r.left + r.right) / 2 - (q.left + q.right) / 2; }
    }
    const reset = () => { when = 3; if (town) town.setScene('shop', 3); };

    /* ---- 図の下の帯 ---- */
    const card = k => `<div class="fig wide-f"><h3>${fig.title(k)}</h3>${fig(k)}</div>`;
    const sales = sel => h.barCard('どこで買う？　売り上げ（2025年）', D.sales.map(([k, v]) => h.bar(`data-code="${k}"`, I[k].name, v, D.sales[0][1], I[k].color, `${v}兆円`, sel === k ? ' on' : '')).join(''));
    const share = () => h.barCard('ネットで買う割合（金額、2025年）', D.share.map(([n, v]) => h.bar('disabled', n, v, D.share[0][1], I.net.color, pc(v))).join(''));
    function strip(sel) { const n = sel === 'net'; return [`店のちがいをくらべる<small>店の名前を押すと、模型で光る</small>`, sales(sel) + (n ? share() + card('area') : card('area') + share()) + card('domi')]; }
    const triNote = '<p class="note" style="margin-top:8px">線は、年ごとの動き。大きい点が2025年。</p>';
    function jobStrip(x, sub) {
      const d = D.jobs[x], K = D.jobRows.concat(sub && J[sub] && !D.jobRows.includes(sub) ? [sub] : []).sort((a, b) => val(x, b) - val(x, a)), m = Math.max(...K.map(k => val(x, k)));
      return ['国をくらべる<small>押すと、地図で光る</small>', h.barCard(`${d.full}（2025年）`, K.map(k => h.bar(`data-code2="${k}"`, h.nm(k), val(x, k), m, d.color, pc(val(x, k)), sub === k ? ' on' : '')).join('') + `<small class="un">世界　${pc(val(x, '1W'))}</small>`) +
        `<div class="fig wide-f tri-f"><h3>日本・中国・インド・エチオピアの動き</h3>${fig.tri(['JP', 'CN', 'IN', 'ET'], null, h.nm)}</div>` + card('read')];
    }

    /* ---- 解説 ---- */
    const pFig = k => `<figure class="p-fig" style="margin:0 0 16px">${fig(k)}<figcaption>${fig.title(k)}</figcaption></figure>`;
    const kinds = L => `<ul class="split sh-k">${L.map(k => `<li><button type="button" class="nb" data-shop="${k}" style="--z:${I[k].color}"><i></i><span><b>${I[k].name}</b><small>${I[k].catch}</small></span></button></li>`).join('')}</ul>`;
    const eraPanel = c => { const d = I[c]; return h.head(d.name + 'の買い物', '時代で見る', d.color) + `<div class="p-body"><p class="p-catch">${d.catch}</p><p style="margin-bottom:14px">${fmt(d.text)}</p>${h.dl([['なぜ、そうなった？', d.why]])}</div><h3 class="p-sec">この時代の店。押すと、模型で光る</h3>${kinds(KIND.filter(k => seen(d.t, k)))}`; };
    const kindPanel = c => { const d = I[c]; return h.head(d.name, '客の来る範囲：' + d.range, d.color) + `<div class="p-body"><p class="p-catch">${d.catch}</p>${h.dl([['よくある場所', d.where], ['売る物', d.goods], ['なぜ、この場所？', d.why], ['いま', d.now]])}${d.fig ? pFig(d.fig) : ''}${h.trap(d.trap)}</div>`; };
    const intro = () => h.intro('時代か、店を選ぶ', '買い物の場所は、駅前から郊外へ、そしてネットへ移ってきた。上の帯で時代を選ぶと、街の模型が変わる。', h.splits('買う物で、店の場所が決まる', [['毎日買う物（最寄り品）', '食品や日用品。[[家の近く]]の店で買う。'], ['たまに買う物（買回り品）', '服・家具・宝石など。[[都心]]や大きな店で、くらべて選ぶ。']]));
    const jobIntro = () => h.intro('産業か、国を選ぶ', '働く人の割合を、国ごとの色でくらべる。国を押すと、その国の30年の動きが、三角グラフで出る。選ぶ前は、第3次産業の地図。', h.splits('3つに分ける', JC.slice().reverse().map(k => [D.jobs[k].name, D.jobs[k].text])));
    const jobPanel = x => { const d = D.jobs[x]; return h.head(d.name, '働く人の割合（2025年）', d.color) + `<div class="p-body"><p class="p-catch">${d.catch}</p><p style="margin-bottom:14px">${fmt(d.text)}</p><p style="margin-bottom:14px">${fmt(d.point)}</p>${h.trap(d.trap)}</div>`; };
    const jobLand = (x, k) => {
      if (!J[k]) return `<button type="button" class="back" data-up>${D.jobs[x].name}の地図へ</button><div class="cr-head" style="margin-top:12px"><h2>${h.nm(k)}</h2></div><div class="p-body"><p>この国や地域の値は、もとの統計にない。</p></div>`;
      const L = J[k], a = L[0], z = last(k), up = z[3] - a[3], now = z[1] >= 50 ? '働く人の半分より多くが、[[第1次産業]]。' : z[3] >= 70 ? '働く人の7割より多くが、[[第3次産業]]。' : z[2] >= 30 ? '工業や建設で働く人が、世界の中でも多い。' : '';
      return `<button type="button" class="back" data-up>${D.jobs[x].name}の地図へ</button><div class="cr-head" style="margin-top:12px"><h2>${h.nm(k)}</h2></div><div class="p-body"><table class="rk sh-t"><thead><tr><th>働く人の割合</th><th>${a[0]}年</th><th>${z[0]}年</th></tr></thead><tbody>${JC.slice().reverse().map(j => `<tr><th scope="row">${D.jobs[j].name}</th><td>${pc(a[D.jobs[j].i])}</td><td><b>${pc(z[D.jobs[j].i])}</b></td></tr>`).join('')}</tbody></table><p style="margin:14px 0">${fmt(now)}第3次産業は、${a[0]}年から${Math.abs(up) < 1 ? 'ほとんど変わらない' : `${Math.round(Math.abs(up))}ポイント${up > 0 ? 'ふえた' : 'へった'}`}。</p><figure class="p-fig" style="margin:0 0 16px">${fig.tri(k === 'JP' ? ['JP'] : ['JP', k], k, h.nm)}<figcaption>線は年ごとの動き。大きい点が2025年${k === 'JP' ? '' : '。うすい線は日本'}</figcaption></figure></div>`;
    };
    /* 重要ポイントの中 */
    const tour = t => (t.fig ? pFig(t.fig) : '') + (t.tri ? `<figure class="p-fig" style="margin:0 0 16px">${fig.tri(t.tri, null, h.nm)}<figcaption>大きい点が2025年。線は${t.tri.includes('JP') ? '1991年から（日本は1950年から）' : '1991年から'}の動き</figcaption></figure>` : '') + (t.bars ? `<div class="sh-b">${share()}</div>` : '') + (t.rows ? `<ul class="split" style="margin:0 0 14px">${t.rows.map(([a, b]) => `<li style="grid-template-columns:1fr"><span><b>${a}</b><br>${fmt(b)}</span></li>`).join('')}</ul>` : '') + h.tourLink(t.link);

    /* ---- 一覧表 ---- */
    const list = (tbl, row) => tbl(['時代', '特徴', '買い物のようす', 'なぜ、そうなった？'], ['170px', '20%', '38%', 'auto'], ERA.map(c => row('#shop/' + c, I[c].name, I[c].color, [I[c].catch, I[c].text, I[c].why])).join('')) +
      tbl(['店', '特徴', '客の来る範囲と場所', '売る物', 'なぜ、いま'], ['170px', '18%', '23%', '19%', 'auto'], KIND.map(c => row('#shop/' + c, I[c].name, I[c].color, [I[c].catch, I[c].range + '。<br>' + I[c].where, I[c].goods, I[c].why + '<br>' + I[c].now])).join('')) +
      tbl(['産業', '2025年の割合', '中身', '覚えておくこと', '間違えやすい点'], ['170px', '20%', '20%', '28%', 'auto'], JC.map(x => row('#serv/' + x, D.jobs[x].name, D.jobs[x].color, [['JP', 'US', 'CN', 'IN', 'ET'].map(k => `${h.nm(k)} ${pc(val(x, k))}`).join('、'), D.jobs[x].text, D.jobs[x].point, D.jobs[x].trap])).join(''));

    /* ---- クイズ。shop 模型の光る店、shint 説明から店、tri 三角グラフの点 ---- */
    const YEARS = J.JP.filter(v => [1950, 1970, 1991, 2025].includes(v[0])).map(v => 'y' + v[0]), LANDS = ['JP', 'CN', 'IN', 'ET'];
    const triOf = c => c[0] === 'y' ? J.JP.find(v => v[0] === +c.slice(1)) : last(c);
    const quiz = {
      bank: () => ['shop', 'shint'].flatMap(kind => KIND.map(c => ({ kind, c, part: 'shop' }))).concat(YEARS.concat(LANDS).map(c => ({ kind: 'tri', c, part: 'shop' }))),
      opts: q => q.kind === 'tri' ? (YEARS.includes(q.c) ? YEARS : LANDS) : window.quiz.four(KIND, q.c), say: q => I[q.c].hint,
      name: q => c => q.kind === 'tri' ? (c[0] === 'y' ? c.slice(1) + '年' : h.nm(c)) : I[c].name,
      title: q => ({ shop: '色のついた店は？', shint: 'この説明に合う店は？' })[q.kind] || (q.c[0] === 'y' ? '日本の、何年の点？' : '2025年の、どの国の点？'),
      link: q => q.kind === 'tri' ? '#serv/j3/' + (q.c[0] === 'y' ? 'JP' : q.c) : '#shop/' + q.c,
      notes: q => q.kind === 'tri' ? [] : [['場所', I[q.c].where], ['売る物', I[q.c].goods + '。'], ['理由', I[q.c].why], ['いま', I[q.c].now], ['注意', I[q.c].trap]],
      why: q => { if (q.kind !== 'tri') return I[q.c].catch + '。'; const v = triOf(q.c); return `第1次産業 ${pc(v[1])}、第2次産業 ${pc(v[2])}、第3次産業 ${pc(v[3])}。`; },
      body: q => q.kind === 'tri' ? `<div class="q-tri">${fig.point(triOf(q.c))}</div>` : '<div class="q-map tw-q" id="q-shop"></div>',
      after: q => { const el = $('#q-shop'); if (!el || q.kind !== 'shop') return; const t = new Town(el, { colors: COLORS, interactive: false }); t.setScene('shop', Math.max(I[q.c].t, 2)); t.setActive([q.c]); el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2; }
    };
    return { D, I, isEra, draw, reset, strip, jobStrip, eraPanel, kindPanel, intro, jobIntro, jobPanel, jobLand, tour, list, quiz, val, pc, has: k => !!J[k] && k !== '1W', keys: () => Object.keys(J).filter(k => k !== '1W') };
  };
})();
