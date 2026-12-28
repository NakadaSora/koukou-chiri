/* 「今日の5都市」の人数と順位。Google の Firestore に、点数だけを1件ずつためて数える（名前は送らない）。
 * PROJECT は Firebase のプロジェクトID（秘密の鍵ではない）。手元（localhost）で遊んだ点も、公開版と同じ所に入る。
 * 書きこめる点数や日付の決まりは tools/firestore.rules */
(function () {
  'use strict';
  const PROJECT = 'dopa-chiri';
  const root = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/daily/`;
  const call = (url, body) => { const stop = new AbortController(), t = setTimeout(() => stop.abort(), 10000); return fetch(root + url, { signal: stop.signal, ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) }).finally(() => clearTimeout(t)); };
  async function count(day, over) {
    const q = { from: [{ collectionId: 'plays' }] }; if (over !== undefined) q.where = { fieldFilter: { field: { fieldPath: 'pt' }, op: 'GREATER_THAN', value: { integerValue: String(over) } } };
    const r = await call(`${day}:runAggregationQuery`, { structuredAggregationQuery: { structuredQuery: q, aggregations: [{ alias: 'n', count: {} }] } });
    if (!r.ok) throw new Error('count ' + r.status); return +(await r.json())[0].result.aggregateFields.n.integerValue;
  }
  window.RANK = {
    /* 同じ id で2回送っても1件にしかならない。前に送れていたかは、読んで確かめる */
    async send(day, id, pt) { const r = await call(`${day}/plays?documentId=${id}`, { fields: { pt: { integerValue: String(pt) } } }); if (!r.ok && !(await call(`${day}/plays/${id}`)).ok) throw new Error('send ' + r.status); },
    /* 自分より点が高い人の数 + 1 が順位。同じ点なら同じ順位 */
    async place(day, pt) { const [all, over] = await Promise.all([count(day), count(day, pt)]); return { all, n: over + 1 }; }
  };
})();
