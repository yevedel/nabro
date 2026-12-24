
// Стекло на плавающих частях. Преломление рисует SVG фильтр по карте, посчитанной под размер элемента; умеет его только Chromium, остальным остаётся размытие из CSS
const GL = { n: 0, svg: null, on: /Chrom(e|ium)\//.test(navigator.userAgent) && !matchMedia('(prefers-reduced-transparency: reduce)').matches, maps: new Map(), ids: {}, css: null }, GLASS = '#bar,#zoomer,#chat,#pgAsk,#pgZoom,#pgPick,#cm,#shelfBtn,.menu';
// Красный и зелёный канал хранят, куда сдвинуть пиксель: у края сильно внутрь, дальше кромки не сдвигать
function glMap(w, h, r) {
  const key = w + 'x' + h + 'x' + r; if (GL.maps.has(key)) return GL.maps.get(key); const c = el('canvas', { width: w, height: h }), x = c.getContext('2d'), d = x.createImageData(w, h), a = d.data, rim = Math.min(18, w / 2, h / 2);
  for (let j = 0, p = 0; j < h; j++) for (let i = 0; i < w; i++, p += 4) {
    const px = i + .5 - w / 2, py = j + .5 - h / 2, qx = Math.abs(px) - w / 2 + r, qy = Math.abs(py) - h / 2 + r, out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)), deep = r - out - Math.min(Math.max(qx, qy), 0); let nx = 0, ny = 0;
    if (deep < rim) { const t = 1 - Math.max(deep, 0) / rim, m = t ** 1.8; if (out > 0) { nx = Math.max(qx, 0) / out * m; ny = Math.max(qy, 0) / out * m; } else if (qx > qy) nx = m; else ny = m; }
    a[p] = 128 - Math.sign(px) * nx * 127; a[p + 1] = 128 - Math.sign(py) * ny * 127; a[p + 2] = 128; a[p + 3] = 255;
  }
  x.putImageData(d, 0, 0); const u = c.toDataURL(); if (GL.maps.size > 40) GL.maps.delete(GL.maps.keys().next().value); GL.maps.set(key, u); return u;
}
function glFit(e) {
  const w = e.offsetWidth, h = e.offsetHeight; if (!w || !h || e._gl?.w === w && e._gl.h === h) return; const N = 'http://www.w3.org/2000/svg', mk = (t, o) => { const q = document.createElementNS(N, t); for (const k in o) q.setAttribute(k, o[k]); return q; };
  if (!GL.svg) { GL.svg = mk('svg', { width: 0, height: 0, 'aria-hidden': 'true', style: 'position:absolute' }); document.body.append(GL.svg); }
  const id = 'gl' + ++GL.n, f = mk('filter', { id, x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' }), r = Math.min(parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0, w / 2, h / 2);
  f.append(mk('feImage', { href: glMap(w, h, r), x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none', result: 'm' }), mk('feDisplacementMap', { in: 'SourceGraphic', in2: 'm', scale: 72, xChannelSelector: 'R', yChannelSelector: 'G' }));
  GL.svg.append(f); e._gl?.f.remove(); e._gl = { w, h, f }; if (!e.id) return e.style.setProperty('--gl', `url(#${id})`);
  // у панелей с id инлайновые стили перезаписываются при каждом сдвиге, поэтому фильтр задан правилом
  GL.css = GL.css || document.head.appendChild(el('style')); GL.ids[e.id] = id; GL.css.textContent = Object.entries(GL.ids).map(([k, v]) => `#${k}{--gl:url(#${v})}`).join('');
}
if (GL.on) {
  const ro = new ResizeObserver((l) => l.forEach((x) => glFit(x.target))), add = (e) => { if (e.matches?.(GLASS)) ro.observe(e); };
  document.querySelectorAll(GLASS).forEach(add);
  new MutationObserver((l) => l.forEach((m) => { m.addedNodes.forEach(add); m.removedNodes.forEach((e) => { if (e._gl && !e.isConnected) { ro.unobserve(e); e._gl.f.remove(); e._gl = null; } }); })).observe(document.body, { childList: true });
}
