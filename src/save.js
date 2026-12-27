/* ===================== 0.21.1: сохранение. Правка пишется сразу, вкладка на прощание дописывает последнее, каждая вкладка держит свой проект, чужая работа не затирается, есть история ===================== */
/* Ключи в хранилище s: p:<проект> сам проект, m:<проект> номер его записи, last проект, где работали последним, h:<проект>:<время>:<причина>:<слоёв>:<КБ> история, x:<проект> удалённые, j:<окно>:<номер> журнал: только то, что изменилось после записи с этим номером. */
let dbp = null, saveT = 0;
const SV = { on: false, lock: false, db: null, dirty: false, t0: 0, n: 0, base: '', baseN: 0, busy: null, stale: '', was: null, snap: 0, hold: null, fail: 0, ts: 0, next: null, js: new Set(), jt: 0, seen: null };
const open = () => (dbp = dbp || new Promise((y, n) => {
  const r = indexedDB.open('nabrosok', 1), off = () => { dbp = SV.db = null; }; r.onupgradeneeded = () => { r.result.createObjectStore('s'); r.result.createObjectStore('tray', { keyPath: 'id' }); };
  r.onsuccess = () => { SV.db = r.result; SV.db.onclose = off; SV.db.onversionchange = () => { r.result.close(); off(); }; y(r.result); }; r.onerror = () => { off(); n(r.error); };
}));
// Готово только тогда, когда запись закрыта целиком: удачный запрос ещё можно потерять, если места не хватило.
const dbTx = async (st, m, f) => { for (let k = 0; ; k++) { const d = await open(); let t; try { t = d.transaction(st, m); } catch (x) { if (k || x.name !== 'InvalidStateError') throw x; dbp = SV.db = null; continue; } return new Promise((y, n) => { let q = null; t.oncomplete = () => y(q?.result); t.onabort = () => n(t.error || q?.error || new Error('abort')); try { q = f(t.objectStore(st)); } catch (x) { try { t.abort(); } catch {} n(x); } }); } };
const use = (st) => (m, f) => dbTx(st, m, f), store = use('s'), tdb = use('tray');

/* --- запись --- */
const save = () => { SV.dirty = true; SV.jt = SV.jt || setTimeout(svJot, 20); SV.t0 = SV.t0 || Date.now(); clearTimeout(saveT); saveT = setTimeout(() => svPut(), Date.now() - SV.t0 > 1500 ? 0 : 200); };
const svRec = () => ({ S, nid, cur, split, swapped, pj: PJ.cur, ts: Date.now(), n: ++SV.n, rev: ME + '.' + SV.n });
const svFull = (d) => (d?.S?.items || []).some((i) => i.t !== 'frame' || i.page), svLen = (S) => S.items.reduce((a, i) => a + 200 + [i.src, i.page, i.svg, i.vec, ...(i.hist || []).map((v) => v.h), ...(i.wf || []).map((v) => v.src), ...(i.frames || [])].reduce((b, v) => b + (v?.length || 0), 0), 0);
const svKey = (d, why) => ['h', d.pj, String(d.ts || Date.now()).padStart(13, '0'), why, d.S.items.length, Math.ceil(svLen(d.S) / 1024)].join(':'), svRead = (k) => { const [, pj, ts, why, n, kb] = k.split(':'); return { k, pj, ts: +ts, why, n: +n, kb: +kb }; };
/* svHold: запомнить, что на артборде сейчас, перед крупной заменой */
const svHold = (why) => { const d = svRec(); if (svFull(d)) SV.hold = [d, why]; };
function svPast(r) { const l = []; if (r.pj === 'demo') return l; if (SV.hold) { if (SV.hold[0].pj === r.pj) l.push(SV.hold); SV.hold = null; SV.snap = Date.now(); } else if (SV.was?.pj === r.pj && svFull(SV.was) && SV.was.S !== r.S && Date.now() - SV.snap > 6e5) { l.push([SV.was, 'a']); SV.snap = Date.now(); } return l; }
/* --- журнал. Проект с картинками весит десятки мегабайт, и закрытие вкладки обрывает такую запись. Разница весит килобайты и успевает всегда --- */
const svCut = (a, b) => { if (typeof a !== 'string' || typeof b !== 'string' || b.length < 1000) return b; const n = Math.min(a.length, b.length); let p = 0, q = 0; while (p < n && a[p] === b[p]) p++; while (q < n - p && a[a.length - 1 - q] === b[b.length - 1 - q]) q++; return { $cut: [p, q, b.slice(p, b.length - q)] }; };
const svGlue = (a, v) => (v?.$cut ? a.slice(0, v.$cut[0]) + v.$cut[2] + a.slice(a.length - v.$cut[1]) : v);
function svDiff(a, b) {
  const m = new Map(a.items.map((i) => [i.id, i])), ch = [], rest = {}; for (const k in b) if (k !== 'items' && b[k] !== a[k]) rest[k] = b[k];
  for (const i of b.items) { const o = m.get(i.id); if (o === i) continue; if (!o) { ch.push({ id: i.id, all: i }); continue; } const set = {}; for (const k in i) if (i[k] !== o[k]) set[k] = k === 'hist' ? i.hist.map((v) => { const n = (o.hist || []).indexOf(v); return n >= 0 ? n : v.h === o.page ? { ...v, h: null } : v; }) : svCut(o[k], i[k]); ch.push({ id: i.id, set, del: Object.keys(o).filter((k) => !(k in i)) }); }
  return { ids: b.items.map((i) => i.id), ch, rest };
}
function svJoin(a, d) {
  const m = new Map(a.items.map((i) => [i.id, i])); for (const c of d.ch) { if (c.all) { m.set(c.id, c.all); continue; } const o = m.get(c.id), n = { ...o }; for (const k in c.set) n[k] = k === 'hist' ? c.set.hist.map((v) => (typeof v === 'number' ? o.hist[v] : v.h === null ? { ...v, h: o.page } : v)) : svGlue(o[k], c.set[k]); for (const k of c.del) delete n[k]; m.set(c.id, n); }
  return { ...a, ...d.rest, items: d.ids.map((id) => m.get(id)).filter(Boolean) };
}
function svJot(r) {
  clearTimeout(SV.jt); SV.jt = 0; const a = SV.next || SV.was; if (!SV.on || !SV.db || !SV.dirty && !r || !a?.rev || a.pj !== PJ.cur) return; if (!r && SV.seen?.S === S && SV.seen.cur === cur && SV.seen.base === a.rev) return;
  try { const v = r || svRec(), k = `j:${ME}:${a.rev}`, t = SV.db.transaction('s', 'readwrite'); t.objectStore('s').put({ base: a.rev, to: v.rev, pj: v.pj, ts: v.ts, nid, cur, split, swapped, d: svDiff(a.S, v.S) }, k); for (const q of SV.js) if (q !== k && q.endsWith(':' + a.rev)) t.objectStore('s').delete(q); t.commit?.(); t.onabort = () => {}; SV.js.add(k); SV.seen = { S: v.S, cur: v.cur, base: a.rev }; } catch (x) { console.warn(x); }
}
/* Текст, который ещё набирают, тоже попадает в журнал */
document.addEventListener('input', (e) => { if (e.target.id !== 'edit' || !editing) return; clearTimeout(SV.et); SV.et = setTimeout(() => { const t = $('edit'), id = editing?.id ?? editing; if (!t || !by(id)) return; const v = t.value, one = (q) => (q.t === 'text' && q.raw != null ? boxText({ ...q, raw: v }, q.bw) : { text: v, lw: undefined, ...(q.t === 'text' ? measure({ ...q, text: v }) : {}) }); svJot({ ...svRec(), S: { ...S, items: S.items.map((i) => (i.id === id ? { ...i, ...one(i) } : i)) } }); }, 150); });
/* Вкладку закрыли раньше большой записи: доигрываем журнал поверх неё */
async function svPlay(d, m, id) {
  const l = (await store('readonly', (s) => s.getAll(IDBKeyRange.bound('j:', 'j:\uffff')))), ks = await store('readonly', (s) => s.getAllKeys(IDBKeyRange.bound('j:', 'j:\uffff'))), old = ks.filter((k, n) => Date.now() - l[n].ts > (l[n].pj === id ? 864e5 : 2592e6)); let at = m?.rev, out = null; const side = [], used = new Set();
  for (let k = 0; d?.S && at && k < 50; k++) { const c = l.map((v, n) => ({ v, k: ks[n] })).filter((q) => q.v.base === at && q.v.pj === id).sort((a, b) => b.v.ts - a.v.ts); if (!c.length) break; const from = out || d; for (const q of c.slice(1)) { side.push({ ...from, S: svJoin(from.S, q.v.d), pj: id, ts: q.v.ts }); used.add(q.k); } const { v } = c[0]; out = { ...from, S: svJoin(from.S, v.d), nid: v.nid, cur: v.cur, split: v.split, swapped: v.swapped }; used.add(c[0].k); at = v.to; }
  for (const k of [...old]) if (used.has(k)) old.splice(old.indexOf(k), 1); if (side.length || old.length) await store('readwrite', (s) => { for (const q of side) s.put(q, svKey(q, 'w')); for (const k of old) s.delete(k); return null; }).catch(() => {}); return out && { ...out, used };
}
async function svPut(o = {}) {
  clearTimeout(saveT); if (!SV.on) return false; while (SV.busy) await SV.busy; if (!SV.dirty && !o.force && !o.mark) return true;
  const go = async () => {
    const r = svRec(), past = svPast(r), base = SV.base, st = SV.stale; let clash = ''; if (o.mark && svFull(r) && r.pj !== 'demo') past.push([r, o.mark]); SV.dirty = false; SV.t0 = 0; const js = [...SV.js]; svJot(r); SV.next = r;
    if (SV.seen?.S === r.S) js.push(...SV.js);
    try {
      await store('readwrite', (s) => {
        const both = () => { s.put(r, 'p:' + r.pj); s.put({ rev: r.rev, ts: r.ts }, 'm:' + r.pj); if (r.pj !== 'demo') s.put(r.pj, 'last'); };
        for (const [d, why] of past) s.put(d, svKey(d, why)); for (const k of js) s.delete(k); if (o.force) { both(); return null; }
        const q = s.get('m:' + r.pj); q.onsuccess = () => {
          if (!q.result || q.result.rev === base) return both();
          clash = 'w'; const g = s.get('p:' + r.pj); g.onsuccess = () => { if (svFull(g.result)) s.put({ ...g.result, pj: r.pj }, svKey({ ...g.result, pj: r.pj }, 'w')); both(); };
        }; return null;
      });
      for (const k of js) SV.js.delete(k); SV.next = null; SV.fail = 0; if (r.n > SV.baseN) { SV.base = r.rev; SV.baseN = r.n; SV.was = r; SV.ts = r.ts; SV.late = false; } if (SV.stale === st) SV.stale = ''; bus.postMessage({ t: 'saved', me: ME, rev: r.rev, pj: r.pj });
      if (clash === 'w') { tell('Этот проект меняли и в другом окне. Та версия лежит в истории сохранений.'); } if (past.length || clash) svPrune(r.pj).catch(() => {}); svShow(); return true;
    } catch (x) {
      console.warn(x); SV.next = null; SV.dirty = true; if (past.length && !SV.hold) SV.hold = past.find((p) => p[0] !== r) || null; const first = !SV.fail++; svShow(); if (/Quota/.test(x?.name || '')) await svPrune(r.pj, 2).catch(() => {});
      if (first) tell('Не получилось сохранить. Не закрывай вкладку, пробую ещё раз. Можно скачать копию в файл из меню проекта.', true); clearTimeout(saveT); saveT = setTimeout(() => svPut(), Math.min(30000, 1000 * 2 ** SV.fail)); return false;
    }
  };
  SV.busy = go(); const ok = await SV.busy; SV.busy = null; return ok;
}
/* Вкладку закрывают или прячут: ждать нечего, дописываем журнал сразу */
function svFlush(bye) {
  if (!SV.on) return; if (bye) try { if (editing) endEdit(); if (PV.ed) PV.ed.onblur?.(); } catch {} if (!SV.dirty || !SV.db) return;
  svJot(); if (!SV.stale) return;
  try { const t = SV.db.transaction('s', 'readwrite'), r = svRec(); t.objectStore('s').put(r, svKey(r, 'w')); t.commit?.(); } catch (x) { console.warn(x); }
}
addEventListener('pagehide', () => { try { if (!cmBox.hidden) cmSave(); } catch {} svFlush(true); }); document.addEventListener('visibilitychange', () => { if (document.hidden) svFlush(true); else svCatch(); }); addEventListener('blur', () => svFlush());
document.documentElement.addEventListener('mouseleave', (e) => { if (!e.buttons && !drag) svFlush(); }); addEventListener('focus', () => svCatch()); addEventListener('beforeunload', (e) => { if (SV.dirty && SV.fail) e.preventDefault(); });

/* --- чтение. Не смогли прочитать, значит ничего не пишем поверх --- */
const svTry = async (f) => { for (let k = 0; ; k++) try { return await f(); } catch (x) { if (k > 3) throw x; await new Promise((y) => setTimeout(y, 120 * 2 ** k)); } };
function svStop(x) { console.warn(x); SV.on = false; SV.lock = true; svShow(); tell('Не смог прочитать сохранённую работу, поэтому ничего не пишу поверх неё. Перезагрузи вкладку.', true); }
const svTab = (id) => { try { if (id && id !== 'demo') sessionStorage.pj = id; return sessionStorage.pj || ''; } catch { return ''; } };
/* Прочитать проект вместе с журналом */
async function svLoad(id) { let d, m; await svTry(() => store('readonly', (s) => { const a = s.get('p:' + id), b = s.get('m:' + id); a.onsuccess = () => { d = a.result; }; b.onsuccess = () => { m = b.result; }; return b; })); if (!d?.S?.items?.length) return {}; m = m || { rev: d.rev || '', none: true }; return { d, m, late: await svTry(() => svPlay(d, m, id)) }; }
function svHave(id, { d, m, late } = {}) { SV.base = m?.rev || ''; SV.stale = ''; SV.was = d ? { ...d, pj: id, rev: SV.base } : null; SV.ts = d?.ts || 0; SV.seen = null; SV.js = new Set(late?.used); SV.late = !!late; if (late) setTimeout(() => { if (SV.on && !SV.dirty && PJ.cur === id && SV.base === m.rev && !SV.stale) save(); }, 3000); }
/* До 0.22.6 открытый проект лежал отдельно, под ключом v1. Переносим на место, старая копия уходит в историю */
async function svMove() {
  await svTry(() => store('readwrite', (s) => { const a = s.get('v1'), b = s.get('v1m'); b.onsuccess = () => {
    const v = a.result, id = b.result?.pj || v?.pj || PJ.cur; if (!v) return; const p = s.get('p:' + id), m = s.get('m:' + id); m.onsuccess = () => {
      const o = p.result, was = !!m.result, late = was && (o?.ts || 0) > (v.ts || 0), rev = b.result?.rev || v.rev || 'v0', lose = late ? v : was || !b.result ? o : null;
      if (svFull(lose) && JSON.stringify(lose.S) !== JSON.stringify((late ? o : v).S)) { const q = { ...lose, pj: id, ts: lose.ts || Date.now() }; s.put(q, svKey(q, was ? 'w' : 'o')); }
      if (!late && v.S?.items?.length) { s.put({ ...v, pj: id, rev }, 'p:' + id); s.put({ rev, ts: v.ts || Date.now() }, 'm:' + id); s.put(id, 'last'); } s.delete('v1'); s.delete('v1m');
    }; }; return b; }));
}
async function restore(first) {
  if (first) { await null; await pjReady; await svMove(); const last = await svTry(() => store('readonly', (s) => s.get('last'))), has = (id) => id && PJ.list.some((p) => p.id === id); PJ.cur = [svTab(), last, PJ.cur, PJ.list.find((p) => p.id !== 'demo')?.id].find(has) || PJ.cur; pjShow(); }
  const id = PJ.cur, l = await svLoad(id), v = l.late || l.d; if (!first && (SV.dirty || drag || editing || PJ.cur !== id)) return false;
  if (v) { ({ S, nid, cur } = v); if (first) { split = v.split ?? split; swapped = v.swapped ?? swapped; widths(); } sel = new Set([...sel].filter(by)); if (!by(cur)) cur = S.items.find((i) => i.t === 'frame').id; draw(); if (first) fit(); } svHave(id, l); if (first) svTab(id); return l;
}
/* Проект, открытый здесь, удалили в другом окне: последние правки кладём в его историю и уходим */
async function svGone() {
  if (SV.gone) return; SV.gone = true; const r = svRec(); try { if (SV.dirty && svFull(r)) await store('readwrite', (s) => s.put(r, svKey(r, 'w'))); clearTimeout(saveT); SV.dirty = false; if (await pjOpen(PJ.list.find((p) => p.id !== 'demo').id, false, null, true)) tell('Этот проект удалили в другом окне. Вернуть его можно в «История и копии».', true); } catch (x) { console.warn(x); } SV.gone = false;
}
/* Другое окно сохранило новее: подхватываем, как только здесь ничего не делают */
async function svCatch() {
  if (!SV.stale || !SV.on || SV.dirty || SV.busy || SV.pull || drag || editing || PV.ed || PG.busy || CH.busy || WEB.busy || !cmBox.hidden) return; SV.pull = true;
  try { await restore(); } catch (x) { console.warn(x); } SV.pull = false;
}
setInterval(() => { if (SV.stale) svCatch(); }, 1500);
async function svInit(first) {
  try {
    const { d, m } = await first; const keys = await svTry(() => store('readonly', (s) => s.getAllKeys()));
    const lost = keys.filter((k) => typeof k === 'string' && k.startsWith('p:') && k !== 'p:demo' && !PJ.list.some((p) => 'p:' + p.id === k)); if (lost.length) { lost.forEach((k, n) => PJ.list.push({ id: k.slice(2), name: 'Найденный проект ' + (n + 1), ts: Date.now() })); await pjSave(); tell('Нашёл потерянные проекты и вернул их в список: ' + lost.length, true); }
    pjShow(); SV.on = true; svShow(); if (SV.dirty || !m || m.none) save(); svOld().catch(() => {}); if (globalThis.chrome) navigator.storage?.persist?.().catch(() => {});
  } catch (x) { svStop(x); }
}

/* --- история: восемь последних и по одной за день, не больше 300 МБ на проект --- */
const svList = async (pj) => (await store('readonly', (s) => s.getAllKeys(IDBKeyRange.bound(`h:${pj}:`, `h:${pj}:\uffff`)))).map(svRead).sort((a, b) => b.ts - a.ts);
async function svPrune(pj, max = 8) {
  const l = await svList(pj), days = new Set(), drop = []; let kb = 0, kept = 0; for (const v of l) { const day = new Date(v.ts).toDateString(), own = kept < max || (max > 2 && !days.has(day) && days.size < 14); if (own && (kept < 2 || kb + v.kb < 3e5)) { kept++; kb += v.kb; days.add(day); } else drop.push(v.k); }
  if (drop.length) await store('readwrite', (s) => { for (const k of drop) s.delete(k); return null; });
}
async function svTrash(id, proj) { await store('readwrite', (s) => { const q = s.get('p:' + id); q.onsuccess = () => { if (q.result) s.put({ proj, d: q.result, ts: Date.now() }, 'x:' + id); s.delete('p:' + id); s.delete('m:' + id); }; return null; }); }
async function svUntrash(id) { const v = await store('readonly', (s) => s.get('x:' + id)); if (!v || PJ.list.some((p) => p.id === id)) return; await store('readwrite', (s) => { s.put(v.d, 'p:' + id); s.delete('x:' + id); return null; }); PJ.list.push(v.proj); await pjSave(); await pjOpen(id); }
/* удалённые проекты живут месяц */
async function svOld() { const l = await store('readonly', (s) => s.getAllKeys(IDBKeyRange.bound('x:', 'x:\uffff'))); for (const k of l) { const v = await store('readonly', (s) => s.get(k)); if (Date.now() - v.ts < 2592e6) continue; const id = k.slice(2), h = await svList(id); await store('readwrite', (s) => { s.delete(k); for (const q of h) s.delete(q.k); return null; }); } }
async function svBack(k) {
  const d = await store('readonly', (s) => s.get(k)).catch(() => null); if (!d?.S?.items?.length) return tell('Не получилось открыть эту версию.'); if (PG.busy || CH.busy || WEB.busy) return tell('Дождись, пока закончится текущая работа.');
  svHold('b'); keep(); const top = Math.max(nid, d.nid); ({ S, cur } = d); nid = top; sel = new Set(); if (!by(cur)) cur = S.items.find((i) => i.t === 'frame').id; $('vS').click(); draw(); fit(); save(); tell('Вернул эту версию. То, что было до неё, тоже в истории.');
}

/* --- копия в файл и обратно: переживёт удаление расширения и переезд на другой компьютер --- */
function svFile() { const p = pjNow(); dl(new Blob([JSON.stringify({ nabro: 1, name: p.name, ts: Date.now(), ctx: p.ctx || null, S, nid, cur })], { type: 'application/json' }), slug(p.name) + '-' + new Date().toISOString().slice(0, 10) + '.nabro'); tell('Скачал копию проекта.'); }
const svIn = el('input', { type: 'file', accept: '.nabro,application/json', hidden: true }); document.body.append(svIn);
// Файл мог прийти от кого угодно, поэтому разметка в нём чистится: рисуем из неё, а не исполняем.
function svSvg(t) { const d = new DOMParser().parseFromString('<svg xmlns="' + NS + '">' + t + '</svg>', 'text/html'), g = d.querySelector('svg'); if (!g) return ''; for (const e of [...g.querySelectorAll('*')]) { if (/^(script|foreignobject|iframe|object|embed|set|animate.*|handler|listener)$/i.test(e.localName) || (e.localName === 'style' && /@import|http/i.test(e.textContent)) || e.namespaceURI !== NS) { e.remove(); continue; } for (const a of [...e.attributes]) if (/^on/i.test(a.name) || (/href$/i.test(a.name) && !/^\s*(#|data:image\/)/i.test(a.value))) e.removeAttribute(a.name); } return g.innerHTML; }
const svFree = new Set(['text', 'raw', 'note', 'page', 'h', 'src', 'fl', 'fv', 'name', 'link', 'title']);
const svClean = (v, k) => (typeof v === 'string' ? (k === 'svg' || k === 'vec' ? svSvg(v) : svFree.has(k) ? v : v.replace(/[<>"]/g, '')) : Array.isArray(v) ? v.map((q) => svClean(q, k)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([a, b]) => [a, svClean(b, a)])) : v);
svIn.onchange = async () => {
  const f = svIn.files[0]; svIn.value = ''; if (!f) return; let d; try { d = JSON.parse(await f.text()); if (d.nabro !== 1 || !d.S.items.some((i) => i.t === 'frame')) throw 0; } catch { return tell('Это не копия проекта Nabro.'); }
  const items = d.S.items.filter((i) => i && Number.isFinite(i.id) && [i.x, i.y, i.w, i.h].every(Number.isFinite)).map((i) => svClean(i)), fr = items.find((i) => i.t === 'frame'); if (!fr) return tell('Это не копия проекта Nabro.');
  const id = 'p' + Date.now().toString(36), rec = { S: { ...d.S, items, notes: d.S.notes || [], skills: d.S.skills || [] }, nid: Math.max(+d.nid || 0, ...items.flatMap((i) => [i.id, +i.gid || 0, +i.bk || 0])) + 1, cur: items.some((i) => i.t === 'frame' && i.id === d.cur) ? d.cur : fr.id }; const was = PJ.list; PJ.list = [...was, { id, name: String(d.name || 'Проект').slice(0, 60), ts: Date.now(), ...(d.ctx ? { ctx: d.ctx } : {}) }];
  if (!await pjOpen(id, false, rec)) PJ.list = was;
};

/* --- что видно: слово рядом с проектом и пункт в его меню --- */
const svB = el('button', { id: 'svB', type: 'button', onclick: () => (SV.lock ? location.reload() : SV.fail ? svPut() : svMenu()) }); svB.setAttribute('aria-live', 'polite');
function svShow() { const bad = SV.lock || SV.fail; svB.classList.toggle('bad', !!bad); svB.textContent = bad ? 'Не сохранено' : 'Сохранено'; svB.title = bad ? 'Нажми, чтобы попробовать ещё раз' : 'Всё сохраняется само. История и копии'; }
const svWhy = { a: 'по ходу работы', i: 'перед импортом страницы', w: 'из другого окна', b: 'перед возвратом версии', s: 'сохранено вручную', o: 'старая копия' };
async function svMenu() {
  if (SV.dirty) await svPut(); let l = [], x = []; try { l = await svList(PJ.cur); x = await store('readonly', (s) => s.getAllKeys(IDBKeyRange.bound('x:', 'x:\uffff'))); x = await Promise.all(x.map(async (k) => [k.slice(2), (await store('readonly', (s) => s.get(k))).proj.name])); } catch {}
  const tm = (t) => new Date(t).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  menu(svB.offsetParent ? svB : projBtn, [{ cap: 'Вернуться к версии' }, ...(l.length ? l.map((v) => ({ text: tm(v.ts) + ', ' + svWhy[v.why], fn: () => svBack(v.k) })) : [{ cap: 'Пока пусто. Версии появятся по ходу работы, Cmd+S добавит свою.' }]), null, { text: 'Скачать копию проекта', fn: svFile }, { text: 'Открыть копию из файла', fn: () => svIn.click() }, ...(x.length ? [null, { cap: 'Удалённые проекты' }, ...x.map(([id, n]) => ({ text: n, fn: () => svUntrash(id) }))] : [])]);
}
addEventListener('keydown', (e) => { if (e.code !== 'KeyS' || !(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey) return; e.preventDefault(); if (editing) endEdit(); svPut({ mark: 's' }).then((ok) => ok && tell('Сохранил.')); }, true);
/* Распаковали новую версию и открыли app.html двойным кликом: это обычная страница с отдельной памятью, а расширение осталось старым */
if (location.protocol === 'file:' && /\/app\.html$/.test(location.pathname) && !globalThis.chrome?.runtime?.id) setTimeout(() => tell('Это файл из папки расширения, а не само расширение: проекты здесь отдельные, захвата с сайтов нет. Чтобы обновить Nabro, замени файлы в папке, из которой он загружен, и нажми кнопку обновления в chrome://extensions.', true), 1500);
