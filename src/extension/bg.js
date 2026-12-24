'use strict';
/* Фон: скачивает оригиналы картинок и складывает их в лоток. Всё хранится только в этом браузере. */
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
chrome.runtime.onInstalled.addListener(async () => {
  chrome.contextMenus.removeAll(() => { chrome.contextMenus.create({ id: 'take', title: 'Положить в лоток Наброска', contexts: ['image'] }); chrome.contextMenus.create({ id: 'region', title: 'Захватить область в Набросок', contexts: ['page', 'selection', 'link', 'video', 'frame'] }); });
  for (const t of await chrome.tabs.query({ url: ['http://*/*', 'https://*/*'] })) chrome.scripting.executeScript({ target: { tabId: t.id }, files: ['grab.js'] }).catch(() => {});
});
const bus = new BroadcastChannel('nabrosok');
let dbp = null;
const store = (m, f) => (dbp = dbp || new Promise((y, n) => { const r = indexedDB.open('nabrosok', 1); r.onupgradeneeded = () => { r.result.createObjectStore('s'); r.result.createObjectStore('tray', { keyPath: 'id' }); }; r.onsuccess = () => y(r.result); r.onerror = () => n(r.error); })).then((d) => new Promise((y, n) => { const q = f(d.transaction('tray', m).objectStore('tray')); q.onsuccess = () => y(q.result); q.onerror = () => n(q.error); }));
const dataUrl = (b) => new Promise((y, n) => { const r = new FileReader(); r.onload = () => y(r.result); r.onerror = () => n(r.error); r.readAsDataURL(b); });
async function pack(bmp, max, box) {
  const b = box || { x: 0, y: 0, w: bmp.width, h: bmp.height }, k = Math.min(1, max / Math.max(b.w, b.h)), c = new OffscreenCanvas(Math.max(1, Math.round(b.w * k)), Math.max(1, Math.round(b.h * k)));
  c.getContext('2d').drawImage(bmp, b.x, b.y, b.w, b.h, 0, 0, c.width, c.height);
  return { src: await dataUrl(await c.convertToBlob({ type: 'image/webp', quality: .92 })), w: c.width, h: c.height };
}
async function original(list, max, r) {
  for (const u of [...new Set(list.filter(Boolean))]) try {
    const q = await fetch(u, { credentials: 'include', signal: AbortSignal.timeout(12000) }); if (!q.ok) continue;
    const b = await q.blob(); if (b.type && !/^image\/|octet-stream/.test(b.type)) continue;
    if (/svg/.test(b.type)) return { src: await dataUrl(b), w: Math.round(r.w), h: Math.round(r.h) };
    return await pack(await createImageBitmap(b), max);
  } catch {}
  return null;
}
/* запасной путь: кусок того, что видно на экране */
let last = 0;
async function screen(tab) { try { await chrome.tabs.sendMessage(tab.id, { t: 'blank' }); await new Promise((y) => setTimeout(y, 90)); } catch {} const w = 550 - (Date.now() - last); if (w > 0) await new Promise((y) => setTimeout(y, w)); last = Date.now(); return createImageBitmap(await (await fetch(await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' }))).blob()); }
async function crop(bmp, r, vw, max) { const k = bmp.width / vw, x = Math.max(0, r.x), y = Math.max(0, r.y), w = Math.min(vw, r.x + r.w) - x, h = Math.min(bmp.height / k, r.y + r.h) - y; if (w < 4 || h < 4) return null; return pack(bmp, max, { x: x * k, y: y * k, w: w * k, h: h * k }); }
async function take(m, tab) {
  const e = { id: m.id, name: m.name, url: m.url, title: m.title, tags: [], ts: Date.now(), tmp: !!m.tmp }; if (m.css) e.css = m.css;
  if (m.parts) {
    let bmp = null; const get = async () => (bmp = bmp || screen(tab)), q = m.parts.filter((p) => p.t === 'img');
    await Promise.all(q.map(async (p) => { let o = await original(p.list || [], 1200, p); if (!o) try { o = await crop(await get(), { x: m.box.x + p.x, y: m.box.y + p.y, w: p.w, h: p.h }, m.vw, 1200); } catch {} delete p.list; if (o) p.src = o.src; else p.bad = true; }));
    Object.assign(e, { parts: m.parts.filter((p) => !p.bad), w: m.box.w, h: m.box.h });
    if (!e.parts.length) return null;
  } else {
    let o = await original(m.list, 2000, m.box);
    if (!o) try { o = await crop(await screen(tab), m.box, m.vw, 2000); } catch {}
    if (!o) return null; Object.assign(e, o);
  }
  await store('readwrite', (s) => s.put(e)); bus.postMessage({ t: 'tray', id: e.id }); return e;
}
chrome.runtime.onMessage.addListener((m, s, reply) => {
  if (m.t === 'og') { (async () => { const r = await fetch(m.url, { credentials: 'omit', redirect: 'follow' }), h = (await r.text()).slice(0, 400000), pick = (re) => (h.match(re) || [])[1]; let img = pick(/<meta[^>]+(?:property|name)=["'](?:og:image(?::secure_url)?|twitter:image(?::src)?)["'][^>]*content=["']([^"']+)["']/i) || pick(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:og:image|twitter:image)["']/i); if (img) img = new URL(img.replace(/&amp;/g, '&'), r.url).href; return { img: img || '' }; })().then(reply, () => reply({ img: '' })); return true; }
  if (m.t === 'region') { chrome.tabs.query({ active: true, lastFocusedWindow: true }).then(async ([tab]) => reply({ ok: await region(tab) }), () => reply({ ok: false })); return true; }
  if (m.t === 'take') { take(m, s.tab).then((e) => reply({ ok: !!e }), () => reply({ ok: false })); return true; }
  if (m.t === 'tags') { store('readonly', (q) => q.get(m.id)).then(async (e) => { if (e) { e.tags = m.tags; await store('readwrite', (q) => q.put(e)); bus.postMessage({ t: 'tray', id: m.id, tagged: true }); } reply({ ok: !!e }); }, () => reply({ ok: false })); return true; }
});
/* захват области: хоткей, пункт меню или кнопка в панели */
async function region(tab) { if (!tab?.id || !/^https?:/.test(tab.url || '')) return false; try { await chrome.tabs.sendMessage(tab.id, { t: 'region' }); return true; } catch {} try { await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['grab.js'] }); await chrome.tabs.sendMessage(tab.id, { t: 'region' }); return true; } catch { return false; } }
chrome.commands.onCommand.addListener((c, tab) => { if (c === 'capture') region(tab); });
chrome.contextMenus.onClicked.addListener(async (i, tab) => {
  if (i.menuItemId === 'region') return region(tab);
  const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } }, id = crypto.randomUUID();
  const ok = await take({ id, name: host(i.pageUrl), url: i.pageUrl, title: tab?.title || '', list: [i.srcUrl], box: { x: 0, y: 0, w: 400, h: 400 }, vw: 0 }, tab).catch(() => null);
  chrome.tabs.sendMessage(tab.id, { t: 'said', id, ok: !!ok }).catch(() => {});
});
