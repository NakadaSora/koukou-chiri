/* アクセス解析（Google アナリティクス 4）。どこから来たか、クイズ・ゲーム・模試を始めたか、また来たかを見る。
 * ID が空のとき、公開版（HOSTS）でないとき、「この端末を数えない」を選んだときは、何も読みこまず、何も送らない。
 * 送るのは出来事の名前だけ。点数、答え、書いた文は送らない。変えたら about.html の「アクセス解析」の文も直す。見方と設定は README の「アクセス解析」 */
(function () {
  'use strict';
  const ID = 'G-NZN3RM7DXL';      // 測定ID（G- で始まる番号。秘密の鍵ではない）
  const HOSTS = ['dopachiri.com', 'www.dopachiri.com'], OFF = 'chiri-stats-off';
  const off = () => { try { return localStorage.getItem(OFF) === '1'; } catch (e) { return false; } };
  const live = /^G-\w+$/.test(ID) && HOSTS.includes(location.hostname) && !off();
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
  }

  /* 出来事の名前は quiz_start quiz_done game_start game_done exam_start exam_done share と、重要ポイントの1問に正解した point_ok、
   * 「まずこの◯つ」のまとめのクイズの first_start first_done の10個。どの単元かは、ページの番地でわかる。どの問題かは送らない */
  window.STATS = { log(name) { if (live && !off()) gtag('event', name); } };

  /* about.html の、この端末を数えるかどうかのボタン */
  document.addEventListener('DOMContentLoaded', () => {
    const b = document.getElementById('st-off'); if (!b) return;
    const draw = () => { b.textContent = off() ? 'この端末を数える' : 'この端末を数えない'; document.getElementById('st-now').textContent = off() ? '今は、数えていません。' : ''; };
    b.onclick = () => { try { if (off()) localStorage.removeItem(OFF); else localStorage.setItem(OFF, '1'); } catch (e) { return; } if (ID) window['ga-disable-' + ID] = off(); draw(); };
    draw();
  });
})();
