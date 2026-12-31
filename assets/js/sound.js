/* 単元のクイズと、都市あてゲームの、正解と結果の音。音のファイルは使わず、その場で合成する。鳴らす時間は、cheer.js の run・quiz・city と、game.js の動きに合わせてある
 * はじめは消音で、「音」のボタンを押した人だけ鳴る（授業中や電車で、急に鳴らないように）。入り切りは、どの単元でも同じものを使う（localStorage の chiri-sound）
 * iPhone では、聞いている音楽を止めず、消音モードのときは鳴らない（audioSession の ambient） */
(function () {
  'use strict';
  const { store } = window.CHIRI, KEY = 'chiri-sound', Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return;
  let on = store.get(KEY) === '1', main = null, now = null;

  /* 出口。ひびき（hall）と、音が割れないようにするおさえ（compressor）を通す */
  function desk(c) {
    const out = c.createGain(), lim = c.createDynamicsCompressor(), hall = c.createConvolver(), wet = c.createGain(), len = c.sampleRate * 1.3 | 0, ir = c.createBuffer(2, len, c.sampleRate), hiss = c.createBuffer(1, c.sampleRate, c.sampleRate);
    for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2; } const h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1;
    lim.threshold.value = -10; lim.knee.value = 8; lim.ratio.value = 8; lim.attack.value = .002; lim.release.value = .12; hall.buffer = ir; wet.gain.value = .5; out.gain.value = .5;
    out.connect(lim); hall.connect(wet); wet.connect(out); lim.connect(c.destination); return { c, out, hall, hiss };
  }
  /* 1つの音。t 出る時間、f0 から f1 の高さへ、len 長さ、v 大きさ、up 立ち上がり、wet ひびきに回す量、pan 左右 */
  function tone(d, t, f0, len, v, { f1, type = 'sine', up = .004, wet = 0, pan = 0 } = {}) {
    const o = d.c.createOscillator(), g = d.c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + len * .7);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + up); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); route(d, g, wet, pan); o.start(t); o.stop(t + len + .02);
  }
  /* 風のような音。f0 から f1 へ、通す高さを動かす */
  function wind(d, t, len, f0, f1, v, up, wet = 0) {
    const s = d.c.createBufferSource(), b = d.c.createBiquadFilter(), g = d.c.createGain(); s.buffer = d.hiss; s.loop = true; b.type = 'bandpass'; b.Q.value = .9; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + up); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b); b.connect(g); route(d, g, wet, 0); s.start(t, Math.random() * .5); s.stop(t + len + .02);
  }
  function route(d, g, wet, pan) {
    let x = g; if (pan && d.c.createStereoPanner) { x = d.c.createStereoPanner(); x.pan.value = pan; g.connect(x); } x.connect(d.dry); if (wet) { const w = d.c.createGain(); w.gain.value = wet; x.connect(w); w.connect(d.send); }
  }
  /* 鉄琴のような音 */
  const bell = (d, t, f, v, len, pan) => { tone(d, t, f, len, v, { wet: .5, pan }); tone(d, t, f * 2.002, len * .55, v * .3, { wet: .3, pan }); tone(d, t, f * 4.01, .09, v * .22, { pan }); };
  /* 高さ。レから始まる、にごらない5つの音（レ・ミ・ファ♯・ラ・シ）を下から数える。高すぎる音は、1オクターブ下げる */
  const pitch = k => { let f = 293.66 * 2 ** ((12 * Math.floor(k / 5) + [0, 2, 4, 7, 9][(k % 5 + 5) % 5]) / 12); while (f > 2500) f /= 2; return f; };

  /* 正解の音。T から先に全部ならべておく。n 何問続けて正解しているか / t 強さ（0〜1） / gold 金色の回 / back 前に間違えた問題 / hit 数字が決まるまでの秒 / end 数字がもどりはじめる秒 / side まわりではじける光の数 */
  function play(d, T, { n, t, gold, back, hit, end, side }) {
    const H = T + hit, k = Math.min(n, 15) - 1;
    /* 押した時。スマホの小さいスピーカーでも聞こえるように、高めの音も重ねる */
    tone(d, T, 190, .13, .5, { f1: 62 }); tone(d, T, 520, .05, .16, { f1: 210, type: 'triangle' }); wind(d, T, hit + .05, 420, 3600, .13 + .05 * t, hit, .25);
    /* 数字が決まる時 */
    tone(d, H, 165, .34, .62 + .25 * t, { f1: 46 }); tone(d, H, 430, .08, .24 + .1 * t, { f1: 130, type: 'triangle' }); wind(d, H, .16, 2600, 500, .2 + .14 * t, .003, .3);
    const L = n < 2 && !back ? [0, 2] : n < 5 ? [0, 2, 4] : n < 9 ? [0, 2, 4, 5] : [0, 2, 4, 5, 7]; L.forEach((s, i) => bell(d, H + i * .055, pitch(k + s), (.3 + .06 * t) * (i ? .8 : 1), .62 + .35 * t + i * .08, i % 2 ? .22 : -.22));
    for (let i = 0; i < side; i++) { const s = H + .16 + i * .13; bell(d, s, pitch(k + 7 + i), .09, .3, i % 2 ? -.6 : .6); wind(d, s, .12, 5200, 2600, .05, .003, .3); }
    if (gold) { [-5, -3, -1, 1].forEach((s, i) => tone(d, H, pitch(k % 5 + 5 + s) , 1.7, .085, { type: 'triangle', up: .05, wet: .6, pan: i % 2 ? .4 : -.4 })); for (let i = 0; i < 11; i++) bell(d, H + .2 + i * .075, pitch(k % 5 + 5 + i), .085, .5, Math.sin(i * 1.9) * .7); }
    /* 数字が札にもどる時 */
    wind(d, T + end, .3, 700, 2600, .07, .27); bell(d, T + end + .3, pitch(Math.min(k, 9) + 5), .17, .28, 0);
  }
  /* 大きく決まる時の、おなかにひびく音 */
  const boom = (d, t, v) => { tone(d, t, 180, .5, v, { f1: 40 }); tone(d, t, 460, .1, v * .42, { f1: 120, type: 'triangle' }); wind(d, t, .3, 3200, 380, v * .42, .003, .5); };
  /* 結果の音。ticks 数え上げで1つふえる秒（だんだん高くなる） / slam 決まる秒 / end 数字がもどりはじめる秒 / part 正解した割合 / all 全問正解 / pops まわりで光がはじける秒 */
  function total(d, T, { ticks, slam, end, part, all, pops }) {
    const S = T + slam, m = ticks.length, base = all ? 5 : 3; ticks.forEach((s, i) => bell(d, T + s, pitch(2 + Math.round(i * 12 / Math.max(12, m - 1))), .13 + .08 * i / m, .16, i % 2 ? .18 : -.18)); if (m) { wind(d, T, slam - .03, 260, 4200, .16 + .08 * part, slam - .06, .3); tone(d, T, 55, slam, .16, { f1: 130, type: 'triangle', up: slam * .9 }); }
    boom(d, S, .8 + .2 * part);
    [0, 2, 4, 5, 7, ...(part > .7 ? [9] : [])].forEach((s, i) => bell(d, S + i * .06, pitch(base + s), .3 * (i ? .8 : 1), 1 + part * .4, i % 2 ? .25 : -.25)); [base - 5, base - 3, base - 1].forEach((k, i) => tone(d, S, pitch(k), 1.5 + part * .6 + (all ? 1 : 0), .09, { type: 'triangle', up: .04, wet: .6, pan: [-.4, 0, .4][i] }));
    pops.forEach((s, i) => { bell(d, T + s, pitch(base + 5 + i % 7), .1, .45, i % 2 ? -.6 : .6); wind(d, T + s, .16, 5000, 1800, .07, .003, .4); }); if (all) [.5, 1].forEach((w, i) => { boom(d, S + w, .42); [0, 2, 4].forEach((s, j) => bell(d, S + w + j * .04, pitch(7 + i * 2 + s), .18, .9, [-.3, 0, .3][j])); });
    if (end) { wind(d, T + end, .3, 700, 2600, .07, .27); bell(d, T + end + .3, pitch(base + 5), .17, .4, 0); }
  }
  /* 都市あてゲームの正解。t 強さ（点が高いほど大きい） / top 満点 / at 「正」「解」「！」が落ちる秒 / end 帯が閉じて、都市が光る秒（帯を出さないときは 0） */
  function city(d, T, { t, top, at, end }) {
    const k = Math.round(t * 5), Z = T + at[at.length - 1]; if (end) { tone(d, T, 190, .13, .4, { f1: 62 }); wind(d, T, at[0], 420, 2600, .12, at[0] * .9, .25); }
    at.slice(0, -1).forEach((s, i) => { tone(d, T + s, 170, .16, .36 + .1 * i, { f1: 60 }); tone(d, T + s, 420, .06, .16, { f1: 150, type: 'triangle' }); bell(d, T + s, pitch(k + i * 2), .2, .3, i ? .2 : -.2); });
    boom(d, Z, .55 + .35 * t); [0, 2, 4, ...(t > .5 ? [5] : []), ...(top ? [7] : [])].forEach((s, i) => bell(d, Z + i * .05, pitch(k + 2 + s), .3 * (i ? .8 : 1), .7 + .4 * t, i % 2 ? .25 : -.25));
    if (top) [-3, -1, 1].forEach((s, i) => tone(d, Z, pitch(k + s), 1.5, .085, { type: 'triangle', up: .05, wet: .6, pan: [-.4, 0, .4][i] })); if (end) wind(d, T + end - .34, .4, 300, 4600, .1 + .08 * t, .36, .3);
  }
  /* 帯が閉じて、当てた都市が光る時。3つの輪が広がり（cheer.css の gm-wave）、取った点が浮かぶ */
  function nova(d, T, { t, top }) {
    const k = Math.round(t * 5) + 5; boom(d, T, .4 + .35 * t); [0, .22, .46].forEach((s, i) => { wind(d, T + s, .5, 4200, 700, (.12 + .08 * t) / (i + 1), .01, .4); bell(d, T + s, pitch(k + i * 2), .2 - i * .03, .6, [0, -.4, .4][i]); });
    [0, 2].forEach((s, i) => bell(d, T + .34 + i * .075, pitch(k + 5 + s), .17, .5, 0)); if (top) for (let i = 0; i < 9; i++) bell(d, T + .55 + i * .075, pitch(k + 2 + i), .08, .5, Math.sin(i * 1.9) * .7);
  }
  /* カードが n 枚出る時 */
  const cards = (d, T, { n }) => { for (let i = 0; i < n; i++) { const t = T + i * .085; wind(d, t, .12, 1500, 5200, .42, .02, .1); tone(d, t + .05, 700 + i * 90, .05, .2, { f1: 420, type: 'triangle' }); } };
  /* 順位の数字が回る時の、1コマ分。up は 0 から 1 へ。止まる前に、だんだん高くなる */
  const tick = (d, T, { up }) => { tone(d, T, 820 + up * 700, .05, .13 + up * .11, { f1: 520 + up * 560, type: 'triangle' }); if (up) bell(d, T, pitch(3 + Math.round(up * 8)), .04 + up * .1, .16, 0); };
  function group(d) { d.dry = d.c.createGain(); d.send = d.c.createGain(); d.dry.connect(d.out); d.send.connect(d.hall); return { dry: d.dry, send: d.send }; }

  /* 音を出せるようにする。スマホでは、押したときにしか始められない */
  function wake() {
    if (!main) { try { navigator.audioSession.type = 'ambient'; } catch (e) { /* この設定がない端末 */ } main = desk(new Ctx({ latencyHint: 'interactive' })); }
    if (main.c.state !== 'running') main.c.resume();
  }
  addEventListener('click', () => { if (on) wake(); }, true);

  window.SOUND = {
    get on() { return on; },
    /* 入り切り。入れたときは、鳴り方がわかるように1回鳴らす（ボタンを押したときでないと、スマホでは音が出せない） */
    toggle() { on = !on; store.set(KEY, on ? '1' : '0'); if (on) this.right({ n: 1, t: .15, hit: .26, end: .7, side: 0 }); else this.stop(.05); return on; },
    /* 「音」のボタン。クイズの問題の右上と、ゲームの上の段に置く。見た目は cheer.css の q-snd */
    button: () => `<button type="button" class="q-snd" data-sound aria-pressed="${on}" aria-label="音"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 7.600h3L10.400 4v12L6 12.400H3z"/><path class="w" d="M13 7.400a3.700 3.700 0 0 1 0 5.200M15.200 5a7 7 0 0 1 0 10"/><path class="m" d="M13.400 7.900l4.200 4.200M17.600 7.900l-4.200 4.200"/></svg><span>音</span></button>`,
    right(x) { this.go(play, x); },
    total(x) { this.go(total, x); },
    city(x) { this.go(city, x); },
    cards(n) { this.go(cards, { n }); },
    nova(x) { this.add(nova, x); },
    tick(up) { this.add(tick, { up }); },
    land(part) { this.add(total, { ticks: [], slam: .01, part, pops: part === 1 ? [.2, .32, .44, .56, .68, .8] : part > .7 ? [.2, .35, .5] : [] }); },      // 順位が決まった時
    go(play, x) {
      if (!on) return; this.stop(); wake(); now = group(main); play(main, main.c.currentTime + .005, x);
    },
    /* 鳴っている音に重ねる。押してから時間がたって鳴らすときに使う。音がまだ出せない端末では、あとでまとめて鳴らないように、何もしない */
    add(play, x) { if (!on || !main || main.c.state !== 'running') return; if (!now) now = group(main); play(main, main.c.currentTime + .005, x); },
    /* 次へ進んだら、ふっと消す */
    stop(s = .16) { if (!now) return; const t = main.c.currentTime; [now.dry, now.send].forEach(g => { g.gain.setValueAtTime(1, t); g.gain.linearRampToValueAtTime(0, t + s); }); now = null; },
    draw(c, L) { const d = desk(c); group(d); L.forEach(([name, T, x]) => ({ right: play, total, city, nova, cards, tick })[name](d, T, x)); }      // 確かめるとき用
  };
  document.addEventListener('visibilitychange', () => { if (main) document.hidden ? main.c.suspend() : main.c.resume(); });
})();
