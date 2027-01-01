/* ギャルモード。ボタン（.gal-btn）で入り切りし、選んだ方を次に開いたときも使う。
 * 入っているときだけ gal.css を読み、見出しとボタンの言葉の一部をかえる。切れているときは、ページに何もしない。
 * 解説の文章と、地図の区分の色はかえない。head の中で、ほかのスタイルのすぐ後に読む */
(function () {
  'use strict';
  const kept = () => { try { return localStorage.getItem('gal') === '1'; } catch (e) { return false; } }, on = kept();
  /* 海と、選ばれていない陸の色を、紫にそめる（geomap.js が使う）。同じ色の凡例は gal.css */
  window.GAL = { on, dye: on ? { '#0f2d3c': '#2e0a38', '#3a5868': '#5e3a66', '#2e4a59': '#4c2955', '#465b67': '#5f4766', '#456675': '#6b4573', '#3f5f6e': '#654070', '#203a48': '#3d1847', '#5d7f8e': '#85618d', '#7d939d': '#977d9d', '#7f9aa5': '#9c82a2' } : {} };

  document.addEventListener('click', e => {
    if (!e.target.closest('.gal-btn')) return;
    try { localStorage.setItem('gal', on ? '0' : '1'); } catch (x) { return; }
    location.reload();      // いまの画面は番地（#）に残っているので、同じ所が開く
  });
  addEventListener('pageshow', e => { if (e.persisted && kept() !== on) location.reload(); });      // 「戻る」で、切りかえる前の画面が出たとき
  if (!on) return;

  document.documentElement.classList.add('gal');
  document.write('<link rel="stylesheet" href="assets/css/gal.css?v=fd6909b3">');

  /* 言葉のかきかえ。文字がぴったり同じ所だけ。国や宗教の争いと災害をあつかう単元と地誌（rg-p）では、軽い言葉にしない */
  const SAY = { 'すべて表示': 'ぜんぶ見せて', '見どころ': 'ココ見て', '次は、見どころ': '次は、ココ見て', '次の見どころ': '次は、ココ見て', '見どころの次は、クイズ': 'ココ見たら、クイズ', '地図を寄せる': '地図、寄ってみる', 'もう一度': 'もっかい', 'でもわかる地理。': 'でもわかる地理♡', 'ギャルモード': 'ふつうにもどす' };
  const FUN = { '間違えやすい点': 'ここ、まぢ注意', '正解': '正解！まぢ天才', '不正解': 'どんまい', '結果': '結果はっぴょー', '今日の順位': '今日の順位♡', '結果を送る': 'じまんする♡', 'コピーした': 'コピったよ♡', '見たい気候を選ぶ': '推しの気候、どれ？', '農業地域を選ぶ': '推しの農業、どれ？', '工業地域を選ぶ': '推しの工業地域、どれ？', 'プレートを選ぶ': '推しのプレート、どれ？' };
  /* ゲームは何度も同じ言葉が出るので、順に変える。どれも前向きに */
  const TURN = { '正解': ['正解！まぢ天才', '正解！えぐい', '正解！さすがすぎ', '正解！つよつよ', '正解！センス神', '正解！アガる', '正解！推せる'], '不正解': ['どんまい♡', 'ナイスチャレンジ', 'だいじょぶ♡ 次いこ', 'ここから、のびる♡'], '結果': ['結果はっぴょー', 'おつかれさま♡', 'どうだった？'] }, at = {};
  const next = t => { const L = TURN[t]; at[t] = at[t] === undefined ? Math.random() * L.length | 0 : (at[t] + 1) % L.length; return L[at[t]]; };
  const wide = matchMedia('(min-width: 961px)').matches, calm = () => { const b = document.body; return !!b && (['culture', 'environment'].includes(b.dataset.unit) || b.classList.contains('rg-p')); };
  const word = t => SAY[t] || (!calm() && (TURN[t] && document.body && document.body.dataset.unit === 'game' ? next(t) : FUN[t])) || (/^まずこの\dつ$/.test(t) ? t.replace('まず', 'とりま') : null);
  const text = n => {
    const t = n.data.trim(), p = n.parentElement; if (!t || t.length > 12 || !p || p.closest('script, title, table')) return;
    if (p.id === 'clear') { n.data = t === 'すべて' ? 'ぜんぶ' : t === '表示' ? '見せて' : n.data; return; }
    const w = t === 'クイズ' && wide && p.closest('.tabs') ? 'クイズいっとく？' : word(t); if (w) n.data = n.data.replace(t, w);
  };
  const walk = n => { if (n.nodeType === 3) return text(n); if (n.nodeType !== 1 || n.namespaceURI !== 'http://www.w3.org/1999/xhtml') return; const w = document.createTreeWalker(n, 4); while (w.nextNode()) text(w.currentNode); };
  new MutationObserver(L => L.forEach(m => m.addedNodes.forEach(walk))).observe(document.documentElement, { childList: true, subtree: true });

  document.addEventListener('DOMContentLoaded', () => {
    walk(document.body); document.querySelectorAll('.gal-btn').forEach(b => b.setAttribute('aria-pressed', 'true'));
    const h = document.querySelector('.hero-text'); if (!h) return;
    h.insertAdjacentHTML('afterbegin', '<p class="g-tag">うちら、地理さいきょー</p>'); h.parentElement.insertAdjacentHTML('beforeend', '<i class="g-sp a"></i><i class="g-sp b"></i><i class="g-sp c"></i><i class="g-sp d"></i>');
  });
})();
