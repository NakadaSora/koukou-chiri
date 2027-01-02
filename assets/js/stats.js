/* アクセス解析（Google アナリティクス 4）。どこから来たか、クイズ・ゲーム・模試を始めたか、また来たか、ホーム画面のアイコンから開いたかを見る。
 * ID が空のとき、公開版（HOSTS）でないとき、「この端末を数えない」を選んだときは、何も読みこまず、何も送らない。
 * 送るのは出来事の名前だけ。点数、答え、書いた文は送らない。変えたら about.html の「アクセス解析」の文も直す。見方と設定は README の「アクセス解析」 */
(function () {
  'use strict';
  const ID = 'G-NZN3RM7DXL';      // 測定ID（G- で始まる番号。秘密の鍵ではない）
  const HOSTS = ['dopachiri.com', 'www.dopachiri.com'], OFF = 'chiri-stats-off';
  const off = () => { try { return localStorage.getItem(OFF) === '1'; } catch (e) { return false; } };
  const live = /^G-\w+$/.test(ID) && HOSTS.includes(location.hostname) && !off();
  let told = '';      // このページで、アイコンから開いたと知らせた日（下の visit）
  function gtag() { window.dataLayer.push(arguments); }      // Google の決まりで、配列でなく arguments のまま渡す

  if (live) {
    window.dataLayer = window.dataLayer || [];
    /* 広告には使わない。同意がいるヨーロッパの国からは、クッキーも使わない */
    const ads = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
    gtag('consent', 'default', { ...ads, analytics_storage: 'granted' });
    gtag('consent', 'default', { ...ads, analytics_storage: 'denied', region: ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO', 'GB', 'CH'] });
    gtag('set', { allow_google_signals: false, allow_ad_personalization_signals: false, page_location: location.href.split('#')[0] });
    gtag('js', new Date()); gtag('config', ID);
    const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID; document.head.append(s);
    icon();
  }

  /* ホーム画面のアイコンから開いた人を数える。くり返し使っている人がいるかを見るため（見方は README の「アクセス解析」）。
   * 送るのは、1台につき1日1回の icon_open と、開いた日が合わせて3日になったときの icon_3days（1台につき1回だけ）。
   *   見分け方  iPhone は、別のアプリとして開く（standalone）。Android の Chrome は、追加のしかたで、アプリの形（standalone か minimal-ui）と、ふつうの画面の2通りがある。
   *             ふつうの画面の方は、keep.js が番地に付けた #icon で見る。読み直しと「戻る」は数えない
   *   覚える時  送り終えてから。追加してはじめて開いたときは、keep.js が記録を足してすぐに開き直すので、先に覚えると、送る前に消えた分を数えそこなう */
  function icon() {
    const mark = location.hash === '#icon', nav = performance.getEntriesByType('navigation')[0];
    const app = navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: minimal-ui)').matches;
    if (mark) history.replaceState(null, '', location.pathname + location.search);
    if (app || mark && (!nav || nav.type === 'navigate')) visit();
    if (app) document.addEventListener('visibilitychange', () => { if (!document.hidden) visit(); });      // アプリの形では、前の日に開いたページのまま、画面に戻ることがある
  }
  function visit() {
    const KEY = 'chiri-icon', d = new Date(), day = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; let was;      // 中身は「最後に数えた日.日数」
    if (told === day || off()) return;
    try { was = (localStorage.getItem(KEY) || '').split('.'); } catch (e) { return; }      // 覚えられない環境では、同じ日に何度も数えてしまうので、送らない
    if (was[0] === day) return;
    const n = (+was[1] || 0) + 1; told = day;
    gtag('event', 'icon_open', { event_callback() { try { localStorage.setItem(KEY, `${day}.${n}`); } catch (e) { /* 次に開いたページで、もう一度数える */ } } });
    if (n === 3) gtag('event', 'icon_3days');
  }

  /* ほかのファイルから送る出来事の名前は quiz_start quiz_done game_start game_done exam_start exam_done share と、重要ポイントの1問に正解した point_ok、
   * 「まずこの◯つ」のまとめのクイズの first_start first_done、地誌の「つながりクイズ」の area_start area_done の12個。どの単元かは、ページの番地でわかる。どの問題かは送らない */
  window.STATS = { log(name) { if (live && !off()) gtag('event', name); } };

  /* about.html の、この端末を数えるかどうかのボタン */
  document.addEventListener('DOMContentLoaded', () => {
    const b = document.getElementById('st-off'); if (!b) return;
    const draw = () => { b.textContent = off() ? 'この端末を数える' : 'この端末を数えない'; document.getElementById('st-now').textContent = off() ? '今は、数えていません。' : ''; };
    b.onclick = () => { try { if (off()) localStorage.removeItem(OFF); else localStorage.setItem(OFF, '1'); } catch (e) { return; } if (ID) window['ga-disable-' + ID] = off(); draw(); };
    draw();
  });
})();
