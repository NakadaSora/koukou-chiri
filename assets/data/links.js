/* 単元どうしのつながり。文章や組み合わせを直すときはここ
 *   2026年12月31日に、165件から20件にへらした。つながりすぎて、使いづらかったため。
 *   残したのは、「行った先の地図や図を見ると、理由がわかる」もの。同じ物を別のページで見るだけのものと、解説にもう書いてあるだけのものは入れない。
 *   1か所に1件が目安（稲作だけは、原因の気候と、結果の人口密度の2件）。足したいときは、いまあるものと入れかえる
 *   番地は「ページ名#ハッシュ」。A+B のように + でつないだ番地は、A だけ、B だけを開いているときにも出る。そこで重なったら、先に書いた1件だけが出る
 *   name  番地の名前（行き先のページでの呼び名）
 *   pair  [番地, 番地, なぜつながるか]。1行書けば、両方のページに入口が出る */
window.LINKS = {
  unit: { climate: '気候区分', landform: '大地形', terrain: '小地形', environment: '環境問題と災害', agriculture: '農業', industry: '資源と工業', trade: '貿易と交通', population: '人口と都市', culture: '民族・宗教・国家', maps: '地図と時差' },

  name: {
    'climate#map/Am+Aw+Cw+Cfa': '季節風で夏に雨の多い気候', 'climate#map/Cs': '地中海性気候', 'climate#map/Af+Am+Aw': '熱帯の気候', 'climate#map/BS': 'ステップ気候', 'climate#map/BW': '砂漠気候',

    'landform#map/shield': '楯状地（安定陸塊）', 'landform#map/old': '古期造山帯', 'landform#map/pac': '環太平洋造山帯', 'landform#map/alp': 'アルプス＝ヒマラヤ造山帯', 'landform#map/sub': '沈み込み帯', 'landform#map/spread+sub': '広がる境界と沈み込み帯',

    'terrain#river/fantop+fanmid+fanend': '扇状地', 'terrain#river/upland': '台地', 'terrain#coast/ria': 'リアス海岸', 'terrain#glacier/fjord': 'フィヨルド',

    'environment#env/desert': '砂漠化', 'environment#env/aral': '塩害とアラル海', 'environment#env/forest': '熱帯林の減少', 'environment#dis/trench': '海溝型の地震', 'environment#dis/tsunami': '津波', 'environment#town/fan': '谷の出口の危なさ',

    'agriculture#map/rice': 'アジア式稲作農業', 'agriculture#map/med': '地中海式農業', 'agriculture#map/plant': 'プランテーション農業', 'agriculture#crop/cotton': '綿花の産地', 'agriculture#crop/palm': '油やしの産地', 'agriculture#food/ground': '世界の主な漁場', 'agriculture#food/aqua': '養殖のさかんな国',

    'industry#res/oil': '石油の産出国', 'industry#res/coal': '石炭の産出国', 'industry#res/iron': '鉄鉱石の産出国', 'industry#res/copper': '銅の産出国', 'industry#res/bauxite': 'ボーキサイトの産出国', 'industry#power/geo': '地熱発電', 'industry#ind/tech': '先端技術型の工業',

    'trade#trade/CI': 'コートジボワールの貿易', 'population#pop/n': '人口密度', 'population#city/ro': '路村と新田集落', 'maps#map/delhi': 'インドの時刻'
  },

  pair: [
    /* ---- 気候 ---- */
    ['climate#map/Am+Aw+Cw+Cfa', 'agriculture#map/rice', '夏の季節風がもたらす雨が、水田に必要な水になる。'],
    ['climate#map/Cs', 'agriculture#map/med', '乾く夏は、乾燥に強いオリーブやぶどう。雨の降る冬は、小麦をつくる。'],
    ['climate#map/Af+Am+Aw', 'industry#res/bauxite', '高温で雨の多い土地では、ほかの成分が流され、アルミニウムのもとが土に残る。'],
    ['climate#map/BS', 'environment#env/desert', '砂漠のまわりの草原で、放牧や畑を広げすぎると、砂漠化が進む。'],
    ['climate#map/BW', 'agriculture#food/ground', 'ペルー沖の冷たい海は魚をふやし、となりの海岸には、雨の降らない砂漠をつくる。'],

    /* ---- 大地形 ---- */
    ['landform#map/shield', 'industry#res/iron', '大昔の海の底にたまった鉄が、安定陸塊の古い地層に多く残っている。'],
    ['landform#map/old', 'industry#res/coal', '古期造山帯のまわりには、大昔の植物がうまってできた良質な石炭が多い。'],
    ['landform#map/alp', 'industry#res/oil', 'ペルシア湾のまわりでは、曲がってふくらんだ地層に石油がたまっている。'],
    ['landform#map/pac', 'industry#res/copper', '火山の多い造山帯では、マグマの熱で銅が集まって鉱床になる。'],
    ['landform#map/sub', 'environment#dis/trench', '沈み込む海のプレートに引きずられた陸のプレートが、はね上がって地震がおきる。'],
    ['landform#map/spread+sub', 'industry#power/geo', '火山の多い所では、地下の熱で電気をつくれる。ケニアとアイスランドが代表。'],

    /* ---- 小地形 ---- */
    ['terrain#river/fantop+fanmid+fanend', 'environment#town/fan', '扇状地は、谷から出た土砂が積もってできた。いまも土石流がとどきやすい。'],
    ['terrain#river/upland', 'population#city/ro', '水を得にくい台地は、江戸時代に新田として開かれた。'],
    ['terrain#coast/ria', 'environment#dis/tsunami', '奥ほどせまい入り江では、津波が集まって高くなる。'],
    ['terrain#glacier/fjord', 'agriculture#food/aqua', '波のおだやかな深い入り江で、サーモンを育てる。ノルウェーとチリが中心。'],

    /* ---- 農業 ---- */
    ['agriculture#map/rice', 'population#pop/n', '米は同じ広さから多くとれるので、せまい土地で多くの人がくらせる。'],
    ['agriculture#map/plant', 'trade#trade/CI', '植民地だった時代に、輸出用として広められたカカオが、いまも国の輸出を支えている。'],
    ['agriculture#crop/cotton', 'environment#env/aral', '綿花畑に川の水を使いすぎて、アラル海が小さくなった。'],
    ['agriculture#crop/palm', 'environment#env/forest', '油やしの農園を広げるために、東南アジアの熱帯林が切りひらかれてきた。'],

    /* ---- 地図と時差 ---- */
    ['maps#map/delhi', 'industry#ind/tech', 'インドはアメリカと昼夜がほぼ逆。アメリカの夜のあいだに仕事を進められることが、ソフトウェアの仕事がのびた理由の1つ。']
  ]
};
