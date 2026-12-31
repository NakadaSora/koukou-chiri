/* 都市あてゲーム（この名前を、題名、見出し、ボタンの全部で使う）。最初に、雨温図をふくむ3枚を配る。わからなければ、あと2枚まで引き、地図に出ている候補の都市から1つを選んで答える。
 * 1回目で正解なら、カードの枚数で決まる満点。まちがえると、残りのカードが全部開いて、もう1回だけ選べる。当たれば1000点、はずれたら0点。ルールの数字と、都市ごとのカードは game-content.js
 * アドレスに ?seed=数字 を付けると、都市もカードも毎回同じになる（確かめるとき用）
 * 「今日の5都市」は、日本時間の日付から都市もカードも決めるので、全員が同じ問題になる。1日1回だけで、途中でとじても続きから。人数と順位は rank.js */
(function () {
  'use strict';
  const { $, fmt, store } = window.CHIRI, D = window.GAME, ST = window.GAME_STATS;
  const stat = $('#stat'), back = $('#home'), cards = $('#cards'), act = $('#act');
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), S = window.SOUND;
  if (S) { stat.insertAdjacentHTML('afterend', S.button()); stat.nextElementSibling.addEventListener('click', e => e.currentTarget.setAttribute('aria-pressed', S.toggle())); }
  const at = c => window.STATIONS.find(s => s.name === c.id), zero = v => String(v).replace(/\.0$/, ''), num = n => Math.round(n).toLocaleString();

  /* ==== 出題 ==== */
  const ask = new URLSearchParams(location.search), seed = ask.get('seed');
  let rand = Math.random;
  const seeded = n => () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rand() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  /* 弱いヒントから順に、強さごとに1枚。同じ種類は2枚出さない */
  function deal(c) {
    const out = [{ lv: 1, k: 'rain', link: 'climate.html#map/' + at(c).k }];
    [2, 3, 4, 5].forEach(lv => { const L = mix(c.cards.filter(x => x.lv === lv)); out.push(L.find(x => !out.some(o => o.k === x.k)) || L[0]); });
    return out;
  }
  /* 「今日の5都市」。日付は日本時間の通し番号。全部の都市を1回ずつ並べた列をつないでいき、1日に5つずつ使う。つなぎ目でも、一度出た都市は、そのあと2日は出さない。
   * 都市を足しても前の日までの問題が変わらないように、使う都市の数を日ごとに決める（D.days）。手元では ?day=番号 で別の日を試せる */
  const pinned = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && +ask.get('day'), today = () => pinned || Math.floor((Date.now() + 324e5) / 864e5);
  function dayCities(day) {
    let L = [], r = 0; const near = 3 * D.per, days = D.days || [[20815, D.cities.length]];      // 公開の途中で、前の都市のデータと組み合わさっても動くように
    days.forEach(([from, n], i) => {
      if (day < from) return;
      const next = days[i + 1], end = L.length + (Math.min(day, next ? next[0] - 1 : day) - from + 1) * D.per;
      while (L.length < end) { rand = seeded(r++ * 7919 + 11); const M = mix(D.cities.slice(0, n)), tail = L.slice(-near), head = M.filter(c => !tail.includes(c)).slice(0, near); L = L.concat(head, M.filter(c => !head.includes(c))); }
      L.length = end;
    });
    return L.slice(-D.per);
  }
  function pickCities() {
    if (seed) return mix(D.cities).slice(0, D.per);
    const hide = kept().res.length < D.per ? dayCities(today()) : []; rand = Math.random;      // 「今日の5都市」がまだなら、その答えを練習で見せない
    const last = (store.get('chiri-game-last') || '').split(','), L = mix(D.cities.filter(c => !hide.includes(c))), out = L.filter(c => !last.includes(c.id)).concat(L.filter(c => last.includes(c.id))).slice(0, D.per);      // 最近のゲームで出なかった都市を先に
    store.set('chiri-game-last', last.concat(out.map(c => c.id)).filter(Boolean).slice(-D.cities.length / 2).join(',')); return out;      // 都市の半分までおぼえる。全部おぼえると、出る組がいつも同じになる
  }

  /* ==== 候補の都市 ====
   * 正解のほかに、雨温図が似た都市を3つ、近くの都市を2つ、残りを世界から選ぶ。雨温図だけでは決まらず、ほかのカードが決め手になるようにするため。
   * スマホのどの幅（SIZES）でも、印が重ならず、名前が全部読める組み合わせだけを使う。見つからなければ、似た都市と近くの都市を1つずつへらす（MIX）。
   * 画面の大きさでは変えないので、同じ seed なら誰でも同じ候補になる */
  const ALL = window.STATIONS.filter(s => s.p), SIZES = [360, 368, 375, 384, 390, 393, 402, 412, 414, 428, 430], MIX = [[3, 2], [2, 2], [2, 1], [1, 1], [0, 0]], TRY = 150;
  const spot = (s, w) => ({ x: ((s.lon - 150 + 540) % 360) * w / 360, y: (window.GeoMap.yOf(s.lat) - window.GeoMap.yOf(83.5)) * w / 360, w: [...s.name].length * 10.5 + 10 });
  const apart = (a, b) => { const p = spot(a, 360), q = spot(b, 360); return Math.hypot(p.x - q.x, p.y - q.y) >= 17; };
  const legible = L => SIZES.every(w => window.GeoMap.tags(L.map(s => spot(s, w)), w, w * .517, true).every(Boolean));
  const unlike = (a, b) => a.t.reduce((x, t, i) => x + ((t - b.t[i]) / 3) ** 2 + ((Math.sqrt(a.p[i]) - Math.sqrt(b.p[i])) / 2) ** 2, 0);
  function choices(c, past) {
    const me = at(c), L = ALL.filter(s => s !== me && !past.includes(s.name)), by = f => L.slice().sort((a, b) => f(a) - f(b)), like = by(s => unlike(me, s)).slice(0, 12), near = by(s => gap([me.lon, me.lat], [s.lon, s.lat])).slice(0, 12); let out;
    for (const [a, b] of MIX) for (let t = 0; t < TRY; t++) {
      out = [me]; const add = (from, n) => mix(from).forEach(s => { if (n > 0 && !out.includes(s) && out.every(o => apart(o, s))) { out.push(s); n--; } });
      add(like, a); add(near, b); add(L, D.choices - out.length); out = mix(out);
      if (out.length === D.choices && legible(out)) return out;
    }
    return out;
  }

  /* ==== 得点 ==== */
  const RAD = Math.PI / 180;
  const gap = (a, b) => { const h = Math.sin((b[1] - a[1]) * RAD / 2) ** 2 + Math.cos(a[1] * RAD) * Math.cos(b[1] * RAD) * Math.sin((b[0] - a[0]) * RAD / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(h))); };
  const full = n => D.max[n - D.deal], LAST = D.deal + D.max.length - 1;      // n 枚で答えたときの満点と、カードの最大の数

  /* ==== カードの中身 ==== */
  const bars = L => `<ul class="gm-bars">${L.map(([name, v, color]) => `<li><span>${name}</span><i style="--v:${v / Math.max(...L.map(x => x[1]))};--z:${color}"></i><b>${zero(v)}%</b></li>`).join('')}</ul>`;
  function pyramid(k) {
    const p = ST[k].pyr, W = 230, H = 132, max = Math.max(...p), h = H / 21, half = W / 2 - 1, col = i => i < 3 ? '#37b98a' : i < 13 ? '#5b9df5' : '#f2a22e';
    const bar = (v, i, s) => { const w = v / max * half; return `<rect x="${(s < 0 ? W / 2 - .5 - w : W / 2 + .5).toFixed(1)}" y="${(H - (i + 1) * h + .4).toFixed(1)}" width="${w.toFixed(1)}" height="${(h - .8).toFixed(1)}" fill="${col(i)}"/>`; };
    return `<div class="gm-pyr"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="人口ピラミッド。15歳未満は${ST[k].age[0]}%、65歳以上は${ST[k].age[1]}%">${p.slice(0, 21).map((v, i) => bar(v, i, -1)).join('')}${p.slice(21).map((v, i) => bar(v, i, 1)).join('')}</svg>
      <dl><dt style="--z:#f2a22e">65歳以上</dt><dd>${zero(ST[k].age[1])}%</dd><dt style="--z:#37b98a">15歳未満</dt><dd>${zero(ST[k].age[0])}%</dd></dl></div>`;
  }
  const body = (c, x) => x.text ? `<p>${x.text}</p>` : {
    rain: () => { const s = at(c), sum = a => a.reduce((x, y) => x + y, 0); return `<dl class="gm-year"><div><dt>年平均気温</dt><dd>${(sum(s.t) / 12).toFixed(1).replace('-', '−')}℃</dd></div><div><dt>年降水量</dt><dd>${num(sum(s.p))}mm</dd></div></dl>` + window.climagraph(s, { w: 340, h: 188, secret: !G.done }); },
    pyr: () => pyramid(c.k),
    power: () => bars(Object.entries(ST[c.k].power).slice(0, 4).map(([k, v]) => [D.power[k][0], v, D.power[k][1]])),
    top: () => bars(ST[c.k].top.map(([k, v]) => [D.goods[k][0], v, D.goods[k][1]])),
    rank: () => `<ul class="gm-rank">${x.items.map(i => { const [n, v] = ST[c.k].rank[i]; return `<li><span>${D.rank[i]}</span><b>世界${n}位</b><small>${Math.round(v)}%</small></li>`; }).join('')}</ul>`
  }[x.k]();
  const link = (c, x) => x.link || (D.kinds[x.k].link || '').replace('{k}', c.k);
  const card = (c, x, i, cls) => `<article class="gm-card ${cls || ''}" data-k="${x.k}"><h3><b>${i + 1}</b>${D.kinds[x.k].name}</h3>${body(c, x)}${G.done && link(c, x) ? `<a class="gm-more" href="${link(c, x)}" target="_blank" rel="noopener">単元でくわしく見る</a>` : ''}</article>`;

  /* ==== まちがえた都市との見くらべ ====
   * a が正解、b がまちがえた都市。雨温図のちがいがいちばん大きい所を1つだけ選ぶ。文は値から作るので、都市を足しても書かなくてよい
   *   1 南半球と北半球（どちらも、暑い月と寒い月の差が6℃以上のとき）
   *   2 夏か冬の、気温か降水量。どちらとも言えないとき（1年じゅう暑い都市や、差が春か秋にいちばん大きいとき）は、気温はいちばん寒い月か暑い月、降水量は差がいちばん大きい月
   *   3 見た目が近ければ like: true。細かい数字のちがいは言わず、ほかのカードでの見分け方（clue）を出す
   * 返すもの: text 1行の文、m しるしを付ける月（0〜11。[b の月, a の月]）、L 気温（t）か降水量（p）か、w 夏か冬か（[b, a]）、up まちがえた都市のほうが大きいか */
  const hotOf = s => s.t.indexOf(Math.max(...s.t)), coldOf = s => s.t.indexOf(Math.min(...s.t)), south = s => s.lat < 0;
  /* 雨温図は似ているのに気候区分の記号がちがうとき、どこで分かれるか。k の特徴を、相手の記号 q とちがう所で1文にする */
  const trait = (k, q) => k[0] !== 'B' && q[0] === 'B' ? '' : `${k}は、${k[0] === 'B' ? q[0] === 'B' ? `${q}より降水量が${k === 'BW' ? '少ない' : '多い'}` : '一年の降水量が少ない' : k[0] !== q[0] ? `最も寒い月が−3℃より${k[0] === 'D' ? '低い' : '高い'}` : { s: '夏に雨が少ない', w: '冬に雨が少ない', f: '一年を通して雨がふる' }[k[1]]}。`;
  function differ(a, b) {
    const swing = s => s.t[hotOf(s)] - s.t[coldOf(s)], side = s => south(s) ? '南' : '北', mean = (L, M) => M.reduce((x, m) => x + L[m], 0) / M.length;
    const real = Math.min(swing(a), swing(b)) >= 6;
    if (real && side(a) !== side(b)) return { L: 't', turn: true, m: [hotOf(b), hotOf(a)], text: `${b.name}は${hotOf(b) + 1}月がいちばん暑い${side(b)}半球、${a.name}は${hotOf(a) + 1}月がいちばん暑い${side(a)}半球。` };
    const S = side(a) === '北' ? [['夏', [5, 6, 7]], ['冬', [11, 0, 1]]] : [['夏', [11, 0, 1]], ['冬', [5, 6, 7]]], seasons = real && side(a) === side(b);
    const root = s => s.p.map(Math.sqrt), T = a.t.map((t, m) => (b.t[m] - t) / 3), P = root(b).map((v, m) => (v - root(a)[m]) / 2), far = L => L.reduce((x, v, m) => Math.abs(v) > Math.abs(L[x]) ? m : x, 0);
    const t = far(T), p = far(P), rain = Math.abs(P[p]) > Math.abs(T[t]), m = rain ? p : t, big = rain ? P : T, L = rain ? 'p' : 't', up = big[m] > 0;
    const at3 = seasons && S.find(([, M]) => M.includes(m) && (mean(b[L], M) > mean(a[L], M)) === up);
    /* 見た目が近い: どの月も、気温の差が6℃まで、降水量の差が80mmまで。気候区分がちがって、夏か冬にはっきりした差があるときは入れない */
    const wide = K => Math.max(...a[K].map((v, i) => Math.abs(v - b[K][i]))), lo = Math.min(a[L][m], b[L][m]), hi = Math.max(a[L][m], b[L][m]);
    if (wide('t') <= 6 && wide('p') <= 80 && !(a.k !== b.k && at3 && (rain ? hi - lo >= 40 && hi >= lo * 3 : hi - lo >= 5))) return { like: true, m: [-1, -1], text: `${b.name}と${a.name}は、雨温図がよく似ている。${a.k === b.k ? '' : trait(b.k, a.k) + trait(a.k, b.k)}` };
    const cool = s => mean(s.t, s.t.map((x, i) => i)) < 10 ? '寒い' : 'すずしい', warm = s => mean(s.t, s.t.map((x, i) => i)) >= 20 ? '暑い' : 'あたたかい';
    if (!rain && !at3) {
      const cold = Math.abs(b.t[coldOf(b)] - a.t[coldOf(a)]) >= Math.abs(b.t[hotOf(b)] - a.t[hotOf(a)]), of = cold ? coldOf : hotOf, more = b.t[of(b)] > a.t[of(a)], all = T.every(v => more ? v > .6 : v < -.6) && Math.min(...T.map(Math.abs)) >= Math.max(...T.map(Math.abs)) * .35;      // 「一年じゅう」は、差がどの月も同じくらいのときだけ
      return { L, up: more, w: cold ? ['冬', '冬'] : ['夏', '夏'], m: [of(b), of(a)], text: all ? `${b.name}は、${a.name}より一年じゅう${more ? warm(b) : cool(b)}。` : `${b.name}は、いちばん${cold ? '寒い' : '暑い'}月の気温が、${a.name}より${more ? '高い' : '低い'}。` };
    }
    const word = rain ? `${at3 ? at3[0] : `${m + 1}月`}の降水量が${up ? '多い' : '少ない'}` : `${at3[0]}が${at3[0] === '夏' ? up ? '暑い' : 'すずしい' : up ? 'あたたかい' : '寒い'}`;
    return { L, up, w: [b, a].map(s => at3 ? at3[0] : (m > 3 && m < 10) !== south(s) ? '夏' : '冬'), m: [m, m], text: `${b.name}は、${a.name}より${word}。` };
  }
  /* そのちがいの「なぜ」。気温は、標高 → 海流や風、内陸かどうか（because）→ 緯度 の順に、差の大きさに合うものを1つ。降水量は because から。どれも合わなければ、まちがえた都市の説明を出す */
  const cityOf = s => D.cities.find(c => c.id === s.name), lat = s => `${south(s) ? '南' : '北'}緯${Math.round(Math.abs(s.lat))}度`;
  function reason(a, b, d) {
    const plain = () => [b.name, fmt(cityOf(b).why.replace(/気候\]\]/, `$&（${b.k}）`)).replace(/class="key"/g, 'class="gm-key"')], say = (s, w) => { const r = D.because.find(r => r[0].split(' ').includes(w) && r[1].split(' ').includes(s.name)); return r && ['なぜ', `${s.name}は、${south(s) ? r[2].replace('夏に', '夏（1月ごろ）に').replace('冬に', '冬（7月ごろ）に') : r[2]}`]; };      // 南半球は、月と季節を結びつけやすいように書きそえる
    if (d.turn) return ['なぜ', '北半球と南半球では、季節が逆になる。'];
    const hi = d.up ? 0 : 1, more = [b, a][hi], less = [b, a][1 - hi], w = d.w;      // more は、気温が高い（雨が多い）ほうの都市
    if (d.L === 'p') { const dry = say(less, w[1 - hi] + '乾'), wet = say(more, w[hi] + '雨'); return (less.p[d.m[1 - hi]] < 30 ? dry || wet : wet || dry) || plain(); }
    const s = w[0], gap = more.t[d.m[hi]] - less.t[d.m[1 - hi]], usual = c => s === '夏' ? 28 - .35 * Math.max(0, Math.abs(c.lat) - 20) : 25 - .95 * Math.max(0, Math.abs(c.lat) - 20);      // usual は、その緯度でふつうの気温の目安（夏と冬）
    const high = c => D.high[c.name] ? +D.high[c.name].match(/\d+/)[0] * .0065 : 0, by = usual(more) - usual(less), lift = high(less) - high(more);
    const L = [[say(more, s === '夏' ? '夏暑' : '冬暖'), more.t[d.m[hi]] - usual(more)], [say(less, s === '夏' ? '夏涼' : '冬寒'), usual(less) - less.t[d.m[1 - hi]]]].filter(x => x[0]).sort((x, y) => y[1] - x[1]);
    if (lift >= gap * .4 && lift >= by && (!L.length || lift >= L[0][1])) return ['なぜ', `${less.name}は${Math.abs(less.lat) < 20 ? '赤道に近いけれど、' : '、'}標高が${D.high[less.name]}と高いので、気温が低い。`];
    if (by >= gap * .6 || (!L.length && by >= gap * .4)) return ['なぜ', `${more.name}は${lat(more)}、${less.name}は${lat(less)}。赤道に近いほうが、太陽の熱を強く受ける。`];
    return L.length ? L[0][0] : plain();
  }
  /* 雨温図が似ているときの見分け方。まちがえたときに開いているカード（deck）から、国のちがいが数字か言葉ではっきり出るものを1つ選ぶ。なければ、まちがえた都市の決め手 */
  function clue(a, b, deck) {
    const A = cityOf(a), B = cityOf(b), p = ST[A.k], q = ST[B.k], has = k => deck.findIndex(x => x.k === k), top = (o, k) => (k === 'power' ? Object.entries(o.power) : o.top).reduce((x, y) => y[1] > x[1] ? y : x), pct = v => `${Math.round(v)}%`;
    const two = (k, T) => { const x = top(p, k), y = top(q, k); return x[0] !== y[0] && `${B.land}で最も多いのは${T[y[0]][0]}（${pct(y[1])}）、${A.land}は${T[x[0]][0]}（${pct(x[1])}）。`; };
    const words = k => { const x = deck.find(c => c.k === k), y = B.cards.find(c => c.k === k); return x && y && x.text !== y.text && /語派/.test(x.text) === /語派/.test(y.text) && /が多い。$/.test(x.text) && /が多い。$/.test(y.text) && `${B.land}は${y.text}${A.land}は${x.text}`; };
    const L = A.k === B.k ? [] : [['power', () => two('power', D.power)], ['pyr', () => Math.abs(p.age[1] - q.age[1]) >= 5 && `65歳以上の割合は、${B.land}が${pct(q.age[1])}、${A.land}が${pct(p.age[1])}。`], ['pyr', () => Math.abs(p.age[0] - q.age[0]) >= 5 && `15歳未満の割合は、${B.land}が${pct(q.age[0])}、${A.land}が${pct(p.age[0])}。`],
      ['top', () => two('top', D.goods)], ['lang', () => words('lang')], ['faith', () => words('faith')]];
    for (const [k, f] of L) { const i = has(k), t = i > 0 && f(); if (t) return ['見分け方', `${i + 1}枚目の「${D.kinds[k].name}」を見る。${t}`]; }
    return ['見分け方', `${b.name}の決め手は、「${point(B).text}」`];
  }
  /* まちがえた都市（左）と正解（右）の雨温図を並べる。月をくらべやすいように、目盛りをそろえる。くらべる月の値は、名前の下に出す（雨温図の中では、10℃くらいの差が小さく見えるため）。
   * まちがえたときは、決め手のカードがもう開いているので、決め手より上に置く（スマホで、グラフが下のボタンにかくれないように） */
  function versus(a, b, name, deck) {
    const d = differ(a, b), [head, so] = d.like ? clue(a, b, deck) : reason(a, b, d), pmax = Math.max(...a.p, ...b.p) > 400 ? 800 : 400, val = (s, m) => m < 0 ? '' : `<em class="${d.L}">${m + 1}月 ${d.L === 'p' ? `${num(s.p[m])}mm` : `${String(Math.round(s.t[m])).replace('-', '−')}℃`}</em>`;
    const fig = (s, who, m) => `<figure><figcaption><small>${who}・${s.country}</small>${s.name}<span class="v"><i>${s.k}</i>${val(s, m)}</span></figcaption>${window.climagraph(s, { w: 158, h: 144, pmax, marks: m < 0 ? [] : [m] })}</figure>`;
    return `<p class="gm-tip"><b>ちがい</b>${d.text}</p><p class="gm-so"><b>${head}</b>${so}</p><div class="gm-vs">${fig(b, name, d.m[0])}${fig(a, '正解', d.m[1])}</div>`;
  }

  /* ==== 地図 ==== */
  const stage = $('#stage'); let goBtn = null;
  const map = new window.GeoMap(stage, { center: [150, 12], around: true, four: true, slop: 10, muted: '#5d7f8e', onMarker: id => aim(id), onPick: () => { const id = hit(...at0); if (id) aim(id); }, onPlace: () => { if (goBtn) beside(); } });
  map.show('border', true);
  $('#zoom').addEventListener('click', e => { const b = e.target.closest('[data-zoom]'); if (b) +b.dataset.zoom ? map.zoomBy(+b.dataset.zoom) : map.view(null); });
  $('#layers').addEventListener('click', e => { const b = e.target.closest('[data-layer]'); if (!b) return; const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); map.show(b.dataset.layer, on); });
  const ME = '#ffffff', GOAL = '#ffd35c';
  const pins = L => { hot(null); map.setMarkers(L.map(([s, color, label]) => ({ id: s.name, lon: s.lon, lat: s.lat, label: label || s.name, color }))); };
  const mark = (id, cls) => map.markers.forEach(m => m.el.classList.toggle(cls, m.id === id));
  function aim(id) {
    if (!G || G.done || G.over) return;
    if (G.miss && G.miss.name === id) return;
    G.guess = cur().opts.find(s => s.name === id); mark(id, 'sel'); map.markers.forEach(m => m.el.setAttribute('aria-pressed', m.id === id)); drawAct();
  }
  /* 押した所（画面での位置）の都市。印も名前も、そのまわり36pxも、いちばん近い都市になる。1回目にまちがえた都市がいちばん近ければ、選ばない */
  function hit(x, y) {
    if (!G || G.done || G.over) return null; let best = 36, id = null;
    const far = b => Math.hypot(Math.max(b.left - x, 0, x - b.right), Math.max(b.top - y, 0, y - b.bottom));
    map.markers.forEach(m => { if (m.el.hidden) return; const d = Math.min(far(m.el.getBoundingClientRect()), m.el.classList.contains('quiet') ? 99 : far(m.el.firstChild.getBoundingClientRect())); if (d < best) { best = d; id = m.id; } });
    return G.miss && G.miss.name === id ? null : id;
  }
  /* マウスを近づけると、押したときに選ばれる都市が光る。印は押す操作を受けず、下の地図でまとめて受ける（game.css） */
  let at0 = [0, 0], hotId = null;
  function hot(id) { if (id === hotId) return; hotId = id; if (map.markers) mark(id, 'hot'); stage.classList.toggle('on-land', !!id); }
  stage.addEventListener('pointerup', e => { at0 = [e.clientX, e.clientY]; }, true);
  stage.addEventListener('pointermove', e => { at0 = [e.clientX, e.clientY]; if (e.pointerType !== 'touch') hot(stage.classList.contains('dragging') ? null : hit(...at0)); });
  stage.addEventListener('pointerleave', () => hot(null));
  stage.parentNode.addEventListener('dblclick', e => { if (hit(e.clientX, e.clientY)) e.stopPropagation(); }, true);      // 都市を続けて押しても、地図を拡大しない
  /* 選んだ都市のすぐ横に出す「この都市で答える」。マウスで使う広い画面だけ。スマホでは地図が小さく、ほかの都市をかくすので出さない
   * 名前の右、左、下、上と、その少しずらした所のうち、ほかの都市や地図のボタンにいちばん重ならない所に置く */
  const wide = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 761px)');
  goBtn = document.createElement('button'); goBtn.type = 'button'; goBtn.className = 'btn main gm-spot'; goBtn.textContent = 'この都市で答える'; goBtn.hidden = true; stage.after(goBtn); goBtn.addEventListener('click', () => answer());
  function beside() {
    const m = G && G.guess && !G.done && !G.over && wide.matches && map.markers.find(q => q.id === G.guess.name); goBtn.hidden = !m || !m.el || m.el.hidden; if (goBtn.hidden) return;
    const o = stage.getBoundingClientRect(), box = e => { const b = e.getBoundingClientRect(); return [b.left - o.left, b.top - o.top, b.right - o.left, b.bottom - o.top]; }, both = q => { const a = box(q.el), b = q !== m && q.el.classList.contains('quiet') ? a : box(q.el.firstChild); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]; };
    const u = both(m), w = goBtn.offsetWidth, h = goBtn.offsetHeight, cx = (u[0] + u[2]) / 2, cy = (u[1] + u[3]) / 2, gap = 8, px = at0[0] - o.left, py = at0[1] - o.top;
    const no = [...map.markers.filter(q => q !== m && q.el && !q.el.hidden).map(both), ...['#layers', '#zoom'].map(q => box($(q)))];
    const cost = ([l, t], i) => l < 4 || t < 4 || l + w > map.w - 4 || t + h > map.h - 4 ? 1e6 + i : no.reduce((a, b) => a + Math.max(0, Math.min(l + w, b[2]) - Math.max(l, b[0])) * Math.max(0, Math.min(t + h, b[3]) - Math.max(t, b[1])), i) + (px > l - 4 && px < l + w + 4 && py > t - 4 && py < t + h + 4 ? 1e5 : 0);
    const P = [[u[2] + gap, cy - h / 2], [u[0] - gap - w, cy - h / 2], ...[u[3] + gap, u[1] - gap - h].flatMap(t => [cx - w / 2, u[0], u[2] - w, u[2], u[0] - w].map(l => [Math.max(6, Math.min(map.w - w - 6, l)), t])), ...[-1, 1].flatMap(k => [[u[2] + gap, cy - h / 2 + k * 14], [u[0] - gap - w, cy - h / 2 + k * 14]])], C = P.map(cost), [l, t] = P[C.indexOf(Math.min(...C))]; goBtn.style.transform = `translate(${Math.round(l)}px, ${Math.round(t)}px)`;
  }
  wide.addEventListener('change', () => beside());
  /* 正解（L の先頭）と、まちがえた都市が全部入るように寄せる */
  function frame(L) {
    const dx = L.map(s => ((s.lon - L[0].lon + 540) % 360) - 180), la = L.map(s => s.lat), x0 = Math.min(...dx), x1 = Math.max(...dx), y0 = Math.min(...la), y1 = Math.max(...la);
    const z = .5 * Math.min(map.w / map.k0 / Math.max(8, x1 - x0), map.h / map.k0 / Math.max(8, (y1 - y0) * 1.15));
    map.view(z <= 1.05 ? null : { lon: L[0].lon + (x0 + x1) / 2, lat: (y0 + y1) / 2, zoom: Math.min(3.6, z) });
  }
  const line = (a, b) => ({ from: a, to: b, color: GOAL, w: 2.4, bend: .12 });

  /* ==== 進行 ==== */
  let G = null, box = null;
  const cur = () => G.list[G.i], total = () => G.res.reduce((a, r) => a + r.pt, 0), best = () => +(store.get('chiri-game-best5') || 0);
  function start() {
    rand = seed ? seeded(+seed || 1) : Math.random;
    G = { list: build(pickCities()), i: 0, res: [] }; window.STATS.log('game_start'); open();
  }
  const build = L => L.map((c, i) => ({ c, deck: deal(c), opts: choices(c, L.slice(0, i).map(q => q.id)) }));
  /* 「今日の5都市」の記録。答えた都市ごとの [点, カードの枚数, まちがえた数] と、途中の都市で引いた枚数と1回目のまちがい */
  function kept() {
    let d; try { d = JSON.parse(store.get('chiri-daily')); } catch (e) { }
    return d && d.day === today() ? d : { day: today(), id: [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join(''), res: [], n: D.deal, miss: '', saved: false };
  }
  const keep = o => { if (G.day) store.set('chiri-daily', JSON.stringify(Object.assign(G.day, o))); };
  function daily() {
    const day = kept(), L = dayCities(day.day); rand = seeded(day.day);
    const list = build(L); G = { day, list, i: Math.min(day.res.length, D.per - 1), res: day.res.map(([pt, n, miss], i) => ({ c: L[i], pt, hit: pt > 0, n, miss })) };
    if (!day.res.length && day.n === D.deal && !day.miss) window.STATS.log('game_start');      // 途中から開き直したときは数えない
    if (day.res.length < D.per) open(); else finish();
  }
  function open() {
    /* 1回目のまちがいを残して閉じた人の続き。日の途中でカードを直して公開すると候補も変わるので、その都市が候補にないときは、選ぶところから始める */
    const g = G.day && G.day.miss && cur().opts.find(s => s.name === G.day.miss);
    if (C) C.hush(); Object.assign(G, { n: G.day ? G.day.n : D.deal, guess: null, miss: null, done: false }); pins(cur().opts.map(s => [s, ME])); map.setFlows([]); map.view(null);
    cards.className = 'gm-cards'; cards.innerHTML = cur().deck.slice(0, G.n).map((x, i) => card(cur().c, x, i, 'new')).join(''); rewind(); drawStat(); if (g) fail(g); else drawAct(); toTop(); if (S) S.cards(G.n);
  }
  function draw() {
    if (G.done || G.miss || G.n >= LAST) return;
    cards.insertAdjacentHTML('beforeend', card(cur().c, cur().deck[G.n], G.n, 'new')); G.n++; keep({ n: G.n }); drawAct(); show(cards.lastElementChild); if (S) S.cards(1);
  }
  /* 残りのカードを全部開いて、その1枚目が見えるようにする */
  function openRest() {
    const n = G.n; G.n = LAST; G.rest = LAST - n; if (!G.rest) return;
    cards.insertAdjacentHTML('beforeend', cur().deck.slice(n).map((x, i) => card(cur().c, x, i + n, 'new')).join('')); show(cards.children[n]);
  }
  /* 新しいカードが見えるところまで、カードの列だけを動かす。ブラウザの「なめらかに動かす」は、途中で最初に戻しても残りの動きでずれるので、自分で動かす */
  let roll = 0;
  const halt = () => { cancelAnimationFrame(roll); roll = 0; }, rewind = () => { halt(); cards.scrollTo(0, 0); };
  function show(el) {
    halt(); const side = cards.scrollWidth > cards.clientWidth + 1, k = side ? 'scrollLeft' : 'scrollTop', from = cards[k], to = Math.max(0, Math.min(side ? el.offsetLeft - 14 : el.offsetTop - cards.offsetTop - 12, side ? cards.scrollWidth - cards.clientWidth : cards.scrollHeight - cards.clientHeight));
    if (calm.matches || document.hidden) { cards[k] = to; return; } const t0 = performance.now();
    const step = t => { const f = Math.max(0, Math.min(1, (t - t0) / 380)); cards[k] = from + (to - from) * (1 - (1 - f) ** 3); roll = f < 1 ? requestAnimationFrame(step) : 0; }; roll = requestAnimationFrame(step);
  }
  ['pointerdown', 'wheel', 'touchstart'].forEach(e => cards.addEventListener(e, halt, { passive: true }));      // 自分で動かしはじめたら止める
  const toTop = () => { if (scrollY > 0) scrollTo({ top: 0, behavior: 'instant' }); };
  /* その都市の決め手（5枚目のカード）。正解した人は、引かなかったカードを読まずに進みがちなので、答え合わせと結果に必ず1行で出す */
  const point = c => c.cards.find(x => x.lv === 5);
  /* 1回目のまちがい。残りのカードを開いて、もう1回だけ選べる */
  function fail(g) {
    keep({ miss: g.name }); G.miss = g; G.guess = null; mark(null, 'sel'); mark(g.name, 'out'); map.markers.forEach(m => { m.el.setAttribute('aria-pressed', false); if (m.id === g.name) m.el.setAttribute('aria-disabled', true); }); openRest(); drawAct();
  }
  function answer() {
    if (!G.guess || G.done) return;
    const { c, deck } = cur(), s = at(c), g = G.guess, hit = g === s;
    if (!hit && !G.miss) { fail(g); return; }
    const bad = [G.miss, hit ? null : g].filter(Boolean), pt = !hit ? 0 : G.miss ? D.again : full(G.n); G.done = true; G.res.push({ c, pt, hit, n: G.n, miss: bad.length }); if (G.day) keep({ res: [...G.day.res, [pt, G.n, bad.length]], n: D.deal, miss: '' });
    const all = deck.slice(0, LAST - 1).map((x, i) => card(c, x, i)), rest = all.slice(G.n), old = all.slice(0, G.n);      // まだ見ていないカードを先に。5枚目は決め手として上に出すので、並べない
    pins([[s, GOAL], ...bad.map((q, i) => [q, ME, `${i + 1}回目：${q.name}`])]); mark(s.name, 'goal'); map.setFlows(bad.map(q => line([q.lon, q.lat], [s.lon, s.lat]))); frame([s, ...bad]);
    const tip = point(c), sure = G.miss ? '2回目で正解' : `カード${G.n}枚`;
    cards.innerHTML = `<section class="gm-res"><h2>${c.id}<small>${c.land}</small></h2><p class="gm-pt${hit ? ' win' : ''}"><strong class="${hit ? 'o' : 'x'}">${hit ? '正解' : '不正解'}</strong><b id="pt">${num(pt)}</b>点${hit ? `<small>${sure}</small>` : ''}</p>
        ${bad.map((q, i) => versus(s, q, `${i + 1}回目`, deck)).join('')}<p class="gm-tip"><b>決め手</b>${tip.text}</p><p>${fmt(c.why.replace(/気候\]\]/, `$&（${s.k}）`)).replace(/class="key"/g, 'class="gm-key"')}</p>${tip.link ? `<a class="gm-more" href="${tip.link}" target="_blank" rel="noopener">決め手を単元でくわしく見る</a>` : ''}</section>`
      + (rest.length ? `<p class="gm-rest">引かなかったカード</p>${rest.join('')}<p class="gm-rest">引いたカード</p>` : '') + old.join('');
    cards.className = 'gm-cards done'; rewind(); drawStat(); drawAct(); toTop(); count($('#pt'), pt);
    if (hit && C && !document.hidden) C.city(stage, map.markers[0].el, { name: s.name, pt, max: D.max[0], n: G.n, miss: bad.length }, calm.matches);      // 正解の演出。まちがいのときは静かなまま
  }
  function count(el, to) {
    if (calm.matches || document.hidden) return; const t0 = performance.now();
    const step = t => { if (!el.isConnected) return; const f = Math.max(0, Math.min(1, (t - t0) / 700)); el.textContent = num(to * (1 - (1 - f) ** 3)); if (f < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
  }
  function next() { if (G.i + 1 < D.per) { G.i++; open(); } else { window.STATS.log('game_done'); finish(); } }
  /* ひとことと演出は cheer.js。練習の結果では、ギャルモード（party）だけ、順位と同じ大きな面に出す */
  const C = window.CHEER, party = C && C.GAL;
  function finish() {
    if (C) C.hush(); const sum = total(), was = best(), up = !G.day && sum > was; if (up && !seed) store.set('chiri-game-best5', sum); G.over = true;
    pins(G.res.map(r => [at(r.c), GOAL])); map.setFlows([]); map.view(null);
    cards.className = 'gm-cards end'; cards.innerHTML = `<section class="gm-res">${G.day && window.RANK ? '<div class="gm-place" id="place" role="status"></div>' : party && !G.day ? '<div class="gm-place g-only" id="cheer" role="status"><h3>結果</h3></div>' : ''}${party && !G.day ? '' : `<h2>${G.day ? `今日の5都市<small>${dateOf(G.day.day)}</small>` : '結果'}</h2>${C && !G.day ? '<p class="gm-cheer" id="cheer" role="status"></p>' : ''}`}<p class="gm-pt"><b id="pt">${num(sum)}</b>点<small>${num(D.max[0] * D.per)}点満点</small></p><p class="gm-km"><b>${G.res.filter(r => r.hit).length} / ${D.per}都市 正解</b>${G.day ? '次は午前0時から' : up ? was ? `最高記録。前の記録は${num(was)}点` : '最初の記録' : was ? `これまでの最高は${num(was)}点` : ''}</p>
      <ul class="gm-list">${G.res.map(r => `<li><span><b>${r.c.id}</b><small>${!r.hit ? '不正解' : r.miss ? '2回目で正解' : `<span>正解</span><span>カード${r.n}枚</span>`}</small></span><i style="--v:${r.pt / D.max[0]}"></i><b>${num(r.pt)}</b><p>${point(r.c).text}</p></li>`).join('')}</ul></section>`;
    rewind(); drawStat(); drawAct(); toTop(); count($('#pt'), sum); if (G.day) place(); else if (C) { const el = $('#cheer'); if (party) C.dress(el); C.done(el, G.res, up && was > 0, calm.matches || document.hidden); }
    if (S && !G.day && sum && !document.hidden) S.total(calm.matches ? { ticks: [], slam: .02, part: sum / D.max[0] / D.per, pops: [] } : { ticks: [.03, .07, .11, .16, .22, .29, .37, .47, .58], slam: .7, part: sum / D.max[0] / D.per, pops: [] });      // 0.7秒は、点を数え上げる時間（count）
  }
  /* 人数と順位。点数を1回だけ送ってから数える。開き直すたびに、今の順位に変わる。人数は、少ない日も1人目から出す。
   * 数えている間は数字が回り、だんだんおそくなって、自分の順位で止まる。動きをへらす設定のときは、回さずに出す */
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function place() {
    const g = G, d = g.day, el = $('#place'), pt = total(); if (!el) return;
    el.className = 'gm-place'; if (C) C.dress(el); el.innerHTML = '<h3>今日の順位</h3><p aria-hidden="true"><b>–</b><small>位</small><span>/</span><i>–</i><small>人</small></p>';
    const me = el.querySelector('b'), all = el.querySelector('i'), still = calm.matches || document.hidden, t0 = performance.now(), any = (max, not) => { let v; do v = 1 + Math.random() * max | 0; while (v === not); return num(v); };
    let turn = 0; const roll = still ? 0 : setInterval(() => { me.textContent = any(99); all.textContent = any(99); if (S && el.isConnected && turn++ % 2 === 0) S.tick(0); }, 55), slow = [60, 70, 85, 105, 135, 180, 250, 340];
    try {
      if (!d.saved) { await window.RANK.send(d.day, d.id, pt); if (G === g) keep({ saved: true }); else d.saved = true; }
      const r = g.rank = await window.RANK.place(d.day, pt); if (!still) await wait(Math.max(0, 700 - (performance.now() - t0))); clearInterval(roll); if (!el.isConnected) return;
      all.textContent = num(r.all); el.classList.toggle('long', (num(r.n) + num(r.all)).length > 6);
      if (!still) for (const [i, ms] of slow.entries()) { me.textContent = any(Math.max(9, r.all), r.n); if (S && el.isConnected) S.tick((i + 1) / slow.length); await wait(ms); }
      if (!el.isConnected) return; me.textContent = num(r.n); el.classList.add('on', 'n' + Math.min(4, r.n));
      el.querySelector('p').removeAttribute('aria-hidden');
      if (C) C.rank(el, me, r, G.res, still); if (S && pt && !document.hidden) S.land(r.n === 1 ? 1 : r.n < 4 ? .8 : .5);
    } catch (e) { clearInterval(roll); if (el.isConnected) el.innerHTML = '<h3>順位を読みこめなかった</h3><button type="button" class="btn" data-do="place">もう一度</button>'; }
  }
  cards.addEventListener('click', e => { if (e.target.closest('[data-do=place]')) place(); });
  const dateOf = day => { const d = new Date(day * 864e5); return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日`; };
  /* 答えの都市名は入れない */
  function share() {
    const r = G.rank; window.CHIRI.share(act.querySelector('[data-do=share]'), `ドパ地理　今日の5都市　${dateOf(G.day.day)}\n${G.res.map(x => !x.hit ? '🟥' : x.miss ? '🟨' : '🟩').join('')}　${num(total())}点${r ? `\n今日の順位　${num(r.n)}位 / ${num(r.all)}人` : ''}`);
  }

  /* ==== 上の段と、下のボタン ==== */
  function drawStat() {
    if (back) back.hidden = !G; askQuit(false);
    document.body.classList.toggle('gm-play', !!G && !G.over);      // 遊んでいる間だけ、スマホで上のメニューと地図のボタンをたたむ（game.css）
    stat.innerHTML = !G ? '<span>雨温図から、世界の都市をあてるゲーム</span>' : `<span class="gm-dots" role="img" aria-label="${D.per}都市中${Math.min(D.per, G.i + 1)}都市目">${G.list.map((_, i) => `<i class="${G.res[i] ? 'on' : i === G.i ? 'now' : ''}"></i>`).join('')}</span><span>${G.over ? 'おわり' : `${G.i + 1} / ${D.per}都市目`}</span><span>合計 <b>${num(total())}</b>点</span>`;
  }
  function drawAct() {
    beside();
    if (!G || G.over) {
      const d = kept(), ready = d.res.length < D.per, on = d.res.length || d.n > D.deal || d.miss, again = `<button type="button" class="btn" data-do="start">${G && !G.day ? 'もう一度練習' : '練習する'}</button>`;
      act.innerHTML = `<div>${again}${G && G.day ? '<button type="button" class="btn main" data-do="share">結果を送る</button>' : `<button type="button" class="btn main" data-do="daily">今日の5都市${ready ? on ? '<small>つづきから</small>' : '<small>1日1回</small>' : '<small>結果を見る</small>'}</button>`}</div>`; return;
    }
    if (G.done) { act.innerHTML = `<button type="button" class="btn main" data-do="next">${G.i + 1 < D.per ? '次の都市へ' : '結果を見る'}</button>`; return; }
    const go = `<button type="button" class="btn main" data-do="answer"${G.guess ? '' : ' disabled'}>${G.guess ? `${G.guess.name}<small>この都市で答える</small>` : '地図から都市を選ぶ'}</button>`;
    if (G.miss) { act.innerHTML = `<p role="status"><b class="x">不正解</b>${G.rest ? '残りのカードを全部開いた<br>' : ''}もう1回だけ選べる。当たれば<b>${num(D.again)}</b>点</p><div class="one">${go}</div>`; return; }
    act.innerHTML = `<p>いま答えると、最高<b>${num(full(G.n))}</b>点</p><div><button type="button" class="btn" data-do="draw"${G.n < LAST ? '' : ' disabled'}>${G.n < LAST ? `カードを引く<small>最高${num(full(G.n + 1))}点になる</small>` : 'カードはこれで全部'}</button>${go}</div>`;
  }
  act.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) ({ start, daily, share, draw, answer, next })[b.dataset.do](); });

  /* ==== 最初の画面 ==== */
  function home() {
    if (C) C.hush(); G = null; pins([]); map.setFlows([]); map.view(null);
    cards.className = 'gm-cards end'; cards.innerHTML = `<section class="gm-res gm-first"><h2>都市あてゲーム</h2><p>雨温図と2枚のカードを手がかりに、地図に出ている${D.choices}つの都市から、正解を1つ選ぶ。</p>
    <dl><dt>わからなければ</dt><dd>カードをあと${LAST - D.deal}枚まで引ける。引くほど、強いヒントになる。</dd>
    <dt>わかったら</dt><dd>地図の都市を押して選び、「この都市で答える」を押す。まちがえると、残りのカードが全部開いて、もう1回だけ選べる。</dd>
    <dt>得点</dt><dd>1回目で正解なら${num(D.max[0])}点。カードを引くと、${D.max.slice(1).map(num).join('点、')}点に下がる。2回目で正解なら${num(D.again)}点。</dd>
    <dt>今日の5都市</dt><dd>全員が同じ問題を、1日1回だけ解く。${window.RANK ? '遊んだ人数と順位が出る。送るのは点数だけで、名前は送らない。' : ''}</dd></dl>${best() ? `<p class="gm-km">これまでの最高は${num(best())}点</p>` : ''}</section>`;
    rewind(); drawStat(); drawAct(); toTop();
  }
  /* 上の段の「トップ」。今日の5都市は続きから始められるが、練習は途中の点が消えるので、進んでいたら、ボタンのすぐ下で先にたしかめる。
   * もう一度押す、「つづける」、ほかの所を押す、Esc のどれでも閉じる */
  function askQuit(on) { if (!back || !box) return; box.hidden = !on; back.setAttribute('aria-expanded', !!on); }
  if (back) {
    box = document.createElement('section'); box.className = 'gm-sure'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'トップへ戻るかの確認');
    box.innerHTML = '<p>この練習はここで終わり、点は残らない</p><div><button type="button" class="btn main">トップへ戻る</button><button type="button" class="btn">つづける</button></div>'; back.after(box);
    const [yes, no] = box.querySelectorAll('button'), close = () => { askQuit(false); back.focus(); };
    back.addEventListener('click', () => { if (!box.hidden) askQuit(false); else if (G.day || G.over || !(G.res.length || G.n > D.deal || G.miss)) home(); else { askQuit(true); yes.focus({ focusVisible: false }); } });
    yes.addEventListener('click', home); no.addEventListener('click', close);
    addEventListener('pointerdown', e => { if (!box.hidden && !box.contains(e.target) && !back.contains(e.target)) askQuit(false); }, true);
    addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) close(); });
  }
  if (!seed && kept().res.length >= D.per) daily(); else home();
})();
