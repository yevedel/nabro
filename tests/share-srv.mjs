// Local stand for share links: dist/ and api/share.js as on Vercel, the Blob store replaced with memory.
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { registerHooks } from 'node:module';
const mem = globalThis.__blob = new Map();
const mock = `const m = globalThis.__blob; export const put = async (p, b) => { if (m.down) throw new Error('down'); m.set(p, Buffer.from(b)); }; export const get = async (p) => (m.has(p) ? { stream: new Blob([m.get(p)]).stream() } : null);
export const list = async ({ prefix }) => ({ blobs: [...m.keys()].filter((k) => k.startsWith(prefix)).map((pathname) => ({ pathname })), hasMore: false }); export const del = async (l) => { for (const k of l) m.delete(k); };`;
registerHooks({ resolve: (s, c, n) => (s === '@vercel/blob' ? { url: 'data:text/javascript,' + encodeURIComponent(mock), shortCircuit: true } : n(s, c)) });
process.env.NABRO_CODE = 'studio-2027'; process.env.BLOB_STORE_ID = 'store_test';
const share = (await import('../api/share.js')).default, D = new URL('../dist/', import.meta.url), T = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2', png: 'image/png' };
http.createServer(async (q, s) => {
  const u = new URL(q.url, 'http://x'); if (u.pathname === '/__keys') { if (u.searchParams.has('down')) mem.down = u.searchParams.get('down') === '1'; return s.end(JSON.stringify([...mem.keys()])); }
  if (u.pathname === '/api/share') { const l = []; for await (const c of q) l.push(c); const r = await share.fetch(new Request(u, { method: q.method, headers: q.headers, body: l.length ? Buffer.concat(l) : undefined })); s.writeHead(r.status, Object.fromEntries(r.headers)); return s.end(Buffer.from(await r.arrayBuffer())); }
  const p = u.pathname === '/' ? 'nabro.html' : /^\/s\/[^/]+$/.test(u.pathname) ? 'share.html' : u.pathname.slice(1);
  try { const b = await readFile(new URL(p, D)); s.writeHead(200, { 'content-type': T[p.split('.').pop()] || 'application/octet-stream' }); s.end(b); } catch { s.writeHead(404); s.end(); }
}).listen(+process.argv[2] || 0, '127.0.0.1', function () { console.log(this.address().port); });
