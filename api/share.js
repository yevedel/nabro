// Share links: a read-only snapshot of a project, kept in a private Vercel Blob store.
// Creating and updating needs the access code from NABRO_CODE. Reading needs only the link.
// The owner keeps a secret key and the link id is its hash, so only the owner can update or delete a link.
import { createHash } from 'node:crypto';
import { put, get, list, del } from '@vercel/blob';

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'content-type, x-nabro-code, x-nabro-share',
  'access-control-allow-methods': 'GET, POST, DELETE, OPTIONS',
  'access-control-max-age': '86400',
};
const PART = 4.2e6, PARTS = 16;
const json = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'content-type': 'application/json', 'cache-control': 'no-store' } });
const fail = (status, message) => json(status, { error: { type: 'nabro_error', message } });

const same = (a, b) => {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};
const codes = () => (process.env.NABRO_CODE || '').split(',').map((s) => s.trim()).filter((s) => s.length >= 6);
const codeOk = (request) => {
  const got = (request.headers.get('x-nabro-code') || '').trim();
  return !!got && codes().some((w) => same(w, got));
};
const stored = () => !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
const owner = (request, id) => {
  const key = request.headers.get('x-nabro-share') || '';
  return /^[\w-]{40,}$/.test(key) && same(createHash('sha256').update(key).digest('base64url').slice(0, 22), id);
};
// useCache: false, otherwise an updated or closed link would stay in the CDN for a while.
const read = async (path) => {
  try { const r = await get(path, { access: 'private', useCache: false }); return r?.stream || null; }
  catch (e) { if (e?.name === 'BlobNotFoundError') return null; throw e; }
};
// Everything under the link except one version. Without a version, the whole link.
const sweep = async (id, but) => {
  let cursor;
  do {
    const l = await list({ prefix: `s/${id}/`, cursor });
    const old = l.blobs.map((b) => b.pathname).filter((p) => !but || (p !== `s/${id}/meta.json` && !p.startsWith(`s/${id}/${but}/`)));
    if (old.length) await del(old);
    cursor = l.hasMore ? l.cursor : null;
  } while (cursor);
};

export const config = { maxDuration: 60 };

export default {
  async fetch(request) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const q = new URL(request.url).searchParams, id = q.get('id') || '', v = q.get('v') || '', n = q.get('n');
    if (!/^[\w-]{22}$/.test(id) || (v && !/^\d{13}$/.test(v)) || (n !== null && !(/^\d{1,2}$/.test(n) && +n < PARTS))) return fail(400, 'nabro: bad link');
    if (!stored()) return fail(503, 'nabro: share storage is not configured');
    try {
      if (request.method === 'GET') {
        const s = await read(n === null ? `s/${id}/meta.json` : `s/${id}/${v}/${n}`);
        if (!s) return fail(404, 'nabro: no such link');
        return new Response(s, { headers: { ...CORS, 'content-type': n === null ? 'application/json' : 'application/octet-stream', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
      }
      if (request.method === 'DELETE') {
        if (!owner(request, id)) return fail(403, 'nabro: not your link');
        await sweep(id);
        return json(200, { ok: true });
      }
      if (request.method !== 'POST') return fail(405, 'nabro: method');
      if (!codes().length) return fail(503, 'nabro: not configured');
      if (!codeOk(request)) return fail(401, 'nabro: bad code');
      if (!owner(request, id)) return fail(403, 'nabro: not your link');
      if (!v) return fail(400, 'nabro: no version');
      const opt = { access: 'private', addRandomSuffix: false, allowOverwrite: true };
      if (n !== null) {
        const body = Buffer.from(await request.arrayBuffer());
        if (!body.length || body.length > PART) return fail(413, 'nabro: part size');
        await put(`s/${id}/${v}/${n}`, body, { ...opt, contentType: 'application/octet-stream' });
        return json(200, { ok: true });
      }
      // The last call: only now does the link switch to the new version.
      const parts = +q.get('parts');
      if (!(Number.isInteger(parts) && parts > 0 && parts <= PARTS)) return fail(400, 'nabro: parts');
      await put(`s/${id}/meta.json`, JSON.stringify({ v, parts }), { ...opt, contentType: 'application/json' });
      await sweep(id, v).catch((e) => console.warn(e));
      return json(200, { ok: true });
    } catch (e) { console.error(e); return fail(502, 'nabro: storage error'); }
  },
};
