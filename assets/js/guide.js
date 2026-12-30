/* はじめての人への、使い方の案内。ホームの「はじめての人はここから」（climate.html#start/first）から来たときだけ、
 * 上のタブとゲームのボタンを1つずつ、吹き出しで説明する。文は climate-content.js の guide、見た目は start.css の .gd。
 * 番地はすぐ #start に直すので、読みこみ直しや「戻る」では出ない。ほかのタブやリンクを押したら、案内は終わる */
(function () {
  'use strict';
  const nav = document.querySelector('.tabs'), top = nav && nav.closest('.top'), G = (window.CLIMATE || {}).guide; if (!top || !G) return;
  const tabs = G.map(([id]) => id === 'game' ? top.querySelector('.game-btn') : nav.querySelector(`a[href="#${id}"]`));
  let box = null, at = 0;

  /* 吹き出しはタブの真下（上の段にあるゲームのボタンでは、ボタンの真下）に置き、画面のはしからはみ出さない所で止める。三角だけは、いつもタブのまん中を指す */
  function place() {
    if (!box) return;
    const a = tabs[at], gap = 12; if (nav.contains(a)) nav.scrollLeft += a.getBoundingClientRect().left + a.offsetWidth / 2 - nav.getBoundingClientRect().left - nav.clientWidth / 2;      // 幅320pxでは、タブの段が横に動く
    const t = top.getBoundingClientRect(), r = a.getBoundingClientRect(), mid = r.left + r.width / 2 - t.left, left = Math.max(gap, Math.min(t.width - box.offsetWidth - gap, mid - box.offsetWidth / 2));
    box.style.top = (t.bottom - r.bottom < 14 ? t.height : r.bottom - t.top + 2) + 7 + 'px'; box.style.left = left + 'px'; box.style.setProperty('--x', mid - left + 'px');
  }
  function draw() {
    const last = at === G.length - 1;
    tabs.forEach((a, i) => a.classList.toggle('gd-on', i === at));
    box.innerHTML = `<small>使い方の案内　${at + 1} / ${G.length}</small><b>${tabs[at].getAttribute('aria-label') || tabs[at].textContent}</b><p>${G[at][1]}</p>
      <div class="gd-go">${last ? '' : '<button type="button" class="btn" data-end>とじる</button>'}<button type="button" class="btn main"${last ? ' data-end' : ''}>${last ? tabs[0].textContent + 'へ' : '次へ'}</button></div>`;
    place(); box.querySelector('.main').focus({ preventScroll: true });
  }
  function end() { if (!box) return; box.remove(); box = null; tabs.forEach(a => a.classList.remove('gd-on')); }
  function open() {
    end(); at = 0; box = document.createElement('div'); box.className = 'gd'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', '使い方の案内'); box.setAttribute('aria-live', 'polite');
    box.onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('end' in b.dataset) { if (at === G.length - 1) scrollTo(0, 0); return end(); } at++; draw(); };      // 最後の「まずこの6つへ」では、いちばん上にもどる
    top.append(box); draw();
  }
  function check() { if (location.hash !== '#start/first') return end(); history.replaceState(null, '', '#start'); open(); }
  addEventListener('hashchange', check); addEventListener('resize', place); addEventListener('keydown', e => { if (e.key === 'Escape') end(); });
  if (document.fonts) document.fonts.ready.then(place);      // ギャルモードの書体が後から入ると、タブの幅が変わる
  addEventListener('load', () => setTimeout(() => { if (box && document.activeElement === document.body) box.querySelector('.main').focus({ preventScroll: true }); }));      // 番地の #start へ動くとき、ボタンに置いた焦点が外れるので、置き直す
  check();
})();
