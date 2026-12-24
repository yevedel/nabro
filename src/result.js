/* ===================== 0.17: вкладка с готовой страницей. Масштаб, клик по элементу, версии, отправка на артборд ===================== */
const PV = { z: 'fit', pick: true, n: -1, src: '', out: '', els: [], sc: [0, 0], ed: null, vh: 900 }, INL = new Set('A,B,STRONG,EM,I,SPAN,BR,SMALL,MARK,U,S,CODE,SUP,SUB,TIME,LABEL,ABBR'.split(','));
const VOID = new Set('area,base,br,col,embed,hr,img,input,link,meta,source,track,wbr'.split(',')), RAWT = new Set(['script', 'style', 'textarea', 'title', 'noscript']);
const pgView = el('div', { id: 'pgView' }), pgSz = el('div', { id: 'pgSz' }), pgPick = el('div', { id: 'pgPick', hidden: true }); pgPick.setAttribute('role', 'dialog'); pgPick.setAttribute('aria-label', 'Правка элемента');
$('pgFrame').before(pgView); pgSz.append($('pgFrame')); pgView.append(pgSz); $('page').append(pgPick);
// Скрипты в странице по-прежнему запрещены. Доступ к её разметке нужен редактору, чтобы понимать, по какому элементу кликнули.
$('pgFrame').setAttribute('sandbox', 'allow-same-origin');

/* --- разметка: где в исходном коде начинается и кончается каждый элемент --- */
function pgScan(h) {
  const out = [], st = []; let i = 0; const pop = (k, c, d) => { while (st.length > k) { const e = st.pop(); if (e.c == null) { e.c = c; e.d = st.length === k ? d : c; } } };
  while ((i = h.indexOf('<', i)) >= 0) {
    if (h.startsWith('<!--', i)) { const k = h.indexOf('-->', i + 4); if (k < 0) break; i = k + 3; continue; }
    const m = /^<(\/?)([a-zA-Z][\w:-]*)/.exec(h.slice(i, i + 60)); if (!m) { i++; continue; }
    let k = i + m[0].length, q = ''; for (; k < h.length; k++) { const c = h[k]; if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '>') break; } if (k >= h.length) break;
    const tag = m[2].toLowerCase(); k++;
    if (m[1]) { let s = st.length - 1; while (s >= 0 && st[s].tag !== tag) s--; if (s >= 0) pop(s, i, k); i = k; continue; }
    const top = st[st.length - 1]?.tag; if ((tag === 'li' && top === 'li') || (/^d[td]$/.test(tag) && /^d[td]$/.test(top || '')) || (top === 'p' && /^(p|div|section|ul|ol|h[1-6]|table|article|header|footer|figure|form|blockquote)$/.test(tag))) pop(st.length - 1, i, i);
    const e = { tag, a: i, b: k, c: null, d: null }; out.push(e); if (VOID.has(tag) || h[k - 2] === '/') { e.c = e.d = k; i = k; continue; }
    if (RAWT.has(tag)) { const z = h.toLowerCase().indexOf('</' + tag, k); if (z < 0) break; e.c = z; e.d = h.indexOf('>', z) + 1 || h.length; i = e.d; continue; } st.push(e); i = k;
  }
  pop(0, h.length, h.length); return out;
}
// vh считаем от обычного экрана, а не от высоты кадра: иначе при уменьшении первый экран раздувался бы на всю страницу
const pgFix = (h, vh) => h.replace(/(\d*\.?\d+)[sdl]?vh(?![\w-])/g, (m, n) => +(n * vh / 100).toFixed(2) + 'px');
function pgShow(h) {
  const vh = by(cur).m ? by(cur).h > 1000 ? 844 : by(cur).h : 900; if (h === PV.src && vh === PV.vh) return PV.out;
  PV.src = h; PV.vh = vh; PV.els = pgScan(h); let out = '', at = 0, body = !PV.els.some((e) => e.tag === 'body');
  PV.els.forEach((e, n) => { if (e.tag === 'body') body = true; if (!body || RAWT.has(e.tag)) return; const p = e.a + 1 + e.tag.length; out += h.slice(at, p) + ` data-nb="${n}"`; at = p; });
  return PV.out = pgHtml(pgFix(out + h.slice(at), vh));
}

/* --- масштаб --- */
const pgDoc = () => { try { return $('pgFrame').contentDocument; } catch { return null; } };
function pgZ() { const W = pgView.clientWidth, w = by(cur).w; return PV.z === 'flow' ? 1 : PV.z === 'fit' ? Math.min(1, W / w) : PV.z; }
function pgFit() {
  const W = pgView.clientWidth, H = pgView.clientHeight; if (!W || !H) return; const z = pgZ(), w = PV.z === 'flow' ? W : by(cur).w, f = $('pgFrame'), d = pgDoc(); let h = H / z;
  const full = d?.body ? Math.ceil(Math.max(d.body.getBoundingClientRect().height, d.documentElement.getBoundingClientRect().height)) : 0; if (full > 40 && full < h) h = full;
  f.style.width = w + 'px'; f.style.height = h + 'px'; f.style.transform = z === 1 ? '' : `scale(${z})`; pgSz.style.width = w * z + 'px'; pgSz.style.height = h * z + 'px'; zmN.textContent = PV.z === 'flow' ? 'Авто' : R(z * 100) + '%'; pgPlace();
}
function pgZoom(z, at) {
  const o = pgZ(), d = pgDoc(), v = pgView.getBoundingClientRect(), s = pgSz.getBoundingClientRect(), x = at?.x ?? v.x + v.width / 2, y = at?.y ?? v.y + v.height / 2, px = (x - s.x) / o, py = (y - s.y) / o + (d?.defaultView?.scrollY || 0);
  PV.z = typeof z === 'number' ? clamp(z, .1, 3) : z; pgFit(); const n = pgZ(), s2 = pgSz.getBoundingClientRect(); pgView.scrollLeft += s2.x + px * n - x; d?.defaultView?.scrollTo(0, py - (y - s2.y) / n); pgPlace();
}
const zm = el('div', { id: 'pgZoom' }), zmN = el('button', { id: 'pgZ', title: 'Масштаб страницы' }), zmB = (t, title, fn) => { const b = el('button', { textContent: t, title, onclick: fn }); b.setAttribute('aria-label', title); return b; };
zm.append(zmB('−', 'Уменьшить', () => pgZoom(pgZ() / 1.25)), zmN, zmB('+', 'Увеличить', () => pgZoom(pgZ() * 1.25))); zmN.setAttribute('aria-haspopup', 'menu'); $('pgHave').append(zm);
zmN.onclick = () => menu(zmN, [{ text: 'Вписать по ширине', fn: () => pgZoom('fit') }, ...[.25, .5, .75, 1, 1.5, 2].map((k) => ({ text: k * 100 + '%', fn: () => pgZoom(k) })), null, { text: 'Как в окне такой ширины', fn: () => pgZoom('flow') }], true);
new ResizeObserver(() => pgFit()).observe(pgView);
const pgWheel = (z, dy) => z * Math.exp(-clamp(dy, -60, 60) * .008);
pgView.addEventListener('wheel', (e) => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); pgZoom(pgWheel(pgZ(), e.deltaY), { x: e.clientX, y: e.clientY }); } }, { passive: false });

/* --- клик по элементу --- */
const pgAt = (n) => pgDoc()?.querySelector(`[data-nb="${n}"]`), pgInline = (e) => !!e && !/^(BODY|HTML|IMG|SVG|INPUT)$/i.test(e.tagName) && e.textContent.trim() && [...e.querySelectorAll('*')].every((c) => INL.has(c.tagName.toUpperCase()));
const PN = { h1: 'Заголовок', h2: 'Заголовок', h3: 'Подзаголовок', h4: 'Подзаголовок', p: 'Текст', a: 'Ссылка', button: 'Кнопка', img: 'Картинка', svg: 'Графика', section: 'Секция', header: 'Шапка', footer: 'Подвал', nav: 'Меню', ul: 'Список', ol: 'Список', li: 'Пункт списка', span: 'Текст', main: 'Вся страница', body: 'Вся страница', form: 'Форма', input: 'Поле', figure: 'Картинка' };
const pgPar = (e) => { let p = e?.parentElement; while (p && !p.hasAttribute('data-nb')) p = p.parentElement; return p; };
function pgSel(e, quiet) {
  const d = pgDoc(); if (!d) return; for (const q of d.querySelectorAll('[data-nbs]')) q.removeAttribute('data-nbs'); PV.n = e ? +e.getAttribute('data-nb') : -1; pgPick.hidden = !e; if (!e) return; e.setAttribute('data-nbs', '');
  const tag = e.tagName.toLowerCase(), up = pgPar(e), inp = el('input', { placeholder: 'Что поменять здесь?', autocomplete: 'off' }); inp.setAttribute('aria-label', 'Что поменять в этом элементе');
  const row = el('div', { className: 'pr' }, el('b', { textContent: PN[tag] || 'Блок' }), el('span', { className: 'sp' })); if (pgInline(e)) row.append(el('button', { className: 'tb', textContent: 'Править текст', title: 'Или двойной клик по тексту', onclick: () => pgEdit(e) }));
  if (up && !/^(BODY|HTML)$/.test(up.tagName)) row.append(ibBtn(svgI('M10 16V5M5 9.500l5-5 5 5'), 'Выделить блок целиком', () => pgSel(up)));
  row.append(ibBtn(ic('trash'), 'Удалить элемент', () => { const s = PV.els[PV.n]; if (!s) return; pgSel(null); pgSave(PV.src.slice(0, s.a) + PV.src.slice(s.d), 'удаление'); tell('Удалил. Cmd+Z вернёт.'); }), ibBtn(ic('x'), 'Закрыть', () => pgSel(null)));
  const f = el('form', {}, inp, el('button', { className: 'dark', textContent: 'Ок' })); f.onsubmit = (q) => { q.preventDefault(); const v = inp.value.trim(); if (v) pgWords(e, v); }; pgPick.textContent = ''; pgPick.append(row, f); pgPlace(); if (!quiet && matchMedia('(pointer:fine)').matches) inp.focus({ preventScroll: true });
}
function pgPlace() {
  if (pgPick.hidden) return; const e = pgAt(PV.n); if (!e) { pgPick.hidden = true; return; } const z = pgZ(), r = e.getBoundingClientRect(), s = pgSz.getBoundingClientRect(), p = $('page').getBoundingClientRect(), v = pgView.getBoundingClientRect(), w = pgPick.offsetWidth, h = pgPick.offsetHeight;
  const top = s.y + r.top * z, bot = s.y + r.bottom * z; let y = bot + 8; if (y + h > v.bottom - 6) y = top - h - 8 >= v.y ? top - h - 8 : v.bottom - h - 8; pgPick.style.left = clamp(s.x + r.left * z - p.x, 8, Math.max(8, p.width - w - 8)) + 'px'; pgPick.style.top = clamp(y, v.y + 4, Math.max(v.y + 4, v.bottom - h - 6)) - p.y + 'px';
}
function pgWords(e, v) {
  if (!aiOn()) { tell('Для правок словами нужен ключ Claude API.'); return openCfg('key'); } const s = PV.els[+e.getAttribute('data-nb')]; if (!s) return; const same = PV.els.slice(0, PV.n).filter((q) => q.tag === s.tag).length + 1, cut = PV.src.slice(s.a, s.d);
  e.setAttribute('data-nbw', ''); pgPick.hidden = true; tell('Claude правит выбранное место', true);
  askAs(v, `Правка собранной страницы. Дизайнер кликнул по элементу, это <${s.tag}> номер ${same} по порядку в HTML. Меняй через edit_page только его и CSS, который к нему относится, остальную страницу не трогай. Если правка в CSS задела бы другие элементы, поставь стиль прямо на этот. Его код сейчас:\n${cut.length > 6000 ? cut.slice(0, 6000) + '\n[дальше обрезано]' : cut}\n\nЧто сделать: ${v}`);
}
function pgEdit(e) {
  while (pgInline(pgPar(e)) && INL.has(e.tagName)) e = pgPar(e); if (!pgInline(e) || PV.ed) return; const d = pgDoc(), was = e.innerHTML; pgSel(e, true); pgPick.hidden = true; PV.ed = e; e.contentEditable = 'true'; e.focus(); const r = d.createRange(); r.selectNodeContents(e); const g = d.getSelection(); g.removeAllRanges(); g.addRange(r);
  const end = (ok) => { if (PV.ed !== e) return; PV.ed = null; e.removeAttribute('contenteditable'); d.getSelection().removeAllRanges(); const s = PV.els[+e.getAttribute('data-nb')]; if (!ok || e.innerHTML === was || !s) { if (!ok) e.innerHTML = was; return pgSel(e, true); } const c = e.cloneNode(true); for (const q of c.querySelectorAll('*')) for (const a of ['data-nb', 'data-nbs', 'data-nbh', 'data-nbw']) q.removeAttribute(a); pgSave(PV.src.slice(0, s.b) + c.innerHTML.replace(/&nbsp;/g, ' ').trim() + PV.src.slice(s.c), 'правка текста'); };
  e.onblur = () => end(true); e.onkeydown = (q) => { q.stopPropagation(); if (q.key === 'Escape') { q.preventDefault(); end(false); } else if (q.key === 'Enter') { q.preventDefault(); if (q.shiftKey) d.execCommand('insertLineBreak'); else end(true); } }; e.onpaste = (q) => { q.preventDefault(); d.execCommand('insertText', false, q.clipboardData.getData('text/plain')); };
}
$('pgFrame').addEventListener('load', () => {
  const d = pgDoc(); if (!d?.body) return; PV.ed = null; d.head.append(Object.assign(d.createElement('style'), { textContent: '[data-nbh]{outline:2px solid rgba(47,60,255,.55)!important;outline-offset:1px}[data-nbs]{outline:2px solid #2f3cff!important;outline-offset:2px}[contenteditable]{cursor:text;outline:2px solid #ff5a36!important;outline-offset:3px}[data-nbw]{outline:2px dashed #ff5a36!important;outline-offset:3px}' }));
  const near = (t) => t?.closest?.('[data-nb]'); let hv = null; const hov = (e) => { if (e === hv) return; hv?.removeAttribute('data-nbh'); hv = e; if (e && !/^(BODY|MAIN)$/.test(e.tagName)) e.setAttribute('data-nbh', ''); };
  d.addEventListener('mousemove', (e) => { if (PV.pick && !PV.ed && !PG.busy) hov(near(e.target)); }); d.documentElement.addEventListener('mouseleave', () => hov(null));
  d.addEventListener('pointerdown', () => { if (mNode) shut(); }); d.addEventListener('submit', (e) => e.preventDefault(), true);
  d.addEventListener('click', (e) => { const a = e.target.closest?.('a[href]'); if (a) { const h = a.getAttribute('href'); if (PV.pick || !h.startsWith('#')) e.preventDefault(); } if (!PV.pick || PG.busy || PV.ed?.contains(e.target)) return; e.preventDefault(); hov(null); const n = near(e.target); if (n) pgSel(/^BODY$/.test(n.tagName) ? null : n); }, true);
  d.addEventListener('dblclick', (e) => { if (PV.pick && !PG.busy && !PV.ed) { const n = near(e.target); if (n) pgEdit(n); } }, true);
  d.addEventListener('wheel', (e) => { if (!e.ctrlKey && !e.metaKey) { if (e.deltaX) pgView.scrollLeft += e.deltaX; return; } e.preventDefault(); const s = pgSz.getBoundingClientRect(), z = pgZ(); pgZoom(pgWheel(z, e.deltaY), { x: s.x + e.clientX * z, y: s.y + e.clientY * z }); }, { passive: false });
  d.addEventListener('keydown', (e) => { if (PV.ed) return; if (e.key === 'Escape') return pgSel(null); dispatchEvent(new KeyboardEvent('keydown', { key: e.key, code: e.code, ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey, altKey: e.altKey, bubbles: true, cancelable: true })); });
  d.defaultView.addEventListener('scroll', () => { if (!PG.busy) PV.sc = [cur, d.defaultView.scrollY]; pgPlace(); }, { passive: true });
  pgFit(); if (PG.busy) return; if (PV.sc[0] === cur) d.defaultView.scrollTo({ top: PV.sc[1], behavior: 'instant' }); const s = PV.n >= 0 && pgAt(PV.n); if (s && !pgPick.hidden) pgSel(s, true); else { PV.n = -1; pgPick.hidden = true; } d.fonts?.ready.then(() => pgFit());
});
pgView.addEventListener('scroll', () => pgPlace(), { passive: true });
pgPick.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') pgSel(null); });
const pgPk = el('button', { id: 'pgPk', className: 'ib', title: 'Править кликом: выбери элемент на странице', innerHTML: svgI('M4 3l12 6-5 1.500L8.500 16z'), onclick: () => { PV.pick = !PV.pick; pgPk.setAttribute('aria-pressed', PV.pick); if (!PV.pick) pgSel(null); } }); pgPk.setAttribute('aria-label', 'Править кликом'); pgPk.setAttribute('aria-pressed', 'true'); $('pgV').parentElement.after(pgPk);

/* --- версии. Текущая страница лежит в page, остальные в hist, у каждой своё время и подпись. Переключение ничего не стирает --- */
const VB = 'сборка', OUTR = ', собранная', pgBuild = (v) => v.why === VB || v.why === 'до пересборки';
function pgNext(q, h, why) {
  const now = Date.now(); if (why === 'правка текста' && q.pwhy === why && now - (q.pts || 0) < 120000) return { page: h, pts: now };
  const l = [...(q.hist || []), ...(q.page ? [{ h: q.page, ts: q.pts || now - 1, why: q.pwhy || VB }] : [])]; while (l.length > 14) { const k = l.findIndex((v) => !pgBuild(v)); l.splice(k < 0 ? 0 : k, 1); } return { page: h, pts: now, pwhy: why, hist: l };
}
function pgSave(h, why) { keep(); patch(new Set([cur]), (q) => pgNext(q, h, why)); pgDraw(); }
const pgList = (f) => [...(f.hist || []), ...(f.page ? [{ h: f.page, ts: f.pts || Date.now(), why: f.pwhy || VB, on: true }] : [])].sort((a, b) => a.ts - b.ts);
function pgGoto(v) { if (!v || v.on) return; keep(); pgSel(null); patch(new Set([cur]), (q) => ({ page: v.h, pts: v.ts, pwhy: v.why, hist: [...(q.hist || []).filter((x) => x.ts !== v.ts || x.h !== v.h), { h: q.page, ts: q.pts || Date.now(), why: q.pwhy || VB }] })); pgDraw(); }
const pgStep = (d) => { const l = pgList(by(cur)), k = l.findIndex((v) => v.on); pgGoto(l[k + d]); };
const pgVs = el('div', { id: 'pgVs' }), pgVer = el('button', { id: 'pgVer', title: 'Все версии страницы' }), vPrev = ibBtn(svgI('M12 5l-5 5 5 5'), 'Предыдущая версия', () => pgStep(-1)), vNext = ibBtn(svgI('M8 5l5 5-5 5'), 'Следующая версия', () => pgStep(1));
pgVer.setAttribute('aria-haspopup', 'menu'); pgVs.append(vPrev, pgVer, vNext); $('pgRe').before(pgVs);
pgVer.onclick = () => { const l = pgList(by(cur)), tm = (t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); menu(pgVer, l.map((v, k) => ({ text: (k + 1) + '. ' + v.why + ', ' + tm(v.ts), key: v.on ? '✓' : '', fn: () => pgGoto(v) })).reverse()); };
function pgSync() {
  const l = pgList(by(cur)), k = l.findIndex((v) => v.on); pgVs.hidden = PG.busy || l.length < 1; pgVer.textContent = 'Версия ' + (k + 1) + ' из ' + l.length; vPrev.disabled = k < 1; vNext.disabled = k >= l.length - 1; pgPk.disabled = pgSend.disabled = PG.busy; pgView.hidden = $('pgFrame').hidden; zm.hidden = pgView.hidden; if (pgView.hidden || PG.busy) pgPick.hidden = true; if (!pgView.hidden) pgFit();
}
function pageSync() { wnPages(); webFontsOn(); for (const f of frames()) for (const h of f.fonts || []) if (!document.querySelector(`link[href="${CSS.escape(h)}"]`)) document.head.append(el('link', { rel: 'stylesheet', href: h })); if (!$('page').hidden && !PG.busy && !$('pgHave').hidden && by(cur) && PV.src !== (by(cur).page || '')) pgDraw(); }

/* --- страница обратно на артборд: каждая секция отдельной группой, тексты живые --- */
function domCol(win) { const x = win.document.createElement('canvas').getContext('2d', { willReadFrequently: true }); return (c) => { if (!c || c === 'transparent') return null; x.clearRect(0, 0, 1, 1); x.fillStyle = '#000'; x.fillStyle = c; x.fillRect(0, 0, 1, 1); const [r, g, b, a] = x.getImageData(0, 0, 1, 1).data; return a < 8 ? null : { hex: '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join(''), op: +(a / 255).toFixed(2) }; }; }
function domParts(win, root, o, col) {
  const doc = win.document, cs = (e) => win.getComputedStyle(e), out = [], n1 = (v) => Math.round(v * 10) / 10, rel = (r) => ({ x: n1(r.x - o.x), y: n1(r.y - o.y), w: n1(r.width), h: n1(r.height) }), url = (c) => (c.backgroundImage.match(/url\((['"]?)(.*?)\1\)/) || [])[2];
  const svgSrc = (e, r) => { const c = e.cloneNode(true), a = [e, ...e.querySelectorAll('*')], b = [c, ...c.querySelectorAll('*')]; a.slice(0, 600).forEach((n, k) => { const s = cs(n); for (const p of ['fill', 'stroke', 'stroke-width', 'opacity', 'font-family', 'font-size', 'font-weight', 'text-anchor']) b[k].style.setProperty(p, s.getPropertyValue(p)); }); c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('width', r.width); c.setAttribute('height', r.height); return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c)); };
  const words = (node, s) => {
    const t0 = node.data, lines = [], g = doc.createRange(), fs = parseFloat(s.fontSize), re = /\S+/g; let m;
    while ((m = re.exec(t0)) && lines.length < 80) { g.setStart(node, m.index); g.setEnd(node, m.index + m[0].length); const r = g.getClientRects()[0]; if (!r?.width) continue; const l = lines[lines.length - 1]; if (l && Math.abs(l.y - r.y) < fs * .5) { l.s += ' ' + m[0]; l.r = Math.max(l.r, r.right); } else lines.push({ s: m[0], x: r.x, y: r.y, r: r.right, h: r.height }); }
    const c = col(s.color); if (!lines.length || !c) return; let t = lines.map((l) => l.s).join('\n'); if (s.textTransform === 'uppercase') t = t.toUpperCase(); else if (s.textTransform === 'lowercase') t = t.toLowerCase();
    const x = Math.min(...lines.map((l) => l.x)), w = Math.max(...lines.map((l) => l.r)) - x, last = lines[lines.length - 1], lh = lines.length > 1 ? (last.y - lines[0].y) / (lines.length - 1) / fs : 1.2;
    out.push({ t: 'text', x: n1(x - o.x), y: n1(lines[0].y - o.y + (lines[0].h - fs * 1.2) / 2), w: n1(w), h: n1(fs * lh * lines.length), text: t, fs: n1(fs), fw: +s.fontWeight || 400, ...(s.fontStyle === 'italic' ? { it: 1 } : {}), lh: +lh.toFixed(2), lw: lines.map((l) => +((l.r - l.x) / w).toFixed(3)), ff: s.fontFamily.split(',')[0].replace(/["'<>&]/g, '').trim(), fill: c.hex, op: c.op, al: s.textAlign === 'center' && lines.length > 1 ? 'c' : '' });
  };
  const walk = (e) => {
    if (out.length > 450) return; const s = cs(e); if (s.display === 'none' || +s.opacity < .05) return; const r = e.getBoundingClientRect(), T = e.tagName.toUpperCase(), vis = s.visibility !== 'hidden' && r.width > 1 && r.height > .5, rad = n1(Math.min(parseFloat(s.borderTopLeftRadius) || 0, r.width / 2, r.height / 2)), clip = r.width < 3 && r.height < 3;
    if (clip || /^(SCRIPT|STYLE|NOSCRIPT|IFRAME|TEMPLATE)$/.test(T)) return;
    if (vis && T === 'SVG') return out.push({ t: 'img', ...rel(r), src: svgSrc(e, r), fit: 'meet' }); if (T === 'IMG') { const src = e.currentSrc || e.src; if (vis && src) out.push({ t: 'img', ...rel(r), src, r: rad, fit: s.objectFit === 'contain' ? 'meet' : 'slice' }); return; }
    if (vis) {
      const c = col(s.backgroundColor), gr = s.backgroundImage.includes('gradient(') ? col((s.backgroundImage.match(/(?:rgba?|oklch|oklab|color|hsla?)\([^)]*\)/) || [])[0]) : null, f = c || gr, sides = ['Top', 'Right', 'Bottom', 'Left'].map((k) => ({ w: parseFloat(s['border' + k + 'Width']), c: col(s['border' + k + 'Color']) })), all = sides.every((b) => b.w && b.c), R1 = rel(r);
      if (f || all) out.push({ t: 'rect', ...R1, fill: f ? f.hex : 'none', op: f ? f.op : 1, r: rad, ...(all ? { st: sides[0].c.hex, sw: sides[0].w } : {}) });
      if (!all) sides.forEach((b, k) => { if (!b.w || !b.c) return; out.push({ t: 'rect', x: k === 1 ? n1(R1.x + R1.w - b.w) : R1.x, y: k === 2 ? n1(R1.y + R1.h - b.w) : R1.y, w: k % 2 ? b.w : R1.w, h: k % 2 ? R1.h : b.w, fill: b.c.hex, op: b.c.op }); });
      const u = url(s); if (u) out.push({ t: 'img', ...R1, src: u, r: rad, fit: 'slice' });
    }
    if (/^(INPUT|TEXTAREA)$/.test(T)) { const t = e.value || e.placeholder, fs = parseFloat(s.fontSize); if (vis && t && e.type !== 'password') out.push({ t: 'text', x: n1(r.x - o.x + parseFloat(s.paddingLeft)), y: n1(r.y - o.y + (r.height - fs * 1.2) / 2), w: n1(r.width), h: n1(fs * 1.2), text: t.slice(0, 200), fs, fw: 400, fill: col(s.color)?.hex || '#8a9193' }); return; }
    for (const n of e.childNodes) if (n.nodeType === 1) walk(n); else if (n.nodeType === 3 && vis && n.data.trim()) words(n, s);
  };
  walk(root); return out;
}
function domSecs(win) {
  const doc = win.document, H = doc.documentElement.scrollHeight, ok = (e) => { const r = e.getBoundingClientRect(), s = win.getComputedStyle(e); return r.height > 6 && r.width > 6 && s.display !== 'none' && !/^(SCRIPT|STYLE|LINK|TEMPLATE|SVG)$/i.test(e.tagName); }, open = (l, d) => l.flatMap((e) => { const k = [...e.children].filter(ok), tx = [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()); return d < 5 && !tx && k.length && (e.tagName === 'MAIN' || (e.getBoundingClientRect().height > H * .6 && !/^(SECTION|HEADER|FOOTER|NAV)$/.test(e.tagName))) ? open(k, d + 1) : [e]; });
  return open([...doc.body.children].filter(ok), 0).map((e) => ({ e, bg: null, name: (e.getAttribute('aria-label') || e.querySelector('h1,h2,h3')?.textContent || PN[e.tagName.toLowerCase()] || e.id || 'Блок').replace(/\s+/g, ' ').trim().slice(0, 40) }));
}
async function sendToBoard() {
  const f = by(cur), src = f.page; if (!src || PG.busy) return; tell('Раскладываю страницу на артборд', true); pgSel(null);
  const fr = el('iframe', { title: '' }); fr.setAttribute('sandbox', 'allow-same-origin'); fr.setAttribute('aria-hidden', 'true'); fr.style.cssText = `position:fixed;left:-99999px;top:0;width:${f.w}px;height:900px;border:0;visibility:hidden`;
  try {
    // Без движения: блоки, которые появляются при прокрутке, иначе остались бы прозрачными.
    await new Promise((y) => { fr.onload = y; fr.srcdoc = pgHtml(pgFix(src, f.m ? 844 : 900)).replace(/<\/head>|(?=<body)|$/i, (m) => '<style>*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}</style>' + m); document.body.append(fr); setTimeout(y, 6000); });
    const win = fr.contentWindow, doc = win.document; await Promise.race([doc.fonts.ready, new Promise((y) => setTimeout(y, 2500))]); const H = Math.ceil(Math.max(doc.body.getBoundingClientRect().bottom, doc.documentElement.scrollHeight)); fr.style.height = H + 'px'; await new Promise((y) => setTimeout(y, 60));
    const col = domCol(win), bg = col(win.getComputedStyle(doc.body).backgroundColor) || col(win.getComputedStyle(doc.documentElement).backgroundColor), secs = domSecs(win), x = Math.max(...frames().map((q) => q.x + q.w)) + 120, add2 = []; let tx = 0;
    const nf = { t: 'frame', id: nid++, x, y: 0, w: f.w, h: H, fill: bg?.hex || '#ffffff', name: f.name.split(OUTR)[0] + OUTR, ...(f.m ? { m: 1 } : {}), page: src, pts: f.pts || Date.now(), pwhy: f.pwhy || VB, fonts: [...doc.querySelectorAll('link[href*="fonts.googleapis.com/css"]')].map((l) => l.href) };
    for (let n = 2, b = nf.name; frames().some((q) => q.name === nf.name); n++) nf.name = b + ' ' + n;
    for (const s of secs) { const p = domParts(win, s.e, { x: 0, y: 0 }, col); if (!p.length) continue; const g = nid++; for (const q of p) { if (q.t === 'text') tx++; add2.push({ ...q, id: nid++, gid: g, lm: s.name, pg: 1, x: n1b(x + q.x), y: q.y }); } }
    if (!add2.length) throw new Error('empty'); keep(); cur = nf.id; sel = new Set(); set({ items: [...S.items, nf, ...add2] }); $('vS').click(); fit(nf.id); $('say').hidden = true; tell(`Готово: новый артборд «${nf.name}». Секций: ${new Set(add2.map((q) => q.gid)).size}, текстов: ${tx}. Прежний артборд не тронут.`);
  } catch (x) { console.warn(x); $('say').hidden = true; tell('Не получилось разложить страницу на артборд.'); } finally { fr.remove(); }
}
const n1b = (v) => Math.round(v * 10) / 10, pgSend = el('button', { id: 'pgSend', className: 'dark', textContent: 'На артборд', title: 'Положить эту страницу новым артбордом рядом со старым', onclick: () => sendToBoard() }); $('pgBar').append(pgSend);
sideSync.on = true; sideSync();
