/* 都市あてゲームのルールと、都市ごとのカード。都市やヒントを直すときはこのファイルだけを触る（国の数字は tools/build_game.py が作る game-stats.js）
 *
 * cities の1つは { id（stations.js の name）, k（国の記号）, land（国名）, why（答え合わせで出す、気候の説明）, cards }
 * cards の1枚は { lv, k, text, link }
 *   lv    2 弱いヒント / 3 中くらい / 4 強いヒント / 5 決め手（その都市だけの特徴）。雨温図は、いつも入る。2〜5は、同じ lv の中から1枚ずつランダムに選ぶ。最初に4枚（雨温図と、2・3・4）を全部見せ、5は、1回目に間違えたときに出る。
 *         同じ種類のカードでも、国によって強さがちがう（発電は、地熱の多いアイスランドでは強いヒント）ので、都市ごとに決める
 *   k     種類（下の kinds）。text のないものは、game-stats.js の数字から図を作る
 *   items rank（世界での順位）に出す品目
 *   link  答え合わせで出す、くわしい単元への行き先。書かなければ kinds の link を使う（{k} は国の記号）
 * why の気候は [[◯◯気候]] と1回だけ書く。記号（Cfa など）は、stations.js の k から自動で後ろに付く
 * 文には、国名と都市名を書かない（答えになるため）
 * 都市を足すときは cities の最後に書き、days に [新しい都市を使い始める日, その日からの都市の数] を1つ足す。日は「今日の5都市」の通し番号（20815 が2026年12月28日）で、公開する日の次の日以降にする。
 * 前からある都市の順番やカードを変えると、その日の問題が遊んでいる途中で変わるので、変えるときも気をつける */
window.GAME = {
  per: 5,                                       // 1ゲームの都市の数
  /* ルール。deal は最初に見せるカードの数、max は1回目で当てたときの点、again は1回間違えたあと、2回目で当てたときの点。
   * from は、このルールを始める日（「今日の5都市」の通し番号。20820 が2027年1月2日）。日の途中で変えると、その日の順位が不公平になるので、日付の変わり目で切り替える */
  rule: { from: 20820, deal: 4, max: [5000], again: 2500 },
  deal: 3, max: [5000, 3750, 2500], again: 1000,      // from より前の日のルール（最初に3枚。カードをあと2枚まで引けて、引くと max の2つ目、3つ目に下がる）。公開して from を過ぎたら、消してよい（消し方は README）
  days: [[20815, 30], [20816, 63]],            // 「今日の5都市」に使う都市の数。cities の先頭から数える
  choices: 8,                                   // 地図に出す候補の都市の数（正解をふくむ）
  /* いっしょに候補に出さない都市（1つの文字列の中の、どの2つも）。同じ国なので国のヒントがどれにも当てはまり、雨温図も冬の寒さの程度しかちがわないので、見分ける手がかりがない。
   * 同じ国でも、雨の降る季節や夏の暑さで見分けられる組（パースとシドニー、モスクワとウラジオストクなど）は、ここに書かない。
   * from は、「今日の5都市」で使い始める日の通し番号（20821 が2027年1月3日）。日の途中で候補が変わらないようにするため。練習は、公開したときから */
  never: { from: 20821, sets: ['ヤクーツク チタ イルクーツク', 'チタ イルクーツク ウラジオストク'] },
  kinds: {
    rain: { name: '雨温図' },
    land: { name: '地形' },
    pyr: { name: '人口ピラミッド', link: 'population.html#pyr/{k}' },
    power: { name: '発電の内わけ', link: 'industry.html#power/{k}' },
    faith: { name: '宗教' },
    lang: { name: '言語' },
    dens: { name: '人口', link: 'population.html#pop/n' },
    top: { name: '輸出品', link: 'trade.html#top/{k}' },
    rank: { name: '世界での順位' },
    union: { name: '国どうしのつながり' },
    hist: { name: '歴史', link: 'culture.html#nation/colony' },
    life: { name: '暮らしと農業' },
    city: { name: '決め手' }
  },
  cities: [
    { id: 'サンティアゴ', k: 'CL', land: 'チリ', why: '夏に雨が少なく、冬に多い[[地中海性気候]]。1月が暑いので、南半球だとわかる。', cards: [
      { lv: 2, k: 'land', text: 'すぐ近くに、新期造山帯の高い山脈がある。', link: 'landform.html#map/pac' }, { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'faith', text: 'カトリックの信者が多い。', link: 'culture.html#faith/cath' }, { lv: 3, k: 'lang', text: 'スペイン語を話す人が多い。', link: 'culture.html#lang/latin' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'rank', items: ['copper.prod', 'lithium.prod'], link: 'industry.html#res/copper' },
      { lv: 5, k: 'city', text: '東にアンデス山脈がそびえる首都。西へ約100kmで太平洋に出る。' }] },
    { id: 'パース', k: 'AU', land: 'オーストラリア', why: '夏に雨が少なく、冬に多い[[地中海性気候]]。1月が暑いので、南半球だとわかる。大陸の南西のはしにあたる。', cards: [
      { lv: 2, k: 'land', text: '安定陸塊が広がる大陸にあり、近くに高い山脈はない。', link: 'landform.html#map/shield+plat' }, { lv: 2, k: 'pyr' },
      { lv: 3, k: 'lang', text: '英語を話す人が多い。', link: 'culture.html#lang/germ' }, { lv: 3, k: 'dens', text: '国の人口密度は、1km²あたり約3.5人。とても低い。' }, { lv: 3, k: 'power' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'rank', items: ['iron.exp', 'sheep.exp'], link: 'industry.html#res/iron' },
      { lv: 5, k: 'city', text: '国の西のはしにある大都市。首都は、東へ約3000kmもはなれている。' }] },
    { id: 'リスボン', k: 'PT', land: 'ポルトガル', why: '夏に雨が少なく、冬に多い[[地中海性気候]]。7月と8月が暑いので、北半球だとわかる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'faith', text: 'カトリックの信者が多い。', link: 'culture.html#faith/cath' }, { lv: 3, k: 'rank', items: ['olive.exp'], link: 'agriculture.html#crop/olive' },
      { lv: 4, k: 'union', text: 'EUに加盟していて、通貨はユーロ。', link: 'culture.html#union/eu' }, { lv: 4, k: 'hist', text: '大航海時代に栄え、ブラジルを植民地にした国にある。' },
      { lv: 5, k: 'city', text: 'テージョ川の河口にある首都。ヨーロッパ大陸の首都の中で、最も西にある。' }] },
    { id: 'リヤド', k: 'SA', land: 'サウジアラビア', why: '一年を通して雨がほとんどない[[砂漠気候]]。夏の月平均気温は35℃をこえる。', cards: [
      { lv: 2, k: 'land', text: '安定陸塊の上の、砂漠の高原にある。', link: 'landform.html#map/shield+plat' }, { lv: 2, k: 'pyr' },
      { lv: 3, k: 'lang', text: 'アラビア語を話す人が多い。', link: 'culture.html#lang/afro' }, { lv: 3, k: 'faith', text: 'イスラム教のスンナ派の信者が多い。', link: 'culture.html#faith/sunni' }, { lv: 3, k: 'power' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'rank', items: ['oil.exp', 'date.prod'], link: 'industry.html#res/oil' },
      { lv: 5, k: 'city', text: '内陸にある首都。同じ国の西部に、イスラム教の聖地メッカがある。' }] },
    { id: 'バンコク', k: 'TH', land: 'タイ', why: '一年じゅう暑く、雨季と乾季がはっきり分かれる[[サバナ気候]]。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'faith', text: '上座仏教の信者が多い。', link: 'culture.html#faith/thera' }, { lv: 3, k: 'union', text: 'ASEANに加盟している。' },
      { lv: 4, k: 'rank', items: ['rubber.exp', 'rice.exp'], link: 'agriculture.html#crop/rubber' }, { lv: 4, k: 'hist', text: 'まわりの国が植民地になる中で、独立を保った国にある。' },
      { lv: 5, k: 'city', text: 'チャオプラヤ川の三角州にある首都。人口がとびぬけて多いプライメートシティ。', link: 'population.html#mega/size' }] },
    { id: 'ウランバートル', k: 'MN', land: 'モンゴル', why: '雨の少ない[[ステップ気候]]。海から遠い内陸なので、冬は−20℃まで下がり、[[年較差]]が大きい。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'faith', text: 'チベット仏教の信者が多い。', link: 'culture.html#faith/tibet' }, { lv: 3, k: 'dens', text: '国の人口密度は、1km²あたり約2.3人。世界でもとくに低い。' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'life', text: '草原で家畜を放牧し、ゲルという移動式の住居でくらす人がいる。', link: 'agriculture.html#map/nomad' },
      { lv: 5, k: 'city', text: '標高約1300mの内陸の首都。国の人口のおよそ半分が集まる。' }] },
    { id: 'メキシコシティ', k: 'MX', land: 'メキシコ', why: '北緯19度なのに、[[標高]]が高いので、どの月も平均20℃に届かない。雨は夏に集まる[[温暖冬季少雨気候]]。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'land', text: '新期造山帯の高原にあり、標高は2000mをこえる。', link: 'landform.html#map/pac' }, { lv: 3, k: 'faith', text: 'カトリックの信者が多い。', link: 'culture.html#faith/cath' },
      { lv: 4, k: 'rank', items: ['silver.prod'], link: 'industry.html#res/silver' }, { lv: 4, k: 'union', text: 'USMCAに加盟していて、輸出の8割ほどがアメリカ合衆国へ向かう。', link: 'culture.html#union/usmca' },
      { lv: 5, k: 'city', text: 'アステカ王国の都があった盆地の首都。湖を干拓した土地に広がる。' }] },
    { id: 'アディスアベバ', k: 'ET', land: 'エチオピア', why: '北緯9度で赤道に近いので、[[年較差]]は3℃ほどしかない。[[標高]]が高いので、一年じゅうすずしい。雨は夏に集まる[[温暖冬季少雨気候]]。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'faith', text: '古くからのキリスト教と、イスラム教の信者が多い。', link: 'culture.html#faith/orth' },
      { lv: 3, k: 'power' }, { lv: 3, k: 'land', text: 'プレートが広がる境界の、大地溝帯に近い高原にある。', link: 'landform.html#map/spread' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'hist', text: 'アフリカの多くの国が植民地になる中で、独立を保った国にある。' },
      { lv: 5, k: 'city', text: '標高2000mをこえる高原の首都。アフリカ連合（AU）の本部がある。', link: 'culture.html#union/au' }] },
    { id: 'レイキャヴィーク', k: 'IS', land: 'アイスランド', why: '北緯64度なのに、暖流の[[北大西洋海流]]のおかげで、どの月も平均0℃を下回らない[[西岸海洋性気候]]。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'faith', text: 'プロテスタントの信者が多い。', link: 'culture.html#faith/prot' },
      { lv: 3, k: 'lang', text: 'ゲルマン語派の言葉を話す人が多い。', link: 'culture.html#lang/germ' }, { lv: 3, k: 'dens', text: '国の人口は、約40万人しかいない。' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'power' },
      { lv: 5, k: 'city', text: '世界で最も北にある、国の首都。プレートが広がる境界が、陸の上にあらわれた島にある。', link: 'landform.html#map/spread' }] },
    { id: 'シカゴ', k: 'US', land: 'アメリカ合衆国', why: '冬は寒く、夏は暑い[[亜寒帯湿潤気候]]。一年を通して雨がふる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'land', text: '安定陸塊の平らな土地にあり、近くに高い山はない。', link: 'landform.html#map/shield+plat' }, { lv: 3, k: 'lang', text: '英語を話す人が多い。', link: 'culture.html#lang/germ' },
      { lv: 4, k: 'rank', items: ['maize.exp', 'gas.prod'], link: 'agriculture.html#crop/maize' }, { lv: 4, k: 'life', text: '近くに、とうもろこしと大豆の大産地が広がる。', link: 'agriculture.html#crop/maize' },
      { lv: 5, k: 'city', text: 'ミシガン湖の南西の岸にある大都市。穀物の取引の中心として栄えた。' }] },
    { id: 'シンガポール', k: 'SG', land: 'シンガポール', why: '赤道のすぐ近くで、一年じゅう暑く、どの月も雨が多い[[熱帯雨林気候]]。[[年較差]]は2℃もない。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'union', text: 'ASEANに加盟している。', link: 'culture.html#union/asean' }, { lv: 3, k: 'land', text: '大陸のすぐ近くの、低く平らな小さい島にある。' },
      { lv: 4, k: 'lang', text: '英語、中国語、マレー語、タミル語の4つを公用語にしている。', link: 'culture.html#off/en' }, { lv: 4, k: 'dens', text: '国の人口密度は、1km²あたり約8600人。とびぬけて高い。' },
      { lv: 5, k: 'city', text: 'マラッカ海峡の出入り口にある、島の都市国家。中継貿易の港として栄えた。', link: 'population.html#mega/port' }] },
    { id: 'マナウス', k: 'BR', land: 'ブラジル', why: '一年じゅう暑く、雨の少ない時期が短い[[熱帯モンスーン気候]]。7月から9月に雨がへるので、南半球の乾季だとわかる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'faith', text: 'カトリックの信者が多い。', link: 'culture.html#faith/cath' }, { lv: 3, k: 'land', text: '大きな川が流れる、熱帯林の中の低い平野にある。' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'rank', items: ['soy.exp', 'coffee.prod'], link: 'agriculture.html#crop/soy' }, { lv: 4, k: 'lang', text: 'ポルトガル語を公用語とする。', link: 'culture.html#off/pt' },
      { lv: 5, k: 'city', text: 'アマゾン川と、支流のネグロ川が出会う所の近くにある大都市。天然ゴムの取引で栄えた。' }] },
    { id: 'コルカタ', k: 'IN', land: 'インド', why: '最も寒い月でも平均18℃を下回らず、雨季と乾季がはっきり分かれる[[サバナ気候]]。夏の[[季節風]]が、たくさんの雨を運ぶ。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'dens', text: '国の人口密度は、1km²あたり約490人。とても高い。' }, { lv: 3, k: 'land', text: '大きな川の河口に近い、低く平らな土地にある。' },
      { lv: 4, k: 'faith', text: 'ヒンドゥー教の信者が多い。', link: 'culture.html#faith/hindu' }, { lv: 4, k: 'rank', items: ['rice.exp', 'milk.prod'], link: 'agriculture.html#crop/rice' },
      { lv: 5, k: 'city', text: 'ガンジス川の三角州にある大都市。ジュートの工業で栄えた。', link: 'agriculture.html#crop/jute' }] },
    { id: '東京', k: 'JP', land: '日本', why: '夏は高温で雨が多く、冬は乾く[[温暖湿潤気候]]。梅雨の6月と、台風や秋雨の9月と10月に雨がふえる。', cards: [
      { lv: 2, k: 'land', text: '新期造山帯にあり、地震が多い。', link: 'landform.html#map/pac' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'pyr' }, { lv: 3, k: 'dens', text: '国の人口は約1億2000万人で、へり続けている。' },
      { lv: 4, k: 'rank', items: ['car.prod', 'ship.prod'], link: 'industry.html#res/car' }, { lv: 4, k: 'hist', text: '1964年に、世界で最初の高速鉄道が開業した国にある。' },
      { lv: 5, k: 'city', text: '関東平野にある首都。江戸幕府が置かれた町から発展した。', link: 'population.html#mega/world' }] },
    { id: 'シャンハイ', k: 'CN', land: '中国', why: '夏に高温で雨が多い[[温暖湿潤気候]]。大陸の東岸なので、[[年較差]]が20℃をこえる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'lang', text: 'シナ・チベット語族の言葉を話す人が多い。', link: 'culture.html#lang/sino' }, { lv: 3, k: 'dens', text: '国の人口は、約14億人。' },
      { lv: 4, k: 'rank', items: ['steel.prod', 'ship.prod'], link: 'industry.html#res/steel' }, { lv: 4, k: 'hist', text: '19世紀の中ごろ、アヘン戦争のあとに、外国との貿易のために開かれた港の1つ。' },
      { lv: 5, k: 'city', text: '長江の河口にある大都市。コンテナの取りあつかいが、世界で最も多い港がある。' }] },
    { id: 'イスタンブール', k: 'TR', land: 'トルコ', why: '夏に雨が少なく、冬に多い[[地中海性気候]]。7月と8月が暑いので、北半球だとわかる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'union', text: 'NATOに加盟しているが、EUには入っていない。', link: 'culture.html#union/nato' }, { lv: 3, k: 'faith', text: 'イスラム教のスンナ派の信者が多い。', link: 'culture.html#faith/sunni' },
      { lv: 4, k: 'lang', text: 'アルタイ諸語の言葉を話し、ラテン文字で書く。', link: 'culture.html#lang/altai' }, { lv: 4, k: 'rank', items: ['olive.prod', 'chrome.prod'], link: 'agriculture.html#crop/olive' },
      { lv: 5, k: 'city', text: '海峡をはさんで、アジアとヨーロッパにまたがる大都市。オスマン帝国の都だった。' }] },
    { id: 'ケープタウン', k: 'ZA', land: '南アフリカ共和国', why: '夏に雨が少なく、冬に多い[[地中海性気候]]。1月と2月が暑いので、南半球だとわかる。大陸の南西のはしにあたる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'faith', text: 'キリスト教の信者が多い。', link: 'culture.html#faith/prot' },
      { lv: 3, k: 'power' }, { lv: 3, k: 'top' },
      { lv: 4, k: 'rank', items: ['platinum.prod', 'chrome.prod'], link: 'industry.html#res/platinum' }, { lv: 4, k: 'hist', text: '1990年代のはじめまで、人種隔離政策がとられていた国にある。', link: 'culture.html#nation/colony/apar' },
      { lv: 5, k: 'city', text: '喜望峰に近い港町。頂上の平らなテーブルマウンテンがそびえる。' }] },
    { id: 'ダカール', k: 'SN', land: 'セネガル', why: '一年じゅう暑く、雨がほとんど7月から10月に集まる[[ステップ気候]]。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'faith', text: 'イスラム教のスンナ派の信者が多い。', link: 'culture.html#faith/sunni' }, { lv: 3, k: 'top' },
      { lv: 4, k: 'lang', text: 'フランス語を公用語とする。', link: 'culture.html#off/fr' }, { lv: 4, k: 'life', text: '国の主な作物は、らっかせい。' },
      { lv: 5, k: 'city', text: 'アフリカ大陸の、最も西の岬にある首都。' }] },
    { id: 'アスワン', k: 'EG', land: 'エジプト', why: '一年を通して雨がほとんどない[[砂漠気候]]。年降水量は4mmしかなく、7月と8月は平均35℃をこえる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'lang', text: 'アラビア語を話す人が多い。', link: 'culture.html#lang/afro' }, { lv: 3, k: 'faith', text: 'イスラム教のスンナ派の信者が多い。', link: 'culture.html#faith/sunni' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'rank', items: ['date.prod'], link: 'agriculture.html#crop/date' }, { lv: 4, k: 'dens', text: '国の人口のほとんどが、国土の1割もない川ぞいの土地に集まる。' },
      { lv: 5, k: 'city', text: 'ナイル川のほとりにある、国の南部の都市。すぐ南に、1970年に完成した巨大なダムがある。' }] },
    { id: 'ロンドン', k: 'GB', land: 'イギリス', why: '北緯51度なのに、暖流の[[北大西洋海流]]と[[偏西風]]のおかげで、冬も0℃を下回らない[[西岸海洋性気候]]。雨は一年を通してふる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'faith', text: 'プロテスタントの信者が多い。', link: 'culture.html#faith/prot' },
      { lv: 3, k: 'power' }, { lv: 3, k: 'lang', text: '英語を話す人が多い。', link: 'culture.html#lang/germ' },
      { lv: 4, k: 'union', text: '2020年に、EUからぬけた国にある。', link: 'culture.html#union/eu' }, { lv: 4, k: 'hist', text: '産業革命が、世界で最初に始まった国にある。', link: 'industry.html#ind/ore' },
      { lv: 5, k: 'city', text: 'テムズ川ぞいの首都。経度0度の線が通る。', link: 'population.html#mega/world' }] },
    { id: 'パリ', k: 'FR', land: 'フランス', why: '北緯49度なのに、暖流の[[北大西洋海流]]と[[偏西風]]のおかげで、冬も0℃を下回らない[[西岸海洋性気候]]。雨は一年を通してふる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'faith', text: 'カトリックの信者が多い。', link: 'culture.html#faith/cath' },
      { lv: 3, k: 'union', text: 'EUに加盟していて、通貨はユーロ。', link: 'culture.html#union/eu' }, { lv: 3, k: 'lang', text: 'ラテン語派の言葉を話す人が多い。', link: 'culture.html#lang/latin' },
      { lv: 4, k: 'power' }, { lv: 4, k: 'rank', items: ['grape.exp', 'beet.prod'], link: 'agriculture.html#crop/grape' },
      { lv: 5, k: 'city', text: 'セーヌ川の中州から広がった首都。まわりの盆地に、ケスタの地形がある。', link: 'population.html#mega/world' }] },
    { id: 'モスクワ', k: 'RU', land: 'ロシア', why: '冬は平均−6℃ほどまで下がり、一年を通して雨や雪がふる[[亜寒帯湿潤気候]]。', cards: [
      { lv: 2, k: 'land', text: '安定陸塊の平らな土地にあり、近くに高い山はない。', link: 'landform.html#map/shield+plat' }, { lv: 2, k: 'pyr' },
      { lv: 3, k: 'power' }, { lv: 3, k: 'faith', text: '正教会の信者が多い。', link: 'culture.html#faith/orth' }, { lv: 3, k: 'dens', text: '国の人口密度は、1km²あたり約9人。とても低い。' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'rank', items: ['wheat.exp', 'oil.exp'], link: 'agriculture.html#crop/wheat' }, { lv: 4, k: 'lang', text: 'スラブ語派の言葉を話し、キリル文字で書く。', link: 'culture.html#lang/slav' },
      { lv: 5, k: 'city', text: '世界で最も広い国の首都。城壁に囲まれた宮殿、クレムリンがある。' }] },
    { id: 'ヘルシンキ', k: 'FI', land: 'フィンランド', why: '冬は平均−5℃ほどまで下がり、一年を通して雨や雪がふる[[亜寒帯湿潤気候]]。北緯60度にしては、海と暖流のおかげで冬の寒さがゆるい。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'faith', text: 'プロテスタントの信者が多い。', link: 'culture.html#faith/prot' },
      { lv: 3, k: 'power' }, { lv: 3, k: 'union', text: 'EUに加盟していて、通貨はユーロ。', link: 'culture.html#union/eu' },
      { lv: 4, k: 'lang', text: 'まわりの国とちがい、ウラル語族の言葉を話す人が多い。', link: 'culture.html#lang/ural' }, { lv: 4, k: 'land', text: '氷河がけずった安定陸塊にあり、国の中に10万をこえる湖がある。', link: 'landform.html#map/shield' },
      { lv: 5, k: 'city', text: 'バルト海の湾に面した首都。対岸のエストニアの首都まで、約80km。' }] },
    { id: 'ニューヨーク', k: 'US', land: 'アメリカ合衆国', why: '夏は高温で、一年を通して雨がふる[[温暖湿潤気候]]。大陸の東岸なので、[[年較差]]が20℃をこえる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'land', text: '西へ行くと、古期造山帯のなだらかな山脈がある。', link: 'landform.html#map/old' }, { lv: 3, k: 'lang', text: '英語を話す人が多い。', link: 'culture.html#lang/germ' },
      { lv: 4, k: 'rank', items: ['oil.prod', 'gas.prod'], link: 'industry.html#res/oil' }, { lv: 4, k: 'union', text: 'USMCAに加盟している。', link: 'culture.html#union/usmca' },
      { lv: 5, k: 'city', text: 'ハドソン川の河口にある、国で最大の都市。国際連合の本部がある。', link: 'population.html#mega/world' }] },
    { id: 'ハバナ', k: 'CU', land: 'キューバ', why: '一年じゅう暑く、夏に雨が多く冬に少ない[[サバナ気候]]。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'lang', text: 'スペイン語を話す人が多い。', link: 'culture.html#off/es' }, { lv: 3, k: 'faith', text: 'カトリックの信者が多い。', link: 'culture.html#faith/cath' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'hist', text: '1959年の革命のあと、社会主義の国になった。' },
      { lv: 5, k: 'city', text: 'カリブ海にある島国の首都。フロリダ半島と、海峡をはさんで向かい合う。' }] },
    { id: 'モントリオール', k: 'CA', land: 'カナダ', why: '冬は平均−10℃まで下がり、夏は20℃をこえる[[亜寒帯湿潤気候]]。一年を通して雨や雪がふる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'dens', text: '国の人口密度は、1km²あたり約4.4人。とても低い。' }, { lv: 3, k: 'top' },
      { lv: 4, k: 'union', text: 'USMCAに加盟している。', link: 'culture.html#union/usmca' }, { lv: 4, k: 'rank', items: ['wheat.exp'], link: 'agriculture.html#crop/wheat' }, { lv: 4, k: 'lang', text: '英語とフランス語を公用語とする国にある。', link: 'culture.html#off/fr' },
      { lv: 5, k: 'city', text: 'セントローレンス川の中の島に広がる大都市。フランス語を話す人が多い。', link: 'culture.html#lang/latin' }] },
    { id: 'ブエノスアイレス', k: 'AR', land: 'アルゼンチン', why: '夏は高温で、一年を通して雨がふる[[温暖湿潤気候]]。1月が暑いので、南半球だとわかる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'lang', text: 'スペイン語を話す人が多い。', link: 'culture.html#off/es' }, { lv: 3, k: 'faith', text: 'カトリックの信者が多い。', link: 'culture.html#faith/cath' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'rank', items: ['maize.exp', 'soy.prod'], link: 'agriculture.html#crop/maize' }, { lv: 4, k: 'life', text: '近くの広い草原で、肉牛の放牧と、小麦や大豆の栽培がさかん。', link: 'agriculture.html#map/ranch' },
      { lv: 5, k: 'city', text: 'ラプラタ川の河口にある首都。パンパの農産物を送り出す港。', link: 'population.html#mega/prim' }] },
    { id: 'リマ', k: 'PE', land: 'ペルー', why: '沖を流れる寒流の[[ペルー海流]]のせいで、雨がほとんどない[[砂漠気候]]。南緯12度なのに、最も暑い月でも24℃に届かない。', cards: [
      { lv: 2, k: 'land', text: 'すぐ近くに、新期造山帯の高い山脈がある。', link: 'landform.html#map/pac' }, { lv: 2, k: 'pyr' },
      { lv: 3, k: 'power' }, { lv: 3, k: 'lang', text: 'スペイン語を話す人が多い。', link: 'culture.html#off/es' }, { lv: 3, k: 'faith', text: 'カトリックの信者が多い。', link: 'culture.html#faith/cath' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'rank', items: ['copper.prod', 'silver.prod'], link: 'industry.html#res/copper' }, { lv: 4, k: 'hist', text: 'インカ帝国の中心があった国にある。' },
      { lv: 5, k: 'city', text: '太平洋に面した砂漠の首都。国の人口の3分の1ほどが集まる。', link: 'population.html#mega/prim' }] },
    { id: 'ラパス', k: 'BO', land: 'ボリビア', why: '南緯16度で赤道に近いのに、[[標高]]が約4000mと高いので、最も暖かい月でも10℃に届かない。気温の区分では[[ツンドラ気候]]になるが、[[年較差]]は5℃ほどしかない。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'faith', text: 'カトリックの信者が多い。', link: 'culture.html#faith/cath' }, { lv: 3, k: 'lang', text: 'スペイン語のほかに、先住民の言葉も公用語とする。', link: 'culture.html#lang/indig' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'land', text: '新期造山帯の高原にある。国は、海に面していない。', link: 'landform.html#map/pac' },
      { lv: 5, k: 'city', text: '標高約3600mの谷に広がる。政府が置かれた都市の中で、世界で最も高い所にある。' }] },
    { id: 'クライストチャーチ', k: 'NZ', land: 'ニュージーランド', why: '夏もすずしく、冬も寒すぎない[[西岸海洋性気候]]。1月が最も暖かいので、南半球だとわかる。', cards: [
      { lv: 2, k: 'land', text: '新期造山帯にあり、地震が多い。', link: 'landform.html#map/pac' }, { lv: 2, k: 'pyr' },
      { lv: 3, k: 'lang', text: '英語を話す人が多い。', link: 'culture.html#lang/germ' }, { lv: 3, k: 'power' }, { lv: 3, k: 'dens', text: '国の人口は、約530万人しかいない。' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'rank', items: ['sheep.exp'], link: 'agriculture.html#crop/sheep' },
      { lv: 5, k: 'city', text: '南北2つの大きな島のうち、南の島で最大の都市。2011年の地震で、大きな被害を受けた。', link: 'landform.html#map/pac' }] },
    { id: 'クアラルンプール', k: 'MY', land: 'マレーシア', why: '赤道に近く、一年じゅう暑く、どの月も雨が多い[[熱帯雨林気候]]。[[年較差]]は2℃もない。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'union', text: 'ASEANに加盟している。', link: 'culture.html#union/asean' }, { lv: 3, k: 'faith', text: 'イスラム教を国の宗教とし、仏教やヒンドゥー教の信者もいる。', link: 'culture.html#faith/sunni' },
      { lv: 4, k: 'rank', items: ['palm.prod', 'palm.exp'], link: 'agriculture.html#crop/palm' }, { lv: 4, k: 'lang', text: 'マレー語を国の言葉とし、中国系やインド系の人も多い。', link: 'culture.html#lang/austro' },
      { lv: 5, k: 'city', text: '2つの川が出会う所にある首都。すずの採掘で町が生まれた。高さ452mのツインタワーが立つ。' }] },
    { id: 'イキトス', k: 'PE', land: 'ペルー', why: '赤道に近く、一年じゅう暑く、どの月も雨が多い[[熱帯雨林気候]]。[[年較差]]は2℃もない。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'faith', text: 'カトリックの信者が多い。', link: 'culture.html#faith/cath' },
      { lv: 3, k: 'power' }, { lv: 3, k: 'lang', text: 'スペイン語を話す人が多い。', link: 'culture.html#off/es' }, { lv: 3, k: 'land', text: '大きな川が流れる、熱帯林の中の低い平野にある。' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'rank', items: ['silver.prod', 'tin.prod'], link: 'industry.html#res/silver' },
      { lv: 5, k: 'city', text: 'アマゾン川の上流にある港町。国のほかの地方とつながる道路がなく、船か飛行機で行く。' }] },
    { id: 'ヤンゴン', k: 'MM', land: 'ミャンマー', why: '夏の[[季節風]]が大雨を運び、冬に乾季がある[[熱帯モンスーン気候]]。7月だけで600mmをこえる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'union', text: 'ASEANに加盟している。', link: 'culture.html#union/asean' }, { lv: 3, k: 'top' }, { lv: 3, k: 'lang', text: 'シナ・チベット語族の言葉を話す人が多い。', link: 'culture.html#lang/sino' },
      { lv: 4, k: 'faith', text: '上座仏教の信者が多い。', link: 'culture.html#faith/thera' }, { lv: 4, k: 'hist', text: 'イギリスの植民地だった国で、1948年に独立した。', link: 'culture.html#nation/colony' },
      { lv: 5, k: 'city', text: '2006年まで首都だった、国で最大の都市。金色にかがやく仏塔、シュエダゴン・パゴダがある。' }] },
    { id: 'ケアンズ', k: 'AU', land: 'オーストラリア', why: '夏に雨がとても多く、冬に少ない[[熱帯モンスーン気候]]。1月と2月に雨が多いので、南半球だとわかる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'lang', text: '英語を話す人が多い。', link: 'culture.html#lang/germ' }, { lv: 3, k: 'dens', text: '国の人口密度は、1km²あたり約3.5人。とても低い。' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'rank', items: ['bauxite.prod', 'coal.exp'], link: 'industry.html#res/bauxite' }, { lv: 4, k: 'life', text: '近くの平野で、さとうきびの栽培がさかん。', link: 'agriculture.html#crop/cane' },
      { lv: 5, k: 'city', text: '世界最大のサンゴ礁、グレートバリアリーフの観光の入り口になる町。', link: 'environment.html#where/hit/reef' }] },
    { id: 'マイアミ', k: 'US', land: 'アメリカ合衆国', why: '夏に雨が多く、冬も少し雨がふる[[熱帯モンスーン気候]]。北緯26度で、最も寒い月でも20℃をこえる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'land', text: '海につき出た半島の、低く平らな土地にある。' }, { lv: 3, k: 'union', text: 'USMCAに加盟している。', link: 'culture.html#union/usmca' },
      { lv: 4, k: 'rank', items: ['cotton.exp', 'soy.exp'], link: 'agriculture.html#crop/cotton' }, { lv: 4, k: 'lang', text: '英語のほかに、スペイン語を話す人がとても多い。', link: 'culture.html#lang/latin' },
      { lv: 5, k: 'city', text: 'フロリダ半島の南東にある観光都市。キューバなど、中南米から来た人が多い。' }] },
    { id: 'ブラジリア', k: 'BR', land: 'ブラジル', why: '夏に雨が多く、6月から8月はほとんどふらない[[サバナ気候]]。標高が1000mをこえるので、どの月も24℃に届かない。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'faith', text: 'カトリックの信者が多い。', link: 'culture.html#faith/cath' },
      { lv: 3, k: 'power' }, { lv: 3, k: 'land', text: '海から遠い、標高1000mをこえる高原にある。' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'rank', items: ['soy.prod', 'cattle.exp'], link: 'agriculture.html#crop/soy' }, { lv: 4, k: 'lang', text: 'ポルトガル語を公用語とする。', link: 'culture.html#off/pt' },
      { lv: 5, k: 'city', text: '内陸を開発するために計画してつくられ、1960年に首都になった都市。上から見ると、飛行機の形をしている。', link: 'population.html#mega/polit' }] },
    { id: 'ダーウィン', k: 'AU', land: 'オーストラリア', why: '夏に雨が多く、冬はほとんどふらない[[サバナ気候]]。1月と2月に雨が多いので、南半球だとわかる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'lang', text: '英語を話す人が多い。', link: 'culture.html#lang/germ' }, { lv: 3, k: 'dens', text: '国の人口密度は、1km²あたり約3.5人。とても低い。' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'rank', items: ['iron.exp', 'cattle.exp'], link: 'industry.html#res/iron' }, { lv: 4, k: 'hist', text: '第二次世界大戦で、日本軍の空襲を受けた。' },
      { lv: 5, k: 'city', text: '国の北のはしにある港町。1974年のクリスマスに、サイクロンで大きな被害を受けた。' }] },
    { id: 'ニアメ', k: 'NE', land: 'ニジェール', why: '夏にだけ少し雨がふり、長い乾季がある[[ステップ気候]]。雨季が来る前の4月と5月が最も暑い。', cards: [
      { lv: 2, k: 'power' }, { lv: 2, k: 'faith', text: 'イスラム教のスンナ派の信者が多い。', link: 'culture.html#faith/sunni' },
      { lv: 3, k: 'land', text: '海から遠い内陸にあり、近くに高い山はない。', link: 'landform.html#map/shield+plat' }, { lv: 3, k: 'pyr' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'life', text: '大きな砂漠の南に広がるサヘルにあり、砂漠化が進んでいる。', link: 'environment.html#env/desert' }, { lv: 4, k: 'hist', text: 'フランスの植民地だった国で、1960年に独立した。', link: 'culture.html#nation/colony' },
      { lv: 5, k: 'city', text: 'サハラ砂漠の南にある、内陸国の首都。国と同じ名前の大きな川のほとりにある。' }] },
    { id: 'ラホール', k: 'PK', land: 'パキスタン', why: '夏の[[季節風]]で7月と8月に雨がふるが、一年の合計は少ない[[ステップ気候]]。5月から7月は30℃をこえる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'faith', text: 'イスラム教のスンナ派の信者が多い。', link: 'culture.html#faith/sunni' }, { lv: 3, k: 'life', text: '大きな川から水を引いた畑で、小麦や綿花をつくる。', link: 'agriculture.html#crop/cotton' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'hist', text: '1947年に、宗教のちがいから、となりの国と分かれて独立した国にある。', link: 'culture.html#nation/rel/kash' },
      { lv: 5, k: 'city', text: 'インダス川の支流ぞいの大都市。ムガル帝国の都だったことがあり、インドとの国境に近い。' }] },
    { id: 'デンヴァー', k: 'US', land: 'アメリカ合衆国', why: '雨の少ない[[ステップ気候]]。高い山脈の東の内陸にあるので、海からのしめった風が届きにくい。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'lang', text: '英語を話す人が多い。', link: 'culture.html#lang/germ' }, { lv: 3, k: 'union', text: 'USMCAに加盟している。', link: 'culture.html#union/usmca' },
      { lv: 4, k: 'rank', items: ['cattle.exp', 'wheat.exp'], link: 'agriculture.html#crop/cattle' }, { lv: 4, k: 'land', text: 'すぐ西に、新期造山帯の高い山脈がある。東には大平原が広がる。', link: 'landform.html#map/pac' },
      { lv: 5, k: 'city', text: 'ロッキー山脈の東のふもとにある都市。標高がちょうど1マイル（約1600m）なので、「マイル・ハイ・シティ」とよばれる。' }] },
    { id: 'ラスヴェガス', k: 'US', land: 'アメリカ合衆国', why: '一年を通して雨がほとんどない[[砂漠気候]]。年降水量は約100mmで、7月は34℃近くになる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'land', text: '山に囲まれた、砂漠の盆地にある。' }, { lv: 3, k: 'lang', text: '英語を話す人が多い。', link: 'culture.html#lang/germ' },
      { lv: 4, k: 'rank', items: ['gas.exp', 'rare.prod'], link: 'industry.html#res/gas' }, { lv: 4, k: 'union', text: 'USMCAに加盟している。', link: 'culture.html#union/usmca' }, { lv: 4, k: 'life', text: '1930年代に、近くの川に巨大なダムがつくられた。' },
      { lv: 5, k: 'city', text: '砂漠の中にある、カジノとショーで有名な観光都市。近くにフーヴァーダムがある。' }] },
    { id: 'アリススプリングス', k: 'AU', land: 'オーストラリア', why: '一年を通して雨が少ない[[砂漠気候]]。1月が最も暑いので、南半球だとわかる。海から遠いので、[[年較差]]が18℃近い。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'lang', text: '英語を話す人が多い。', link: 'culture.html#lang/germ' }, { lv: 3, k: 'dens', text: '国の人口密度は、1km²あたり約3.5人。とても低い。' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'rank', items: ['lithium.prod', 'iron.prod'], link: 'industry.html#res/lithium' }, { lv: 4, k: 'hist', text: 'まわりに、先住民のアボリジニが多くくらす土地がある。', link: 'culture.html#nation/native/abor' },
      { lv: 5, k: 'city', text: '大陸のほぼ中央にある町。先住民の聖地の巨大な岩、ウルル（エアーズロック）への入り口になる。', link: 'culture.html#nation/native/abor' }] },
    { id: 'マドリード', k: 'ES', land: 'スペイン', why: '夏に雨が少ない[[地中海性気候]]。7月と8月が暑いので、北半球だとわかる。内陸の高原なので、[[年較差]]が20℃近い。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'union', text: 'EUに加盟していて、通貨はユーロ。', link: 'culture.html#union/eu' }, { lv: 3, k: 'faith', text: 'カトリックの信者が多い。', link: 'culture.html#faith/cath' }, { lv: 3, k: 'land', text: '海から遠い、標高600mをこえる高原にある。' },
      { lv: 4, k: 'rank', items: ['olive.prod', 'grape.exp'], link: 'agriculture.html#crop/olive' }, { lv: 4, k: 'lang', text: 'ラテン語派の言葉を話す人が多い。', link: 'culture.html#lang/latin' },
      { lv: 5, k: 'city', text: 'イベリア半島のほぼ中央の高原にある首都。プラド美術館がある。' }] },
    { id: 'サンフランシスコ', k: 'US', land: 'アメリカ合衆国', why: '夏に雨がほとんどなく、冬に多い[[地中海性気候]]。沖を流れる寒流の[[カリフォルニア海流]]のせいで、夏もすずしい。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'lang', text: '英語を話す人が多い。', link: 'culture.html#lang/germ' }, { lv: 3, k: 'union', text: 'USMCAに加盟している。', link: 'culture.html#union/usmca' },
      { lv: 4, k: 'rank', items: ['car.prod', 'manu.prod'], link: 'industry.html#res/car' }, { lv: 4, k: 'land', text: 'プレートがずれる境界の断層に近く、1906年に大きな地震がおきた。', link: 'landform.html#map/slip' }, { lv: 4, k: 'life', text: '南の谷に、ICやソフトウェアの会社が集まっている。', link: 'industry.html#ind/tech' },
      { lv: 5, k: 'city', text: 'ゴールデンゲートブリッジがかかる港町。1849年のゴールドラッシュで、急に大きくなった。' }] },
    { id: 'クンミン', k: 'CN', land: '中国', why: '北緯25度だが、標高が約1900mと高いので、夏もすずしい[[温暖冬季少雨気候]]。雨は夏に集まる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'lang', text: 'シナ・チベット語族の言葉を話す人が多い。', link: 'culture.html#lang/sino' }, { lv: 3, k: 'dens', text: '国の人口は、約14億人。' },
      { lv: 4, k: 'rank', items: ['tea.prod', 'tin.prod'], link: 'agriculture.html#crop/tea' }, { lv: 4, k: 'land', text: '標高約1900mの高原にあり、東南アジアの国ぐにに近い。' },
      { lv: 5, k: 'city', text: '国の南西部の高原にある都市。一年じゅうおだやかな気候なので、「春の町（春城）」とよばれる。' }] },
    { id: 'チンタオ', k: 'CN', land: '中国', why: '夏の[[季節風]]が雨を運び、冬は乾く[[温暖冬季少雨気候]]。1月は0℃近くまで下がる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'lang', text: 'シナ・チベット語族の言葉を話す人が多い。', link: 'culture.html#lang/sino' }, { lv: 3, k: 'dens', text: '国の人口は、約14億人。' },
      { lv: 4, k: 'rank', items: ['ship.prod', 'alumi.prod'], link: 'industry.html#res/ship' }, { lv: 4, k: 'hist', text: '19世紀の末から、ヨーロッパの国が借りて港をつくった。' },
      { lv: 5, k: 'city', text: 'シャントン（山東）半島の港町。ドイツが借りていたころに始まった、ビールづくりで有名。' }] },
    { id: 'プレトリア', k: 'ZA', land: '南アフリカ共和国', why: '標高が約1300mと高いので、夏も暑すぎない。雨は夏に集まり、冬は乾く[[温暖冬季少雨気候]]。1月が暑いので、南半球だとわかる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'faith', text: 'キリスト教の信者が多い。', link: 'culture.html#faith/prot' },
      { lv: 3, k: 'power' }, { lv: 3, k: 'top' }, { lv: 3, k: 'land', text: '内陸の、標高1300mほどの高原にある。' },
      { lv: 4, k: 'rank', items: ['platinum.prod', 'chrome.prod'], link: 'industry.html#res/platinum' }, { lv: 4, k: 'hist', text: '1990年代のはじめまで、人種隔離政策がとられていた国にある。', link: 'culture.html#nation/colony/apar' },
      { lv: 5, k: 'city', text: '政府と各国の大使館が集まる、行政の首都。国会は、約1300kmはなれた南西の都市にある。' }] },
    { id: '那覇', k: 'JP', land: '日本', why: '夏は高温で、梅雨と台風で雨がふえる[[温暖湿潤気候]]。暖流の[[黒潮]]に近い島なので、最も寒い月でも17℃ある。', cards: [
      { lv: 2, k: 'power' }, { lv: 2, k: 'land', text: '新期造山帯にそってならぶ島の1つにある。', link: 'landform.html#map/pac' },
      { lv: 3, k: 'pyr' }, { lv: 3, k: 'dens', text: '国の人口は約1億2000万人で、へり続けている。' },
      { lv: 4, k: 'rank', items: ['car.prod', 'ship.prod'], link: 'industry.html#res/car' }, { lv: 4, k: 'life', text: '台風が多く、強い風にたえる家がつくられてきた。さとうきびの栽培がさかん。', link: 'agriculture.html#crop/cane' },
      { lv: 5, k: 'city', text: '琉球王国が栄えた島の都市。王の城だった首里城がある。' }] },
    { id: 'ニューオーリンズ', k: 'US', land: 'アメリカ合衆国', why: '夏は高温で、一年を通して雨がふる[[温暖湿潤気候]]。南に暖かい海があるので、冬も10℃を下回らない。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'lang', text: '英語を話す人が多い。', link: 'culture.html#lang/germ' }, { lv: 3, k: 'union', text: 'USMCAに加盟している。', link: 'culture.html#union/usmca' },
      { lv: 4, k: 'rank', items: ['maize.exp', 'soy.exp'], link: 'agriculture.html#crop/maize' }, { lv: 4, k: 'land', text: '大きな川が土を運んでできた低地にあり、海面より低い所もある。' },
      { lv: 5, k: 'city', text: 'ミシシッピ川の河口に近い港町。ジャズが生まれた町で、2005年のハリケーンで大きな被害を受けた。', link: 'trade.html#move/river/missi' }] },
    { id: 'シドニー', k: 'AU', land: 'オーストラリア', why: '夏は暑く、一年を通して雨がふる[[温暖湿潤気候]]。1月が最も暑いので、南半球だとわかる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'land', text: '西へ行くと、古期造山帯のなだらかな山脈がある。', link: 'landform.html#map/old' },
      { lv: 3, k: 'power' }, { lv: 3, k: 'lang', text: '英語を話す人が多い。', link: 'culture.html#lang/germ' }, { lv: 3, k: 'dens', text: '国の人口密度は、1km²あたり約3.5人。とても低い。' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'rank', items: ['coal.exp', 'sheep.exp'], link: 'industry.html#res/coal' },
      { lv: 5, k: 'city', text: '国で最大級の都市。港に、貝がらや船の帆のような屋根のオペラハウスがある。' }] },
    { id: 'ベルリン', k: 'DE', land: 'ドイツ', why: '夏はすずしく、一年を通して雨がふる[[西岸海洋性気候]]。海から少しはなれているので、冬は1℃くらいまで下がる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'land', text: '氷河におおわれていたことがある、平らな土地にある。' },
      { lv: 3, k: 'power' }, { lv: 3, k: 'union', text: 'EUに加盟していて、通貨はユーロ。', link: 'culture.html#union/eu' }, { lv: 3, k: 'faith', text: 'プロテスタントとカトリックの、どちらの信者も多い国にある。', link: 'culture.html#faith/prot' },
      { lv: 4, k: 'rank', items: ['beet.prod', 'manu.prod'], link: 'industry.html#res/manu' }, { lv: 4, k: 'lang', text: 'ゲルマン語派の言葉を話す人が多い。', link: 'culture.html#lang/germ' },
      { lv: 5, k: 'city', text: '東西に分かれていた国の首都。町を2つに分けていた壁は、1989年に開かれた。' }] },
    { id: 'メルボルン', k: 'AU', land: 'オーストラリア', why: '夏も暑すぎず、一年を通して少しずつ雨がふる[[西岸海洋性気候]]。1月と2月が最も暖かいので、南半球だとわかる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'lang', text: '英語を話す人が多い。', link: 'culture.html#lang/germ' }, { lv: 3, k: 'dens', text: '国の人口密度は、1km²あたり約3.5人。とても低い。' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'rank', items: ['sheep.exp', 'gold.prod'], link: 'agriculture.html#crop/sheep' }, { lv: 4, k: 'hist', text: '1850年代のゴールドラッシュで、急に大きくなった。' },
      { lv: 5, k: 'city', text: '大陸の南東にある大都市。今の首都ができる1927年まで、かわりに国会が置かれていた。' }] },
    { id: 'ボゴタ', k: 'CO', land: 'コロンビア', why: '北緯5度で赤道に近いのに、[[標高]]が約2500mと高いので、一年じゅう14℃くらいしかない。[[年較差]]は1℃ほど。気温と雨の区分では[[西岸海洋性気候]]になる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'faith', text: 'カトリックの信者が多い。', link: 'culture.html#faith/cath' },
      { lv: 3, k: 'power' }, { lv: 3, k: 'lang', text: 'スペイン語を話す人が多い。', link: 'culture.html#off/es' }, { lv: 3, k: 'land', text: '新期造山帯の山脈の中の、高い盆地にある。', link: 'landform.html#map/pac' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'rank', items: ['coffee.prod', 'coffee.exp'], link: 'agriculture.html#crop/coffee' }, { lv: 4, k: 'life', text: '近くの高原で花を育てる。国の切り花の輸出は、世界で2番目に多い。', link: 'trade.html#goods/flower' },
      { lv: 5, k: 'city', text: 'アンデス山脈の北部の、標高約2600mの盆地にある首都。南アメリカ大陸の北西のはしの国にある。' }] },
    { id: '札幌', k: 'JP', land: '日本', why: '冬は平均−3℃くらいまで下がり、夏は20℃をこえる[[亜寒帯湿潤気候]]。冬も、[[季節風]]が日本海をわたって雪をふらせる。', cards: [
      { lv: 2, k: 'power' }, { lv: 2, k: 'land', text: '新期造山帯にある島の、平野にある。', link: 'landform.html#map/pac' },
      { lv: 3, k: 'pyr' }, { lv: 3, k: 'dens', text: '国の人口は約1億2000万人で、へり続けている。' },
      { lv: 4, k: 'rank', items: ['car.prod', 'ship.prod'], link: 'industry.html#res/car' }, { lv: 4, k: 'hist', text: '19世紀の後半に、道が碁盤の目のように交わる町として計画された。' },
      { lv: 5, k: 'city', text: '北海道の中心になる都市。1972年に、冬のオリンピックが開かれた。' }] },
    { id: 'ウィニペグ', k: 'CA', land: 'カナダ', why: '冬は−17℃まで下がり、夏は19℃近くになる[[亜寒帯湿潤気候]]。海から遠い内陸なので、[[年較差]]が36℃もある。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'land', text: '安定陸塊の平らな土地にあり、近くに高い山はない。', link: 'landform.html#map/shield+plat' },
      { lv: 3, k: 'power' }, { lv: 3, k: 'top' }, { lv: 3, k: 'dens', text: '国の人口密度は、1km²あたり約4.4人。とても低い。' },
      { lv: 4, k: 'union', text: 'USMCAに加盟している。', link: 'culture.html#union/usmca' }, { lv: 4, k: 'rank', items: ['wheat.exp'], link: 'agriculture.html#crop/wheat' }, { lv: 4, k: 'life', text: 'まわりに、春にまいて秋にとる春小麦の大産地が広がる。', link: 'agriculture.html#crop/wheat' },
      { lv: 5, k: 'city', text: '大陸のほぼ中央、プレーリーの東のはしにある都市。鉄道が通って、穀物の取引で栄えた。' }] },
    { id: 'ヤクーツク', k: 'RU', land: 'ロシア', why: '冬は−37℃近く、夏は20℃近くになり、[[年較差]]が56℃をこえる[[亜寒帯湿潤気候]]。雨や雪は少ない。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'faith', text: '正教会の信者が多い。', link: 'culture.html#faith/orth' }, { lv: 3, k: 'dens', text: '国の人口密度は、1km²あたり約9人。とても低い。' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'rank', items: ['diamond.prod', 'gold.prod'], link: 'industry.html#res/diamond' }, { lv: 4, k: 'lang', text: 'スラブ語派の言葉を話し、キリル文字で書く。', link: 'culture.html#lang/slav' }, { lv: 4, k: 'land', text: '地下に永久凍土が広がり、くいの上に建てた建物が多い。', link: 'environment.html#where/hit/perma' },
      { lv: 5, k: 'city', text: 'レナ川ぞいの、永久凍土の上にある都市。人口20万人をこえる都市の中で、世界で最も寒い。', link: 'environment.html#where/hit/perma' }] },
    { id: 'イルクーツク', k: 'RU', land: 'ロシア', why: '冬は−18℃近くまで下がって雪が少なく、雨は夏に集まる[[亜寒帯冬季少雨気候]]。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'faith', text: '正教会の信者が多い。', link: 'culture.html#faith/orth' }, { lv: 3, k: 'dens', text: '国の人口密度は、1km²あたり約9人。とても低い。' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'rank', items: ['alumi.prod', 'gas.prod'], link: 'industry.html#res/alumi' }, { lv: 4, k: 'lang', text: 'スラブ語派の言葉を話し、キリル文字で書く。', link: 'culture.html#lang/slav' }, { lv: 4, k: 'life', text: '世界で最も長い鉄道が通る。', link: 'trade.html#move/rail/siber' },
      { lv: 5, k: 'city', text: '世界で最も深い湖、バイカル湖の近くにある都市。湖から流れ出る川のほとりにある。' }] },
    { id: 'チタ', k: 'RU', land: 'ロシア', why: '冬は−25℃近くまで下がって雪がほとんどなく、雨は夏に集まる[[亜寒帯冬季少雨気候]]。[[年較差]]が44℃もある。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'faith', text: '正教会の信者が多い。', link: 'culture.html#faith/orth' }, { lv: 3, k: 'dens', text: '国の人口密度は、1km²あたり約9人。とても低い。' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'rank', items: ['wheat.exp', 'gold.prod'], link: 'agriculture.html#crop/wheat' }, { lv: 4, k: 'lang', text: 'スラブ語派の言葉を話し、キリル文字で書く。', link: 'culture.html#lang/slav' }, { lv: 4, k: 'life', text: '世界で最も長い鉄道が通る。', link: 'trade.html#move/rail/siber' },
      { lv: 5, k: 'city', text: 'バイカル湖より東にある、シベリア鉄道の町。19世紀に、反乱をおこした貴族たちが流された。', link: 'trade.html#move/rail/siber' }] },
    { id: 'ウラジオストク', k: 'RU', land: 'ロシア', why: '冬は大陸からの乾いた[[季節風]]で寒く、雨は夏に集まる[[亜寒帯冬季少雨気候]]。海に面しているので、7月より8月が暖かい。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'faith', text: '正教会の信者が多い。', link: 'culture.html#faith/orth' }, { lv: 3, k: 'dens', text: '国の人口密度は、1km²あたり約9人。とても低い。' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'rank', items: ['oil.exp', 'coal.exp'], link: 'industry.html#res/coal' }, { lv: 4, k: 'lang', text: 'スラブ語派の言葉を話し、キリル文字で書く。', link: 'culture.html#lang/slav' },
      { lv: 5, k: 'city', text: '日本海に面した港町。モスクワから約9300km続く、シベリア鉄道の東の終点。', link: 'trade.html#move/rail/siber' }] },
    { id: 'シェンヤン', k: 'CN', land: '中国', why: '冬は−11℃まで下がって乾き、雨は夏に集まる[[亜寒帯冬季少雨気候]]。夏は25℃近くになる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'lang', text: 'シナ・チベット語族の言葉を話す人が多い。', link: 'culture.html#lang/sino' }, { lv: 3, k: 'dens', text: '国の人口は、約14億人。' },
      { lv: 4, k: 'rank', items: ['steel.prod', 'coal.prod'], link: 'industry.html#res/steel' }, { lv: 4, k: 'life', text: '近くでとれる鉄鉱石や石炭を使って、重工業が発展した。', link: 'industry.html#ind/ore' },
      { lv: 5, k: 'city', text: '国の東北地方で最大級の都市。17世紀に、清のもとになった国の都が置かれ、宮殿が残る。' }] },
    { id: 'ウトキアグヴィク', k: 'US', land: 'アメリカ合衆国', why: '最も暖かい7月でも10℃に届かない[[ツンドラ気候]]。北緯71度の海ぞいで、冬は−24℃まで下がる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'lang', text: '英語を話す人が多い。', link: 'culture.html#lang/germ' }, { lv: 3, k: 'union', text: 'USMCAに加盟している。', link: 'culture.html#union/usmca' },
      { lv: 4, k: 'rank', items: ['oil.prod', 'gas.exp'], link: 'industry.html#res/oil' }, { lv: 4, k: 'life', text: '先住民が、今もクジラをとってくらしている。', link: 'culture.html#lang/indig' },
      { lv: 5, k: 'city', text: 'アラスカ州の北のはし、北極海に面した町。冬は、太陽がのぼらない日が2か月ほど続く。' }] },
    { id: 'ヌーク', k: 'GL', land: 'グリーンランド', why: '最も暖かい月でも7℃ほどの[[ツンドラ気候]]。海に面しているので、冬は−9℃くらいまでしか下がらない。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'faith', text: 'プロテスタントの信者が多い。', link: 'culture.html#faith/prot' },
      { lv: 3, k: 'power' }, { lv: 3, k: 'land', text: '古い岩石の安定陸塊にあり、海岸にフィヨルドが多い。', link: 'landform.html#map/shield' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'lang', text: 'イヌイットの言葉を公用語とする。', link: 'culture.html#lang/indig' }, { lv: 4, k: 'dens', text: '人口は、全体でも約5万6000人しかいない。' },
      { lv: 5, k: 'city', text: '世界最大の島にある、自治政府の中心都市。島の約8割は、厚い氷床におおわれている。' }] },
    { id: 'ディクソン', k: 'RU', land: 'ロシア', why: '最も暖かい8月でも6℃ほどの[[ツンドラ気候]]。北緯73度の海ぞいで、冬は−24℃まで下がる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'faith', text: '正教会の信者が多い。', link: 'culture.html#faith/orth' }, { lv: 3, k: 'dens', text: '国の人口密度は、1km²あたり約9人。とても低い。' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'rank', items: ['gas.prod', 'nickel.prod'], link: 'industry.html#res/nickel' }, { lv: 4, k: 'lang', text: 'スラブ語派の言葉を話し、キリル文字で書く。', link: 'culture.html#lang/slav' }, { lv: 4, k: 'life', text: '海の氷がとける夏に、大陸の北をまわる船が通る。', link: 'trade.html#route/arctic' },
      { lv: 5, k: 'city', text: 'エニセイ川の河口に近い、北極海の港町。ユーラシア大陸の町の中で、最も北にある。', link: 'trade.html#route/arctic' }] }
  ],

  /* 図に出す名前と色。色はそれぞれの単元と同じ */
  /* まちがえたときに「ちがい」の下に出す「なぜ」。game.js の reason が、ちがいの向き（夏か冬か、暑いか寒いか、雨が多いか少ないか）に合う行だけを使う。
   * high は標高が高い都市（気温が低い理由になる）。because は [いつ・どうちがうか, 都市, 理由]。文の前に「◯◯は、」が付く。合う行がなければ、まちがえた都市の why を出す。
   * 内容は、上の why と気候区分のページ（climate-content.js）の説明にそろえてある */
  high: { ラパス: '約4000m', ボゴタ: '約2500m', メキシコシティ: '約2300m', アディスアベバ: '2000m以上', クンミン: '約1900m', デンヴァー: '約1600m', ウランバートル: '約1300m', プレトリア: '約1300m', ブラジリア: '1000m以上' },
  because: [
    ['冬暖', 'ロンドン パリ レイキャヴィーク', '暖流の上を通った偏西風が吹くので、冬も冷えこまない。'],
    ['冬暖', 'ヘルシンキ ベルリン', '暖流と偏西風の影響が届くので、緯度のわりに冬の寒さがゆるい。'],
    ['冬暖', 'リスボン サンフランシスコ', '海から偏西風が吹くので、冬も冷えこまない。'],
    ['冬暖', '那覇', '暖流の黒潮に近い島なので、冬も暖かい。'],
    ['冬暖', 'ニューオーリンズ マイアミ', '近くに暖かい海があるので、冬も冷えこまない。'],
    ['冬暖', 'ヌーク', '海に面しているので、冬の寒さがゆるい。'],
    ['冬寒', 'ヤクーツク チタ イルクーツク ウランバートル ウィニペグ', '海から遠い内陸にあるので、冬にとても冷えこむ。'],
    ['冬寒', 'モスクワ デンヴァー マドリード', '海から遠い内陸にあるので、冬に冷えこむ。'],
    ['冬寒', 'シェンヤン ウラジオストク チンタオ シャンハイ 札幌 東京', '冬に大陸から冷たい季節風が吹くので、寒くなる。'],
    ['冬寒', 'モントリオール シカゴ ニューヨーク', '冬に大陸の冷たい空気におおわれるので、寒くなる。'],
    ['冬寒', 'ウトキアグヴィク ディクソン', '冬に太陽がのぼらない時期があるので、とても冷えこむ。'],
    ['夏暑', 'リヤド アスワン ラスヴェガス アリススプリングス', '雲が少なく日ざしが強いので、夏はとても暑い。'],
    ['夏暑', 'ラホール ニアメ', '雨季が来る前に、雲の少ない暑い時期がある。'],
    ['夏暑', '東京 シャンハイ 那覇 チンタオ シェンヤン', '夏に海から暖かく湿った季節風が吹くので、暑くなる。'],
    ['夏暑', 'ヤクーツク チタ イルクーツク ウランバートル ウィニペグ モスクワ デンヴァー マドリード シカゴ', '海から遠い内陸にあるので、夏は気温が上がりやすい。'],
    ['夏涼', 'リマ', '沖を寒流が流れるので、赤道に近くても気温が上がらない。'],
    ['夏涼', 'サンフランシスコ', '沖を寒流が流れるので、夏もすずしい。'],
    ['夏涼', 'ロンドン パリ レイキャヴィーク ベルリン ヘルシンキ クライストチャーチ メルボルン', '海の影響を受けるので、夏もすずしい。'],
    ['夏涼', 'ヌーク ウトキアグヴィク ディクソン', '高緯度で太陽の熱が弱いので、夏もすずしい。'],
    ['夏乾', 'サンティアゴ パース リスボン イスタンブール ケープタウン マドリード サンフランシスコ', '夏に亜熱帯高圧帯におおわれるので、雨が少ない。'],
    ['夏乾 冬乾', 'リヤド アスワン アリススプリングス', '亜熱帯高圧帯におおわれるので、一年を通して雨が少ない。'],
    ['夏乾 冬乾', 'リマ', '沖を寒流が流れて上昇気流がおきにくいので、雨がほとんどない。'],
    ['夏乾 冬乾', 'デンヴァー ラスヴェガス', '山脈が海からの湿った風をさえぎるので、雨が少ない。'],
    ['夏乾 冬乾', 'ダカール ニアメ', '雨を降らせる赤道低圧帯が夏の短い間しか届かないので、雨が少ない。'],
    ['冬乾', 'イルクーツク チタ ウランバートル', '冬にシベリア高気圧におおわれるので、雪が少ない。'],
    ['夏乾', 'ウランバートル', '海から遠い内陸にあるので、雨が少ない。'],
    ['夏乾 冬乾', 'ウトキアグヴィク ディクソン ヤクーツク', '寒くて空気にふくまれる水蒸気が少ないので、雨や雪が少ない。'],
    ['冬乾', 'バンコク コルカタ ヤンゴン ラホール クンミン チンタオ シャンハイ シェンヤン ウラジオストク', '冬に大陸から乾いた季節風が吹くので、雨が少ない。'],
    ['冬乾', '東京', '冬に山をこえた乾いた季節風が吹くので、雨が少ない。'],
    ['冬乾', 'ブラジリア ダーウィン ケアンズ ハバナ メキシコシティ アディスアベバ プレトリア', '冬に亜熱帯高圧帯の影響を受けるので、雨が少ない。'],
    ['夏雨 冬雨', 'シンガポール クアラルンプール イキトス', '一年じゅう赤道低圧帯の下にあるので、いつも雨が多い。'],
    ['夏雨', 'バンコク コルカタ ヤンゴン ラホール クンミン チンタオ シャンハイ シェンヤン ウラジオストク', '夏に海から湿った季節風が吹くので、雨が多い。'],
    ['夏雨', '東京', '梅雨と台風、秋雨で雨がふえる。'],
    ['夏雨', '那覇', '梅雨と台風で雨がふえる。'],
    ['夏雨', 'マナウス ブラジリア ダーウィン ケアンズ メキシコシティ アディスアベバ ダカール ニアメ', '夏に赤道低圧帯が近づくので、雨がふえる。'],
    ['夏雨 冬雨', 'ロンドン パリ ベルリン レイキャヴィーク', '偏西風が海の湿った空気を運ぶので、一年を通して雨がふる。'],
    ['冬雨', 'サンティアゴ パース リスボン イスタンブール ケープタウン サンフランシスコ', '冬に偏西風と低気圧の影響を受けるので、雨がふえる。'],
    ['冬雨', '札幌', '冬に季節風が日本海をわたって、雪を降らせる。']
  ],
  power: { coal: ['石炭', '#6f5bd0'], gas: ['ガス・石油', '#e4552f'], hydro: ['水力', '#56b4ff'], nuke: ['原子力', '#ffc2dc'], wind: ['風力・太陽光', '#f2d21c'], geo: ['地熱', '#0f9d8a'], bio: ['バイオマスなど', '#a9b4b9'] },
  goods: {
    copper: ['銅', '#bb5c43'], iron: ['鉄鉱石', '#bb5c43'], gold: ['金', '#bb5c43'], ore: ['鉱石', '#bb5c43'], alumi: ['アルミニウム', '#bb5c43'], metal: ['金属', '#bb5c43'], steel: ['鉄鋼', '#bb5c43'], gem: ['金・宝石', '#bb5c43'], coal: ['石炭', '#f2a02e'], gas: ['天然ガス', '#f2a02e'], oil: ['原油', '#f2a02e'], petro: ['石油製品', '#f2a02e'],
    fruit: ['野菜・果物', '#55d69a'], fish: ['魚介類', '#55d69a'], coffee: ['コーヒー豆', '#55d69a'], foods: ['食料品', '#55d69a'], flower: ['切り花', '#55d69a'], soy: ['大豆', '#55d69a'], rice: ['米', '#55d69a'], corn: ['とうもろこし', '#55d69a'], dairy: ['乳製品', '#55d69a'], meat: ['肉類', '#55d69a'], tobacco: ['たばこ', '#55d69a'], drink: ['酒・飲み物', '#55d69a'], wood: ['木材・紙', '#55d69a'], mach: ['機械類', '#3b9ff2'], car: ['自動車', '#3b9ff2'], precis: ['精密機械', '#3b9ff2'], ship: ['船・飛行機', '#3b9ff2'], chem: ['化学製品', '#8a68f2'], pharma: ['医薬品', '#8a68f2'], textile: ['布・はきもの', '#f26fb6'], clothes: ['衣類', '#f26fb6']
  },
  rank: { 'copper.prod': '銅鉱の産出', 'lithium.prod': 'リチウムの産出', 'iron.exp': '鉄鉱石の輸出', 'sheep.exp': '羊毛の輸出', 'olive.exp': 'オリーブ油の輸出', 'oil.exp': '原油の輸出', 'date.prod': 'なつめやしの生産', 'rubber.exp': '天然ゴムの輸出', 'rice.exp': '米の輸出', 'silver.prod': '銀鉱の産出', 'maize.exp': 'とうもろこしの輸出', 'gas.prod': '天然ガスの産出', 'oil.prod': '原油の産出', 'platinum.prod': '白金の産出', 'chrome.prod': 'クロムの産出', 'steel.prod': '粗鋼の生産', 'car.prod': '自動車の生産', 'ship.prod': '船の生産', 'soy.exp': '大豆の輸出', 'soy.prod': '大豆の生産', 'coffee.prod': 'コーヒー豆の生産', 'milk.prod': '牛乳の生産', 'olive.prod': 'オリーブの生産', 'grape.exp': 'ワインの輸出', 'beet.prod': 'てんさいの生産', 'wheat.exp': '小麦の輸出', 'palm.prod': 'パーム油の生産', 'palm.exp': 'パーム油の輸出', 'tin.prod': 'すず鉱の産出', 'bauxite.prod': 'ボーキサイトの産出', 'coal.exp': '石炭の輸出', 'coal.prod': '石炭の産出', 'cotton.exp': '綿花の輸出', 'cattle.exp': '牛肉の輸出', 'gas.exp': '天然ガスの輸出', 'rare.prod': 'レアアースの産出', 'iron.prod': '鉄鉱石の産出', 'manu.prod': '工業製品の生産', 'tea.prod': '茶の生産', 'alumi.prod': 'アルミニウムの生産', 'gold.prod': '金鉱の産出', 'diamond.prod': 'ダイヤモンドの産出', 'nickel.prod': 'ニッケル鉱の産出', 'coffee.exp': 'コーヒー豆の輸出' }
};
