
/* ===================== 0.22: стекло. Материал, линза, выпадающие списки и элементы форм берутся из Liquid Glass (src/glass), здесь только решается, что им становится ===================== */
if (GLS) document.documentElement.classList.add('glass');
/* иконки в шапках собираются в одну стеклянную группу */
for (const h of document.querySelectorAll('#board > .head, #tray > .head')) for (let n = h.firstElementChild; n; n = n.nextElementSibling) {
  if (!n.matches('.ib, .grip, #svB')) continue; const g = el('div', { className: 'hg' }); n.before(g); while (g.nextElementSibling?.matches('.ib, .grip, #svB')) g.append(g.nextElementSibling); n = g;
}
/* на телефоне Feedback остаётся иконкой (в расширении этой кнопки нет) */
if ($('fbBtn')) { const b = $('fbBtn'), t = b.textContent; b.title ||= t; b.innerHTML = ic('note') + `<span>${t}</span>`; }
/* шапка артборда ужимается по шагам, пока всё не поместится: сначала уходит Saved, потом подпись Feedback, имя проекта и Skills */
const headFit = () => { const b = $('board'), h = b.querySelector('.head'); b.classList.remove('c1', 'c2', 'c3', 'c4'); if (innerWidth <= 820) return; for (const c of ['c1', 'c2', 'c3', 'c4']) { const l = [...h.children].filter((n) => n.offsetWidth && !n.matches('.sp, canvas')); if (l.reduce((n, q) => n + q.offsetWidth + 8, 12) <= h.clientWidth) return; b.classList.add(c); } };
new ResizeObserver(headFit).observe($('board')); new MutationObserver(headFit).observe($('board').querySelector('.head'), { childList: true, characterData: true, subtree: true }); headFit();
const GLK = [['#zoomer, #ctx, #penopt, #pgZoom, #pgVs, #say, #pgSay, #recPill, .hg', 'panel'], ['#cm, #pgAsk, #pgPick, dialog, #tourBar', 'card'], ['.hot, .dark, dialog .plain', 'tinted'], ['#shelfBtn, #fbBtn, #pgNone .plain, #pgBar .tb', 'button']];
const GLA = '#projBtn, #frameBtn, #skillBtn, #catBtn, #trayMore', GLC = 'select, input[type=checkbox], input[type=range]', GLSEG = '.seg, #bar, #libT';
function glAdd(root) {
  const all = (q, fn) => { if (root.matches?.(q)) fn(root); root.querySelectorAll?.(q).forEach(fn); };
  all(GLA, (n) => NBG.anchor(n, false)); all('#askB', (n) => NBG.anchor(n, false, true)); all(GLSEG, (n) => NBG.lens(n, true)); for (const [q, k] of GLK) all(q, (n) => NBG.layer(n, k)); all(GLC, (n) => NBG.control(n));
}
if (GLS) {
  document.querySelectorAll('dialog').forEach((d) => { d.dataset.glassSkip = ''; }); $('svg').dataset.glassSkip = ''; $('ui').dataset.glassSkip = ''; $('pins').dataset.glassSkip = '';
  glAdd(document.body);
  new MutationObserver((l) => { let gone = false; for (const m of l) { if (m.target instanceof SVGElement) continue; for (const n of m.addedNodes) if (n instanceof HTMLElement && !(n instanceof HTMLCanvasElement) && n.isConnected) glAdd(n); gone = gone || m.removedNodes.length > 0; } if (gone) setTimeout(() => { for (const h of [...NBG.hosts()]) if (!h.isConnected) NBG.drop(h); }, 0); }).observe(document.body, { childList: true, subtree: true });
}
/* Библиотека снимает фон под стеклом с разметки, а доску из большого SVG она снимала бы слишком долго. Поэтому под стеклом лежит её лёгкая копия на canvas: на экране не видна, артборд и картинки остаются чистыми */
const MIR = { cv: el('canvas', { id: 'mir' }), th: new Map(), on: false };
function mirPic(i) {
  const src = i.src || (i.svg ? `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="${NS}" width="${i.vw}" height="${i.vh}" viewBox="0 0 ${i.vw} ${i.vh}">${i.svg}</svg>`)}` : ''), key = src.length > 200 ? src.length + src.slice(-120) + src.slice(400, 480) : src; if (!src) return null;
  if (MIR.th.has(key)) return MIR.th.get(key); MIR.th.set(key, null); if (MIR.th.size > 400) MIR.th.delete(MIR.th.keys().next().value);
  const m = new Image(); if (/^https?:/.test(src)) m.crossOrigin = 'anonymous';
  m.onload = () => { const k = Math.min(1, 256 / Math.max(m.naturalWidth, m.naturalHeight, 1)), c = el('canvas', { width: Math.max(1, R(m.naturalWidth * k)), height: Math.max(1, R(m.naturalHeight * k)) }), x = c.getContext('2d'); try { x.drawImage(m, 0, 0, c.width, c.height); x.getImageData(0, 0, 1, 1); MIR.th.set(key, c); mir(); } catch {} };
  m.src = src; return null;
}
function mirDraw() {
  MIR.on = false; const W = stage.clientWidth, H = stage.clientHeight, k = .5, cv = MIR.cv; if (stage.hidden || !W) return; if (cv.width !== R(W * k) || cv.height !== R(H * k)) { cv.width = R(W * k); cv.height = R(H * k); }
  const x = cv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.fillStyle = getComputedStyle(stage).backgroundColor; x.fillRect(0, 0, cv.width, cv.height);
  const z = view.z * k, V = { x: -view.x / view.z, y: -view.y / view.z, w: W / view.z, h: H / view.z };
  for (const i of [...frames(), ...S.items.filter((q) => q.t !== 'frame')]) {
    if (i.x > V.x + V.w || i.y > V.y + V.h || i.x + i.w < V.x || i.y + i.h < V.y) continue; x.setTransform(z, 0, 0, z, (i.x * view.z + view.x) * k, (i.y * view.z + view.y) * k); x.globalAlpha = i.op ?? 1; const f = i.fill || (i.t === 'frame' ? '#ffffff' : i.t === 'slot' ? '#f1f3f3' : i.t === 'text' || Array.isArray(i.pts) ? '#16181a' : '#c9cfd0');
    if (i.t === 'img' || i.t === 'fig') { const c = mirPic(i); if (c) x.drawImage(c, 0, 0, i.w, i.h); else if (i.t === 'img') { x.fillStyle = '#c9cfd0'; x.fillRect(0, 0, i.w, i.h); } }
    else if (i.t === 'text') { x.fillStyle = f; x.font = `${wt(i)} ${i.fs}px ${FONT}`; i.text.split('\n').forEach((l, n) => x.fillText(l, 0, i.fs * (.95 + n * (i.lh || 1.2)), i.w)); }
    else if (Array.isArray(i.pts)) { x.strokeStyle = f; x.lineWidth = i.sw || 2; x.beginPath(); i.pts.forEach((p, n) => x[n ? 'lineTo' : 'moveTo'](p[0] * i.w, p[1] * i.h)); x.stroke(); }
    else { x.fillStyle = f; x.beginPath(); if (i.t === 'ellipse') x.ellipse(i.w / 2, i.h / 2, i.w / 2, i.h / 2, 0, 0, 7); else if (i.t === 'poly') { x.moveTo(i.w / 2, 0); x.lineTo(i.w, i.h); x.lineTo(0, i.h); } else x.rect(0, 0, i.w, i.h); x.fill(); }
  }
  $('board').dispatchEvent(new Event('scroll')); MIR.at = performance.now();
}
// Пока артборд едет, стекло обновляется не на каждом кадре, а раз в 40 мс, и ещё раз в конце
function mir() { if (!GLS || MIR.on) return; MIR.on = true; setTimeout(() => requestAnimationFrame(mirDraw), Math.max(0, 40 - performance.now() + (MIR.at || 0))); }
if (GLS) { stage.prepend(MIR.cv); const over0 = over; over = () => { over0(); mir(); }; new ResizeObserver(mir).observe(stage); mir(); }
