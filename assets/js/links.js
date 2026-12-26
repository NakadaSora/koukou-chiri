/* つながる単元。解説のいちばん下に、関係するほかの単元への入口を出す。移った先の上には、戻る帯を出す
 *   いま開いている番地（#map/Cs など）を links.js の pair とくらべ、相手の番地を並べる。
 *   国を開いているときは、同じ国をほかの単元で見る入口も出す（どのページにその国があるかは link-lands.js） */
(function () {
  'use strict';
  const L = window.LINKS, LANDS = window.LINK_LANDS, panel = document.getElementById('panel');
  if (!L || !panel) return;
  const page = document.body.dataset.unit, names = (window.COUNTRIES || { names: {} }).names;
  const $ = s => panel.querySelector(s);
  const href = a => a.includes('#') ? a.replace('#', '.html#') : a + '.html';
  /* 番地を、ページ・途中・最後の組にわける */
  const cut = a => { const [p, h] = a.split('#'), s = h.split('/'), last = s.pop(); return { page: p, path: s.join('/'), codes: last.split('+') }; };
  /* 2 ぴったり同じ、1 番地の中の1つを開いている、0 ちがう */
  const fit = (a, now) => {
    const x = cut(a); if (x.page !== now.page || x.path !== now.path) return 0;
    if (!now.codes.every(c => x.codes.includes(c))) return 0;
    return x.codes.length === now.codes.length ? 2 : now.codes.length === 1 ? 1 : 0;
  };
  function find(now) {
    const out = [];
    L.pair.forEach(([a, b, why]) => { [[a, b], [b, a]].forEach(([me, to]) => { const f = fit(me, now); if (f) out.push({ to, why, f }); }); });
    return out.sort((x, y) => y.f - x.f);
  }

  /* ==== 戻る帯 ====
   * 単元をまたぐリンクを押すと、もとの所を積んでおき、移った先の上に「〜に戻る」を出す。戻ると1つ降ろすので、何回移っても順にたどれる。
   * 単元のメニューやブラウザの「戻る」で別の単元へ行ったときは、いまの単元に着いた分まで降ろす */
  const KEY = 'chiri-back', main = document.querySelector('main'), top = document.querySelector('.top');
  const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || []; } catch (e) { return []; } };
  const write = v => { try { sessionStorage.setItem(KEY, JSON.stringify(v.slice(-12))); } catch (e) { /* 覚えられない環境では、帯を出さないだけ */ } };
  const here = () => page + location.hash, unitOf = a => a.split('#')[0];
  const last = () => { const v = read(), n = v.length; while (v.length && unitOf(v[v.length - 1].to) !== page) v.pop(); if (v.length < n) write(v); return v[v.length - 1]; };
  /* いま見ているものの名前。何も選んでいないときは、単元の名前だけにする */
  const title = () => { if (!location.hash.includes('/')) return ''; const h = $('.tour.on h4') || $('h2'); return L.name[here()] || (h ? h.textContent.trim() : ''); };
  const leave = (to, why) => { const f = last(), v = read(); if (f && f.at === to) v.pop(); else v.push({ at: here(), to, why: why || '', name: title() }); write(v); };
  const bar = document.createElement('div'); bar.className = 'ret'; bar.hidden = true; top.after(bar);
  function drawBar() {
    const f = last(), s = f ? `<a href="${href(f.at)}"><i aria-hidden="true">←</i><span>${L.unit[unitOf(f.at)]}${f.name ? `の「${f.name}」` : ''}に戻る</span></a>${f.why && f.to === here() ? `<p>${f.why}</p>` : ''}<button type="button" aria-label="この帯を閉じる">×</button>` : '';
    if (bar.dataset.now !== s) { bar.innerHTML = s; bar.dataset.now = s; } bar.hidden = !f; document.documentElement.classList.toggle('has-ret', !!f);
  }
  bar.addEventListener('click', e => { if (e.target.closest('button')) { write([]); drawBar(); draw(true); } else if (e.target.closest('a') && !newTab(e)) { const v = read(); v.pop(); write(v); } });
  const newTab = e => e.metaKey || e.ctrlKey || e.shiftKey;
  main.addEventListener('click', e => {
    const a = e.target.closest('a[href*=".html#"]'); if (!a || newTab(e)) return;
    const to = a.getAttribute('href').replace('.html#', '#'); if (L.unit[unitOf(to)] && unitOf(to) !== page) leave(to, a.dataset.why);
  });

  /* 国の入口。[ページ, ハッシュ, 見られるもの] */
  const LAND_TO = [['agriculture', 'crop', '作物と家畜'], ['industry', 'res', '資源と製品'], ['industry', 'power', '発電'], ['population', 'pyr', '人口ピラミッド'], ['culture', 'union', '国家群'], ['trade', 'trade', '貿易'], ['environment', 'where/co2', '二酸化炭素']];
  const LAND_AT = /^#(?:crop|food|res|power|pyr|pop|union|trade|(?:where|serv)\/\w+)\/([A-Z]{2})(?:\/|$)/;
  const landHere = () => { const m = page !== 'climate' && page !== 'landform' && location.hash.match(LAND_AT); return m && names[m[1]] ? m[1] : null; };

  /* ==== 解説の下の入口 ==== */
  const row = o => `<a href="${href(o.to)}" data-to="${o.to}" data-why="${o.why}"><small>${L.unit[unitOf(o.to)]}${o.back ? '<em>さっき見ていた所</em>' : ''}</small><b>${L.name[o.to]}</b><span>${o.why}</span><i aria-hidden="true">→</i></a>`;
  function html() {
    const h = location.hash.slice(1), k = landHere(); let list = [];
    if (h.includes('/')) {
      list = find(cut(page + '#' + h));
      if (!list.length && h.split('/').length > 2) list = find(cut(page + '#' + h.split('/').slice(0, 2).join('/')));      // 品目の相手国など、1つ奥を開いているとき
    }
    const f = last(), i = f ? list.findIndex(o => o.to === f.at) : -1; if (i >= 0) { list[i].back = true; list.unshift(list.splice(i, 1)[0]); }
    const lands = k ? LAND_TO.filter(([p, m]) => p !== page && LANDS[p + '/' + m.split('/')[0]].split(' ').includes(k)) : [];
    if (!list.length && !lands.length) return '';
    return `<nav class="lk" aria-label="つながる単元">${list.length ? `<h3>つながる単元</h3><div class="lk-l">${list.map(row).join('')}</div>` : ''}
      ${lands.length ? `<h3>${names[k]}を、ほかの単元で見る</h3><div class="lk-c">${lands.map(([p, m, n]) => `<a href="${p}.html#${m}/${k}">${n}</a>`).join('')}</div>` : ''}</nav>`;
  }
  function draw(again) {
    const old = panel.querySelector('.lk'); if (old && again !== true) return; if (old) old.remove();
    ($('.tour-b') || panel).insertAdjacentHTML('beforeend', html());      // 見どころが開いているときは、その中身の終わりに出す
  }
  const all = () => { drawBar(); draw(); };
  /* 解説が書きかわるたびに付け直す */
  new MutationObserver(all).observe(panel, { childList: true });
  addEventListener('hashchange', drawBar); addEventListener('pageshow', e => { if (e.persisted) { drawBar(); draw(true); } });
  all();
})();
