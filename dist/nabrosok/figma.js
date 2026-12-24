'use strict';
/* Читает то, что Figma кладёт в буфер по Cmd+C. Схема формата приезжает внутри каждой копии. */
globalThis.Figma = (() => {
  const TYPES = ['bool', 'byte', 'int', 'uint', 'float', 'string', 'int64', 'uint64'], td = new TextDecoder();
  function reader(b) {
    let p = 0; const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
    const r = {
      byte: () => { if (p >= b.length) throw new Error('конец данных'); return b[p++]; },
      uint: () => { let v = 0, s = 0, c; do { c = r.byte(); v |= (c & 127) << s; s += 7; } while (c & 128 && s < 35); return v >>> 0; },
      int: () => { const v = r.uint() | 0; return v & 1 ? ~(v >>> 1) : v >>> 1; },
      float: () => { if (b[p] === 0) { p++; return 0; } if (p + 4 > b.length) throw new Error('конец данных'); let v = b[p] | b[p + 1] << 8 | b[p + 2] << 16 | b[p + 3] << 24; p += 4; u32[0] = (v << 23) | (v >>> 9); return f32[0]; },
      string: () => { const a = p; while (b[p] !== 0) { if (p >= b.length) throw new Error('конец данных'); p++; } return td.decode(b.subarray(a, p++)); },
      uint64: () => { let v = 0n, s = 0n, c; while ((c = r.byte()) & 128 && s < 56n) { v |= BigInt(c & 127) << s; s += 7n; } return Number(v | BigInt(c) << s); },
      int64: () => { const v = BigInt(r.uint64()); return Number(v & 1n ? ~(v >> 1n) : v >> 1n); },
      bool: () => !!r.byte(), bytes: () => { const n = r.uint(); if (p + n > b.length) throw new Error('конец данных'); const v = b.slice(p, p + n); p += n; return v; }
    }; return r;
  }
  function schema(b) {
    const r = reader(b), n = r.uint(), d = [];
    for (let i = 0; i < n; i++) { const name = r.string(), kind = r.byte(), c = r.uint(), fields = []; for (let j = 0; j < c; j++) fields.push({ name: r.string(), type: r.int(), arr: !!(r.byte() & 1), id: r.uint() }); d.push({ name, kind, fields, by: new Map(fields.map((f) => [f.id, f])) }); }
    return d;
  }
  function decode(d, b) {
    const r = reader(b);
    const one = (t) => { if (t < 0) return r[TYPES[~t]](); const q = d[t]; if (!q) throw new Error('схема'); if (q.kind === 0) { const v = r.uint(); return q.by.get(v)?.name ?? v; } const o = {}; if (q.kind === 1) { for (const f of q.fields) o[f.name] = val(f); return o; } for (;;) { const id = r.uint(); if (!id) return o; const f = q.by.get(id); if (!f) throw new Error('схема'); o[f.name] = val(f); } };
    const val = (f) => { if (!f.arr) return one(f.type); if (f.type === -2) return r.bytes(); const n = r.uint(), a = []; for (let i = 0; i < n; i++) a.push(one(f.type)); return a; };
    return one(d.findIndex((q) => q.name === 'Message'));
  }
  const unz = async (b) => (b[0] === 0x28 && b[1] === 0xb5 && b[2] === 0x2f && b[3] === 0xfd ? globalThis.fzstd.decompress(b) : new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()));
  const b64 = (s) => Uint8Array.from(atob(s.replace(/\s+/g, '')), (c) => c.charCodeAt(0));
  const is = (html) => /\(figma\)/.test(html || '');
  async function parse(html) {
    const buf = /\(figma\)([\s\S]*?)\(\/figma\)/.exec(html)?.[1], mt = /\(figmeta\)([\s\S]*?)\(\/figmeta\)/.exec(html)?.[1]; if (!buf) return null;
    let meta = {}; try { meta = JSON.parse(td.decode(b64(mt))); } catch {}
    const b = b64(buf), v = new DataView(b.buffer), ch = []; if (td.decode(b.subarray(0, 4)) !== 'fig-') throw new Error('формат'); let p = 12; while (p + 4 <= b.length) { const n = v.getUint32(p, true); p += 4; ch.push(b.subarray(p, p + n)); p += n; }
    const m = decode(schema(await unz(ch[0])), await unz(ch[1])); return { meta, nodes: m.nodeChanges || [], blobs: (m.blobs || []).map((q) => q.bytes), key: m.pasteFileKey || meta.fileKey || '' };
  }

  const gid = (g) => (g ? g.sessionID + ':' + g.localID : ''), n2 = (v) => +(+v).toFixed(2), esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hex = (c) => '#' + [c.r, c.g, c.b].map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');
  const WT = [[/thin|hairline/i, 100], [/extra ?light|ultra ?light/i, 200], [/light/i, 300], [/medium/i, 500], [/semi ?bold|demi/i, 600], [/extra ?bold|ultra ?bold/i, 800], [/bold/i, 700], [/black|heavy/i, 900]], weight = (s) => (WT.find((w) => w[0].test(s || '')) || [0, 400])[1];
  function commands(b, s = 1, fy = 1, ox = 0, oy = 0) {
    if (!b?.length) return ''; const v = new DataView(b.buffer, b.byteOffset, b.byteLength); let p = 0, d = ''; const N = { 0: 0, 1: 2, 2: 2, 3: 4, 4: 6 }, L = { 0: 'Z', 1: 'M', 2: 'L', 3: 'Q', 4: 'C' };
    while (p < b.length) { const c = b[p++]; if (!(c in N) || p + N[c] * 4 > b.length) return d; d += L[c]; for (let i = 0; i < N[c]; i++, p += 4) d += (i ? ' ' : '') + n2(i % 2 ? oy + v.getFloat32(p, true) * s * fy : ox + v.getFloat32(p, true) * s); } return d;
  }
  /* контуры в буфере лежат сетью точек и отрезков */
  function network(b, sx, sy) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength); let p = 0; const u = () => (p += 4, v.getUint32(p - 4, true)), f = () => (p += 4, v.getFloat32(p - 4, true)), nv = u(), ns = u(), nr = u(), V = [], E = [], out = [];
    for (let i = 0; i < nv; i++) { u(); V.push([f() * sx, f() * sy]); } for (let i = 0; i < ns; i++) { u(); const a = u(), ax = f() * sx, ay = f() * sy, z = u(), bx = f() * sx, by = f() * sy; E.push({ a, z, ta: [ax, ay], tz: [bx, by] }); }
    const seg = (e, back) => { const [s, t, c, d] = back ? [e.z, e.a, e.tz, e.ta] : [e.a, e.z, e.ta, e.tz], S = V[s], T = V[t]; return { s, t, m: `M${n2(S[0])} ${n2(S[1])}`, c: c[0] || c[1] || d[0] || d[1] ? `C${[S[0] + c[0], S[1] + c[1], T[0] + d[0], T[1] + d[1], T[0], T[1]].map(n2).join(' ')}` : `L${n2(T[0])} ${n2(T[1])}` }; };
    const chain = (ids) => { let d = '', at = null; ids.forEach((i, k) => { const e = E[i]; if (!e) return; const nx = E[ids[k + 1]]; let back = at !== null ? e.a !== at && e.z === at : !!nx && e.a !== e.z && (nx.a === e.a || nx.z === e.a) && !(nx.a === e.z || nx.z === e.z); const q = seg(e, back); if (at !== q.s) d += q.m; d += q.c; at = q.t; }); return d; };
    for (let i = 0; i < nr; i++) { const w = u(), nl = u(); let d = ''; for (let k = 0; k < nl; k++) { const c = u(), ids = []; for (let j = 0; j < c; j++) ids.push(u()); d += chain(ids) + 'Z'; } out.push({ d, rule: w & 1 ? 'nonzero' : 'evenodd' }); }
    const left = new Set(E.keys()); let line = ''; while (left.size) { const f0 = left.values().next().value; left.delete(f0); const ids = [f0]; let end = E[f0].z, go = true; while (go) { go = false; for (const j of left) if (E[j].a === end || E[j].z === end) { ids.push(j); left.delete(j); end = E[j].a === end ? E[j].z : E[j].a; go = true; break; } } line += chain(ids) + (end === E[f0].a ? 'Z' : ''); }
    return { fill: out, line };
  }
  const rrect = (w, h, r) => { const k = Math.min(1, w / Math.max(r[0] + r[1], r[2] + r[3], .01), h / Math.max(r[0] + r[3], r[1] + r[2], .01)), [a, b, c, d] = r.map((v) => n2(Math.max(0, v * k))); w = n2(w); h = n2(h); return a || b || c || d ? `M${a} 0H${n2(w - b)}A${b} ${b} 0 0 1 ${w} ${b}V${n2(h - c)}A${c} ${c} 0 0 1 ${n2(w - c)} ${h}H${d}A${d} ${d} 0 0 1 0 ${n2(h - d)}V${a}A${a} ${a} 0 0 1 ${a} 0Z` : `M0 0H${w}V${h}H0Z`; };

  async function build(doc, uniq, fetchImage) {
    const { nodes, blobs, meta } = doc, map = new Map(nodes.map((n) => [gid(n.guid), n])), kids = new Map(); let seq = 0; const miss = new Set(), fonts = new Set();
    for (const n of nodes) { const p = gid(n.parentIndex?.guid); if (n.phase === 'REMOVED') continue; if (!kids.has(p)) kids.set(p, []); kids.get(p).push(n); }
    for (const l of kids.values()) l.sort((a, b) => ((a.parentIndex?.position || '') < (b.parentIndex?.position || '') ? -1 : 1));
    /* картинки: ссылки по хешу лежат в метаданных копии, иногда сами байты в данных */
    const links = new Map(), scan = (o, k) => { if (typeof o === 'string') { if (/^https:\/\//.test(o)) { const h = /^[0-9a-f]{40}$/i.test(k || '') ? k : (o.match(/[0-9a-f]{40}/i) || [])[0]; if (h) links.set(h.toLowerCase(), o); } } else if (o && typeof o === 'object') { const h = Object.values(o).find((v) => typeof v === 'string' && /^[0-9a-f]{40}$/i.test(v)); for (const [q, v] of Object.entries(o)) scan(v, /^[0-9a-f]{40}$/i.test(q) ? q : h || k); } }; scan(meta);
    const hash = (im) => (im?.hash ? (typeof im.hash === 'string' ? im.hash : [...im.hash].map((v) => v.toString(16).padStart(2, '0')).join('')) : ''), need = new Map();
    const see = (o) => { for (const p of [...(o.fillPaints || []), ...(o.strokePaints || [])]) if (p.type === 'IMAGE' && p.image && p.visible !== false) { const h = hash(p.image); if (h || p.image.dataBlob != null) need.set(h || 'b' + p.image.dataBlob, p.image); } };
    for (const n of nodes) { see(n); for (const o of n.symbolData?.symbolOverrides || []) see(o); }
    const pics = new Map(), q = [...need]; const job = async () => { while (q.length) { const [h, im] = q.pop(); try { const b = im.dataBlob != null && blobs[im.dataBlob]?.length ? new Blob([blobs[im.dataBlob]]) : null; if (!b && !links.has(h.toLowerCase())) throw 0; pics.set(h, await fetchImage(b || links.get(h.toLowerCase()))); } catch { miss.add(h); } } }; await Promise.all([job(), job(), job(), job(), job(), job()]);

    const paint = (p, w, h, defs) => {
      const op = p.opacity ?? 1; if (p.type === 'SOLID' && p.color) return { c: hex(p.color), o: n2((p.color.a ?? 1) * op) };
      if (/^GRADIENT/.test(p.type || '') && p.stops?.length) {
        const id = uniq + ++seq, t = p.transform || { m00: 1, m01: 0, m02: 0, m10: 0, m11: 1, m12: 0 }, D = t.m00 * t.m11 - t.m01 * t.m10 || 1e-6, inv = [t.m11 / D, -t.m10 / D, -t.m01 / D, t.m00 / D, (t.m01 * t.m12 - t.m11 * t.m02) / D, (t.m10 * t.m02 - t.m00 * t.m12) / D].map((v) => +v.toFixed(5)).join(' ');
        const st = p.stops.map((s) => `<stop offset="${n2(s.position)}" stop-color="${hex(s.color)}" stop-opacity="${n2(s.color.a ?? 1)}"/>`).join(''), at = `id="${id}" gradientUnits="objectBoundingBox" gradientTransform="matrix(${inv})"`;
        defs.push(p.type === 'GRADIENT_LINEAR' ? `<linearGradient ${at} x1="0" y1=".5" x2="1" y2=".5">${st}</linearGradient>` : `<radialGradient ${at} cx=".5" cy=".5" r=".5">${st}</radialGradient>`); return { c: `url(#${id})`, o: op };
      }
      return null;
    };
    const drawPaint = (p, shapes, w, h, defs) => {
      if (p.visible === false) return ''; if (p.type === 'IMAGE') {
        const src = pics.get(hash(p.image) || 'b' + p.image?.dataBlob), id = uniq + ++seq; defs.push(`<clipPath id="${id}">${shapes.map((s) => `<path d="${s.d}" clip-rule="${s.rule || 'nonzero'}"/>`).join('')}</clipPath>`);
        if (!src) return `<g clip-path="url(#${id})"><rect width="${n2(w)}" height="${n2(h)}" fill="#d9dddd"/><path d="M0 0L${n2(w)} ${n2(h)}M${n2(w)} 0L0 ${n2(h)}" stroke="#aab1b3"/></g>`;
        const m = p.imageScaleMode; let im = `<image href="${esc(src)}" width="${n2(w)}" height="${n2(h)}" preserveAspectRatio="${m === 'FIT' ? 'xMidYMid meet' : 'xMidYMid slice'}"/>`;
        if (m === 'STRETCH') { const t = p.transform || { m00: 1, m01: 0, m02: 0, m10: 0, m11: 1, m12: 0 }, D = t.m00 * t.m11 - t.m01 * t.m10 || 1; im = `<g transform="scale(${n2(w)} ${n2(h)}) matrix(${[t.m11 / D, -t.m10 / D, -t.m01 / D, t.m00 / D, (t.m01 * t.m12 - t.m11 * t.m02) / D, (t.m10 * t.m02 - t.m00 * t.m12) / D].map((v) => +v.toFixed(5)).join(' ')})"><image href="${esc(src)}" width="1" height="1" preserveAspectRatio="none"/></g>`; }
        return `<g clip-path="url(#${id})"${p.opacity != null && p.opacity < 1 ? ` opacity="${n2(p.opacity)}"` : ''}>${im}</g>`;
      }
      const c = paint(p, w, h, defs); return c ? shapes.map((s) => `<path d="${s.d}" fill="${c.c}" fill-rule="${s.rule || 'nonzero'}"${c.o < 1 ? ` fill-opacity="${c.o}"` : ''}/>`).join('') : '';
    };
    const fillsOf = (n) => { const s = map.get(gid(n.styleIdForFill?.guid)); return n.fillPaints || s?.fillPaints || []; };

    function text(n, w, h, defs) {
      const T = n.textData || {}, s = T.characters || ''; if (!s.trim()) return ''; const D = n.derivedTextData || (T.baselines ? T : {}), ids = T.characterStyleIDs || [], tab = new Map((T.styleOverrideTable || []).map((o) => [o.styleID, o])), base = fillsOf(n);
      const style = (i) => { const o = tab.get(ids[i] || 0) || {}; return { fam: (o.fontName || n.fontName)?.family || 'Inter', st: (o.fontName || n.fontName)?.style || '', fs: o.fontSize || n.fontSize || 12, fills: o.fillPaints || base, ls: o.letterSpacing || n.letterSpacing, deco: o.textDecoration || n.textDecoration, cs: o.textCase || n.textCase }; };
      const fit2 = D.glyphs?.length && D.glyphs.every((g) => g.commandsBlob != null && blobs[g.commandsBlob] || g.emojiCodePoints) && !n.__retext;
      fonts.add(style(0).fam);
      if (fit2) { const by = new Map(); for (const g of D.truncationStartIndex >= 0 ? D.glyphs.slice(0, D.truncationStartIndex) : D.glyphs) { if (g.emojiCodePoints?.length) continue; const f = style(g.firstCharacter || 0).fills, k = JSON.stringify(f); if (!by.has(k)) by.set(k, [f, '']); by.get(k)[1] += commands(blobs[g.commandsBlob], g.fontSize, -1, g.position.x, g.position.y); } return [...by.values()].map(([f, d]) => f.map((p) => drawPaint(p, [{ d }], w, h, defs)).join('')).join(''); }
      let lines = (D.baselines || []).map((b) => ({ x: b.position?.x || 0, y: b.position?.y || 0, a: b.firstCharacter || 0, z: b.endCharacter ?? s.length, w: b.width })); const al = n.textAlignHorizontal, st0 = style(0);
      if (!lines.length || n.__retext) { const lh = n.lineHeight?.units === 'PIXELS' ? n.lineHeight.value : st0.fs * (n.lineHeight?.units === 'RAW' ? n.lineHeight.value : 1.2); let a = 0; lines = s.split('\n').map((l, k) => { const o = { x: al === 'CENTER' ? w / 2 : al === 'RIGHT' ? w : 0, y: k * lh + (lh - st0.fs * 1.2) / 2 + st0.fs * .95, a, z: a + l.length, anc: al === 'CENTER' ? 'middle' : al === 'RIGHT' ? 'end' : '' }; a += l.length + 1; return o; }); }
      const run = (i, j) => { const q2 = style(i), c = q2.fills.filter((p) => p.visible !== false).map((p) => paint(p, w, h, defs)).filter(Boolean).pop(); let t = s.slice(i, j).replace(/[\n\u2028]/g, ''); if (q2.cs === 'UPPER') t = t.toUpperCase(); if (q2.cs === 'LOWER') t = t.toLowerCase(); const ls = q2.ls?.value ? (q2.ls.units === 'PIXELS' ? q2.ls.value : q2.fs * q2.ls.value / 100) : 0; return { t, k: `font-family="${esc(`'${q2.fam}'`)}, Onest, system-ui, sans-serif" font-size="${n2(q2.fs)}" font-weight="${weight(q2.st)}"${/italic/i.test(q2.st) ? ' font-style="italic"' : ''} fill="${c ? c.c : 'none'}"${c && c.o < 1 ? ` fill-opacity="${c.o}"` : ''}${ls ? ` letter-spacing="${n2(ls)}"` : ''}${q2.deco === 'UNDERLINE' ? ' text-decoration="underline"' : ''}` }; };
      return lines.map((l) => { const parts = []; let i = l.a; while (i < l.z) { let j = i + 1; while (j < l.z && (ids[j] || 0) === (ids[i] || 0)) j++; parts.push(run(i, j)); i = j; } if (!parts.length) return ''; const whole = parts.map((p) => p.t).join(''); return `<text x="${n2(l.x)}" y="${n2(l.y)}"${l.anc ? ` text-anchor="${l.anc}"` : ''}${l.w > 4 && whole.trim().length > 1 && !/\s$/.test(whole) ? ` textLength="${n2(l.w)}" lengthAdjust="spacingAndGlyphs"` : ''} xml:space="preserve">${parts.map((p) => `<tspan ${p.k}>${esc(p.t)}</tspan>`).join('')}</text>`; }).join('');
    }

    /* переопределения внутри компонента: путь из ключей, как их пишет Figma */
    const key = (n) => [gid(n.overrideKey), gid(n.guid)].filter(Boolean), clean = (o) => { const { guidPath, guid, parentIndex, ...r } = o; return r; };
    function eff(n, ov, props) {
      const k = key(n); let e = n; for (const o of ov) if (o.path.length === 1 && k.includes(o.path[0])) { const r = clean(o.f); e = { ...e, ...r }; if (o.f.textData) { e.textData = { ...(n.textData || {}), ...o.f.textData }; if (!o.f.derivedTextData) e.__retext = !o.f.derivedTextData; } if (o.f.derivedTextData) e.__retext = false; }
      for (const r of n.componentPropRefs || []) { const v = props?.get(gid(r.defID)); if (!v || r.isDeleted) continue; const f = r.componentPropNodeField || r.nodeField; if (f === 'VISIBLE' && v.boolValue != null) e = { ...e, visible: v.boolValue }; if (f === 'TEXT_DATA' && v.textValue?.characters != null && v.textValue.characters !== e.textData?.characters) e = { ...e, textData: { ...e.textData, ...v.textValue }, __retext: true }; if (f === 'OVERRIDDEN_SYMBOL_ID' && v.guidValue) e = { ...e, overriddenSymbolID: v.guidValue }; }
      return e;
    }
    function node(n0, ov, props, depth, top) {
      let n = eff(n0, ov, props); if (n.visible === false || n.opacity === 0 || depth > 60) return ''; let list = kids.get(gid(n0.guid)) || [], ov2 = ov, pr2 = props;
      if (n.type === 'INSTANCE') {
        const sid = gid(n.overriddenSymbolID) || gid(n.symbolData?.symbolID?.guid || n.symbolData?.symbolID), m = map.get(sid);
        if (m) { const own = Object.fromEntries(Object.entries(n).filter(([, v]) => v !== undefined)); n = { ...m, ...own, type: 'INSTANCE' }; list = kids.get(sid) || [];
          const w = (a) => (a || []).map((f) => ({ path: (f.guidPath?.guids || []).map(gid), f })).filter((o) => o.path.length), mine = key(n0); ov2 = [...w(n.derivedSymbolData), ...w(n.symbolData?.symbolOverrides), ...ov.filter((o) => o.path.length > 1 && mine.includes(o.path[0])).map((o) => ({ path: o.path.slice(1), f: o.f }))];
          pr2 = new Map(); let c = m; for (let k = 0; c && k < 3; k++, c = map.get(gid(c.parentIndex?.guid))) for (const d of c.componentPropDefs || []) if (!pr2.has(gid(d.id)) && d.initialValue) pr2.set(gid(d.id), d.initialValue); for (const a of n.componentPropAssignments || []) if (a.value) pr2.set(gid(a.defID), a.value); }
      }
      const w = n.size?.x || 0, h = n.size?.y || 0, defs = [], R = n.cornerRadius || 0, box = ['FRAME', 'INSTANCE', 'SYMBOL', 'SECTION', 'RECTANGLE', 'ROUNDED_RECTANGLE'].includes(n.type), group = n.type === 'FRAME' && n.resizeToFit;
      const rr = [n.rectangleTopLeftCornerRadius ?? R, n.rectangleTopRightCornerRadius ?? R, n.rectangleBottomRightCornerRadius ?? R, n.rectangleBottomLeftCornerRadius ?? R]; let sh = [], line = '';
      if (box) sh = [{ d: rrect(w, h, rr) }]; else if (n.type === 'ELLIPSE') { const a = n.arcData, full = !a || Math.abs((a.endingAngle ?? 6.2832) - (a.startingAngle ?? 0)) > 6.28, ir = a?.innerRadius || 0, el = (k) => `M${n2(w / 2 - w / 2 * k)} ${n2(h / 2)}A${n2(w / 2 * k)} ${n2(h / 2 * k)} 0 1 1 ${n2(w / 2 + w / 2 * k)} ${n2(h / 2)}A${n2(w / 2 * k)} ${n2(h / 2 * k)} 0 1 1 ${n2(w / 2 - w / 2 * k)} ${n2(h / 2)}Z`; if (full) sh = [{ d: el(1) + (ir ? el(ir) : ''), rule: 'evenodd' }]; else { const s = a.startingAngle, e = a.endingAngle, P = (t, k) => `${n2(w / 2 + w / 2 * k * Math.cos(t))} ${n2(h / 2 + h / 2 * k * Math.sin(t))}`, big = Math.abs(e - s) > Math.PI ? 1 : 0, sw = e > s ? 1 : 0; sh = [{ d: `M${P(s, 1)}A${n2(w / 2)} ${n2(h / 2)} 0 ${big} ${sw} ${P(e, 1)}` + (ir ? `L${P(e, ir)}A${n2(w / 2 * ir)} ${n2(h / 2 * ir)} 0 ${big} ${1 - sw} ${P(s, ir)}Z` : `L${n2(w / 2)} ${n2(h / 2)}Z`) }]; } }
      else if (n.type === 'LINE') line = `M0 0H${n2(w)}`;
      else if (n.type === 'STAR' || n.type === 'REGULAR_POLYGON') { const c = Math.max(3, n.count || (n.type === 'STAR' ? 5 : 3)), st = n.type === 'STAR', N = st ? c * 2 : c; sh = [{ d: 'M' + Array.from({ length: N }, (_, i) => { const t = 2 * Math.PI * i / N - Math.PI / 2, k = st && i % 2 ? n.starInnerScale ?? .382 : 1; return n2(w / 2 + w / 2 * k * Math.cos(t)) + ' ' + n2(h / 2 + h / 2 * k * Math.sin(t)); }).join('L') + 'Z' }]; }
      else if (n.type !== 'TEXT') { const g = (n.fillGeometry || []).map((q2) => ({ d: commands(blobs[q2.commandsBlob]), rule: q2.windingRule === 'ODD' ? 'evenodd' : 'nonzero' })).filter((q2) => q2.d); const vb = n.vectorData && blobs[n.vectorData.vectorNetworkBlob]; if (g.length) sh = g; if (vb?.length >= 12) try { const ns = n.vectorData.normalizedSize, nw = network(vb, ns?.x > 0 && w ? w / ns.x : 1, ns?.y > 0 && h ? h / ns.y : 1); if (!g.length) sh = nw.fill; line = nw.line; } catch {} }
      let o = '';
      if (n.type === 'TEXT') o = text(n, w, h, defs);
      else if (!group) {
        const F = fillsOf(n); if (n.type === 'BOOLEAN_OPERATION' && !sh.length) { const u = list.map((c) => ({ ...c, fillPaints: F, strokePaints: [] })); const sub = u.map((c) => { map.set(gid(c.guid) + '~', c); return node(c, [], null, depth + 1); }); if (n.booleanOperation === 'SUBTRACT' && sub.length > 1) { const id = uniq + ++seq, W = [{ type: 'SOLID', color: { r: 0, g: 0, b: 0, a: 1 } }]; defs.push(`<mask id="${id}" maskUnits="userSpaceOnUse" x="-9999" y="-9999" width="19998" height="19998"><rect x="-9999" y="-9999" width="19998" height="19998" fill="#fff"/>${list.slice(1).map((c) => node({ ...c, fillPaints: W, strokePaints: [] }, [], null, depth + 1)).join('')}</mask>`); o += `<g mask="url(#${id})">${sub[0]}</g>`; } else o += sub.join(''); list = []; }
        o += F.map((p) => drawPaint(p, sh, w, h, defs)).join('');
      }
      const clip = box && !group && n.type !== 'RECTANGLE' && n.type !== 'ROUNDED_RECTANGLE' && !n.frameMaskDisabled; let inner = '', open = 0;
      for (const c of list) { if (c.mask && c.visible !== false) { const id = uniq + ++seq; defs.push(`<mask id="${id}" style="mask-type:${c.maskType === 'LUMINANCE' ? 'luminance' : 'alpha'}" maskUnits="userSpaceOnUse" x="-9999" y="-9999" width="29998" height="29998">${node(c, ov2, pr2, depth + 1)}</mask>`); if (open) { inner += '</g>'; open--; } inner += `<g mask="url(#${id})">`; open++; continue; } inner += node(c, ov2, pr2, depth + 1); } inner += '</g>'.repeat(open);
      if (inner && clip) { const id = uniq + ++seq; defs.push(`<clipPath id="${id}"><path d="${sh[0].d}"/></clipPath>`); inner = `<g clip-path="url(#${id})">${inner}</g>`; } o += inner;
      if (!group && n.type !== 'TEXT' && (n.strokeWeight || n.borderStrokeWeightsIndependent)) for (const p of n.strokePaints || []) { if (p.visible === false) continue; const c = paint(p, w, h, defs); if (!c) continue; const at = `stroke="${c.c}"${c.o < 1 ? ` stroke-opacity="${c.o}"` : ''}`, sw = n.strokeWeight || 1, dash = n.dashPattern?.length ? ` stroke-dasharray="${n.dashPattern.map(n2).join(' ')}"` : '', cap = n.strokeCap === 'ROUND' ? ' stroke-linecap="round" stroke-linejoin="round"' : n.strokeCap === 'SQUARE' ? ' stroke-linecap="square"' : '';
        if (box && n.borderStrokeWeightsIndependent) { const B = [[n.borderTopWeight, (b) => `M0 ${b / 2}H${n2(w)}`], [n.borderRightWeight, (b) => `M${n2(w - b / 2)} 0V${n2(h)}`], [n.borderBottomWeight, (b) => `M0 ${n2(h - b / 2)}H${n2(w)}`], [n.borderLeftWeight, (b) => `M${b / 2} 0V${n2(h)}`]]; for (const [b, f] of B) if (b) o += `<path d="${f(b)}" fill="none" ${at} stroke-width="${n2(b)}"${dash}/>`; continue; }
        const io = n.strokeAlign === 'INSIDE' ? -1 : n.strokeAlign === 'OUTSIDE' ? 1 : 0; if (box) { const s = io * sw / 2; o += `<path transform="translate(${n2(-s)} ${n2(-s)})" d="${rrect(Math.max(0, w + 2 * s), Math.max(0, h + 2 * s), rr.map((v) => (v ? Math.max(0, v + s) : 0)))}" fill="none" ${at} stroke-width="${n2(sw)}"${dash}/>`; } else { const d = line || sh.map((s) => s.d).join(''); if (d) o += `<path d="${d}" fill="none" ${at} stroke-width="${n2(sw)}"${dash}${cap}/>`; } }
      if (!o) return '';
      const fx = (n.effects || []).filter((e) => e.visible !== false).map((e) => (e.type === 'DROP_SHADOW' ? `drop-shadow(${n2(e.offset?.x || 0)}px ${n2(e.offset?.y || 0)}px ${n2((e.radius || 0) / 2)}px rgba(${[e.color?.r, e.color?.g, e.color?.b].map((v) => Math.round((v || 0) * 255)).join(',')},${n2(e.color?.a ?? .25)}))` : e.type === 'FOREGROUND_BLUR' ? `blur(${n2((e.radius || 0) / 2)}px)` : '')).filter(Boolean).join(' '), bm = n.blendMode && !/PASS_THROUGH|NORMAL/.test(n.blendMode) ? n.blendMode.toLowerCase().replace(/_/g, '-') : '', t = n.transform || {}, st = (fx ? `filter:${fx};` : '') + (bm ? `mix-blend-mode:${bm}` : '');
      return `<g${top ? '' : ` transform="matrix(${[t.m00 ?? 1, t.m10 ?? 0, t.m01 ?? 0, t.m11 ?? 1, t.m02 ?? 0, t.m12 ?? 0].map((v) => +v.toFixed(4)).join(' ')})"`}${n.opacity != null && n.opacity < 1 ? ` opacity="${n2(n.opacity)}"` : ''}${st ? ` style="${st}"` : ''}>${defs.length ? `<defs>${defs.join('')}</defs>` : ''}${o}</g>`;
    }

    const words = (n0, ov, props, out, d = 0) => { const n = eff(n0, ov, props); if (n.visible === false || d > 40 || out.length > 12) return out; if (n.type === 'TEXT') { const t = n.textData?.characters?.trim(); if (t) out.push([n.fontSize || 0, t.replace(/\s+/g, ' ')]); } if (n.type === 'INSTANCE') { const m = map.get(gid(n.overriddenSymbolID) || gid(n.symbolData?.symbolID?.guid || n.symbolData?.symbolID)); if (m) for (const c of kids.get(gid(m.guid)) || []) words(c, [...(n.symbolData?.symbolOverrides || [])].map((f) => ({ path: (f.guidPath?.guids || []).map(gid), f })), new Map((n.componentPropAssignments || []).map((a) => [gid(a.defID), a.value])), out, d + 1); } for (const c of kids.get(gid(n0.guid)) || []) words(c, ov, props, out, d + 1); return out; };
    const one = (n, x, y) => ({ id: gid(n.guid), name: n.name || 'Секция', x, y, w: Math.max(1, Math.round(n.size?.x || 1)), h: Math.max(1, Math.round(n.size?.y || 1)), svg: node(n, [], null, 0, straight(n)), text: words(n, [], null, []).sort((a, b) => b[0] - a[0])[0]?.[1]?.slice(0, 120) || '' });
    const straight = (n) => { const t = n.transform; return !t || (Math.abs((t.m00 ?? 1) - 1) < .001 && Math.abs(t.m01 || 0) < .001); };
    const page = new Set(nodes.filter((n) => n.type === 'CANVAS' && !n.internalOnly).map((n) => gid(n.guid))), roots = nodes.filter((n) => n.size && n.visible !== false && !['CANVAS', 'DOCUMENT'].includes(n.type) && (page.has(gid(n.parentIndex?.guid)) || !map.has(gid(n.parentIndex?.guid))) && !n.styleType);
    const out = [];
    for (const r of roots) {
      let f = r, ox = 0, oy = 0; const solid = fillsOf(r).filter((p) => p.type === 'SOLID' && p.visible !== false && p.color).pop();
      const vis = (n) => (kids.get(gid(n.guid)) || []).filter((c) => c.visible !== false && c.size && !c.mask); const page2 = ['FRAME', 'SYMBOL', 'SECTION'].includes(r.type) && !r.resizeToFit && r.size.x >= 320 && r.size.y >= 500 && vis(r).length > 0;
      const res = { id: gid(r.guid), name: r.name || 'Figma', x: r.transform?.m02 || 0, y: r.transform?.m12 || 0, w: Math.round(r.size.x), h: Math.round(r.size.y), page: page2, bg: solid ? hex(solid.color) : '#ffffff', parts: [] };
      if (page2) { let l = vis(f); while (l.length === 1 && l[0].type === 'FRAME' && straight(l[0]) && vis(l[0]).length > 1 && l[0].size.y > r.size.y * .6 && !fillsOf(l[0]).some((p) => p.visible !== false && p.type !== 'SOLID')) { ox += l[0].transform?.m02 || 0; oy += l[0].transform?.m12 || 0; f = l[0]; const c = fillsOf(f).filter((p) => p.type === 'SOLID' && p.visible !== false).pop(); if (c) res.bg = hex(c.color); l = vis(f); } res.parts = l.map((c) => one(c, Math.round(ox + (c.transform?.m02 || 0)), Math.round(oy + (c.transform?.m12 || 0)))).filter((p) => p.svg); }
      else { const p = one(r, 0, 0); if (p.svg) res.parts = [p]; } if (res.parts.length) out.push(res);
    }
    return { key: doc.key, roots: out, miss: miss.size, pics: pics.size, fonts: [...fonts] };
  }
  return { is, parse, build };
})();
