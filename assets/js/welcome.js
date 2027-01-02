/* 使い方の案内を最後まで見て「完了」を押した人に出す、「ようこそドパ地理へ」の画面（guide.js から呼ぶ）。
 * 元のページが見えるように、余白を残したカードで出す。押した「完了」のボタンから広がり、閉じるとタブへ縮んでもどる。
 * 暗い世界地図に、赤道から極へ向けて5つの気候帯が順に灯り、全部灯った所で光の粒がはじけて題名が出る。
 * 光の粒は、落ちてきたキャラクター（chara.js。ふだんはドパンダ、ギャルモードではチリス）が題名の場所に着いた所からはじける。
 * 文は climate-content.js の welcome、見た目と動きの長さは welcome.css。カードを押すと、動きを飛ばして全部出す。外側を押すと閉じる。動きをへらす設定では、動かさずに出す */
(function () {
  'use strict';
  const C = window.CLIMATE, W = C && C.welcome; if (!W || !window.GeoMap || !window.HTMLDialogElement) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), fmt = s => s.split(' ').map(x => `<span>${x}</span>`).join('<wbr>'), hues = C.groups.map(g => g.color);
  const START = 450, STEP = 230, LAND = START + STEP * 5;      // 最初の気候帯が灯るとき、次までの間、題名が出はじめるとき（ミリ秒）

  function show(from) {      // from は、押したボタンの位置（getBoundingClientRect）
    const box = document.createElement('dialog'), still = calm.matches; let n = 0, timers = [];
    box.className = 'wl' + (still ? ' still' : ''); box.setAttribute('aria-label', W.title.join('')); box.style.setProperty('--t', LAND + 'ms');
    const line = s => `<span class="wl-l">${[...s].map(c => `<i style="--i:${n};--c:${hues[n++ % hues.length]}">${c}</i>`).join('')}</span>`;
    const dots = Array.from({ length: 34 }, (_, i) => { const a = i / 34 * Math.PI * 2 + Math.random() * .3, r = 26 + Math.random() * 40; return `<i style="--x:${(Math.cos(a) * r / 100).toFixed(3)};--y:${(Math.sin(a) * r / 100).toFixed(3)};--s:${(5 + Math.random() * 9).toFixed(0)}px;--c:${hues[i % hues.length]}"></i>`; }).join('');
    box.innerHTML = `<div class="wl-map" aria-hidden="true"><div></div></div><div class="wl-shade" aria-hidden="true"></div><div class="wl-pop" aria-hidden="true"><b></b><b></b>${still ? '' : dots}</div>
      <div class="wl-in">${window.CHARA ? '<div class="wl-ch" aria-hidden="true"></div>' : ''}<h2><span aria-hidden="true">${W.title.map(line).join('')}</span></h2><p class="wl-catch">${fmt(W.catch)}</p><p class="wl-text">${fmt(W.text)}</p><button type="button" class="btn main" autofocus>${W.go}</button></div>`;
    const mid = r => [r.left + r.width / 2, r.top + r.height / 2], aim = r => { if (!r) return; const a = mid(r), b = [box.offsetLeft + box.offsetWidth / 2, box.offsetTop + box.offsetHeight / 2]; box.style.setProperty('--fx', a[0] - b[0] + 'px'); box.style.setProperty('--fy', a[1] - b[1] + 'px'); };      // 広がる元と、縮む先
    document.body.append(box); box.showModal(); aim(from); document.documentElement.classList.add('wl-on');

    const colors = {}; Object.keys(C.zones).forEach(c => { colors[c] = C.zones[c].color; });
    const map = new GeoMap(box.querySelector('.wl-map').firstChild, { zones: window.CLIMATE_ZONES, colors, center: [box.offsetWidth < box.offsetHeight ? 100 : 150, 12], interactive: false, active: still ? null : ['-'] });      // 縦長のカードでは、5つの気候帯がそろって見えるアジアを中心に
    map.show('grid', false);
    if (!still) timers = C.groups.map((g, i) => setTimeout(() => map.setActive(C.groups.slice(0, i + 1).flatMap(x => x.codes)), START + STEP * i));

    /* LAND にちょうど着くように落とす。着いたら目の大陸が集まり、題名が出そろう所ではじけて光る */
    const seat = box.querySelector('.wl-ch'), pal = seat && CHARA.add(seat); let landed = false;
    const cheer = () => { pal.joy(330, { m: 'open', lit: 1, glow: 1 }); pal.v.lit = 1; pal.kick('gap', 15); pal.kick('squash', -4); };
    if (pal) {
      const pop = box.querySelector('.wl-pop'), r = seat.getBoundingClientRect(), b = box.getBoundingClientRect(), k = b.width / box.offsetWidth || 1; pop.style.top = (r.top - b.top) / k + seat.offsetHeight * .8 + 'px'; pop.style.left = (r.left - b.left) / k + seat.offsetWidth / 2 + 'px';
      if (still) pal.set('win'); else { seat.style.visibility = 'hidden'; timers.push(setTimeout(() => { seat.style.visibility = ''; pal.drop(1400, .44, () => { landed = true; pal.set('think', { gap: -1, tilt: 0, m: 'idle' }); }); }, LAND - 440), setTimeout(cheer, LAND + 1000)); }
    }
    let ready = still; if (!still) timers.push(setTimeout(() => { ready = true; }, LAND + 1700));      // ボタンが見えるまでは、押されても閉じない（「完了」の二度押しなど）
    const skip = () => { if (pal && !ready) { seat.style.visibility = ''; if (!landed) pal.drop(300, .2); cheer(); } ready = true; timers.forEach(clearTimeout); map.setActive(null); box.getAnimations({ subtree: true }).forEach(a => a.finish()); };
    const bye = () => {
      if (box.classList.contains('bye')) return; const tab = document.querySelector('.tabs [aria-current]'); aim(tab && tab.getBoundingClientRect()); box.classList.add('bye'); timers.forEach(clearTimeout); document.documentElement.classList.remove('wl-on');
      setTimeout(() => { box.close(); box.remove(); if (tab) tab.focus({ preventScroll: true }); }, still ? 0 : 380);
    };
    box.addEventListener('click', e => { if (ready && (e.target === box || e.target.closest('button'))) bye(); else skip(); });
    box.addEventListener('cancel', e => { e.preventDefault(); bye(); });
  }
  window.WELCOME = { show };
})();
