/* はじめての人への、使い方の案内。ホームの「はじめての人はここから」（climate.html#start/first）から来たときだけ、
 * 上のタブとゲームのボタンを1つずつ、吹き出しで説明する。文は climate-content.js の guide、見た目は start.css の .gd。
 * 「地図」と「見どころ」のあいだだけ、後ろの画面を地図に切りかえる。「地図」では気候を1つずつ実際に光らせ、「見どころ」では一覧そのものを指す。
 * 番地はすぐ #start に直すので、読みこみ直しや「戻る」では出ない。ほかのタブやリンクを押したら、案内は終わる */
(function () {
  'use strict';
  const nav = document.querySelector('.tabs'), top = nav && nav.closest('.top'), G = (window.CLIMATE || {}).guide; if (!top || !G) return;
  const tours = () => document.querySelector('#panel .tours'), VIEW = { map: '#map', tour: '#map' }, view = i => VIEW[G[i][0]] || '#start';      // 案内のとき、後ろに出しておく画面
  const target = i => { const id = G[i][0]; return id === 'tour' ? tours() : id === 'game' ? top.querySelector('.game-btn') : nav.querySelector(`a[href="#${id}"]`); };
  const nameOf = i => G[i][0] === 'tour' ? '見どころ' : target(i).getAttribute('aria-label') || target(i).textContent;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let box = null, at = 0, step = 1, moving = false, run = 0;      // step は、進むとき 1、戻るとき -1

  /* 吹き出しはタブの真下（上の段にあるゲームのボタンでは、ボタンの真下）に置き、画面のはしからはみ出さない所で止める。三角だけは、いつもタブのまん中を指す */
  function place() {
    if (!box) return;
    const a = target(at), gap = 12; if (!a) return; if (a === tours()) return beside(a);
    box.classList.remove('gd-r', 'gd-d');
    if (nav.contains(a)) nav.scrollLeft += a.getBoundingClientRect().left + a.offsetWidth / 2 - nav.getBoundingClientRect().left - nav.clientWidth / 2;      // 幅320pxでは、タブの段が横に動く
    const t = top.getBoundingClientRect(), r = a.getBoundingClientRect(), mid = r.left + r.width / 2 - t.left, left = Math.max(gap, Math.min(t.width - box.offsetWidth - gap, mid - box.offsetWidth / 2));
    box.style.top = (t.bottom - r.bottom < 14 ? t.height : r.bottom - t.top + 2) + 7 + 'px'; box.style.left = left + 'px'; box.style.setProperty('--x', mid - left + 'px');
  }
  /* 地図を光らせて見せるとき。吹き出しはタブの真下のまま、後ろの帯と地図を吹き出しの下までずらして、両方見えるようにする。低い画面（横にしたスマホ）では入らないので、ずらさない */
  const vmap = document.querySelector('#v-map'), mapbox = vmap.querySelector('.mapbox');
  function room() {
    vmap.classList.remove('gd-push'); if (!box || G[at][0] !== 'map') return;
    const h = box.offsetHeight + 14; if (innerHeight - top.getBoundingClientRect().bottom - h < mapbox.offsetHeight * .75) return;
    vmap.style.setProperty('--gd', h + 'px'); vmap.classList.add('gd-push');
  }
  /* 見どころの一覧を指すとき。一覧が右にある広い画面では、その左（地図の上）に置く。地図の下にある画面では、見出しのすぐ上に置く */
  const head = a => a.previousElementSibling || a;
  function beside(a) {
    a.style.setProperty('--hh', a.getBoundingClientRect().top - head(a).getBoundingClientRect().top + 'px');      // 枠（start.css の .tours.gd-on）を、見出しの上まで広げる高さ
    const t = top.getBoundingClientRect(), h = head(a).getBoundingClientRect(), wide = h.left > box.offsetWidth + 24;
    box.classList.toggle('gd-r', wide); box.classList.toggle('gd-d', !wide);
    const y = wide ? h.top + h.height / 2 - 40 : h.top - box.offsetHeight - 12, y0 = Math.max(t.bottom + 8, y);
    box.style.top = y0 - t.top + 'px'; box.style.left = (wide ? h.left - box.offsetWidth - 14 : Math.max(12, h.left - t.left - 8)) + 'px';
    box.style.setProperty('--x', '46px'); box.style.setProperty('--y', h.top + h.height / 2 - y0 + 'px');
  }
  /* 吹き出しと、指している物がいっしょに見える所まで動かす。見どころは一覧が地図の下にある画面だけ、地図は、ずらした地図が下にはみ出す画面だけ */
  function reveal() {
    const a = tours(), id = G[at][0]; let to = 0;
    if (id === 'tour') { if (box.classList.contains('gd-r')) return; to = scrollY + head(a).getBoundingClientRect().top - top.getBoundingClientRect().bottom - box.offsetHeight - 20; }
    else { scrollTo(0, 0); if (!vmap.classList.contains('gd-push')) return; const m = mapbox.getBoundingClientRect(); to = Math.min(m.bottom + 6 - innerHeight, m.top - box.getBoundingClientRect().bottom - 6); }
    to = Math.max(0, to); const from = scrollY, t0 = performance.now(); if (to === from) return; if (calm.matches) { scrollTo(0, to); return place(); }
    const slide = t => { const k = Math.max(0, Math.min(1, (t - t0) / 320)); scrollTo(0, from + (to - from) * (1 - (1 - k) ** 3)); place(); if (k < 1) run = requestAnimationFrame(slide); };
    run = requestAnimationFrame(slide);      // ブラウザの smooth だと、途中で「次へ」「戻る」を押したときに、ずれた所で止まることがある
  }
  const light = i => { document.querySelectorAll('.gd-on').forEach(a => a.classList.remove('gd-on')); const a = i < 0 ? null : target(i); if (a) a.classList.add('gd-on'); };
  /* 気候を順に1つずつ光らせ、最後の1つは光ったまま残す。上の帯のボタンを代わりに押すので、地図も解説も、自分で押したときと同じになる */
  const legend = document.querySelector('#legend'), clear = document.querySelector('#clear');
  let demo = 0, lit = false, mine = false;      // mine は、案内が代わりに押しているあいだだけ true
  const press = b => { mine = true; b.click(); mine = false; };
  function dark() { clearTimeout(demo); if (lit && !clear.disabled) press(clear); lit = false; }
  function show(codes) {
    if (!clear.disabled) press(clear);
    const next = i => { lit = true; press(legend.querySelector(`[data-code="${codes[i]}"]`)); if (i < codes.length - 1) demo = setTimeout(next, 1500, i + 1); };
    if (calm.matches) next(codes.length - 1); else demo = setTimeout(next, 700, 0);
  }
  /* i 番めへ。後ろの画面を変えるときは、変わったあと（check）に吹き出しをかく */
  function go(i) { cancelAnimationFrame(run); dark(); step = i < at ? -1 : 1; at = i; if (location.hash === view(i)) return draw(); moving = true; location.replace(view(i)); }
  function draw() {
    if (!target(at)) return go(at + step);      // 気候を選んだままで、見どころの一覧が出ていないとき
    const last = at === G.length - 1;
    light(at);
    box.innerHTML = `<small>使い方の案内　${at + 1} / ${G.length}</small><b>${nameOf(at)}</b><p>${G[at][1]}</p>
      <div class="gd-go">${at ? '<button type="button" class="btn gd-back" data-back>戻る</button>' : ''}${last ? '' : '<button type="button" class="btn" data-end>とじる</button>'}<button type="button" class="btn main"${last ? ' data-end' : ''}>${last ? '完了' : '次へ'}</button></div>`;
    room(); place(); reveal(); if (G[at][2]) show(G[at][2]);
    (step < 0 && box.querySelector('[data-back]') || box.querySelector('.main')).focus({ preventScroll: true });
  }
  function end() { if (!box) return; cancelAnimationFrame(run); clearTimeout(demo); lit = false; vmap.classList.remove('gd-push'); box.remove(); box = null; moving = false; light(-1); }
  function close() { dark(); end(); if (location.hash !== '#start') location.replace('#start'); }      // 「とじる」と Esc では、案内を始めた画面にもどる
  function open() {
    end(); at = 0; step = 1; box = document.createElement('div'); box.className = 'gd'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', '使い方の案内'); box.setAttribute('aria-live', 'polite');
    box.onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('end' in b.dataset) { const done = at === G.length - 1, from = b.getBoundingClientRect(); close(); if (done) { scrollTo(0, 0); if (window.WELCOME) WELCOME.show(from); } return; } go(at + ('back' in b.dataset ? -1 : 1)); };      // 最後の「完了」では、いちばん上にもどして、ようこその画面を出す（welcome.js）
    top.append(box); draw();
  }
  function check() { if (moving && box && location.hash === view(at)) { moving = false; return draw(); } if (location.hash !== '#start/first') return end(); history.replaceState(null, '', '#start'); open(); }
  addEventListener('hashchange', check); addEventListener('resize', () => { room(); place(); }); addEventListener('scroll', () => { if (box && target(at) === tours()) place(); }, { passive: true });
  addEventListener('keydown', e => { if (e.key === 'Escape' && box) close(); });
  /* 見どころや地図を押したら、案内を終えてそのまま使ってもらう。帯か地図のときは、見本の光を先に消しておき、押した気候だけが光るようにする。
   * 地図は指をはなしたときに選ばれ、click はそのあとに来るので、消すのは指をつけたとき（キーボードのときは click） */
  const main = document.querySelector('main'), ofMap = e => e.target.closest('#legend, #stage');
  main.addEventListener('pointerdown', e => { if (box && lit) { clearTimeout(demo); if (ofMap(e)) dark(); } }, true);
  main.addEventListener('click', e => { if (!box || mine || view(at) !== '#map') return; if (lit && ofMap(e)) dark(); end(); }, true);
  top.addEventListener('click', e => { if (box && e.target.closest('a')) dark(); }, true);      // ほかのタブへ行くとき、光らせたままにしない
  if (document.fonts) document.fonts.ready.then(place);      // ギャルモードの書体が後から入ると、タブの幅が変わる
  addEventListener('load', () => setTimeout(() => { if (box && document.activeElement === document.body) box.querySelector('.main').focus({ preventScroll: true }); }));      // 番地の #start へ動くとき、ボタンに置いた焦点が外れるので、置き直す
  check();
})();
