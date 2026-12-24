'use strict';
/* Reads a whole finished page as layers for the artboard. web.js injects it into the window it opened and calls prep, read, show and hide.
   Coordinates are CSS pixels from the top left corner of the page. */
(() => {
  if (globalThis.__nabroPage) return;
  const wait = (ms) => new Promise((y) => setTimeout(y, ms)), n1 = (v) => Math.round(v * 100) / 100, num = (v) => parseFloat(v) || 0, style = document.createElement('style');
  const css = (e, p) => getComputedStyle(e, p), abs = (u, b) => { try { return new URL(u, b || document.baseURI).href; } catch { return ''; } };
  const shadow = (e) => { try { return globalThis.chrome?.dom?.openOrClosedShadowRoot?.(e) || e.shadowRoot; } catch { return e.shadowRoot; } };
  const kidsOf = (e) => { if (e.tagName === 'SLOT') { const a = e.assignedNodes(); if (a.length) return a; } return [...(shadow(e) || e).childNodes]; };
  const MAX_H = 30000, MAX = 4000; let shots = [];

  /* ---------- make the page show everything it has ---------- */
  async function prep() {
    style.textContent = 'html{scrollbar-width:none!important;scroll-behavior:auto!important}nabrosok-ui{display:none!important}*{content-visibility:visible!important}html.nbshot *{visibility:hidden!important}html.nbshot [data-nbu]{visibility:visible!important}html.nbshot [data-nbs],html.nbshot [data-nbs] *{visibility:visible!important}'; document.documentElement.append(style);
    // some sites scroll an inner box instead of the page: unfold it
    if (document.documentElement.scrollHeight < innerHeight * 1.2) { const s = [...document.querySelectorAll('body *')].find((e) => e.scrollHeight > e.clientHeight * 1.3 && e.clientHeight > innerHeight * .7 && e.clientWidth > innerWidth * .7 && /auto|scroll|overlay/.test(css(e).overflowY)); for (let e = s; e; e = e.parentElement) for (const [k, v] of [['height', 'auto'], ['max-height', 'none'], ['overflow', 'visible'], ...(/fixed|absolute/.test(css(e).position) ? [['position', 'relative']] : [])]) e.style.setProperty(k, v, 'important'); }
    for (const i of document.images) i.loading = 'eager';
    const t0 = Date.now(); for (let y = 0; y < Math.min(MAX_H, document.documentElement.scrollHeight) && Date.now() - t0 < 14000; y += innerHeight * .7) { scrollTo(0, y); await wait(110); }
    scrollTo(0, 0); await wait(350); const t1 = Date.now(); while (Date.now() - t1 < 6000 && [...document.images].some((i) => !i.complete)) await wait(150);
    await Promise.race([document.fonts.ready, wait(2500)]);
    for (const a of document.getAnimations()) try { if (a.timeline !== document.timeline) a.cancel(); else a.finish(); } catch { try { a.pause(); } catch {} }
    // blocks that fade in on scroll fade back out when the page returns to the top
    for (const e of document.querySelectorAll('[style*="opacity"]')) if (num(e.style.opacity) < .05 && e.style.opacity !== '' && /static|relative/.test(css(e).position) && e.offsetWidth > 40 && e.offsetHeight > 14) { e.style.setProperty('transition', 'none', 'important'); e.style.setProperty('opacity', '1', 'important'); e.style.setProperty('transform', 'none', 'important'); }
    await wait(150); return { w: innerWidth, h: document.documentElement.scrollHeight };
  }

  /* ---------- colours, gradients, shadows ---------- */
  const cx = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), cols = new Map();
  function col(c) { if (!c || c === 'transparent' || c === 'none') return null; if (cols.has(c)) return cols.get(c); cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const [r, g, b, a] = cx.getImageData(0, 0, 1, 1).data, v = a < 3 ? null : { hex: '#' + [r, g, b].map((q) => q.toString(16).padStart(2, '0')).join(''), op: +(a / 255).toFixed(3) }; cols.set(c, v); return v; }
  const splitTop = (s) => { const out = []; let d = 0, q = '', cur = ''; for (const c of s) { if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '(') d++; else if (c === ')') d--; if (c === ',' && !d && !q) { out.push(cur.trim()); cur = ''; } else cur += c; } if (cur.trim()) out.push(cur.trim()); return out; };
  function grad(s, w, h) {
    const m = /^(repeating-)?(linear|radial)-gradient\(([\s\S]*)\)$/.exec(s); if (!m || m[1]) return null; const p = splitTop(m[3]); let a = 180;
    if (!/^(rgba?|hsla?|color|okl|lab|lch|#|transparent)/.test(p[0])) { const f = p.shift(), d = /(-?[\d.]+)deg/.exec(f); if (d) a = +d[1]; else if (/^to /.test(f)) { const x = /right/.test(f) ? 1 : /left/.test(f) ? -1 : 0, y = /bottom/.test(f) ? 1 : /top/.test(f) ? -1 : 0; a = x && y ? Math.atan2(x * h, -y * w) * 180 / Math.PI : Math.atan2(x, -y) * 180 / Math.PI; } if (m[2] === 'radial') { const at = /at ([\d.]+)% ([\d.]+)%/.exec(f); a = at ? [+at[1] / 100, +at[2] / 100] : [.5, .5]; } } else if (m[2] === 'radial') a = [.5, .5];
    const r = a * Math.PI / 180, len = m[2] === 'radial' ? Math.hypot(w, h) / 2 : Math.abs(w * Math.sin(r)) + Math.abs(h * Math.cos(r)), st = [];
    for (const q of p) { const k = /^([\s\S]*?\)|#\w+|[a-z]+)((?:\s+-?[\d.]+(?:%|px))*)$/i.exec(q); if (!k) continue; const c = col(k[1]) || { hex: null, op: 0 }, at = k[2].trim() ? k[2].trim().split(/\s+/).map((v) => (/%/.test(v) ? num(v) / 100 : num(v) / (len || 1))) : [null]; for (const o of at) st.push({ ...c, o }); }
    if (st.length < 2) return null; st[0].o ??= 0; st[st.length - 1].o ??= 1; for (let i = 1; i < st.length; i++) if (st[i].o == null) { let j = i; while (st[j].o == null) j++; for (let k = i; k < j; k++) st[k].o = st[i - 1].o + (st[j].o - st[i - 1].o) * (k - i + 1) / (j - i + 1); }
    st.forEach((q, i) => { if (!q.hex) q.hex = (st.slice(i + 1).find((z) => z.hex) || st.slice(0, i).reverse().find((z) => z.hex) || { hex: '#000000' }).hex; });
    return { k: m[2] === 'radial' ? 'r' : 'l', a, s: st.map((q) => [q.hex, q.op, +Math.max(0, Math.min(1, q.o)).toFixed(3)]) };
  }
  const shade = (s) => (s === 'none' ? [] : splitTop(s).filter((q) => !/inset/.test(q)).map((q) => { const c = col(q.replace(/(\s*-?[\d.]+px)+\s*$/, '')), v = (/((?:-?[\d.]+px\s*)+)$/.exec(q)?.[1] || '').trim().split(/\s+/).map(num); return c && (v[0] || v[1] || v[2] || v[3]) ? [v[0], v[1], v[2] || 0, v[3] || 0, c.hex, c.op] : null; }).filter(Boolean).slice(0, 4));

  /* ---------- fonts ---------- */
  const GEN = /^(serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-[\w-]+|-apple-system|BlinkMacSystemFont|emoji|math)$/i, have = new Map(), used = new Map();
  const has = (f) => { if (!have.has(f)) { const t = 'mmMWli10@', w = (q) => { cx.font = q; return cx.measureText(t).width; }; have.set(f, [...document.fonts].some((q) => q.status === 'loaded' && q.family.replace(/["']/g, '') === f) || ['monospace', 'serif'].some((g) => w(`72px "${f}", ${g}`) !== w(`72px ${g}`))); } return have.get(f); };
  const famOf = (v) => { for (const q of splitTop(v)) { const f = q.replace(/["']/g, '').trim(); if (GEN.test(f)) return /^(-apple-system|BlinkMacSystemFont|ui-sans-serif)$/i.test(f) ? 'system-ui' : f; if (has(f)) return f.replace(/[<>&"'\\]/g, ''); } return 'serif'; };
  const asc = new Map(), ascent = (cs, f) => { const k = `${cs.fontStyle} ${cs.fontWeight} 100px ${GEN.test(f) ? f : `"${f}"`}`; if (!asc.has(k)) { cx.font = k; asc.set(k, cx.measureText('x').fontBoundingBoxAscent / 100); } return asc.get(k); };
  function faces() {
    const out = [], links = [], loaded = performance.getEntriesByType('resource').map((r) => r.name);
    const rules = (l, base) => { for (const r of l) { if (r instanceof CSSFontFaceRule) { const s = r.style, g = (k) => s.getPropertyValue(k); out.push({ ff: g('font-family').replace(/["']/g, '').trim(), fw: g('font-weight') || '400', fst: g('font-style') || 'normal', ur: g('unicode-range') || '', src: [...g('src').matchAll(/url\((['"]?)(.*?)\1\)/g)].map((m) => abs(m[2], base)).filter(Boolean) }); } else if (r.styleSheet) sheet(r.styleSheet); else if (r.cssRules) rules(r.cssRules, base); } };
    const sheet = (s) => { try { rules(s.cssRules, s.href || document.baseURI); } catch { if (s.href) links.push(s.href); } }; for (const s of [...document.styleSheets, ...document.adoptedStyleSheets]) sheet(s);
    return { faces: out, links, loaded: loaded.filter((u) => /\.(woff2?|ttf|otf)(\?|#|$)/i.test(u) || /font/i.test(u)), used: Object.fromEntries([...used].map(([k, v]) => [k, [...v].join('')])) };
  }

  /* ---------- pictures ---------- */
  const SVGP = { fill: 'rgb(0, 0, 0)', 'fill-opacity': '1', 'fill-rule': 'nonzero', stroke: 'none', 'stroke-width': '1px', 'stroke-opacity': '1', 'stroke-linecap': 'butt', 'stroke-linejoin': 'miter', 'stroke-dasharray': 'none', 'stroke-dashoffset': '0px', opacity: '1', color: '', 'clip-rule': 'nonzero', 'stop-color': 'rgb(0, 0, 0)', 'stop-opacity': '1', 'font-family': '', 'font-size': '', 'font-weight': '400', 'text-anchor': 'start', display: 'inline', visibility: 'visible', transform: 'none', 'transform-origin': '', 'transform-box': '' };
  function svgSrc(e, w, h) {
    const c = e.cloneNode(true), a = [e, ...e.querySelectorAll('*')], b = [c, ...c.querySelectorAll('*')], root = e.getRootNode(), add = new Map();
    a.slice(0, 1500).forEach((n, k) => { const s = css(n), text = /^(text|tspan)$/i.test(n.tagName), moved = s.transform !== 'none'; for (const p in SVGP) { const v = s.getPropertyValue(p); if (!v || v === SVGP[p] || (/^font|anchor/.test(p) && !text) || (/^transform/.test(p) && (!moved || !k)) || (p === 'color' && k) || (p === 'opacity' && !k) || (p === 'display' && !k)) continue; b[k].style.setProperty(p, v.replace(/url\("?[^")]*#/g, 'url("#')); } for (const q of ['class', 'data-nbs', 'data-nbu']) b[k].removeAttribute(q); });
    c.querySelectorAll('script,foreignObject,style,animate,animateTransform').forEach((n) => n.remove());
    const pull = (n) => { for (const q of [n, ...n.querySelectorAll('*')]) for (const t of q.attributes) for (const m of t.value.matchAll(/^#([\w:.-]+)$|url\(["']?#([^"')]+)["']?\)/g)) { const id = m[1] || m[2]; if (add.has(id) || c.querySelector('#' + CSS.escape(id))) continue; const s = root.getElementById?.(id) || document.getElementById(id); if (s) { const k = s.cloneNode(true); add.set(id, k); pull(k); } } }; pull(c);
    if (add.size) { const d = document.createElementNS('http://www.w3.org/2000/svg', 'defs'); d.append(...add.values()); c.prepend(d); }
    if (!c.getAttribute('viewBox')) c.setAttribute('viewBox', `0 0 ${e.clientWidth || w} ${e.clientHeight || h}`);
    for (const p of ['position', 'margin', 'width', 'height', 'max-width', 'left', 'top', 'inset']) c.style.removeProperty(p); c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('width', w); c.setAttribute('height', h); return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c));
  }

  /* ---------- the page as layers, in the order the browser paints them ---------- */
  function sections() {
    const H = document.documentElement.scrollHeight, map = new Map(), names = [], ok = (e) => { const r = e.getBoundingClientRect(); return r.height > 6 && r.width > 6 && css(e).display !== 'none' && !/^(SCRIPT|STYLE|LINK|TEMPLATE|SVG|NABROSOK-UI)$/i.test(e.tagName); };
    const open = (l, d) => l.flatMap((e) => { if (css(e).display === 'contents') return open([...e.children], d + 1); if (!ok(e)) return []; const k = [...(shadow(e) || e).children], tx = [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()); return d < 12 && !tx && k.length && (e.tagName === 'MAIN' || (e.getBoundingClientRect().height > H * .6 && !/^(HEADER|FOOTER|NAV)$/.test(e.tagName))) ? open(k, d + 1) : [e]; });
    for (const e of open([...document.body.children], 0)) { map.set(e, names.length); names.push({ tag: e.tagName.toLowerCase(), name: (e.getAttribute('aria-label') || e.querySelector('h1,h2,h3')?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40) }); } return { map, names };
  }
  function read() {
    scrollTo(0, 0); shots = []; used.clear(); const de = document.documentElement, W = innerWidth, H = Math.min(MAX_H, Math.max(de.scrollHeight, document.body.scrollHeight)), secs = sections(), hs = css(de), bs = css(document.body); let count = 0, cut = false;
    const root = { z: 0, self: [], kids: [], flow: [] }, base = col(hs.backgroundColor) || (hs.backgroundImage === 'none' && col(bs.backgroundColor)) || null;
    const emit = (b, st, p, own) => { if (count >= MAX) { cut = true; return; } count++; if (st.op < .995 && p.t !== 'shot') p.op = +((p.op ?? 1) * st.op).toFixed(3); p.sec = st.sec; for (const k of ['x', 'y', 'w', 'h']) p[k] = n1(p[k]); (own ? b.self : b.flow).push(p); };
    const flat = (b) => [...b.self, ...b.kids.filter((k) => k.z < 0).sort((x, y) => x.z - y.z).flatMap(flat), ...b.flow, ...b.kids.filter((k) => k.z >= 0).sort((x, y) => x.z - y.z).flatMap(flat)];
    const radii = (cs, w, h, sc) => ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map((k) => { const v = cs[`border${k}Radius`].split(' ')[0]; return Math.min(/%/.test(v) ? num(v) / 100 * Math.min(w, h) : num(v) * sc, Math.min(w, h) / 2); });
    /* what is left of a box after the parents that hide overflow */
    function seen(b, st, rr) {
      let x = b.x, y = b.y, X = b.x + b.w, Y = b.y + b.h; for (const c of st.clips) { x = Math.max(x, c.x); y = Math.max(y, c.y); X = Math.min(X, c.x + c.w); Y = Math.min(Y, c.y + c.h); } x = Math.max(0, x); X = Math.min(W, X); Y = Math.min(H, Y); if (X - x < .4 || Y - y < .4) return null;
      const r = [0, 0, 0, 0]; for (const c of [{ ...b, rr }, ...st.clips]) if (c.rr) { const l = Math.abs(c.x - x) < 1.5, t = Math.abs(c.y - y) < 1.5, R = Math.abs(c.x + c.w - X) < 1.5, B = Math.abs(c.y + c.h - Y) < 1.5; [l && t, R && t, R && B, l && B].forEach((q, k) => { if (q) r[k] = Math.max(r[k], c.rr[k]); }); }
      return { x, y, w: X - x, h: Y - y, ...(r.some((v) => v > .2) ? (r.every((v) => Math.abs(v - r[0]) < .5) ? { r: n1(r[0]) } : { rr: r.map(n1) }) : {}) };
    }
    const fx = (cs) => (cs.filter !== 'none' && !/url\(/.test(cs.filter) ? { fl: cs.filter } : {});
    /* background, border and shadow of one box */
    function box(cs, r, b, st, sc, skipFill) {
      const rr = radii(cs, r.w, r.h, sc), v = seen(r, st, rr); if (!v) return; const f = skipFill ? null : col(cs.backgroundColor), layers = skipFill || cs.backgroundImage === 'none' ? [] : splitTop(cs.backgroundImage), text = (cs.webkitBackgroundClip || '').includes('text');
      const side = ['Top', 'Right', 'Bottom', 'Left'].map((k) => ({ w: cs[`border${k}Style`] === 'none' ? 0 : num(cs[`border${k}Width`]) * sc, c: col(cs[`border${k}Color`]) })), ring = !side.some((q) => q.w && q.c) && splitTop(cs.boxShadow).map((q) => /inset/.test(q) && /(?:^|\s)0px 0px 0px ([\d.]+)px/.exec(q)?.[1] > 0 && [num(/0px 0px 0px ([\d.]+)px/.exec(q)[1]) * sc, col(q.replace(/inset|(-?[\d.]+px\s*)+/g, '').trim())]).find((q) => q && q[1]); if (ring) side.forEach((q) => { q.w = ring[0]; q.c = ring[1]; }); const on = side.filter((q) => q.w && q.c), all = on.length === 4 && side.every((q) => q.w === side[0].w && q.c.hex === side[0].c.hex && q.c.op === side[0].c.op), sh = shade(cs.boxShadow).map((q) => q.map((n, k) => (k < 4 ? n1(n * sc) : n))), whole = Math.abs(v.w - r.w) < 1 && Math.abs(v.h - r.h) < 1;
      const mk = cs.maskImage || cs.webkitMaskImage || 'none', mu = /url\((['"]?)(.*?)\1\)/.exec(mk)?.[2]; if (mu && f) return emit(b, st, { t: 'img', ...v, box: r, list: [abs(mu)], tint: f.hex, op: f.op, bg: [(cs.maskSize || 'contain').split(',')[0], (cs.maskPosition || '50% 50%').split(',')[0], 'no-repeat'] }, true);
      const gs = text ? [] : layers.map((l, k) => ({ l, k, g: grad(l, r.w, r.h), u: /^url\((['"]?)([\s\S]*?)\1\)$/.exec(l)?.[2] })).reverse(), first = !text && f && f.op > .01 ? f : null, edge = all ? { st: side[0].c.hex, sw: n1(side[0].w), ...(side[0].c.op < 1 ? { so: side[0].c.op } : {}) } : {}, pic = gs.some((q) => q.u);
      const put = (o) => emit(b, st, { t: 'rect', ...v, ...o, ...fx(cs) }, true), g0 = gs.find((q) => q.g), lone = g0 && !first && !pic;
      if (first || sh.length || (all && !pic) || lone) { const o = { fill: first ? first.hex : lone ? g0.g.s[0][0] : 'none', op: first ? first.op : 1, ...(sh.length && whole ? { sh } : {}), ...(lone ? { gr: { ...g0.g, f: g0.g.s[0][0] } } : {}), ...(whole ? edge : {}) }; if (all && whole) { const k = edge.sw / 2; Object.assign(o, { x: v.x + k, y: v.y + k, w: Math.max(.1, v.w - 2 * k), h: Math.max(.1, v.h - 2 * k) }); if (v.r) o.r = Math.max(0, v.r - k); if (v.rr) o.rr = v.rr.map((q) => Math.max(0, q - k)); } put(o); }
      for (const q of gs) { if (q.g && !(lone && q === g0)) put({ fill: q.g.s[0][0], op: 1, gr: { ...q.g, f: q.g.s[0][0] } }); else if (q.u) { const at = (k, d) => { const l = splitTop(cs[k] || d); return l[q.k % l.length] || d; }; emit(b, st, { t: 'img', ...v, box: r, list: [abs(q.u)], bg: [at('backgroundSize', 'auto'), at('backgroundPosition', '0% 0%'), at('backgroundRepeat', 'repeat')], ...fx(cs) }, true); } }
      if (all && pic && whole) put({ fill: 'none', op: 1, ...edge });
      if (!all && r.w > 1 && r.h > 1) side.forEach((q, k) => { if (!q.w || !q.c) return; const e = { x: k === 1 ? r.x + r.w - q.w : r.x, y: k === 2 ? r.y + r.h - q.w : r.y, w: k % 2 ? q.w : r.w, h: k % 2 ? r.h : q.w }, z = seen(e, st); if (z) emit(b, st, { t: 'rect', x: z.x, y: z.y, w: z.w, h: z.h, fill: q.c.hex, op: q.c.op }, true); });
    }
    function type(cs, st, sc) {
      const fs = num(cs.fontSize) * sc, ff = famOf(cs.fontFamily), fillC = cs.webkitTextFillColor || cs.color, c = col(fillC) || (st.tg ? { hex: st.tg.s[0][0], op: 1 } : null); if (!c || fs < 1) return null;
      return { fs: n1(fs), fw: +cs.fontWeight || 400, ff, ...(cs.fontStyle !== 'normal' ? { it: 1 } : {}), ...(num(cs.letterSpacing) ? { ls: n1(num(cs.letterSpacing) * sc) } : {}), ...(st.un ? { un: 1 } : {}), ...(cs.fontVariationSettings !== 'normal' || cs.fontFeatureSettings !== 'normal' ? { fv: `font-variation-settings:${cs.fontVariationSettings};font-feature-settings:${cs.fontFeatureSettings}` } : {}), fill: c.hex, op: c.op, ...(st.tg && !col(fillC) ? { gr: { ...st.tg, f: c.hex } } : {}), up: ascent(cs, ff) };
    }
    const cased = (t, cs) => (cs.textTransform === 'uppercase' ? t.toUpperCase() : cs.textTransform === 'lowercase' ? t.toLowerCase() : cs.textTransform === 'capitalize' ? t.replace(/(^|\s)(\S)/g, (m, a, b) => a + b.toUpperCase()) : t);
    const mark = (ff, t) => { if (!used.has(ff)) used.set(ff, new Set()); const s = used.get(ff); for (const ch of t) if (s.size < 400) s.add(ch); };
    function lineOut(l, T, b, st, al) {
      const { up, ...q } = T, fs = q.fs, x = Math.min(...l.map((i) => i.x)), w = Math.max(...l.map((i) => i.r)) - x, last = l[l.length - 1], lh = l.length > 1 ? (last.y - l[0].y) / (l.length - 1) / fs : 1.2, t = l.map((i) => i.s).join('\n'); if (w < .5) return; mark(q.ff, t);
      emit(b, st, { t: 'text', x, y: l[0].y + fs * up - fs * .95, w, h: fs * lh * l.length, text: t, ...q, lh: +lh.toFixed(3), lw: l.map((i) => +((i.r - i.x) / w).toFixed(4)), al });
    }
    function words(node, cs, b, st, sc) {
      const T = type(cs, st, sc); if (!T) return; const s = node.data, g = document.createRange(), fs = T.fs, lines = [], put = (t, r, glue) => { const l = lines[lines.length - 1]; if (l && Math.abs(l.y - r.y) < fs * .5 && r.x > l.r - fs) { l.s += (glue ? '' : ' ') + t; l.r = Math.max(l.r, r.right); } else lines.push({ s: t, x: r.x, y: r.y + scrollY, r: r.right, h: r.height }); };
      for (const m of s.matchAll(/\S+/g)) { if (lines.length > 200) break; g.setStart(node, m.index); g.setEnd(node, m.index + m[0].length); const rs = g.getClientRects(); if (!rs.length) continue; if (rs.length === 1) { if (rs[0].width) put(m[0], rs[0]); continue; } let k = m.index, f = true; for (const ch of m[0]) { g.setStart(node, k); g.setEnd(node, k += ch.length); const r = g.getClientRects()[0]; if (r?.width) { put(ch, r, !f); f = false; } } }
      const vis = lines.filter((l) => seen({ x: l.x, y: l.y + l.h * .3, w: l.r - l.x, h: l.h * .4 }, st) && l.x < W); if (!vis.length) return; for (const l of vis) l.s = cased(l.s, cs);
      const mid = (l) => (l.x + l.r) / 2; if (vis.length > 1 && /center/.test(cs.textAlign) && vis.every((l) => Math.abs(mid(l) - mid(vis[0])) < 2)) return lineOut(vis, T, b, st, 'c');
      let run = []; for (const l of vis) { if (run.length && Math.abs(run[0].x - l.x) > 1.5) { lineOut(run, T, b, st, ''); run = []; } run.push(l); } lineOut(run, T, b, st, '');
    }
    const label = (t, cs, x, yc, b, st, sc, center) => { const T = type(cs, st, sc); if (!T || !t.trim()) return; t = cased(t, cs); cx.font = `${T.it ? 'italic ' : ''}${T.fw} ${T.fs}px ${GEN.test(T.ff) ? T.ff : `"${T.ff}"`}`; const m = cx.measureText(t), w = m.width; x = center ? x - w / 2 : x; const y = yc - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent) / 2; if (seen({ x, y, w, h: T.fs }, st)) lineOut([{ s: t, x, y, r: x + w, h: T.fs }], T, b, st, ''); };
    const shoot = (e, r, b, st, why) => { const v = seen(r, st, radii(css(e), r.w, r.h, 1)); if (v && v.w > 6 && v.h > 6) { emit(b, st, { t: 'shot', ...v, n: shots.length, why }); shots.push(e); } };
    /* ::before and ::after have no box of their own in the DOM, so it is worked out from the computed style */
    function pseudo(e, p, r, b, real, st, sc) {
      const cs = css(e, p); if (!cs.content || cs.content === 'none' || cs.content === 'normal' || cs.display === 'none' || +cs.opacity < .03) return; const pos = /absolute|fixed/.test(cs.position), extra = cs.boxSizing === 'border-box' ? [0, 0] : [num(cs.paddingLeft) + num(cs.paddingRight) + num(cs.borderLeftWidth) + num(cs.borderRightWidth), num(cs.paddingTop) + num(cs.paddingBottom) + num(cs.borderTopWidth) + num(cs.borderBottomWidth)];
      let w = (num(cs.width) + extra[0]) * sc, h = (num(cs.height) + extra[1]) * sc, x = r.x, y = r.y, o = e; const es = css(e), txt = /^"((?:[^"\\]|\\.)*)"/.exec(cs.content)?.[1] || '';
      if (pos) { while (o && css(o).position === 'static' && css(o).transform === 'none' && o !== document.body) o = o.parentElement; const q = (o || document.body).getBoundingClientRect(), os = css(o || document.body); x = q.x + (num(os.borderLeftWidth) + num(cs.left) + num(cs.marginLeft)) * sc; y = q.y + scrollY + (num(os.borderTopWidth) + num(cs.top) + num(cs.marginTop)) * sc; if (cs.transform !== 'none') { const m = new DOMMatrix(cs.transform), kx = Math.hypot(m.a, m.b), ky = Math.hypot(m.c, m.d); x += m.e * sc + w * (1 - kx) / 2; y += m.f * sc + h * (1 - ky) / 2; w *= kx; h *= ky; } }
      else { x += (num(es.paddingLeft) + num(es.borderLeftWidth)) * sc; y += (num(es.paddingTop) + num(es.borderTopWidth)) * sc; if (p === '::after' && w) { const last = [...e.childNodes].reverse().find((n) => n.nodeType === 1 || n.data?.trim()); if (last) { const g = document.createRange(); g.selectNode(last); const q = g.getBoundingClientRect(); if (/block|flex/.test(cs.display) && !/flex/.test(es.display)) y = q.bottom + scrollY; else { x = q.right + num(cs.marginLeft) * sc; y = q.y + scrollY + (q.height - h) / 2; } } } }
      const z = pos || /relative/.test(cs.position) ? { z: parseInt(cs.zIndex) || 0, self: [], kids: [], flow: [] } : b; if (z !== b) real.kids.push(z); const s2 = { ...st, op: st.op * +cs.opacity, un: 0 }; if (w > .4 && h > .4) box(cs, { x, y, w, h }, z, s2, sc); const u = /^url\((['"]?)(.*?)\1\)/.exec(cs.content)?.[2]; if (u && w > 1 && h > 1) { const v = seen({ x, y, w, h }, s2); if (v) emit(z, s2, { t: 'img', ...v, box: { x, y, w, h }, list: [abs(u)], fit: 'contain' }); }
      if (txt.trim() && !pos && /^inline/.test(cs.display) && e.textContent.trim()) { const g = document.createRange(); g.selectNodeContents(e); const l = [...g.getClientRects()].filter((q) => q.width > 1), q = p === '::before' ? l[0] : l[l.length - 1], T = type(cs, s2, sc); if (q && T) { cx.font = `${T.fw} ${T.fs}px ${GEN.test(T.ff) ? T.ff : `"${T.ff}"`}`; const tw = cx.measureText(txt.replace(/\\(.)/g, '$1')).width; label(txt.replace(/\\(.)/g, '$1'), cs, p === '::before' ? q.left - num(cs.marginRight) * sc - tw : q.right + num(cs.marginLeft) * sc, q.y + scrollY + q.height / 2, z, s2, sc); } return; }
      if (txt.trim()) label(txt.replace(/\\(.)/g, '$1'), cs, /center/.test(cs.textAlign + cs.justifyContent) && w ? x + w / 2 : x, h ? y + h / 2 : y + r.h / 2, z, s2, sc, /center/.test(cs.textAlign + cs.justifyContent) && w);
    }
    function walk(e, b, real, st) {
      if (cut || e.tagName === 'NABROSOK-UI' || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|LINK|META|HEAD|TITLE|BR|WBR|DIALOG)$/.test(e.tagName) && !(e.tagName === 'DIALOG' && e.open)) return;
      const cs = css(e), T = e.tagName.toUpperCase(); if (cs.display === 'none') return; if (secs.map.has(e)) st = { ...st, sec: secs.map.get(e) };
      if (cs.display === 'contents') { for (const n of kidsOf(e)) if (n.nodeType === 1) walk(n, b, real, st); else if (n.nodeType === 3 && n.data.trim()) words(n, cs, b, st, st.sc); return; }
      const op = st.op * +cs.opacity; if (op < .03 || /inset\((50|100)%/.test(cs.clipPath)) return; const q = e.getBoundingClientRect(), r = { x: q.x + scrollX, y: q.y + scrollY, w: q.width, h: q.height }, body = T === 'BODY', vis = cs.visibility === 'visible', id = (e.id + ' ' + (e.getAttribute('class') || '')).slice(0, 300);
      if (!body && /fixed|sticky/.test(cs.position) && /cookie|consent|gdpr|onetrust|didomi|usercentrics/i.test(id + ' ' + e.getAttribute('aria-label'))) return;
      if (cs.position === 'fixed' && ((r.y > innerHeight * .4 && r.w * r.h > 0) || (r.h > innerHeight * .8 && r.w > W * .8 && (parseInt(cs.zIndex) || 0) > 0 && col(cs.backgroundColor)))) return;
      let sc = st.sc, ang = 0; const m = cs.transform !== 'none' ? new DOMMatrix(cs.transform) : null, turn = cs.rotate && cs.rotate !== 'none' ? num(cs.rotate) : 0; if (m) { ang = Math.atan2(m.b, m.a) * 180 / Math.PI; sc *= Math.hypot(m.a, m.b) || 1; } ang += turn; if (cs.scale && cs.scale !== 'none') sc *= num(cs.scale) || 1;
      const pos = cs.position !== 'static', flexKid = /flex|grid/.test(e.parentElement ? css(e.parentElement).display : ''), zi = cs.zIndex !== 'auto' && (pos || flexKid), ctx = zi || +cs.opacity < 1 || m || turn || cs.filter !== 'none' || cs.isolation === 'isolate' || cs.mixBlendMode !== 'normal' || /fixed|sticky/.test(cs.position); let mine = b, rl = real;
      if (!body && (ctx || pos)) { mine = { z: zi ? parseInt(cs.zIndex) || 0 : 0, self: [], kids: [], flow: [] }; real.kids.push(mine); if (ctx) rl = mine; }
      st = { ...st, op, sc, un: /underline/.test(cs.textDecorationLine) || (st.un && !/inline-block|flex|grid/.test(cs.display)) };
      const pic = /^(IMG|SVG|VIDEO|CANVAS|IFRAME|EMBED|OBJECT)$/.test(T);
      if (vis && (Math.abs(ang) > .6 || (m && !m.is2D)) && r.w > 6 && r.h > 6) { if (!m || m.is2D) { const w = e.offsetWidth * sc, h = e.offsetHeight * sc; if ((T === 'IMG' && w && h)) { const o = { x: r.x + r.w / 2 - w / 2, y: r.y + r.h / 2 - h / 2, w, h }, rr = radii(cs, w, h, sc); emit(mine, st, { t: 'img', ...o, box: o, r: rr[0], rot: n1(ang), list: [e.currentSrc, abs(e.src)], fit: cs.objectFit, op: 1 }); return; } } if (T !== 'SVG') return shoot(e, r, mine, st, 'turned'); }
      if (/^vertical|^sideways/.test(cs.writingMode) && e.textContent.trim() && r.w > 6) return shoot(e, r, mine, st, 'vertical');
      const lay = { ...st }; if ((cs.webkitBackgroundClip || '').includes('text')) st = { ...st, tg: grad(splitTop(cs.backgroundImage)[0] || '', r.w, r.h) };
      if (vis && !body) { if (cs.display === 'inline' && !pic && e.getClientRects().length > 1) for (const c of e.getClientRects()) box(cs, { x: c.x, y: c.y + scrollY, w: c.width, h: c.height }, mine, lay, sc); else if (r.w > .4 && r.h > .4) box(cs, r, mine, lay, sc); }
      if (body && base == null && bs.backgroundImage !== 'none') box(bs, { x: 0, y: 0, w: W, h: H }, mine, lay, 1); else if (body && bs.backgroundImage !== 'none') box(bs, { x: 0, y: r.y, w: W, h: Math.max(r.h, H - r.y) }, mine, lay, 1);
      const pad = { x: num(cs.paddingLeft) + num(cs.borderLeftWidth), y: num(cs.paddingTop) + num(cs.borderTopWidth), r: num(cs.paddingRight) + num(cs.borderRightWidth), b: num(cs.paddingBottom) + num(cs.borderBottomWidth) }, inn = { x: r.x + pad.x * sc, y: r.y + pad.y * sc, w: r.w - (pad.x + pad.r) * sc, h: r.h - (pad.y + pad.b) * sc };
      if (pic) {
        if (!vis || inn.w < 1.5 || inn.h < 1.5) return; const rr = radii(cs, r.w, r.h, sc), v = seen(inn, st, rr); if (!v) return; const odd = (cs.maskImage && cs.maskImage !== 'none') || (cs.clipPath !== 'none' && !/inset/.test(cs.clipPath));
        if (T === 'IMG' && !odd) { if (e.complete && !e.naturalWidth && !/svg/i.test(e.currentSrc)) return; const l = [e.currentSrc, abs(e.src)].filter(Boolean); if (l.length) { emit(mine, st, { t: 'img', ...v, box: inn, list: [...new Set(l)], fit: cs.objectFit, pos: cs.objectPosition, n: shots.length, ...fx(cs) }); shots.push(e); } return; }
        if (T === 'SVG' && !odd) { const w = Math.max(inn.w, 1), h = Math.max(inn.h, 1); if (+cs.width.slice(0, -2) > 0 || inn.w) emit(mine, st, { t: 'img', ...(Math.abs(ang) > .6 && e.clientWidth ? { x: r.x + r.w / 2 - e.clientWidth * sc / 2, y: r.y + r.h / 2 - e.clientHeight * sc / 2, w: e.clientWidth * sc, h: e.clientHeight * sc, rot: n1(ang), src: svgSrc(e, e.clientWidth, e.clientHeight) } : { ...v, box: inn, src: svgSrc(e, w, h) }), fit: 'fill', svg: 1 }); return; }
        return shoot(e, inn, mine, st, T.toLowerCase());
      }
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(T)) {
        if (!vis || /^(hidden|password|file|range|color)$/.test(e.type)) return; if (/^(checkbox|radio)$/.test(e.type)) { if (r.w > 6) shoot(e, r, mine, st, 'control'); return; } const ph = !e.value && e.placeholder, t = T === 'SELECT' ? e.selectedOptions[0]?.textContent.trim() : e.value || e.placeholder, btn = /^(submit|button|reset)$/.test(e.type); if (t) { const c = ph ? css(e, '::placeholder') : cs; label(t.split('\n')[0].slice(0, 200), c, btn ? r.x + r.w / 2 : inn.x, T === 'TEXTAREA' ? inn.y + num(cs.fontSize) * .7 : r.y + r.h / 2, mine, { ...st, un: 0 }, sc, btn); } return;
      }
      if (!body && (cs.overflowX !== 'visible' || cs.overflowY !== 'visible' || /paint|strict|content/.test(cs.contain)) && cs.display !== 'inline') { const bw = [num(cs.borderLeftWidth) * sc, num(cs.borderTopWidth) * sc]; st = { ...st, clips: [...st.clips, { x: r.x + bw[0], y: r.y + bw[1], w: r.w - 2 * bw[0], h: r.h - 2 * bw[1], rr: radii(cs, r.w, r.h, sc) }] }; if (!r.w || !r.h) return; }
      if (vis) pseudo(e, '::before', r, mine, rl, st, sc);
      if (vis && cs.display === 'list-item' && cs.listStyleType !== 'none' && cs.listStyleImage === 'none') { const lh = num(cs.lineHeight) || num(cs.fontSize) * 1.25, nth = (+e.value || [...e.parentElement.children].filter((k) => k.tagName === 'LI').indexOf(e) + 1), t = /decimal/.test(cs.listStyleType) ? nth + '.' : /circle/.test(cs.listStyleType) ? '◦' : /square/.test(cs.listStyleType) ? '▪' : /disc/.test(cs.listStyleType) ? '•' : ''; if (t) label(t, cs, r.x - num(cs.fontSize) * sc * (t.length > 1 ? 1.35 : .95), inn.y + lh * sc / 2, mine, { ...st, un: 0 }, sc); }
      for (const n of kidsOf(e)) if (n.nodeType === 1) walk(n, mine, rl, st); else if (n.nodeType === 3 && vis && n.data.trim()) words(n, cs, mine, st, sc);
      if (vis) pseudo(e, '::after', r, mine, rl, st, sc);
    }
    if (hs.backgroundImage !== 'none') box(hs, { x: 0, y: 0, w: W, h: H }, root, { op: 1, sc: 1, clips: [], sec: -1 }, 1);
    walk(document.body, root, root, { op: 1, sc: 1, clips: [], sec: -1, un: 0 });
    return { url: location.href, title: document.title.trim().slice(0, 80), w: W, h: H, bg: base?.hex || '#ffffff', secs: secs.names, parts: flat(root), cut, ...faces() };
  }

  /* ---------- what cannot be read (video, canvas, embeds) is photographed: everything else hides for a moment ---------- */
  async function show(l) {
    document.documentElement.classList.add('nbshot'); const e = l.map((n) => shots[n]); for (const q of e) { q.setAttribute('data-nbs', ''); for (let p = q.parentElement || q.getRootNode().host; p; p = p.parentElement || p.getRootNode().host) p.setAttribute('data-nbu', ''); }
    const top = Math.min(...e.map((q) => q.getBoundingClientRect().top + scrollY)); scrollTo(0, Math.max(0, top - 4)); await new Promise((y) => { requestAnimationFrame(() => requestAnimationFrame(y)); setTimeout(y, 300); }); await wait(60); return { y: scrollY, vw: innerWidth, vh: innerHeight };
  }
  function hide() { document.documentElement.classList.remove('nbshot'); for (const q of document.querySelectorAll('[data-nbs],[data-nbu]')) { q.removeAttribute('data-nbs'); q.removeAttribute('data-nbu'); } for (const q of shots) q.removeAttribute('data-nbs'); }
  /* pictures that live only inside the page: blob addresses */
  async function local(u) { try { const b = await (await fetch(u)).blob(); return await new Promise((y) => { const r = new FileReader(); r.onload = () => y(r.result); r.onerror = () => y(''); r.readAsDataURL(b); }); } catch { return ''; } }
  globalThis.__nabroPage = { prep, read, show, hide, local };
})();
