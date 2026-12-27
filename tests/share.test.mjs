// Rights of api/share.js on the in-memory store. Run: node tests/share.test.mjs
import { spawn } from 'node:child_process'; import { createHash, randomBytes } from 'node:crypto';
const srv = spawn(process.execPath, [new URL('share-srv.mjs', import.meta.url).pathname]), port = await new Promise((y) => srv.stdout.once('data', (d) => y(+d)));
let bad = 0; const ok = (n, c, x) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : x); };
const mk = () => { const key = randomBytes(32).toString('base64url'); return { key, id: createHash('sha256').update(key).digest('base64url').slice(0, 22) }; }, A = mk(), B = mk(), v1 = '1800000000001', v2 = '1800000000002';
const call = (m, q, h = {}, body) => fetch(`http://127.0.0.1:${port}/api/share?` + new URLSearchParams(q), { method: m, headers: h, body }), keys = async () => (await fetch(`http://127.0.0.1:${port}/__keys`)).json(), own = (o) => ({ 'x-nabro-code': 'studio-2027', 'x-nabro-share': o.key }), st = async (...a) => (await call(...a)).status;
ok('no code, no upload', await st('POST', { id: A.id, v: v1, n: 0 }, { 'x-nabro-share': A.key }, 'x') === 401); ok('wrong code, no upload', await st('POST', { id: A.id, v: v1, n: 0 }, { ...own(A), 'x-nabro-code': 'studio-2028' }, 'x') === 401);
ok("someone else's link cannot be written", await st('POST', { id: A.id, v: v1, n: 0 }, own(B), 'x') === 403); ok('nothing was stored', (await keys()).length === 0);
ok('paths cannot be forged', await st('GET', { id: '../../etc/passwd000000' }) === 400 && await st('GET', { id: A.id, v: '../x', n: 0 }) === 400 && await st('GET', { id: A.id, v: v1, n: 99 }) === 400);
ok('an oversized part is refused', await st('POST', { id: A.id, v: v1, n: 0 }, own(A), Buffer.alloc(4.3e6)) === 413);
await call('POST', { id: A.id, v: v1, n: 0 }, own(A), 'one'); ok('an unfinished upload is not a link', await st('GET', { id: A.id }) === 404); await call('POST', { id: A.id, v: v1, parts: 1 }, own(A));
const r = await call('GET', { id: A.id }); ok('anyone with the link reads it, nothing is cached', (await r.json()).v === v1 && r.headers.get('cache-control') === 'no-store' && await (await call('GET', { id: A.id, v: v1, n: 0 })).text() === 'one');
await call('POST', { id: B.id, v: v1, n: 0 }, own(B), 'b'); await call('POST', { id: B.id, v: v1, parts: 1 }, own(B));
await call('POST', { id: A.id, v: v2, n: 0 }, own(A), 'two'); await call('POST', { id: A.id, v: v2, parts: 1 }, own(A)); let k = await keys(); ok('an update replaces the old version', !k.includes(`s/${A.id}/${v1}/0`) && k.includes(`s/${A.id}/${v2}/0`) && k.length === 4, k);
ok('a stranger cannot close it', await st('DELETE', { id: A.id }, own(B)) === 403 && await st('GET', { id: A.id }) === 200); ok('the owner closes it, other links stay', await st('DELETE', { id: A.id }, { 'x-nabro-share': A.key }) === 200 && await st('GET', { id: A.id }) === 404 && await st('GET', { id: A.id, v: v2, n: 0 }) === 404 && await st('GET', { id: B.id }) === 200);
srv.kill(); console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
