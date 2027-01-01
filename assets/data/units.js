/* 単元の一覧。並び順は地理探究の教科書の章の順で、気候区分だけ先頭に置く。地図と時差は、地理総合で習う内容なので最後に置く。どのページでも、いちばん上の段にいつも並ぶ。short は、せまい画面で出す短い名前。href のない単元は、まだ作っていないので出ない。ページを作ったら href を書き、ホーム（index.html）にボタンを足す。area は地誌（ほかはテーマごと、地誌は地域ごと）。ホームでは「単元を選択」に入れず、いちばん下の「地誌はこちら」から入る */
window.UNITS = [
  { title: '気候区分', short: '気候', sub: 'ケッペンの13区分を、地図・雨温図・判定の手順で', href: 'climate.html' },
  { title: '大地形', short: '大地形', sub: 'プレートの境界と造山帯を、地図と断面図で', href: 'landform.html' },
  { title: '小地形', short: '小地形', sub: '河川・海岸・サンゴ礁・氷河・カルストを、押せる立体の図で', href: 'terrain.html' },
  { title: '環境問題と災害', short: '環境', sub: '温暖化や砂漠化、地震や洪水のしくみを、原因から結果まで動かせる図で。防災の町も', href: 'environment.html' },
  { title: '農業', short: '農業', sub: '農業地域区分と作物の産地を、選ぶと光る地図で', href: 'agriculture.html' },
  { title: '資源と工業', short: '資源', sub: '資源の産出国、発電、工業地域を、選ぶと光る地図で', href: 'industry.html' },
  { title: '貿易と交通', short: '貿易', sub: '国の相手と品目を、太さでわかる流れの図で。海峡や航路、通信と観光、商業も', href: 'trade.html' },
  { title: '人口と都市', short: '人口', sub: '人口ピラミッド、都市と村落のつくり、大都市を、動かせる図と光る地図で', href: 'population.html' },
  { title: '民族・宗教・国家', short: '民族', sub: '宗教と言葉の分布、国境、国家群、領土と海を、光る地図と系統図・断面図で', href: 'culture.html' },
  { title: '地図と時差', short: '地図', sub: '図法、経度と時差、日付変更線、統計地図、GISを、形の変わる地図と、昼と夜が動く地図で', href: 'maps.html' },
  { title: '地誌', short: '地誌', sub: '世界を11の地域に分けて、地形・気候・農業・人・工業のつながりを、1枚の図で', href: 'whole.html', area: true }
];
