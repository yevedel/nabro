/* ===================== 0.17: окна. Артборд и лоток стоят в сетке, рядом с ними сколько угодно окон референсов ===================== */
// Окно стоит справа от артборда (dock r), рядом с лотком (dock s) или свободно поверх всего (dock f). w и h пустые, пока человек сам не потянул за край.
const WN = { list: [], rw: 320, rh: 190, tw: 0, th: 0, bx: 0, tx: 0, ty: 0, open: false, z: 1, top: 0 }, wnEl = new Map(), wnNarrow = () => innerWidth <= 600;
const midW = el('div', { id: 'mid' }), refsW = el('div', { id: 'refs' }), splitR = el('div', { id: 'splitR', className: 'splitR' }), floatsW = el('div', { id: 'floats' }), boardEdge = el('div', { className: 'rz e', id: 'boardEdge', title: 'Потяни, чтобы сузить окно. Справа появится место для других окон' });
const boardLeft = el('div', { className: 'rz w', id: 'boardLeft', title: 'Потяни, чтобы сузить окно' }), trayLeft = el('div', { className: 'rz w', id: 'trayLeft', title: 'Потяни, чтобы сузить окно' }); $('tray').append(trayLeft);
splitR.title = 'Потяни, чтобы изменить размер окон'; splitR.setAttribute('role', 'separator'); refsW.setAttribute('aria-label', 'Окна референсов');
$('board').before(midW); midW.append($('board'), splitR, refsW); $('app').append(floatsW); $('board').append(boardEdge, boardLeft);
const IBLK = /(^|\.)(dribbble\.com|pinterest\.[a-z.]+|behance\.net|instagram\.com|google\.[a-z.]+|x\.com|twitter\.com|facebook\.com|linkedin\.com)$/;
const wnSave = () => { clearTimeout(wnSave.t); wnSave.t = setTimeout(() => { const { list, rw, rh, tw, th, bx, tx, ty, open } = WN; store('readwrite', (s) => s.put({ list, rw, rh, tw, th, bx, tx, ty, open }, 'wins')).catch(() => {}); }, 60); };
const winIcon = ic('win');
const ibBtn = (html, title, fn) => { const b = el('button', { className: 'ib', innerHTML: html, title, onclick: fn }); b.setAttribute('aria-label', title); return b; };

/* --- содержимое --- */
function embedUrl(u) {
  const q = new URL(u), h = q.hostname.replace(/^www\.|^m\./, ''), id = h === 'youtu.be' ? q.pathname.slice(1) : h === 'youtube.com' ? q.searchParams.get('v') || (q.pathname.match(/^\/(?:shorts|embed)\/([\w-]+)/) || [])[1] : '';
  if (id) return 'https://www.youtube.com/embed/' + encodeURIComponent(id); if (h === 'vimeo.com' && /^\/\d+/.test(q.pathname)) return 'https://player.vimeo.com/video/' + q.pathname.match(/\d+/)[0];
  if (h === 'figma.com' && /^\/(design|file|proto|board)\//.test(q.pathname)) return 'https://www.figma.com/embed?embed_host=share&url=' + encodeURIComponent(u); return u;
}
function wnBody(w) {
  const b = el('div', { className: 'rwb' });
  if (w.kind === 'img') { const im = el('img', { src: face(w.T), alt: w.name || 'Референс', draggable: false, title: 'Тащи на артборд' }); im.onpointerdown = (e) => { if (!e.button) { e.preventDefault(); lift(e, w.T, true); } }; b.append(im); }
  else if (w.kind === 'page') { b.classList.add('pg'); const f = el('iframe', { title: 'Собранная страница' }); f.setAttribute('sandbox', 'allow-same-origin'); b.append(f, el('p', { textContent: 'Страница появится здесь после сборки.' })); new ResizeObserver(() => wnPage(w)).observe(b); }
  else { const h = host(w.url), blk = IBLK.test(new URL(w.url).hostname); b.classList.add('site');
    const open = el('button', { className: 'dark', textContent: 'Открыть вкладкой', onclick: () => openSite(w.url) });
    if (blk) b.append(el('div', { className: 'no' }, el('b', { textContent: h }), el('p', { textContent: 'Этот сайт не разрешает показывать себя внутри других страниц. Открой его вкладкой рядом и тащи картинки сюда или в лоток.' }), open));
    else { const f = el('iframe', { src: embedUrl(w.url), title: h, loading: 'lazy' }); f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups'); f.setAttribute('allow', 'fullscreen'); b.append(f, el('div', { className: 'note' }, el('span', { textContent: 'Пусто? Сайт запретил показ внутри других страниц.' }), el('button', { textContent: 'Открыть вкладкой', onclick: () => openSite(w.url) }))); } }
  return b;
}
function wnPage(w) { const n = wnEl.get(w.id); if (!n) return; const f = by(cur), i = n.querySelector('iframe'), b = n.querySelector('.rwb'), h = f.page ? pgHtml(f.page) : ''; b.classList.toggle('none', !h); if (i.srcdoc !== h) i.srcdoc = h; const k = b.clientWidth / f.w; if (k > 0) { i.style.width = f.w + 'px'; i.style.height = b.clientHeight / k + 'px'; i.style.transform = `scale(${k})`; } }
function wnPages() { for (const w of WN.list) if (w.kind === 'page') wnPage(w); }

/* --- окно --- */
function wnMake(w) {
  const n = el('section', { className: 'win rw' }), hd = el('div', { className: 'head rwh' }), nm = el('span', { className: 'rwn', textContent: w.name || 'Референс', title: w.name || '' }); n.dataset.id = w.id; n.setAttribute('aria-label', w.name || 'Референс');
  const more = ibBtn(ic('caret'), 'Ещё', () => menu(more, [...(w.dock !== 'r' ? [{ text: 'Поставить справа от артборда', fn: () => wnDock(w, 'r') }] : []), ...(w.dock !== 's' ? [{ text: 'Поставить рядом с лотком', fn: () => wnDock(w, 's') }] : []), ...(w.dock !== 'f' ? [{ text: 'Открепить, пусть плавает', fn: () => wnDock(w, 'f') }] : []), ...(w.kind === 'img' ? [null, { text: 'Положить на артборд', fn: () => put(w.T) }] : []), ...(w.url || w.T?.url ? [null, { icon: 'out', text: 'Открыть источник', fn: () => openSite(w.url || w.T.url) }] : [])]));
  const mx = ibBtn('', '', () => wnFull(w)); mx.classList.add('rwm'); hd.append(nm, more, mx, ibBtn(ic('x'), 'Закрыть окно', () => wnClose(w)));
  hd.addEventListener('dblclick', (e) => { if (!e.target.closest('button')) wnFull(w); }); hd.addEventListener('pointerdown', (e) => { if (!e.button && !e.target.closest('button')) wnMove(e, w); });
  n.append(hd, wnBody(w)); for (const d of ['n', 'e', 's', 'w', 'ne', 'nw', 'se', 'sw']) { const z = el('div', { className: 'rz ' + d }); z.onpointerdown = (e) => wnSize(e, w, d); n.append(z); }
  n.addEventListener('pointerdown', () => { if (w.dock === 'f') { w.z = ++WN.z; n.style.zIndex = w.z; } }, true); wnEl.set(w.id, n); return n;
}
const addTile = () => { const b = el('button', { className: 'rwadd', innerHTML: ic('plus'), title: 'Добавить окно', onclick: () => winMenu(b) }); b.append(el('span', { textContent: 'Новое окно' }), el('small', { textContent: 'или перетащи картинку' })); return b; }, tileR = addTile(), tileS = addTile();
function wnDraw() {
  const nar = wnNarrow(), v = !nar && dockV(), R1 = WN.list.filter((w) => w.dock === 'r'), S1 = WN.list.filter((w) => w.dock === 's'), F1 = WN.list.filter((w) => w.dock === 'f'), app = $('app'), on = R1.length > 0 || WN.open;
  for (const [id, n] of wnEl) if (!WN.list.some((w) => w.id === id)) { n.remove(); wnEl.delete(id); }
  // Переставляем узел, только если порядок и правда другой: иначе сайт внутри окна загрузится заново.
  const order = (box, l, tail) => { const want = [...l.map((w) => wnEl.get(w.id) || wnMake(w)), ...tail]; const have = [...box.children].filter((c) => c !== $('tray')); if (want.length !== have.length || want.some((n, k) => n !== have[k])) { for (const c of have) if (!want.includes(c)) c.remove(); want.forEach((n, k) => { const at = [...box.children].filter((c) => c !== $('tray'))[k]; if (at !== n) box.insertBefore(n, at || null); }); } };
  const multi = S1.length > 0 || (!nar && !!(v ? WN.tw : WN.th)); order(refsW, R1, on ? [tileR] : []); order(side, S1, multi ? [tileS] : []); order(floatsW, F1, []);
  app.classList.toggle('refs', on); side.classList.toggle('multi', multi); boardEdge.hidden = on || nar;
  midW.style.marginLeft = v && WN.bx ? clamp(WN.bx, 0, Math.max(0, innerWidth - 490 - (on ? 140 : 0))) + 'px' : ''; side.style.marginLeft = v && WN.tx ? clamp(WN.tx, 0, innerWidth - 320) + 'px' : ''; side.style.marginBottom = v && !swapped && WN.ty ? clamp(WN.ty, 0, innerHeight - 380) + 'px' : ''; for (const z of [boardLeft, trayLeft]) z.hidden = !v;
  WN.rw = clamp(WN.rw, 130, Math.max(130, midW.clientWidth - 470)); refsW.style.width = on && !nar ? WN.rw + 'px' : ''; refsW.style.height = on && nar ? clamp(WN.rh, 110, Math.max(110, innerHeight - 330)) + 'px' : '';
  const tr = $('tray'); tr.style.flex = tr.style.width = tr.style.height = '';
  if (multi) { if (nar || v) { tr.style.height = '100%'; if (WN.tw && !nar) { tr.style.flex = 'none'; tr.style.width = WN.tw + 'px'; } else tr.style.flex = '1 1 300px'; } else { tr.style.flex = 'none'; tr.style.width = '100%'; tr.style.height = WN.th ? WN.th + 'px' : '55%'; } }
  const autoR = R1.filter((w) => !w.h).length;
  for (const w of WN.list) {
    const n = wnEl.get(w.id), s = n.style, row = nar || (w.dock === 's' && v); n.classList.toggle('fl', w.dock === 'f'); n.classList.toggle('full', WN.top === w.id);
    const m = n.querySelector('.rwm'), f = WN.top === w.id, t = f ? 'Вернуть окно как было' : 'Развернуть на весь экран'; if (m.title !== t) { m.innerHTML = MAXI[f ? 1 : 0]; m.title = t; m.setAttribute('aria-label', t); } m.setAttribute('aria-pressed', String(f));
    if (w.dock === 'f') { const W = Math.min(w.w || 340, innerWidth - 12), H = Math.min(w.h || 300, innerHeight - 12); w.x = clamp(w.x ?? innerWidth - W - 40, 6, innerWidth - W - 6); w.y = clamp(w.y ?? 90, 6, innerHeight - H - 6); s.cssText = `left:${w.x}px;top:${w.y}px;width:${W}px;height:${H}px;z-index:${w.z || 1}`; }
    else s.cssText = row ? `width:${w.w || (nar ? 190 : 260)}px;height:${w.h && !nar ? w.h + 'px' : '100%'}` : `width:${w.w ? w.w + 'px' : '100%'};height:${w.h ? w.h + 'px' : w.dock === 'r' ? `max(150px,calc((100% - 106px) / ${autoR} - ${autoR > 1 ? 10 : 0}px))` : '240px'}`;
  }
  wnPages();
}
function wnAdd(o, dock, at) { const w = { id: 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), dock: dock || 'r', ...o }; at != null && at >= 0 ? WN.list.splice(at, 0, w) : WN.list.push(w); if (dock === 's') setSide(true); $('app').classList.remove('maxb', 'maxs'); maxSync(); wnDraw(); wnSave(); widths(); return w; }
function wnClose(w) { if (WN.top === w.id) WN.top = 0; const k = WN.list.indexOf(w); WN.list = WN.list.filter((q) => q !== w); if (w.dock === 'r' && !WN.list.some((q) => q.dock === 'r')) WN.open = false; wnDraw(); wnSave(); over(); tell('Окно закрыто.'); const b = el('button', { textContent: 'Вернуть', onclick: () => { WN.list.splice(k, 0, w); wnDraw(); wnSave(); over(); $('say').hidden = true; } }); $('say').append(b); }
function wnFull(w) { const on = !!w && WN.top !== w.id; fsGo(on); WN.top = on ? w.id : 0; morph(wnDraw); }
function wnReset() { Object.assign(WN, { rw: 320, rh: 190, tw: 0, th: 0, bx: 0, tx: 0, ty: 0 }); for (const w of WN.list) if (w.dock !== 'f') w.w = w.h = 0; if (!WN.list.some((w) => w.dock === 'r')) WN.open = false; split = .68; try { localStorage.sideVH = localStorage.sideH = ''; } catch {} morph(() => { widths(); wnDraw(); over(); }); wnSave(); save(); }
function wnDock(w, d, at) { const n = wnEl.get(w.id), b = n.getBoundingClientRect(); if (d === 'f' && w.dock !== 'f') { w.w = R(clamp(b.width, 160, 420)); w.h = R(clamp(b.height, 130, 420)); if (at) { w.x = at.x; w.y = at.y; } else { w.x = R(clamp(b.x - 60, 6, innerWidth - w.w - 6)); w.y = R(b.y + 30); } w.z = ++WN.z; } else if (d === 'f' && at) { w.x = at.x; w.y = at.y; } else if (d !== 'f' && w.dock === 'f') { w.w = w.h = 0; } w.dock = d; if (d === 's') setSide(true); wnDraw(); wnSave(); over(); }
const picW = (T) => ({ kind: 'img', T, name: T.title || T.name || 'Референс' });
const imgW = (i) => picW({ id: crypto.randomUUID(), name: i.name || '', url: i.url || '', title: '', tags: [], ts: Date.now(), src: i.src, w: i.w, h: i.h });
function siteW(v, dock) { let u = v.trim(); if (!/^https?:\/\//i.test(u)) u = 'https://' + u; try { if (!/\./.test(new URL(u).hostname)) throw 0; } catch { return tell('Это не похоже на ссылку. Вставь адрес целиком.'); } if (new URL(u).host === location.host) return tell('Nabro внутри Nabro не открою.'); return wnAdd({ kind: 'url', url: u, name: host(u) }, dock); }
function winMenu(from) { const d = from === tileS ? 's' : 'r'; menu(from, [{ cap: 'Новое окно' }, { icon: 'img', text: 'Картинка с компьютера', fn: () => { const i = el('input', { type: 'file', accept: 'image/*', multiple: true }); i.onchange = async () => { for (const q of await files([...i.files])) wnAdd(imgW(q), d); }; i.click(); } }, ...(tray.length ? [{ text: 'Из лотка', fn: () => setTimeout(() => shelfPick(from, d), 0) }] : []), { text: 'Собранная страница', fn: () => wnAdd({ kind: 'page', name: 'Страница' }, d) }, { cap: 'Сайт по ссылке' }, { input: 'Вставь адрес, Enter', fn: (v) => siteW(v, d) }]); }
function shelfPick(from, d) { menu(from, [{ cap: 'Из лотка' }]); const g = el('div', { className: 'rwpick' }); for (const T of tray.slice(0, 24)) { const b = el('button', { title: T.title || T.name || 'Референс', onclick: () => { shut(); wnAdd(picW(clean(T)), d); } }, el('img', { src: face(T), alt: T.title || T.name || 'Референс', loading: 'lazy' })); g.append(b); } mNode.firstChild.append(g); const w = mNode.offsetWidth, h = mNode.offsetHeight; mNode.style.left = clamp(parseFloat(mNode.style.left), 8, innerWidth - w - 8) + 'px'; mNode.style.top = clamp(parseFloat(mNode.style.top), 8, Math.max(8, innerHeight - h - 8)) + 'px'; }

/* --- размер и перенос. На время движения окна с сайтами не ловят курсор --- */
function wnDrag(e, mv, done) { e.preventDefault(); e.stopPropagation(); document.body.classList.add('rsz'); const x0 = e.clientX, y0 = e.clientY, m = (q) => mv(q.clientX - x0, q.clientY - y0, q), up = (q) => { removeEventListener('pointermove', m); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); document.body.classList.remove('rsz'); done?.(q); wnSave(); over(); }; addEventListener('pointermove', m); addEventListener('pointerup', up); addEventListener('pointercancel', up); }
function wnSize(e, w, d) {
  const n = wnEl.get(w.id), b = n.getBoundingClientRect(), box = n.parentElement.getBoundingClientRect(), fl = w.dock === 'f'; let last = '';
  wnDrag(e, (dx, dy) => {
    let W = b.width + (d.includes('e') ? dx : d.includes('w') ? -dx : 0), H = b.height + (d.includes('s') ? dy : d.includes('n') ? -dy : 0); W = clamp(W, 110, fl ? innerWidth - 12 : box.width); H = clamp(H, 80, fl ? innerHeight - 12 : box.height);
    if (/[ew]/.test(d)) w.w = !fl && W > box.width - 10 ? 0 : R(W); if (/[ns]/.test(d)) w.h = R(H); if (fl) { if (d.includes('w')) w.x = R(b.right - W); if (d.includes('n')) w.y = R(b.bottom - H); }
    const k = [w.w, w.h, w.x, w.y].join(); if (k !== last) { last = k; wnDraw(); }
  });
}
function wnMove(e, w) {
  if (WN.top === w.id) return; const b = wnEl.get(w.id).getBoundingClientRect(), ox = e.clientX - b.x, oy = e.clientY - b.y; let gh = null, to = null;
  const spot2 = (q) => { const over1 = document.elementFromPoint(q.clientX, q.clientY), t = over1?.closest?.('.rw'), tw = t && WN.list.find((x) => x.id === t.dataset.id); if (tw && tw !== w && tw.dock !== 'f') { const r = t.getBoundingClientRect(), wide = r.width < t.parentElement.clientWidth * .7; return { d: tw.dock, t, before: wide ? q.clientX < r.x + r.width / 2 : q.clientY < r.y + r.height / 2, tw }; }
    if (over1?.closest?.('#refs') || (!$('app').classList.contains('refs') && !wnNarrow() && q.clientX > midW.getBoundingClientRect().right - 36 && over1?.closest?.('#board'))) return { d: 'r', t: $('app').classList.contains('refs') ? refsW : $('board') }; if (over1?.closest?.('#side')) return { d: 's', t: side }; return { d: 'f' }; };
  wnDrag(e, (dx, dy, q) => { if (!gh && Math.hypot(dx, dy) < 6) return; if (!gh) { shut(); gh = el('div', { id: 'rwg', textContent: w.name || '' }); gh.style.width = Math.min(b.width, 420) + 'px'; gh.style.height = Math.min(b.height, 420) + 'px'; document.body.append(gh); } gh.style.left = q.clientX - Math.min(ox, 400) + 'px'; gh.style.top = q.clientY - oy + 'px'; to?.t?.classList.remove('over'); to = spot2(q); to.t?.classList.add('over'); },
    (q) => { gh?.remove(); to?.t?.classList.remove('over'); if (!gh || !to || q.type === 'pointercancel') return; if (to.d === 'f') return wnDock(w, 'f', { x: R(q.clientX - Math.min(ox, 400)), y: R(q.clientY - oy) }); const l = WN.list.filter((x) => x !== w), k = to.tw ? l.indexOf(to.tw) + (to.before ? 0 : 1) : l.length; l.splice(k, 0, w); WN.list = l; wnDock(w, to.d); });
}
const refDrag = (e) => { const w0 = refsW.offsetWidth, h0 = refsW.offsetHeight, nar = wnNarrow(); wnDrag(e, (dx, dy) => { if (nar) WN.rh = clamp(h0 - dy, 110, innerHeight - 330); else { const W = w0 - dx; if (W < 90 && !WN.list.some((q) => q.dock === 'r')) { WN.open = false; wnDraw(); return; } WN.open = true; WN.rw = clamp(W, 130, Math.max(130, midW.clientWidth - 470)); } wnDraw(); over(); }); };
splitR.onpointerdown = refDrag; boardEdge.onpointerdown = refDrag;
$('split').addEventListener('pointerdown', () => { document.body.classList.add('rsz'); const off = () => { document.body.classList.remove('rsz'); removeEventListener('pointerup', off); removeEventListener('pointercancel', off); wnDraw(); }; addEventListener('pointerup', off); addEventListener('pointercancel', off); });
/* Артборд и лоток сужаются и слева: слева остаётся пустое место */
boardLeft.onpointerdown = (e) => { const x0 = WN.bx, most = midW.clientWidth + x0 - (refsW.offsetWidth || 0) - 460; wnDrag(e, (dx) => { const X = clamp(x0 + dx, 0, Math.max(0, most)); WN.bx = X < 16 ? 0 : R(X); wnDraw(); over(); }); };
trayLeft.onpointerdown = (e) => { const x0 = WN.tx, w0 = WN.tw, most = $('tray').offsetWidth + x0 - 280; wnDrag(e, (dx) => { const X = clamp(x0 + dx, 0, Math.max(0, most)); WN.tx = X < 16 ? 0 : R(X); if (w0) WN.tw = w0 - (WN.tx - x0); wnDraw(); over(); }); };
for (const [z, f] of [[boardLeft, () => { WN.bx = 0; }], [trayLeft, () => { WN.tx = 0; }]]) z.addEventListener('dblclick', () => { f(); wnDraw(); wnSave(); over(); });
/* лоток тоже тянется за правый край, низ и угол */
for (const d of ['e', 's', 'se']) { const z = el('div', { className: 'rz ' + d }); z.onpointerdown = (e) => { const b = $('tray').getBoundingClientRect(), box = side.getBoundingClientRect(), v = dockV(), T = box.height + WN.ty; wnDrag(e, (dx, dy) => { if (d.includes('e')) { if (v) { const W = clamp(b.width + dx, 280, box.width); WN.tw = W > box.width - 24 ? 0 : R(W); } else if (swapped) { split = clamp(1 - (b.width + dx) / (innerWidth - 30), .22, .94); widths(); } } if (d.includes('s')) { if (v) { if (swapped) { try { localStorage.sideVH = R(clamp(b.height + dy, 60, innerHeight - 320)); } catch {} widths(); } else { const Y = clamp(T - box.height - dy, 0, Math.max(0, T - 120)); WN.ty = Y < 12 ? 0 : R(Y); try { localStorage.sideVH = R(T - WN.ty); } catch {} widths(); } } else { const H = clamp(b.height + dy, 120, box.height); WN.th = H > box.height - 24 ? 0 : R(H); } } wnDraw(); }, () => save()); }; $('tray').append(z); }

/* --- картинка из лотка, с сайта или с компьютера прямо в окно --- */
const wnZone = (x, y) => { const n = document.elementFromPoint(x, y); return n?.closest?.('.rwadd, #refs, #floats .rw') ? (n.closest('#side') ? 's' : 'r') : n?.closest?.('#side .rw') ? 's' : ''; };
addEventListener('drop', async (e) => {
  const d = wnZone(e.clientX, e.clientY); if (!d) return; e.preventDefault(); e.stopImmediatePropagation(); unlit(); const uri = (e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain') || '').trim(), r = await pull(e.dataTransfer);
  if (r.T) { delete r.T.tmp; return wnAdd(picW(clean(r.T)), d); } if (r.imgs) return r.imgs.forEach((i) => wnAdd(imgW(i), d)); if (/^https?:\/\/\S+$/.test(uri)) return siteW(uri, d); tell(NOIMG());
}, true);
const winBtn = ibBtn(winIcon, 'Добавить окно: картинка, сайт или страница', () => winMenu(winBtn)); winBtn.id = 'winAdd'; winBtn.hidden = true; $('maxB').before(winBtn);
/* --- профиль: всё, что нужно раз в день, а не каждую минуту. Сами кнопки остаются в разметке скрытыми, их меню открываются отсюда --- */
const meB = ibBtn(ic('user'), 'Профиль: отзыв, скиллы, настройки', () => meMenu()); meB.id = 'meB'; meB.setAttribute('aria-haspopup', 'menu'); $('give').after(meB); for (const id of ['skillBtn', 'fbBtn']) if ($(id)) $(id).hidden = true;
function meMenu() { const go = (id) => () => setTimeout(() => $(id).click(), 0);
  menu(meB, [...(shBtn.offsetWidth ? [] : [{ icon: 'share', text: 'Поделиться', fn: () => setTimeout(shMenu, 0) }]), ...($('fbBtn') ? [{ icon: 'note', text: 'Написать отзыв', fn: go('fbBtn') }] : []), { icon: 'spark', text: 'Скиллы', key: S.skills.length ? String(S.skills.length) : '', fn: go('skillBtn') }, { icon: 'cfg', text: 'Настройки', fn: go('cfgBtn') }, null,
    { icon: 'hist', text: 'История версий', key: SV.lock || SV.fail ? 'Не сохранено' : 'Сохранено', fn: () => setTimeout(svMenu, 0) }, { icon: 'win', text: 'Добавить окно', fn: go('winAdd') }, { icon: 'panes', text: 'Расположение окон', fn: () => setTimeout(() => layMenu(meB), 0) }, { icon: 'rec', text: REC.on ? 'Остановить запись' : 'Записать экран', fn: go('recBtn') }, null,
    { icon: 'keys', text: 'Клавиши и тур', key: '?', fn: go('keysBtn') }]); }
addEventListener('keydown', (e) => { if (e.key === 'Escape' && WN.top && !mNode) { wnFull(); e.stopImmediatePropagation(); } }, true);
let wnRs = 0; addEventListener('resize', () => { cancelAnimationFrame(wnRs); wnRs = requestAnimationFrame(wnDraw); });
store('readonly', (s) => s.get('wins')).then((d) => { if (d?.list) { Object.assign(WN, d); WN.z = Math.max(1, ...WN.list.map((w) => w.z || 1)); } wnDraw(); if (d?.list?.length || d?.open || d?.tw || d?.th) { widths(); fit(); } }, () => wnDraw());
