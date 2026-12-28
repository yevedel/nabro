# правки редактора поверх base/: запускать после любых изменений
import os; ROOT=os.path.dirname(os.path.abspath(__file__))+'/'
B=ROOT+'base/'; O=ROOT+'extension/'
s=open(B+'app.js',encoding='utf8').read()
s=s.replace('/*ICONS*/',open(ROOT+'icons.js',encoding='utf8').read().rstrip())
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:60],s.count(a)); s=s.replace(a,b)
r("phone ? f.w / T.w : Math.min(1, f.w * (T.w > f.w * .85 ? 1 : .9) / T.w)","phone ? f.w / T.w : Math.min(1, f.w * (T.parts ? (T.w > f.w * .85 ? 1 : .9) : T.w / T.h > 2.4 ? .9 : f.m ? .8 : .42) / T.w)")
r("  if (i.t === 'img') return `<image href=","  if (i.t === 'img' && i.vec) return `<svg width=\"${w}\" height=\"${h}\" viewBox=\"0 0 ${i.vw} ${i.vh}\" preserveAspectRatio=\"xMidYMid ${i.fit || 'slice'}\">${i.vec}</svg>`;\n  if (i.t === 'img') return `<image href=")
r("  if (i.t === 'fig') return `<rect width=","  if (i.t === 'fig' && i.src) return `<image href=\"${esc(i.src)}\" width=\"${w}\" height=\"${h}\" preserveAspectRatio=\"none\"/>`;\n  if (i.t === 'fig') return `<rect width=")
r("(i.tags || '')).join()","(i.tags || '') + (i.vec ? 'v' : '') + (i.fs || '')).join()",2)
r("      b('Вырезать фон', 'Вырезать фон', () => cutBg(one.id));","      if (!one.vec) b('Вырезать фон', 'Вырезать фон', () => cutBg(one.id));\n      b(one.vec ? 'Вернуть фото' : 'Перерисовать', one.vec ? 'Вернуть исходную картинку' : 'Перерисовать в вектор', () => (one.vec ? (keep(), patch(new Set([one.id]), () => ({ vec: undefined }))) : redraw(one.id)));")
r("svg: undefined, vw: undefined, vh: undefined, name: '' })); });","svg: undefined, src: undefined, vw: undefined, vh: undefined, name: '' })); });\n    if (figs && one) b('На слои', 'Разобрать секцию на слои: тексты, картинки, фигуры', () => figLayers(one.id));\n    if (solo && l[0].from === 'Figma' && l[0].fid) b('Придумать заново', 'Освободить место под новую идею', () => figFree(l[0].bk));")
r("async function fromFigma(html) {\n  tell('Читаю копию из Figma', true); let D; try { D = await Figma.build(","async function fromFigma(html, D0) {\n  let D = D0; if (!D) { tell('Читаю копию из Figma', true); try { D = await Figma.build(")
r("вставь её сюда.'); }\n  if (!D.roots.length)","вставь её сюда.'); } }\n  if (!D.roots.length)")
r("vw: p.w, vh: p.h, svg: p.svg });","vw: p.w, vh: p.h, svg: p.svg, src: p.src, fkey: D.key });")
r("items[k] = { ...o, svg: p.svg, name: p.name,","items[k] = { ...o, svg: p.svg, src: p.src, fkey: D.key, name: p.name,")
r("if (Figma.is(fh)) { e.preventDefault(); return fromFigma(fh); }","if (Figma.is(fh)) { e.preventDefault(); return figPaste(fh); }")
r("  if (/^<svg[\\s>]/i.test(sv)","  if (figLink(sv)) { e.preventDefault(); return figByLink(sv); }\n  if (/^<svg[\\s>]/i.test(sv)")
r("onclick: mic })","onclick: () => mic() })")
r("    const row = (i, n) => {\n","    const row = (i, n) => {\n      if (i.t === 'block' && i.fid && i.from === 'Figma') i = { ...i, t: 'fig', text: i.parts.filter((q) => q.t === 'text').map((q) => q.text.replace(/\\n/g, ' ')).join(' / ').slice(0, 300) };\n")
r('function mic() {','function micOld() {')
r("if (i && (i.t === 'text' || i.t === 'slot')) edit(i.id); if (f) $('frameBtn').click(); });","if (i && (i.t === 'text' || i.t === 'slot')) edit(i.id); if (f) { if (by(+f)) cur = +f; draw(); sizeDlg(); } });")
r("const t = el('textarea', { id: 'edit', value: i.text || '', spellcheck: false });","const t = el('textarea', { id: 'edit', value: (i.raw != null ? i.raw : i.text) || '', spellcheck: false });")
r("m = measure({ ...(n.t === 'text' ? n : {}), text: t.value || ' ', fs }),","m = n.raw != null ? boxText({ ...n, raw: t.value || ' ' }, n.bw) : measure({ ...(n.t === 'text' ? n : {}), text: t.value || ' ', fs }),")
r("width:${Math.max(n.t === 'slot' ? n.w : 0, m.w + fs) * view.z}px;","width:${(n.raw != null ? n.bw : Math.max(n.t === 'slot' ? n.w : 0, m.w + fs)) * view.z}px;white-space:${n.raw != null ? 'pre-wrap' : 'pre'};overflow-wrap:break-word;")
r("  if (v !== (i.text || '')) { if (!fresh) keep();","  if (v !== ((i.raw != null ? i.raw : i.text) || '')) { if (!fresh) keep();")
r("addEventListener('dblclick', (e) => { const g = e.target.closest('[data-id]'), i = g && by(+g.dataset.id), f = e.target.dataset?.frame;","addEventListener('dblclick', (e) => { const tg = document.elementFromPoint(e.clientX, e.clientY) || e.target, g = tg.closest('[data-id]'), i = g && by(+g.dataset.id), f = tg.dataset?.frame;")
r("if (i.t === 'text') { n.fs = Math.max(6, +(i.fs * qy).toFixed(1)); Object.assign(n, measure(n)); } return n; }) }; return draw();","if (i.t === 'text') { if (k === 'e' || k === 'w') Object.assign(n, boxText(i, Math.max(40, (i.bw || i.w) * qx))); else { n.fs = Math.max(6, +(i.fs * qy).toFixed(1)); Object.assign(n, i.raw != null ? boxText({ ...i, fs: n.fs }, Math.max(40, i.bw * qy)) : measure(n)); } } return n; }) }; return draw();")
r("if (k.length === 2 || (l[0].t !== 'text' && (k === 'n' || k === 's' ? w : h) > 40))","if (k.length === 2 || (l[0].t === 'text' ? (k === 'e' || k === 'w') && l.length === 1 : (k === 'n' || k === 's' ? w : h) > 40))")
r("return { w: Math.max(12, Math.ceil(Math.max(...l.map((s) => mc.measureText(s).width)))),","return { w: i.bw || Math.max(12, Math.ceil(Math.max(...l.map((s) => mc.measureText(s).width)))),")
r("patch(new Set([id]), (q) => ({ text: v, lw: undefined, ...(q.t === 'text' ? measure({ ...q, text: v }) : {}) }));","patch(new Set([id]), (q) => (q.t === 'text' && q.raw != null ? boxText({ ...q, raw: v }, q.bw) : { text: v, lw: undefined, ...(q.t === 'text' ? measure({ ...q, text: v }) : {}) }));")
r("{ icon: 'phone', text: 'Новый мобильный экран, 390 × 844', fn: () => newFrame(true) },","{ icon: 'phone', text: 'Новый мобильный экран, 390 × 844', fn: () => newFrame(true) }, { text: 'Новая страница, 1920', fn: () => { newFrame(false); patch(new Set([cur]), () => ({ w: 1920 })); fit(); } }, { text: 'Название и размер артборда', fn: () => sizeDlg() },")
r("function menu(from, items, up) {\n","function menu(from, items, up) {\n  if (!from.getClientRects().length && $('meB')) from = $('meB');\n")
r("$('chat').hidden = false; $('sayIn').placeholder","chatOn(true, true); $('sayIn').placeholder")
r("mNode.style.left = clamp(r.left, 8, innerWidth - m.width - 8) + 'px';","mNode.style.left = clamp(r.left + m.width > innerWidth - 8 ? r.right - m.width : r.left, 8, innerWidth - m.width - 8) + 'px';")
r("function closeChat() { $('chat').hidden = true; noteFor = null; }","function closeChat() { noteFor = null; $('sayIn').placeholder = 'Опиши, что изменить'; $('sayIn').blur(); }")
s=s.replace("tell('Тут нет картинки. Наведи на неё на сайте и нажми плюс.'","tell(NOIMG()")
r("  const l = await files(fs); return l.length ? { imgs: l } : {};","  if (/^https?:/.test(uri || '') && globalThis.chrome?.runtime?.id) try { tell('Ищу картинку по ссылке', true); const q = await chrome.runtime.sendMessage({ t: 'og', url: uri }); $('say').hidden = true; if (q?.img) return { imgs: [{ ...(await take(q.img, host(uri))), url: uri }] }; } catch {}\n  const l = await files(fs); return l.length ? { imgs: l } : {};")
r("    if (figs && one) b('На слои',","    if (one && (one.t === 'slot' || one.t === 'text')) b('Рыба', 'Заполнить текстом-заглушкой: строки и выравнивание', () => loremMenu(one.id));\n    if (figs && one) b('На слои',")

r("const widths = () => { side.style.width = innerWidth > 820 ? clamp((innerWidth - 30) * (1 - split), 260, innerWidth - 470) + 'px' : ''; $('app').classList.toggle('right', swapped); over(); };","const widths = () => { const big = innerWidth > 600, v = big && dockV(); side.style.width = big && !v ? clamp((innerWidth - 30) * (1 - split), 260, innerWidth - 470) + 'px' : ''; side.style.height = v ? clamp((innerHeight - 30) * (1 - split), 60, innerHeight - 320) + 'px' : !big && sideH() ? clamp(sideH(), 52, innerHeight - 240) + 'px' : ''; $('app').classList.toggle('right', swapped); $('app').classList.toggle('vert', v); over(); };")
r("const k = (q.clientX - 10) / (innerWidth - 30); split = clamp(swapped ? 1 - k : k, .3, .82);","if (innerWidth <= 600) { try { localStorage.sideH = Math.round(clamp(innerHeight - q.clientY - 8, 52, innerHeight - 240)); } catch {} return widths(); } const k = dockV() ? (q.clientY - 10) / (innerHeight - 30) : (q.clientX - 10) / (innerWidth - 30); split = clamp(swapped ? 1 - k : k, .22, .94);")
r("$('md').hidden = !m; stage.hidden = m;","$('md').hidden = !m; stage.hidden = m; $('page').hidden = true; $('vP').setAttribute('aria-pressed', false);")
r("$('vM').textContent = (f.m ? 'app' : slug(f.name)) + '.md';","$('vM').textContent = (f.m ? 'app' : slug(f.name)) + '.md'; if (!$('page').hidden) pgDraw();")
r("menu($('give'), [{ icon: 'dup', text: 'Скопировать бриф и скачать картинку', fn: giveCopy }","menu($('give'), [{ text: 'Собрать страницу', fn: () => buildPage('art') }, null, { icon: 'dup', text: 'Скопировать бриф и скачать картинку', fn: giveCopy }")
r("    if (one && (one.t === 'slot' || one.t === 'text')) b('Рыба',","    if (one && one.t === 'text') b(styleName(one), 'Стиль текста: H1, H2, H3, Body, Small', () => styleMenu(one.id));\n    if (one && (one.t === 'slot' || one.t === 'text')) b('Рыба',")
# 0.8: комментарии с ссылкой и пометкой «анимация»
r("    b(ic('chat'), 'Заметка к блоку', () => openChat(true));","    b(ic('chat'), 'Комментарий для Claude (N)', () => cmOpen());")
assert sum('i.note' in l and 'patch(' not in l for l in s.split('\n'))==6
s='\n'.join(l.replace('i.note','cmt(i)') if 'i.note' in l and 'patch(' not in l else l for l in s.split('\n'))
r("sec('Указания', wide)","sec('Анимации', motions(f, l)) + sec('Указания', [...(cmt(f) ? ['- ' + cmt(f)] : []), ...wide])")
r("note: slot.note || '', ","note: slot.note || '', ...(slot.link ? { link: slot.link } : {}), ...(slot.mo ? { mo: 1 } : {}), ")
# 0.9: обрезка по артборду, цвет артборда, текст: кегль, жирность, курсив
r("function draw() {\n  relink();","const clipDefs = document.createElementNS(NS, 'defs');\nfunction draw() {\n  relink();")
r("  const list = [...frames(), ...S.items.filter((i) => i.t !== 'frame')], live2 = new Set();\n  let prev = null;","  const fr = frames(), list = [...fr, ...S.items.filter((i) => i.t !== 'frame')], live2 = new Set(), ck = fr.map((f) => [f.id, f.x, f.y, f.w, f.h].join()).join(';');\n  if (clipDefs.parentNode !== world) world.prepend(clipDefs);\n  if (clipDefs.dataset.k !== ck) { clipDefs.dataset.k = ck; clipDefs.innerHTML = fr.map((f) => `<clipPath id=\"cf${f.id}\" clipPathUnits=\"userSpaceOnUse\"><rect x=\"${f.x}\" y=\"${f.y}\" width=\"${f.w}\" height=\"${f.h}\"/></clipPath>`).join(''); }\n  let prev = clipDefs;")
r("if (!r) { r = { g: document.createElementNS(NS, 'g') }; r.g.dataset.id = i.id; nodes.set(i.id, r); }","if (!r) { r = { g: document.createElementNS(NS, 'g') }; r.g.dataset.id = i.id; r.c = i.t === 'frame' ? r.g : document.createElementNS(NS, 'g'); if (r.c !== r.g) r.c.append(r.g); nodes.set(i.id, r); }")
r("    const want = prev ? prev.nextSibling : world.firstChild;\n    if (want !== r.g) world.insertBefore(r.g, want);\n    prev = r.g;","    const own = i.t === 'frame' || i.a ? 0 : (fr.find((f) => inside(i, f)) || {}).id || 0;\n    if (r.own !== own) { r.own = own; if (own) r.c.setAttribute('clip-path', `url(#cf${own})`); else r.c.removeAttribute('clip-path'); }\n    const want = prev.nextSibling;\n    if (want !== r.c) world.insertBefore(r.c, want);\n    prev = r.c;")
r("if (!live2.has(id)) { r.g.remove(); nodes.delete(id); }","if (!live2.has(id)) { r.c.remove(); nodes.delete(id); }")
r(".map((i) => `<g id=\"${esc(i.name || i.text || NAMES[i.t] || 'item')}\" transform=\"translate(${i.x} ${i.y})\">${inner(i)}</g>`).join('') + '</svg>' }; };",".map((i) => { const own = i.t === 'frame' || i.a ? null : fs.find((f) => inside(i, f)); return `<g${own ? ` clip-path=\"url(#xc${own.id})\"` : ''}><g id=\"${esc(i.name || i.text || NAMES[i.t] || 'item')}\" transform=\"translate(${i.x} ${i.y})\">${inner(i)}</g></g>`; }).join('') + '<defs>' + fs.map((f) => `<clipPath id=\"xc${f.id}\" clipPathUnits=\"userSpaceOnUse\"><rect x=\"${f.x}\" y=\"${f.y}\" width=\"${f.w}\" height=\"${f.h}\"/></clipPath>`).join('') + '</defs></svg>' }; };")
r("const show = l.length && !drag && !editing && tool === 'move' && !(l.length === 1 && l[0].t === 'frame');","const show = l.length && !drag && !editing && tool === 'move';")
r("+ (i.fs || '')).join()","+ (i.fs || '') + (i.fw || '') + (i.it || '')).join()",2)
r("if (one && one.t === 'text') b(styleName(one), 'Стиль текста: H1, H2, H3, Body, Small', () => styleMenu(one.id));","if (l.every((i) => i.t === 'text')) textCtl(l, b);")
r("const c = (l.find((i) => i.t !== 'img') || {}).fill || '#c9cfd0', inp","const c = (l.find((i) => i.t !== 'img') || {}).fill || (l[0].t === 'frame' ? '#ffffff' : l[0].t === 'text' ? '#16181a' : '#c9cfd0'), inp")
r("ctxB.append(el('label', { className: 'col', title: 'Цвет' }, s, inp));","ctxB.append(el('label', { className: 'col', title: one && one.t === 'frame' ? 'Цвет артборда' : 'Цвет' }, s, inp));")
r("    b(ic('chat'), 'Комментарий для Claude (N)', () => cmOpen());\n    b(ic('dup'), 'Дублировать (Cmd+D)', dup);\n    b(ic('trash'), 'Удалить', del);","    if (one && one.t === 'frame') b('Размер', 'Название и размер артборда', () => { cur = one.id; sizeDlg(); });\n    b(ic('chat'), 'Комментарий для Claude (N)', () => cmOpen());\n    if (!(one && one.t === 'frame')) { b(ic('dup'), 'Дублировать (Cmd+D)', dup); b(ic('trash'), 'Удалить', del); }")
r("ctxB.style.top = (y > TOPY + 50 ? y - 50 : Math.min(y + bb.h * view.z + 40, stage.clientHeight - 130)) + 'px';","ctxB.style.top = (l.length === 1 && l[0].t === 'frame' ? (y > TOPY + 80 ? y - 74 : y + 10) : y > TOPY + 50 ? y - 50 : Math.min(y + bb.h * view.z + 40, stage.clientHeight - 130)) + 'px';")
r("font-weight=\"${wt(i)}\" fill=","font-weight=\"${wt(i)}\"${i.it ? ' font-style=\"italic\"' : ''} fill=")
r("const measure = (i) => { mc.font = `${wt(i)} ${i.fs}px ${fam(i)}`;","const measure = (i) => { mc.font = `${i.it ? 'italic ' : ''}${wt(i)} ${i.fs}px ${fam(i)}`;")
r("font:${n.t === 'text' ? wt(n) : 400} ${fs * view.z}px","font:${n.it ? 'italic ' : ''}${n.t === 'text' ? wt(n) : 400} ${fs * view.z}px")
r("», кегль ${i.fs} (","», кегль ${i.fs}${i.fw ? ', жирность ' + i.fw : ''}${i.it ? ', курсив' : ''} (")
r("Артборд ${fs[0].w} × ${fs[0].h}.`)","Артборд ${fs[0].w} × ${fs[0].h}.${fs[0].fill ? ' Фон артборда ' + fs[0].fill + '.' : ''}`)")
r("body += `\\n# ${f.name}\\n${f.w} × ${f.h}\\n`;","body += `\\n# ${f.name}\\n${f.w} × ${f.h}${f.fill ? ', фон ' + f.fill : ''}\\n`;")
# 0.10: клипы в лотке и на артборде, архив с брифом
r("pic.onclick = (e) => { if (e.detail === 0) put(T); };","pic.onclick = (e) => { if (e.detail === 0) put(T); }; if (T.frames) clipCard(pic, T);")
r("{ icon: 'trash', text: 'Убрать из лотка', fn:","...(T.frames ? clipMenu(T) : []), { icon: 'trash', text: 'Убрать из лотка', fn:")
r("add2 = [{ id: nid++, t: 'img', src: T.src, ...m, ...box,","add2 = [{ id: nid++, t: 'img', src: T.src, ...(T.frames ? { frames: T.frames, dur: T.dur } : {}), ...m, ...box,")
r(": ''}/>`;\n  return '';\n};",": ''}/>${i.frames ? clipBadge(w, h) : ''}`;\n  return '';\n};")
r("${i.parts ? 'Блок-референс' : 'Картинка-референс'}","${i.parts ? 'Блок-референс' : i.frames ? `Клип-референс анимации (${i.frames.length} кадров за ${i.dur} с, раскадровка ${clipFile(i)})` : 'Картинка-референс'}")
r("{ text: `Скачать ${n}.md`, fn:","...(clipsOf(by(cur)).length ? [{ text: 'Скачать бриф с клипами, zip', fn: givePack }] : []), { text: `Скачать ${n}.md`, fn:")
# 0.11: поворот, модель в меню сборки
r("    if (!r.i || r.i.x !== i.x || r.i.y !== i.y) r.g.setAttribute('transform', `translate(${i.x} ${i.y})`);","    if (!r.i || r.i.x !== i.x || r.i.y !== i.y || r.i.rot !== i.rot || r.i.w !== i.w || r.i.h !== i.h) r.g.setAttribute('transform', `translate(${i.x} ${i.y})` + (i.rot ? ` rotate(${i.rot} ${i.w / 2} ${i.h / 2})` : ''));")
r("transform=\"translate(${i.x} ${i.y})\">${inner(i)}</g></g>`; })","transform=\"translate(${i.x} ${i.y})${i.rot ? ` rotate(${i.rot} ${i.w / 2} ${i.h / 2})` : ''}\">${inner(i)}</g></g>`; })")
r("fill=\"none\" stroke=\"#0a84ff\" stroke-width=\"${w}\"/>`; };","fill=\"none\" stroke=\"#0a84ff\" stroke-width=\"${w}\"${b.rot ? ` transform=\"rotate(${b.rot} ${x + b.w * view.z / 2} ${y + b.h * view.z / 2})\"` : ''}/>`; };")
r("    o += bx(b, 1.5);\n    const c = { nw:","    const rt = l.length === 1 && l[0].rot ? l[0].rot : 0; if (rt) o += `<g transform=\"rotate(${rt} ${x + w / 2} ${y + h / 2})\">`;\n    o += bx(b, 1.5);\n    const c = { nw:")
r("-resize\"/>`;\n  }\n  for (const g of guides)","-resize\"/>`;\n    if (rt) o += '</g>';\n  }\n  for (const g of guides)")
r("const b = d.b, k = d.h; let x0 = b.x, y0 = b.y, x1 = b.x + b.w, y1 = b.y + b.h;","const b = d.b, k = d.h; let x0 = b.x, y0 = b.y, x1 = b.x + b.w, y1 = b.y + b.h; const rot1 = d.l.size === 1 ? ([...d.l.values()][0].rot || 0) : 0; if (rot1) { const a = -rot1 * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); [dx, dy] = [dx * c - dy * s, dx * s + dy * c]; }")
r("} return n; }) }; return draw();\n  }\n  if (d.m === 'marq')","} return rot1 ? rotFix(i, n, k) : n; }) }; return draw();\n  }\n  if (d.m === 'marq')")
r("+ (i.fw || '') + (i.it || '')).join()","+ (i.fw || '') + (i.it || '') + (i.rot || '')).join()",2)
r("    if (one && one.t === 'frame') b('Размер',","    if (one && one.rot) rotCtl(one);\n    if (one && one.t === 'frame') b('Размер',")
r("  const bb = bbox(l), [x, y] = scr(bb.x, bb.y), W = stage.clientWidth, w = ctxB.offsetWidth;","  const bb = l.length === 1 && l[0].rot ? rotBox(l[0]) : bbox(l), [x, y] = scr(bb.x, bb.y), W = stage.clientWidth, w = ctxB.offsetWidth;")
r("${R(i.w)} × ${R(i.h)}`;","${R(i.w)} × ${R(i.h)}${i.rot ? ', поворот ' + R(i.rot) + '°' : ''}`;")
r("[{ text: 'Собрать страницу', fn: () => buildPage('art') }, null,","[{ text: 'Собрать страницу', fn: () => buildPage('art') }, { text: 'Модель: ' + modelName(), fn: () => setTimeout(() => modelMenu($('give')), 0) }, null,")
# 0.12: стили с сайта, проекты и категории, правки клиента, свои картинки
r("const m = { tid: T.id, from: T.name || '', url: T.url || '', tags: T.tags || [],","const m = { tid: T.id, from: T.name || '', url: T.url || '', tags: T.tags || [], ...(T.css ? { css: T.css } : {}),")
r("  S = { ...S, items: [...S.items, ...add2] }; grow(); sel = new Set(add2.map((i) => i.id)); draw(); save();\n}","  S = { ...S, items: [...S.items, ...add2] }; grow(); sel = new Set(add2.map((i) => i.id)); draw(); save(); shelfUse(T);\n}")
r("for (const T of tray) { if (filter && !T.tags.includes(filter)) continue;","for (const T of tray) { if ((filter && !T.tags.includes(filter)) || !shelfOk(T)) continue;")
r("...(T.frames ? clipMenu(T) : []), { icon: 'trash', text: 'Убрать из лотка', fn:","...shelfMenu(T, more), ...(T.frames ? clipMenu(T) : []), { icon: 'trash', text: 'Убрать из лотка', fn:")
r("function undoTray(old) { tell('Лоток пуст.');","function undoTray(old, say) { tell(say || 'Лоток пуст.');")
# тащить картинку можно и в окно, а из окна обратно на артборд
r("function lift(e, T) {","function lift(e, T, still) {")
r("if (!go) put(T); else if (hit(q)) put(T, pt(q)); };","if (!go) { if (!still) put(T); return; } const d = !still && wnZone(q.clientX, q.clientY); if (d) wnAdd(picW(clean(T)), d); else if (hit(q)) put(T, pt(q)); };")
r("stage.classList.toggle('over', hit(q)); };\n  const up = (q) =>","stage.classList.toggle('over', hit(q) && !wnZone(q.clientX, q.clientY)); };\n  const up = (q) =>")
r("    box.append(el('div', { className: 'card' }, pic, el('div', { className: 'meta' }, tg, more)));","    box.append(shelfCard(T, el('div', { className: 'card' }, pic, el('div', { className: 'meta' }, tg, more))));")
r(": 'Картинка-референс'}${i.name ? ' на место «' + i.name + '»' : ''} (${place(i, f)})\\n   Взять: ${i.tags?.length ? i.tags.map((t) => TAKE[t]).join(', ') : 'общее направление'}`",": i.gen ? 'Своя картинка, вставить в страницу как есть, адрес img:' + i.id : 'Картинка-референс'}${i.name ? ' на место «' + i.name + '»' : ''} (${place(i, f)})${i.gen ? '' : '\\n   Взять: ' + (i.tags?.length ? i.tags.map((t) => TAKE[t]).join(', ') : 'общее направление')}`")
r("(i.from ? `\\n   Источник: ${i.from}${i.url ? ' ' + i.url : ''}` : '')","(i.from ? `\\n   Источник: ${i.from}${i.url ? ' ' + i.url : ''}` : '') + (i.css ? '\\n   Стили с сайта: ' + cssLine(i.css) : '')")
r("sec('Анимации', motions(f, l)) + sec('Указания',","sec('Анимации', motions(f, l)) + sec('Правки от клиента', fbLines()) + sec('Указания',")
r("{ text: 'Модель: ' + modelName(), fn: () => setTimeout(() => modelMenu($('give')), 0) }, null,","{ text: 'Модель: ' + modelName(), fn: () => setTimeout(() => modelMenu($('give')), 0) }, { text: 'Сгенерировать картинки', fn: () => genOpen() }, null,")
# 0.13: вкладки панели, текст-рыба рамкой, правка брифа, док снизу, развернуть окно, библиотека
r("if (tool === 'text') { const i = add({ t: 'text', x: R(p.x), y: R(p.y - 20), w: 20, h: 48, fs: 40, text: '' }); setTool('move'); sel = new Set([i.id]); stage.releasePointerCapture(e.pointerId); setTimeout(() => edit(i.id, true)); return; }","if (tool === 'text') { textDown(e, p); return; }")
r("if (!$('md').hidden) $('md').textContent = brief();","sideSync(); if (!$('md').hidden) mdDraw();",2)
r("if (m) $('md').textContent = brief(); else over();","if (m) mdDraw(true); else over();")
r("if (one && (one.t === 'slot' || one.t === 'text')) b('Рыба', 'Заполнить текстом-заглушкой: строки и выравнивание', () => loremMenu(one.id));","if (one && (one.t === 'slot' || one.t === 'text')) loCtl(one, b);")
k="(i.it || '') + (i.rot || '')).join()"; assert s.count(k)>=1,s.count(k); s=s.replace(k,"(i.it || '') + (i.rot || '') + (i.al || '') + (i.raw ? i.text.split('\\n').length : '')).join()")
r("side.style.height = v ? clamp((innerHeight - 30) * (1 - split), 60, innerHeight - 320) + 'px'","side.style.height = v ? clamp(sideVH() || 250, 60, innerHeight - 320) + 'px'")
r("const k = dockV() ? (q.clientY - 10) / (innerHeight - 30) : (q.clientX - 10) / (innerWidth - 30); split = clamp(swapped ? 1 - k : k, .22, .94); widths();","if (dockV()) { try { localStorage.sideVH = Math.round(clamp(swapped ? q.clientY - 14 : innerHeight - q.clientY - 14, 60, innerHeight - 320)); } catch {} return widths(); } const k = (q.clientX - 10) / (innerWidth - 30); split = clamp(swapped ? 1 - k : k, .22, .94); widths();")
r("'Группа (Cmd+G)', group);","'Группа (Cmd+G)', group);\n    if (l.length && l.every((i) => i.t !== 'frame')) libBtn(b);")
r("un = [...own.filter((i) => i.t !== 'text' && i.t !== 'pen')]; any = any || l.length > 0;","un = [...own.filter((i) => i.t !== 'text' && i.t !== 'pen' && !(i.lm && i.gid))]; any = any || l.length > 0;\n    for (const g of uniq(own.map((i) => i.lm && i.gid))) { const p = own.filter((i) => i.lm && i.gid === g); un.push({ ...bbox(p), id: p[0].id, t: 'lmod', name: p[0].lm, pg: p[0].pg, n: p.length }); }")
r("    const row = (i, n) => {\n","    const row = (i, n) => {\n      if (i.t === 'lmod') return i.pg ? `${n + 1}. Секция «${i.name}» с уже собранной страницы (${place(i, f)})\\n   Сохрани её вид и тексты, меняй только то, о чём сказано в заметках` : `${n + 1}. Секция «${i.name}» из библиотеки (${place(i, f)})\\n   Каркас секции: состав и расположение как на картинке, её тексты в списке ниже`;\n")
r("pens = own.filter((i) => i.t === 'pen')","pens = own.filter((i) => i.t === 'pen' && !(i.lm && i.gid))")
r("if (m.t === 'saved' && m.me !== ME && !document.hasFocus() && !drag && !editing) restore();","if (m.t === 'saved' && m.me !== ME && !document.hasFocus() && !drag && !editing) { await restore(); pjSync(); }")
# 0.21: страница по ссылке. Градиенты, тени и разные скругления у прямоугольников, прозрачность и фильтры у картинок, интервалы у текста
r("const inner = (i) => {\n","""const gen = /^(serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-[\\w-]+|emoji|math)$/;
let grN = 0; const grad = (i) => { const g = i.gr; if (!g || g.f !== i.fill) return null; const id = 'gr' + ++grN, st = g.s.map(([c, o, p]) => `<stop offset="${p}" stop-color="${c}" stop-opacity="${o}"/>`).join(''); if (g.k === 'r') return [`url(#${id})`, `<defs><radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${g.a[0] * i.w} ${g.a[1] * i.h}) scale(${i.w * .7071} ${i.h * .7071})">${st}</radialGradient></defs>`]; const a = g.a * Math.PI / 180, l = (Math.abs(i.w * Math.sin(a)) + Math.abs(i.h * Math.cos(a))) / 2, x = Math.sin(a) * l, y = -Math.cos(a) * l; return [`url(#${id})`, `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${i.w / 2 - x}" y1="${i.h / 2 - y}" x2="${i.w / 2 + x}" y2="${i.h / 2 + y}">${st}</linearGradient></defs>`]; };
const rrPath = (x, y, w, h, r) => { const m = Math.min(w, h) / 2, [a, b, c, d] = r.map((v) => clamp(v, 0, Math.max(0, m))); return `M${x + a} ${y}H${x + w - b}A${b} ${b} 0 0 1 ${x + w} ${y + b}V${y + h - c}A${c} ${c} 0 0 1 ${x + w - c} ${y + h}H${x + d}A${d} ${d} 0 0 1 ${x} ${y + h - d}V${y + a}A${a} ${a} 0 0 1 ${x + a} ${y}Z`; };
const webRect = (i, fill) => { const { w, h } = i, r = i.rr || Array(4).fill(i.r || 0), g = grad(i), op = i.op ?? 1; return (g ? g[1] : '') + (i.sh || []).slice().reverse().map(([x, y, b, s, c, o]) => w + 2 * s > 0 && h + 2 * s > 0 ? `<path d="${rrPath(x - s, y - s, w + 2 * s, h + 2 * s, r.map((v) => (v ? Math.max(0, v + s) : 0)))}" fill="${c}" fill-opacity="${o * Math.min(1, op)}"${b ? ` style="filter:blur(${b / 2}px)"` : ''}/>` : '').join('') + `<path d="${rrPath(0, 0, w, h, r)}" fill="${g ? g[0] : fill}"${op < 1 ? ` fill-opacity="${op}"` : ''}${i.st ? ` stroke="${i.st}" stroke-width="${i.sw}"${i.so ? ` stroke-opacity="${i.so}"` : ''}` : ''}${i.fl ? ` style="filter:${esc(i.fl)}"` : ''}/>`; };
const inner = (i) => {
""")
r("  if (i.t === 'rect') return `<rect","  if (i.t === 'rect' && (i.gr || i.sh || i.rr || i.fl || i.so)) return webRect(i, fill);\n  if (i.t === 'rect') return `<rect")
r("const fam = (i) => (i.ff ? `'${i.ff}', ` : '') + FONT","const fam = (i) => (i.ff ? (gen.test(i.ff) ? i.ff : `'${i.ff}'`) + ', ' : '') + FONT")
r("${i.r ? ` style=\"clip-path:inset(0 round ${i.r}px)\"` : ''}/>${i.frames","${i.op != null && i.op < 1 ? ` opacity=\"${i.op}\"` : ''}${i.r || i.rr || i.fl ? ` style=\"${i.r || i.rr ? `clip-path:inset(0 round ${i.rr ? i.rr.map((v) => v + 'px').join(' ') : i.r + 'px'});` : ''}${i.fl ? 'filter:' + esc(i.fl) : ''}\"` : ''}/>${i.frames")
r("X = i.al === 'c' ? w / 2 : 0; return `<rect width=\"${w}\" height=\"${h}\" fill=\"transparent\"/><text","X = i.al === 'c' ? w / 2 : 0, g = i.gr && grad(i); return `<rect width=\"${w}\" height=\"${h}\" fill=\"transparent\"/>${g ? g[1] : ''}<text${i.ls ? ` letter-spacing=\"${i.ls}\"` : ''}${i.un ? ' text-decoration=\"underline\"' : ''}${i.fv ? ` style=\"${esc(i.fv)}\"` : ''}")
r(" fill=\"${i.fill || '#16181a'}\"${i.op != null"," fill=\"${g ? g[0] : i.fill || '#16181a'}\"${i.op != null")
r("lengthAdjust=\"spacingAndGlyphs\"","lengthAdjust=\"${i.web ? 'spacing' : 'spacingAndGlyphs'}\"")
r("function put(T, p) {\n","function put(T, p, top) {\n  const on = !top && !T.parts && (p ? webHit(p) : webSel()); if (on) return webSwap(on, T, p);\n")
r("const ids = expand(new Set([i.id]));\n","const ids = deepIds(i, e);\n")
r("i.t === 'text' && !i.bk)","i.t === 'text' && !i.bk && !i.web)")
r("  if (/^<svg[\\s>]/i.test(sv)","  if (webUrl(sv)) { e.preventDefault(); return webPaste(sv); }\n  if (/^<svg[\\s>]/i.test(sv)")
r("viewBox=\"${b.x - g} ${b.y - g} ${b.w + g * 2} ${b.h + g * 2}\">` + (g ?","viewBox=\"${b.x - g} ${b.y - g} ${b.w + g * 2} ${b.h + g * 2}\">` + webCss(fs) + (g ?")
r("stage.classList.toggle('over', hit(q) && !wnZone(q.clientX, q.clientY));","stage.classList.toggle('over', hit(q) && !wnZone(q.clientX, q.clientY)); webAim(hit(q) ? q : null);")
# 0.21.1: сохранение. Строки хранилища из base заменяет src/save.js
a=s.index("let dbp = null, saveT = 0;"); b=s.index("$('trayAdd').innerHTML = ic('plus');",a); s=s[:a]+open(ROOT+'save.js',encoding='utf8').read()+s[b:]
r("restore(true).then(async () => {","const svFirst = restore(true); svFirst.then(async () => {"); r("await trayLoad(); });\n/* пока Набросок","await trayLoad(); }).catch(() => {});\n/* пока Набросок")
r("if (m.t === 'saved' && m.me !== ME && !document.hasFocus() && !drag && !editing) { await restore(); pjSync(); }","if (m.t === 'saved' && m.me !== ME && m.pj === PJ.cur) { SV.stale = m.rev || 'x'; svCatch(); }\n  if (m.t === 'pj' && m.me !== ME) pjSync();")
s=s.rstrip(); assert s.endswith('}'); s=s[:-1]+''.join(open(ROOT+f,encoding='utf8').read() for f in ('more.js','windows.js','result.js','link.js','web.js','copy.js','glass.js'))+'}\n'
r("Начни собирать, бриф сложится сам.\\n') + body","Начни собирать, бриф сложится сам.\\n') + sec('Контекст проекта', ctxLines()) + body")
r("l.filter((q) => q.t === 'img' && !q.bk)) { if (n >= 8)","l.filter((q) => q.t === 'img' && !q.bk && (!q.web || q.nw))) { if (n >= 8)")
r("lit?.classList.add('over'); } return z; };","lit?.classList.add('over'); } webAim(z === stage ? { clientX: p.x, clientY: p.y } : null); return z; };")
r("{ icon: 'link', text: 'Вставить артборд из Figma', key: 'Cmd+V',","{ icon: 'tab', text: 'Взять готовую страницу по ссылке', key: 'Cmd+V', fn: () => tell('Скопируй адрес страницы, кликни сюда и нажми Cmd+V. Вся страница ляжет на артборд слоями.') }, { icon: 'link', text: 'Вставить артборд из Figma', key: 'Cmd+V',")
open(O+'app.js','w',encoding='utf8').write(s)
s=open(B+'app.html',encoding='utf8').read()
r('<button class="dd" id="trayMore" aria-haspopup="menu"><span id="count">Лоток</span></button><div class="sp"></div>','<div class="seg" id="sideSeg"><button id="tTray" aria-pressed="true"><span id="count">Лоток</span></button><button id="tTalk" aria-pressed="false">Claude</button></div><button class="dd" id="trayMore" aria-haspopup="menu"><span>Сайты</span></button><div class="sp"></div><button class="ib" id="cfgBtn" title="Настройки: ключ Claude, токен Figma, язык голоса" aria-label="Настройки"></button>')
r('<div id="cards" hidden></div>','<div id="cards" hidden></div>\n<div id="talk" hidden><div id="log" aria-live="polite"></div></div>\n<button id="lazy" class="dark" title="Claude сам придумает структуру по этим картинкам">Собрать страницу из лотка</button>')
r('<button id="vM"','<button id="vP" aria-pressed="false" title="Готовая страница и её код">Страница</button><button id="vM"')
r('<div id="md" hidden>','''<div id="page" hidden>
<div id="pgNone"><h2>Страница соберётся здесь</h2><p>Сначала Claude задаст несколько вопросов о проекте, потом сверстает страницу по наброску и твоим ответам.</p>
<div class="row"><button class="dark" id="pgGo">Собрать по наброску</button><button class="plain" id="pgLazy">Собрать из лотка</button><button class="plain" id="pgCtx0" hidden>Контекст и файлы MD</button></div>
<small>По наброску: учту блоки, пометки «что взять» и готовые секции из Figma. Из лотка: только по картинкам, если лень раскладывать.</small></div>
<div id="pgHave" hidden><div id="pgBar"><div class="seg"><button id="pgV" aria-pressed="true">Вид</button><button id="pgC" aria-pressed="false">Код</button></div><span id="pgStat" role="status"></span><div class="sp"></div><button id="pgRe" class="dd" aria-haspopup="menu"><span>Пересобрать</span></button><button id="pgCopy" class="dd"><span>Копировать код</span></button><button id="pgDl" class="dd"><span>Скачать</span></button></div>
<iframe id="pgFrame" sandbox title="Собранная страница"></iframe><pre id="pgCode" hidden tabindex="0"></pre>
<form id="pgForm"><input id="pgIn" autocomplete="off" placeholder="Что поменять: «сделай заголовок крупнее»" aria-label="Что поменять на странице"><button class="dark">Ок</button></form></div></div>
<div id="md" hidden>''')
r('<link rel="stylesheet" href="app.css">','<link rel="stylesheet" href="app.css">\n<link rel="stylesheet" href="more.css">')
r('<script src="app.js"></script>','''<div id="cg" hidden></div>
<dialog id="sz" aria-labelledby="szT"><form method="dialog"><h2 id="szT">Артборд</h2><label>Название<input id="szN" maxlength="60" autocomplete="off"></label><div class="pre"><button type="button" data-w="1920">1920</button><button type="button" data-w="1440">1440</button><button type="button" data-w="1280">1280</button><button type="button" data-w="768">768</button><button type="button" data-w="390">390</button></div><div class="two"><label>Ширина<input id="szW" type="number" min="200" max="6000" step="1" inputmode="numeric"></label><label>Высота<input id="szH" type="number" min="200" max="30000" step="1" inputmode="numeric"></label></div><div class="row"><button type="button" id="szNo" class="plain">Отмена</button><button value="ok" class="dark">Применить</button></div></form></dialog>
<dialog id="cfg" aria-labelledby="cfgT"><form method="dialog"><h2 id="cfgT">Настройки</h2>
<label>Ключ Claude API<input id="cKey" type="password" autocomplete="off" spellcheck="false" placeholder="sk-ant-..."><small>Нужен для чата и голоса. Оплачивается отдельно от подписки Claude. <a href="https://platform.claude.com/settings/keys" target="_blank" rel="noopener">Где взять ключ</a></small></label>
<label>Модель<select id="cModel"><option value="claude-sonnet-5-6">Sonnet 5.6, быстрый</option><option value="claude-opus-5-6">Opus 5.6, самый умный</option><option value="claude-haiku-5-5">Haiku 5.5, самый дешёвый</option></select></label>
<label>Токен Figma<input id="cFig" type="password" autocomplete="off" spellcheck="false" placeholder="figd_..."><small>Для точной вставки артбордов и разбора на слои. В Figma: Settings, Security, Personal access tokens, право «File content: Read». <a href="https://www.figma.com/settings" target="_blank" rel="noopener">Открыть Figma</a></small></label>
<label>Язык голоса<select id="cLang"><option value="ru-RU">Русский</option><option value="uk-UA">Українська</option><option value="en-US">English</option></select></label>
<p class="fine">Ключ и токен лежат только в этом браузере и уходят только в Claude API и Figma API. С кодом доступа запросы к Claude и картинкам идут через сервер Nabro.</p>
<div class="row"><button type="button" id="cNo" class="plain">Отмена</button><button value="ok" class="dark">Сохранить</button></div></form></dialog>
<script src="app.js"></script>''')
r('<li>Или просто перетащи картинку сюда</li>','<li>Или тащи картинку прямо на артборд, даже если сайт это запрещает</li>')
r('<li>Артборд из Figma: Cmd+C там, Cmd+V здесь</li>','<li>Артборд из Figma: Cmd+C там, Cmd+V здесь, или вставь ссылку на него</li>')
r('<div class="row"><button type="button" id="szNo"','<label class="clr">Цвет фона<input id="szC" type="color" value="#ffffff"></label><div class="row"><button type="button" id="szNo"')
r('<option value="claude-opus-5-6">Opus 5.6, самый умный</option>','<option value="claude-fable-5-2">Fable 5.2, самый умный</option><option value="claude-opus-5-6">Opus 5.6, сильный</option>')
r('<label>Язык голоса<select id="cLang">','<label>Ключ OpenAI для картинок и голоса<input id="cOai" type="password" autocomplete="off" spellcheck="false" placeholder="sk-..."><small>Нужен для картинок в пустых блоках и для голоса там, где браузер сам не распознаёт речь. Оплачивается в OpenAI.</small></label>\n<label>Модель картинок<input id="cImg" type="text" autocomplete="off" spellcheck="false" placeholder="gpt-image-2.5-flare"></label>\n<label>Язык голоса<select id="cLang">')
r('<label>Ключ Claude API<input id="cKey"','<label>Код доступа тестера<input id="cCode" type="text" autocomplete="off" spellcheck="false" placeholder="Код от автора"><small>Если автор дал тебе код, ключи ниже не нужны: чат, сборка страниц и картинки пойдут через общий доступ.</small></label><label>Ключ Claude API<input id="cKey"')
r('<label>Модель<select id="cModel">','<div class="row tst"><button type="button" id="cTest" class="plain">Проверить доступ</button><span id="cTestS" role="status"></span></div><label>Workspace ID<input id="cWs" type="text" autocomplete="off" spellcheck="false" placeholder="wrkspc_..."><small>Нужен, только если ключ выпущен на всю организацию. ID есть в Claude Console, раздел Workspaces.</small></label><label>Модель<select id="cModel">')
r('<link rel="stylesheet" href="app.css">','<link rel="stylesheet" href="glass-ui.css">\n<link rel="stylesheet" href="app.css">')
r('<link rel="stylesheet" href="more.css">','<link rel="stylesheet" href="more.css">\n<link rel="stylesheet" href="glass.css">')
r('<script src="app.js"></script>','<script src="glass-ui.js"></script>\n<script src="app.js"></script>')
open(O+'app.html','w',encoding='utf8').write(s)
import shutil; shutil.copy(B+'app.css',O+'app.css')
