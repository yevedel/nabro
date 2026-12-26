/* ===================== 0.21: готовая страница по ссылке. Вставил адрес, вся страница легла на артборд слоями, картинки меняются на месте ===================== */
const WEB = { busy: false, win: 0, stop: false }, webExt = () => !!(globalThis.chrome?.runtime?.id && chrome.windows && chrome.scripting);
const webUrl = (t) => (/^https?:\/\/[^\s<>"']+$/i.test(t) && !/^https?:\/\/[^/]*figma\.com\/(design|file|proto|board)/i.test(t) ? t : '');
const webNote = (t, act, fn) => { tell(t); const b = el('button', { textContent: act, onclick: () => { $('say').hidden = true; fn(); } }); b.style.cssText = 'text-decoration:underline;padding:2px 6px;margin-left:6px'; $('say').append(b); clearTimeout(sayT); sayT = setTimeout(() => { $('say').hidden = true; }, 9000); };
const webText = (t) => { const r = stage.getBoundingClientRect(), i = { t: 'text', fs: by(cur).m ? 16 : 24, text: t.slice(0, 2000) }; add({ ...i, x: R((r.width / 3 - view.x) / view.z), y: R((r.height / 3 - view.y) / view.z), ...measure(i) }); };
async function webPaste(u) {
  if (/\.(png|jpe?g|webp|gif|avif|svg)(\?[^/]*)?$/i.test(u)) try { return put({ ...(await take(u, host(u))), url: u }); } catch {}
  if (!webExt()) return webNote('Страницу по ссылке целиком забирает только расширение: сайту браузер не даёт читать чужие страницы.', 'Вставить ссылку текстом', () => webText(u)); return webOpen(u);
}

/* --- окно со страницей: открыть, прокрутить, прочитать, закрыть --- */
async function webOpen(u) {
  if (WEB.busy) return tell('Уже забираю страницу, подожди немного.'); WEB.busy = true; WEB.stop = false; const mob = !!by(cur).m, W = mob ? 390 : 1440; let win = null, tab = 0;
  const sleep = (ms) => new Promise((y) => setTimeout(y, ms)), gone = (id) => { if (id === win?.id) { WEB.stop = true; win = null; } }, own = (t) => Object.assign(new Error(t), { own: true });
  const run = async (fn, ...args) => { if (WEB.stop) throw own('Окно закрыли, импорт остановлен.'); try { const [r] = await chrome.scripting.executeScript({ target: { tabId: tab }, func: fn, args }); return r?.result; } catch (x) { if (WEB.stop) throw own('Окно закрыли, импорт остановлен.'); throw x; } };
  try {
    tell('Открываю страницу в отдельном окне. Оно закроется само.', true); const sw = screen.availWidth || 1440, sh = screen.availHeight || 900;
    const o = { url: u, type: 'popup', focused: true }; win = await chrome.windows.create({ ...o, width: R(mob ? 520 : Math.min(1456, sw)), height: R(Math.min(980, sh)), left: screen.availLeft || 0, top: screen.availTop || 0 }).catch(() => chrome.windows.create(o)); tab = win.tabs[0].id; chrome.windows.onRemoved.addListener(gone);
    // Ширина страницы ровно 1440 или 390 на любом экране: недостающее добирает масштаб, и он действует только в этом окне.
    await chrome.tabs.setZoomSettings(tab, { scope: 'per-tab' }).catch(() => {}); const t0 = Date.now(); let st = null;
    while (Date.now() - t0 < 25000 && !WEB.stop) { st = await chrome.tabs.get(tab).catch(() => null); if (!st || (st.status === 'complete' && st.url !== 'about:blank')) break; await sleep(200); }
    for (let k = 0; k < 3; k++) { const w = await run(() => innerWidth); if (Math.abs(w - W) < 1) break; await chrome.tabs.setZoom(tab, clamp((await chrome.tabs.getZoom(tab)) * w / W, .25, 5)); await sleep(350); }
    await chrome.scripting.executeScript({ target: { tabId: tab }, files: ['page.js'] }); tell('Прокручиваю страницу, чтобы всё загрузилось', true); await run(() => __nabroPage.prep());
    tell('Разбираю страницу на слои', true); const d = await run(() => __nabroPage.read()); if (!d?.parts?.length) throw own('Страница открылась пустой, забирать нечего.');
    const parts = d.parts, blobs = [...new Set(parts.flatMap((p) => p.list || []).filter((q) => q.startsWith('blob:')))]; for (const b of blobs.slice(0, 40)) { const v = await run((q) => __nabroPage.local(q), b); for (const p of parts) if (p.list) p.list = p.list.map((q) => (q === b ? v : q)).filter(Boolean); }
    let n = 0; const pics = parts.filter((p) => p.t === 'img'), got = new Map(), one = async () => { while (pics.length) { const p = pics.shift(); try { Object.assign(p, await webPic(p, got)); } catch (x) { p.bad = true; } if (!(++n % 5)) tell('Забираю картинки: ' + n, true); } }; await Promise.all(Array.from({ length: 6 }, one)); const fonts = await webFonts(d);
    // Видео, canvas и картинки, которые сайт не отдал файлом, снимаем с экрана.
    const need = parts.filter((p) => p.t === 'shot' || (p.bad && p.n != null)).sort((a, b) => a.y - b.y), vh = await run(() => innerHeight), rounds = []; for (const p of need) { const g = rounds.find((q) => p.y + Math.min(p.h, vh) <= q[0].y + vh - 8 && q.every((z) => p.x >= z.x + z.w || p.x + p.w <= z.x || p.y >= z.y + z.h || p.y + p.h <= z.y)); g ? g.push(p) : rounds.push([p]); }
    let last = 0; for (const g of rounds.slice(0, 30)) { tell('Снимаю видео и графику', true); const v = await run((l) => __nabroPage.show(l), g.map((p) => p.n)); await sleep(Math.max(0, 560 - (Date.now() - last))); last = Date.now(); try { const im = await load(await chrome.tabs.captureVisibleTab(win.id, { format: 'png' })), k = im.naturalWidth / v.vw; for (const p of g) { const h = Math.min(p.h, v.y + v.vh - p.y); if (h < 2) continue; const c = canv(p.w * k, h * k); c.getContext('2d').drawImage(im, p.x * k, (p.y - v.y) * k, p.w * k, h * k, 0, 0, c.width, c.height); Object.assign(p, { t: 'img', src: c.toDataURL('image/webp', .92), h, fit: 'slice', bad: false, rot: undefined }); } } catch (x) { if (WEB.stop) throw own('Окно закрыли, импорт остановлен.'); console.warn(x); } } await run(() => __nabroPage.hide()).catch(() => {});
    webLay(d, parts.filter((p) => !p.bad && p.t !== 'shot'), fonts, mob, u, parts.filter((p) => p.bad || p.t === 'shot').length);
  } catch (x) { console.warn(x); $('say').hidden = true; tell(x.own ? x.message : /Cannot access|error page|chrome:|extensions gallery|webstore/i.test(x.message) ? 'Эта страница не открылась или браузер не даёт её читать.' : 'Не получилось забрать страницу. Проверь адрес и попробуй ещё раз.'); }
  chrome.windows.onRemoved.removeListener(gone); if (win) chrome.windows.remove(win.id).catch(() => {}); WEB.busy = false;
}

/* --- картинки и шрифты --- */
const webB64 = (b) => new Promise((y, n) => { const r = new FileReader(); r.onload = () => y(r.result); r.onerror = () => n(r.error); r.readAsDataURL(b); });
const webGet = async (u, re) => { const q = await fetch(u, { credentials: 'include', signal: AbortSignal.timeout(15000) }); if (!q.ok) throw new Error('http ' + q.status); const b = await q.blob(); if (b.type && !re.test(b.type)) throw new Error(b.type); return b; };
async function webFile(l, got) { for (const u of l) { if (!got.has(u)) got.set(u, (async () => { let src = u, size = u.length; if (!u.startsWith('data:')) { let b = await webGet(u, /^image\/|octet-stream|^text\/(xml|plain)/); if (/\.svg(\?|#|$)/i.test(u) && !/svg/.test(b.type)) b = new Blob([b], { type: 'image/svg+xml' }); src = await webB64(b); size = b.size; } const im = await load(src); return { im, src, size, svg: /^data:image\/svg/.test(src), out: new Map() }; })()); try { return await got.get(u); } catch {} } throw new Error('img'); }
const webPos = (v, free) => (/%/.test(v || '50%') ? free * (parseFloat(v || '50%') / 100) : parseFloat(v) || 0);
/* Картинка целиком остаётся файлом. Если сайт её обрезает, повторяет или сдвигает, запекаем ровно то, что видно. */
async function webPic(p, got) {
  const box = p.box || p, f = await webFile(p.src ? [p.src] : p.list.filter(Boolean), got), im = f.im; let nw = im.naturalWidth || box.w, nh = im.naturalHeight || box.h, w = box.w, h = box.h; const fit = p.fit, s = p.bg?.[0];
  if (s && s !== '100% 100%') { if (s === 'cover' || s === 'contain') { const k = Math[s === 'cover' ? 'max' : 'min'](box.w / nw, box.h / nh); w = nw * k; h = nh * k; } else { const [a, b = 'auto'] = s.split(' '), q = (v, full) => (/%/.test(v) ? full * parseFloat(v) / 100 : parseFloat(v)); w = a === 'auto' ? NaN : q(a, box.w); h = b === 'auto' ? NaN : q(b, box.h); if (isNaN(w) && isNaN(h)) { w = nw; h = nh; } else if (isNaN(w)) w = h * nw / nh; else if (isNaN(h)) h = w * nh / nw; } }
  else if (!s && fit && fit !== 'fill') { const c = Math.max(box.w / nw, box.h / nh), t = Math.min(box.w / nw, box.h / nh), k = fit === 'cover' ? c : fit === 'contain' ? t : fit === 'none' ? 1 : Math.min(1, t); w = nw * k; h = nh * k; }
  const [px, py] = (p.bg?.[1] || p.pos || '50% 50%').split(' '), x = webPos(px, box.w - w), y = webPos(py, box.h - h), rep = p.bg && !/no-repeat/.test(p.bg[2]) && (w < box.w - 1 || h < box.h - 1), near = (a, b, d = 1.5) => Math.abs(a - b) < d, open = near(p.x, box.x) && near(p.y, box.y) && near(p.w, box.w) && near(p.h, box.h), mid = near(x, (box.w - w) / 2, 2) && near(y, (box.h - h) / 2, 2);
  const full = near(w / h, nw / nh, .02 * nw / nh), covers = w > box.w - 1.5 && h > box.h - 1.5, holds = w < box.w + 1.5 && h < box.h + 1.5; const del = { list: undefined, box: undefined, pos: undefined, bg: undefined, tint: undefined, n: undefined, svg: undefined };
  if (!p.tint && !rep && open && mid && full && ((covers && near(w, box.w, 1.5) + near(h, box.h, 1.5)) || (holds && near(w, box.w, 1.5) + near(h, box.h, 1.5)))) { const cap = Math.min(2000, Math.max(w, h) * 2), big = Math.max(nw, nh); let src = f.src; if (!f.svg && (big > cap * 1.15 || f.size > 700000)) { const k = Math.min(1, cap / big), key = R(cap / 100); if (!f.out.has(key)) { const c = canv(nw * k, nh * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); f.out.set(key, c.toDataURL('image/webp', .9)); } src = f.out.get(key); } return { ...del, src, fit: covers ? 'slice' : 'meet' }; }
  const k = Math.min(f.svg || p.tint ? 2 : clamp(nw / w, 1, 2), 4000 / Math.max(p.w, p.h)), c = canv(Math.max(1, p.w * k), Math.max(1, p.h * k)), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.scale(c.width / p.w, c.height / p.h); g.translate(box.x - p.x, box.y - p.y);
  if (rep && w > 1 && h > 1) { const rx = !/repeat-y/.test(p.bg[2]), ry = !/repeat-x/.test(p.bg[2]); let n = 0; for (let a = rx ? x - Math.ceil(x / w) * w : x; a < box.w && n < 20000; a += w) { for (let b = ry ? y - Math.ceil(y / h) * h : y; b < box.h && n < 20000; b += h) { g.drawImage(im, a, b, w, h); n++; if (!ry) break; } if (!rx) break; } } else g.drawImage(im, x, y, w, h);
  if (p.tint) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = p.tint; g.fillRect(0, 0, c.width, c.height); } return { ...del, src: c.toDataURL(p.tint || f.svg ? 'image/png' : 'image/webp', .92), fit: 'slice' };
}
const webRange = (ur, chars) => { if (!ur) return true; const l = ur.split(',').map((q) => { const [a, b] = q.trim().replace(/^U\+/i, '').split('-'); return [parseInt(a.replace(/\?/g, '0'), 16), parseInt((b || a).replace(/\?/g, 'F'), 16)]; }); return [...chars].some((c) => { const n = c.codePointAt(0); return n > 32 && l.some(([a, b]) => n >= a && n <= b); }); };
async function webFonts(d) {
  const all = [...d.faces]; for (const u of d.links.slice(0, 20)) try { const t = await (await fetch(u, { signal: AbortSignal.timeout(8000) })).text(); for (const m of t.matchAll(/@font-face\s*\{([^}]*)\}/g)) { const g = (k) => (new RegExp('(?:^|;|\\s)' + k + '\\s*:\\s*([^;]+)').exec(m[1]) || [])[1]?.trim() || ''; all.push({ ff: g('font-family').replace(/["']/g, ''), fw: g('font-weight') || '400', fst: g('font-style') || 'normal', ur: g('unicode-range'), src: [...m[1].matchAll(/url\((['"]?)(.*?)\1\)/g)].map((q) => { try { return new URL(q[2], u).href; } catch { return ''; } }).filter(Boolean) }); } } catch {}
  const seen = new Set(), on = new Set(d.loaded), out = []; let sum = 0; const clean2 = (f) => f.replace(/[<>&"'\\]/g, '');
  for (const f of all) { const ff = clean2(f.ff), chars = d.used[ff]; if (!chars || !webRange(f.ur, chars)) continue; const l = f.src.filter((u) => !/\.(eot|svg)(\?|#|$)/i.test(u)), key = [ff, f.fw, f.fst, f.ur, l[0]].join(); if (seen.has(key) || !l.length) continue; seen.add(key); const some = all.some((q) => clean2(q.ff) === ff && q.src.some((u) => on.has(u))); if (some && !l.some((u) => on.has(u) || u.startsWith('data:'))) continue;
    for (const u of l.sort((a, b) => on.has(b) - on.has(a))) try { const src = u.startsWith('data:') ? u : await webB64(new Blob([await webGet(u, /font|octet|binary|woff|text\/plain/)], { type: 'font/woff2' })); if (sum + src.length > 9e6 || out.length > 40) break; sum += src.length; out.push({ ff, fw: f.fw, fst: f.fst, ur: f.ur, src }); break; } catch {} }
  return out;
}
const webFace = new Set(), webWf = new WeakSet();
/* Шрифты страницы живут на её артборде: подключаются и после перезагрузки, и в картинке, которую Nabro отдаёт Claude. */
function webFontsOn() { for (const f of frames()) { if (!f.wf || webWf.has(f.wf)) continue; webWf.add(f.wf); for (const q of f.wf) { const k = q.ff + q.fw + q.fst + q.ur + q.src.length + q.src.slice(-60); if (webFace.has(k)) continue; webFace.add(k); try { const n = new FontFace(q.ff, `url(${q.src})`, { weight: q.fw, style: q.fst, ...(q.ur ? { unicodeRange: q.ur } : {}) }); document.fonts.add(n); n.load().catch(() => {}); } catch {} } } }
const webCss = (fs) => { const l = fs.flatMap((f) => f.wf || []); return l.length ? '<style>' + l.map((q) => `@font-face{font-family:"${q.ff}";font-weight:${q.fw};font-style:${q.fst};${q.ur ? 'unicode-range:' + q.ur + ';' : ''}src:url(${q.src})}`).join('') + '</style>' : ''; };

/* --- слои на артборд --- */
function webLay(d, parts, wf, mob, u, lost) {
  const all = frames(), me = by(cur), free = me && !kids(me).length && !me.page && !me.fid ? me : null, W = mob ? 390 : 1440, x = free ? free.x : Math.max(...all.map((q) => q.x + q.w)) + 120, y = free ? free.y : 0, gid = new Map(), name = (k) => { const s = d.secs[k]; return s ? s.name || PN[s.tag] || 'Блок' : 'Блок'; }, add2 = []; let tx = 0, im = 0;
  const nf = { ...(free ? { id: free.id } : { id: nid++ }), t: 'frame', x, y, w: W, h: Math.ceil(d.h), fill: d.bg, name: host(d.url || u), web: d.url || u, ...(mob ? { m: 1 } : {}), ...(wf.length ? { wf } : {}) }; for (let n = 2, b = nf.name; all.some((q) => q !== free && q.name === nf.name); n++) nf.name = b + ' ' + n;
  for (const p of parts) { const { sec, n, why, bad, box, list, svg, ...q } = p, k = sec ?? -1; if (!gid.has(k)) gid.set(k, nid++); if (q.t === 'text') tx++; if (q.t === 'img') im++; for (const z in q) if (q[z] === undefined) delete q[z]; add2.push({ ...q, id: nid++, gid: gid.get(k), lm: name(k), pg: 1, web: 1, x: +(x + q.x).toFixed(2), y: +(y + q.y).toFixed(2) }); }
  svHold('i'); keep(); cur = nf.id; sel = new Set(); S = { ...S, items: free ? [...S.items.map((i) => (i === free ? nf : i)), ...add2] : [...S.items, nf, ...add2] }; webFontsOn(); draw(); save(); $('vS').click(); fit(nf.id); $('say').hidden = true;
  tell(`Готово: текстов ${tx}, картинок ${im}. Брось референс на любую картинку, и он встанет на её место.` + (lost ? ` Не удалось забрать картинок: ${lost}.` : '') + (d.cut ? ' Страница очень большая, самый низ не поместился.' : ''));
}

/* --- замена картинки на месте --- */
const webHit = (p) => { const l = S.items; for (let k = l.length - 1; k >= 0; k--) { const i = l[k]; if (i.t === 'frame' || i.t === 'text' || p.x < i.x || p.y < i.y || p.x > i.x + i.w || p.y > i.y + i.h) continue; if (!i.web) return null; if (i.t === 'img' && i.w >= 24 && i.h >= 24) return i; if (i.t === 'rect' && i.fill !== 'none' && (i.op ?? 1) > .9 && i.w > 60 && i.h > 60) return null; } return null; };
const webSel = () => { const l = selItems(); return l.length === 1 && l[0].web && l[0].t === 'img' ? l[0] : null; };
function webSwap(i, T, p) {
  keep(); const f = frames().find((q) => inside(i, q)); if (f) cur = f.id; sel = new Set([i.id]);
  patch(new Set([i.id]), () => ({ src: T.src, fit: 'slice', nw: 1, tid: T.id, from: T.name || '', url: T.url || '', tags: T.tags || [], css: T.css, fl: undefined, cut: undefined, frames: T.frames, dur: T.dur })); shelfUse(T); webAim(null);
  webNote('Заменил картинку.', 'Положить сверху', () => { if (by(i.id)?.src === T.src) { back(undoS, redoS); redoS = []; } put(T, p || { x: i.x + i.w / 2, y: i.y + i.h / 2 }, true); });
}
/* рамка вокруг картинки, на место которой встанет референс */
const webT = el('div', { id: 'webT', hidden: true }); stage.append(webT);
function webAim(q) { const i = q && !stage.hidden && zone(document.elementFromPoint(q.clientX, q.clientY) || document.body) === stage ? webHit(pt(q)) : null; webT.hidden = !i; if (!i) return; const [x, y] = scr(i.x, i.y); webT.style.cssText = `left:${x}px;top:${y}px;width:${i.w * view.z}px;height:${i.h * view.z}px;border-radius:${(i.r || 0) * view.z}px`; }
addEventListener('dragover', (e) => webAim(e)); for (const t of ['drop', 'dragend', 'pointerup', 'pointercancel']) addEventListener(t, () => webAim(null)); addEventListener('dragleave', (e) => { if (!e.relatedTarget) webAim(null); });

/* --- как в Figma: клик берёт секцию, двойной клик или Cmd+клик берёт слой внутри неё --- */
let deepG = 0; const deepIds = (i, e) => { if (i.gid && (e.metaKey || e.ctrlKey || deepG === i.gid)) { deepG = i.gid; return new Set([i.id]); } deepG = 0; return expand(new Set([i.id])); };
stage.addEventListener('dblclick', (e) => { if (tool !== 'move' || editing) return; const g = (document.elementFromPoint(e.clientX, e.clientY) || e.target).closest?.('[data-id]'), i = g && by(+g.dataset.id); if (!i?.gid || i.t === 'frame') return; deepG = i.gid; sel = new Set([i.id]); draw(); });
webFontsOn();
