/* 都市あてゲーム・ドパ地理模試・単元のクイズの結果と、都市あてゲームの正解、クイズの連続正解に出す、ひとことと演出。開くたびに、ひとこと・背景・紙ふぶきの組み合わせが変わる。
 * ひとことを直すときは SAY（ふだん）と GAL_SAY（ギャルモード）。決まりは3つ：
 *   ・どの順位でも前向きに。なぐさめや、順位が低いことにふれる文は書かない
 *   ・その人に本当にあてはまることだけを書く（どの組に入れるかは tone を見る）
 *   ・「 」（半角の空白）の所だけで改行する。{市} は、当てた都市の名前になる
 * ギャルの文は、書体に入っている字だけで書く（tools/build_gal_title.py の CHARS。ない字は別の書体になる） */
(function () {
  'use strict';
  const { $, store } = window.CHIRI, GAL = !!(window.GAL && window.GAL.on);

  /* ==== ひとこと ==== */
  const SAY = {
    first: ['今日の一番のり。', '今日の記録は、 ここから始まる。', 'まだ誰もいない頂上に、 最初に立った。'],
    top: ['今日の頂点。', '文句なしの1位。', 'この景色は、 1位だけのもの。', '今日、一番 世界を知っている人。', '堂々の1位。'],
    high: ['トップ3に入った。', '表彰台に乗った。', '頂上は、もう目の前。', '世界地図が 頭に入っている。', 'みごとな読み。'],
    mid: ['上位半分に入った。', '手がかりの使い方がうまい。', 'その調子。', '地理の勘がさえている。', 'まだまだ上に行ける。'],
    low: ['5都市を最後まで解き切った。', '決め手を5つ手に入れた。', '昨日より、 5都市詳しくなった。', '挑んだ人だけが強くなる。', '伸びるのは、ここから。', '次に同じ都市が出たら、 もう当てられる。', 'この5都市は、 もう味方。', '今日の1回が、 明日の1点になる。'],
    city: ['{市}を見抜いた。', '{市}が分かる人は強い。', '{市}を1回で当てたのは、 さすが。'],
    perfect: ['5都市すべて、1回で正解。', '全問正解。言うことなし。', '完璧な5都市。'],
    good: ['手がかりの使い方がうまい。', 'その調子。', '地理の勘がさえている。', '世界地図が 頭に入ってきた。', 'もう1回やれば、 もっと取れる。'],
    try: ['5都市を最後まで解き切った。', '決め手を5つ手に入れた。', '挑んだ人だけが強くなる。', '伸びるのは、ここから。', '次に同じ都市が出たら、 もう当てられる。', 'この5都市は、もう味方。'],
    /* ここから下はドパ地理模試。x100 満点、xBest 最高点を更新、xUp 前回より上、xGood 半分より多く正解、xTry そのほか */
    x100: ['満点。言うことなし。', '5問すべて正解。', '完璧な答案。', 'この大問は、もう制覇した。'],
    xBest: ['自己最高を更新した。', '過去の自分を超えた。', '積み重ねが、点になった。', '解き直しが効いている。'],
    xUp: ['前回より上がった。', '確実に伸びている。', '解き直しが効いている。'],
    xGood: ['読み取りが正確。', '地図とグラフが読めている。', 'その調子。', '満点が見えてきた。', '本番でも戦える。'],
    xTry: ['最後まで解き切った。', '間違えた所が、 次の得点源になる。', '解説を読めば、 次は取れる。', '伸びるのは、ここから。', '挑んだ人だけが強くなる。', '今日の1問が、 本番の1点になる。'],
    /* ここから下は単元のクイズ。qAll 全問正解、qCore 重要問題を全問正解、qFix 間違えた問題の解き直しで全問正解、qBest 最高記録、qGood 半分より多く正解、qTry そのほか（途中でやめたときも出るので「最後まで」とは書かない） */
    qAll: ['全問正解。言うことなし。', '一つも落とさなかった。', '完璧。', '非の打ち所がない。'],
    qCore: ['重要問題を制覇した。', 'なぜそうなるかを、 全部つかんだ。', 'この単元の柱は、 もう立った。'],
    qFix: ['間違えた所を、 全部取り返した。', '苦手が、得意に変わった。', '解き直した分だけ、 強くなった。'],
    qBest: ['自己最高を更新した。', '過去の自分を超えた。', '積み重ねが、点になった。'],
    qGood: ['その調子。', '満点が見えてきた。', '地理の勘がさえている。', 'しっかり身についている。', '本番でも戦える。'],
    qTry: ['間違えた所が、 次の得点源になる。', '解説を読めば、 次は取れる。', '伸びるのは、ここから。', '挑んだ人だけが強くなる。', '今日の1問が、 本番の1点になる。'],
    /* 都市あてゲームで正解したとき。cHit 1回目で正解、cTop そのうち満点のときに足すもの、cBack 2回目で正解 */
    cTop: ['満点の正解。', 'これ以上ない正解。', '文句なしの満点。'],
    cHit: ['1回で決めた。', 'みごとな読み。', '{市}を見抜いた。', '手がかりがつながった。'],
    cBack: ['2回目で決めた。', '立て直した。', '粘りの正解。', '{市}にたどり着いた。'],
    run: ['その調子。', 'いい流れ。', '波に乗った。', '絶好調。', '勢いが付いてきた。', 'ゾーンに入った。', '強すぎる。', '手が付けられない。', 'ついに二桁。', '止まらない。', '圧巻。', '敵なし。', '異次元。', '伝説。', '無敵。'],      // 2問、3問、…、16問から
    back: ['リベンジ成功', '前に間違えた問題が解けた。']      // 前に間違えた問題に正解したとき。1つ目は1問目の帯の大きい字、2つ目は帯の下の文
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
    cTop: ['一発とか♡ まぢ天才', '{市}♡ よゆーじゃん', 'さいきょー♡ すきがない', 'もう地理の先生♡'],
    cHit: ['一発♡ つよすぎ', 'センス♡ ありすぎ', '{市}♡ 見えてた', 'アガる♡ そのままいこ'],
    cBack: ['とりかえした♡ えらい', 'ねばった♡ えらすぎ', '{市}♡ とうちゃく', 'ラストで♡ きめた'],
    run: ['いいかんじ♡', 'のってきた♡', 'アガる♡', 'ノリにのってる♡', 'やばいって♡', 'えぐい♡', 'つよすぎ♡', 'とまらない♡', 'まぢ天才♡', 'カリスマ♡', 'レジェンド♡', 'てっぺん♡', 'さいきょー♡', 'でんせつ♡', 'もう先生♡ やって'],
    back: ['リベンジ♡', '前のまちがい♡ とりかえした']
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

  /* 画面のゆれ。els をまとめて、a の幅（ピクセル）でゆらす。都市あてゲームの正解と、クイズの正解で同じゆれ方にする */
  const quake = (els, a, ms) => els.forEach(e => e && e.animate([0, a, -a, a * .6, -a * .6, 0].map(v => ({ transform: `translate(${v}px, ${-v / 2}px)` })), ms || 340));

  /* 点でかいた世界地図。tools/build_dots.js で作った。100列37行で、陸の所だけ。もどり値は、まん中を0とした [横, 縦]（横の幅が1） */
  const DOTS = '4AAAYD8AAAAACYAP/AAAEZ//GAAAB+1Af4AP4O////7j//R0g/OA3f/////9P///njgAO//////zg///wQGAIJ/////ggAA//h4AAwf////8CAAA//vwABf/////4AAAB///gAD//////gAAAD//xAANcd///8gAAAP/+AADQv3///EAAAA//wAABg////0gAAAD/+AAA/I////IAAAAD/wAAH/////8AAAAAP1AAA///v//wAAAAAOAAAD///j78AAAAAAYIAAP/+8HHAAAAAAA8IAB///AYOAAAAAAAYAAD//yBgYgAAAAAAgAAH//wCACAAAAAAAfAAAf/AAYgAAAAAAB/AAB/wAAmAAAAAAAP8AAH+AABd8gAAAAA/+AAP4AACAYAAAAAD/+AA/wAAAAAAAAAAH/wAD/AAAAwAAAAAAf+AAP5AAAP4AAAAAAf4AA/MAAB/wAAAAAB/gAD8AAAP/gAAAAAH4AAHgAAA/+AAAAAAfgAAcAAAD34AAAAAD8AAAAAAAAHAAAAAAPAAAAAAAAAABAAAAA4AAAAAAAAAAAAAAADAAAAAAAAAABAAAAAcAAAAAAAAAAAAAAAAgAAAAAAAAAAAAAAACAA';
  let land = null;
  const world = () => land || (land = [...DOTS].flatMap((ch, i) => { const v = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'.indexOf(ch); return [0, 1, 2, 3, 4, 5].filter(b => v >> 5 - b & 1).map(b => { const k = i * 6 + b; return [(k % 100 + .5) / 100 - .5, ((k / 100 | 0) - 16) / 100]; }); }));

  /* クイズの光。暗くした画面の上の、1枚の紙にかく。世界地図の点に明かりがつき、光がはじけ、波が広がる。色は c と白だけにする
   * box 暗くした面 / to 数字（地図のまん中になる） / c 色 / rest 明かりがついたあとの明るさ / gold 金色の粉をまいて、地図をまたたかせる / plan いつ、どこで光るか。画面の大きさがわかってから呼ぶ。もどり値は
   *   on(X, Y, u) 点に明かりがつく秒。つかない点は Infinity / dust 粉が出はじめる秒
   *   F はじける光 [横, 縦, 出る秒, 数, 飛ぶ長さ, 1なら画面のスクロールについて動く] / V 広がる波 [横, 縦, 出る秒, 速さ, 太さ, 色, 同じ] / G ぼうっとした光 [横, 縦, 出る秒, 大きさ, 同じ] */
  const HIT = .26, side = t => Math.max(0, Math.floor(t * 5.2) - 1);      // side は、まわりではじける光の数
  function shine(box, to, c, rest, gold, plan) {
    const cv = document.createElement('canvas'), W = box.clientWidth, H = box.clientHeight, k = Math.min(W > 800 ? 1.25 : 2, devicePixelRatio || 1), q = cv.getContext('2d'), b = to.getBoundingClientRect(), o = box.getBoundingClientRect();
    cv.width = W * k; cv.height = H * k; q.scale(k, k); box.prepend(cv);
    const cx = W / 2, cy = b.top - o.top + b.height / 2, wide = Math.min(1080, W * 1.04), r = wide / 100 * .3, sy = scrollY;
    const { on, F, V, G, dust = 0 } = plan({ W, H, cx, cy, ox: o.left, oy: o.top, far: Math.min(300, W * .5) }), P = world().map(([u, v]) => { const X = cx + u * wide, Y = cy + v * wide; return { X, Y, on: on(X, Y, u + .5), ph: R() * 6.3, big: R() < .16 }; });
    const L = F.flatMap(([X, Y, w, n, d, tap]) => Array.from({ length: n }, (_, i) => { const a = (i + R()) / n * 6.283, z = d * (.3 + R() ** 1.6 * .9); return { X, Y, w, u: Math.cos(a) * z, v: Math.sin(a) * z, z: .8 + R() * 1.7, l: .45 + R() * .5, c: R() < .3 ? '#fff' : c, tap }; }));
    const D = gold ? Array.from({ length: 46 }, () => ({ X: R() * W, Y: H * (.1 + R() * .95), v: 20 + R() * 46, z: .7 + R() * 1.5, ph: R() * 6.3 })) : [], halo = document.createElement('canvas'), h = halo.getContext('2d'); halo.width = halo.height = 48; const g = h.createRadialGradient(24, 24, 0, 24, 24, 24); g.addColorStop(0, c); g.addColorStop(.3, c + '66'); g.addColorStop(1, c + '00'); h.fillStyle = g; h.fillRect(0, 0, 48, 48);
    const ease = (s, e) => 1 - Math.exp(-e * s), t0 = performance.now();
    const step = now => {
      const s = Math.max(0, now - t0) / 1000, dy = sy - scrollY; if (!cv.isConnected) return; q.clearRect(0, 0, W, H); q.globalCompositeOperation = 'lighter'; q.lineCap = 'round';
      /* 世界地図。明るさを10段に分けて、段ごとにまとめてかく */
      const B = Array.from({ length: 11 }, () => []); P.forEach(p => { const e = s - p.on, f = e < 0 ? .09 : rest * (1 - Math.exp(-9 * e)) * (gold ? .8 + .2 * Math.sin(s * 5 + p.ph) : 1) + Math.exp(-6 * e); B[Math.min(10, Math.ceil(f * 10))].push(p, e < 0 ? 1 : 1 + 1.1 * Math.exp(-8 * e)); if (gold && p.big && e > 0) { q.globalAlpha = .55 * Math.min(1, e * 4); const z = r * 9; q.drawImage(halo, p.X - z / 2, p.Y - z / 2, z, z); } });
      q.fillStyle = c; B.forEach((A, i) => { if (!A.length) return; q.globalAlpha = i / 10; q.beginPath(); for (let j = 0; j < A.length; j += 2) { const p = A[j], z = r * A[j + 1]; q.moveTo(p.X + z, p.Y); q.arc(p.X, p.Y, z, 0, 6.3); } q.fill(); });
      /* 波。押した所と、数字の所から */
      V.forEach(([X, Y, w, v, z, col, tap]) => { const e = s - w, f = e / .5; if (f <= 0 || f >= 1) return; q.globalAlpha = (1 - f) ** 1.5; q.lineWidth = z; q.strokeStyle = col; q.beginPath(); q.arc(X, Y + (tap ? dy : 0), 14 + v * e, 0, 6.3); q.stroke(); });
      G.forEach(([X, Y, w, z, tap]) => { const e = (s - w) / .42; if (e <= 0 || e >= 1) return; q.globalAlpha = (1 - e) ** 2 * .9; const d = z * (.55 + e * .6); q.drawImage(halo, X - d / 2, Y - d / 2 + (tap ? dy : 0), d, d); });
      L.forEach(p => { const e = s - p.w; if (e <= 0 || e >= p.l) return; const a = ease(e, 6.5), z = ease(Math.max(0, e - .045), 6.5), Y = p.Y + (p.tap ? dy : 0); q.globalAlpha = (1 - e / p.l) ** 1.2; q.lineWidth = p.z; q.strokeStyle = p.c; q.beginPath(); q.moveTo(p.X + p.u * z, Y + p.v * z + 70 * e * e); q.lineTo(p.X + p.u * a, Y + p.v * a + 78 * e * e); q.stroke(); });
      q.fillStyle = '#fff'; if (s > dust) D.forEach(p => { q.globalAlpha = Math.min(1, (s - dust) * 2) * (.35 + .65 * Math.abs(Math.sin(s * 3 + p.ph))); const z = p.z * 5; q.drawImage(halo, p.X - z, p.Y - p.v * s - z, z * 2, z * 2); q.beginPath(); q.arc(p.X, p.Y - p.v * s, p.z * .7, 0, 6.3); q.fill(); });
      requestAnimationFrame(step);
    }; requestAnimationFrame(step);
  }
  /* 結果の面のうしろに置く、動かない地図。正解した割合（part）だけ明かりがついている */
  function globe(el, part, c) {
    const cv = document.createElement('canvas'), q = cv.getContext('2d'), w = 900, h = 420; cv.width = w; cv.height = h; cv.className = 'gm-globe'; q.fillStyle = c;
    world().forEach(([u, v]) => { q.globalAlpha = u + .5 < part ? .34 : .08; q.beginPath(); q.arc(w / 2 + u * w, h / 2 + v * w, 2.7, 0, 6.3); q.fill(); }); el.prepend(cv);
  }
  /* 正解の光。押した所（x, y）から光の波が広がり、波が通った所から世界地図に明かりがつく。波が数字に届いたとき（HIT 秒）に、数字の所からも光がはじける。t 強さ（0〜1）。続くほど、まわりでも開く */
  const right = (x0, y0, c, t) => ({ W, H, cx, cy, ox, oy, far }) => {
    const x = x0 - ox, y = y0 - oy, v = Math.max(900, Math.hypot(cx - x, cy - y) / HIT), many = n => n * (.45 + t) | 0;
    return {
      on: (X, Y) => Math.max(0, Math.hypot(X - x, Y - y) - 14) / v,
      F: [[x, y, 0, many(46), far * .62, 1], [cx, cy, HIT, many(64), far * (.7 + t * .5)], ...Array.from({ length: side(t) }, (_, i) => [W * (i % 2 ? .1 + R() * .22 : .68 + R() * .22), cy + (R() - .35) * H * .34, HIT + .16 + i * .13, 34, far * .55])],
      V: [[x, y, 0, v, 2.5, c, 1], [x, y, .05, v * .55, 1.5, '#fff', 1], [cx, cy, HIT, 620, 2 + t * 3, c]], G: [[x, y, 0, 190, 1], [cx, cy, HIT, 300 + t * 200]]
    };
  };
  /* 結果の光。数え上げ（cnt 秒）のあいだに、正解した割合（part）だけ、西から東へ明かりがともる。決まる瞬間（slam 秒）に、数字の所からはじける。pops は、そのあとまわりで開く時間 */
  const total = (c, part, cnt, slam, pops) => ({ W, H, cx, cy, far }) => ({
    on: (X, Y, u) => { const o = u * .88 + R() * .12; return o < part || part === 1 ? cnt * Math.min(1, o / part) ** .75 : Infinity; }, dust: slam,
    F: [[cx, cy, slam, 50 + part * 90 | 0, far * (.8 + part * .5)], ...pops.map((w, i) => [W * (i % 2 ? .06 + R() * .34 : .6 + R() * .34), H * (part === 1 ? .08 + (i * .37 + R() * .2) % .84 : .1 + R() * .55), w, 44, far * (part === 1 ? .5 + R() * .5 : .45 + R() * .3)])],
    V: [[cx, cy, slam, 900, 3 + part * 3, c], [cx, cy, slam + .09, 520, 1.5, '#fff'], ...(part === 1 ? [[cx, cy, slam + .5, 700, 3, c], [cx, cy, slam + 1, 700, 3, c]] : [])], G: [[cx, cy, slam, 380 + part * 260]]
  });
  /* 数字を、もどる所（to）へ吸いこませる。着いたら done */
  function home(ttl, to, done) {
    const a = ttl.getBoundingClientRect(), b = to && to.getBoundingClientRect(), go = b && b.bottom > 0 && b.top < innerHeight, m = ttl.animate([{ transform: 'none', opacity: 1 }, { opacity: 1, offset: .75 }, { transform: go ? `translate(${b.left + b.width / 2 - a.left - a.width / 2}px, ${b.top + b.height / 2 - a.top - a.height / 2}px) scale(${Math.max(.1, b.width / a.width)})` : 'translateY(-60px)', opacity: 0 }], { duration: 300, easing: 'cubic-bezier(.6, 0, .85, .5)', fill: 'forwards' });
    if (go) m.onfinish = done;
  }
  const bump = (e, k) => e.animate([{ transform: `scale(${k})` }, { transform: 'scale(.94)', offset: .55 }, { transform: 'none' }], { duration: 320, easing: 'ease-out' });
  /* 金色の回かどうか。いつ来るかわからないのが楽しいので、くじで決める。前の金色から3問目までは出ず、だんだん出やすくなり、10問目には必ず出る（数えるのは正解だけ）。10問連続と15問連続は、かならず金色 */
  let since = 0;
  const lucky = n => { since++; if (n !== 10 && n !== 15 && (since < 3 || (since < 10 && R() > .1 + (since - 3) * .05))) return false; since = 0; return true; };

  /* クイズの正解の色。1〜2問、3問、…、15問から */
  const RUN = ['#c6ff4a', '#7dff9a', '#5ff0d0', '#5fe3ff', '#6fc4ff', '#8fa8ff', '#b9a0ff', '#e58bff', '#ff8fd0', '#ff7f9c', '#ff9a5c', '#ffb84a', '#ffd35c', '#ffe45c'];

  const later = [], wait = (ms, f) => { later.push(setTimeout(f, ms)); };      // 時間をずらして出す演出の予約。hush で取り消す

  /* ==== キャラクター（chara.js）。ふだんはドパンダ、ギャルモードではチリス。よい点のときは、もう1体もとび出してくる ====
   * ならびは、いつもドパンダが左、チリスが右。chara.js を読まないページ（地誌など）では出さない。見た目は cheer.css の .duo */
  const CH = window.CHARA, GOOD = .8;      // 得点の割合が、ここからなら2体
  function duo(cls) {
    const el = document.createElement('div'), pal = []; el.className = 'duo ' + cls; el.setAttribute('aria-hidden', 'true');
    const add = k => {
      const b = document.createElement('div'); b.className = 'ch ' + k; el[k === 'chiris' ? 'append' : 'prepend'](b);
      const c = CH.add(b, k); b.addEventListener('click', e => { e.stopPropagation(); c.poke(); }); pal.push(c); return c;
    };
    return { el, pal, add, both() { add(CH.who); add(CH.who === 'chiris' ? 'dopanda' : 'chiris'); return this; } };
  }
  /* 下からとび出す。deep は、かくれている深さ（ピクセル）。着いたら then */
  function leap(c, deep, then, sec = .5, top = 34) { c.box.classList.add('out'); c.leap(deep, top, sec, then); }
  /* いまの点に合う顔。よい点は持ちネタ（ドパンダは大陸、チリスはサングラスと地球）、半分より多ければ笑う、そのほかは、はねるだけ */
  const react = (c, part) => part >= GOOD ? c.poke() : part > .5 ? c.joy(300) : c.hop(220);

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
    /* 単元のクイズの結果。画面いっぱいの暗い海の上で、正解の数を数え上げ、正解した分だけ世界地図に明かりがともる。ひと呼吸おいて、数字が決まり、画面がゆれる。全問正解は金色で、花火のように光がつづく。さいごに、数字が結果の面へもどる
     * 結果の面（el）は、はじめから、できあがった形で下に出しておく。押すと、とちゅうで終わらせられる。下のボタンを、見えないまま押してしまわないように、この演出だけは押すのを受けとめる
     * num は面の中の数字、x.send は「結果を送る」を出すか、still は動かさずに出すとき、calm はそのうち音だけ鳴らすとき */
    quiz(el, num, x, still, calm) {
      this.hush(); const word = pick('say', TALK[quizTone(x)], 9), part = x.hit / x.n, all = x.end && part === 1, c = all ? '#ffd35c' : GAL ? '#ff5fb0' : part > .7 ? '#c6ff4a' : part > .4 ? '#5fe3ff' : '#ff9acb';
      if (GAL) this.dress(el); else { el.classList.add('globe'); el.style.setProperty('--c', c); globe(el, part, c); } this.face(el, num, word, all, x.rec, true, x.send); const two = x.end && part >= GOOD, foot = CH ? this.foot(el, two, part) : null;
      const cnt = .45 + Math.min(x.hit, 20) * .065, slam = cnt + .24, end = slam + 1 + part * .5 + (all ? 1.3 : 0) + (CH ? two ? .6 : .35 : 0), pops = Array.from({ length: all ? 24 : Math.floor(part * 7) }, (_, i) => slam + .18 + i * (all ? .08 : .12)), tick = i => cnt * (i / x.hit) ** .75;
      if (!x.hit || (still && !calm)) return; if (window.SOUND) window.SOUND.total({ ticks: calm ? [] : Array.from({ length: x.hit }, (_, i) => tick(i + 1)), slam: calm ? .02 : slam, end: calm ? 0 : end, part, all, pops: calm ? [] : pops.filter((p, i) => !all || i % 2 === 0) }); if (still) return;
      const st = document.createElement('div'); st.className = 'q-lit fin' + (all ? ' gold' : ''); st.setAttribute('aria-hidden', 'true'); Object.entries({ '--t': part.toFixed(3), '--sec': end + 's', '--hit': slam + 's', '--c': c, '--x': '50%', '--y': '40%' }).forEach(([k, v]) => st.style.setProperty(k, v));
      st.innerHTML = `<div><b>0</b><span>/ ${x.n}問正解</span><small>${lines(word)}</small></div>`; document.body.append(st);
      const ttl = st.firstChild, b = $('b', ttl), parts = [$('.top'), st]; b.style.minWidth = `${String(x.hit).length * .62}em`; shine(st, b, c, all ? .85 : .55, all, total(c, part, cnt, slam, pops));
      for (let i = 1; i <= x.hit; i++) wait(tick(i) * 1000, () => { b.textContent = i; b.animate([{ transform: 'scale(1.09)' }, { transform: 'none' }], 90); });
      wait(slam * 1000 - 60, () => { b.classList.add('done'); b.animate([{ transform: 'scale(2.2)', opacity: .2 }, { transform: 'scale(.86)', opacity: 1, offset: .2 }, { transform: 'scale(1.12)', offset: .46 }, { transform: 'scale(.985)', offset: .72 }, { transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.2, .8, .3, 1)' }); });
      wait(slam * 1000 + 40, () => { quake(parts, 6 + part * 8, 400); if (GAL) pop(b, 60 + part * 80 | 0, 'burst', el.dataset.look, true); }); if (all) [.5, 1].forEach(w => wait((slam + w) * 1000, () => quake(parts, 6, 300)));
      /* 数字が決まったゆれで、キャラクターが下からとび出す。全問正解では、着くたびに画面がゆれる。さいごは、数字といっしょに結果の面へとびうつる */
      const D = CH ? duo('fin') : null; if (D) {
        if (two) D.both(); else D.add(CH.who); st.append(D.el); const H = st.clientHeight, W = innerWidth, n = two ? 2.3 : 1.25, low = ttl.offsetTop + ttl.offsetHeight, room = H - 14 - low - 16, side = room < 116;      // 横にしたスマホのように、下がせまいときは、数字の左右に立つ
        const u = side ? Math.min(130, H * .4, (W - ttl.offsetWidth) / 2 - 34) : Math.min(W > 800 ? 210 : 156, (W - 36) / n, room - 8); D.el.style.setProperty('--u', u + 'px');
        if (side) { D.el.classList.add('side'); D.el.style.setProperty('--gap', ttl.offsetWidth + 24 + 'px'); D.el.style.top = b.offsetTop + ttl.offsetTop + b.offsetHeight - u + 'px'; } else D.el.style.top = low + Math.max(4, (room - u) * .42) + 'px';
        foot.pal.forEach(c => c.nap(true)); D.pal.forEach((c, i) => wait((slam + i * (all ? .5 : .32)) * 1000 + 30, () => leap(c, H - D.el.offsetTop, () => { if (!all) quake(parts, 4, 240); react(c, part); })));
        wait(end * 1000, () => { D.pal.forEach((c, i) => { const v = $('svg', c.box), f = foot.pal[i], go = () => { f.nap(false); react(f, part >= GOOD ? .6 : part); }; if (v) home(v, $('svg', f.box) || f.box, go); setTimeout(go, 480); }); });
      }
      wait(end * 1000, () => home(ttl, num, () => bump(num, 1.25))); wait(end * 1000 + 480, () => st.remove());
      const t0 = performance.now(), quit = () => { if (performance.now() - t0 < 400) return; later.splice(0).forEach(clearTimeout); if (window.SOUND) window.SOUND.stop(); if (foot) foot.pal.forEach(c => c.nap(false)); st.animate([{ opacity: 1 }, { opacity: 0 }], 160).onfinish = () => this.hush(); }; st.addEventListener('click', quit); addEventListener('hashchange', () => this.hush(), { once: true });
    },
    /* クイズの結果の面の、いちばん下の段。「結果を送る」があれば、その左右に立つ */
    foot(el, two, part) {
      const d = duo('foot'), b = $('.send', el); if (two) d.both(); else d.add(CH.who); el.classList.add('ch-on'); el.append(d.el);
      if (b) { if (!two) { const gap = document.createElement('div'); gap.className = 'ch ' + CH.who; d.el[CH.who === 'chiris' ? 'prepend' : 'append'](gap); } d.el.firstChild.after(b); }
      if (CH.calm.matches && part > .5) d.pal.forEach(c => c.set('win')); return d;
    },
    /* 都市あてゲームの結果。地図の下のはし（点数のカードのすぐ上）に立つ。はじめは、点数のカードをのぞきこんで待ち、go(1位か) で、点に合わせて動く。よい点か今日の1位なら、もう1体もとび出してくる
     * map は地図の箱、part は得点の割合、still は動かさずに出すとき */
    stand(map, part, still) {
      if (!CH) return { go() { } }; const d = duo('map'), me = d.add(CH.who); let done = false; map.append(d.el);
      /* スマホでは、地図の下の段の、左右のボタンの間に収める */
      const at = s => { const e = $(s, map); return e && !e.hidden ? e.getBoundingClientRect() : null; }, l = at('.ui-layers > :last-child'), r = at('.ui-zoom'), box = map.getBoundingClientRect(); if (l && r && r.left - l.right < 340) { d.el.style.setProperty('--u', Math.max(54, Math.min(74, (r.left - l.right - 14) / 2.24)) + 'px'); d.el.style.left = (l.right + r.left) / 2 - box.left - map.clientLeft + 'px'; }
      const deep = d.el.offsetHeight + 8;
      const wide = innerWidth > 760 && innerWidth > innerHeight; me.set('idle'); me.look(wide ? 1 : 0, wide ? 0 : 1); if (still) me.box.classList.add('out'); else wait(250, () => leap(me, deep, () => { }));
      return { go(first) {
        if (done || !d.el.isConnected) return; done = true; const two = part >= GOOD || first, good = two ? 1 : part; me.look(0, 0);
        if (!two) { if (still) { if (good > .5) me.set('win'); } else react(me, good); return; }
        const x = me.box.getBoundingClientRect().left, pal = d.add(CH.who === 'chiris' ? 'dopanda' : 'chiris'); if (still) { pal.box.classList.add('out'); d.pal.forEach(c => c.set('win')); return; }
        me.box.animate([{ transform: `translateX(${x - me.box.getBoundingClientRect().left}px)` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.3, .7, .3, 1)' }); me.hop(260);      // よけて、場所を空ける
        wait(160, () => leap(pal, deep, () => { quake([map], 3, 240); d.pal.forEach(c => c.poke()); }));
      } };
    },
    /* send なら、ひとことの下に「結果を送る」を出す。それまでの場所は、cheer.css の to-send と exam.css の余白で空けておく。押したときの動きは quiz.js と exam.js */
    face(el, from, word, all, up, still, send) {
      el.classList.add('on', pick('land', LAND, 2)); if (all) el.classList.add('n1');
      el.insertAdjacentHTML('beforeend', GAL ? `<p class="g-say">${lines(word)}</p>${all ? CROWN : ''}${TWINKLE}` : `<p class="gm-say">${lines(word)}</p>`); if (send) el.insertAdjacentHTML('beforeend', '<button type="button" class="btn send" data-share>結果を送る</button>');
      if (!still) pop(from, all ? 150 : up ? 110 : 80, pick('move', Object.keys(MOVE), 3), GAL ? el.dataset.look : 'paper');
    },
    /* 単元のクイズの正解。押した瞬間に画面がゆれて、暗い海になる。押した所から光の波が広がり、世界地図に明かりがつく。波が届くと、数字が決まって、もう1回ゆれる。さいごに、数字が「◯問連続」（1問目は「正解」）の所へもどる
     * 続くほど、ゆれ・数字・光が強くなる。ときどき金色になり、世界中に明かりがともる（lucky）
     * n 何問続けて正解しているか / at 押した所 [x, y] / to 数字がもどる所 / back 前に間違えた問題か / low 次の問題がもう出ているとき（用語を書く）。問題をかくさないように、下だけを暗くする
     * calm 「動きを減らす」の端末。画面は動かさず、音だけにする / box ゆらす所（なければ #quiz）/ word 全部の明かりがついたときの [大きい字, 下の文]。数字のかわりに出し、かならず金色にする
     * 押すじゃまはしない。読み上げには、クイズの「◯問連続」の文字を使う。音は sound.js */
    run(n, { at, to, back, low, calm, lucky: must, box, word }) {
      this.hush(); if (CH) CH.load(); const t = word ? .7 : n < 2 ? .15 : Math.min(1, .28 + .72 * (n - 2) / 13), num = n > 1 && !word, big = word || (back ? TALK.back : null), gold = !calm && (lucky(n) || !!must || !!word), c = gold ? '#ffd35c' : this.hue(n), sec = low ? .8 : (word ? 1.3 : num ? .8 + t * .6 : back ? 1.05 : .7) + (gold ? .55 : 0), el = document.createElement('div'), st = el.style;
      if (window.SOUND) window.SOUND.right({ n, t, gold, back, hit: HIT, end: sec, side: side(t) }); if (calm) return;
      el.className = 'q-lit' + (low ? ' low' : '') + (gold ? ' gold' : '') + (num ? '' : big ? ' txt' : ' one'); el.setAttribute('aria-hidden', 'true');
      Object.entries({ '--t': t.toFixed(3), '--sec': sec + 's', '--hit': HIT + 's', '--c': c, '--x': at[0] + 'px', '--y': at[1] + 'px' }).forEach(([k, v]) => st.setProperty(k, v));
      el.innerHTML = `<div><b>${num ? `<i class="was">${n - 1}</i><i>${n}</i>` : [...(big ? big[0] : '正解')].map((x, i) => `<i style="--i:${i}">${x}</i>`).join('')}</b>${num ? `<span>${GAL ? '問れんちゃん♡' : '問連続正解'}</span>` : ''}${num || big ? `<small>${lines(big ? big[1] : TALK.run[Math.min(n - 2, TALK.run.length - 1)])}</small>` : ''}</div>`; document.body.append(el);
      const ttl = el.firstChild, all = [box || $('#quiz'), $('.top'), el]; shine(el, $('b', ttl), c, gold ? .8 : .2 + t * .3, gold, right(at[0], at[1], c, t)); quake(all, 4 + t * 3, 240);
      wait(HIT * 1000 + 60, () => { quake(all, 5 + t * 6 + (gold ? 2 : 0)); if (GAL) pop($('b', ttl), 30 + t * 60 | 0, 'burst', ['leo', 'check', 'hana', 'cho', 'yume', 'night'][n % 6], true); });
      /* 数字が、「◯問連続」の札に吸いこまれる */
      wait(sec * 1000, () => home(ttl, to, () => { to.style.setProperty('--c', c); to.classList.add('got'); bump(to, 1.45); }));
      wait(sec * 1000 + 480, () => el.remove());
    },
    /* n 問連続のときの色。札の字も同じ色にする */
    hue: n => GAL ? '#ff5fb0' : RUN[Math.min(Math.max(0, n - 2), RUN.length - 1)],
    hush() { if (window.SOUND) window.SOUND.stop(); later.splice(0).forEach(clearTimeout); document.querySelectorAll('.q-lit, .q-streak, .gm-pop.run, .gm-nova, .gm-plus, .duo.map').forEach(x => x.remove()); },
    /* 都市あてゲームの正解。地図の上に「正解！」の帯を出し、帯が消えると、当てた都市が光ってはじけ、取った点が浮かぶ。点が高いほど派手で、満点は金色。
     * 押すじゃまはしない。答え合わせのカードはかくさない。stage は地図、pin は当てた都市の印。x は name 都市、pt 点、max 満点、miss まちがえた数 */
    city(stage, pin, x, calm) {
      this.hush(); const t = .1 + .9 * x.pt / x.max, top = x.pt === x.max, sec = 1.15 + t * .45 + (CH ? .25 : 0), kit = GAL ? pick('kit', Object.keys(KIT).slice(1), 3) : 'paper', c = top ? '#ffd35c' : t > .7 ? '#c6ff4a' : t > .5 ? '#5fe3ff' : '#ff9acb';
      const letters = [...(GAL ? '正解♡' : '正解！')], snd = window.SOUND; if (snd) snd.city({ t, top, at: calm ? [0] : letters.map((_, i) => .1 + .11 * i + .17), end: calm ? 0 : sec }); if (calm) return;      // .17 は、文字が落ちてくる動き（gm-slam）で、地図に当たるまで
      const named = !GAL || /^[ァ-ヶー]+$/.test(x.name), word = pick('hit', (x.miss ? TALK.cBack : top ? [...TALK.cTop, ...TALK.cHit] : TALK.cHit).filter(s => named || !s.includes('{市}')), 3).replace('{市}', () => x.name);
      const el = document.createElement('div'), go = (from, m, move) => pop(from, m | 0, move, kit, true); el.className = 'q-streak on-map' + (top ? ' x2' : ''); el.setAttribute('aria-hidden', 'true');
      el.style.setProperty('--t', t.toFixed(3)); el.style.setProperty('--sec', sec + 's'); el.style.setProperty('--c', c);
      el.innerHTML = `<p>${letters.map((s, i) => `<b style="--i:${i}">${s}</b>`).join('')}</p><small>${lines(word)}</small>`; stage.append(el);
      /* 帯の中で、「正解！」の両わきに、帯の下からとび出す。1回目で当てたら2体 */
      if (CH) {
        const d = duo('band'); if (top) d.both(); else d.add(CH.who); el.append(d.el); const W = el.offsetWidth, H = el.offsetHeight, free = (W - [...el.querySelectorAll('p b')].reduce((s, x) => s + x.offsetWidth, 0)) / 2, u = Math.min(H * .9, 180, Math.max(free - 10, 71)); d.el.style.setProperty('--u', u + 'px');
        d.pal.forEach((c, i) => { c.box.style[c.kind === 'chiris' ? 'right' : 'left'] = Math.max(5, free - 10 - u * (c.kind === 'chiris' ? 1.214 : 1)) + 'px'; wait(260 + i * 130, () => leap(c, H, () => react(c, top ? 1 : .6), .4, H * .1)); });
      }
      go(el, 40 + t * 80, 'burst'); go(el, 30 + t * 70, 'side'); if (t > .7) go(el, 30 + t * 50, 'works'); if (top) go(el, 80, 'rain');
      const a = 2 + t * 7, shake = k => quake([stage], a * k); shake(1);
      /* 帯が閉じはじめたら、都市を光らせる。時間で待つと、おそい端末では帯と重なる */
      el.addEventListener('animationstart', e => {
        if (e.animationName !== 'q-out') return; const lost = pin.hidden || !pin.isConnected, high = pin.getBoundingClientRect().top - stage.getBoundingClientRect().top < 110; go(lost ? stage : pin, 50 + t * 90, NOVA); if (snd) snd.nova({ t, top }); if (lost) return; shake(.7);
        pin.insertAdjacentHTML('beforeend', `<i class="gm-nova${top ? ' gold' : ''}" style="--t:${t.toFixed(3)};--c:${c}" aria-hidden="true"><i></i><i></i><i></i></i><em class="gm-plus${high ? ' dn' : ''}" style="--c:${c}" aria-hidden="true">+${x.pt.toLocaleString()}</em>`);
        wait(3200, () => { el.remove(); pin.querySelectorAll('.gm-nova, .gm-plus').forEach(e => e.remove()); });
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
