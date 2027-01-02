/* 30秒の動画。ホームの「30秒動画でわかる『なぜ？』」、そこから開いた単元のページで重要ポイントを開くところ、重要ポイントの「動画で見る」で開く小さな画面。
 * 動画の一覧は assets/data/videos.js。「動画で見る」のボタンは、重要ポイントをならべる所（common.js の tourList）が付ける */
(function () {
  'use strict';
  const list = window.VIDEOS;
  /* 公式アカウントへの入口。ホームの一覧のいちばん下と、動画の画面の下に出す。見ている途中のページが消えないように、別のタブで開く（ロゴは使わず、名前だけ） */
  const sns = (t, y) => [['TikTok', t, 'https://www.tiktok.com/@dopachiri_com'], ['YouTube', y, 'https://www.youtube.com/@dopachiri_com']].map(([n, s, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}${s}</a>`);

  /* ホーム。行を押すと、続きの重要ポイントか、「なぜ？」のページを開く。番地の ?see= で、アクセス解析から、どの行が押されたかがわかる */
  const home = document.getElementById('videos');
  if (home) {
    const row = v => { const [p, h] = v.page.split('#'); return `<li><a href="${p}?see=${v.id}${h ? '#' + h : ''}">${v.q}</a></li>`; };
    home.querySelector('.v-list').innerHTML = ['日本', '世界'].map(k => `<section><h2>${k}</h2><ul>${list.filter(v => v.at === k).map(row).join('')}</ul></section>`).join('') + `<section class="v-sns" aria-label="公式アカウント"><ul>${sns(' でフォローする', ' で登録する').map(a => `<li>${a}</li>`).join('')}</ul></section>`;
    home.hidden = false;
    document.addEventListener('click', e => { if (home.open && !home.contains(e.target)) home.open = false; });
    home.addEventListener('keydown', e => { if (e.key === 'Escape' && home.open) { home.open = false; home.querySelector('summary').focus(); } });
    return;
  }

  /* 動画の画面。押すまでは何も読みこまず、閉じたら読みこみも止める */
  let box = null;
  function play(v) {
    if (!box) {
      box = document.createElement('dialog'); box.className = 'vid'; box.setAttribute('aria-label', '動画');
      box.innerHTML = '<video controls playsinline preload="none"></video><p class="vid-e" role="alert"></p><p class="vid-f"><b>フォロー</b>' + sns('', '').join('') + '</p><div class="vid-b"><small>声：VOICEVOX:<wbr>ずんだもん</small><button type="button" class="btn">閉じる</button></div>';
      document.body.append(box);
      const el = box.querySelector('video');
      box.addEventListener('click', e => { if (e.target === box || e.target.closest('button')) box.close(); });      // 外側を押しても閉じる
      box.addEventListener('close', () => { el.pause(); el.removeAttribute('src'); el.load(); });
      el.addEventListener('error', () => { if (el.getAttribute('src')) box.querySelector('.vid-e').textContent = '動画を読み込めませんでした。電波のよい所で、もう一度開いてください。'; });
    }
    const el = box.querySelector('video'); box.querySelector('.vid-e').textContent = '';
    el.poster = `assets/video/${v.id}.jpg`; el.src = `assets/video/${v.id}.mp4`; box.showModal();
    const p = el.play(); if (p) p.catch(() => {});      // 自動で始まらないブラウザでは、まん中の再生ボタンを押してもらう
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-video]'), v = b && list.find(x => x.id === b.dataset.video); if (v) play(v); });

  /* ?see= の重要ポイントを、押したときと同じように開く。開いたら番地から ?see= を消す（読みこみ直したときに、また開かないように） */
  const id = new URLSearchParams(location.search).get('see'), v = id && list.find(x => x.id === id); if (!v) return;
  const row = [...document.querySelectorAll('#panel .tours h4 button')].find(b => b.querySelector('span').textContent === v.tour);
  if (row) {
    if (row.getAttribute('aria-expanded') !== 'true') row.click();
    /* スマホでは、画面の説明とほかの重要ポイントが先にならぶと、動画の続きが画面の下にかくれる。ほかの所を押すまでは、続きを図のすぐ下に出す（unit.css の .from-video） */
    const root = document.documentElement; root.classList.add('from-video');
    /* 図が大きいページでは、動画のボタンが画面の下にかくれる。半分見えるまでは、画面の下に同じボタンを出す */
    const btn = document.querySelector('#panel .tour.on [data-video]'), bar = document.createElement('button'); bar.type = 'button'; bar.className = 'btn vid-bar'; bar.dataset.video = v.id; bar.hidden = true;
    bar.innerHTML = btn.querySelector('svg').outerHTML + '動画で見る（30秒）'; document.body.append(bar);
    const eye = new IntersectionObserver(L => { const e = L[L.length - 1]; bar.hidden = !btn.isConnected || e.intersectionRatio > .45 || e.boundingClientRect.top < innerHeight / 2; }, { threshold: [0, .25, .46, .7, 1] }); eye.observe(btn);
    const drop = () => { eye.disconnect(); bar.remove(); }, end = () => { root.classList.remove('from-video'); drop(); }; bar.addEventListener('click', drop);
    document.addEventListener('click', e => { if (e.target.closest('#panel button:not([data-see], [data-video], [data-reply], [data-sound]), #panel a, .stage, .strip')) end(); }, true); addEventListener('hashchange', end);
  }
  try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* ファイルを直接開いたとき、番地を変えられないブラウザがある */ }
})();
