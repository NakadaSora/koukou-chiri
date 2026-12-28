/* 都市あてゲーム「どこの都市？」のルールと、都市ごとのカード。都市やヒントを直すときはこのファイルだけを触る（国の数字は tools/build_game.py が作る game-stats.js）
 *
 * cities の1つは { id（stations.js の name）, k（国の記号）, land（国名）, why（答え合わせで出す、気候の説明）, cards }
 * cards の1枚は { lv, k, text, link }
 *   lv    2 弱いヒント / 3 中くらい / 4 強いヒント / 5 決め手（その都市だけの特徴）。1枚目は、いつも雨温図。2〜5枚目は、同じ lv の中から1枚ずつランダムに出す。最初に3枚（雨温図と、2と3）を配り、4と5は引いたときに出る。
 *         同じ種類のカードでも、国によって強さがちがう（発電は、地熱の多いアイスランドでは強いヒント）ので、都市ごとに決める
 *   k     種類（下の kinds）。text のないものは、game-stats.js の数字から図を作る
 *   items rank（世界での順位）に出す品目
 *   link  答え合わせで出す、くわしい単元への行き先。書かなければ kinds の link を使う（{k} は国の記号）
 * why の気候は [[◯◯気候]] と1回だけ書く。記号（Cfa など）は、stations.js の k から自動で後ろに付く
 * 文には、国名と都市名を書かない（答えになるため） */
window.GAME = {
  per: 5,                                       // 1ゲームの都市の数
  deal: 3,                                      // 最初に配るカードの数（雨温図、弱いヒント、中くらいのヒント）
  max: [5000, 3750, 2500],                      // 配られたカードだけ、あと1枚、あと2枚引いて答えたときの満点
  again: 1000,                                  // 1回まちがえたあと、2回目で当てたときの点（カードの数に関係なく同じ）
  choices: 8,                                   // 地図に出す候補の都市の数（正解をふくむ）
  kinds: {
    rain: { name: '雨温図' },
    land: { name: '地形' },
    pyr: { name: '人口ピラミッド', link: 'population.html#pyr/{k}' },
    power: { name: '発電の内わけ', link: 'industry.html#power/{k}' },
    jobs: { name: '働く人の割合', link: 'trade.html#serv' },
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
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' }, { lv: 2, k: 'jobs' },
      { lv: 3, k: 'top' }, { lv: 3, k: 'faith', text: 'カトリックの信者が多い。', link: 'culture.html#faith/cath' }, { lv: 3, k: 'rank', items: ['olive.exp'], link: 'agriculture.html#crop/olive' },
      { lv: 4, k: 'union', text: 'EUに加盟していて、通貨はユーロ。', link: 'culture.html#union/eu' }, { lv: 4, k: 'hist', text: '大航海時代に栄え、ブラジルを植民地にした国にある。' },
      { lv: 5, k: 'city', text: 'テージョ川の河口にある首都。ヨーロッパ大陸の首都の中で、最も西にある。' }] },
    { id: 'リヤド', k: 'SA', land: 'サウジアラビア', why: '一年を通して雨がほとんどない[[砂漠気候]]。夏の月平均気温は35℃をこえる。', cards: [
      { lv: 2, k: 'land', text: '安定陸塊の上の、砂漠の高原にある。', link: 'landform.html#map/shield+plat' }, { lv: 2, k: 'pyr' },
      { lv: 3, k: 'lang', text: 'アラビア語を話す人が多い。', link: 'culture.html#lang/afro' }, { lv: 3, k: 'faith', text: 'イスラム教のスンナ派の信者が多い。', link: 'culture.html#faith/sunni' }, { lv: 3, k: 'power' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'rank', items: ['oil.exp', 'date.prod'], link: 'industry.html#res/oil' },
      { lv: 5, k: 'city', text: '内陸にある首都。同じ国の西部に、イスラム教の聖地メッカがある。' }] },
    { id: 'バンコク', k: 'TH', land: 'タイ', why: '一年じゅう暑く、雨季と乾季がはっきり分かれる[[サバナ気候]]。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' }, { lv: 2, k: 'jobs' },
      { lv: 3, k: 'faith', text: '上座仏教の信者が多い。', link: 'culture.html#faith/thera' }, { lv: 3, k: 'top' },
      { lv: 4, k: 'rank', items: ['rubber.exp', 'rice.exp'], link: 'agriculture.html#crop/rubber' }, { lv: 4, k: 'hist', text: 'まわりの国が植民地になる中で、独立を保った国にある。' },
      { lv: 5, k: 'city', text: 'チャオプラヤ川の三角州にある首都。人口がとびぬけて多いプライメートシティ。', link: 'population.html#mega/size' }] },
    { id: 'ウランバートル', k: 'MN', land: 'モンゴル', why: '雨の少ない[[ステップ気候]]。海から遠い内陸なので、冬は−20℃まで下がり、[[年較差]]が大きい。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' }, { lv: 2, k: 'jobs' },
      { lv: 3, k: 'faith', text: 'チベット仏教の信者が多い。', link: 'culture.html#faith/tibet' }, { lv: 3, k: 'dens', text: '国の人口密度は、1km²あたり約2.3人。世界でもとくに低い。' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'life', text: '草原で家畜を放牧し、ゲルという移動式の住居でくらす人がいる。', link: 'agriculture.html#map/nomad' },
      { lv: 5, k: 'city', text: '標高約1300mの内陸の首都。国の人口のおよそ半分が集まる。' }] },
    { id: 'メキシコシティ', k: 'MX', land: 'メキシコ', why: '北緯19度なのに、[[標高]]が高いので、どの月も平均20℃に届かない。雨は夏に集まる[[温暖冬季少雨気候]]。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' }, { lv: 2, k: 'jobs' },
      { lv: 3, k: 'land', text: '新期造山帯の高原にあり、標高は2000mをこえる。', link: 'landform.html#map/pac' }, { lv: 3, k: 'faith', text: 'カトリックの信者が多い。', link: 'culture.html#faith/cath' }, { lv: 3, k: 'top' },
      { lv: 4, k: 'rank', items: ['silver.prod'], link: 'industry.html#res/silver' }, { lv: 4, k: 'union', text: 'USMCAに加盟していて、輸出の8割ほどがアメリカ合衆国へ向かう。', link: 'culture.html#union/usmca' },
      { lv: 5, k: 'city', text: 'アステカ王国の都があった盆地の首都。湖を干拓した土地に広がる。' }] },
    { id: 'アディスアベバ', k: 'ET', land: 'エチオピア', why: '北緯9度で赤道に近いので、[[年較差]]は3℃ほどしかない。[[標高]]が高いので、一年じゅうすずしい。雨は夏に集まる[[温暖冬季少雨気候]]。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'jobs' },
      { lv: 3, k: 'power' }, { lv: 3, k: 'faith', text: '古くからのキリスト教と、イスラム教の信者が多い。', link: 'culture.html#faith/orth' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'land', text: 'プレートが広がる境界の、大地溝帯に近い高原にある。', link: 'landform.html#map/spread' },
      { lv: 5, k: 'city', text: '標高2000mをこえる高原の首都。アフリカ連合（AU）の本部がある。', link: 'culture.html#union/au' }] },
    { id: 'レイキャヴィーク', k: 'IS', land: 'アイスランド', why: '北緯64度なのに、暖流の[[北大西洋海流]]のおかげで、どの月も平均0℃を下回らない[[西岸海洋性気候]]。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'jobs' }, { lv: 2, k: 'faith', text: 'プロテスタントの信者が多い。', link: 'culture.html#faith/prot' },
      { lv: 3, k: 'lang', text: 'ゲルマン語派の言葉を話す人が多い。', link: 'culture.html#lang/germ' }, { lv: 3, k: 'dens', text: '国の人口は、約40万人しかいない。' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'power' },
      { lv: 5, k: 'city', text: '世界で最も北にある、国の首都。プレートが広がる境界が、陸の上にあらわれた島にある。', link: 'landform.html#map/spread' }] },
    { id: 'シカゴ', k: 'US', land: 'アメリカ合衆国', why: '冬は寒く、夏は暑い[[亜寒帯湿潤気候]]。一年を通して雨がふる。', cards: [
      { lv: 2, k: 'land', text: '安定陸塊の平らな土地にあり、近くに高い山はない。', link: 'landform.html#map/shield+plat' }, { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'lang', text: '英語を話す人が多い。', link: 'culture.html#lang/germ' }, { lv: 3, k: 'top' },
      { lv: 4, k: 'rank', items: ['maize.exp', 'gas.prod'], link: 'agriculture.html#crop/maize' }, { lv: 4, k: 'life', text: '近くに、とうもろこしと大豆の大産地が広がる。', link: 'agriculture.html#crop/maize' },
      { lv: 5, k: 'city', text: 'ミシガン湖の南西の岸にある大都市。穀物の取引の中心として栄えた。' }] },
    { id: 'シンガポール', k: 'SG', land: 'シンガポール', why: '赤道のすぐ近くで、一年じゅう暑く、どの月も雨が多い[[熱帯雨林気候]]。[[年較差]]は2℃もない。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'union', text: 'ASEANに加盟している。', link: 'culture.html#union/asean' }, { lv: 3, k: 'jobs' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'lang', text: '英語、中国語、マレー語、タミル語の4つを公用語にしている。', link: 'culture.html#off/en' }, { lv: 4, k: 'dens', text: '国の人口密度は、1km²あたり約8600人。とびぬけて高い。' },
      { lv: 5, k: 'city', text: 'マラッカ海峡の出入り口にある、島の都市国家。中継貿易の港として栄えた。', link: 'population.html#mega/port' }] },
    { id: 'マナウス', k: 'BR', land: 'ブラジル', why: '一年じゅう暑く、雨の少ない時期が短い[[熱帯モンスーン気候]]。7月から9月に雨がへるので、南半球の乾季だとわかる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'jobs' },
      { lv: 3, k: 'power' }, { lv: 3, k: 'faith', text: 'カトリックの信者が多い。', link: 'culture.html#faith/cath' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'rank', items: ['soy.exp', 'coffee.prod'], link: 'agriculture.html#crop/soy' }, { lv: 4, k: 'lang', text: 'ポルトガル語を公用語とする。', link: 'culture.html#off/pt' },
      { lv: 5, k: 'city', text: 'アマゾン川と、支流のネグロ川が出会う所の近くにある大都市。天然ゴムの取引で栄えた。' }] },
    { id: 'コルカタ', k: 'IN', land: 'インド', why: '最も寒い月でも平均18℃を下回らず、雨季と乾季がはっきり分かれる[[サバナ気候]]。夏の[[季節風]]が、たくさんの雨を運ぶ。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' }, { lv: 2, k: 'jobs' },
      { lv: 3, k: 'top' }, { lv: 3, k: 'dens', text: '国の人口密度は、1km²あたり約490人。とても高い。' },
      { lv: 4, k: 'faith', text: 'ヒンドゥー教の信者が多い。', link: 'culture.html#faith/hindu' }, { lv: 4, k: 'rank', items: ['rice.exp', 'milk.prod'], link: 'agriculture.html#crop/rice' },
      { lv: 5, k: 'city', text: 'ガンジス川の三角州にある大都市。ジュートの工業で栄えた。', link: 'agriculture.html#crop/jute' }] },
    { id: '東京', k: 'JP', land: '日本', why: '夏は高温で雨が多く、冬は乾く[[温暖湿潤気候]]。梅雨の6月と、台風や秋雨の9月と10月に雨がふえる。', cards: [
      { lv: 2, k: 'land', text: '新期造山帯にあり、地震が多い。', link: 'landform.html#map/pac' }, { lv: 2, k: 'power' }, { lv: 2, k: 'jobs' },
      { lv: 3, k: 'pyr' }, { lv: 3, k: 'top' },
      { lv: 4, k: 'rank', items: ['car.prod', 'ship.prod'], link: 'industry.html#res/car' }, { lv: 4, k: 'dens', text: '国の人口は約1億2300万人で、へり続けている。' },
      { lv: 5, k: 'city', text: '関東平野にある首都。江戸幕府が置かれた町から発展した。', link: 'population.html#mega/world' }] },
    { id: 'シャンハイ', k: 'CN', land: '中国', why: '夏に高温で雨が多い[[温暖湿潤気候]]。大陸の東岸なので、[[年較差]]が20℃をこえる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'jobs' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'top' }, { lv: 3, k: 'lang', text: 'シナ・チベット語族の言葉を話す人が多い。', link: 'culture.html#lang/sino' },
      { lv: 4, k: 'rank', items: ['steel.prod', 'ship.prod'], link: 'industry.html#res/steel' }, { lv: 4, k: 'dens', text: '国の人口は、約14億人。' },
      { lv: 5, k: 'city', text: '長江の河口にある大都市。コンテナの取りあつかいが、世界で最も多い港がある。' }] },
    { id: 'イスタンブール', k: 'TR', land: 'トルコ', why: '夏に雨が少なく、冬に多い[[地中海性気候]]。7月と8月が暑いので、北半球だとわかる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' }, { lv: 2, k: 'jobs' },
      { lv: 3, k: 'top' }, { lv: 3, k: 'union', text: 'NATOに加盟しているが、EUには入っていない。', link: 'culture.html#union/nato' }, { lv: 3, k: 'faith', text: 'イスラム教のスンナ派の信者が多い。', link: 'culture.html#faith/sunni' },
      { lv: 4, k: 'lang', text: 'アルタイ諸語の言葉を話し、ラテン文字で書く。', link: 'culture.html#lang/altai' }, { lv: 4, k: 'rank', items: ['olive.prod', 'chrome.prod'], link: 'agriculture.html#crop/olive' },
      { lv: 5, k: 'city', text: '海峡をはさんで、アジアとヨーロッパにまたがる大都市。オスマン帝国の都だった。' }] },
    { id: 'ケープタウン', k: 'ZA', land: '南アフリカ共和国', why: '夏に雨が少なく、冬に多い[[地中海性気候]]。1月と2月が暑いので、南半球だとわかる。大陸の南西のはしにあたる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'jobs' }, { lv: 2, k: 'faith', text: 'キリスト教の信者が多い。', link: 'culture.html#faith/prot' },
      { lv: 3, k: 'power' }, { lv: 3, k: 'top' },
      { lv: 4, k: 'rank', items: ['platinum.prod', 'chrome.prod'], link: 'industry.html#res/platinum' }, { lv: 4, k: 'hist', text: '1990年代のはじめまで、人種隔離政策がとられていた国にある。', link: 'culture.html#nation/colony/apar' },
      { lv: 5, k: 'city', text: '喜望峰に近い港町。頂上の平らなテーブルマウンテンがそびえる。' }] },
    { id: 'ダカール', k: 'SN', land: 'セネガル', why: '一年じゅう暑く、雨がほとんど7月から10月に集まる[[ステップ気候]]。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' }, { lv: 2, k: 'jobs' },
      { lv: 3, k: 'faith', text: 'イスラム教のスンナ派の信者が多い。', link: 'culture.html#faith/sunni' }, { lv: 3, k: 'top' },
      { lv: 4, k: 'lang', text: 'フランス語を公用語とする。', link: 'culture.html#off/fr' }, { lv: 4, k: 'life', text: '国の主な作物は、らっかせい。' },
      { lv: 5, k: 'city', text: 'アフリカ大陸の、最も西の岬にある首都。' }] },
    { id: 'アスワン', k: 'EG', land: 'エジプト', why: '一年を通して雨がほとんどない[[砂漠気候]]。年降水量は4mmしかなく、7月と8月は平均35℃をこえる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'jobs' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'lang', text: 'アラビア語を話す人が多い。', link: 'culture.html#lang/afro' }, { lv: 3, k: 'faith', text: 'イスラム教のスンナ派の信者が多い。', link: 'culture.html#faith/sunni' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'rank', items: ['date.prod'], link: 'agriculture.html#crop/date' }, { lv: 4, k: 'dens', text: '国の人口のほとんどが、国土の1割もない川ぞいの土地に集まる。' },
      { lv: 5, k: 'city', text: 'ナイル川のほとりにある、国の南部の都市。すぐ南に、1970年に完成した巨大なダムがある。' }] },
    { id: 'ロンドン', k: 'GB', land: 'イギリス', why: '北緯51度なのに、暖流の[[北大西洋海流]]と[[偏西風]]のおかげで、冬も0℃を下回らない[[西岸海洋性気候]]。雨は一年を通してふる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'jobs' }, { lv: 2, k: 'faith', text: 'プロテスタントの信者が多い。', link: 'culture.html#faith/prot' },
      { lv: 3, k: 'power' }, { lv: 3, k: 'top' }, { lv: 3, k: 'lang', text: '英語を話す人が多い。', link: 'culture.html#lang/germ' },
      { lv: 4, k: 'union', text: '2020年に、EUからぬけた国にある。', link: 'culture.html#union/eu' }, { lv: 4, k: 'hist', text: '産業革命が、世界で最初に始まった国にある。', link: 'industry.html#ind/ore' },
      { lv: 5, k: 'city', text: 'テムズ川ぞいの首都。経度0度の線が通る。', link: 'population.html#mega/world' }] },
    { id: 'パリ', k: 'FR', land: 'フランス', why: '北緯49度なのに、暖流の[[北大西洋海流]]と[[偏西風]]のおかげで、冬も0℃を下回らない[[西岸海洋性気候]]。雨は一年を通してふる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'jobs' }, { lv: 2, k: 'faith', text: 'カトリックの信者が多い。', link: 'culture.html#faith/cath' },
      { lv: 3, k: 'union', text: 'EUに加盟していて、通貨はユーロ。', link: 'culture.html#union/eu' }, { lv: 3, k: 'top' }, { lv: 3, k: 'lang', text: 'ラテン語派の言葉を話す人が多い。', link: 'culture.html#lang/latin' },
      { lv: 4, k: 'power' }, { lv: 4, k: 'rank', items: ['grape.exp', 'beet.prod'], link: 'agriculture.html#crop/grape' },
      { lv: 5, k: 'city', text: 'セーヌ川の中州から広がった首都。まわりの盆地に、ケスタの地形がある。', link: 'population.html#mega/world' }] },
    { id: 'モスクワ', k: 'RU', land: 'ロシア', why: '冬は平均−6℃ほどまで下がり、一年を通して雨や雪がふる[[亜寒帯湿潤気候]]。', cards: [
      { lv: 2, k: 'land', text: '安定陸塊の平らな土地にあり、近くに高い山はない。', link: 'landform.html#map/shield+plat' }, { lv: 2, k: 'pyr' }, { lv: 2, k: 'jobs' },
      { lv: 3, k: 'power' }, { lv: 3, k: 'faith', text: '正教会の信者が多い。', link: 'culture.html#faith/orth' }, { lv: 3, k: 'dens', text: '国の人口密度は、1km²あたり約9人。とても低い。' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'rank', items: ['wheat.exp', 'oil.exp'], link: 'agriculture.html#crop/wheat' }, { lv: 4, k: 'lang', text: 'スラブ語派の言葉を話し、キリル文字で書く。', link: 'culture.html#lang/slav' },
      { lv: 5, k: 'city', text: '世界で最も広い国の首都。城壁に囲まれた宮殿、クレムリンがある。' }] },
    { id: 'ヘルシンキ', k: 'FI', land: 'フィンランド', why: '冬は平均−5℃ほどまで下がり、一年を通して雨や雪がふる[[亜寒帯湿潤気候]]。北緯60度にしては、海と暖流のおかげで冬の寒さがゆるい。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'jobs' }, { lv: 2, k: 'faith', text: 'プロテスタントの信者が多い。', link: 'culture.html#faith/prot' },
      { lv: 3, k: 'power' }, { lv: 3, k: 'union', text: 'EUに加盟していて、通貨はユーロ。', link: 'culture.html#union/eu' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'lang', text: 'まわりの国とちがい、ウラル語族の言葉を話す人が多い。', link: 'culture.html#lang/ural' }, { lv: 4, k: 'land', text: '氷河がけずった安定陸塊にあり、国の中に10万をこえる湖がある。', link: 'landform.html#map/shield' },
      { lv: 5, k: 'city', text: 'バルト海の湾に面した首都。対岸のエストニアの首都まで、約80km。' }] },
    { id: 'ニューヨーク', k: 'US', land: 'アメリカ合衆国', why: '夏は高温で、一年を通して雨がふる[[温暖湿潤気候]]。大陸の東岸なので、[[年較差]]が20℃をこえる。', cards: [
      { lv: 2, k: 'land', text: '西へ行くと、古期造山帯のなだらかな山脈がある。', link: 'landform.html#map/old' }, { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'lang', text: '英語を話す人が多い。', link: 'culture.html#lang/germ' }, { lv: 3, k: 'top' }, { lv: 3, k: 'jobs' },
      { lv: 4, k: 'rank', items: ['oil.prod', 'gas.prod'], link: 'industry.html#res/oil' }, { lv: 4, k: 'union', text: 'USMCAに加盟している。', link: 'culture.html#union/usmca' },
      { lv: 5, k: 'city', text: 'ハドソン川の河口にある、国で最大の都市。国際連合の本部がある。', link: 'population.html#mega/world' }] },
    { id: 'ハバナ', k: 'CU', land: 'キューバ', why: '一年じゅう暑く、夏に雨が多く冬に少ない[[サバナ気候]]。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' }, { lv: 2, k: 'jobs' },
      { lv: 3, k: 'lang', text: 'スペイン語を話す人が多い。', link: 'culture.html#off/es' }, { lv: 3, k: 'faith', text: 'カトリックの信者が多い。', link: 'culture.html#faith/cath' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'hist', text: '1959年の革命のあと、社会主義の国になった。' },
      { lv: 5, k: 'city', text: 'カリブ海にある島国の首都。フロリダ半島と、海峡をはさんで向かい合う。' }] },
    { id: 'モントリオール', k: 'CA', land: 'カナダ', why: '冬は平均−10℃まで下がり、夏は20℃をこえる[[亜寒帯湿潤気候]]。一年を通して雨や雪がふる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'jobs' },
      { lv: 3, k: 'power' }, { lv: 3, k: 'dens', text: '国の人口密度は、1km²あたり約4.4人。とても低い。' }, { lv: 3, k: 'top' },
      { lv: 4, k: 'union', text: 'USMCAに加盟している。', link: 'culture.html#union/usmca' }, { lv: 4, k: 'rank', items: ['wheat.exp'], link: 'agriculture.html#crop/wheat' }, { lv: 4, k: 'lang', text: '英語とフランス語を公用語とする国にある。', link: 'culture.html#off/fr' },
      { lv: 5, k: 'city', text: 'セントローレンス川の中の島に広がる大都市。フランス語を話す人が多い。', link: 'culture.html#lang/latin' }] },
    { id: 'ブエノスアイレス', k: 'AR', land: 'アルゼンチン', why: '夏は高温で、一年を通して雨がふる[[温暖湿潤気候]]。1月が暑いので、南半球だとわかる。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' },
      { lv: 3, k: 'lang', text: 'スペイン語を話す人が多い。', link: 'culture.html#off/es' }, { lv: 3, k: 'faith', text: 'カトリックの信者が多い。', link: 'culture.html#faith/cath' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'rank', items: ['maize.exp', 'soy.prod'], link: 'agriculture.html#crop/maize' }, { lv: 4, k: 'life', text: '近くの広い草原で、肉牛の放牧と、小麦や大豆の栽培がさかん。', link: 'agriculture.html#map/ranch' },
      { lv: 5, k: 'city', text: 'ラプラタ川の河口にある首都。パンパの農産物を送り出す港。', link: 'population.html#mega/prim' }] },
    { id: 'リマ', k: 'PE', land: 'ペルー', why: '沖を流れる寒流の[[ペルー海流]]のせいで、雨がほとんどない[[砂漠気候]]。南緯12度なのに、最も暑い月でも24℃に届かない。', cards: [
      { lv: 2, k: 'land', text: 'すぐ近くに、新期造山帯の高い山脈がある。', link: 'landform.html#map/pac' }, { lv: 2, k: 'pyr' }, { lv: 2, k: 'jobs' },
      { lv: 3, k: 'power' }, { lv: 3, k: 'lang', text: 'スペイン語を話す人が多い。', link: 'culture.html#off/es' }, { lv: 3, k: 'faith', text: 'カトリックの信者が多い。', link: 'culture.html#faith/cath' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'rank', items: ['copper.prod', 'silver.prod'], link: 'industry.html#res/copper' }, { lv: 4, k: 'hist', text: 'インカ帝国の中心があった国にある。' },
      { lv: 5, k: 'city', text: '太平洋に面した砂漠の首都。国の人口の3分の1ほどが集まる。', link: 'population.html#mega/prim' }] },
    { id: 'ラパス', k: 'BO', land: 'ボリビア', why: '南緯16度で赤道に近いのに、[[標高]]が約4000mと高いので、最も暖かい月でも10℃に届かない。気温の区分では[[ツンドラ気候]]になるが、[[年較差]]は5℃ほどしかない。', cards: [
      { lv: 2, k: 'pyr' }, { lv: 2, k: 'power' }, { lv: 2, k: 'jobs' },
      { lv: 3, k: 'faith', text: 'カトリックの信者が多い。', link: 'culture.html#faith/cath' }, { lv: 3, k: 'lang', text: 'スペイン語のほかに、先住民の言葉も公用語とする。', link: 'culture.html#lang/indig' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'land', text: '新期造山帯の高原にある。国は、海に面していない。', link: 'landform.html#map/pac' },
      { lv: 5, k: 'city', text: '標高約3600mの谷に広がる。政府が置かれた都市の中で、世界で最も高い所にある。' }] },
    { id: 'クライストチャーチ', k: 'NZ', land: 'ニュージーランド', why: '夏もすずしく、冬も寒すぎない[[西岸海洋性気候]]。1月が最も暖かいので、南半球だとわかる。', cards: [
      { lv: 2, k: 'land', text: '新期造山帯にあり、地震が多い。', link: 'landform.html#map/pac' }, { lv: 2, k: 'pyr' }, { lv: 2, k: 'jobs' },
      { lv: 3, k: 'lang', text: '英語を話す人が多い。', link: 'culture.html#lang/germ' }, { lv: 3, k: 'power' }, { lv: 3, k: 'dens', text: '国の人口は、約530万人しかいない。' },
      { lv: 4, k: 'top' }, { lv: 4, k: 'rank', items: ['sheep.exp'], link: 'agriculture.html#crop/sheep' },
      { lv: 5, k: 'city', text: '南北2つの大きな島のうち、南の島で最大の都市。2011年の地震で、大きな被害を受けた。', link: 'landform.html#map/pac' }] }
  ],

  /* 図に出す名前と色。色はそれぞれの単元と同じ */
  power: { coal: ['石炭', '#6f5bd0'], gas: ['ガス・石油', '#e4552f'], hydro: ['水力', '#56b4ff'], nuke: ['原子力', '#ffc2dc'], wind: ['風力・太陽光', '#f2d21c'], geo: ['地熱', '#0f9d8a'], bio: ['バイオマスなど', '#a9b4b9'] },
  jobs: [['第1次産業', '#7fcf6a'], ['第2次産業', '#f2a02e'], ['第3次産業', '#55b7f0']],
  goods: {
    copper: ['銅', '#bb5c43'], iron: ['鉄鉱石', '#bb5c43'], gold: ['金', '#bb5c43'], ore: ['鉱石', '#bb5c43'], alumi: ['アルミニウム', '#bb5c43'], metal: ['金属', '#bb5c43'], steel: ['鉄鋼', '#bb5c43'], gem: ['金・宝石', '#bb5c43'], coal: ['石炭', '#f2a02e'], gas: ['天然ガス', '#f2a02e'], oil: ['原油', '#f2a02e'], petro: ['石油製品', '#f2a02e'],
    fruit: ['野菜・果物', '#55d69a'], fish: ['魚介類', '#55d69a'], coffee: ['コーヒー豆', '#55d69a'], foods: ['食料品', '#55d69a'], flower: ['切り花', '#55d69a'], soy: ['大豆', '#55d69a'], corn: ['とうもろこし', '#55d69a'], dairy: ['乳製品', '#55d69a'], meat: ['肉類', '#55d69a'], tobacco: ['たばこ', '#55d69a'], drink: ['酒・飲み物', '#55d69a'], wood: ['木材・紙', '#55d69a'], mach: ['機械類', '#3b9ff2'], car: ['自動車', '#3b9ff2'], precis: ['精密機械', '#3b9ff2'], ship: ['船・飛行機', '#3b9ff2'], chem: ['化学製品', '#8a68f2'], pharma: ['医薬品', '#8a68f2'], textile: ['布・はきもの', '#f26fb6'], clothes: ['衣類', '#f26fb6']
  },
  rank: { 'copper.prod': '銅鉱の産出', 'lithium.prod': 'リチウムの産出', 'iron.exp': '鉄鉱石の輸出', 'sheep.exp': '羊毛の輸出', 'olive.exp': 'オリーブ油の輸出', 'oil.exp': '原油の輸出', 'date.prod': 'なつめやしの生産', 'rubber.exp': '天然ゴムの輸出', 'rice.exp': '米の輸出', 'silver.prod': '銀鉱の産出', 'maize.exp': 'とうもろこしの輸出', 'gas.prod': '天然ガスの産出', 'oil.prod': '原油の産出', 'platinum.prod': '白金の産出', 'chrome.prod': 'クロムの産出', 'steel.prod': '粗鋼の生産', 'car.prod': '自動車の生産', 'ship.prod': '船の生産', 'soy.exp': '大豆の輸出', 'soy.prod': '大豆の生産', 'coffee.prod': 'コーヒー豆の生産', 'milk.prod': '牛乳の生産', 'olive.prod': 'オリーブの生産', 'grape.exp': 'ワインの輸出', 'beet.prod': 'てんさいの生産', 'wheat.exp': '小麦の輸出' }
};
