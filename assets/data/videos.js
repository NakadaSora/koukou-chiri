/* サイトにのせる30秒の動画。中身は assets/video/◯◯.mp4 と、はじめに見せる1枚の ◯◯.jpg（◯◯ は id）。作り方は README の「動画」
 * at はホームの一覧のどちらに入れるか（日本・世界）、q はそこにならべる文、page は開くページと画面、tour は動画の続きを書いた重要ポイントの題名（各単元の *-content.js の title と同じ文。ちがうと、ボタンが出ず、重要ポイントも開かない）。
 * 重要ポイントに入れない話は、page を「なぜ？」のページにして、tour を書かない（2027-01-02、重要ポイントは本質的な所だけ、という本人の決まり）
 * len は動画の長さ。30秒くらいなら書かない。「なぜ？」のページの、動画のボタンに出る */
window.VIDEOS = [
  { id: 'tokyo', at: '日本', q: '東京に、海より低い街がある', page: 'environment.html#japan', tour: '東京に、海より低い街がある' },
  { id: 'yonaguni', at: '日本', q: '東京より、台湾が近い日本の島', page: 'culture.html#sea', tour: '東京より、台湾のほうが近い島' },
  { id: 'conveni', at: '日本', q: '同じコンビニが、近くに固まる理由', page: 'trade.html#shop', tour: '同じコンビニが、近くに固まる理由' },
  { id: 'east', at: '日本', q: '東京の真東は、アメリカではない', page: 'maps.html#proj', tour: '東京の真東は、アメリカではない' },
  { id: 'snow', at: '日本', q: '同じ福島県で、雪が30倍違う', page: 'environment.html#dis', tour: '同じ県なのに、雪が30倍以上違う' },
  { id: 'volcano', at: '日本', q: '火山が1つもない地方は、どこ？', page: 'environment.html#japan', tour: '火山のない地方がある' },
  { id: 'chiyoda', at: '日本', q: '昼の人口が、夜の17.5倍の街', page: 'population.html#city', tour: '夜になると、都心から人が消える？' },
  { id: 'river', at: '日本', q: '日本の川は、まるで滝', page: 'environment.html#dis', tour: '日本の川は、滝のよう' },
  { id: 'steel', at: '日本', q: '日本の製鉄所は、なぜ海のそば？', page: 'industry.html#ind', tour: '鉄は、なぜ内陸から海へ？' },
  { id: 'fan', at: '日本', q: '扇状地の真ん中に果樹園が多いのは？', page: 'terrain.html#river', tour: '扇状地の真ん中に果樹園が多いのは' },
  { id: 'sekigahara', at: '日本', q: '雪の多い関ケ原を、新幹線が通る理由', page: 'why-sekigahara.html' },
  { id: 'islands', at: '日本', q: '日本を大陸に寄せると、すき間が残る', page: 'why-japan-islands.html' },
  { id: 'shikoku', at: '日本', q: '四国から本州は橋3本、九州へは0本', page: 'why-shikoku-kyushu.html', len: '1分半' },
  { id: 'bear', at: '日本', q: 'クマの種類は、津軽海峡で入れ替わる', page: 'why-tsugaru-bear.html' },
  { id: 'flight', at: '世界', q: '11時に出て、10時に着く飛行機', page: 'maps.html#map', tour: '飛行機が、出た時刻より前に着く' },
  { id: 'london', at: '世界', q: '札幌より北なのに、冬は東京並み', page: 'climate.html#map', tour: 'ヨーロッパの冬が暖かい理由' },
  { id: 'meat', at: '世界', q: '豚肉や牛肉を、食べない人が多い国', page: 'culture.html#faith', tour: '宗教が変わると、農業も変わる' },
  { id: 'greenland', at: '世界', q: '日本を北へ動かすと、7倍に見える', page: 'maps.html#proj', tour: 'グリーンランドは、そんなに大きくない' },
  { id: 'monsoon', at: '世界', q: '7月の雨が、東京の4倍の町', page: 'climate.html#map', tour: 'アジアの夏に大雨が降るのは' },
  { id: 'brazil', at: '世界', q: 'パンも、ブラジルも、ポルトガル語', page: 'culture.html#lang', tour: 'なぜ、ブラジルだけポルトガル語？' },
  { id: 'lima', at: '世界', q: '東京は1598mm、2mmの首都は？', page: 'climate.html#map', tour: '海のそばに砂漠ができる理由' },
  { id: 'dubai', at: '世界', q: 'なぜドバイが、国際線で世界一？', page: 'trade.html#move', tour: 'なぜドバイが、国際線で世界一？' },
  { id: 'border', at: '世界', q: 'アフリカの国境は、なぜまっすぐ？', page: 'culture.html#nation', tour: 'アフリカの国境は、なぜまっすぐ？' },
  { id: 'panama', at: '世界', q: '日本も使う運河が、雨不足で通れない？', page: 'trade.html#move', tour: 'パナマ運河は、なぜ雨が大切？' },
  { id: 'taiwan', at: '世界', q: '台湾の新幹線は、西側しか走らない', page: 'why-taiwan-railway.html', len: '1分半' }
];
