/* サイトのキャラクター。ふだんはドパンダ、ギャルモードではチリス（ドパンダはサイトの案内役、チリスはギャルモードの案内役）。
 *   const c = CHARA.add(box)   box の中に絵を入れる。大きさは box の幅（CSS）で決まる。2つめに 'dopanda' か 'chiris' を書くと、モードに関係なく、そのキャラクターになる
 *   c.set('idle' | 'think' | 'win')  顔を変える。 c.drop(高さ, 秒, 着いたとき)  上から落ちてくる。 c.leap(深さ, 高さ, 秒, 着いたとき)  下からとび出してくる（長さは画面のピクセル）。 c.hop()  はねる。 c.look(x, y)  目を向ける（-1〜1。ドパンダだけ）
 *   c.joy()  笑ってはね、少しすると落ち着く。 c.poke()  持ちネタ。ドパンダは、目の南アメリカとアフリカが1つの大陸に集まり、はじけて金色に光る。チリスは、地球が1周して、しっぽとほほの大陸が光る
 *   c.nap(true)  止めておく。 CHARA.load()  2体の絵を先に読んでおく
 * 絵は assets/data/chara-*.js（tools/chara/site.mjs で作る）。使うほうだけを、あとから読む。読めるまでは何も出ないが、場所は CSS で取ってあるので、ほかの物は動かない。
 * 画面の外にいるときは止める。動きをへらす設定では、動かさずに顔だけを変える */
(function () {
  'use strict';
  const who = window.GAL && GAL.on ? 'chiris' : 'dopanda', NAME = { dopanda: 'ドパンダ', chiris: 'チリス' }, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const FILE = { dopanda: 'src="assets/data/chara-dopanda.js?v=cc22e64e"', chiris: 'src="assets/data/chara-chiris.js?v=12affcc7"' };      // src=" の形で書くと、tools/stamp.py が番号を付けなおす
  const ART = {}, load = k => ART[k] = ART[k] || new Promise(ok => { const s = document.createElement('script'); s.src = FILE[k].slice(5, -1); s.onload = () => ok((window.CHARA_ART || {})[k]); s.onerror = () => ok(null); document.head.append(s); });
  const lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), r1 = x => Math.round(x * 10) / 10, DEG = Math.PI / 180;
  const mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), clamp(k, 0, 1))).toString(16).padStart(2, '0')).join('');

  const KIND = {
    /* gap は目の大陸の間（-1 でくっつく、1 ではなれる）、lit は金色の光 */
    dopanda: {
      wide: 336,      // 絵のよこ幅（site.mjs の box）
      state: { idle: { gap: 0, lit: 0, tilt: 0, m: 'idle' }, think: { gap: -.7, lit: 0, tilt: -5, m: 'flat' }, win: { gap: .1, lit: 1, tilt: 0, m: 'open' } },
      put(c, v) {
        const near = clamp(-v.gap, 0, 1.08), far = clamp(v.gap, 0, 1.15), xL = lerp(94, 137, near) - far * 17, xR = lerp(224, 177, near) + far * 17, yL = lerp(141, 145, near) + far * 5, yR = lerp(139, 118, near) + far * 5;
        c.at('pL', `translate(${r1(xL)} ${r1(yL)}) rotate(${r1(lerp(10, -42, near) + far * 6)})`); c.at('pR', `translate(${r1(xR)} ${r1(yR)}) rotate(${r1(lerp(-12, 14, near) - far * 6)})`);
        c.put('land', 'fill', mix('#0f2d3c', '#ffd24a', v.lit)); c.put('w', 'stroke-width', r1(clamp(v.lit, 0, 1) * 5));
        const o = v.blink ? 0 : 1, big = (1 + v.lit * .08).toFixed(2), side = near * 5 - far * 5 - 1.5;
        c.at('eL', `translate(${r1(xL + 2)} ${r1(yL - lerp(8, 4, near))}) scale(${big} ${o || .16})`); c.at('eR', `translate(${r1(xR - 5)} ${r1(yR - 8)}) scale(${big} ${o || .16})`);
        c.at('bL', `translate(${r1(v.lx + side)} ${r1(1 + v.ly)})`); c.at('bR', `translate(${r1(v.lx - side)} ${r1(1 + v.ly)})`); c.put('bL', 'opacity', o); c.put('bR', 'opacity', o);
        const head = `rotate(${r1(v.tilt)} 160 228) translate(0 ${r1(v.hop * -.1)})`; c.at('head', head); c.at('ear', `${head} translate(0 ${r1(v.squash * 30)})`);
      },
      poke(c, set, wait, vel) { set('think', { gap: -1, tilt: 0 }); c.kick('hop', 300); c.kick('squash', 3); wait(() => { set('win'); vel.gap = 15; c.kick('hop', 420); wait(() => set('idle'), 1500); }, 620); },
    },
    /* wear はサングラス（0 は頭の上、1 は目）、glow はしっぽの渦とほほの大陸の光 */
    chiris: {
      wide: 408,
      state: { idle: { glow: 0, puff: 0, wear: 0, tilt: 0, m: 'idle' }, think: { glow: 0, puff: 0, wear: 0, tilt: -5, m: 'idle' }, win: { glow: 1, puff: .07, wear: 0, tilt: 0, m: 'open' } },
      put(c, v, t) {
        const win = c.name === 'win';
        c.at('eye', `scale(1 ${v.blink ? .12 : 1})`); c.at('head', `rotate(${r1(v.tilt + Math.sin(t * 1.3) * 1.2 + (win ? Math.sin(t * 13) * 2.5 : 0))} 160 250) translate(160 250) scale(${(1 + v.puff).toFixed(3)} ${(1 - v.puff * .4).toFixed(3)}) translate(-160 -250)`); c.at('ear', `translate(0 ${r1(v.squash * 40)})`);
        c.at('tail', `rotate(${r1(Math.sin(t * (win ? 14 : 1.9)) * (win ? 5 : 2.4))} 206,300)`); c.put('hikari', 'opacity', clamp(v.glow, 0, 1).toFixed(2));
        const k = t % 3.6; c.at('nail', `translate(0 ${r1(win ? Math.abs(Math.sin(t * 15)) * -4 : k < .6 ? Math.abs(Math.sin(k / .6 * Math.PI * 3)) * -3.5 : 0)})`);
        c.at('gura', `translate(160 ${r1(lerp(78, 158, v.wear))}) scale(${(54 / 61 * lerp(.9, 1.06, v.wear)).toFixed(3)})`);
        if (c.turn < 0) c.turn = t + 1e-6; const s = c.turn ? clamp((t - c.turn) / 1.5, 0, 1) : 1; c.put('gl', 'd', globe(c, 16 - 360 * (s < .5 ? 2 * s * s : 1 - 2 * (1 - s) * (1 - s)))); if (s === 1) c.turn = 0;
      },
      poke(c, set, wait) { set('win', { wear: 1 }); c.spin(); c.kick('puff', 1.6); c.hop(); wait(() => set('idle'), 1700); },
    },
  };
  /* チリスが持っている地球。陸地の緯度と経度を、遠くから見た地球儀の形に写す。裏がわの点は、ふちに寄せる */
  function globe(c, lon) {
    const art = c.art; lon = Math.round(lon * 10) / 10; if (c.at0 === lon) return c.d0;
    const P = art.ball = art.ball || art.land.map(a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i] * DEG, Math.sin(a[i + 1] * DEG), Math.cos(a[i + 1] * DEG)]); return o; }), l0 = lon * DEG, s0 = Math.sin(8 * DEG), c0 = Math.cos(8 * DEG); let d = '';
    for (const a of P) { let front = false, q = ''; a.forEach(([l, sl, cl], i) => { const cd = Math.cos(l - l0); let x = cl * Math.sin(l - l0), y = c0 * sl - s0 * cl * cd; if (s0 * sl + c0 * cl * cd > 0) front = true; else { const n = Math.hypot(x, y) || 1; x /= n; y /= n; } q += `${i ? 'L' : 'M'}${(x * 31).toFixed(1)} ${(-y * 31).toFixed(1)}`; }); if (front) d += q + 'Z'; }
    c.at0 = lon; return c.d0 = d;
  }

  /* ばね [かたさ, とまりやすさ]。数が小さいほど、ゆっくり大きくゆれる */
  const SPRING = { squash: [320, 11], hop: [230, 12], gap: [260, 13], lit: [200, 26], tilt: [120, 11], lx: [160, 20], ly: [160, 20] }; let no = 0;
  function add(box, kind = who) {
    const K = KIND[kind], v = { squash: 0, hop: 0, blink: 0, lx: 0, ly: 0 }, vel = {}, to = { lx: 0, ly: 0 }, parts = {}, was = {}, still = () => calm.matches;
    let svg = null, swap = [], clock = 0, since = 0, prev = 0, drawn = 0, nextBlink = 2, on = false, seen = true, rest = false, fall = null, timer = 0;
    const c = { kind, box, art: null, name: '', turn: 0, v };
    c.put = (p, a, x) => { const k = p + a; if (was[k] === x) return; was[k] = x; (parts[p] || []).forEach(e => e.setAttribute(a, x)); }; c.at = (p, x) => c.put(p, 'transform', x);
    const paint = () => { if (!svg) return; const q = v.squash + (still() ? 0 : Math.sin(clock * 2.1) * .008); c.at('all', `translate(160 328) translate(0 ${r1(-v.hop - (fall ? fall.y : 0))}) scale(${(1 + q * .7).toFixed(3)} ${(1 - q).toFixed(3)}) translate(-160 -328)`); K.put(c, v, clock); };
    const face = () => swap.forEach(e => { e.style.display = e.dataset.m === to.m ? '' : 'none'; });
    const set = (s, over) => { const first = !c.name; c.name = s; since = clock; Object.assign(to, K.state[s], over); face(); if (first || still()) { for (const k in to) if (typeof to[k] === 'number') { v[k] = to[k]; vel[k] = 0; } paint(); } }, wait = (f, ms) => { timer = setTimeout(f, ms); };
    c.set = (s, over) => { clearTimeout(timer); set(s, over); };      // 外から顔を変えたら、前の動きの続きはやめる
    c.kick = (k, p) => { if (!still()) vel[k] = (vel[k] || 0) + p; }; c.hop = (n = 320) => { c.kick('squash', 4); c.kick('hop', n); }; c.spin = () => { if (!still()) c.turn = -1; };
    c.look = (x, y) => { to.lx = x * 5; to.ly = y * 5; if (still()) { v.lx = to.lx; v.ly = to.ly; paint(); } };
    /* 高さは絵の中の長さ（体の高さが約330）。落ちているあいだは、絵がまだ読めていなくても時間だけ進む */
    c.drop = (h, sec, done) => { if (still()) { if (done) done(); return; } fall = { sec, t: 0, y: h, at: k => h * (1 - k * k), done }; paint(); };
    /* 投げ上げたときの動き。from から出て、top まで上がって、0 に着く */
    c.leap = (from, top, sec, done) => { if (still()) { if (done) done(); return; } const f = K.wide / (box.clientWidth || 100), h = from * f, m = h + 2 * top * f, g = m + Math.sqrt(m * m - h * h); fall = { sec, t: 0, y: -h, at: k => -h + (h + g) * k - g * k * k, hit: 2.4, done }; paint(); };
    c.nap = on => { rest = on; if (!on) run(); };
    c.poke = () => { clearTimeout(timer); K.poke(c, set, wait, vel); }; c.joy = (n, after) => { c.set('win'); c.hop(n); c.spin(); wait(() => set('idle', after), 1700); };
    const step = dt => { for (const k in v) { if (k === 'blink') continue; const [a, d] = SPRING[k] || [200, 14], u = vel[k] || 0; vel[k] = u + (((to[k] || 0) - v[k]) * a - u * d) * dt; v[k] += vel[k] * dt; } if (v.hop < 0) { v.hop = 0; if (vel.hop < -60) vel.squash = (vel.squash || 0) + 1.5; vel.hop = 0; } };
    const frame = now => {
      if (!box.isConnected || !seen || rest || still()) { on = false; if (still()) paint(); return; } requestAnimationFrame(frame);
      const dt = Math.min(.05, (now - prev) / 1000 || 0); prev = now; clock += dt;
      if (fall) { fall.t += dt; const k = Math.min(1, fall.t / fall.sec); fall.y = fall.at(k); if (k === 1) { const f = fall.done, hit = fall.hit || 5.5; fall = null; c.kick('squash', hit); if (f) f(); } }
      for (let i = 0; i < 4; i++) step(dt / 4);
      if (kind === 'dopanda' && c.name === 'idle') to.gap = clamp((clock - since - 8) * .04, 0, .5);      // 放っておくと、大陸が少しずつ離れていく
      nextBlink -= dt; if (nextBlink < 0) nextBlink = 2.2 + Math.random() * 3.2; v.blink = nextBlink < .13 ? 1 : 0;
      const busy = fall || c.turn || c.name !== 'idle' || Object.keys(vel).some(k => Math.abs(vel[k]) > .02); if (busy || now - drawn > 45) { drawn = now; paint(); }      // 立っているだけのときは、1秒に20回くらいで足りる
    };
    const run = () => { if (on || !svg || rest || still()) return; on = true; requestAnimationFrame(t => { prev = t; frame(t); }); };
    c.set('idle');
    load(kind).then(a => {
      if (!a) return; c.art = a; svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', a.box); svg.setAttribute('aria-hidden', 'true'); svg.style.overflow = 'visible'; svg.innerHTML = a.draw(`ch${++no}`);
      svg.querySelectorAll('[data-p]').forEach(e => (parts[e.dataset.p] = parts[e.dataset.p] || []).push(e)); swap = [...svg.querySelectorAll('[data-m]')]; face(); paint(); box.append(svg); box.classList.add('ch-in'); run();
      if (window.IntersectionObserver) new IntersectionObserver(L => { seen = L[L.length - 1].isIntersecting; if (seen) run(); }).observe(box); calm.addEventListener('change', () => { paint(); run(); });
    });
    return c;
  }
  window.CHARA = { add, who, name: NAME[who], calm, load: () => Object.keys(NAME).forEach(load) };
})();
