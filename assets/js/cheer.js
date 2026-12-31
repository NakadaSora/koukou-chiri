/* 都市あてゲーム・ドパ地理模試・単元のクイズの結果と、都市あてゲームの正解、クイズの連続正解に出す、ひとことと演出。開くたびに、ひとこと・背景・紙ふぶきの組み合わせが変わる。
 * ひとことを直すときは SAY（ふだん）と GAL_SAY（ギャルモード）。決まりは3つ：
 *   ・どの順位でも前向きに。なぐさめや、順位が低いことにふれる文は書かない
 *   ・その人に本当にあてはまることだけを書く（どの組に入れるかは tone を見る）
 *   ・「 」（半角の空白）の所だけで改行する。{市} は、当てた都市の名前、{枚} は、引いたカードの枚数になる
 * ギャルの文は、書体に入っている字だけで書く（tools/build_gal_title.py の CHARS。ない字は別の書体になる） */
(function () {
  'use strict';
  const { $, store } = window.CHIRI, GAL = !!(window.GAL && window.GAL.on);

  /* ==== ひとこと ==== */
  const SAY = {
    first: ['今日の一番のり。', '今日の記録は、 ここから始まる。', 'まだ誰もいない頂上に、 最初に立った。'],
    top: ['今日の頂点。', '文句なしの1位。', 'この景色は、 1位だけのもの。', '今日、いちばん 世界を知っている人。', '堂々の1位。'],
    high: ['トップ3に入った。', '表彰台に乗った。', '頂上は、もう目の前。', '世界地図が 頭に入っている。', 'みごとな読み。'],
    mid: ['上位半分に入った。', '手がかりの使い方がうまい。', 'その調子。', '地理の勘がさえている。', 'まだまだ上に行ける。'],
    low: ['5都市を最後まで解ききった。', '決め手を5つ手に入れた。', '昨日より、 5都市くわしくなった。', '挑んだ人だけが強くなる。', '伸びるのは、ここから。', '次に同じ都市が出たら、 もう当てられる。', 'この5都市は、 もう味方。', '今日の1回が、 明日の1点になる。'],
    city: ['{市}を見抜いた。', '{市}がわかる人は強い。', '{市}を1回で当てたのは、 さすが。'],
    perfect: ['5都市すべて、1回で正解。', '全問正解。言うことなし。', '完璧な5都市。'],
    good: ['手がかりの使い方がうまい。', 'その調子。', '地理の勘がさえている。', '世界地図が 頭に入ってきた。', 'もう1回やれば、 もっと取れる。'],
    try: ['5都市を最後まで解ききった。', '決め手を5つ手に入れた。', '挑んだ人だけが強くなる。', '伸びるのは、ここから。', '次に同じ都市が出たら、 もう当てられる。', 'この5都市は、もう味方。'],
    /* ここから下はドパ地理模試。x100 満点、xBest 最高点を更新、xUp 前回より上、xGood 半分より多く正解、xTry そのほか */
    x100: ['満点。言うことなし。', '5問すべて正解。', '完璧な答案。', 'この大問は、もう制覇した。'],
    xBest: ['自己最高を更新した。', '過去の自分を超えた。', '積み重ねが、点になった。', '解き直しが効いている。'],
    xUp: ['前回より上がった。', '確実に伸びている。', '解き直しが効いている。'],
    xGood: ['読み取りが正確。', '地図とグラフが読めている。', 'その調子。', '満点が見えてきた。', '本番でも戦える。'],
    xTry: ['最後まで解ききった。', '間違えた所が、 次の得点源になる。', '解説を読めば、 次は取れる。', '伸びるのは、ここから。', '挑んだ人だけが強くなる。', '今日の1問が、 本番の1点になる。'],
    /* ここから下は単元のクイズ。qAll 全問正解、qCore 重要問題を全問正解、qFix 間違えた問題の解き直しで全問正解、qBest 最高記録、qGood 半分より多く正解、qTry そのほか（途中でやめたときも出るので「最後まで」とは書かない） */
    qAll: ['全問正解。言うことなし。', '一つも落とさなかった。', '完璧。', '非の打ち所がない。'],
    qCore: ['重要問題を制覇した。', 'なぜそうなるかを、 全部つかんだ。', 'この単元の柱は、 もう立った。'],
    qFix: ['間違えた所を、 全部取り返した。', '苦手が、得意に変わった。', '解き直した分だけ、 強くなった。'],
    qBest: ['自己最高を更新した。', '過去の自分を超えた。', '積み重ねが、点になった。'],
    qGood: ['その調子。', '満点が見えてきた。', '地理の勘がさえている。', 'しっかり身についている。', '本番でも戦える。'],
    qTry: ['間違えた所が、 次の得点源になる。', '解説を読めば、 次は取れる。', '伸びるのは、ここから。', '挑んだ人だけが強くなる。', '今日の1問が、 本番の1点になる。'],
    /* 都市あてゲームで正解したとき。cTop カードを引かずに満点、cHit 1回目で正解、cBack 2回目で正解 */
    cTop: ['{枚}枚で見抜いた。', '満点の正解。', 'これ以上ない正解。', '{市}を見抜いた。', '文句なしの満点。'],
    cHit: ['1回で決めた。', 'みごとな読み。', '{市}を見抜いた。', '手がかりがつながった。'],
    cBack: ['2回目で決めた。', '立て直した。', '粘りの正解。', '{市}にたどり着いた。'],
    run: ['その調子。', 'いい流れ。', '波に乗った。', '絶好調。', '勢いがついてきた。', 'ゾーンに入った。', '強すぎる。', '手がつけられない。', 'ついに二桁。', '止まらない。', '圧巻。', '敵なし。', '異次元。', '伝説。', '無敵。']      // 2問、3問、…、16問から
  };
  const GAL_SAY = {
    first: ['一番のり♡ さすがすぎ', 'きょうの1人目♡ はやっ', 'トップバッター♡ えらすぎ', 'まだだれもいない♡ ひとりじめ'],
    top: ['さいきょー♡ 天才すぎ', '1位とか♡ まぢレジェンド', 'ゆーしょー♡ おめでとー', 'てっぺん♡ とっちゃった', 'えぐい♡ 地理のカリスマ', '全世界が♡ ざわついてる', '主人公♡ まちがいない', 'つよすぎて♡ まぶしい', 'もう地理の先生♡ やって'],
    high: ['やば♡ つよすぎん？', 'メダル♡ もらっちゃった', 'てっぺん♡ 見えてるって', 'バイブス♡ ぶちあげ', 'え、まって♡ 天才なん？', 'オーラ♡ かくせてない', 'うますぎ♡ おしえて', 'トップ3♡ えぐいって'],
    mid: ['まぢいけてる♡ 推せる', 'センス♡ ありすぎ', 'いいかんじ♡ のってる', 'アガる♡ そのままいこ', 'きょうも♡ かがやいてる', 'できる子♡ わかってた', '地理力♡ もれてる', 'ノリにのってる♡'],
    low: ['5都市も回った♡ えらい', 'あそびにきた♡ もう100点', 'のびしろ♡ えぐい', 'ここから♡ 主人公ターン', 'この5都市♡ もうマブダチ', '明日のうちら♡ もっとつよい', 'さいごまで♡ やりきった天才', 'ナイスファイト♡ だいすき', '地理すきでしょ♡ バレてる', 'きのうより♡ 天才', 'レベルアップ♡ したよね', 'きょうもアガった♡ ありがと'],
    city: ['{市}♡ あてたの天才', '{市}わかるの♡ つよい', '{市}を 一発とか♡ えぐい', '{市}♡ もうジモトじゃん'],
    perfect: ['ぜんぶ一発♡ まぢ天才', 'かんぺき♡ すきがない', '5つとも一発♡ ひれふした', 'パーフェクト♡ おめでとー', 'もう地理の先生♡ やって'],
    good: ['まぢいけてる♡ 推せる', 'センス♡ ありすぎ', 'いいかんじ♡ のってる', 'アガる♡ もう1回いこ', 'できる子♡ わかってた', '地理力♡ もれてる', 'ノリにのってる♡', 'バイブス♡ ぶちあげ'],
    try: ['5都市も回った♡ えらい', 'のびしろ♡ えぐい', 'ここから♡ 主人公ターン', 'さいごまで♡ やりきった天才', 'ナイスファイト♡ だいすき', '地理すきでしょ♡ バレてる', 'レベルアップ♡ したよね', 'どんどん♡ つよくなってる', 'もう1回いっちゃう？♡'],
    x100: ['ぜんぶ正解♡ まぢ天才', 'パーフェクト♡ えぐいって', 'かんぺき♡ すきがない', 'もう先生♡ やって', '共通テスト♡ まってろ'],
    xBest: ['自分こえた♡ えぐい', 'さいこー点♡ ぶちあげ', 'レベルアップ♡ しすぎ', 'うちら♡ つよくなってる'],
    xUp: ['前より♡ あがってる', 'のびてる♡ まぢのびてる', 'ふくしゅう♡ えらすぎ'],
    xGood: ['まぢいけてる♡ 推せる', 'センス♡ ありすぎ', '地図よめるの♡ つよい', 'てっぺん♡ 見えてるって', 'いいかんじ♡ のってる', '本番も♡ よゆーじゃん'],
    xTry: ['さいごまで♡ やりきった天才', 'のびしろ♡ えぐい', '解説よんだら♡ さいきょー', 'ナイスファイト♡ だいすき', 'ここから♡ 主人公ターン', 'テストといた♡ それがえらい', 'まちがいは♡ のびるサイン'],
    qAll: ['ぜんぶ正解♡ まぢ天才', 'パーフェクト♡ えぐいって', 'かんぺき♡ すきがない', 'もう先生♡ やって'],
    qCore: ['だいじなとこ♡ ぜんぶとった', '「なぜ」が♡ ぜんぶわかる子', 'てっぺん♡ とっちゃった'],
    qFix: ['とりかえした♡ つよすぎ', 'にがて♡ もうないじゃん', 'おさらい♡ えらすぎ'],
    qBest: ['自分こえた♡ えぐい', 'レベルアップ♡ しすぎ', 'うちら♡ つよくなってる'],
    qGood: ['まぢいけてる♡ 推せる', 'センス♡ ありすぎ', 'いいかんじ♡ のってる', 'てっぺん♡ 見えてるって', '地理力♡ もれてる'],
    qTry: ['のびしろ♡ えぐい', '解説よんだら♡ さいきょー', 'ナイスファイト♡ だいすき', 'ここから♡ 主人公ターン', 'まちがいは♡ のびるサイン'],
    cTop: ['カード{枚}まい♡ えぐい', 'はやすぎ♡ まぢ天才', '{市}♡ よゆーじゃん', 'さいきょー♡ すきがない', 'もう地理の先生♡'],
    cHit: ['一発♡ つよすぎ', 'センス♡ ありすぎ', '{市}♡ 見えてた', 'アガる♡ そのままいこ'],
    cBack: ['とりかえした♡ えらい', 'ねばった♡ えらすぎ', '{市}♡ とうちゃく', 'ラストで♡ きめた'],
    run: ['いいかんじ♡', 'のってきた♡', 'アガる♡', 'ノリにのってる♡', 'やばいって♡', 'えぐい♡', 'つよすぎ♡', 'とまらない♡', 'まぢ天才♡', 'カリスマ♡', 'レジェンド♡', 'てっぺん♡', 'さいきょー♡', 'でんせつ♡', 'もう先生♡ やって']
  };
  const TALK = GAL ? GAL_SAY : SAY;

  /* 前に出したものは、なるべく出さない。全部出していたら、いちばん前に出したもの */
  const KEY = 'chiri-game-cheer'; let seen; try { seen = JSON.parse(store.get(KEY)) || {}; } catch (e) { seen = {}; }
  function pick(kind, list, keep) {
    const old = Array.isArray(seen[kind]) ? seen[kind] : [], fresh = list.filter(x => !old.includes(x)), x = fresh.length ? fresh[Math.random() * fresh.length | 0] : old.find(o => list.includes(o));
    seen[kind] = [...old.filter(o => o !== x), x].slice(-keep); store.set(KEY, JSON.stringify(seen)); return x;
  }
  /* rank は今日の順位（練習では、なし）、res は5都市の結果 */
  function tone(rank, res) {
    const hit = res.filter(r => r.hit);
    if (rank) return rank.n === 1 ? rank.all === 1 ? 'first' : 'top' : rank.n < 4 && (rank.n * 2 <= rank.all || hit.length * 2 > res.length) ? 'high' : rank.n * 2 <= rank.all ? 'mid' : 'low';
    return hit.length < res.length ? hit.length * 2 > res.length ? 'good' : 'try' : hit.every(r => !r.miss) ? 'perfect' : 'good';
  }
  const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  function say(rank, res) {
    const t = tone(rank, res), first = res.filter(r => r.hit && !r.miss).map(r => r.c.id).filter(n => !GAL || /^[ァ-ヶー]+$/.test(n)), list = [...TALK[t]];
    if (rank && res.every(r => r.hit && !r.miss)) list.push(...TALK.perfect);
    if (first.length) list.push(...TALK.city);
    return pick('say', list, 9).replace('{市}', () => first[Math.random() * first.length | 0]);
  }
  /* ドパ地理模試。p は点、full は満点、hit は正解の数、n は問題の数、top は最高点を更新したか、up は前回より上がったか */
  function mark(x) {
    const good = x.hit * 2 > x.n, list = x.p === x.full ? TALK.x100 : [...(x.top ? TALK.xBest : x.up ? TALK.xUp : []), ...(good ? TALK.xGood : x.top || x.up ? [] : TALK.xTry)];
    return pick('say', list, 9);
  }
  /* 単元のクイズ。hit は正解の数、n は解いた数、end は最後まで解いたか、core は重要問題、fix は間違えた問題の解き直し、rec は最高記録を更新したか */
  const quizTone = x => x.end && x.hit === x.n ? x.fix ? 'qFix' : x.core ? 'qCore' : 'qAll' : x.rec ? 'qBest' : x.hit * 2 > x.n ? 'qGood' : 'qTry';
  const lines = s => s.split(' ').map(x => `<span>${esc(x)}</span>`).join('');

  /* ==== 紙ふぶき。形と色は背景ごと、動きは5種類 ==== */
  const turn = (d, n) => { const p = new Path2D(); for (let i = 0; i < n; i++) p.addPath(new Path2D(d), new DOMMatrix().rotate(360 / n * i)); return p; };
  const SHAPE = {
    heart: new Path2D('M0 8.5C-7 3.5-9.5 0-9.5-3.7-9.5-6.6-7.3-8.5-4.8-8.5c2 0 3.7 1.1 4.8 3 1.1-1.9 2.8-3 4.8-3 2.5 0 4.7 1.9 4.7 4.8 0 3.7-2.5 7.2-9.5 12.2z'),
    shine: new Path2D('M0-11 1.8-1.8 11 0 1.8 1.8 0 11-1.8 1.8-11 0-1.8-1.8z'),
    star: new Path2D('M0-10 2.9-3.6 9.7-2.9 4.6 1.7 6 8.4 0 5 -6 8.4-4.6 1.7-9.7-2.9-2.9-3.6z'),
    fly: new Path2D('M0-3C2-9 8-12 11-9 13-5 9 0 3 0 8 0 9 5 6 8 3 10 1 6 0 2-1 6-3 10-6 8-9 5-8 0-3 0-9 0-13-5-11-9-8-12-2-9 0-3z'),
    flower: turn('M0 0C-6-3-5.500-11 0-11 5.500-11 6-3 0 0z', 5)
  };
  const KIT = {
    paper: { shape: [], color: ['#ffd35c', '#ff5fa2', '#4fd8ff', '#c6ff4a', '#ffffff'] },
    leo: { shape: ['heart', 'heart', 'shine'], color: ['#ff1f8f', '#ff9fd0', '#ffffff', '#ffd23f', '#d58bff'] },
    night: { shape: ['star', 'shine', 'star'], color: ['#ffd23f', '#ffffff', '#ff4fa8', '#ffe99a'] },
    cho: { shape: ['fly', 'fly', 'shine'], color: ['#a02cff', '#ff7ad1', '#ffffff', '#6fd3ff', '#d9a6ff'] },
    hana: { shape: ['flower', 'flower', 'heart'], color: ['#ff3d7f', '#ff8a3d', '#ffffff', '#ffd23f', '#ff9fd0'], eye: '#ffe14d' },
    check: { shape: ['heart'], color: ['#ff1f8f', '#ff6db5', '#ffffff', '#ffb3d9'] },
    yume: { shape: ['star', 'heart', 'shine'], color: ['#ff9fd0', '#a9e6ff', '#fff3a8', '#d5b3ff', '#ffffff'] }
  };
  const R = Math.random, MOVE = {
    /* 数字の所からはじける */
    burst: { sec: 2.4, g: 900, drag: 1.1, n: 1, born: (i, W, H, x, y) => { const a = -Math.PI / 2 + (R() - .5) * 2.6, v = 260 + R() * 520; return { x, y, u: Math.cos(a) * v, v: Math.sin(a) * v }; } },
    /* 左右の下から打ち上がる */
    side: { sec: 2.7, g: 900, drag: 1, n: 1.2, born: (i, W, H) => { const s = i % 2 ? 1 : -1; return { x: s > 0 ? 0 : W, y: H * .92, u: s * (90 + R() * W * .8), v: -520 - R() * H * .85, wait: R() * .35 }; } },
    /* 上からひらひら落ちる */
    rain: { sec: 3.6, g: 0, drag: 0, n: 1, sway: 34, born: (i, W, H) => ({ x: R() * W, y: -20, u: 0, v: H * (.36 + R() * .3), wait: R() * 1.3 }) },
    /* 花火のように、あちこちで続けて開く */
    works: { sec: 3, g: 260, drag: 1.9, n: 1.4, born: (i, W, H, x, y, spot) => { const k = i % 5, a = R() * 7, v = (.55 + R() * .45) * Math.min(420, W * .75); return { x: k ? spot[k][0] * W : x, y: k ? spot[k][1] * H : y, u: Math.cos(a) * v, v: Math.sin(a) * v, wait: k * .3 }; } },
    /* 下からふわふわ上がる */
    float: { sec: 3.8, g: 0, drag: 0, n: .9, sway: 46, born: (i, W, H) => ({ x: R() * W, y: H + 20, u: 0, v: -H * (.34 + R() * .34), wait: R() * 1.2 }) }
  };
  /* 当てた都市の所から、まわり全部へはじける。結果の画面では使わないので、MOVE には入れない */
  const NOVA = { sec: 2.6, g: 200, drag: 2.1, n: 1, born: (i, W, H, x, y) => { const a = R() * 7, v = (.25 + R() * .75) * Math.min(980, 300 + W * .5); return { x, y, u: Math.cos(a) * v, v: Math.sin(a) * v }; } };
  /* from の所から、だいたい n 枚。move は MOVE の名前か、動きそのもの。画面を押すじゃまはしない。画面が変わったら消える。run は連続正解と都市の正解。帯が消えても最後まで飛ばし、hush で消す */
  function pop(from, n, move, kit, run) {
    const M = MOVE[move] || move, K = KIT[kit], c = document.createElement('canvas'), k = Math.min(run ? 1.5 : 2, devicePixelRatio || 1), W = innerWidth, H = innerHeight, q = c.getContext('2d'), b = from.getBoundingClientRect(), spot = [0, 1, 2, 3, 4].map(i => [(i % 2 ? .12 : .58) + R() * .3, .15 + R() * .45]);
    c.className = run ? 'gm-pop run' : 'gm-pop'; c.width = W * k; c.height = H * k; q.scale(k, k); document.body.append(c);
    const P = Array.from({ length: n * M.n | 0 }, (_, i) => ({ wait: 0, ...M.born(i, W, H, b.left + b.width / 2, b.top + b.height / 2, spot), g: K.shape.length ? K.shape[i % K.shape.length] : '', r: R() * 6, s: (R() - .5) * (M.sway ? 4 : 16), w: (K.shape.length ? 7 : 5) + R() * 6, ph: R() * 6, c: K.color[i % K.color.length] }));
    const t0 = performance.now(); let last = t0;
    const step = t => {
      const dt = Math.min(.04, Math.max(0, (t - last) / 1000)), age = (t - t0) / 1000; last = t; if (age > M.sec || !(run ? c : from).isConnected) { c.remove(); return; }
      q.clearRect(0, 0, W, H); q.globalAlpha = Math.min(1, (M.sec - age) * 2);
      P.forEach(p => {
        if (age < p.wait) return; p.v += M.g * dt; if (M.drag) { p.u *= 1 - M.drag * dt; if (M.drag > 1.5) p.v *= 1 - M.drag * dt; } p.x += p.u * dt; p.y += p.v * dt; p.r += p.s * dt;
        q.save(); q.translate(p.x + (M.sway ? Math.sin(age * 2.4 + p.ph) * M.sway : 0), p.y); q.fillStyle = p.c;
        if (!p.g) { q.rotate(p.r); q.scale(1, Math.cos(p.r * 1.7)); q.fillRect(-p.w / 2, -p.w / 3, p.w, p.w * .66); }
        else if (p.g === 'fly') { q.rotate(Math.sin(age * 2 + p.ph) * .5); q.scale(p.w / 7 * (.25 + .75 * Math.abs(Math.cos(age * 9 + p.ph))), p.w / 7); q.fill(SHAPE.fly); }      // 羽ばたく
        else { q.rotate(M.sway && p.g === 'heart' ? Math.sin(p.r) * .5 : p.r); q.scale(p.w / 9, p.w / 9); q.fill(SHAPE[p.g]); if (K.eye && p.g === 'flower') { q.fillStyle = K.eye; q.beginPath(); q.arc(0, 0, 2.6, 0, 7); q.fill(); } }
        q.restore();
      });
      requestAnimationFrame(step);
    }; requestAnimationFrame(step); setTimeout(() => c.remove(), M.sec * 1000 + 1600);
  }

  /* 連続正解の帯の色。2問、3問、…、15問から */
  const RUN = ['#c6ff4a', '#7dff9a', '#5ff0d0', '#5fe3ff', '#6fc4ff', '#8fa8ff', '#b9a0ff', '#e58bff', '#ff8fd0', '#ff7f9c', '#ff9a5c', '#ffb84a', '#ffd35c', '#ffe45c'];

  let later = 0;      // 都市の正解の光を片づける予約

  /* ==== 結果に出す ==== */
  const LOOK = GAL ? ['leo', 'night', 'cho', 'hana', 'check', 'yume'] : ['ray', 'ring', 'beam'], HUE = ['', 'h2', 'h3'], LAND = ['land', 'drop', 'spin', 'jelly'];
  const CROWN = '<svg class="g-crown" viewBox="0 0 64 44" aria-hidden="true"><path d="M8 38 4 12l15 11L32 5l13 18 15-11-4 26z"/><path d="M32 34c-5-3.500-6.500-5.500-6.500-8 0-3.500 4.500-4.500 6.500-1.300 2-3.200 6.500-2.200 6.500 1.300 0 2.500-1.500 4.500-6.500 8z"/></svg>', TWINKLE = 'abcdef'.replace(/./g, '<i class="g-tw $&"></i>');
  window.CHEER = {
    /* 背景を先に決めておく。数字が回っている間も、その背景にする */
    dress(el) { const l = pick('look', LOOK, GAL ? 4 : 2); el.classList.add(l); el.dataset.look = l; if (!GAL) { const h = pick('hue', HUE, 2); if (h) el.classList.add(h); } },
    /* 順位が決まったとき。from は数字 */
    rank(el, from, rank, res, still) {
      el.classList.add(pick('land', LAND, 2)); el.insertAdjacentHTML('beforeend', GAL ? `<p class="g-say">${lines(say(rank, res))}</p>${rank.n === 1 ? CROWN : ''}${TWINKLE}` : `<p class="gm-say">${lines(say(rank, res))}</p>`);
      if (!still) pop(from, rank.n === 1 ? 150 : rank.n < 4 ? 110 : 80, pick('move', Object.keys(MOVE), 3), GAL ? el.dataset.look : 'paper');
    },
    /* ドパ地理模試の点が決まったとき。from は数字 */
    exam(el, from, x, still) { this.face(el, from, mark(x), x.p === x.full, x.top || x.up, still, true); },
    /* 単元のクイズの結果が決まったとき。from は数字、x.send は「結果を送る」を出すか */
    quiz(el, from, x, still) { this.face(el, from, pick('say', TALK[quizTone(x)], 9), x.end && x.hit === x.n, x.rec, still, x.send); },
    /* send なら、ひとことの下に「結果を送る」を出す。それまでの場所は、cheer.css の to-send と exam.css の余白で空けておく。押したときの動きは quiz.js と exam.js */
    face(el, from, word, all, up, still, send) {
      el.classList.add('on', pick('land', LAND, 2)); if (all) el.classList.add('n1');
      el.insertAdjacentHTML('beforeend', GAL ? `<p class="g-say">${lines(word)}</p>${all ? CROWN : ''}${TWINKLE}` : `<p class="gm-say">${lines(word)}</p>`); if (send) el.insertAdjacentHTML('beforeend', '<button type="button" class="btn send" data-share>結果を送る</button>');
      if (!still) pop(from, all ? 150 : up ? 110 : 80, pick('move', Object.keys(MOVE), 3), GAL ? el.dataset.look : 'paper');
    },
    /* 単元のクイズの連続正解。2問目から正解するたびに、画面を横ぎる帯を短く出す。続くほど、帯・数字・光・紙ふぶきがふえ、15問でいちばん派手になる。
     * 押すじゃまはしない。読み上げには、クイズの「◯問連続」の文字を使う。low は、次の問題がもう出ているとき（用語を書く）。問題をかくさないように、下に出す */
    run(n, low) {
      this.hush(); if (n < 2) return; const t = Math.min(1, .28 + .72 * (n - 2) / 13), el = document.createElement('div'), sec = 1.1 + t * .9, kit = GAL ? ['leo', 'check', 'hana', 'cho', 'yume', 'night'][n % 6] : 'paper', st = el.style;
      el.className = 'q-streak' + (low ? ' low' : '') + [3, 9, 15].map((m, i) => n < m ? '' : ` x${i + 1}`).join('');
      st.setProperty('--t', t.toFixed(3)); st.setProperty('--sec', sec + 's'); st.setProperty('--c', RUN[Math.min(n - 2, RUN.length - 1)]); el.setAttribute('aria-hidden', 'true');
      el.innerHTML = `<p><b>${n}</b>${GAL ? '問れんちゃん♡' : '問連続正解'}</p><small>${lines(TALK.run[Math.min(n - 2, TALK.run.length - 1)])}</small>`; document.body.append(el);
      const go = (m, move) => pop($('b', el), m, move, kit, true); go(35 + t * 75 | 0, 'burst'); go(22 + t * 65 | 0, 'side'); if (n > 3) go(20 + t * 45 | 0, 'works'); if (n > 11) go(30 + t * 40 | 0, 'rain');
      if (n > 5) { const a = 1 + t * 6; $('#quiz').animate([0, a, -a, a * .6, -a * .6, 0].map(x => ({ transform: `translate(${x}px, ${-x / 2}px)` })), 320); }      // 6問からは、画面も少しゆれる
      setTimeout(() => el.remove(), sec * 1000 + 300);
    },
    hush() { clearTimeout(later); document.querySelectorAll('.q-streak, .gm-pop.run, .gm-nova, .gm-plus').forEach(x => x.remove()); },
    /* 都市あてゲームの正解。地図の上に「正解！」の帯を出し、帯が消えると、当てた都市が光ってはじけ、取った点が浮かぶ。点が高いほど派手で、満点は金色。
     * 押すじゃまはしない。答え合わせのカードはかくさない。stage は地図、pin は当てた都市の印。x は name 都市、pt 点、max 満点、n カードの枚数、miss まちがえた数 */
    city(stage, pin, x) {
      this.hush(); const t = .1 + .9 * x.pt / x.max, top = x.pt === x.max, sec = 1.15 + t * .45, kit = GAL ? pick('kit', Object.keys(KIT).slice(1), 3) : 'paper', c = top ? '#ffd35c' : t > .7 ? '#c6ff4a' : t > .5 ? '#5fe3ff' : '#ff9acb';
      const named = !GAL || /^[ァ-ヶー]+$/.test(x.name), word = pick('hit', TALK[x.miss ? 'cBack' : top ? 'cTop' : 'cHit'].filter(s => named || !s.includes('{市}')), 3).replace('{市}', () => x.name).replace('{枚}', x.n);
      const el = document.createElement('div'), go = (from, m, move) => pop(from, m | 0, move, kit, true); el.className = 'q-streak on-map' + (top ? ' x2' : ''); el.setAttribute('aria-hidden', 'true');
      el.style.setProperty('--t', t.toFixed(3)); el.style.setProperty('--sec', sec + 's'); el.style.setProperty('--c', c);
      el.innerHTML = `<p>${[...(GAL ? '正解♡' : '正解！')].map((s, i) => `<b style="--i:${i}">${s}</b>`).join('')}</p><small>${lines(word)}</small>`; stage.append(el);
      go(el, 40 + t * 80, 'burst'); go(el, 30 + t * 70, 'side'); if (t > .7) go(el, 30 + t * 50, 'works'); if (top) go(el, 80, 'rain');
      const a = 2 + t * 7, shake = k => stage.animate([0, a, -a, a * .6, -a * .6, 0].map(v => ({ transform: `translate(${v * k}px, ${-v * k / 2}px)` })), 340); shake(1);
      /* 帯が閉じはじめたら、都市を光らせる。時間で待つと、おそい端末では帯と重なる */
      el.addEventListener('animationstart', e => {
        if (e.animationName !== 'q-out') return; const lost = pin.hidden || !pin.isConnected, high = pin.getBoundingClientRect().top - stage.getBoundingClientRect().top < 110; go(lost ? stage : pin, 50 + t * 90, NOVA); if (lost) return; shake(.7);
        pin.insertAdjacentHTML('beforeend', `<i class="gm-nova${top ? ' gold' : ''}" style="--t:${t.toFixed(3)};--c:${c}" aria-hidden="true"><i></i><i></i><i></i></i><em class="gm-plus${high ? ' dn' : ''}" style="--c:${c}" aria-hidden="true">+${x.pt.toLocaleString()}</em>`);
        later = setTimeout(() => { el.remove(); pin.querySelectorAll('.gm-nova, .gm-plus').forEach(e => e.remove()); }, 3200);
      });
    },
    /* 練習の結果。ギャルモードはいつも、ふだんは最高記録か全問正解のときだけ、紙ふぶきを出す */
    done(el, res, up, still) {
      el.insertAdjacentHTML('beforeend', GAL ? `<p class="g-say">${lines(say(null, res))}</p>${TWINKLE}` : lines(say(null, res))); if (GAL) el.classList.add('on');
      if (!still && (GAL || up || res.every(r => r.hit))) pop(el, 80, pick('move', Object.keys(MOVE), 3), GAL ? el.dataset.look : 'paper');
    },
    GAL, SAY, GAL_SAY, LOOK, MOVE, tone, quizTone      // 確かめるとき用
  };
})();
