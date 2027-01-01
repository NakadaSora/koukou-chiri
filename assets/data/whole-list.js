/* 1枚の図で見る地誌の一覧。入口（whole.html）の地図と一覧に使う。id ページの名前 / at 地図にのせる名前の位置（sm はスマホ） / short 地図の上の短い名前 / sea 海の上に書く名前。
 * lands は、各ページの whole-◯◯.js の home と同じにする（ちがうと、入口と中で、ふくまれる国が変わる） */
window.REGIONS = [
  { id: 'china-whole', name: '中国', color: '#dd7a70', about: '米と小麦の境目、西の少数民族、海沿いの工場', at: [102, 36], sm: [108, 36], lands: 'CN HK' },
  { id: 'korea-whole', name: '朝鮮半島', color: '#f5d05c', about: '大陸の冷たい風、分かれた国、ソウルに集まる人', at: [128, 28.6], sm: [141, 26.5], sea: 1, lands: 'KR KP' },
  { id: 'southeastasia-whole', name: '東南アジア', color: '#3fb09c', about: '1年中暑い気候、海から来た宗教、増える工場', at: [114, 2], lands: 'MM TH LA KH VN MY SG ID BN PH TL' },
  { id: 'southasia-whole', name: '南アジア', color: '#e8a052', about: '夏の季節風、宗教で分かれた国、ITの仕事', at: [80, 19], lands: 'IN PK BD NP LK BT' },
  { id: 'westasia-whole', name: '西アジアと中央アジア', color: '#c7b283', about: '水のある所だけの畑、イスラム教、石油のお金', at: [54, 37], sm: [46, 36], short: '西・中央アジア', lands: 'TR SY LB IL PS JO IQ IR SA YE OM AE QA BH KW CY GE AM AZ AF KZ UZ TM TJ KG' },
  { id: 'africa-whole', name: 'アフリカ', color: '#a3b955', about: '赤道の雨の帯、まっすぐな国境、1つの産物', at: [20, 8], lands: 'DZ EG LY MA TN EH MR ML NE TD SD SS ER ET DJ SO SN GM GW GN SL LR CI BF GH TG BJ NG CM CF GQ GA CG CD UG RW BI KE TZ AO ZM MW MZ ZW BW NA ZA SZ LS MG' },
  { id: 'europe-whole', name: 'ヨーロッパ', color: '#9a8bdb', about: '暖かい西の風、山の北と南、EU', at: [14, 51], lands: 'IS NO SE FI DK GB IE FR BE NL LU DE CH AT IT ES PT AD GR AL MK ME RS XK BA HR SI HU SK CZ PL LT LV EE BY UA MD RO BG MT CY LI' },
  { id: 'russia-whole', name: 'ロシア', color: '#6f9fd3', about: '東ほど寒い冬、西に集まる人、石油と天然ガス', at: [98, 63], lands: 'RU' },
  { id: 'america', name: 'アメリカ', color: '#5cb3c9', about: '西経100度、綿花と奴隷、南へ動いた工業', at: [-101, 40], lands: 'US' },
  { id: 'southamerica-whole', name: '南アメリカ', color: '#62ab6e', about: '高い山の町、2つの言葉、大豆畑', at: [-60, -13], lands: 'CO VE GY SR GF EC PE BR BO PY CL AR UY FK' },
  { id: 'australia-whole', name: 'オーストラリア', color: '#d592b7', about: '乾いた内陸、鉄鉱石と石炭、アジアとの貿易', at: [134, -25], sm: [128, -25], lands: 'AU NZ' }
];
