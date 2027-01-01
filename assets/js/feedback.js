/* 要望と、まちがい・不具合の報告を送る小さな画面。全ページの出典のところに入り口を足し、押すとその場で開く。となりに「このサイトについて」（about.html）へのリンクもならべる。
 * 送り先は Google の Firestore（順位を出す rank.js と同じプロジェクト）の feedback。送れるだけで、サイトからは読めない。
 * 読み方は README の「要望と報告」、書きこめる形の決まりは tools/firestore.rules。種類の名前と字数を変えたら、決まりも直す */
(function () {
  'use strict';
  const PROJECT = 'dopa-chiri', MOST = 1000, docs = `projects/${PROJECT}/databases/(default)/documents`;
  const KINDS = [      // 保存する名前、ボタンの名前、書き方の例
    ['間違い', '内容の間違い', 'どこが、どう違うか。\n例：ドパ地理模試の第2問の問3は、正解が2つあるように見える。'],
    ['不具合', '表示や動き', '何をしたら、どうなったか。\n例：スマホで地図を広げたら、元の大きさに戻せなくなった。'],
    ['要望', '要望', '欲しい機能や、変えてほしい所。']
  ];
  const foot = document.querySelector('.credits'); if (!foot) return;
  const home = !!document.querySelector('main > .hero');

  const way = document.createElement(home ? 'span' : 'p'); way.className = 'fb-way';
  const cls = home ? '' : ' class="btn"', about = document.body.dataset.unit === 'about' ? '' : `<a href="about.html"${cls}>このサイトについて</a>`;
  way.innerHTML = `<button type="button"${cls}>要望・間違いの報告</button>${about}`;
  if (home) { foot.querySelector('p').append(way); way.append(...foot.querySelectorAll('a[href="teachers.html"], .sns, .copy-r')); } else foot.prepend(way);      // ホームでは、先生へのリンク、公式アカウント、著作権の表示も同じ行にならべる

  const box = document.createElement('dialog'); box.className = 'fb'; box.setAttribute('aria-labelledby', 'fb-t');
  box.innerHTML = `<form novalidate><h2 id="fb-t">要望・間違いの報告</h2>
      <fieldset class="fb-kind"><legend>種類</legend>${KINDS.map(([v, name], i) => `<label><input type="radio" name="kind" value="${i}"${i ? '' : ' checked'}><span>${name}</span></label>`).join('')}</fieldset>
      <label class="fb-l" for="fb-x">内容<small id="fb-n"></small></label><textarea id="fb-x" rows="6" maxlength="${MOST}" aria-describedby="fb-w"></textarea>
      <p class="fb-w" id="fb-w">名前や学校名、連絡先は書かないでください。返事はできません。開いているページと問題、画面の大きさ、ブラウザの種類も一緒に送り、Google の Firestore に保存します。</p>
      <p class="fb-e" role="alert"></p>
      <div class="fb-go"><button type="button" class="btn" data-x>閉じる</button><button type="submit" class="btn main">送る</button></div></form>
    <div class="fb-ok" tabindex="-1" hidden><h2>送りました</h2><p>ありがとうございます。読んで、直すときの参考にします。</p><div class="fb-go"><button type="button" class="btn main" data-x>閉じる</button></div></div>`;
  document.body.append(box);
  const $ = s => box.querySelector(s), form = $('form'), ok = $('.fb-ok'), text = $('textarea'), send = $('[type=submit]'), err = $('.fb-e');
  const kind = () => KINDS[+form.elements.kind.value];
  const draw = () => { text.placeholder = kind()[2]; $('#fb-n').textContent = `${text.value.length} / ${MOST}字`; send.disabled = busy || !text.value.trim(); };
  let busy = false;

  /* 一緒に送るもの。クイズとゲームは、いま画面に出ている問題の文も入れると、どの問題のことかわかる */
  const page = () => (location.pathname.split('/').pop() || 'index.html') + location.hash;
  const seen = () => { const el = [...document.querySelectorAll('.q-card, #cards')].find(e => e.offsetParent); return el ? el.innerText.replace(/\s+/g, ' ').trim() : ''; };
  const env = () => `${innerWidth}×${innerHeight}${window.GAL && window.GAL.on ? ' ギャルモード' : ''} ${navigator.userAgent}`;

  async function post() {
    /* 番号の頭は日本時間。Firebase の画面では番号の順にならぶので、届いた順に読める */
    const id = new Date(Date.now() + 324e5).toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '-') + '-' + [...crypto.getRandomValues(new Uint8Array(4))].map(b => b.toString(16).padStart(2, '0')).join('');
    const fields = {}; Object.entries({ kind: kind()[0], text: text.value.trim(), page: page().slice(0, 200), seen: seen().slice(0, 300), env: env().slice(0, 300) }).forEach(([k, v]) => { fields[k] = { stringValue: v }; });
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 10000);
    try {
      const r = await fetch(`https://firestore.googleapis.com/v1/${docs}:commit`, { method: 'POST', signal: stop.signal, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ writes: [{ update: { name: `${docs}/feedback/${id}`, fields }, updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }], currentDocument: { exists: false } }] }) });
      if (!r.ok) throw new Error('feedback ' + r.status);
    } finally { clearTimeout(t); }
  }

  way.firstChild.onclick = () => { form.hidden = false; ok.hidden = true; err.textContent = ''; draw(); box.showModal(); };
  box.addEventListener('click', e => { if (e.target.closest('[data-x]')) box.close(); });      // 外側を押しても閉じない。書いた文は、閉じても残る
  form.addEventListener('input', draw);
  form.addEventListener('submit', async e => {
    e.preventDefault(); if (busy || !text.value.trim()) return;
    busy = true; err.textContent = ''; send.textContent = '送っています'; draw();
    try { await post(); text.value = ''; form.hidden = true; ok.hidden = false; ok.focus(); }
    catch (x) { err.textContent = '送れませんでした。書いた文は残っています。時間を置いて、もう一度「送る」を押してください。'; }
    busy = false; send.textContent = '送る'; draw();
  });
})();
