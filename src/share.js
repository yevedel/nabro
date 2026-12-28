
/* ===================== 0.23: Share. Снимок проекта (артборды, собранные страницы, бриф) уходит на сервер, по ссылке его можно только смотреть ===================== */
/* Ключ от ссылки лежит на проекте в p.share, номер ссылки это его хеш. Поэтому обновить и закрыть ссылку может только тот, кто её создал (api/share.js). */
const SH = { busy: false, part: 4e6, max: 16 }, shB64 = (a) => btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const shUrl = (p) => (location.protocol === 'https:' ? location.origin : PROXY) + '/s/' + p.share.id;
const shBtn = el('button', { id: 'shBtn', className: 'dd', type: 'button', title: 'Поделиться проектом по ссылке', onclick: () => shMenu() }, el('i', { innerHTML: ic('share') }), el('span', { textContent: 'Поделиться' })); shBtn.setAttribute('aria-haspopup', 'menu'); shBtn.setAttribute('aria-label', 'Поделиться проектом'); $('give').before(shBtn); if (GLS) NBG.anchor(shBtn, false);

/* Контекст проекта и скиллы часто личные (файлы клиента, свои наработки), поэтому в общий бриф они не идут */
function shPack() {
  const p = pjNow(), was = cur, S0 = S, ctx0 = p.ctx, out = { nabro: 1, name: p.name, ts: Date.now(), boards: [], pages: [] };
  try {
    p.ctx = null; S = { ...S, skills: [] }; let mob = false;
    for (const f of frames()) { if (f.page) out.pages.push({ name: f.name, w: f.w, m: !!f.m, html: pgHtml(f.page) }); if (f.m && mob) continue; mob = mob || !!f.m; cur = f.id; const o = svgOut(); out.boards.push({ name: f.m ? 'Мобильные экраны' : f.name, w: R(o.w), h: R(o.h), svg: o.s, brief: brief() }); }
  } finally { cur = was; S = S0; p.ctx = ctx0; }
  return out;
}
async function shCall(q, o) { const r = await fetch(proxyBase() + '/api/share?' + new URLSearchParams(q), o); if (!r.ok) throw Object.assign(new Error('share ' + r.status), { status: r.status }); return r; }
const shWhy = (x) => (x.status === 401 ? 'Код доступа не подошёл. Проверь его в настройках.' : x.status === 503 ? 'На сервере ещё не подключено хранилище для ссылок.' : x.big ? 'Проект слишком большой для ссылки. Убери часть картинок и попробуй ещё раз.' : 'Не получилось обновить ссылку. Проверь интернет и попробуй ещё раз.');
async function shSend() {
  if (SH.busy) return; if (!CFG.code) { tell('Для ссылок нужен код доступа, он вводится в настройках.'); return openCfg('code'); } if (PG.busy || WEB.busy) return tell('Дождись, пока закончится текущая работа.');
  if (editing) endEdit(); const p = pjNow(), first = !p.share; SH.busy = true; shBtn.setAttribute('aria-busy', 'true'); tell('Готовлю ссылку', true);
  try {
    const key = p.share?.key || shB64(crypto.getRandomValues(new Uint8Array(32))), id = shB64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key))).slice(0, 22), pack = shPack(), v = String(pack.ts), headers = { 'x-nabro-code': CFG.code, 'x-nabro-share': key };
    const zip = await new Response(new Blob([JSON.stringify(pack)]).stream().pipeThrough(new CompressionStream('gzip'))).blob(), parts = Math.ceil(zip.size / SH.part); if (parts > SH.max) throw Object.assign(new Error('big'), { big: true });
    for (let n = 0; n < parts; n++) await shCall({ id, v, n }, { method: 'POST', headers: { ...headers, 'content-type': 'application/octet-stream' }, body: zip.slice(n * SH.part, (n + 1) * SH.part) });
    await shCall({ id, v, parts }, { method: 'POST', headers });
    // Пока грузилось, список проектов могло подменить другое окно, поэтому проект ищем заново
    const q = PJ.list.find((t) => t.id === p.id); if (q) { q.share = { id, key, ts: pack.ts }; await pjSave(); } SH.busy = false;
    if (first && q) await shCopy(q); else tell('Обновил. По той же ссылке теперь свежая версия.');
  } catch (x) { console.warn(x); tell(shWhy(x)); } finally { SH.busy = false; shBtn.removeAttribute('aria-busy'); }
}
// Копирование после долгой загрузки браузер может запретить, тогда ссылку можно взять кнопкой
async function shCopy(p) { const u = shUrl(p); try { await navigator.clipboard.writeText(u); tell('Ссылка скопирована. По ней можно только смотреть.'); } catch { webNote('Ссылка готова.', 'Скопировать', () => navigator.clipboard.writeText(u).then(() => tell('Ссылка скопирована. По ней можно только смотреть.'), () => tell(u, true))); } }
async function shStop(p) { try { await shCall({ id: p.share.id }, { method: 'DELETE', headers: { 'x-nabro-share': p.share.key } }); const q = PJ.list.find((t) => t.id === p.id); if (q) { delete q.share; await pjSave(); } tell('Доступ закрыт, ссылка больше не открывается.'); } catch (x) { console.warn(x); tell('Не получилось закрыть доступ. Ссылка пока работает, попробуй ещё раз.', true); } }
function shMenu() {
  const p = pjNow(), s = p?.share; if (!p) return; if (SH.busy) return tell('Готовлю ссылку', true); if (p.id === 'demo') return tell('Это пример. Поделиться можно своим проектом.');
  if (!s) return menu(shBtn, [{ cap: 'Артборд, страница и бриф. Только просмотр' }, { icon: 'link', text: 'Создать ссылку', fn: shSend }]);
  const at = new Date(s.ts).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  menu(shBtn, [{ cap: 'По ссылке версия от' + ' ' + at }, { icon: 'link', text: 'Скопировать ссылку', fn: () => shCopy(p) }, { icon: 'out', text: 'Открыть', fn: () => window.open(shUrl(p), '_blank', 'noopener') }, { icon: 'send', text: 'Обновить до текущей версии', fn: shSend }, null, { icon: 'x', text: 'Закрыть доступ', fn: () => shStop(p) }]);
}
/* Удалили проект, значит и его ссылка должна закрыться. Не вышло (нет сети): ключ остаётся в удалённых, проект можно вернуть и закрыть доступ */
const svTrash0 = svTrash; svTrash = async (id, proj) => { const s = proj?.share; if (s) try { await shCall({ id: s.id }, { method: 'DELETE', headers: { 'x-nabro-share': s.key } }); delete proj.share; } catch (x) { console.warn(x); setTimeout(() => tell('Проект удалён, но его ссылка ещё открывается. Верни проект и закрой доступ.', true), 9500); } return svTrash0(id, proj); };
