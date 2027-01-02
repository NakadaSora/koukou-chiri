/* 地誌のページのいちばん下の「つながりクイズ」。whole.js が置いた #quiz に出す。whole.js、sound.js、cheer.js の次に読む
 *   図      まとめの図。5つの箱（地形、気候、農業、工業か資源、人）と、矢印。矢印の言葉は、はじめは「？」で、正解すると、線が光って言葉が出る。
 *           つながる矢印が全部光った箱は、金色になる。「？」か言葉を押すと、その矢印の問題が出る
 *   問題    矢印1本に1問。中身は whole-◯◯.js の links の5つ目 { q 問い, a 答え, ng [ちがう選択肢3つ], see 答えが書いてある所（その場面の題か文の、ひと続きの文。2か所に分かれるときは配列） }。
 *           問いに知らない町が出るときは、at を足すと、問いの下に、その町を光らせた小さい地図が出る（書き方は whole.js の R.site の前）
 *           まちがえたら、その選択肢だけを消して、see の文を見せる。正解するまで、何度でも選べる
 *   説明    問題のいちばん下の行（.wh-see）を押すと、もとになる場面へとぶ。とんだ先の説明の下には、クイズへ戻る行（.wh-back）を出す。場面の題は答えの手がかりになるので、正解したあとだけ出す
 *   おわり  矢印が全部光ったら、世界地図（whole-dots.js）のその地域が光り、次の地域（whole-list.js の順で、まだ光っていない所）へ進む行を出す
 * 数えるのは、正解した問題だけ。保存するのは、この端末の localStorage の chiri-area。ページの名前ごとに [光った矢印（「01」なら地形から気候）, 全部の数]。入口の一覧と地図（region.js）も使う */
(function () {
  'use strict';
  const root = document.getElementById('quiz'), R = window.WHOLE; if (!root || !R) return;
  const { $, $$, shuffle, store, soft } = window.CHIRI, ME = document.body.dataset.unit, KEY = 'chiri-area', TOPIC = R.topics || ['地形', '気候', '農業', '工業', '人'], L = R.links, N = L.length, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const line = s => soft(s).replace(/約?\d分の(<wbr>)?\d/g, m => `<span class="rg-nb">${m.replace('<wbr>', '')}</span>`);      // 「4分の3」の途中では、折り返さない
  const say = s => s.replace(/\|/g, '<wbr>'), id = i => `${L[i][1]}${L[i][2]}`, name = s => s.replace(/\|/g, '');

  /* ==== 記録 ==== ほかの窓で解いた分も残す */
  const kept = () => { try { return JSON.parse(store.get(KEY)) || {}; } catch (e) { return {}; } }, mine = () => (kept()[ME] || [[]])[0].filter(x => L.some((_, i) => id(i) === x));
  const keep = () => { const D = kept(); D[ME] = [[...new Set([...mine(), ...[...lit].map(id)])], N]; store.set(KEY, JSON.stringify(D)); };
  const done = () => { const D = kept(); return window.REGIONS.map(r => { const [a, n] = D[r.id] || [[], 1]; return a.length >= n; }); };      // 地域ごとの、全部光ったかどうか

  let lit = new Set(L.map((_, i) => i).filter(i => mine().includes(id(i)))), cur = -1, opts = [], bad = [], ok = false, run = 0, live = false;      // lit 光った矢印 / cur いまの問題（-1 は、おわりの面） / ok いまの問題に、いま正解したか / run 1回で正解した数（続けて何問か） / live 1問でも答えたか
  const next = () => L.findIndex((_, i) => !lit.has(i));

  root.innerHTML = `<header class="kp-h"><h3>つながり<em>クイズ</em></h3><p class="kp-n"></p><p class="kp-s"></p></header>
    <div class="wh-qb"><div class="wh-d"><svg aria-hidden="true"></svg>${TOPIC.map((t, i) => `<b class="n${i}">${t}</b>`).join('')}${L.map((_, i) => `<button type="button" data-arrow="${i}"></button>`).join('')}</div><div class="wh-c"></div></div>`;
  const D = $('.wh-d', root), C = $('.wh-c', root), pills = $$('button', D), boxes = $$('b', D);

  /* ==== 図 ==== 線は、箱の位置から引く。灰色の線の上に、光った線を重ねる */
  function wires() {
    const N = boxes.map(e => ({ x: e.offsetLeft, y: e.offsetTop, w: e.offsetWidth, h: e.offsetHeight })), mid = b => [b.x + b.w / 2, b.y + b.h / 2], low = D.offsetHeight < 270, gap = low ? 3 : 6, head = low ? 7.5 : 10, svg = $('svg', D);      // 小さい図では、「？」と箱の間がせまいので、矢の先を小さくする
    svg.setAttribute('viewBox', `0 0 ${D.offsetWidth} ${D.offsetHeight}`);
    const edge = (b, q) => { const [x, y] = mid(b), dx = q[0] - x, dy = q[1] - y, k = Math.min((b.w / 2 + gap) / Math.abs(dx || 1e-6), (b.h / 2 + gap) / Math.abs(dy || 1e-6)); return [x + dx * k, y + dy * k]; }, at = p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    svg.innerHTML = L.map(([, a, b]) => { const p = edge(N[a], mid(N[b])), q = edge(N[b], mid(N[a])), t = Math.atan2(q[1] - p[1], q[0] - p[0]), h = v => at([q[0] - Math.cos(t + v) * head, q[1] - Math.sin(t + v) * head]), line = `M${at(p)}L${at(q)}`, tip = `M${h(-.6)}L${at(q)}L${h(.6)}`; return `<g><path d="${line}${tip}"/><path class="lit glow" pathLength="1" d="${line}"/><path class="lit" pathLength="1" d="${line}"/><path class="lit tip" d="${tip}"/><path class="run" pathLength="1" d="${line}"/></g>`; }).join(''); paint();
  }
  function paint() {
    const g = $$('g', D); L.forEach(([, a, b, t], i) => {
      const on = lit.has(i), cls = (on ? ' on' : '') + (i === cur ? ' now' : ''), p = pills[i], word = on ? say(t) : '？'; if (g[i]) g[i].setAttribute('class', (g[i].classList.contains('new') && on ? 'new' : '') + cls);
      p.className = `e${a}${b}${cls}${p.classList.contains('new') && on ? ' new' : ''}`; if (p.innerHTML !== word) p.innerHTML = word; p.setAttribute('aria-pressed', i === cur); p.setAttribute('aria-label', `${TOPIC[a]}から${TOPIC[b]}。${on ? name(t) : 'まだ光っていない'}`);
    });
    boxes.forEach((e, i) => e.classList.toggle('on', L.every(([, a, b], j) => (a !== i && b !== i) || lit.has(j))));
    $('.kp-n', root).innerHTML = `<b>${lit.size}</b> / ${N}`; $('.kp-s', root).textContent = lit.size < N ? '正解するたびに、矢印が1本光る。' : `${N}本の矢印が、全部光った。`;
  }

  /* ==== 問題 ==== */
  const from = (a, b) => `<p class="wh-r"><span>${TOPIC[a]}</span><i></i><span>${TOPIC[b]}</span></p>`, see = Q => [].concat(Q.see).map(s => /。$/.test(s) ? s : s + '。').join('');
  const row = (small, big, tag, attr) => `<${tag} class="ask-n"${attr}><span><small>${small}</small><b>${big}</b></span></${tag}>`;
  const shape = ([w, s, e, n]) => ((e - w) / (window.GeoMap.yOf(s) - window.GeoMap.yOf(n))).toFixed(3);      // 小さい地図の、横と縦の割合
  function card() {
    if (cur < 0) return end(); const [go, a, b, , Q] = L[cur], on = lit.has(cur), n = next(), above = `上の「${TOPIC[a]}<i></i>${TOPIC[b]}」の説明を見る`, hue = run > 1 && ok ? `<i class="q-run" style="--c:${window.CHEER.hue(run)}">${run}問連続</i>` : '';
    C.innerHTML = `<div class="ask${on ? ' ok' : ''}">${window.SOUND ? window.SOUND.button() : ''}${from(a, b)}<p class="ask-q">${line(Q.q)}</p>${Q.at ? `<canvas class="wh-m" role="img" aria-label="${R.name}の地図。${Q.at.t}は、${Q.at.sub}にある" style="aspect-ratio: ${shape(Q.at.box)}"></canvas>` : ''}
      ${on ? `<p class="ask-b good">${soft(Q.a)}</p>` : `<div class="ask-o">${opts.map((o, i) => `<button type="button" class="ask-b${bad.includes(i) ? ' bad' : ''}" data-pick="${i}"${bad.includes(i) ? ' disabled' : ''}>${soft(o)}</button>`).join('')}</div>`}
      <div aria-live="polite">${on ? `${ok ? `<p class="ask-r"><b>正解</b>${hue}</p>` : ''}<p class="wh-x">${see(Q)}</p>` : bad.length ? `<p class="ask-r">おしい。答えは、この文の中にある。</p><p class="ask-s"><mark>${see(Q)}</mark></p>` : ''}</div>
      ${on ? n < 0 ? row('戻る', '光った世界地図', 'button', ' type="button" data-end') : row('次へ', `${TOPIC[L[n][1]]}<i></i>${TOPIC[L[n][2]]}`, 'button', ` type="button" data-next aria-label="次へ。${TOPIC[L[n][1]]}から${TOPIC[L[n][2]]}"`) : ''}
      <button type="button" class="wh-see" data-see="${go}" aria-label="上の「${TOPIC[a]}から${TOPIC[b]}」の説明を見る${on ? `。${name(R.steps[go].t)}` : ''}"><span>${on ? `<small>${above}</small><b>${say(R.steps[go].t)}</b>` : `<b>${above}</b>`}</span></button></div>`; if (Q.at) R.site($('.wh-m', C), Q.at);
  }
  const open = i => { if (i !== cur || lit.has(i)) { bad = []; opts = shuffle([L[i][4].a, ...L[i][4].ng]); } cur = i; ok = false; window.CHEER.hush(); unback(); card(); paint(); };

  /* ==== 説明へとぶ、戻る ====
   * 答えたあとの自動の動きのとちゅうで押されると、Safari では次のコマで元の所へ引き戻されるので、0.25秒のあいだ、コマごとに合わせ直す（go は、何回呼んでも同じ所へ動くもの）。
   * クイズの面の高さは、正解のゆれに左右されない offsetTop で測る */
  let trip = 0, back = null, was = 0; const high = () => root.offsetTop - scrollY;      // back 戻る行 / was とぶ前の、クイズの面の高さ
  const hold = go => { const my = ++trip, t = performance.now(), f = () => { if (my !== trip) return; go(); if (performance.now() - t < 250) requestAnimationFrame(f); }; f(); };
  function unback() { if (back) { back.parentNode.classList.remove('seen'); back.remove(); back = null; } }
  function visit(k) {
    const li = $$('.wh-l > li')[k], h = $('h3', li); window.CHEER.hush(); unback(); was = high();
    back = document.createElement('button'); back.type = 'button'; back.className = 'wh-back'; back.innerHTML = '<span>クイズに戻る</span>'; li.append(back); li.classList.add('seen');
    back.onclick = () => { unback(); hold(() => { const d = high() - was; if (Math.abs(d) >= 1) scrollTo({ left: 0, top: scrollY + d, behavior: 'instant' }); }); const s = $('.wh-see', C); if (s) s.focus({ preventScroll: true }); };
    h.tabIndex = -1; h.focus({ preventScroll: true });
    /* 小さい画面で、戻る行が下に切れるときは、切れる分だけ送る。題が図の下（横に並ぶときは、上のバーの下）にかくれる手前まで */
    const f = $('.wh-f'), edge = () => li.getBoundingClientRect().left < f.getBoundingClientRect().right ? f.getBoundingClientRect().bottom : bar();
    hold(() => { R.jump(k); const d = Math.min(back.getBoundingClientRect().bottom + 12 - innerHeight, h.getBoundingClientRect().top - edge() - 12); if (d > 0) scrollBy({ top: d, behavior: 'instant' }); });
  }

  /* ==== おわりの面 ==== fresh は、いま光ったばかりか */
  function end(fresh) {
    const O = done(), me = window.REGIONS.findIndex(r => r.id === ME), turn = window.REGIONS.map((_, i) => (me + i) % O.length), to = turn.find(i => !O[i]), n = O.filter(Boolean).length;
    C.innerHTML = `<div class="ask wh-e"><p class="wh-t" tabindex="-1">${to == null ? '世界が、<wbr><em>全部光った。</em>' : soft(`${R.name}が、<em>光った。</em>`)}</p><canvas role="img" aria-label="世界地図。光った地域は、${window.REGIONS.filter((_, i) => O[i]).map(r => r.name).join('、')}"></canvas><p class="wh-n">光った地域<b>${n}</b> / ${O.length}</p>
      ${to == null ? row('戻る', '地誌の世界地図', 'a', ' href="whole.html"') : row('次へ', window.REGIONS[to].name, 'a', ` href="${window.REGIONS[to].id}.html"`)}<button type="button" class="wh-a" data-again>もう一度解く</button></div>`;
    globe($('canvas', C), O, me, fresh);
  }
  /* 点でかいた世界地図。光った地域は金色。いま光ったばかりの地域は、まん中から外へ、順に明かりがつく（fresh 秒たってから）。小さい地域でもわかるように、輪も1つ広げる */
  function globe(cv, O, me, fresh) {
    const W = 800, H = 296, z = W / 100, k = Math.min(2, devicePixelRatio || 1), P = window.WHOLE_DOTS.flatMap((s, y) => [...s].flatMap((ch, x) => ch === ' ' ? [] : [{ x: (x + .5) * z, y: (y + .5) * z, r: 'abcdefghijk'.indexOf(ch) }])), own = P.filter(p => p.r === me);
    const sheet = (w, h, k) => { const e = document.createElement('canvas'), q = e.getContext('2d'); e.width = w * k; e.height = h * k; q.scale(k, k); return [e, q]; }, mid = f => own.reduce((s, p) => s + f(p), 0) / own.length, mx = mid(p => p.x), my = mid(p => p.y), far = Math.max(1, ...own.map(p => Math.hypot(p.x - mx, p.y - my)));
    const [halo, h] = sheet(64, 64, 1), g = h.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,210,74,.55)'); g.addColorStop(1, 'rgba(255,210,74,0)'); h.fillStyle = g; h.fillRect(0, 0, 64, 64);
    const dot = (q, p, on, hot) => { if (on) { const s = z * (2.6 + 4.4 * hot); q.globalAlpha = on; q.drawImage(halo, p.x - s / 2, p.y - s / 2, s, s); } q.globalAlpha = 1; q.fillStyle = on ? hot > .5 ? '#fff' : '#ffd24a' : 'rgba(255,255,255,.2)'; q.beginPath(); q.arc(p.x, p.y, z * (.3 + .08 * on + .3 * hot), 0, 6.3); q.fill(); };
    const [map, b] = sheet(W, H, k); P.forEach(p => { if (p.r !== me) dot(b, p, O[p.r] ? 1 : 0, 0); }); cv.width = W * k; cv.height = H * k; const q = cv.getContext('2d'); q.scale(k, k);
    const draw = t => {
      q.clearRect(0, 0, W, H); q.drawImage(map, 0, 0, W, H); own.forEach(p => { const e = t - Math.hypot(p.x - mx, p.y - my) / far * .5; dot(q, p, O[me] ? Math.max(0, Math.min(1, e / .18)) : 0, O[me] ? Math.max(0, 1 - Math.abs(e - .15) / .35) : 0); });
      if (t > 0 && t < 1.3) { const e = 1 - (1 - t / 1.3) ** 3; q.globalAlpha = (1 - t / 1.3) * .9; q.strokeStyle = '#ffd24a'; q.lineWidth = 3; q.beginPath(); q.arc(mx, my, 8 + e * (far + 95), 0, 6.3); q.stroke(); q.globalAlpha = 1; }
    };
    if (!fresh || calm.matches) return draw(9); draw(0);
    setTimeout(() => { let t0 = 0; const step = t => { if (!cv.isConnected) return; t0 = t0 || t; draw((t - t0) / 1000); if (t - t0 < 1400) requestAnimationFrame(step); }; requestAnimationFrame(step); }, fresh * 1000);
  }

  /* 全部光ったときに、画面いっぱいに出す [大きい字, 下の文]。「 」の所だけで改行する。ギャルの文は、書体（gal-title.woff2）にある字だけで書く */
  const word = () => {
    const O = done(), sum = Object.values(kept()).reduce((s, x) => s + x[1], 0), gal = window.GAL && window.GAL.on; if (O.every(Boolean)) return ['世界が光った', gal ? `${O.length}の地域、 ${sum}本` : `${O.length}の地域、 ${sum}本の矢印`];
    return gal ? ['ぜんぶ光った', `${N}本、 つながった`] : ['全部光った', `${R.name}の矢印、 ${N}本`];
  };

  /* ==== 答える ==== */
  const bar = () => { const t = $('.top'); return getComputedStyle(t).position === 'sticky' ? t.offsetHeight : 0; }, roll = (y, now) => { if (Math.abs(y) > 1) scrollBy({ top: y, behavior: now || calm.matches ? 'instant' : 'smooth' }); };
  /* 図と問題を、なるべくいっしょに見せる。下にはみ出したら、はみ出した分だけ送る。上に切れていて、下にゆとりがあれば、もどす。low は、下に見せる所 */
  function view(low, now) {
    const top = bar() + 10, a = (D.getBoundingClientRect().bottom > C.getBoundingClientRect().top ? C : D).getBoundingClientRect().top - top, z = low.getBoundingClientRect().bottom + 14 - innerHeight, c = C.getBoundingClientRect().top - top;
    if (z > 0) roll(Math.min(z, Math.max(0, c)), now); else if (a < 0) roll(Math.max(a, z), now);
  }
  function pick(i, at) {
    const Q = L[cur][4], right = opts[i] === Q.a, me = cur; if (lit.has(cur) || bad.includes(i)) return; if (!live) { live = true; window.STATS.log('area_start'); }
    if (!right) { run = 0; bad.push(i); window.CHEER.hush(); card(); view($('.wh-see', C)); $('.ask-b:enabled', C).focus({ preventScroll: true }); return; }
    const r = $(`[data-pick="${i}"]`, C).getBoundingClientRect(), g = $$('g', D)[me], p = pills[me], all = lit.size + 1 === N; run = bad.length ? 0 : run + 1; lit.add(me); ok = true; keep();
    [...$$('.new', D)].forEach(e => e.classList.remove('new')); g.classList.add('new'); p.classList.add('new'); D.classList.toggle('all', all); if (all) { cur = -1; live = false; window.STATS.log('area_done'); }
    if (!all) { card(); paint(); view($('.ask-n', C)); $('.ask-n', C).focus({ preventScroll: true }); } else paint();
    window.CHEER.run(Math.max(1, run), { at: at || [r.left + r.width / 2, r.top + r.height / 2], to: p, box: root, calm: calm.matches, word: all && word() });
    /* 線が光るのは、暗い画面がもどってから。いつもどるかは、演出の強さでちがうので、その面（q-lit の --sec）から読む */
    const e = $('.q-lit'), w = e && !calm.matches ? parseFloat(e.style.getPropertyValue('--sec')) + .1 : 0; D.style.setProperty('--w', w + 's'); if (!all) return;
    end(w + .7); view($('.ask-n', C)); $('.wh-t', C).focus({ preventScroll: true });
  }
  /* 光は、押した所から出す。キーボードで答えたときは、正解の選択肢から */
  let at = null; addEventListener('pointerdown', e => { at = [e.clientX, e.clientY]; }, true); addEventListener('keydown', () => { at = null; }, true);
  root.addEventListener('click', e => {
    const b = e.target.closest('button'), d = b && !b.disabled && b.dataset; if (!d) return;
    if (d.pick != null) return pick(+d.pick, at);
    if (d.sound != null) { const on = window.SOUND.toggle(); $$('[data-sound]', root).forEach(x => x.setAttribute('aria-pressed', on)); return; }
    if (d.see != null) return visit(+d.see);
    if (d.arrow != null) { open(+d.arrow); view($('.ask', C)); }
    if (d.next != null) { open(next()); view($('.ask', C)); $('.ask-b:enabled', C).focus({ preventScroll: true }); }
    if (d.end != null) { window.CHEER.hush(); unback(); cur = -1; end(); paint(); }
    if (d.again != null) { lit = new Set(); run = 0; live = false; D.classList.remove('all'); $$('.new', D).forEach(x => x.classList.remove('new')); open(0); view($('.ask', C)); $('.ask-b', C).focus({ preventScroll: true }); }
  });

  const first = next(); if (first < 0) end(); else open(first);
  wires(); new ResizeObserver(wires).observe(D); document.fonts && document.fonts.ready.then(wires);
})();
