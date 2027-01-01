/* どの単元のページでも使う小さな道具と、赤シート */
window.CHIRI = (function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const sum = a => a.reduce((x, y) => x + y, 0), sign = n => String(n).replace('-', '−');
  /* [[語]] を、赤シートで隠せる赤い文字にする */
  const fmt = s => s.replace(/\[\[(.+?)\]\]/g, '<span class="key">$1</span>');
  /* 題名や選択肢のような短い文を、言葉の途中で折り返さない。折り返してよい所（ひらがなや「、。」のあとの、漢字・カタカナ・数字の前。「、。」のあとは、ひらがなの前でも）に <wbr> を入れる。「お茶」「ご飯」の「お」「ご」のあとと、「読み方」「使い方」の「方」の前には入れない。
   * Chrome は CSS の word-break: auto-phrase が同じことをするので、そのまま。iPhone の Safari は使えないので、keep-all と、この <wbr> で同じ見え方にする */
  const soft = CSS.supports('word-break', 'auto-phrase') ? s => s : s => String(s).replace(/<[^>]*>|[ぁ-ぉか-こさ-ん、。？！）」』](?!方(?![向角面言]))(?=[一-龠々ァ-ヴA-Za-z0-9「『（]|ほとんど|たくさん|すべて)|[、。？！](?=[ぁ-ん])/g, m => m[0] === '<' ? m : m + '<wbr>');
  /* 塗りの上の文字は、明るさを見て黒か白にする */
  const inkOn = h => {
    const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4);
    return .2126 * v[0] + .7152 * v[1] + .0722 * v[2] > .2 ? '#1d1d1f' : '#ffffff';
  };
  const latlon = ([lo, la]) => `${la < 0 ? '南緯' : '北緯'}${Math.abs(la).toFixed(0)}度　${lo < 0 ? '西経' : '東経'}${Math.abs(lo).toFixed(0)}度`;
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const same = (a, b) => a.length === b.length && b.every(x => a.includes(x));
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* 保存できない環境では何もしない */ } } };
  /* 「結果を送る」。スマホでは送る先を選ぶ画面、PCではコピー。b は押したボタン、hash は番地の「#」から後ろ。
   * 番地は <head> の canonical からとるので、手元で開いて試したときも、公開版の番地になる。
   * 番地は文の最後に入れて、1つの文でわたす。分けてわたすと、iPhone では送る先のアプリによって、文か番地の片方が消えることがある */
  const share = async (b, text, hash = '') => {
    text += '\n' + (document.querySelector('link[rel=canonical]') || location).href.split('#')[0] + hash; window.STATS.log('share');
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text }); } catch (e) { /* 送るのをやめた */ } return; }
    try { await navigator.clipboard.writeText(text); b.textContent = 'コピーした'; } catch (e) { b.textContent = 'コピーできなかった'; }
    setTimeout(() => { if (b.isConnected) b.textContent = '結果を送る'; }, 1800);
  };

  /* ==== 入口のタブ「まずこの◯つ」 ====
   * どの単元も同じ形にする。地図は、できあがった .st-map に呼ぶ側が描く。
   * o.items = [{ title, text, world（世界全体の地図か）, over（地図に重ねる HTML）, lit（下の帯で光らせるもの。litUp を見る）, one（名前と説明を続けて書くか）,
   *              rows: [{ href, cls, mark, name, text }], go: { href, attr, text }, why: { fig, title, lead, rows: [[見出し, 文, 色か型]] } }]
   * いちばん下は、ここまでのまとめのクイズ（quiz.js の first）と、進みぐあい（points.js の way）。o.end はその下の、ほかの中身がどこにあるか */
  const startSheet = (root, o) => {
    const row = r => `<li><a href="${r.href}"${r.cls ? ` class="${r.cls}"` : ''}>${r.mark || ''}<span><b>${r.name}</b>${r.text}</span></a></li>`;
    const why = w => `${w.fig}<div class="st-text st-why"><h4>${w.title}</h4><p>${fmt(w.lead)}</p><dl>${w.rows.map(([k, v, z]) => `<dt${z[0] === '#' ? ` style="--z:${z}"` : ` class="${z}"`}>${k}</dt><dd>${fmt(v)}</dd>`).join('')}</dl></div>`;
    root.innerHTML = `<h2>まずこの${o.items.length}つ</h2><p class="lead">${o.lead}</p>
      <ol class="st">${o.items.map((t, i) => `<li class="box"><div class="st-fig"><div class="st-map${t.world ? ' world' : ''}" role="group" aria-label="${t.title}の${o.pic || '地図'}">${t.over || ''}</div>${t.lit ? `<div class="st-abc${t.lit[0].code ? '' : ' names'}" role="group" aria-label="光らせるものを選ぶ">${litBar(t.lit)}</div>` : ''}</div>
        <div class="st-text"><h3><i>${i + 1}</i>${t.title}</h3><p>${fmt(t.text)}</p>
        <ul${t.one ? ' class="one"' : ''}>${t.rows.map(row).join('')}</ul>
        ${t.go ? `<a class="st-go" href="${t.go.href}"${t.go.attr || ''}>${t.go.text || 'まとめて地図で見る'}</a>` : ''}</div>
        ${t.why ? why(t.why) : ''}</li>`).join('')}</ol>
      <section class="st-q" id="st-q" aria-label="ここまでのクイズ"></section><div class="st-way"></div><p class="st-end">${o.end}</p>`;
    dressKeys(root); window.quiz.first($('#st-q', root)); window.POINTS.refresh();
  };

  /* 押すと光る図。下の帯か、図の中を押すと、その1つだけが光る。もう一度押すか、ほかの所を押すと全部にもどる。
   * 帯は startSheet の lit = [{ id, name, color, code（大きく出す字。なくてよい）}]。色が3つ以上あって、どれがどこか見分けにくい図に付ける。
   * o.light(id) 図を光らせる（null で全部）/ o.hit(e) 押した所の id / o.play 自動で光らせる順（true で帯の順）。
   * 開いて最初に見える1つだけは、押せるとわかるように、見えたときに1回ずつ自動で光る */
  const litName = s => s.replace(/（.*?）/g, '').replace(/[・の](?=.)/g, '$&<wbr>').replace('|', '<wbr>');
  const litBar = L => L.map(x => `<button type="button" data-lit="${x.id}" aria-pressed="false" style="--z:${x.color};--zi:${inkOn(x.color)}">${x.code ? `<b class="code">${x.code}</b>` : ''}<span>${litName(x.name)}</span></button>`).join('');
  let played = false;
  const litUp = (el, o) => {
    const box = el.nextElementSibling, all = () => $$('button', box); let now = null, timers = [], used = false;
    const light = id => { now = id; o.light(id); all().forEach(b => b.setAttribute('aria-pressed', b.dataset.lit === id)); };
    const press = id => { used = true; timers.forEach(clearTimeout); light(id === now ? null : id); };
    box.onclick = e => { const b = e.target.closest('button'); if (b) press(b.dataset.lit); };
    el.classList.add('tap'); el.addEventListener('click', e => { if (!e.target.closest('.map-ui, .map-key')) press(o.hit(e) || null); });
    const play = o.play || !played; played = true;
    if (play && !matchMedia('(prefers-reduced-motion: reduce)').matches) new IntersectionObserver((E, ob) => {
      if (!E.some(x => x.isIntersecting)) return; ob.disconnect(); if (used) return;
      timers = (Array.isArray(play) ? play : all().map(b => b.dataset.lit)).concat(null).map((id, i) => setTimeout(light, 900 + i * 950, id));
    }, { threshold: .6 }).observe(el);
    return { set(L) { timers.forEach(clearTimeout); used = true; now = null; box.innerHTML = litBar(L); } };      // 図の中身を切り替えたとき、帯も入れかえる
  };

  /* ==== グループ（熱帯、自給的農業など）の全体の説明へ行く入口 ====
   * 色つきの名前は押せて、灰色の字だけの名前はただの見出し、と全単元でそろえる。
   * 解説の中のものは data-grp（グループ）か data-pick（1つ）を持つので、押したときの動きは各ページの panel の click で決める */
  const tint = h => `--z:${h};--zi:${inkOn(h)}`;
  /* 上の帯。1つしかないグループは、押すとその1つの解説になるので「›」を付けない */
  const groupBtn = (g, color, label, cls) => `<button type="button" class="${cls || 'lg-name'} grp-b${g.codes.length > 1 ? '' : ' solo'}" data-group="${g.id}" title="${g.name}" style="${tint(color)}"><span>${label || g.name}</span></button>`;
  /* 1つの解説の上 */
  const groupUp = (g, color, name) => g.codes.length > 1 ? `<button type="button" class="p-up" data-grp="${g.id}" style="${tint(color)}"><span>${name || g.name}${/る$/.test(g.name) ? '' : 'の'}${g.codes.length}つを見比べる</span></button>` : '';
  /* 最初の一覧。グループの見出しと、1つずつの行 */
  const groupHead = (g, color) => `<h3 class="p-gh"><button type="button" class="p-up" data-grp="${g.id}" style="${tint(color)}"><span>${g.name}<small>${fmt(g.rule)}</small></span></button></h3>`;
  /* 見くらべの行。main なら行ごと押せて、そうでなければ札（tag）だけが押せる。どちらも、その1つの解説へ行く（data-pick） */
  const pickRow = (c, tag, html, main) => main ? `<li class="go"><button type="button" data-pick="${c}">${tag}<span>${html}</span></button></li>`
    : `<li>${tag.replace(/^<span/, `<button type="button" data-pick="${c}"`).replace(/<\/span>$/, '</button>')}<span>${html}</span></li>`;
  const PICK_NOTE = '<small>押すと、1つずつの説明へ</small>';
  const goRow = (attr, mark, html) => `<li class="go"><button type="button" ${attr}>${mark}<span>${html}</span></button></li>`;

  /* ==== 単元の切り替え ====
   * 上の帯の1段目に、全単元（units.js）をいつも並べる。どこからでも1回押せば移れる。いまの単元だけ白くする */
  (function () {
    const h = $('.top h1'), units = (window.UNITS || []).filter(u => u.href); if (!h || !units.length) return;
    const now = document.body.dataset.unit + '.html', nav = document.createElement('nav'), at = u => u.href === now ? 'page' : u.area && document.body.classList.contains('wh-p') ? 'true' : '';      // 地誌は、地域のページ（china-whole.html など）を開いているときも白くする
    nav.className = 'units'; nav.setAttribute('aria-label', '単元');
    nav.innerHTML = units.map(u => `<a href="${u.href}" aria-label="${u.title}"${at(u) && ` aria-current="${at(u)}"`}><span>${u.title}</span><span class="s">${u.short || u.title}</span></a>`).join('');
    h.after(nav);
    /* ホームの「つづきから」（index.html の #cont）。最後に見ていた単元と画面（# から後ろ）を、この端末の中だけに1つ覚える。アプリごと閉じられても残るように、かくれたときにも覚える */
    if (!units.some(u => u.href === now && !u.area)) return;      // 地誌は覚えない。前に見ていた単元を、そのまま残す
    const keep = () => store.set('chiri-last', now + location.hash);
    keep(); addEventListener('pagehide', keep); document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); });
  })();

  /* ==== 赤シート ==== */
  const sheetBtn = $('#sheet');
  function dressKeys(root) {
    const on = document.body.classList.contains('sheet');
    $$('.key', root).forEach(k => {
      if (on) { k.tabIndex = 0; k.setAttribute('role', 'button'); if (!k.classList.contains('seen')) k.setAttribute('aria-label', '隠れている語。押すと表示'); }
      else { k.removeAttribute('tabindex'); k.removeAttribute('role'); k.removeAttribute('aria-label'); k.classList.remove('seen'); }
    });
    $$('.list table', root).forEach(fitCols);
  }
  /* 一覧表の、スマホでの列の幅。左の名前の列を細くし、説明の列は文の長さに合わせて、1列が画面に収まる幅にする。使うのは unit.css の760px以下の設定だけ */
  const NAME_W = 92;
  function fitCols(t) {
    const cols = $$('col', t); if (cols.length < 2 || t.style.getPropertyValue('--tw')) return;
    const len = x => [...x].reduce((a, c) => a + (c.charCodeAt(0) < 256 ? .58 : 1), 0) * 12.5, rows = $$('tbody tr:not(.g)', t), heads = $$('thead th', t); const ws = [NAME_W + 'px'];
    cols.forEach((c, i) => {
      if (!i) return c.style.setProperty('--pw', NAME_W + 'px');
      const cells = rows.map(r => r.cells[i]).filter(Boolean).map(d => d.innerHTML.replace(/<br>|<\/li>|<\/p>/g, '\n').replace(/<[^>]*>/g, '').split('\n').map(len)), long = Math.max(len(heads[i].textContent), ...cells.flat());
      const fix = rows.some(r => r.cells[i] && (r.cells[i].matches('.h') || r.cells[i].querySelector('ol')));       // 折り返さない列
      /* 短い語だけの列は細く、文の列は150px以上。長い文は7行くらいまでに収まるように、画面の幅まで広げる */
      let w = Math.max(58, len(heads[i].textContent) + 14, fix ? long + 22 : Math.min(96, long + 22)); while (w < 226 && cells.some(d => d.reduce((a, x) => a + Math.ceil(x / (w - 20)), 0) > (w < 150 ? 3 : 7))) w += 6;
      if (cols.length === 3) w = i === 1 ? 108 : 120;       // 3列の表は、横に送らずに全部が入る
      ws.push(`min(${Math.round(w)}px, 100vw - 126px)`); c.style.setProperty('--pw', i === cols.length - 1 ? 'auto' : ws[i]);
    });
    $$('tr.g th', t).forEach(h => { const b = document.createElement('div'); b.className = 'gs'; b.append(...h.childNodes); h.append(b); });       // 横に送っても、見出しを左に残すため
    t.style.setProperty('--tw', cols.length === 2 ? '0px' : `calc(${ws.join(' + ')})`);
  }
  if (sheetBtn) sheetBtn.onclick = () => {
    const on = document.body.classList.toggle('sheet');
    sheetBtn.setAttribute('aria-pressed', on); $$('.key.seen').forEach(k => k.classList.remove('seen')); dressKeys(document);
  };
  const reveal = e => {
    const k = e.target.closest && e.target.closest('.key');
    if (!k || !document.body.classList.contains('sheet')) return;
    if (e.type === 'keydown') { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); }
    k.classList.toggle('seen');
    if (k.classList.contains('seen')) k.removeAttribute('aria-label'); else k.setAttribute('aria-label', '隠れている語。押すと表示');
    e.stopPropagation(); e.preventDefault();
  };
  document.addEventListener('click', reveal, true); document.addEventListener('keydown', reveal, true);

  /* ==== 重要ポイントの道すじ ====
   * 「まずこの◯つ」→ 重要ポイント → クイズ、と続けて進めるようにする。進む順はいつも同じ。どこまで解いたかは points.js が数える。
   * PATH は、重要ポイントのある画面の並び。各単元の js が tourPath([[番地, 名前, 重要ポイントの配列], …]) でわたす */
  const pairs = L => L.map((x, i) => Array.isArray(x) ? x : [x, i]);
  let PATH = [];
  const tourPath = P => { PATH = P.map(([href, name, L]) => ({ href, name, list: pairs(L) })); if (window.POINTS) window.POINTS.carry(); };
  const path = () => PATH, seeks = p => { const i = p.list.findIndex(([t]) => !window.POINTS.has(t.title)); return p.list[Math.max(0, i)][1]; };      // seeks は、その画面で次に読む行の番号
  /* 解いたあとに出す、次へ進む行。まだ解いていないものを、すぐ下から順にさがす。この画面を全部解いたら次の画面へ、重要ポイントを全部解いたらクイズへ */
  const tourNext = (L, open, key) => {
    const S = window.POINTS, k = L.findIndex(([t]) => t === open), n = L.slice(k + 1).concat(L.slice(0, k)).find(([t]) => !S.has(t.title)), line = s => `<span><small>次へ</small><b>${soft(s)}</b></span>`;
    if (n) return `<button type="button" class="ask-n tour-next" data-${key}="${n[1]}">${line(n[0].title)}</button>`;
    const i = PATH.findIndex(p => p.list.some(([t]) => t === open)), to = PATH.slice(i + 1).concat(PATH.slice(0, i)).find(p => p.list.some(([t]) => !S.has(t.title)));
    return to ? `<a class="ask-n" href="${to.href}" data-seek="${seeks(to)}">${line(`「${to.name}」の重要ポイント`)}</a>` : `<a class="ask-n" href="#quiz/core">${line('クイズ「重要」')}</a>`;
  };

  /* ==== 重要ポイント ====
   * いちばん読んでほしい所。地図の海と同じ濃い色の面に、明かりをならべる。押すと、その行の下に中身が開く。開くのは1つだけで、開いている行をもう一度押すと閉じる。
   * 中身は、説明と図、そのすぐ下に1問（points.js の ask）。正解すると、その行の明かりがともる。図のほかの中身とつながる単元は、1問の下に出す。
   * L は重要ポイントの配列（または [重要ポイント, 番号] の組）、open は開いているもの、body はその中身の HTML。
   * o = { key（ボタンの data-◯◯。はじめは tour）, home（閉じるときの data-◯◯。はじめは home）, mark（題名の右の印） }
   * 開く・閉じるの動きは、ほかのボタンと同じく各ページの panel の click で決める */
  /* 30秒の動画がある重要ポイント（data/videos.js）には、動画の1場面を見せたボタンを付ける。押したあとの動きは videos.js */
  const videoBtn = t => { const v = (window.VIDEOS || []).find(x => x.tour === t.title); return v ? `<button type="button" class="tour-v" data-video="${v.id}"><span class="tv-p" style="background-image:url(assets/video/${v.id}.jpg)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11.2-6.8a1 1 0 0 0 0-1.72L9.5 4.34A1 1 0 0 0 8 5.2z"/></svg></span><span class="tv-t">動画で見る<small>30秒・音が出ます</small></span></button>` : ''; };
  /* 中身を、はじめの図と、そのほかに分ける */
  const split = html => { const b = document.createElement('div'); b.innerHTML = html; const f = b.firstElementChild, fig = f && f.matches('.p-fig') ? f.outerHTML : ''; if (fig) f.remove(); return [fig, b.innerHTML.trim()]; };
  const tourList = (list, open, body, o = {}) => {
    const S = window.POINTS, L = pairs(list), key = o.key || 'tour', at = (PATH.find(p => p.list.some(([t]) => t === L[0][0])) || {}).href, go = !open && L.find(([t]) => !S.has(t.title));
    return `<section class="kp" data-at="${at}"><header class="kp-h">${S.head(L)}</header><div class="tours">${L.map(([t, i]) => {
      const on = t === open, nx = go && go[0] === t, [fig, more] = on ? split(body(t)) : [];
      return `<div class="tour${on ? ' on' : nx ? ' nx' : ''}" data-row="${i}"><h4><button type="button" data-${on ? o.home || 'home' : key}="${i}" aria-expanded="${on}">${S.lamp(t.title)}<span>${soft(t.title)}</span>${nx ? '<em>ここから</em>' : ''}${o.mark ? o.mark(t) : ''}<i aria-hidden="true"></i></button></h4>${on
        ? `<div class="p-body tour-b">${videoBtn(t)}<p class="tour-t">${S.text(t)}</p><button type="button" class="btn tour-up" data-see>上の図を見る</button>${fig}</div>${S.ask(t, () => tourNext(L, t, key))}<div class="p-body tour-b tour-m">${more}</div>` : ''}</div>`;
    }).join('')}</div><div class="kp-way">${S.way(at)}</div></section>`;
  };
  const panelBox = $('#panel'), calmly = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  /* 地図や図を見せる。スマホの縦では、図の上のはしを画面の上のバーのすぐ下にそろえ、光った所と説明の出だしを続けて見せる（settle より後に動かす）。
   * ほかの画面では block の位置へ動かす。el をはぶくと、いま出ている図 */
  const upright = matchMedia('(max-width: 760px) and (orientation: portrait)');
  const showFig = (el, block = 'center') => {
    el = el || $$('.stage').find(x => x.offsetParent); if (!el) return;
    if (!upright.matches) { el.scrollIntoView({ behavior: calmly(), block }); return; }
    setTimeout(() => { const b = el.closest('.mapbox') || el; scrollTo({ top: b.getBoundingClientRect().top + scrollY - $('.top').offsetHeight, behavior: calmly() }); });
  };
  /* 解説を書きかえたあとの位置。重要ポイントが開いたままなら動かさず、ほかの所から開いたときはその行を、それ以外は先頭を見せる */
  let lastTour = '';
  /* 何かを選んでいるときの解説のいちばん上に、選ぶ前へもどすボタンを置く。グループ全体や1つ前へ行くボタンがあれば、右にならべる。
   * all は [押したときの data-◯◯, 名前]。はじめから同じ働きのボタンがある解説では、その名前を使う */
  function allBar([attr, label]) {
    const bar = document.createElement('div'); bar.className = 'p-nav'; let f = panelBox.firstElementChild;
    if (f && f.matches(`.back[data-${attr}]`)) { label = f.textContent; f.remove(); }
    bar.innerHTML = `<button type="button" class="p-all" data-${attr}>${label}</button>`;
    f = panelBox.firstElementChild; panelBox.prepend(bar); if (f && f.matches('.p-up, .back')) bar.append(f);
    const n = bar.nextElementSibling; if (n && n.style.height === '12px') n.remove(); else if (n) n.style.marginTop = '';
  }
  const panelTop = all => {
    const P = $('.kp', panelBox), i = $('.p-intro', panelBox); if (P && i) i.before(P);      // いちばん大事な所なので、画面の説明より先に見せる
    if (all) allBar(all);
    const r = $('.tour.on', panelBox), id = r ? $('h4 span', r).textContent : '';
    if (!r) { panelBox.scrollTop = 0; document.documentElement.classList.remove('tour-first'); } else if (id !== lastTour) panelBox.scrollTop += r.getBoundingClientRect().top - panelBox.getBoundingClientRect().top;
    lastTour = id;
  };
  /* 「まずこの◯つ」から来たときと、「次の重要ポイント」で進んだときの位置。開いた重要ポイントが、図といっしょに見える所にする。
   * 解説が図の下にある画面では、開いた重要ポイントを図のすぐ下に出し（unit.css の .tour-first。重要ポイントを閉じるまで）、図の上のはしを上のバーのすぐ下にそろえる。図がたてに長いときは、重要ポイントの出だしが見える所まで送る。
   * 解説の枠が右にある画面では、見出しから1問の終わりまでが枠に入るなら、ついた明かりも見えるように見出しから見せる。入らなければ、その行から見せる */
  function seeTour() {
    const r = $('.tour.on', panelBox), y = e => e.getBoundingClientRect().top; if (!r) return;
    $('h4 button', r).focus({ preventScroll: true });
    if (getComputedStyle(panelBox).overflowY === 'auto') { const h = r.parentNode.previousElementSibling, q = ($('.ask', r) || r).getBoundingClientRect().bottom; panelBox.scrollTop += (q - y(h) < panelBox.clientHeight ? y(h) : y(r)) - y(panelBox); return; }
    setTimeout(() => { const s = $$('.stage').find(x => x.offsetParent), b = s && (s.closest('.mapbox') || s); if (b) scrollTo({ top: scrollY + Math.max(y(b) - $('.top').offsetHeight, y(r) + Math.min(r.offsetHeight, 190, innerHeight * .25) - innerHeight), behavior: calmly() }); });
  }
  if (panelBox) {
    let hold = null, walk = false;
    /* 重要ポイントへのリンク。data-seek は行の番号。「まずこの◯つ」の項目の data-go も同じで、こちらは各単元が先に開いている。
     * 画面が切りかわったあとに、まだ開いていなければ、その行を押したのと同じことをする。もうその画面にいるときは、すぐに開く */
    document.addEventListener('click', e => {
      const a = e.target.closest('a[data-seek], #start a[data-go]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const i = (a.dataset.seek || a.dataset.go).replace(/\D/g, ''), to = a.hash.split('/')[0];
      const open = ev => {
        if (ev && '#' + (ev.newURL.split('#')[1] || '').split('/')[0] !== to) return;
        const row = () => $(`.tour[data-row="${i}"] h4 button`, panelBox), all = $('.p-all', panelBox); if (!row() && all) all.click();      // 前に選んだものが残っているときは、一覧にもどす
        const b = row(); if (!b) return; document.documentElement.classList.add('tour-first');
        if (b.getAttribute('aria-expanded') === 'true') seeTour(); else { walk = true; b.click(); walk = false; }
      };
      if (location.hash === a.hash) { e.preventDefault(); open(); } else addEventListener('hashchange', open, { once: true });
    });
    panelBox.addEventListener('click', e => {
      if (e.target.closest('[data-reply], [data-sound]')) { hold = null; return; }      // 1問に答えたとき（points.js）
      if (walk || e.target.closest('.tour-next')) { document.documentElement.classList.add('tour-first'); hold = { next: true }; return; }
      const r = e.target.closest('.tour'), b = r && e.target.closest('button'); hold = b ? { id: r.dataset.row, y: r.getBoundingClientRect().top, head: !!b.closest('h4') } : null;
      if (e.target.closest('[data-see]')) { const s = $$('.stage').find(x => x.offsetParent); if (s) showFig(s, s.offsetHeight > innerHeight * .8 ? 'start' : 'center'); }
    }, true);
    /* 各ページが書きかえたあと。上の行が閉じても、押した行は画面の同じ所に残し、開いた中身が下にはみ出すぶんだけ送る */
    const settle = h => {
      if (h.next) return seeTour(); const r = $(`.tour[data-row="${h.id}"]`, panelBox); if (!r) return;
      const own = getComputedStyle(panelBox).overflowY === 'auto', by = (d, behavior) => { if (Math.abs(d) >= 1) (own ? panelBox : window).scrollBy({ top: d, behavior }); };
      if (!own && !h.head) return;      // せまい画面で中身のボタンを押したときは、上の図へ動くので、もどさない
      by(r.getBoundingClientRect().top - h.y, 'instant'); if (!h.head) return;
      $('h4 button', r).focus({ preventScroll: true });
      if (r.classList.contains('on')) {
        if (!own && document.documentElement.classList.contains('tour-first')) return seeTour();
        const p = panelBox.getBoundingClientRect(), a = r.getBoundingClientRect(), top = own ? p.top : $('.top').getBoundingClientRect().bottom, end = own ? Math.min(p.bottom, innerHeight) : innerHeight;
        /* スマホの縦では、開いた重要ポイントの図を先に見せる。図が縦に長く、説明が画面のずっと下になるときと、説明の中の図（.rd。気候区分の「雨温図の読み方」）が主役のときは動かさない（「上の図を見る」で行ける） */
        const fig = upright.matches && !$('.rd', r) && $$('.stage').find(x => x.offsetParent), far = fig ? r.getBoundingClientRect().top - (fig.closest('.mapbox') || fig).getBoundingClientRect().top + $('.top').offsetHeight : 1e4;
        if (far < innerHeight + 130) { showFig(fig); return; }
        by(Math.max(Math.min(a.bottom + 12 - end, a.top - top), Math.min(0, a.top - top)), calmly());
      }
    };
    document.addEventListener('click', () => { const h = hold; hold = null; if (h) Promise.resolve().then(() => settle(h)); });      // links.js が入口を付け足すのを待ってから測る
  }

  /* いま開いているタブをもう一度押したら、選ぶ前（すべて表示）にもどす。ほかのタブから来たときは、選んだものを残す */
  const tabs = $('.tabs');
  if (tabs && panelBox) tabs.addEventListener('click', e => {
    const a = e.target.closest('a[aria-current]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (panelBox.offsetParent) {
      const b = $('.p-all', panelBox) || $('.tour.on h4 button', panelBox); if (b) b.click();
      const z = $$('#zoom [data-zoom="0"]').find(x => x.offsetParent); if (z) z.click();
    }
    setTimeout(() => { scrollTo(0, 0); a.focus({ preventScroll: true }); });      // 重要ポイントを閉じたあとの位置合わせ（settle）より後にする
  });

  /* 地図に重ねた部品の位置。国名の札がかくれないようによける */
  const covered = stage => { const s = stage.getBoundingClientRect(); return $$('#key:not([hidden]), #metric:not([hidden]), #zoom', stage.closest('.mapbox') || stage).map(e => { const r = e.getBoundingClientRect(); return [r.left - s.left, r.top - s.top, r.right - s.left, r.bottom - s.top]; }); };
  /* スマホの立体図と模型の名札。画面のはしで切れる札は反対がわへ出し、重なる札は上下へずらす。L は { el, x, y } の配列、W と H は図の大きさ */
  function tidyTags(L, W, H) {
    const phone = innerWidth < 760 || innerHeight <= 500, used = L.map(m => [m.x - 6, m.y - 6, m.x + 6, m.y + 6]);
    L.map((m, i) => [m, i]).sort((a, b) => b[0].el.classList.contains('on') - a[0].el.classList.contains('on') || a[0].y - b[0].y).forEach(([m, i]) => {
      const el = m.el, key = el.lastElementChild; if (el.dataset.side == null) el.dataset.side = el.classList.contains('left') ? 'left' : '';
      key.style.marginTop = ''; el.classList.toggle('left', el.dataset.side === 'left'); if (!phone) return;
      const w = key.offsetWidth, h = key.offsetHeight, first = el.dataset.side === 'left'; let best = null;
      [first, !first].forEach(left => [0, -.55, .55, -1.05, 1.05, -1.6, 1.6].forEach(d => {
        const x = left ? m.x - 8 - w : m.x + 8, y = m.y + d * h, b = [x, y - h / 2, x + w, y + h / 2], out = Math.max(0, 2 - b[0]) + Math.max(0, b[2] - W + 2) + Math.max(0, 2 - b[1]) + Math.max(0, b[3] - H + 2);
        let hit = 0; used.forEach((u, k) => { if (k !== i) hit += Math.max(0, Math.min(b[2], u[2]) - Math.max(b[0], u[0])) * Math.max(0, Math.min(b[3], u[3]) - Math.max(b[1], u[1])); });
        const cost = out * 150 + hit * 3 + Math.abs(d) * 14 + (left !== first ? 5 : 0); if (!best || cost < best.cost) best = { cost, left, d, b };
      }));
      el.classList.toggle('left', best.left); key.style.marginTop = best.d ? (best.d * h).toFixed(1) + 'px' : ''; used.push(best.b);
    });
  }
  /* 国名の札を置く位置と、地図を寄せる位置（農業、資源と工業で使う） */
  const AT = { CN: [103, 35], IN: [79, 22], US: [-99, 40], BR: [-53, -9], RU: [95, 62], CA: [-105, 57], AU: [134, -25], AR: [-65, -36], UA: [31.5, 49], FR: [2.5, 46.8], DE: [10.4, 51], ID: [114, -2.5], VN: [107.5, 15], TH: [101, 15.5], BD: [90, 24], PK: [69, 30], MM: [96, 21], CI: [-5.6, 7.4], GH: [-1, 8], NG: [8, 9.6], CM: [12.6, 5.6], CD: [23, -3], ET: [39.5, 8.6], KE: [38, .6], UG: [32.4, 1.4], CO: [-73, 4], EC: [-78.4, -1.4], GT: [-90.3, 15.6], CR: [-84, 10], PH: [122.5, 12], MY: [102.2, 4], LK: [80.7, 7.6], TR: [35, 39], ES: [-3.6, 40], IT: [12.6, 42.8], PT: [-8.2, 39.6], GR: [22, 39.4], TN: [9.4, 34.4], MA: [-6.4, 32], EG: [29.6, 26.6], SA: [45, 24], IR: [54, 32.6], DZ: [3, 28], IQ: [43.4, 33], UZ: [63.6, 41.6], KZ: [67, 48], PL: [19.4, 52], NL: [5.4, 52.3], NZ: [171.6, -43.4], ZA: [24, -30], MX: [-102, 24], PY: [-58.4, -23.4], CL: [-71, -33], UY: [-56, -33], KH: [105, 12.6], DK: [9.4, 56], TZ: [35, -6.4], AE: [54.4, 24], JP: [138, 36.5], BE: [4.6, 50.6], RO: [25, 46], BJ: [2.3, 9.6], NP: [84, 28.3], PG: [143.8, -6.4], GN: [-11, 10.6], JM: [-77.3, 18.1], BO: [-64.8, -17], ZM: [27.6, -14], ZW: [29.8, -19], BW: [24, -22], AO: [17.6, -12.4], KW: [47.6, 29.3], QA: [51.2, 25.3], OM: [57, 21], NO: [9, 61.4], SE: [15.4, 62.4], FI: [26, 63.4], VE: [-66, 7], RW: [29.9, -2], MN: [103.6, 46.8], CZ: [15.4, 49.8], SK: [19.4, 48.7], HU: [19.3, 47.1], BG: [25.2, 42.7], KR: [127.8, 36.3], KP: [126.8, 40], TW: [121, 23.7], IS: [-18.6, 65], GB: [-1.8, 53], IE: [-8, 53.2], CH: [8.2, 46.8], AT: [14.2, 47.6], TM: [59.4, 39], LY: [17.4, 27], MR: [-10.4, 20.2], NC: [165.5, -21.4], MG: [46.6, -19.4], BH: [50.5, 26], CU: [-79, 21.8], LA: [103, 18.8], SI: [14.8, 46.1], SG: [103.8, 1.3], HK: [114.2, 22.3], LS: [28.3, -29.6], NA: [17, -22], NE: [9, 17], ML: [-3, 17], CG: [15, -1], GA: [11.6, -.6], AZ: [47.6, 40.4], SY: [38.4, 35], JO: [36.4, 31.2], BY: [28, 53.6], RS: [20.8, 44.2], GE: [43.4, 42.2], KG: [74.6, 41.4], TJ: [71, 38.6], BT: [90.4, 27.4], MZ: [36, -16], SD: [30, 15.6] };

  /* 一覧表は、ページを開いて少したってから、見えない所で作っておく。検索サイトが読むのは開いたときの中身だけで、押すまで作らないと、用語の説明が検索に出ないため（作るのにかかるのは数ミリ秒） */
  const listSoon = f => addEventListener('load', () => setTimeout(f, 400), { once: true });

  return { $, $$, listSoon, sum, sign, fmt, soft, inkOn, latlon, shuffle, same, store, share, dressKeys, startSheet, litUp, groupBtn, groupUp, groupHead, goRow, pickRow, PICK_NOTE, tourPath, path, seeks, tourList, panelTop, showFig, covered, tidyTags, AT };
})();
