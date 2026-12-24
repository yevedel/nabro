
// Связь с Claude Code. Он запускает у себя маленький сервер (src/mcp/nabro-mcp.mjs), а Набросок сам приходит к нему за заданиями по 127.0.0.1
const LK = { ext: !!globalThis.chrome?.runtime?.id, ports: [47610, 47611, 47612, 47613, 47614, 47615], live: new Map(), bad: new Set(), busy: false, focus: Date.now(), d: null, ...(() => { try { return JSON.parse(localStorage.link || '{}'); } catch { return {}; } })() }, LK_SRC = 'Claude Code', LK_CMD = () => `node -v && mkdir -p ~/.nabro && curl -fsSL https://nabro-ledo.vercel.app/nabro-mcp.mjs -o ~/.nabro/nabro-mcp.mjs && { claude mcp remove -s user nabro >/dev/null 2>&1; claude mcp add -s user nabro -e NABRO_KEY=${LK.key} -- node ~/.nabro/nabro-mcp.mjs; }`;
const lkSave = () => { try { localStorage.link = JSON.stringify({ on: LK.on, key: LK.key }); } catch {} };
const lkFetch = (port, path, o = {}) => fetch(`http://127.0.0.1:${port}${path}`, { ...o, cache: 'no-store', headers: { 'x-nabro-key': LK.key } });
// Каждый сеанс Claude Code это свой сервер на своём порту. Раз в несколько секунд ищем новые, с найденными держим открытый запрос
async function lkScan() {
  if (!LK.on || LK.busy) return; LK.busy = true;
  await Promise.all(LK.ports.filter((p) => !LK.live.has(p)).map(async (p) => { try { const r = await lkFetch(p, '/hello'); if (r.status === 401) LK.bad.add(p); else { LK.bad.delete(p); if (r.status === 404 && LK.on && !LK.live.has(p)) lkLoop(p); } } catch { LK.bad.delete(p); } }));
  LK.busy = false; lkShow();
}
async function lkLoop(p) {
  const stop = new AbortController(), key = LK.key; LK.live.set(p, stop); lkShow();
  try {
    while (LK.on && LK.key === key) {
      const r = await lkFetch(p, `/next?page=${ME}&focus=${LK.focus}`, { signal: stop.signal }); if (r.status === 204) continue; if (!r.ok) break;
      const job = await r.json(); let out; try { out = { data: await lkDo(job.tool, job.args || {}) }; } catch (x) { out = { error: x.code || 'failed', names: x.names }; if (!x.code) console.warn(x); }
      await lkFetch(p, '/reply', { method: 'POST', body: JSON.stringify({ id: job.id, ...out }) });
    }
  } catch {} if (LK.live.get(p) === stop) LK.live.delete(p); lkShow();
}
const lkErr = (code, names) => Object.assign(new Error(code), { code, names }), lkFind = (l, name, code) => { const n = String(name).trim().toLowerCase(), x = l.find((v) => v.name.trim().toLowerCase() === n); if (!x) throw lkErr(code, l.map((v) => v.name)); return x; };
const lkPj = (a) => (a.project ? lkFind(PJ.list, a.project, 'project') : pjNow()), lkArt = (a) => (a.artboard ? lkFind(frames(), a.artboard, 'artboard') : by(cur));
async function lkDo(tool, a) {
  await pjReady;
  if (tool === 'status') return { projects: PJ.list.map((p) => p.name), project: pjName(), artboards: frames().map((f) => ({ name: f.name, w: R(f.w), h: R(f.h), items: kids(f).length, built: !!f.page, open: f.id === cur })) };
  if (tool === 'read_context') { const p = lkPj(a); return { project: p.name, points: (p.ctx?.list || []).map((v) => ({ group: v.k, question: v.q || '', text: v.a, from: v.src || '' })), files: (p.ctx?.files || []).map((f) => f.name) }; }
  if (tool === 'set_context') return lkSet(lkPj(a), a.points || [], a.files || []);
  // Бриф и картинка собираются для открытого артборда, поэтому на время сборки открытым считается запрошенный
  if (tool === 'read_board') { const f = lkArt(a), was = cur; let text, pic; try { cur = f.id; text = brief(); pic = snapJpg(); } finally { cur = was; } return { artboard: f.name, brief: text, image: await pic.catch(() => '') }; }
  if (tool === 'read_result') { const f = lkArt(a); if (!f.page) throw lkErr('empty'); return { artboard: f.name, html: pgHtml(f.page) }; }
  throw lkErr('tool');
}
// Пункты от Claude Code помечены src, a0 хранит присланный текст: если дизайнер его поправил, новая отправка пункт не трогает
function lkSet(p, points, files) {
  if (QZ.on && QZ.load) throw lkErr('busy'); const here = p === pjNow(), open = here && QZ.on; if (open && QZ.edit) askSave();
  const same = (d) => files.some((f) => f.name === d.name), mine = (v) => v.src === LK_SRC && (v.a0 === undefined || v.a === v.a0), old = p.ctx?.list || [], kept = old.filter((v) => v.src === LK_SRC && !mine(v)), fresh = points.filter((v) => QG[v.group] && !kept.some((o) => o.a0 === v.text)).map((v) => ({ k: v.group, q: '', a: v.text, a0: v.text, src: LK_SRC }));
  const mix = (l) => askOrder([...l.filter((v) => !(points.length && mine(v))), ...fresh]), docs = [...(p.ctx?.files || []).filter((d) => !same(d)), ...files.map((f) => ({ name: f.name, body: f.body, ts: Date.now() }))];
  p.ctx = { ts: Date.now(), list: mix(old), ...(docs.length ? { files: docs } : {}) }; pjSave();
  if (open) { if (QZ.edit) askOpen(); else { QZ.have = mix(QZ.have); QZ.files = docs; if (QZ.sum) QZ.sum = mix(QZ.sum); askDraw(); } } if (here && !$('md').hidden) mdDraw(); pgDraw();
  tell('Claude Code обновил контекст: ' + p.name); return { project: p.name, kept: kept.map((v) => v.a) };
}
const lkState = () => (!LK.on ? '' : LK.live.size ? 'on' : LK.bad.size ? 'bad' : 'wait');
function lkShow() { const s = lkState(), b = $('lkSt'); if (b) { b.dataset.s = s; b.textContent = { on: 'Подключено', bad: 'Ключ не совпал. Скопируй команду и выполни её ещё раз', wait: 'Жду Claude Code', '': 'Выключено' }[s]; } const q = $('askLink'); if (q) q.dataset.s = s; }
function linkBtn() { const b = el('button', { type: 'button', className: 'qadd lkb', id: 'askLink', textContent: 'Claude Code', title: 'Связь с Claude Code', onclick: () => linkOpen() }); b.dataset.s = lkState(); return b; }
function linkOpen() {
  if (LK.ext && !LK.on) { LK.on = true; LK.key = LK.key || [...crypto.getRandomValues(new Uint8Array(18))].map((v) => v.toString(16).padStart(2, '0')).join(''); lkSave(); lkScan(); }
  if (!LK.d) { LK.d = el('dialog', { id: 'lnk' }); LK.d.setAttribute('aria-labelledby', 'lnkT'); document.body.append(LK.d); LK.d.addEventListener('pointerdown', (e) => { if (e.target === LK.d) LK.d.close(); }); }
  const btn = (cls, t, fn) => el('button', { type: 'button', className: cls, textContent: t, onclick: fn }), code = el('code', { id: 'lkCmd', tabIndex: 0, textContent: LK.ext ? LK_CMD() : '' }), copy = btn('plain', 'Скопировать', async () => { tell((await copyText(LK_CMD())) ? 'Команда скопирована.' : 'Не дали доступ к буферу. Выдели команду и скопируй.'); copy.textContent = 'Скопировано'; }), off = btn('plain', 'Отключить', () => { LK.on = false; lkSave(); LK.live.forEach((s) => s.abort()); LK.live.clear(); LK.bad.clear(); lkShow(); LK.d.close(); tell('Связь с Claude Code выключена.'); });
  LK.d.replaceChildren(el('form', { method: 'dialog' }, el('h2', { id: 'lnkT', textContent: 'Связь с Claude Code' }), ...(LK.ext ? [el('span', { id: 'lkSt', role: 'status' }), el('p', { textContent: 'Claude Code сам запишет контекст в проект и увидит доску, бриф и собранную страницу.' }),
    el('ol', {}, el('li', {}, el('span', { textContent: 'Открой Terminal, вставь команду и нажми Enter.' }), el('div', { className: 'lkc' }, code, copy)), el('li', { textContent: 'Запусти Claude Code заново в папке своего проекта.' }), el('li', { textContent: 'Напиши ему: «Запиши контекст этого проекта в Nabro».' })),
    el('p', { className: 'fine', textContent: 'Команда нужна один раз, для Mac и Linux. Если терминал ответит node: command not found, сначала поставь Node.js с nodejs.org. Nabro держи открытым.' }), el('div', { className: 'row' }, off, el('span', { className: 'sp' }), el('button', { value: 'ok', className: 'dark', textContent: 'Готово' }))]
    : [el('p', { textContent: 'Связь пока работает только в расширении для Chrome. На сайте загрузи MD файл в контекст проекта.' }), el('div', { className: 'row' }, el('button', { value: 'ok', className: 'dark', textContent: 'Понятно' }))])));
  lkShow(); LK.d.showModal();
}
if (LK.ext) { addEventListener('focus', () => { LK.focus = Date.now(); lkScan(); }); setInterval(lkScan, 4000); lkScan(); }
