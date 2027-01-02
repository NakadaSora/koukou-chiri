/* ホーム画面への追加の案内と、記録の引き継ぎ。ホーム（index.html）だけが使う。見た目は home.css。
 * iPhone は、ホーム画面に追加したサイトを Safari とは別のアプリとして開き、localStorage も別になる（2027-01-02、本人の iPhone の Safari 27.2 で確認）。
 * そのままだと正解数が最初からに見えるので、案内を開いたときに、記録を番地（#keep= の後ろ）に入れる。追加したアイコンはその番地で開くので、アプリの側で読んで足し合わせる。
 *   番地      #keep=印.確かめ.記録　　印は g ギャルモード、s この端末を数えない、- なし。記録は、JSON を縮めて（deflate）番地に使える字にしたもの
 *   足し方    アイコンは、毎回、追加したときの古い記録つきの番地で開く。1つの記録を足すのは1回だけで、正解は合わせ、最高記録は高い方を残す。今の記録を、古い記録で消さない
 *   読む所    ホーム画面から開いたアプリの中だけ。ブラウザで開いたときは読まずに消す（人からもらった番地で、記録が変わらないように）
 *   Android   追加しても同じ Chrome で開くので、引き継ぎはいらない。アイコンから開いた人を stats.js が見分けられるように、番地に #icon だけを付ける
 * gal.js と stats.js より先に読む（ギャルモードと「数えない」を、はじめの画面から効かせるため） */
(function () {
  'use strict';
  const TAG = '#keep=', DONE = 'chiri-kept', HIDE = 'chiri-home-hide', SINCE = 'chiri-since', MAX = 16000;      // MAX は番地に入れる字数の上限。17,000字までは、本物の iPhone でわたることを確かめた
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };

  /* ==== 足し合わせ ====
   * [名前, 中身の形が正しいか, 今の記録 a と前の記録 b の合わせ方]。ここにない名前は、わたさないし、受け取らない */
  const num = v => typeof v === 'number' && isFinite(v), words = v => Array.isArray(v) && v.every(x => typeof x === 'string' && x.length < 200), here = a => a, both = (a, b) => [...new Set([...a, ...b])], top = (a, b) => Math.max(a, b);
  const safe = v => v === null || typeof v === 'boolean' || num(v) || (typeof v === 'string' ? /^[\w:.-]*$/.test(v) : Array.isArray(v) ? v.every(safe) : typeof v === 'object' && Object.entries(v).every(([k, x]) => /^[\w-]+$/.test(k) && safe(x)));
  const obj = v => !!v && typeof v === 'object' && !Array.isArray(v) && safe(v), pairs = f => v => obj(v) && Object.values(v).every(x => Array.isArray(x) && x.length === 2 && f(x[0]) && num(x[1]));
  const RULES = [
    [/^chiri-[a-z]+-(ok|miss)$/, words, both],
    [/^chiri-way$/, pairs(num), (a, b) => ({ ...b, ...a })],      // 両方にある単元の数は、merge で数え直す
    [/^chiri-area$/, pairs(words), (a, b) => { const o = { ...b, ...a }; Object.keys(o).forEach(k => { if (a[k] && b[k]) o[k] = [both(a[k][0], b[k][0]), a[k][1]]; }); return o; }],
    [/^chiri-(game-best5|[a-z]+-best|exam-[a-z]+-best)$/, num, top],
    [/^chiri-exam-[a-z]+-last$/, num, here],
    [/^chiri-exam-[a-z]+$/, v => obj(v) && Array.isArray(v.ans), here],
    [/^chiri-daily$/, v => obj(v) && num(v.day) && Array.isArray(v.res), (a, b) => b.day > a.day || b.day === a.day && b.res.length > a.res.length ? b : a],
    [/^chiri-[a-z]+-quiz$/, obj, here],
    [/^(chiri-sound|chiri-stats-off|gal)$/, v => v === 0 || v === 1, here],
    [/^chiri-last$/, v => typeof v === 'string' && /^[a-z]+\.html(#[^\s"'<>]*)?$/.test(v), here]
  ];
  const read = (k, raw) => { const r = RULES.find(x => x[0].test(k)); if (!r || typeof raw !== 'string') return; let v = raw; if (k !== 'chiri-last') try { v = JSON.parse(raw); } catch (e) { return; } return r[1](v) ? v : undefined; };
  const merge = (now, old) => {
    const out = {};
    Object.keys(old).forEach(k => {
      const b = read(k, old[k]), a = read(k, now[k]); if (b === undefined) return;
      const v = a === undefined ? b : RULES.find(x => x[0].test(k))[2](a, b); out[k] = typeof v === 'string' ? v : JSON.stringify(v);
    });
    /* 単元ごとの正解した数。今の数に、前の記録から新しく増えた分を足す */
    const a = read('chiri-way', now['chiri-way']), b = read('chiri-way', old['chiri-way']);
    if (a && b) { const W = JSON.parse(out['chiri-way']); Object.keys(W).forEach(u => { if (!a[u] || !b[u]) return; const k = `chiri-${u}-ok`, mine = read(k, now[k]) || [], more = (read(k, old[k]) || []).filter(x => !mine.includes(x)).length; W[u] = [Math.min(a[u][1], Math.max(b[u][0], a[u][0] + more)), a[u][1]]; }); out['chiri-way'] = JSON.stringify(W); }
    return out;
  };
  const all = () => { const o = {}; try { Object.keys(localStorage).forEach(k => { if (read(k, localStorage.getItem(k)) !== undefined) o[k] = localStorage.getItem(k); }); } catch (e) { /* 読めない環境では、空のまま */ } return o; };

  /* ==== 番地に入れる形 ==== */
  const sum = s => { let h = 5381; for (const c of s) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };
  const through = async (data, way) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(way)).arrayBuffer());
  const squeeze = async o => { let s = ''; (await through(JSON.stringify(o), new CompressionStream('deflate-raw'))).forEach(b => { s += String.fromCharCode(b); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unpack = async s => JSON.parse(new TextDecoder().decode(await through(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), new DecompressionStream('deflate-raw'))));
  const pack = async o => {
    let s = await squeeze(o);
    if (s.length > MAX) s = await squeeze(Object.fromEntries(Object.entries(o).filter(([k]) => !/-miss$/.test(k))));      // 長すぎるときは、間違えた問題の印をはずす。正解と最高記録は、かならず残す
    return `${TAG}${(o.gal === '1' ? 'g' : '') + (o['chiri-stats-off'] === '1' ? 's' : '') || '-'}.${sum(s)}.${s}`;
  };
  const count = () => Object.values(read('chiri-way', get('chiri-way')) || {}).reduce((a, [n]) => a + n, 0);
  window.KEEP = { merge, pack, unpack, all, count };      // 点検（tools/check_keep.js）も使う
  if (!window.document) return;

  /* ==== ホーム画面から開いたとき ==== */
  const app = navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: minimal-ui)').matches;      // stats.js の icon と同じ見分け方
  const strip = () => { if (location.hash.startsWith(TAG)) history.replaceState(null, '', location.pathname + location.search); };
  const m = location.hash.match(/^#keep=([gs-]+)\.([0-9a-z]+)\.([\w-]+)$/);
  if (app && m && sum(m[3]) === m[2] && get(DONE) !== m[2]) {
    if (m[1].includes('g') && get('gal') === null) set('gal', '1'); if (m[1].includes('s') && get('chiri-stats-off') === null) set('chiri-stats-off', '1');
    unpack(m[3]).then(old => {
      const N = merge(all(), old); if (!Object.keys(N).every(k => set(k, N[k])) || !set(DONE, m[2])) return strip();
      try { sessionStorage.setItem(DONE, '1'); } catch (e) { /* 「引き継ぎました」を出さないだけ */ } strip(); location.reload();      // 足し終えた記録で、はじめから出し直す
    }).catch(strip);
  } else strip();

  /* ==== ホームの1行と、追加のしかた ==== */
  const UA = navigator.userAgent, OTHER = /Line\/|Instagram|FBA[NV]|TikTok|musical_ly|Bytedance|Twitter|YJApp|GSA\/|CriOS|FxiOS|EdgiOS|EdgA|OPR\/|OPT\/|DuckDuckGo|SamsungBrowser|Firefox|; wv\)/i;
  const iphone = /iPhone/.test(UA) && /Version\/[\d.]+.*Safari\//.test(UA) && !OTHER.test(UA), android = /Android.*Chrome\/.*Mobile/.test(UA) && !OTHER.test(UA);      // ほかのアプリの中では、ホーム画面に追加できないか、手順がちがうので出さない
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const STEPS = {
    iphone: ['画面の下の<b>「…」</b>を押して、<b>「共有」</b>を選ぶ。<small>共有のボタンが見えているときは、それを押す。</small>', '<b>「ホーム画面に追加」</b>を選ぶ。<small>見えないときは、「その他」を押すか、上へ動かす。</small>', '<b>「追加」</b>を押す。'],
    android: ['画面の右上の<b>「︙」</b>を押す。', '<b>「インストールしてショートカットを作成」</b>を選ぶ。<small>見えないときは、「ホーム画面に追加」を選ぶ。</small>', '<b>「インストール」</b>を押す。<small>もう一度出たら、また押す。「追加」と出たときは、それを押す。</small>']      // 2027年1月の Chrome の言葉。小さい字は、前の Chrome のため
  };
  window.KEEP.row = b => {
    let now = false; try { now = sessionStorage.getItem(DONE) === '1'; sessionStorage.removeItem(DONE); } catch (e) { /* 出さないだけ */ }
    if (app) { if (now) { const p = document.createElement('p'), n = count(); p.className = 'keep-ok'; p.setAttribute('role', 'status'); p.textContent = '記録を引き継ぎました' + (n ? `（正解した問題 ${n}問）` : ''); b.replaceWith(p); } return; }
    const first = get(SINCE); if (!first) set(SINCE, today());
    if (!(iphone || android) || !first || first >= today() || !get('chiri-last') || get(HIDE) === '1') return;      // 前の日までに来て、単元を開いたことがある人だけに出す
    b.hidden = false;
    b.onclick = async () => {
      const box = document.createElement('dialog'), A = android; box.className = 'fb keep-box'; box.setAttribute('aria-labelledby', 'keep-t');
      box.innerHTML = `<h2 id="keep-t">ホーム画面に追加</h2><p>アイコンを押すだけで、ドパ地理が開きます。<br>今までの記録も${A ? '、そのまま使えます' : '引き継ぎます'}。</p><ol>${STEPS[A ? 'android' : 'iphone'].map(x => `<li><span>${x}</span></li>`).join('')}</ol><div class="fb-go"><button type="button" class="btn" data-hide>この案内を消す</button><button type="button" class="btn main" data-x>閉じる</button></div>`;
      box.onclick = e => { if (e.target.closest('[data-hide]')) { set(HIDE, '1'); b.hidden = true; } if (e.target.closest('button')) box.close(); }; box.onclose = () => box.remove();
      if (A) history.replaceState(null, '', '#icon');
      else if (window.CompressionStream) try { const h = await pack(all()); history.replaceState(null, '', h); } catch (e) { /* 番地に入れられないときは、手順だけを出す */ }      // 閉じても番地に残す。手順を読んで、閉じてから追加する人がいるため
      document.body.append(box); box.showModal();
    };
    document.addEventListener('click', e => { if (e.target.closest('.fb-way')) strip(); }, true);      // 「要望・間違いの報告」で送る番地に、記録を入れない
  };
})();
