/* サイトにのせる30秒の動画。中身は assets/video/◯◯.mp4 と、はじめに見せる1枚の ◯◯.jpg（◯◯ は id）。作り方は README の「動画」
 * q はホームにならべる文、page は開くページと画面、tour は動画の続きを書いた見どころの題名（各単元の *-content.js の title と同じ文。ちがうと、ボタンが出ず、見どころも開かない） */
window.VIDEOS = [
  { id: 'east', q: '東京の真東は、アメリカではない', page: 'maps.html#proj', tour: '東京の真東は、アメリカではない' },
  { id: 'lima', q: '海の目の前なのに、雨が降らない首都', page: 'climate.html#map', tour: '海のそばに砂漠ができる理由' },
  { id: 'monsoon', q: '7月の雨が、東京の4倍の町', page: 'climate.html#map', tour: 'アジアの夏に大雨が降るのは' },
  { id: 'border', q: 'アフリカの国境は、なぜまっすぐ？', page: 'culture.html#nation', tour: 'アフリカの国境は、なぜまっすぐ？' },
  { id: 'dubai', q: 'なぜドバイが、国際線で世界一？', page: 'trade.html#move', tour: 'なぜドバイが、国際線で世界一？' },
  { id: 'greenland', q: 'グリーンランドは、そんなに大きくない', page: 'maps.html#proj', tour: 'グリーンランドは、そんなに大きくない' },
  { id: 'brazil', q: 'ブラジルだけポルトガル語なのは？', page: 'culture.html#lang', tour: 'なぜ、ブラジルだけポルトガル語？' },
  { id: 'panama', q: 'パナマ運河は、なぜ雨が大切？', page: 'trade.html#move', tour: 'パナマ運河は、なぜ雨が大切？' },
  { id: 'steel', q: '製鉄所は、なぜ内陸から海へ？', page: 'industry.html#ind', tour: '鉄は、なぜ内陸から海へ？' },
  { id: 'fan', q: '扇状地のまんなかに果樹園が多いのは？', page: 'terrain.html#river', tour: '扇状地のまんなかに果樹園が多いのは' }
];
