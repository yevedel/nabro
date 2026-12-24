{
'use strict';
const $ = (i) => document.getElementById(i), NS = 'http://www.w3.org/2000/svg';
const el = (t, p = {}, ...k) => { const n = Object.assign(document.createElement(t), p); for (const c of k) n.append(c); return n; };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), R = Math.round;
const star = (n, r) => Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI * i / n - Math.PI / 2, q = i % 2 ? r : .5; return [.5 + q * Math.cos(a), .5 + q * Math.sin(a)]; });
const P = {
  move: 'M4 3l12.5 6-5.3 1.8L9 16.500z', slot: 'M3 4h14v12H3zM3 4l14 12M17 4L3 16', rect: 'M4 4h12v12H4z', ellipse: 'M10 3.500a6.500 6.500 0 1 0 0 13 6.500 6.500 0 1 0 0-13',
  line: 'M4 16L16 4', arrow: 'M4 16L16 4M9 4h7v7', poly: 'M10 3.500l7.500 13h-15z', star: 'M10 3l2.100 4.700 5.100.5-3.900 3.400 1.200 5-4.500-2.700-4.500 2.700 1.200-5-3.900-3.400 5.100-.5z',
  img: 'M3 4h14v12H3zM3 13.500l4-4 4 4 2.500-2.500 3.500 3.500M13 7.500h.01', pen: 'M13.500 3.500l3 3L7 16l-4 1 1-4z', text: 'M4 6V4h12v2M10 4v12M8 16h4',
  mic: 'M10 2.500a2.500 2.500 0 0 0-2.500 2.500v5a2.500 2.500 0 0 0 5 0V5A2.500 2.500 0 0 0 10 2.500zM4.500 9.500a5.500 5.500 0 0 0 11 0M10 15v3', chat: 'M3 4h14v9.500H9L5.500 17v-3.500H3z',
  plus: 'M10 4v12M4 10h12', x: 'M5 5l10 10M15 5L5 15', caret: 'M5 8l5 5 5-5', trash: 'M4 6h12M8 6V4h4v2M5.500 6l.8 10.500h7.400L14.500 6', dup: 'M7 7h9.500v9.500H7zM13 7V3.500H3.500V13H7',
  crop: 'M6 2v12h12M2 6h12v12', tab: 'M2.500 5h15v11h-15zM2.500 8.500h15M8 5v3.500', link: 'M8.500 11.500l3-3M7 9L5 11a3 3 0 0 0 4 4l2-2M13 11l2-2a3 3 0 0 0-4-4L9 7', phone: 'M6 2.500h8v15H6zM9 15h2', out: 'M11 3.500h5.500V9M16.500 3.500L9 11M8 4H3.500v12.500H16V12', wand: 'M4 16l8-8M13 3v3M11.500 4.500h3M16 8v2M15 9h2M7 4v2M6 5h2'
};
const ic = (n) => `<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const GRIP = '<svg viewBox="0 0 10 16" aria-hidden="true"><circle cx="2" cy="3" r="1.500"/><circle cx="8" cy="3" r="1.500"/><circle cx="2" cy="8" r="1.500"/><circle cx="8" cy="8" r="1.500"/><circle cx="2" cy="13" r="1.500"/><circle cx="8" cy="13" r="1.500"/></svg>';
const FONT = 'Onest, system-ui, sans-serif';
const NAMES = { slot: 'Блок', rect: 'Прямоугольник', ellipse: 'Круг', line: 'Линия', arrow: 'Стрелка', poly: 'Треугольник', star: 'Звезда', pen: 'Карандаш', text: 'Текст', img: 'Картинка', fig: 'Блок из Figma' };
const KEYS = { move: 'V', slot: 'F', rect: 'R', ellipse: 'O', line: 'L', arrow: '⇧L', pen: 'P', text: 'T' };
const TAGS = ['Композиция', 'Шрифт', 'Цвет', 'Настроение'], TAKE = { 'Композиция': 'композицию', 'Шрифт': 'шрифт', 'Цвет': 'цвет', 'Настроение': 'настроение' };
const SITES = [['Contra', 'https://contra.com'], ['Cosmos', 'https://www.cosmos.so'], ['Dribbble', 'https://dribbble.com'], ['Pinterest', 'https://www.pinterest.com'], ['Mobbin', 'https://mobbin.com'], ['Behance', 'https://www.behance.net']];
const PANEL = location.search.includes('panel'), ME = Math.random().toString(36).slice(2), bus = new BroadcastChannel('nabrosok');

/* состояние */
let S = { items: [{ id: 1, t: 'frame', x: 0, y: 0, w: 1440, h: 2200, name: 'About 1' }], notes: [], skills: [] };
let nid = 2, cur = 1, sel = new Set(), tool = 'move', shape = 'rect', view = { x: 0, y: 0, z: .5 }, undoS = [], redoS = [], guides = [], marq = null, live = null, space = false;
let pen = { c: '#16181a', w: 4, fix: true }, split = .68, swapped = false, editing = null, tray = [], filter = '';
const by = (id) => S.items.find((i) => i.id === id), selItems = () => S.items.filter((i) => sel.has(i.id));
const keep = () => { undoS.push(S); if (undoS.length > 80) undoS.shift(); redoS = []; };
const set = (p) => { S = { ...S, ...p }; draw(); save(); };
const patch = (ids, f) => set({ items: S.items.map((i) => (ids.has(i.id) ? { ...i, ...f(i) } : i)) });
const back = (a, b) => { if (!a.length) return; b.push(S); S = a.pop(); sel = new Set([...sel].filter(by)); if (!by(cur)) cur = S.items.find((i) => i.t === 'frame').id; draw(); save(); };

/* отрисовка */
const world = $('world'), ui = $('ui'), stage = $('stage'), nodes = new Map();
const pathOf = (i) => {
  const p = i.pts.map(([x, y]) => [x * i.w, y * i.h]), f = (n) => n.toFixed(1);
  if (p.length < 3) return 'M' + p.map((q) => q.map(f).join(' ')).join('L');
  let d = 'M' + p[0].map(f).join(' ');
  for (let k = 1; k < p.length - 1; k++) d += `Q${f(p[k][0])} ${f(p[k][1])} ${f((p[k][0] + p[k + 1][0]) / 2)} ${f((p[k][1] + p[k + 1][1]) / 2)}`;
  return d + 'L' + p[p.length - 1].map(f).join(' ');
};
const fam = (i) => (i.ff ? `'${i.ff}', ` : '') + FONT, wt = (i) => i.fw || (i.fs >= 40 ? 700 : 400);
const inner = (i) => {
  const { w, h } = i, fill = i.fill || '#c9cfd0';
  if (i.t === 'frame') return `<rect width="${w}" height="${h}" fill="${i.fill || '#ffffff'}"/>`;
  if (i.t === 'rect') return `<rect width="${w}" height="${h}" fill="${fill}"${i.op != null && i.op < 1 ? ` fill-opacity="${i.op}"` : ''}${i.r ? ` rx="${Math.min(i.r, w / 2, h / 2)}"` : ''}${i.st ? ` stroke="${i.st}" stroke-width="${i.sw}"` : ''}/>`;
  if (i.t === 'ellipse') return `<ellipse cx="${w / 2}" cy="${h / 2}" rx="${w / 2}" ry="${h / 2}" fill="${fill}"/>`;
  if (i.t === 'poly' || i.t === 'star') return `<polygon points="${(i.t === 'poly' ? [[.5, 0], [1, 1], [0, 1]] : star(5, .2)).map((p) => (p[0] * w).toFixed(1) + ',' + (p[1] * h).toFixed(1)).join(' ')}" fill="${fill}"/>`;
  if (i.t === 'line' || i.t === 'arrow' || i.t === 'pen') {
    const d = pathOf(i), c = i.fill || '#16181a'; let head = '';
    if (i.t === 'arrow') { const [a, b] = i.pts.map((p) => [p[0] * w, p[1] * h]), g = Math.atan2(b[1] - a[1], b[0] - a[0]), l = 8 + i.sw * 3; head = `M${b[0] - l * Math.cos(g - .5)} ${b[1] - l * Math.sin(g - .5)}L${b[0]} ${b[1]}L${b[0] - l * Math.cos(g + .5)} ${b[1] - l * Math.sin(g + .5)}`; }
    return `<path d="${d}${head}" fill="none" stroke="transparent" stroke-width="${i.sw + 14}"/><path d="${d}${head}" fill="none" stroke="${c}" stroke-width="${i.sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  if (i.t === 'text') { const lh = i.lh || 1.2, X = i.al === 'c' ? w / 2 : 0; return `<rect width="${w}" height="${h}" fill="transparent"/><text font-family="${esc(fam(i))}" font-size="${i.fs}" font-weight="${wt(i)}" fill="${i.fill || '#16181a'}"${i.op != null && i.op < 1 ? ` fill-opacity="${i.op}"` : ''}${X ? ' text-anchor="middle"' : ''}>${i.text.split('\n').map((l, k) => `<tspan x="${X}" y="${(i.fs * (.95 + k * lh)).toFixed(1)}"${i.lw?.[k] && l.length > 1 ? ` textLength="${(i.lw[k] * w).toFixed(1)}" lengthAdjust="spacingAndGlyphs"` : ""}>${esc(l) || ' '}</tspan>`).join('')}</text>`; }
  if (i.t === 'slot') { const fs = clamp(Math.min(w / 14, h / 4), 12, 28); return `<rect width="${w}" height="${h}" fill="${i.fill || '#f1f3f3'}" stroke="#8a9193" stroke-width="2" stroke-dasharray="10 8"/><text x="${w / 2}" y="${h / 2 + fs * .35}" text-anchor="middle" font-family="${FONT}" font-size="${fs}" fill="#565d5f">${esc(i.text || 'Брось сюда референс')}</text>`; }
  if (i.t === 'fig') return `<rect width="${w}" height="${h}" fill="transparent"/><svg width="${w}" height="${h}" viewBox="0 0 ${i.vw} ${i.vh}" preserveAspectRatio="none" overflow="visible">${i.svg}</svg>`;
  if (i.t === 'img') return `<image href="${esc(i.src)}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid ${i.fit || 'slice'}"${i.r ? ` style="clip-path:inset(0 round ${i.r}px)"` : ''}/>`;
  return '';
};
const same = (a, b) => { const k = Object.keys(a); return k.length === Object.keys(b).length && k.every((n) => n === 'x' || n === 'y' || a[n] === b[n]); };
const bbox = (l) => { const x = Math.min(...l.map((i) => i.x)), y = Math.min(...l.map((i) => i.y)); return { x, y, w: Math.max(...l.map((i) => i.x + i.w)) - x, h: Math.max(...l.map((i) => i.y + i.h)) - y }; };
const frames = () => S.items.filter((i) => i.t === 'frame');
const inside = (i, f) => { const x = i.x + i.w / 2, y = i.y + i.h / 2; return i.t !== 'frame' && x >= f.x && x <= f.x + f.w && y >= f.y && y <= f.y + f.h; };
const kids = (f) => S.items.filter((i) => inside(i, f));
/* стрелка между экранами держится за их края */
function relink() {
  let ch = false; const items = S.items.map((i) => {
    if (!i.a) return i; const a = by(i.a), b = by(i.b); if (!a || !b) { ch = true; return null; }
    const right = b.x >= a.x + a.w, left = b.x + b.w <= a.x, down = b.y > a.y, cx = (f) => f.x + f.w / 2, cy = (f) => f.y + Math.min(f.h, 844) / 2;
    const p = right ? [a.x + a.w + 6, cy(a)] : left ? [a.x - 6, cy(a)] : [cx(a), down ? a.y + a.h + 6 : a.y - 6], q = right ? [b.x - 6, cy(b)] : left ? [b.x + b.w + 6, cy(b)] : [cx(b), down ? b.y - 6 : b.y + b.h + 6];
    const n = { x: Math.min(p[0], q[0]), y: Math.min(p[1], q[1]), w: Math.abs(p[0] - q[0]), h: Math.abs(p[1] - q[1]) }; if (n.x === i.x && n.y === i.y && n.w === i.w && n.h === i.h) return i;
    ch = true; return { ...i, ...n, pts: [[p[0] > q[0] ? 1 : 0, p[1] > q[1] ? 1 : 0], [p[0] > q[0] ? 0 : 1, p[1] > q[1] ? 0 : 1]] };
  }); if (ch) S = { ...S, items: items.filter(Boolean) };
}
function draw() {
  relink();
  const list = [...frames(), ...S.items.filter((i) => i.t !== 'frame')], live2 = new Set();
  let prev = null;
  for (const i of list) {
    live2.add(i.id);
    let r = nodes.get(i.id);
    if (!r) { r = { g: document.createElementNS(NS, 'g') }; r.g.dataset.id = i.id; nodes.set(i.id, r); }
    if (!r.i || !same(r.i, i)) r.g.innerHTML = inner(i);
    if (!r.i || r.i.x !== i.x || r.i.y !== i.y) r.g.setAttribute('transform', `translate(${i.x} ${i.y})`);
    r.i = i;
    const want = prev ? prev.nextSibling : world.firstChild;
    if (want !== r.g) world.insertBefore(r.g, want);
    prev = r.g;
  }
  for (const [id, r] of nodes) if (!live2.has(id)) { r.g.remove(); nodes.delete(id); }
  over();
  if (!$('md').hidden) $('md').textContent = brief();
}
const scr = (x, y) => [x * view.z + view.x, y * view.z + view.y];
function over() {
  world.setAttribute('transform', `translate(${view.x} ${view.y}) scale(${view.z})`);
  const f = by(cur) || frames()[0]; cur = f.id;
  $('frameName').textContent = f.name; $('vM').textContent = (f.m ? 'app' : slug(f.name)) + '.md';
  let o = '';
  for (const i of frames()) { const [x, y] = scr(i.x, i.y); o += `<text class="fl${sel.has(i.id) ? ' on' : ''}" data-frame="${i.id}" x="${x}" y="${y - 9}">${esc(i.name)}</text>`; }
  const l = selItems();
  if (l.length) {
    const bx = (b, w) => { const [x, y] = scr(b.x, b.y); return `<rect x="${x}" y="${y}" width="${b.w * view.z}" height="${b.h * view.z}" fill="none" stroke="#2f3cff" stroke-width="${w}"/>`; };
    if (l.length > 1) o += l.map((i) => bx(i, 1)).join('');
    const b = bbox(l), [x, y] = scr(b.x, b.y), w = b.w * view.z, h = b.h * view.z;
    o += bx(b, 1.5);
    const c = { nw: [0, 0], n: [.5, 0], ne: [1, 0], e: [1, .5], se: [1, 1], s: [.5, 1], sw: [0, 1], w: [0, .5] };
    if (!editing) for (const k in c) if (k.length === 2 || (l[0].t !== 'text' && (k === 'n' || k === 's' ? w : h) > 40)) o += `<rect class="h" data-h="${k}" x="${x + c[k][0] * w - 5}" y="${y + c[k][1] * h - 5}" width="10" height="10" rx="2" style="cursor:${{ nw: 'nwse', se: 'nwse', ne: 'nesw', sw: 'nesw', n: 'ns', s: 'ns', e: 'ew', w: 'ew' }[k]}-resize"/>`;
  }
  for (const g of guides) { const [x, y] = scr(g.x ?? 0, g.y ?? 0); o += g.x != null ? `<path d="M${x} 0V4000" stroke="#ff2d78"/>` : `<path d="M0 ${y}H6000" stroke="#ff2d78"/>`; }
  if (marq) { const [x, y] = scr(marq.x, marq.y); o += `<rect x="${x}" y="${y}" width="${marq.w * view.z}" height="${marq.h * view.z}" fill="rgba(47,60,255,.1)" stroke="#2f3cff"/>`; }
  if (live) { const [x, y] = scr(live.x, live.y); o += `<g transform="translate(${x} ${y}) scale(${view.z})">${inner(live)}</g>`; }
  ui.innerHTML = o;
  ctx(l);
}
function fit(id) {
  const f = by(id || cur), r = stage.getBoundingClientRect(); if (!r.width) return;
  const z = clamp(f.m ? Math.min((r.width - 72) / f.w, (r.height - 130) / 844) : (r.width - (PANEL ? 24 : 72)) / f.w, .05, 1); view = { z, x: (r.width - f.w * z) / 2 - f.x * z, y: 40 - f.y * z }; over();
}
const zoom = (k, x, y) => { const z = clamp(view.z * k, .05, 8), q = z / view.z; view = { z, x: x - (x - view.x) * q, y: y - (y - view.y) * q }; over(); };

/* панель над выделением */
const ctxB = $('ctx');
function ctx(l) {
  const show = l.length && !drag && !editing && tool === 'move' && !(l.length === 1 && l[0].t === 'frame');
  ctxB.hidden = !show; if (!show) return;
  const one = l.length === 1 ? l[0] : null, key = l.map((i) => i.id + (i.fill || '') + (i.gid || '') + (i.tags || '')).join();
  if (ctxB.dataset.k !== key) {
    ctxB.dataset.k = key; ctxB.textContent = '';
    const b = (html, title, fn) => { const n = el('button', { innerHTML: html, title, onclick: fn }); n.setAttribute('aria-label', title); ctxB.append(n); };
    const figs = l.every((i) => i.t === 'fig'), refs = l.filter((i) => i.from || i.t === 'img'), solo = l.every((i) => i.bk && i.bk === l[0].bk);
    if (figs) b(l.length > 1 ? 'Придумать заново' : 'Придумать заново', 'Освободить место под новую идею', () => { keep(); patch(new Set(sel), (i) => ({ t: 'slot', text: i.name || '', was: i.text || '', svg: undefined, vw: undefined, vh: undefined, name: '' })); });
    if (!solo && !figs && l.some((i) => i.t !== 'img')) {
      const c = (l.find((i) => i.t !== 'img') || {}).fill || '#c9cfd0', inp = el('input', { type: 'color', value: c }); inp.setAttribute('aria-label', 'Цвет');
      const s = el('span', { className: 'sw' }); s.style.background = c; let first = true;
      inp.oninput = () => { if (first) { keep(); first = false; } const ids = new Set(sel); S = { ...S, items: S.items.map((i) => (ids.has(i.id) && i.t !== 'img' ? { ...i, fill: inp.value } : i)) }; s.style.background = inp.value; ctxB.dataset.k = selItems().map((i) => i.id + (i.fill || '') + (i.gid || '') + (i.tags || '')).join(); draw(); save(); };
      inp.onchange = () => { first = true; };
      ctxB.append(el('label', { className: 'col', title: 'Цвет' }, s, inp));
    }
    if (one && one.t === 'img') {
      b('Вырезать фон', 'Вырезать фон', () => cutBg(one.id));
    }
    if (refs.length === l.length) { const t = refs[0].tags || []; b(t.length ? esc(t.join(', ')) : 'Что взять?', 'Что взять из референса', () => tagMenu(ctxB.querySelector('[data-tg]'), () => (by(refs[0].id) || {}).tags || [], (v) => { keep(); patch(new Set(sel), () => ({ tags: v })); })); ctxB.lastChild.dataset.tg = 1; }
    if (l.length > 1) b(one || l.every((i) => i.gid && i.gid === l[0].gid) ? 'Разгруппировать' : 'Группа', 'Группа (Cmd+G)', group);
    b(ic('chat'), 'Заметка к блоку', () => openChat(true));
    b(ic('dup'), 'Дублировать (Cmd+D)', dup);
    b(ic('trash'), 'Удалить', del);
  }
  const bb = bbox(l), [x, y] = scr(bb.x, bb.y), W = stage.clientWidth, w = ctxB.offsetWidth;
  ctxB.style.left = clamp(x + bb.w * view.z / 2 - w / 2, 8, Math.max(8, W - w - 8)) + 'px';
  ctxB.style.top = (y > 54 ? y - 50 : Math.min(y + bb.h * view.z + 12, stage.clientHeight - 130)) + 'px';
}

/* действия */
const expand = (ids) => { const g = new Set(S.items.filter((i) => ids.has(i.id) && i.gid).map((i) => i.gid)); return new Set(S.items.filter((i) => ids.has(i.id) || (i.gid && g.has(i.gid))).map((i) => i.id)); };
const grow = () => { const ch = new Map(); for (const f of frames()) { if (f.m) continue; const m = Math.max(0, ...S.items.filter((i) => i.t !== 'frame' && i.x + i.w / 2 > f.x && i.x + i.w / 2 < f.x + f.w && i.y < f.y + f.h && i.y >= f.y).map((i) => i.y + i.h)); if (m > f.y + f.h) ch.set(f.id, R(m - f.y + 80)); } if (ch.size) S = { ...S, items: S.items.map((i) => (ch.has(i.id) ? { ...i, h: ch.get(i.id) } : i)) }; };
function add(o, quiet) { if (!quiet) keep(); const i = { id: nid++, ...o }; S = { ...S, items: [...S.items, i] }; grow(); sel = new Set([i.id]); draw(); save(); return i; }
function del() { if (!sel.size) return; let ids = new Set(sel); if (frames().every((f) => ids.has(f.id))) ids.delete(cur); for (const f of frames()) if (ids.has(f.id)) kids(f).forEach((k) => ids.add(k.id)); keep(); sel = new Set(); set({ items: S.items.filter((i) => !ids.has(i.id)) }); }
function copy(list, dx, dy) { const g = {}, k = {}; return list.map((i) => ({ ...i, id: nid++, ...(i.bk ? { bk: k[i.bk] = k[i.bk] || nid++ } : {}), x: i.x + dx, y: i.y + dy, ...(i.gid ? { gid: g[i.gid] = g[i.gid] || nid++ } : {}) })); }
function dup() { const l = selItems(); if (!l.length) return; if (l[0].t === 'frame') return dupFrame(l[0]); keep(); const c = copy(l, 20, 20); sel = new Set(c.map((i) => i.id)); set({ items: [...S.items, ...c] }); }
const nextName = (m) => { const n = frames().filter((f) => !!f.m === !!m).map((f) => +(f.name.match(/\d+$/) || [0])[0]), w = m ? 'Экран ' : (frames().find((f) => !f.m)?.name || 'About').replace(/\s*\d+$/, '') + ' '; return w + (Math.max(0, ...n) + 1); };
function newFrame(m) { keep(); const x = Math.max(...frames().map((q) => q.x + q.w)) + 120, f = { id: nid++, t: 'frame', x, y: 0, w: m ? 390 : 1440, h: m ? 844 : 2200, name: nextName(m), ...(m ? { m: 1 } : {}) }; cur = f.id; sel = new Set(); set({ items: [...S.items, f] }); fit(); }
function dupFrame(f, empty) { keep(); const x = Math.max(...frames().map((q) => q.x + q.w)) + 120, nf = { ...f, fid: undefined, id: nid++, x, y: 0, name: nextName(f.m), ...(empty && !f.m ? { h: 2200 } : {}) }, c = empty ? [] : copy(kids(f), x - f.x, -f.y); cur = nf.id; sel = new Set(); set({ items: [...S.items, nf, ...c] }); fit(); }
function group() { const l = selItems(); if (l.length < 2) return; keep(); const un = l[0].gid && l.every((i) => i.gid === l[0].gid), g = un ? 0 : nid++; patch(new Set(sel), () => ({ gid: g })); }
function order(d) { const l = selItems(); if (!l.length) return; keep(); const r = S.items.filter((i) => !sel.has(i.id)); set({ items: d > 0 ? [...r, ...l] : [...l, ...r] }); }
function setTool(t) { tool = t; if (!['move', 'slot', 'pen', 'text'].includes(t)) shape = t; if (t !== 'move') sel = new Set(); bar(); over(); }
const slug = (s) => s.toLowerCase().trim().replace(/[^a-zа-яё0-9]+/gi, '-').replace(/^-|-$/g, '') || 'about';

/* нижняя панель */
function bar() {
  const b = $('bar'); b.textContent = '';
  const t = (id, title) => { const n = el('button', { className: 't', innerHTML: ic(id), title: title + (KEYS[id] ? ' (' + KEYS[id] + ')' : ''), onclick: () => setTool(id) }); n.setAttribute('aria-label', title); n.setAttribute('aria-pressed', tool === id); n.dataset.tool = id; b.append(n); };
  t('move', 'Выбрать'); t('slot', 'Блок под референс'); t(shape, NAMES[shape]);
  const c = el('button', { className: 'c', innerHTML: ic('caret'), title: 'Другие фигуры', id: 'shapes', onclick: () => menu(c, ['rect', 'line', 'arrow', 'ellipse', 'poly', 'star'].map((k) => ({ icon: k, text: NAMES[k], key: KEYS[k], fn: () => setTool(k) })).concat({ icon: 'img', text: 'Картинка с компьютера', fn: () => pickImg(null) }), true) });
  c.setAttribute('aria-label', 'Другие фигуры'); b.append(c);
  t('pen', 'Карандаш'); t('text', 'Текст'); b.append(el('i'));
  const m = el('button', { id: 'mic', innerHTML: ic('mic'), title: 'Надиктовать (M)', onclick: mic }); m.setAttribute('aria-label', 'Надиктовать'); m.classList.toggle('on', !!rec); b.append(m);
  const h = el('button', { className: 't', innerHTML: ic('chat'), title: 'Написать', id: 'chatBtn', onclick: () => ($('chat').hidden ? openChat() : closeChat()) }); h.setAttribute('aria-label', 'Написать'); b.append(h);
  const p = $('penopt'); p.hidden = tool !== 'pen'; p.textContent = '';
  if (tool === 'pen') {
    for (const k of ['#16181a', '#ff5a36', '#2f3cff', '#ffffff']) { const s = el('span', { className: 'sw' }); s.style.background = k; const n = el('button', { title: 'Цвет', onclick: () => { pen.c = k; bar(); } }, s); n.setAttribute('aria-label', 'Цвет ' + k); n.setAttribute('aria-pressed', pen.c === k); p.append(n); }
    for (const w of [2, 4, 10]) { const s = el('span'); s.style.cssText = `width:16px;height:${Math.max(2, w * .7)}px;border-radius:5px;background:#fff`; const n = el('button', { title: 'Толщина ' + w, onclick: () => { pen.w = w; bar(); } }, s); n.setAttribute('aria-label', 'Толщина ' + w); n.setAttribute('aria-pressed', pen.w === w); p.append(n); }
    const n = el('button', { innerHTML: ic('wand') + 'Выравнивать', title: 'Нарисованный от руки прямоугольник станет блоком, круг кругом, линия линией', onclick: () => { pen.fix = !pen.fix; bar(); } }); n.setAttribute('aria-pressed', pen.fix); p.append(n);
  }
  stage.style.cursor = space ? 'grab' : tool === 'move' ? 'default' : tool === 'text' ? 'text' : 'crosshair';
}

/* меню */
let mNode = null, mFrom = null;
const shut = () => { if (mNode) { mNode.remove(); mNode = null; mFrom.setAttribute('aria-expanded', 'false'); } };
function menu(from, items, up) {
  const was = mFrom === from && mNode; shut(); if (was) return;
  mFrom = from; from.setAttribute('aria-expanded', 'true'); mNode = el('div', { className: 'menu' });
  for (const i of items) {
    if (!i) { mNode.append(el('hr')); continue; }
    if (i.cap) { mNode.append(el('div', { className: 'cap', textContent: i.cap })); continue; }
    if (i.input) { const n = el('input', { placeholder: i.input, value: i.value || '' }); n.setAttribute('aria-label', i.input); n.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter' && n.value.trim()) { shut(); i.fn(n.value.trim()); } if (e.key === 'Escape') shut(); }; mNode.append(n); continue; }
    const b = el('button', { onclick: () => { shut(); i.fn(); } }); if (i.icon) b.innerHTML = ic(i.icon); b.append(el('span', { textContent: i.text })); if (i.key) b.append(el('kbd', { textContent: i.key }));
    if (i.x) { const x = el('button', { innerHTML: ic(i.xi || 'x'), title: i.xt, onclick: () => { shut(); i.x(); } }); x.setAttribute('aria-label', i.xt); mNode.append(el('div', { className: 'row' }, b, x)); } else mNode.append(b);
  }
  document.body.append(mNode);
  const r = from.getBoundingClientRect(), m = mNode.getBoundingClientRect();
  mNode.style.left = clamp(r.left, 8, innerWidth - m.width - 8) + 'px';
  mNode.style.top = clamp(up || r.bottom + m.height > innerHeight ? r.top - m.height - 8 : r.bottom + 4, 8, Math.max(8, innerHeight - m.height - 8)) + 'px';
}
addEventListener('pointerdown', (e) => { if (mNode && !mNode.contains(e.target) && !mFrom.contains(e.target)) shut(); }, true);
$('frameBtn').onclick = () => menu($('frameBtn'), [
  ...frames().map((f) => ({ text: f.name + (f.id === cur ? ' (открыт)' : ''), fn: () => { cur = f.id; sel = new Set(); fit(); draw(); } })), null,
  { icon: 'dup', text: 'Копия этого варианта', fn: () => dupFrame(by(cur)) }, { icon: 'plus', text: 'Новая веб-страница, 1440', fn: () => newFrame(false) }, { icon: 'phone', text: 'Новый мобильный экран, 390 × 844', fn: () => newFrame(true) },
  { icon: 'link', text: 'Вставить артборд из Figma', key: 'Cmd+V', fn: () => tell('Выдели артборд в Figma, нажми Cmd+C, кликни сюда и нажми Cmd+V. Повторная вставка обновит блоки.') }, { input: 'Переименовать, Enter', value: by(cur).name, fn: (v) => { keep(); patch(new Set([cur]), () => ({ name: v })); } }, null,
  { icon: 'trash', text: 'Удалить этот артборд', fn: () => { if (frames().length < 2) return tell('Это единственный артборд, его оставлю.'); sel = new Set([cur]); del(); fit(); } }
]);
$('skillBtn').onclick = () => menu($('skillBtn'), [
  ...(S.skills.length ? [{ cap: 'Уходят в бриф' }, ...S.skills.map((s) => ({ text: s.name, fn: () => {}, xt: 'Убрать', x: () => set({ skills: S.skills.filter((q) => q !== s) }) })), null] : [{ cap: 'Файлы .md попадут в бриф целиком' }]),
  { icon: 'plus', text: 'Загрузить свои скиллы', fn: () => $('fSkill').click() }
]);
function tagMenu(from, get, put2) { if (mNode) shut(); const go = () => { menu(from, [{ cap: 'Что взять из этого' }, ...TAGS.map((t) => ({ text: t, key: get().includes(t) ? '✓' : '', fn: () => { const v = get(); put2(v.includes(t) ? v.filter((q) => q !== t) : TAGS.filter((q) => v.includes(q) || q === t)); requestAnimationFrame(() => { if (!from.isConnected) from = document.querySelector('[data-tg]') || from; if (from.isConnected) go(); }); } }))]); }; go(); }
$('fSkill').onchange = async (e) => { const a = []; for (const f of e.target.files) a.push({ name: f.name.replace(/\.(md|txt|skill|zip)$/i, ''), body: /\.(md|txt)$/i.test(f.name) ? (await f.text()).slice(0, 60000) : '' }); e.target.value = ''; if (!a.length) return; set({ skills: [...S.skills.filter((s) => !a.some((q) => q.name === s.name)), ...a] }); tell('Загрузил: ' + a.map((s) => s.name).join(', ') + (a.some((s) => !s.body) ? '. Из архивов в бриф идёт только название.' : '.')); };

/* мышь на артборде */
let drag = null;
const pt = (e) => { const r = stage.getBoundingClientRect(); return { x: (e.clientX - r.left - view.x) / view.z, y: (e.clientY - r.top - view.y) / view.z }; };
stage.addEventListener('pointerdown', (e) => {
  if (e.target.closest('#dock,#ctx,#edit')) return;
  if (editing) endEdit();
  if (!$('chat').hidden && !$('sayIn').value) closeChat();
  document.activeElement?.blur?.();
  const p = pt(e), h = e.target.dataset?.h, fl = e.target.dataset?.frame;
  if (e.button === 1 || space) { drag = { m: 'pan', cx: e.clientX, cy: e.clientY, v: { ...view } }; stage.setPointerCapture(e.pointerId); return e.preventDefault(); }
  if (e.button) return;
  stage.setPointerCapture(e.pointerId);
  if (h) { const l = selItems(); drag = { m: 'size', h, p, b: bbox(l), o: S, l: new Map(l.map((i) => [i.id, i])) }; return over(); }
  if (fl) { const f = by(+fl); cur = f.id; sel = new Set([f.id]); drag = { m: 'move', p, o: S, ids: new Set([f.id, ...kids(f).map((k) => k.id)]) }; return draw(); }
  if (tool === 'move') {
    const g = e.target.closest('[data-id]'), i = g && by(+g.dataset.id);
    if (i && i.t !== 'frame') {
      const ids = expand(new Set([i.id]));
      if (e.shiftKey) { ids.forEach((k) => (sel.has(k) ? sel.delete(k) : sel.add(k))); return draw(); }
      if (!sel.has(i.id)) sel = ids;
      const f = frames().find((q) => inside(i, q)); if (f) cur = f.id;
      drag = { m: 'move', p, o: S, ids: new Set(sel), alt: e.altKey }; return draw();
    }
    if (i) cur = i.id;
    drag = { m: 'marq', p, base: e.shiftKey ? new Set(sel) : new Set() }; sel = new Set(drag.base); return draw();
  }
  if (tool === 'text') { const i = add({ t: 'text', x: R(p.x), y: R(p.y - 20), w: 20, h: 48, fs: 40, text: '' }); setTool('move'); sel = new Set([i.id]); stage.releasePointerCapture(e.pointerId); setTimeout(() => edit(i.id, true)); return; }
  drag = { m: tool === 'pen' ? 'pen' : 'shape', p, pts: [[p.x, p.y]] };
});
const snap = (b, ids) => {
  const t = 6 / view.z, tx = [], ty = []; guides = [];
  for (const i of S.items) if (!ids.has(i.id)) { tx.push(i.x, i.x + i.w / 2, i.x + i.w); ty.push(i.y, i.y + i.h, ...(i.t === 'frame' ? [] : [i.y + i.h / 2])); }
  const near = (list, own) => { let best = null; for (const a of list) for (const o of own) { const d = a - o; if (Math.abs(d) < t && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, a }; } return best; };
  const x = near(tx, [b.x, b.x + b.w / 2, b.x + b.w]), y = near(ty, [b.y, b.y + b.h / 2, b.y + b.h]);
  if (x) guides.push({ x: x.a }); if (y) guides.push({ y: y.a });
  return [x ? x.d : 0, y ? y.d : 0];
};
const norm = (a, b, sh) => { let w = b.x - a.x, h = b.y - a.y; if (sh) { const m = Math.max(Math.abs(w), Math.abs(h)); w = Math.sign(w || 1) * m; h = Math.sign(h || 1) * m; } return { x: Math.min(a.x, a.x + w), y: Math.min(a.y, a.y + h), w: Math.abs(w), h: Math.abs(h), fx: w < 0, fy: h < 0 }; };
stage.addEventListener('pointermove', (e) => {
  if (!drag) return; const p = pt(e), d = drag;
  if (d.m === 'pan') { view = { ...view, x: d.v.x + e.clientX - d.cx, y: d.v.y + e.clientY - d.cy }; return over(); }
  let dx = p.x - d.p.x, dy = p.y - d.p.y;
  if (!d.go) { if (Math.hypot(dx, dy) * view.z < 3) return; d.go = true; }
  if (d.m === 'move') {
    if (d.alt) { d.alt = false; const c = copy(d.o.items.filter((i) => d.ids.has(i.id)), 0, 0); d.base = { ...d.o, items: [...d.o.items, ...c] }; d.ids = new Set(c.map((i) => i.id)); sel = new Set(d.ids); }
    const base = d.base || d.o, l = base.items.filter((i) => d.ids.has(i.id)), b = bbox(l[0].t === 'frame' ? [l[0]] : l);
    if (e.shiftKey) Math.abs(dx) > Math.abs(dy) ? dy = 0 : dx = 0;
    dx = R(dx); dy = R(dy);
    S = { ...S, items: base.items };
    const [sx, sy] = e.metaKey || e.ctrlKey ? (guides = [], [0, 0]) : snap({ ...b, x: b.x + dx, y: b.y + dy }, d.ids);
    S = { ...S, items: base.items.map((i) => (d.ids.has(i.id) ? { ...i, x: i.x + dx + sx, y: i.y + dy + sy } : i)) }; return draw();
  }
  if (d.m === 'size') {
    const b = d.b, k = d.h; let x0 = b.x, y0 = b.y, x1 = b.x + b.w, y1 = b.y + b.h;
    if (k.includes('w')) x0 = Math.min(x0 + dx, x1 - 4); if (k.includes('e')) x1 = Math.max(x1 + dx, x0 + 4);
    if (k.includes('n')) y0 = Math.min(y0 + dy, y1 - 4); if (k.includes('s')) y1 = Math.max(y1 + dy, y0 + 4);
    const only = [...d.l.values()], lock = k.length === 2 && b.w && b.h && (only.some((i) => i.t === 'img' || i.t === 'text' || i.t === 'fig') !== e.shiftKey);
    if (lock) { const q = Math.max((x1 - x0) / b.w, (y1 - y0) / b.h), w = b.w * q, h = b.h * q; if (k.includes('w')) x0 = x1 - w; else x1 = x0 + w; if (k.includes('n')) y0 = y1 - h; else y1 = y0 + h; }
    const qx = b.w ? (x1 - x0) / b.w : 1, qy = b.h ? (y1 - y0) / b.h : 1;
    S = { ...S, items: d.o.items.map((i) => { if (!d.l.has(i.id)) return i; const n = { ...i, x: R(x0 + (i.x - b.x) * qx), y: R(y0 + (i.y - b.y) * qy), w: R(i.w * qx), h: R(i.h * qy) }; if (i.t === 'text') { n.fs = Math.max(6, +(i.fs * qy).toFixed(1)); Object.assign(n, measure(n)); } return n; }) }; return draw();
  }
  if (d.m === 'marq') { marq = norm(d.p, p); const hit = S.items.filter((i) => i.t !== 'frame' && i.x < marq.x + marq.w && i.x + i.w > marq.x && i.y < marq.y + marq.h && i.y + i.h > marq.y).map((i) => i.id); sel = expand(new Set([...d.base, ...hit])); return over(); }
  if (d.m === 'pen') { for (const q of e.getCoalescedEvents?.() || [e]) { const z = pt(q); d.pts.push([z.x, z.y]); } live = stroke(d.pts); return over(); }
  if (d.m === 'shape') { d.end = p; live = made(d.p, p, e.shiftKey); over(); }
});
const made = (a, b, sh) => {
  const n = norm(a, b, sh && tool !== 'line' && tool !== 'arrow'), o = { t: tool, x: R(n.x), y: R(n.y), w: R(n.w), h: R(n.h) };
  if (tool === 'line' || tool === 'arrow') { if (sh) o.w > o.h ? (o.h = 0) : (o.w = 0); return { ...o, sw: 4, fill: '#16181a', pts: [[n.fx ? 1 : 0, n.fy ? 1 : 0], [n.fx ? 0 : 1, n.fy ? 0 : 1]] }; }
  return tool === 'slot' ? o : { ...o, fill: '#c9cfd0' };
};
const stroke = (p) => { const X = p.map((q) => q[0]), Y = p.map((q) => q[1]), x = Math.min(...X), y = Math.min(...Y), w = Math.max(...X) - x, h = Math.max(...Y) - y; return { t: 'pen', x, y, w, h, sw: pen.w, fill: pen.c, pts: p.map((q) => [w ? (q[0] - x) / w : 0, h ? (q[1] - y) / h : 0]) }; };
/* рисунок от руки: прямоугольник, круг, линия */
function guess(s, p) {
  const L = p.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0), a = p[0], b = p[p.length - 1], gap = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (L < 50) return null;
  if (gap > L * .93) { const dev = Math.max(...p.map((q) => Math.abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / gap)); if (dev < gap * .05) { const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]); let w = Math.abs(a[0] - b[0]), h = Math.abs(a[1] - b[1]); if (h < w * .06) h = 0; if (w < h * .06) w = 0; return { t: 'line', x: R(x), y: R(y), w: R(w), h: R(h), sw: s.sw, fill: s.fill, pts: [[a[0] > b[0] ? 1 : 0, a[1] > b[1] ? 1 : 0], [a[0] > b[0] ? 0 : 1, a[1] > b[1] ? 0 : 1]] }; } }
  if (gap > L * .15 || s.w < 40 || s.h < 40) return null;
  const mean = (f) => s.pts.reduce((q, z) => q + f(z), 0) / s.pts.length;
  const box = mean(([x, y]) => Math.min(x, 1 - x, y, 1 - y)), el2 = mean(([x, y]) => Math.abs(Math.hypot((x - .5) * 2, (y - .5) * 2) - 1));
  const o = { x: R(s.x), y: R(s.y), w: R(s.w), h: R(s.h) };
  if (box < .045 && box < el2) return { ...o, t: 'slot' };
  if (el2 < .09) return { ...o, t: 'ellipse', fill: '#c9cfd0' };
  return null;
}
const finish = (e) => {
  if (!drag) return; const d = drag; drag = null; guides = [];
  if (d.go && (d.m === 'move' || d.m === 'size')) { undoS.push(d.o); redoS = []; grow(); save(); }
  if (d.m === 'pen' && live) { const s = live, g = pen.fix && guess(s, d.pts); live = null; add(g || { ...s, pts: s.pts.filter((_, k) => k % 2 === 0 || k === s.pts.length - 1) }); sel = new Set(); }
  if (d.m === 'shape') { const o = live && (live.w > 4 || live.h > 4) ? live : made(d.p, { x: d.p.x + (tool === 'slot' ? 640 : 200), y: d.p.y + (tool === 'slot' ? 240 : tool === 'line' || tool === 'arrow' ? 0 : 200) }); live = null; const F = (q) => frames().find((f) => q.x >= f.x - 20 && q.x <= f.x + f.w + 20 && q.y >= f.y && q.y <= f.y + f.h), A = o.t === 'arrow' && F(d.p), B = A && d.end && F(d.end); add(A && B && A !== B ? { ...o, a: A.id, b: B.id, fill: '#2f3cff', sw: 5 } : o); tool = 'move'; bar(); }
  marq = null; live = null; draw();
};
stage.addEventListener('pointerup', finish); stage.addEventListener('pointercancel', finish);
stage.addEventListener('dblclick', (e) => { const g = e.target.closest('[data-id]'), i = g && by(+g.dataset.id), f = e.target.dataset?.frame; if (i && (i.t === 'text' || i.t === 'slot')) edit(i.id); if (f) $('frameBtn').click(); });
stage.addEventListener('wheel', (e) => { if (e.target.closest('#chat')) return; e.preventDefault(); const r = stage.getBoundingClientRect(); if (e.ctrlKey || e.metaKey) return zoom(Math.exp(-e.deltaY * .01), e.clientX - r.left, e.clientY - r.top); view = { ...view, x: view.x - (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX), y: view.y - (e.shiftKey && !e.deltaX ? 0 : e.deltaY) }; over(); }, { passive: false });

/* текст */
const mc = document.createElement('canvas').getContext('2d');
const measure = (i) => { mc.font = `${wt(i)} ${i.fs}px ${fam(i)}`; const l = i.text.split('\n'); return { w: Math.max(12, Math.ceil(Math.max(...l.map((s) => mc.measureText(s).width)))), h: Math.ceil(l.length * i.fs * (i.lh || 1.2)) }; };
function edit(id, fresh) {
  const i = by(id); if (!i) return; const t = el('textarea', { id: 'edit', value: i.text || '', spellcheck: false }); t.setAttribute('aria-label', 'Текст'); editing = { id, t, fresh, o: S };
  const size = () => { const n = by(id), fs = n.t === 'text' ? n.fs : 24, m = measure({ ...(n.t === 'text' ? n : {}), text: t.value || ' ', fs }), [x, y] = scr(n.x, n.y); t.style.cssText = `left:${x}px;top:${y}px;font:${n.t === 'text' ? wt(n) : 400} ${fs * view.z}px/${n.lh || 1.2} ${fam(n)};width:${Math.max(n.t === 'slot' ? n.w : 0, m.w + fs) * view.z}px;height:${m.h * view.z + 2}px`; };
  t.oninput = size; t.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Escape' || (e.key === 'Enter' && (e.metaKey || e.ctrlKey))) endEdit(); }; t.onblur = endEdit;
  size(); stage.append(t); nodes.get(id).g.style.opacity = i.t === 'text' ? 0 : 1; t.focus(); t.select(); over();
}
function endEdit() {
  if (!editing) return; const { id, t, fresh, o } = editing; editing = null; const v = t.value; t.remove(); if (nodes.get(id)) nodes.get(id).g.style.opacity = 1; const i = by(id); if (!i) return;
  if (i.t === 'text' && !v.trim()) { S = { ...S, items: S.items.filter((q) => q.id !== id) }; sel = new Set(); if (fresh) undoS.pop(); else undoS.push(o); return draw(), save(); }
  if (v !== (i.text || '')) { if (!fresh) keep(); patch(new Set([id]), (q) => ({ text: v, lw: undefined, ...(q.t === 'text' ? measure({ ...q, text: v }) : {}) })); } else draw();
}

/* клавиши, по физическим кнопкам: русская раскладка тоже работает */
addEventListener('keydown', (e) => {
  if (/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
  const c = e.code, m = e.metaKey || e.ctrlKey;
  if (c === 'Space') { if (document.activeElement?.tagName === 'BUTTON') return; e.preventDefault(); if (!space) { space = true; bar(); } return; }
  if (m) {
    if (c === 'KeyZ') { e.preventDefault(); return e.shiftKey ? back(redoS, undoS) : back(undoS, redoS); }
    if (c === 'KeyD') { e.preventDefault(); return dup(); } if (c === 'KeyG') { e.preventDefault(); return group(); }
    if (c === 'KeyA') { e.preventDefault(); sel = new Set(kids(by(cur)).map((i) => i.id)); return draw(); }
    if (c === 'BracketRight') { e.preventDefault(); return order(1); } if (c === 'BracketLeft') { e.preventDefault(); return order(-1); }
    if (c === 'Equal' || c === 'Minus') { e.preventDefault(); return zoom(c === 'Equal' ? 1.25 : .8, stage.clientWidth / 2, stage.clientHeight / 2); }
    if (c === 'Digit0') { e.preventDefault(); return fit(); } return;
  }
  if (e.altKey) return;
  if (c === 'Delete' || c === 'Backspace') { e.preventDefault(); return del(); }
  if (c === 'Escape') { shut(); closeChat(); sel = new Set(); return setTool('move'); }
  if (c.startsWith('Arrow') && sel.size) { e.preventDefault(); const s = e.shiftKey ? 10 : 1, x = c === 'ArrowLeft' ? -s : c === 'ArrowRight' ? s : 0, y = c === 'ArrowUp' ? -s : c === 'ArrowDown' ? s : 0; if (!e.repeat) keep(); return patch(new Set(sel), (i) => ({ x: i.x + x, y: i.y + y })); }
  if (e.shiftKey && c === 'Digit1') return fit();
  const t = { KeyV: 'move', KeyF: 'slot', KeyR: 'rect', KeyO: 'ellipse', KeyL: e.shiftKey ? 'arrow' : 'line', KeyP: 'pen', KeyT: 'text' }[c];
  if (t) { e.preventDefault(); return setTool(t); } if (c === 'KeyM' && !e.repeat) mic();
});
addEventListener('keyup', (e) => { if (e.code === 'Space' && space) { space = false; bar(); } });

/* картинки */
const readFile = (f) => new Promise((y, n) => { const r = new FileReader(); r.onload = () => y(r.result); r.onerror = n; r.readAsDataURL(f); });
const load = (src, cors) => new Promise((y, n) => { const i = new Image(); if (cors) i.crossOrigin = 'anonymous'; i.onload = () => y(i); i.onerror = () => n(new Error('img')); i.src = src; });
const canv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, R(w)); c.height = Math.max(1, R(h)); return c; };
const flat = (img, max = 1600) => { const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, k = Math.min(1, max / Math.max(w, h)), c = canv(w * k, h * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return { src: c.toDataURL('image/webp', .92), w: c.width, h: c.height }; };
/* расширение может скачать файл напрямую, даже если сайт запрещает это обычной странице */
async function take(src, name) {
  if (/^data:|^blob:/.test(src)) return { ...flat(await load(src)), name };
  const q = await fetch(src, { credentials: 'include' }); if (!q.ok) throw new Error('http'); const u = URL.createObjectURL(await q.blob());
  try { return { ...flat(await load(u)), name }; } finally { URL.revokeObjectURL(u); }
}
/* кладём из лотка: картинку или блок со всеми слоями */
function put(T, p) {
  const f = (p && frames().find((q) => p.x >= q.x && p.x <= q.x + q.w && p.y >= q.y && p.y <= q.y + q.h)) || by(cur); cur = f.id;
  const free = S.items.filter((i) => i.t === 'slot' && inside(i, f)).sort((a, b) => a.y - b.y), slot = p ? [...S.items].reverse().find((i) => i.t === 'slot' && p.x >= i.x && p.x <= i.x + i.w && p.y >= i.y && p.y <= i.y + i.h) : selItems().find((i) => i.t === 'slot') || free[0];
  const m = { tid: T.id, from: T.name || '', url: T.url || '', tags: T.tags || [], ...(slot ? { name: slot.text || '', note: slot.note || '', ...(slot.fid ? { fid: slot.fid, was: slot.was } : {}) } : {}) };
  if (!p) { const r = stage.getBoundingClientRect(); p = { x: clamp((r.width / 2 - view.x) / view.z, f.x, f.x + f.w), y: clamp((r.height / 2 - view.y) / view.z, f.y, f.y + f.h) }; }
  keep(); if (slot) S = { ...S, items: S.items.filter((i) => i.id !== slot.id) };
  const phone = f.m && T.h / T.w > 1.6, k = slot ? slot.w / T.w : phone ? f.w / T.w : Math.min(1, f.w * (T.w > f.w * .85 ? 1 : .9) / T.w), w = T.w * k, h = T.h * k;
  let x = slot ? slot.x : phone ? f.x : R(p.x - w / 2), y = slot ? slot.y : phone ? f.y : R(p.y - h / 2); if (!slot && !phone && w > f.w * .85) x = R(f.x + (f.w - w) / 2);
  let add2;
  if (T.parts) { const bk = nid++, one = (v) => +(v * k).toFixed(1); add2 = T.parts.map((q) => ({ ...q, ...m, id: nid++, bk, gid: bk, x: R(x + q.x * k), y: R(y + q.y * k), w: one(q.w), h: one(q.h), ...(q.fs ? { fs: one(q.fs) } : {}), ...(q.r ? { r: one(q.r) } : {}), ...(q.t === 'img' ? { fit: q.fit || 'slice' } : {}) })); }
  else { const box = slot ? { x, y, w: slot.w, h: slot.h } : { x, y, w: R(w), h: R(h) }, z = box.w / box.h / (T.w / T.h); add2 = [{ id: nid++, t: 'img', src: T.src, ...m, ...box, fit: z > 1.5 || z < .67 ? 'meet' : 'slice' }]; }
  S = { ...S, items: [...S.items, ...add2] }; grow(); sel = new Set(add2.map((i) => i.id)); draw(); save();
}
const px = async (i, max) => { const im = await load(i.src), c = canv(...(() => { const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)); return [im.naturalWidth * k, im.naturalHeight * k]; })()), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, c.width, c.height); return { c, g, d: g.getImageData(0, 0, c.width, c.height) }; };
async function cutBg(id) {
  const i = by(id);
  const { c, g, d } = await px(i, 1400), W = c.width, H = c.height, a = d.data, seen = new Uint8Array(W * H), q = [], T = 34;
  const at = (n) => [a[n * 4], a[n * 4 + 1], a[n * 4 + 2]], bg = [0, W - 1, (H - 1) * W, W * H - 1].map(at);
  const like = (n) => a[n * 4 + 3] < 10 || bg.some((b) => Math.abs(a[n * 4] - b[0]) + Math.abs(a[n * 4 + 1] - b[1]) + Math.abs(a[n * 4 + 2] - b[2]) < T);
  const go = (n) => { if (!seen[n] && like(n)) { seen[n] = 1; q.push(n); } };
  for (let x = 0; x < W; x++) { go(x); go((H - 1) * W + x); } for (let y = 0; y < H; y++) { go(y * W); go(y * W + W - 1); }
  while (q.length) { const n = q.pop(), x = n % W; if (x) go(n - 1); if (x < W - 1) go(n + 1); if (n >= W) go(n - W); if (n < W * (H - 1)) go(n + W); }
  let cnt = 0; for (let n = 0; n < W * H; n++) if (seen[n]) { a[n * 4 + 3] = 0; cnt++; }
  if (cnt < W * H * .04) return tell('Фон неоднородный, чисто вырезать не получилось.'); if (cnt > W * H * .97) return tell('Тут почти один фон, вырезать нечего.');
  for (let n = 0; n < W * H; n++) if (!seen[n]) { const x = n % W; if ((x && seen[n - 1]) || (x < W - 1 && seen[n + 1]) || (n >= W && seen[n - W]) || (n < W * (H - 1) && seen[n + W])) a[n * 4 + 3] = 150; }
  g.putImageData(d, 0, 0); if (!by(id)) return; keep(); patch(new Set([id]), () => ({ src: c.toDataURL('image/png'), cut: true, fit: 'meet' }));
}
/* лоток */
const side = $('side'), host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };
const face = (T) => { if (T.src) return T.src; if (!T.url2) T.url2 = URL.createObjectURL(new Blob([`<svg xmlns="${NS}" width="${T.w}" height="${T.h}" viewBox="0 0 ${T.w} ${T.h}">` + T.parts.map((p) => `<g transform="translate(${p.x} ${p.y})">${inner(p)}</g>`).join('') + '</svg>'], { type: 'image/svg+xml' })); return T.url2; };
const openSite = (u) => (globalThis.chrome?.tabs ? chrome.tabs.create({ url: u }) : window.open(u));
function trayDraw() {
  const box = $('cards'); $('empty').hidden = tray.length > 0; box.hidden = !tray.length; $('count').textContent = tray.length ? 'Лоток, ' + tray.length : 'Лоток';
  const used = TAGS.filter((t) => tray.some((T) => T.tags.includes(t))); if (!used.includes(filter)) filter = '';
  $('flt').hidden = !used.length; $('flt').textContent = ''; if (used.length) for (const t of ['', ...used]) { const b = el('button', { textContent: t || 'Все', onclick: () => { filter = t; trayDraw(); } }); b.setAttribute('aria-pressed', filter === t); $('flt').append(b); }
  box.textContent = '';
  for (const T of tray) { if (filter && !T.tags.includes(filter)) continue;
    const pic = el('button', { className: 'pic', title: 'Тащи на артборд или кликни' }, el('img', { src: face(T), alt: T.title || T.name || 'Референс', loading: 'lazy' })); pic.onpointerdown = (e) => { if (!e.button) { e.preventDefault(); lift(e, T); } }; pic.onclick = (e) => { if (e.detail === 0) put(T); };
    const tg = el('button', { className: 'tg' + (T.tags.length ? ' on' : ''), textContent: T.tags.join(', ') || 'Что взять?' }); tg.onclick = () => tagMenu(tg, () => T.tags, (v) => { T.tags = v; tdb('readwrite', (s) => s.put(clean(T))); spread(T); tg.textContent = v.join(', ') || 'Что взять?'; tg.classList.toggle('on', v.length > 0); });
    const more = el('button', { className: 'ib', innerHTML: ic('caret'), title: 'Ещё' }); more.setAttribute('aria-label', 'Ещё'); more.onclick = () => menu(more, [...(T.url ? [{ icon: 'out', text: 'Открыть источник, ' + T.name, fn: () => openSite(T.url) }] : []), { icon: 'trash', text: 'Убрать из лотка', fn: () => { tray = tray.filter((q) => q !== T); tdb('readwrite', (s) => s.delete(T.id)); trayDraw(); bus.postMessage({ t: 'tray' }); } }]);
    box.append(el('div', { className: 'card' }, pic, el('div', { className: 'meta' }, tg, more)));
  }
}
const clean = (T) => { const c = { ...T }; delete c.url2; return c; };
/* метка из лотка доходит и до копий на артборде */
const spread = (T) => { if (S.items.some((i) => i.tid === T.id)) patch(new Set(S.items.filter((i) => i.tid === T.id).map((i) => i.id)), () => ({ tags: T.tags })); };
async function trayLoad() { const l = await tdb('readonly', (s) => s.getAll()); const old = new Map(tray.map((T) => [T.id, T])); tray = l.filter((T) => !T.tmp).sort((a, b) => b.ts - a.ts).map((T) => ({ ...T, url2: old.get(T.id)?.url2 })); trayDraw(); }
async function trayAdd(l) { for (const i of l) { const T = { id: crypto.randomUUID(), name: i.name || '', url: i.url || '', title: '', tags: [], ts: Date.now(), src: i.src, w: i.w, h: i.h }; await tdb('readwrite', (s) => s.put(T)); } await trayLoad(); bus.postMessage({ t: 'tray' }); return tray[0]; }
bus.onmessage = async ({ data: m }) => {
  if (m.t === 'tray') { await trayLoad(); if (!m.id) return; const T = tray.find((q) => q.id === m.id); if (!T) return; if (m.tagged) return spread(T); if (document.visibilityState === 'visible' && selItems().length === 1 && selItems()[0].t === 'slot') put(T); }
  if (m.t === 'saved' && m.me !== ME && !document.hasFocus() && !drag && !editing) restore();
};
/* тащим из лотка на артборд */
function lift(e, T) {
  const x0 = e.clientX, y0 = e.clientY; let gh = null;
  const hit = (q) => { const b = stage.getBoundingClientRect(); return !stage.hidden && q.clientX > b.left && q.clientX < b.right && q.clientY > b.top && q.clientY < b.bottom; };
  const mv = (q) => { if (!gh && Math.hypot(q.clientX - x0, q.clientY - y0) < 5) return; if (!gh) { gh = el('div', { id: 'ghost' }, el('img', { src: face(T), alt: '' })); document.body.append(gh); } gh.style.left = q.clientX + 'px'; gh.style.top = q.clientY + 'px'; stage.classList.toggle('over', hit(q)); };
  const up = (q) => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); stage.classList.remove('over'); const go = !!gh; gh?.remove(); if (q.type === 'pointercancel') return; if (!go) put(T); else if (hit(q)) put(T, pt(q)); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
let imgTo = null; const pickImg = (to) => { imgTo = to; $('fImg').click(); };
$('fImg').onchange = async (e) => { const l = await files([...e.target.files]); e.target.value = ''; if (!l.length) return; if (imgTo === 'tray') trayAdd(l); else l.forEach((i) => put(i)); };
const files = async (fs) => { const l = []; for (const f of fs) if (f.type.startsWith('image/')) try { l.push(await take(await readFile(f), f.name.replace(/\.\w+$/, ''))); } catch {} return l; };
$('trayAdd').onclick = () => pickImg('tray');
$('trayMore').onclick = () => menu($('trayMore'), [{ cap: 'Открыть сайт' }, ...SITES.map(([n, u]) => ({ icon: 'link', text: n, fn: () => openSite(u) })), null, ...(PANEL ? [{ icon: 'out', text: 'Открыть на всю вкладку', fn: () => openSite(chrome.runtime.getURL('app.html')) }] : []), { icon: 'trash', text: 'Очистить лоток', fn: async () => { const old = tray.map(clean); await tdb('readwrite', (s) => s.clear()); await trayLoad(); bus.postMessage({ t: 'tray' }); if (old.length) undoTray(old); } }]);
function undoTray(old) { tell('Лоток пуст.'); const b = el('button', { textContent: 'Вернуть', onclick: async () => { for (const T of old) await tdb('readwrite', (s) => s.put(T)); await trayLoad(); bus.postMessage({ t: 'tray' }); $('say').hidden = true; } }); b.style.cssText = 'text-decoration:underline;padding:2px 6px;margin-left:6px'; $('say').append(b); }
for (const [n, u] of SITES) $('sites').append(el('button', { textContent: n, onclick: () => openSite(u) }));
const widths = () => { side.style.width = innerWidth > 820 ? clamp((innerWidth - 30) * (1 - split), 260, innerWidth - 470) + 'px' : ''; $('app').classList.toggle('right', swapped); over(); };
/* стороны и ширина */
$('bgrip').innerHTML = GRIP; $('bgrip').onpointerdown = (e) => {
  e.preventDefault(); let gh = null, to = false; const x0 = e.clientX, y0 = e.clientY;
  const mv = (q) => { if (!gh && Math.hypot(q.clientX - x0, q.clientY - y0) < 5) return; if (!gh) { gh = el('div', { id: 'ghost' }, el('b', { textContent: 'Артборд' })); document.body.append(gh); } gh.style.left = q.clientX + 'px'; gh.style.top = q.clientY + 'px'; to = !!document.elementFromPoint(q.clientX, q.clientY)?.closest('#side'); side.classList.toggle('over', to); };
  const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); gh?.remove(); side.classList.remove('over'); if (gh && to) { swapped = !swapped; widths(); save(); } };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
};
$('split').onpointerdown = (e) => { e.preventDefault(); const mv = (q) => { const k = (q.clientX - 10) / (innerWidth - 30); split = clamp(swapped ? 1 - k : k, .3, .82); widths(); }, up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); save(); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); };

/* перетаскивание с сайта и вставка */
async function staged(id) { for (let k = 0; k < 80; k++) { const T = await tdb('readonly', (s) => s.get(id)); if (T) return T; await new Promise((y) => setTimeout(y, 150)); } return null; }
async function pull(dt) {
  const id = dt.getData('text/x-nabrosok'), fs = [...dt.files], html = dt.getData('text/html'), uri = (dt.getData('text/uri-list') || dt.getData('text/plain') || '').split('\n').find((l) => l && l[0] !== '#')?.trim();
  if (id) { tell('Забираю картинку', true); const T = await staged(id); $('say').hidden = true; if (T) return { T }; }
  const src = html && new DOMParser().parseFromString(html, 'text/html').querySelector('img')?.src;
  for (const u of [src, uri]) if (u && /^(https?|data):/.test(u)) try { return { imgs: [{ ...(await take(u, host(uri || u))), url: /^http/.test(uri || '') ? uri : '' }] }; } catch {}
  const l = await files(fs); return l.length ? { imgs: l } : {};
}
let lit = null; const zone = (n) => (n.closest?.('#stage') ? stage : n.closest?.('#side') ? side : null), unlit = () => { lit?.classList.remove('over'); lit = null; };
addEventListener('dragover', (e) => { e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'; const z = zone(e.target); if (z !== lit) { unlit(); lit = z; lit?.classList.add('over'); } });
addEventListener('dragleave', (e) => { if (!e.relatedTarget) unlit(); });
addEventListener('drop', async (e) => {
  e.preventDefault(); const z = zone(e.target), p = pt(e); unlit(); if (!z) return; const r = await pull(e.dataTransfer);
  if (r.T) { const T = r.T; if (z === stage) { put(T, p); await tdb('readwrite', (s) => s.delete(T.id)); } else { delete T.tmp; await tdb('readwrite', (s) => s.put(T)); await trayLoad(); bus.postMessage({ t: 'tray' }); } return; }
  if (!r.imgs) return tell('Тут нет картинки. Наведи на неё на сайте и нажми плюс.');
  if (z === stage) r.imgs.forEach((i, k) => put(i, { x: p.x + 30 * k, y: p.y + 30 * k })); else trayAdd(r.imgs);
});
/* артборд из Figma: каждая секция отдельным блоком; та же копия второй раз обновляет, а не дублирует */
const figImg = async (b) => { if (typeof b === 'string') { const q = await fetch(b, { signal: AbortSignal.timeout(30000) }); if (!q.ok) throw new Error('http'); b = await q.blob(); } const u = URL.createObjectURL(b); try { return flat(await load(u), 2000).src; } finally { URL.revokeObjectURL(u); } };
async function fromFigma(html) {
  tell('Читаю копию из Figma', true); let D; try { D = await Figma.build(await Figma.parse(html), 'f' + nid++ + '_', figImg); } catch (x) { console.warn(x); return tell('Не смог прочитать эту копию. Нажми в Figma Cmd+Shift+C (копия как PNG) и вставь её сюда.'); }
  if (!D.roots.length) return tell('В копии нет видимых слоёв. Выдели артборд целиком и скопируй ещё раз.');
  keep(); let made = 0, upd = 0, held = 0; const pick = new Set(), items = [...S.items], link = (id) => (D.key ? `https://www.figma.com/design/${D.key}/?node-id=${id.replace(':', '-')}` : '');
  const sec = (p, x, y, k = 1) => ({ id: nid++, t: 'fig', fid: p.id, name: p.name, text: p.text, from: 'Figma', url: link(p.id), x: R(x), y: R(y), w: R(p.w * k), h: R(p.h * k), vw: p.w, vh: p.h, svg: p.svg });
  for (const r of D.roots) {
    if (r.page) {
      let f = items.find((i) => i.t === 'frame' && i.fid === r.id && i.fkey === D.key);
      if (f) { const n = items.indexOf(f); f = items[n] = { ...f, w: r.w, h: Math.max(r.h, f.h), fill: r.bg }; const on = (i) => i.x + i.w / 2 >= f.x && i.x + i.w / 2 <= f.x + f.w && i.y + i.h / 2 >= f.y && i.y + i.h / 2 <= f.y + f.h;
        for (const p of r.parts) { const k = items.findIndex((i) => i.fid === p.id && i.t !== 'frame' && on(i)); if (k < 0) { items.push(sec(p, f.x + p.x, f.y + p.y)); made++; } else if (items[k].t === 'fig') { const o = items[k]; items[k] = { ...o, svg: p.svg, name: p.name, text: p.text, w: R(p.w * o.w / o.vw), h: R(p.h * o.h / o.vh), vw: p.w, vh: p.h }; upd++; } else held++; } }
      else { const all = items.filter((i) => i.t === 'frame'), only = all.length === 1 && items.length === 1 ? all[0] : null, x = only ? only.x : Math.max(...all.map((q) => q.x + q.w)) + 120; f = { id: only ? only.id : nid++, t: 'frame', x, y: 0, w: r.w, h: r.h, name: r.name, fill: r.bg, fid: r.id, fkey: D.key, ...(r.w <= 500 ? { m: 1 } : {}) }; if (only) items[0] = f; else items.push(f); for (const p of r.parts) { items.push(sec(p, f.x + p.x, p.y)); made++; } }
      cur = f.id;
    } else { const f = items.find((i) => i.id === cur), p = r.parts[0], k = Math.min(1, f.w / p.w), below2 = Math.max(f.y, ...items.filter((i) => inside(i, f)).map((i) => i.y + i.h)); const o = sec(p, f.x + (f.w - p.w * k) / 2, below2 + (below2 > f.y ? 24 : 0), k); items.push(o); pick.add(o.id); made++; }
  }
  sel = pick; S = { ...S, items }; grow(); draw(); save(); if (!pick.size) fit();
  tell((upd || held ? `Обновил из Figma: ${upd}${made ? `, новых: ${made}` : ''}${held ? `. Твои замены не тронул: ${held}` : ''}.` : `Перенёс из Figma, блоков: ${made}.`) + (D.miss ? ` Картинок без доступа: ${D.miss}, на их месте серые заглушки.` : ''));
}
addEventListener('paste', async (e) => { if (/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return; const fh = e.clipboardData.getData('text/html'), sv = e.clipboardData.getData('text/plain').trim(); if (Figma.is(fh)) { e.preventDefault(); return fromFigma(fh); }
  if (/^<svg[\s>]/i.test(sv) && /<\/svg>$/i.test(sv)) { e.preventDefault(); const u = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(sv); try { const m = await load(u); return put({ src: u, w: m.naturalWidth || 400, h: m.naturalHeight || 300, name: 'SVG' }); } catch { return tell('Этот SVG не открылся.'); } } const f = [...e.clipboardData.files].filter((q) => q.type.startsWith('image/')); if (f.length) { e.preventDefault(); return (await files(f)).forEach((i) => put({ ...i, name: 'Скриншот' })); } const t = e.clipboardData.getData('text/plain').trim(); if (t) { const r = stage.getBoundingClientRect(), i = { t: 'text', fs: by(cur).m ? 16 : 24, text: t.slice(0, 2000) }; add({ ...i, x: R((r.width / 3 - view.x) / view.z), y: R((r.height / 3 - view.y) / view.z), ...measure(i) }); } });

/* голос и команды */
let rec = null, sayT = 0;
function tell(t, stay) { const s = $('say'); s.textContent = t; s.hidden = false; clearTimeout(sayT); if (!stay) sayT = setTimeout(() => { s.hidden = true; }, 2600 + t.length * 35); }
let noteFor = null;
function openChat(note) { noteFor = note ? new Set(sel) : null; $('chat').hidden = false; $('sayIn').placeholder = note ? 'Заметка к выделенному' : 'Что сделать или запомнить'; $('sayIn').focus(); }
function closeChat() { $('chat').hidden = true; noteFor = null; }
$('sayForm').onsubmit = (e) => { e.preventDefault(); const v = $('sayIn').value.trim(); if (!v) return; $('sayIn').value = ''; if (noteFor) { note(v, noteFor); closeChat(); } else run(v); };
$('sayIn').onkeydown = (e) => { if (e.key === 'Escape') { closeChat(); e.target.blur(); } };
function mic() {
  if (rec) return rec.stop();
  const K = window.SpeechRecognition || window.webkitSpeechRecognition; if (!K) { openChat(); return tell('Голос работает в Chrome. Здесь можно написать.'); }
  const r = rec = new K(); let done = ''; r.lang = 'ru-RU'; r.interimResults = true; r.continuous = true; tell('Слушаю. Нажми ещё раз, когда закончишь.', true);
  r.onresult = (e) => { let t = ''; for (const x of e.results) t += x[0].transcript; done = t.trim(); if (done) tell(done, true); };
  r.onerror = (e) => { r.bad = { 'not-allowed': PANEL ? 'Разреши микрофон во вкладке, которую я открыл, и вернись сюда.' : 'Нет доступа к микрофону. Разреши его в адресной строке.', network: 'Распознавание речи недоступно без сети. Напиши текстом.', 'no-speech': 'Ничего не услышал.', 'audio-capture': 'Не вижу микрофона.' }[e.error] || (e.error === 'aborted' ? '' : 'Голос не сработал: ' + e.error); };
  r.onend = () => { rec = null; bar(); $('say').hidden = true; if (done) run(done); else if (r.bad) { tell(r.bad); if (/сети|Не вижу/.test(r.bad)) openChat(); if (PANEL && /Разреши/.test(r.bad)) openSite(chrome.runtime.getURL('app.html#mic')); } };
  try { r.start(); } catch { rec = null; tell('Микрофон занят, попробуй ещё раз.'); } bar();
}
const COL = [[/красн/, '#e5372a'], [/оранж/, '#ff5a36'], [/жёлт|желт/, '#ffd43b'], [/зел[её]н/, '#1f8a5b'], [/син/, '#2f3cff'], [/голуб/, '#8fb8ff'], [/розов/, '#ffb8d2'], [/ч[её]рн/, '#16181a'], [/бел/, '#ffffff'], [/сер/, '#c9cfd0']];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
function note(t, ids) {
  const l = [...(ids || [])].filter(by); keep();
  if (l.length) patch(new Set(l), (i) => ({ note: i.note ? i.note + '. ' + t : t })); else set({ notes: [...S.notes, { f: cur, t }] });
  say2(t, l.length ? 'Записал к выделенному, это уже в брифе.' : 'Записал в бриф.');
}
const say2 = (q, a) => tell(a);
function run(q) {
  const t = q.toLowerCase().replace(/[.!?,]+$/g, '').trim(), short = t.split(/\s+/).length <= 4, has = sel.size > 0; let m;
  if ((m = t.match(/^(?:добавь|вставь|напиши|сделай) (?:мне )?(?:текст|заголовок)\s+(.+)/))) { const big = /заголовок/.test(t), v = cap(q.trim().slice(-m[1].length - (q.trim().length - t.length)).replace(/[.!?,]+$/, '')), i = { t: 'text', fs: by(cur).m ? (big ? 32 : 16) : big ? 72 : 32, text: v }, b = below(); add({ ...i, ...b, ...measure(i) }); sel = new Set(); draw(); return say2(q, 'Добавил текст.'); }
  if ((m = t.match(/^(?:добавь|вставь|сделай|нужен) (?:мне )?(?:ещ[её] )?(?:один )?блок(?:\s+(?:про|с|под|для)?\s*(.+))?/))) { const f = by(cur), b = below(); add({ t: 'slot', x: f.x, y: b.y, w: f.w, h: f.m ? 200 : 400, text: m[1] ? cap(m[1]) : '' }); sel = new Set(); draw(); return say2(q, 'Добавил блок. Брось в него референс.'); }
  if (/нов(ый|ого) экран|ещ[её] экран|мобильн/.test(t) && short) { newFrame(true); return say2(q, 'Добавил мобильный экран.'); }
  if (/новый вариант|ещ[её] вариант|копи[яю] вариант/.test(t) && short) { dupFrame(by(cur), !/копи/.test(t)); return say2(q, 'Готово, открыл новый вариант.'); }
  if (/^(отмени|отменить|назад|верни)/.test(t) && short) { back(undoS, redoS); return say2(q, 'Отменил.'); }
  if (/^(отдай|собери|отправь)/.test(t) && short) { say2(q, 'Собрал бриф.'); return giveCopy(); }
  if (short && has) {
    if (/^(удали|убери|сотри)/.test(t)) { del(); return say2(q, 'Удалил.'); } if (/дублир|скопируй|копию/.test(t)) { dup(); return say2(q, 'Продублировал.'); }
    if (/фон/.test(t) && /вырез|убер|удал/.test(t)) { selItems().filter((i) => i.t === 'img').forEach((i) => cutBg(i.id)); return; }
    const k = /круп|больш|увелич/.test(t) ? 1.25 : /мельч|меньш|уменьш/.test(t) ? .8 : 0;
    if (k) { const b = bbox(selItems()); keep(); patch(new Set(sel), (i) => { const n = { x: R(b.x + (i.x - b.x) * k), y: R(b.y + (i.y - b.y) * k), w: R(i.w * k), h: R(i.h * k) }; if (i.t === 'text') { n.fs = +(i.fs * k).toFixed(1); Object.assign(n, measure({ ...i, ...n })); } return n; }); return say2(q, k > 1 ? 'Увеличил.' : 'Уменьшил.'); }
    const c = COL.find((x) => x[0].test(t)); if (c && selItems().some((i) => i.t !== 'img')) { keep(); patch(new Set(sel), (i) => (i.t === 'img' ? {} : { fill: c[1] })); return say2(q, 'Перекрасил.'); }
  }
  note(q, sel);
}
const below = () => { const f = by(cur), k = kids(f); const g = f.m ? 20 : 80; return { x: f.x + g, y: k.length ? Math.max(...k.map((i) => i.y + i.h)) + g / 2 : f.y + g }; };

/* бриф */
const pal = new Map();
function colors(i) {
  if (pal.has(i.src)) return pal.get(i.src); pal.set(i.src, []);
  load(i.src).then((im) => { const c = canv(40, 40), g = c.getContext('2d'); g.drawImage(im, 0, 0, 40, 40); const d = g.getImageData(0, 0, 40, 40).data, h = {}; for (let k = 0; k < d.length; k += 4) if (d[k + 3] > 200) { const q = [d[k], d[k + 1], d[k + 2]].map((v) => v >> 5).join(), o = h[q] = h[q] || [0, 0, 0, 0]; o[0]++; o[1] += d[k]; o[2] += d[k + 1]; o[3] += d[k + 2]; } pal.set(i.src, Object.values(h).sort((a, b) => b[0] - a[0]).slice(0, 4).map((o) => '#' + [1, 2, 3].map((n) => R(o[n] / o[0]).toString(16).padStart(2, '0')).join(''))); if (!$('md').hidden) $('md').textContent = brief(); }).catch(() => {});
  return [];
}
const scope = () => { const f = by(cur); return f.m ? frames().filter((q) => q.m).sort((a, b) => a.x - b.x || a.y - b.y) : [f]; };
function brief() {
  const fs = scope(), mob = !!fs[0].m, sec = (h, b) => (b.length ? `\n## ${h}\n${b.join('\n')}\n` : ''); let any = false, body = '';
  const uniq = (a) => [...new Set(a.filter(Boolean))], place = (i, f) => `x ${R(i.x - f.x)}, y ${R(i.y - f.y)}, ${R(i.w)} × ${R(i.h)}`;
  for (const f of fs) {
    const l = kids(f), own = l.filter((i) => !i.bk), un = [...own.filter((i) => i.t !== 'text' && i.t !== 'pen')]; any = any || l.length > 0;
    for (const bk of uniq(l.map((i) => i.bk))) { const p = l.filter((i) => i.bk === bk); un.push({ ...p[0], ...bbox(p), t: 'block', parts: p }); }
    un.sort((a, b) => a.y - b.y || a.x - b.x);
    const row = (i, n) => {
      if (i.t === 'fig') return `${n + 1}. Готовый блок из Figma «${i.name}» (${place(i, f)})\n   Оставить как есть, новое подстроить под него${i.url ? '\n   Макет: ' + i.url : ''}${i.text ? '\n   Текст: «' + i.text + '»' : ''}${i.note ? '\n   Заметка: ' + i.note : ''}`;
      if (i.t !== 'block' && i.t !== 'img') return `${n + 1}. ${NAMES[i.t]}${i.t === 'slot' && i.text ? ' «' + i.text + '»' : ''}${i.t === 'slot' && i.fid ? ', придумать заново' : ''} (${place(i, f)})${i.fill && i.t !== 'slot' ? `, цвет ${i.fill}` : ''}${i.note ? `\n   Заметка: ${i.note}` : ''}`;
      const tx = (i.parts || []).filter((q) => q.t === 'text').sort((a, b) => b.fs - a.fs), c = i.parts ? uniq(i.parts.filter((q) => q.t === 'rect' || q.t === 'text').map((q) => q.fill !== 'none' && q.fill)).slice(0, 6) : colors(i);
      return `${n + 1}. ${i.parts ? 'Блок-референс' : 'Картинка-референс'}${i.name ? ' на место «' + i.name + '»' : ''} (${place(i, f)})\n   Взять: ${i.tags?.length ? i.tags.map((t) => TAKE[t]).join(', ') : 'общее направление'}` + (i.was ? `\n   Раньше тут было: «${i.was}»` : '') + (i.from ? `\n   Источник: ${i.from}${i.url ? ' ' + i.url : ''}` : '') + (c.length ? `\n   Цвета: ${c.join(' ')}` : '') + (tx.length ? `\n   Шрифты: ${uniq(tx.map((q) => q.ff)).slice(0, 3).join(', ')}, кегли ${uniq(tx.map((q) => R(q.fs))).slice(0, 5).join(', ')}` : '') + (i.cut ? '\n   Нужна сама фигура без фона' : '') + (i.note ? `\n   Заметка: ${i.note}` : '');
    };
    const texts = own.filter((i) => i.t === 'text').sort((a, b) => a.y - b.y).map((i) => `- «${i.text.replace(/\n/g, ' / ')}», кегль ${i.fs} (${place(i, f)})${i.note ? '. Заметка: ' + i.note : ''}`), pens = own.filter((i) => i.t === 'pen'), wide = S.notes.filter((n) => n.f === f.id).map((n) => '- ' + n.t);
    if (mob) body += `\n# ${f.name}\n${f.w} × ${f.h}\n`;
    body += sec('Структура', un.map(row)) + sec('Мои тексты', texts) + sec('Пометки карандашом', pens.length ? [`${pens.length} шт., смотри на картинке`, ...pens.filter((i) => i.note).map((i) => '- ' + i.note)] : []) + sec('Указания', wide);
  }
  const flow = mob ? S.items.filter((i) => i.a && fs.some((f) => f.id === i.a)).map((i) => `- ${by(i.a)?.name} → ${by(i.b)?.name}${i.note ? ': ' + i.note : ''}`) : [];
  const mine = uniq(fs.flatMap(kids).filter((i) => !i.bk && i.t !== 'img' && i.t !== 'slot' && i.t !== 'fig' && i.fill !== '#c9cfd0').map((i) => i.fill));
  return (mob ? `# Мобильные экраны, ${fs.length} шт.\n` : `# ${fs[0].name}\n\nАртборд ${fs[0].w} × ${fs[0].h}.`) + ' Координаты от левого верхнего угла, порядок сверху вниз.\n' + (any ? '' : '\nПока пусто. Начни собирать, бриф сложится сам.\n') + body
    + sec('Переходы', flow) + sec('Мои цвета', mine.length ? [mine.join(' ')] : []) + sec('Скиллы', S.skills.map((s) => `### ${s.name}\n${s.body || '(файл приложу отдельно)'}`))
    + (any ? `\n## Что сделать\nЭто набросок направления, а не финальный макет. Сохрани структуру, порядок и пропорции. Из каждого референса бери только то, что указано в строке «Взять». Сведи всё к одному стилю: один шрифт, одна сетка, одна палитра. Чужие тексты, логотипы и картинки не копируй. Пустые блоки предложи сам.${fs.flatMap(kids).some((i) => i.t === 'fig') ? ' Блоки из Figma готовы: перенеси их точно, возьми из них шрифты, цвета и отступы для всей страницы.' : ''} ${mob ? 'Собери кликабельный прототип этих экранов в HTML, ширина 390, переходы по списку выше.' : 'Собери чистую адаптивную страницу в HTML.'}\n` : '');
}
const showMd = (m) => { if (editing) endEdit(); $('md').hidden = !m; stage.hidden = m; $('vM').setAttribute('aria-pressed', m); $('vS').setAttribute('aria-pressed', !m); if (m) $('md').textContent = brief(); else over(); };
$('vS').onclick = () => showMd(false); $('vM').onclick = () => showMd(true);
const dl = (blob, name) => { const a = el('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
const svgOut = () => { const fs = scope(), b = bbox(fs), g = fs.length > 1 ? 40 : 0, link = S.items.filter((i) => i.a && fs.some((f) => f.id === i.a)); return { w: b.w + g * 2, h: b.h + g * 2, s: `<svg xmlns="${NS}" width="${b.w + g * 2}" height="${b.h + g * 2}" viewBox="${b.x - g} ${b.y - g} ${b.w + g * 2} ${b.h + g * 2}">` + (g ? `<rect x="${b.x - g}" y="${b.y - g}" width="100%" height="100%" fill="#e6e9e9"/>` : '') + [...fs, ...S.items.filter((i) => fs.some((f) => inside(i, f))), ...link].map((i) => `<g id="${esc(i.name || i.text || NAMES[i.t] || 'item')}" transform="translate(${i.x} ${i.y})">${inner(i)}</g>`).join('') + '</svg>' }; };
async function png() { const o = svgOut(), k = Math.min(1, 7000 / Math.max(o.w, o.h)), u = URL.createObjectURL(new Blob([o.s], { type: 'image/svg+xml' })), im = await load(u), c = canv(o.w * k, o.h * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); return new Promise((y) => c.toBlob(y, 'image/png')); }
async function copyText(t) { try { await navigator.clipboard.writeText(t); return true; } catch { const a = el('textarea', { value: t }); document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok; } }
async function giveCopy() { const n = by(cur).m ? 'app' : slug(by(cur).name); const ok = await copyText(brief()); try { dl(await png(), n + '.png'); } catch {} tell(ok ? 'Бриф скопирован, картинка артборда скачалась. Вставь оба в чат Claude.' : 'Картинка скачалась, а бриф возьми во вкладке ' + n + '.md.'); }
$('give').onclick = () => { const n = by(cur).m ? 'app' : slug(by(cur).name); menu($('give'), [{ icon: 'dup', text: 'Скопировать бриф и скачать картинку', fn: giveCopy }, null, { text: `Скачать ${n}.md`, fn: () => dl(new Blob([brief()], { type: 'text/markdown' }), n + '.md') }, { text: 'Скачать SVG для Figma', fn: () => dl(new Blob([svgOut().s], { type: 'image/svg+xml' }), n + '.svg') }, { text: 'Скачать PNG', fn: async () => dl(await png(), n + '.png') }]); };

/* автосохранение в этом браузере */
let dbp = null, saveT = 0;
const open = () => (dbp = dbp || new Promise((y, n) => { const r = indexedDB.open('nabrosok', 1); r.onupgradeneeded = () => { r.result.createObjectStore('s'); r.result.createObjectStore('tray', { keyPath: 'id' }); }; r.onsuccess = () => y(r.result); r.onerror = () => n(r.error); }));
const use = (st) => (m, f) => open().then((d) => new Promise((y, n) => { const q = f(d.transaction(st, m).objectStore(st)); q.onsuccess = () => y(q.result); q.onerror = () => n(q.error); })), store = use('s'), tdb = use('tray');
const save = () => { clearTimeout(saveT); saveT = setTimeout(() => store('readwrite', (s) => s.put({ S, nid, cur, split, swapped }, 'v1')).then(() => bus.postMessage({ t: 'saved', me: ME })).catch(() => tell('Не получилось сохранить набросок.')), 300); };
async function restore(first) { const d = await store('readonly', (s) => s.get('v1')).catch(() => null); if (!d?.S?.items?.length) return; ({ S, nid, cur, split, swapped } = d); sel = new Set([...sel].filter(by)); if (first) widths(); draw(); if (first) fit(); }
$('trayAdd').innerHTML = ic('plus');
for (const b of ['frameBtn', 'skillBtn', 'trayMore']) $(b).insertAdjacentHTML('beforeend', ic('caret'));
bar(); widths(); draw(); fit();
const ro = new ResizeObserver(() => over()); ro.observe(stage);
let rw = 0; addEventListener('resize', () => { clearTimeout(rw); rw = setTimeout(widths, 60); });
restore(true).then(async () => { const l = await tdb('readonly', (s) => s.getAll()); for (const T of l) if (T.tmp && Date.now() - T.ts > 6e4) await tdb('readwrite', (s) => s.delete(T.id)); await trayLoad(); });
/* пока Набросок открыт, на страницах включён захват */
if (globalThis.chrome?.storage) { const beat = () => chrome.storage.local.set({ beat: Date.now() }).catch(() => {}); beat(); setInterval(beat, 20000); addEventListener('pagehide', () => chrome.storage.local.set({ beat: 0 })); }
if (location.hash === '#mic') navigator.mediaDevices.getUserMedia({ audio: true }).then((s) => { s.getTracks().forEach((t) => t.stop()); tell('Микрофон разрешён. Можно закрыть эту вкладку и вернуться в панель.', true); }, () => tell('Chrome не дал доступ к микрофону. Проверь значок в адресной строке.', true));
document.fonts?.ready.then(() => { const t = new Set(S.items.filter((i) => i.t === 'text' && !i.bk).map((i) => i.id)); if (t.size && !drag && !editing) patch(t, (i) => measure(i)); });
}