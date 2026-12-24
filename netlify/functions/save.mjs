/* 雲端存檔。只收已經加密的內容：瀏覽器用存檔碼加密，這裡看不到碼，也讀不出內容。
   POST {op:'get',id}            → {blob,etag}，沒有就 404
   POST {op:'put',id,blob,etag}  → {etag}；etag 空白代表第一次存。雲端已經被別台改過就回 409
   POST {op:'del',id}            → {} */
import { getStore } from '@netlify/blobs';

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export default async req => {
  const text = await req.text();
  if (text.length > 300000) return json({ error: 'too big' }, 413);
  let b; try { b = JSON.parse(text); } catch { return json({ error: 'bad json' }, 400); }
  if (!/^[0-9a-f]{64}$/.test(b?.id)) return json({ error: 'bad id' }, 400);
  const store = getStore({ name: 'saves', consistency: 'strong' });
  if (b.op === 'get') {
    const x = await store.getWithMetadata(b.id);
    return x ? json({ blob: x.data, etag: x.etag }) : json({ error: 'none' }, 404);
  }
  if (b.op === 'put') {
    if (typeof b.blob !== 'string' || !/^[A-Za-z0-9+/=]{20,}$/.test(b.blob)) return json({ error: 'bad blob' }, 400);
    const r = await store.set(b.id, b.blob, typeof b.etag === 'string' && b.etag ? { onlyIfMatch: b.etag } : { onlyIfNew: true });
    return r.modified ? json({ etag: r.etag }) : json({ error: 'changed' }, 409);
  }
  if (b.op === 'del') { await store.delete(b.id); return json({}); }
  return json({ error: 'bad op' }, 400);
};

export const config = { path: '/api/save', method: 'POST', rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
