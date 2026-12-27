'use strict';
/* На странице: плюс на картинках, Alt для целых блоков. Работает, только пока Набросок открыт. */
(() => {
  if (globalThis.__nabrosok || /(^|\.)(figma\.com|miro\.com|docs\.google\.com)$/.test(location.hostname)) return; globalThis.__nabrosok = true;
  let beat = 0; const alive = () => { try { return !!chrome.runtime?.id; } catch { return false; } }, on = () => alive() && Date.now() - beat < 90000;
  chrome.storage.local.get('beat').then((r) => { beat = r.beat || 0; });
  chrome.storage.onChanged.addListener((c, a) => { if (a === 'local' && c.beat) { beat = c.beat.newValue || 0; if (!on()) hide(); } });
  const TAGS = ['Layout', 'Type', 'Color', 'Mood'];
  const host = document.createElement('nabrosok-ui'), root = host.attachShadow({ mode: 'closed' });
  host.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483647;pointer-events:none;display:block';
  root.innerHTML = `<style>
*{box-sizing:border-box;font:500 14px/1.35 system-ui,sans-serif}[hidden]{display:none!important}
#p{position:absolute;width:40px;height:40px;border:0;border-radius:50%;background:rgba(255,90,54,.86);-webkit-backdrop-filter:blur(10px) saturate(1.6);backdrop-filter:blur(10px) saturate(1.6);color:#16181a;display:grid;place-items:center;cursor:pointer;pointer-events:auto;box-shadow:inset 0 1px 0 rgba(255,255,255,.55),inset 0 0 0 1px rgba(255,255,255,.22),0 3px 12px rgba(0,0,0,.3);padding:0}
#p:hover{background:#ff7354}#p svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round}
#b{position:absolute;border:2px solid #0a84ff;background:rgba(10,132,255,.12);border-radius:4px}
#b span{position:absolute;left:-2px;top:-30px;padding:4px 9px;border-radius:999px;background:#16181a;color:#fff;white-space:nowrap;font-size:13px}
#b.top span{top:4px;left:4px}
#s{position:absolute;left:50%;bottom:22px;transform:translateX(-50%);display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px;max-width:calc(100% - 24px);padding:8px 8px 8px 16px;border-radius:26px;background:rgba(22,24,26,.82);-webkit-backdrop-filter:blur(18px) saturate(1.6);backdrop-filter:blur(18px) saturate(1.6);color:#fff;pointer-events:auto;box-shadow:0 8px 30px rgba(0,0,0,.4)}
#s b{margin-right:6px}#s button{height:36px;padding:0 12px;border:0;border-radius:999px;background:rgba(255,255,255,.16);color:#fff;cursor:pointer}#s button:hover{background:rgba(255,255,255,.26)}#s button[aria-pressed=true]{background:#ff5a36;color:#16181a}
button:focus-visible{outline:2px solid #fff;outline-offset:1px}
#r{position:absolute;inset:0;pointer-events:auto;cursor:crosshair;background:rgba(22,24,26,.16)}
#rb{position:absolute;border:2px solid #ff5a36;background:rgba(255,90,54,.14);border-radius:4px;display:none}
#rh{position:absolute;left:50%;top:16px;transform:translateX(-50%);padding:9px 14px;border-radius:999px;background:rgba(22,24,26,.82);-webkit-backdrop-filter:blur(18px) saturate(1.6);backdrop-filter:blur(18px) saturate(1.6);color:#fff;white-space:nowrap;max-width:calc(100% - 24px);overflow:hidden;text-overflow:ellipsis;pointer-events:none;box-shadow:0 8px 30px rgba(0,0,0,.4)}
#g{position:fixed;left:0;top:0;border-radius:10px;background:#c9cfd0 center/cover no-repeat;box-shadow:0 10px 30px rgba(0,0,0,.4);outline:2px solid #ff5a36;opacity:.94}</style>
<div id="b" hidden><span></span></div><button id="p" hidden aria-label="Add to shelf" title="To shelf"><svg viewBox="0 0 20 20"><path d="M10 4v12M4 10h12"/></svg></button><div id="s" role="status" hidden></div><div id="g" hidden></div><div id="r" hidden><div id="rb"></div><div id="rh"></div></div>`;
  const $ = (i) => root.getElementById(i), plus = $('p'), box = $('b'), say = $('s');
  const show = () => { if (!host.isConnected) document.documentElement.append(host); };
  const hide = () => { plus.hidden = box.hidden = true; cur = blk = null; };
  let cur = null, blk = null, up = 0, mx = 0, my = 0, st = 0;
  const abs = (u) => { try { return new URL(u, document.baseURI).href; } catch { return ''; } };
  const bgUrl = (cs) => (cs.backgroundImage.match(/url\((['"]?)(.*?)\1\)/) || [])[2];
  const set = (s) => (s || '').split(/,\s+/).map((q) => { const [u, d] = q.trim().split(/\s+/); return { u: abs(u), n: parseFloat(d) || 1 }; }).filter((q) => q.u).sort((a, b) => b.n - a.n);
  const best = (i) => [...set(i.srcset), ...[...(i.parentElement?.tagName === 'PICTURE' ? i.parentElement.querySelectorAll('source') : [])].flatMap((s) => set(s.srcset))].sort((a, b) => b.n - a.n).slice(0, 1).map((q) => q.u);
  const kind = (e) => { const t = e.tagName?.toUpperCase(); return t === 'IMG' || t === 'VIDEO' || t === 'CANVAS' || t === 'SVG' ? t : null; };
  const big = (r) => r.width >= 70 && r.height >= 70, whole = (e) => { const r = e.getBoundingClientRect(); return kind(e) === 'CANVAS' && r.width * r.height > innerWidth * innerHeight * .6; };
  /* картинка может лежать под прозрачной ссылкой, поэтому смотрим все слои под курсором */
  function media(x, y) {
    const l = document.elementsFromPoint(x, y).filter((e) => e !== host).slice(0, 14);
    for (const e of l) { if (kind(e) && big(e.getBoundingClientRect())) return whole(e) ? null : e; const s = e.shadowRoot?.elementsFromPoint?.(x, y).find((q) => kind(q) && big(q.getBoundingClientRect())); if (s) return s; }
    /* картинки с pointer-events:none браузер не показывает под курсором, ищем их внутри ближайшей карточки */
    let c = l[0]; for (let k = 0; c && c !== document.body && c !== document.documentElement && k < 6; k++, c = c.parentElement) {
      const q = c.querySelectorAll('img,video,canvas,svg'); if (q.length > 80) break;
      const hit = [...q].map((e) => [e, e.getBoundingClientRect()]).filter(([, r]) => big(r) && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom).sort((m, n) => m[1].width * m[1].height - n[1].width * n[1].height)[0]; if (hit) return hit[0];
    }
    return l.find((e) => { const r = e.getBoundingClientRect(); return big(r) && r.width * r.height < innerWidth * innerHeight * .9 && bgUrl(getComputedStyle(e)); }) || null;
  }
  const inlineSvg = (e) => { const c = e.cloneNode(true), r = e.getBoundingClientRect(), a = [e, ...e.querySelectorAll('*')], b = [c, ...c.querySelectorAll('*')]; a.slice(0, 600).forEach((n, k) => { const s = getComputedStyle(n); for (const p of ['fill', 'stroke', 'stroke-width', 'opacity']) b[k].style.setProperty(p, s.getPropertyValue(p)); }); c.querySelectorAll('script,foreignObject').forEach((n) => n.remove()); c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('width', r.width); c.setAttribute('height', r.height); return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c)); };
  const list = (e) => { const t = kind(e); if (t === 'IMG') return [...best(e), e.currentSrc, abs(e.src)]; if (t === 'SVG') return [inlineSvg(e)]; if (t) return []; return [abs(bgUrl(getComputedStyle(e)) || '')]; };
  const local = async (l) => Promise.all(l.map(async (u) => { if (!u.startsWith('blob:')) return u; try { const b = await (await fetch(u)).blob(); return await new Promise((y) => { const r = new FileReader(); r.onload = () => y(r.result); r.onerror = () => y(''); r.readAsDataURL(b); }); } catch { return ''; } }));
  const rect = (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
  const meta = () => ({ name: location.hostname.replace(/^www\./, ''), url: location.href, title: document.title.slice(0, 200), vw: innerWidth });
  const calm = () => { hide(); say.hidden = true; return new Promise((y) => { requestAnimationFrame(() => requestAnimationFrame(y)); setTimeout(y, 200); }); };
  async function send(m) { try { return (await chrome.runtime.sendMessage({ t: 'take', ...meta(), ...m }))?.ok; } catch { return false; } }
  function tell(t) { show(); clearTimeout(st); say.textContent = ''; const b = document.createElement('b'); b.textContent = t; say.append(b); say.hidden = false; st = setTimeout(() => { say.hidden = true; }, 3500); }
  function done(id, ok) {
    if (!ok) return tell('Could not grab it. Try Alt and click on the block.');
    tell('On the shelf. Take what?'); let tags = []; clearTimeout(st); const later = () => { clearTimeout(st); st = setTimeout(() => { say.hidden = true; }, 5000); }; later();
    for (const t of TAGS) { const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-pressed', 'false'); b.onclick = () => { tags = tags.includes(t) ? tags.filter((q) => q !== t) : [...tags, t]; b.setAttribute('aria-pressed', tags.includes(t)); chrome.runtime.sendMessage({ t: 'tags', id, tags }).catch(() => {}); later(); }; say.append(b); }
  }
  async function takeMedia(e) { const id = crypto.randomUUID(), b = rect(e), l = await local(list(e)); await calm(); tell('Getting it'); if (!l.filter(Boolean).length) await calm(); done(id, await send({ id, list: l, box: b })); }

  /* целый блок: фон, картинки и живой текст отдельными слоями */
  const col = (c) => { const m = c.match(/[\d.]+/g); if (!m || !/^rgb/.test(c)) { const n = document.createElement('canvas').getContext('2d'); n.fillStyle = c; return /^#/.test(n.fillStyle) ? { hex: n.fillStyle, op: c === 'transparent' ? 0 : 1 } : null; } const [r, g, b, a = 1] = m.map(Number); return { hex: '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''), op: a }; };
  function split(el) {
    const R = el.getBoundingClientRect(), out = [], n1 = (v) => Math.round(v * 10) / 10, rel = (r) => ({ x: n1(r.x - R.x), y: n1(r.y - R.y), w: n1(r.width), h: n1(r.height) });
    let p = el, base = null; while (p && !base) { const c = col(getComputedStyle(p).backgroundColor); if (c && c.op > .05) base = c; p = p.parentElement; }
    out.push({ t: 'rect', x: 0, y: 0, w: n1(R.width), h: n1(R.height), fill: base ? base.hex : '#ffffff', r: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0 });
    const words = (node, cs) => {
      const s = node.data, lines = [], g = document.createRange(), fs = parseFloat(cs.fontSize); let m; const re = /\S+/g;
      while ((m = re.exec(s)) && lines.length < 60) { g.setStart(node, m.index); g.setEnd(node, m.index + m[0].length); const r = g.getClientRects()[0]; if (!r || !r.width) continue; const l = lines[lines.length - 1]; if (l && Math.abs(l.y - r.y) < fs * .5) { l.s += ' ' + m[0]; l.r = Math.max(l.r, r.right); } else lines.push({ s: m[0], x: r.x, y: r.y, r: r.right, h: r.height }); }
      if (!lines.length) return; const c = col(cs.color); if (!c || c.op < .05) return;
      let t = lines.map((l) => l.s).join('\n'); if (cs.textTransform === 'uppercase') t = t.toUpperCase();
      const x = Math.min(...lines.map((l) => l.x)), w = Math.max(...lines.map((l) => l.r)) - x, last = lines[lines.length - 1], lh = lines.length > 1 ? (last.y - lines[0].y) / (lines.length - 1) / fs : 1.2;
      out.push({ t: 'text', x: n1(x - R.x), y: n1(lines[0].y - R.y + (lines[0].h - fs * 1.2) / 2), w: n1(w), h: n1(fs * lh * lines.length), text: t, fs: n1(fs), fw: +cs.fontWeight || 400, lh: +lh.toFixed(2), lw: lines.map((l) => +((l.r - l.x) / w).toFixed(3)), ff: cs.fontFamily.split(',')[0].replace(/["'<>&]/g, '').trim(), fill: c.hex, op: c.op, al: cs.textAlign === 'center' && lines.length > 1 ? 'c' : '' });
    };
    const walk = (e, top) => {
      if (out.length > 450 || e === host) return; const cs = getComputedStyle(e); if (cs.display === 'none' || +cs.opacity < .05) return;
      const r = e.getBoundingClientRect(), vis = cs.visibility !== 'hidden' && r.width > 1 && r.height > 1 && r.right > R.x && r.x < R.right && r.bottom > R.y && r.y < R.bottom, k = kind(e), rad = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, r.width / 2, r.height / 2);
      if (vis && !top) { const c = col(cs.backgroundColor), gr = cs.backgroundImage.includes('gradient(') && col((cs.backgroundImage.match(/rgba?\([^)]*\)/) || ['transparent'])[0]), f = c && c.op > .03 ? c : gr && gr.op > .03 ? gr : null, bw = parseFloat(cs.borderTopWidth), bc = bw && parseFloat(cs.borderLeftWidth) ? col(cs.borderTopColor) : null, b = bc && bc.op > .05; if ((f || b) && !k) out.push({ t: 'rect', ...rel(r), fill: f ? f.hex : 'none', op: f ? f.op : 1, r: rad, ...(b ? { st: bc.hex, sw: bw } : {}) }); }
      if (vis && !k) { const u = bgUrl(cs); if (u) out.push({ t: 'img', ...rel(r), list: [abs(u)], r: rad }); }
      if (k) { if (vis) out.push({ t: 'img', ...rel(r), list: list(e), r: rad, fit: k === 'SVG' || cs.objectFit === 'contain' ? 'meet' : '' }); return; }
      if (/^(SCRIPT|STYLE|NOSCRIPT|IFRAME|TEMPLATE)$/.test(e.tagName)) return;
      if (/^(INPUT|TEXTAREA)$/.test(e.tagName)) { const t = e.type === 'password' ? '' : e.placeholder; if (vis && t) { const fs = parseFloat(cs.fontSize); out.push({ t: 'text', x: n1(r.x - R.x + parseFloat(cs.paddingLeft)), y: n1(r.y - R.y + (r.height - fs * 1.2) / 2), w: n1(r.width), h: n1(fs * 1.2), text: t.slice(0, 200), fs, fw: 400, fill: '#8a9193' }); } return; }
      for (const n of (e.shadowRoot || e).childNodes) if (n.nodeType === 1) walk(n); else if (n.nodeType === 3 && vis && n.data.trim()) words(n, cs);
    };
    walk(el, true); return out;
  }
  async function takeBlock(e) { const id = crypto.randomUUID(), b = rect(e), parts = split(e); for (const p of parts) if (p.list) p.list = await local(p.list); await calm(); const ok = send({ id, parts, box: b }); setTimeout(() => { if (say.hidden) tell('Getting the block'); }, 700); done(id, await ok); }
  function block(x, y) {
    let e = document.elementsFromPoint(x, y).find((q) => q !== host); if (!e) return null; const ok = (n) => { const r = n.getBoundingClientRect(); return r.width >= 180 && r.height >= 90; };
    while (e.parentElement && e.parentElement !== document.body && !ok(e)) e = e.parentElement;
    for (let k = 0; k < up; k++) { let p = e.parentElement; const r = e.getBoundingClientRect(); while (p && p !== document.body && Math.abs(p.getBoundingClientRect().width - r.width) < 4 && Math.abs(p.getBoundingClientRect().height - r.height) < 4) p = p.parentElement; if (!p || p === document.documentElement) break; e = p; }
    return e;
  }
  function paint(alt) {
    if (!on()) return hide(); show();
    if (alt) { plus.hidden = true; cur = null; blk = block(mx, my); if (!blk) return hide(); const r = blk.getBoundingClientRect(); box.hidden = false; box.classList.toggle('top', r.y < 34); box.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.width}px;height:${r.height}px`; box.firstChild.textContent = `${Math.round(r.width)} × ${Math.round(r.height)}. Click takes the block, the wheel changes its scope`; return; }
    box.hidden = true; blk = null; cur = media(mx, my); plus.hidden = !cur;
    if (cur) { const r = cur.getBoundingClientRect(); plus.style.left = Math.max(8, r.x + 10) + 'px'; plus.style.top = Math.min(innerHeight - 48, Math.max(8, r.y + 10)) + 'px'; }
  }
  let raf = 0; const ask = (e) => { if (raf) return; const a = e.altKey; raf = requestAnimationFrame(() => { raf = 0; paint(a); }); };
  addEventListener('mousemove', (e) => { if (!on() || e.buttons) return; mx = e.clientX; my = e.clientY; if (e.composedPath()[0] === host || e.target === host) return; if (!e.altKey) up = 0; ask(e); }, { capture: true, passive: true });
  addEventListener('keydown', (e) => { if (e.key === 'Alt' && on() && !e.repeat) { up = 0; ask(e); } if (e.key === 'Escape') hide(); }, true);
  addEventListener('keyup', (e) => { if (e.key === 'Alt' && blk) { e.preventDefault(); up = 0; paint(false); } }, true);
  addEventListener('blur', () => { box.hidden = true; blk = null; });
  addEventListener('scroll', () => { if (!plus.hidden || !box.hidden) requestAnimationFrame(() => paint(!box.hidden)); }, { capture: true, passive: true });
  addEventListener('wheel', (e) => { if (!e.altKey || !blk) return; e.preventDefault(); up = Math.max(0, Math.min(12, up + (e.deltaY < 0 ? 1 : -1))); paint(true); }, { capture: true, passive: false });
  document.documentElement.addEventListener('mouseleave', hide);
  for (const t of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) addEventListener(t, (e) => { if (!e.altKey || !on() || e.button || e.target === host) return; e.preventDefault(); e.stopImmediatePropagation(); if (t === 'click') { mx = e.clientX; my = e.clientY; const b = blk || block(mx, my); if (b) takeBlock(b); } }, true);
  plus.addEventListener('click', (e) => { e.stopPropagation(); if (cur) takeMedia(cur); });

  /* перенос в Набросок. Сначала обычное перетаскивание браузера, а если сайт его запрещает, свой перенос: он не зависит от разметки сайта */
  const ghost = $('g'); let lent = [], cand = null, carry = null, eat = 0, sent = 0, noSel = null;
  const unlend = () => { for (const [n, d, u] of lent) { d === null ? n.removeAttribute('draggable') : n.setAttribute('draggable', d); u ? n.style.setProperty('-webkit-user-drag', u) : n.style.removeProperty('-webkit-user-drag'); } lent = []; };
  const lend = (n) => { lent.push([n, n.getAttribute('draggable'), n.style.getPropertyValue('-webkit-user-drag')]); n.setAttribute('draggable', 'true'); n.style.setProperty('-webkit-user-drag', 'element', 'important'); };
  const msg = (m) => { try { chrome.runtime.sendMessage(m).catch(() => {}); } catch {} };
  const where = (e) => ({ sx: e.screenX, sy: e.screenY, cx: e.clientX, cy: e.clientY, iw: innerWidth, ih: innerHeight, dpr: devicePixelRatio });
  const quit = () => { const c = carry; carry = null; ghost.hidden = true; noSel?.remove(); noSel = null; return c; };
  addEventListener('pointerdown', (e) => { unlend(); cand = null; if (!on() || e.altKey || e.button || e.pointerType === 'touch' || e.target === host || !(e.target instanceof Element) || e.target.closest('input,textarea,select,video,[contenteditable]')) return; const md = media(e.clientX, e.clientY); if (!md || /VIDEO|CANVAS/.test(kind(md) || '')) return; lend(e.target); cand = { m: md, x: e.clientX, y: e.clientY }; }, true);
  addEventListener('pointermove', (e) => {
    if (carry) { ghost.style.transform = `translate(${e.clientX + 14}px,${e.clientY + 14}px)`; const n = performance.now(); if (n - sent > 40) { sent = n; msg({ t: 'carry', id: carry.id, ...where(e) }); } return; }
    if (!cand || !(e.buttons & 1) || Math.hypot(e.clientX - cand.x, e.clientY - cand.y) < 12) return;
    const m = cand.m, b = rect(m), l = list(m), id = crypto.randomUUID(); cand = null; if (!b.w || !b.h) return;
    let src = (kind(m) === 'IMG' && (m.currentSrc || m.src)) || l.find((u) => /^https?:/.test(u || '')) || ''; if (src.length > 1500) src = '';
    carry = { id }; hide(); show(); const ar = b.w / b.h, gw = ar >= 1 ? 132 : 132 * ar;
    ghost.style.cssText = `width:${gw}px;height:${gw / ar}px;transform:translate(${e.clientX + 14}px,${e.clientY + 14}px)` + (src ? `;background-image:url("${src.replace(/["\\\n]/g, '')}")` : ''); ghost.hidden = false;
    getSelection()?.removeAllRanges(); noSel = document.createElement('style'); noSel.textContent = '*{user-select:none!important;-webkit-user-select:none!important}'; document.documentElement.append(noSel);
    msg({ t: 'carry', id, start: 1, src, ar, ...where(e) }); local(l).then((q) => send({ id, list: q, box: b, tmp: true }));
  }, true);
  addEventListener('pointerup', (e) => { unlend(); cand = null; if (!carry) return; const c = quit(), out = e.clientX < 0 || e.clientY < 0 || e.clientX > innerWidth || e.clientY > innerHeight; msg(out ? { t: 'drop', id: c.id, ...where(e) } : { t: 'carry', id: c.id, off: 1 }); eat = Date.now(); }, true);
  addEventListener('click', (e) => { if (Date.now() - eat < 400) { eat = 0; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && carry) msg({ t: 'carry', id: quit().id, off: 1 }); }, true);
  addEventListener('blur', () => { if (carry) msg({ t: 'carry', id: quit().id, off: 1 }); });
  addEventListener('dragend', unlend, true);
  addEventListener('dragstart', (e) => {
    if (!on() || !e.dataTransfer) return; const m = media(e.clientX, e.clientY); if (!m) return; e.stopImmediatePropagation(); const c = carry && quit(), id = c ? c.id : crypto.randomUUID(), b = rect(m), l = list(m); cand = null; hide();
    if (c) msg({ t: 'carry', id, off: 1 });
    e.dataTransfer.effectAllowed = 'copy'; e.dataTransfer.setData('text/x-nabrosok', id); if (kind(m) === 'IMG') e.dataTransfer.setDragImage(m, Math.min(60, b.w / 2), Math.min(60, b.h / 2));
    if (!c) local(l).then((q) => send({ id, list: q, box: b, tmp: true }));
  }, true);
  /* захват области или элемента по хоткею: работает и при закрытом Наброске. Вместе с картинкой снимаем стили с живой страницы */
  const reg = $('r'), rb = $('rb'); let rg = null;
  function styles(b, el) {
    const hex = (c) => { const q = col(c); return q && q.op > .2 ? q.hex : ''; }, top = (m, n) => [...m].sort((x, y) => y[1] - x[1]).slice(0, n).map((q) => q[0]), ff = (v) => v.split(',')[0].replace(/["']/g, '').trim();
    let rootEl = el || document.elementsFromPoint(b.x + b.w / 2, b.y + b.h / 2).find((e) => e !== host) || document.body;
    if (!el) while (rootEl.parentElement && rootEl !== document.body) { const q = rootEl.getBoundingClientRect(); if (q.left <= b.x + 2 && q.top <= b.y + 2 && q.right >= b.x + b.w - 2 && q.bottom >= b.y + b.h - 2) break; rootEl = rootEl.parentElement; }
    const fonts = new Map(), text = new Map(), bg = new Map(), rad = new Map(), btn = [], sh = new Set(); let n = 0;
    const walk = (e) => {
      if (n++ > 600 || e === host || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(e.tagName)) return; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return;
      const q = e.getBoundingClientRect(), box = q.width > 1 && q.height > 1; if (box && !(q.right > b.x && q.left < b.x + b.w && q.bottom > b.y && q.top < b.y + b.h)) return;
      if (box) {
        const c = hex(cs.backgroundColor); if (c) bg.set(c, (bg.get(c) || 0) + Math.min(q.width * q.height, b.w * b.h));
        const rr = parseFloat(cs.borderTopLeftRadius) || 0; if (rr > 0 && q.width > 24) { const k = rr >= Math.min(q.width, q.height) / 2 - 1 ? 'pill' : Math.round(rr) + 'px'; rad.set(k, (rad.get(k) || 0) + 1); }
        if (cs.boxShadow && cs.boxShadow !== 'none' && sh.size < 2) sh.add(cs.boxShadow.slice(0, 90));
        if ((/^(A|BUTTON)$/.test(e.tagName) || e.getAttribute('role') === 'button') && c && btn.length < 2 && q.height > 24 && q.height < 90) btn.push({ bg: c, color: hex(cs.color), r: Math.round(rr), pad: `${Math.round(parseFloat(cs.paddingTop))}px ${Math.round(parseFloat(cs.paddingLeft))}px`, fs: Math.round(parseFloat(cs.fontSize)), fw: +cs.fontWeight || 400 });
        let len = 0; for (const t of e.childNodes) if (t.nodeType === 3) len += t.data.trim().length;
        if (len) { const fs = Math.round(parseFloat(cs.fontSize) * 10) / 10, k = [ff(cs.fontFamily), fs, +cs.fontWeight || 400, cs.lineHeight === 'normal' ? '' : +(parseFloat(cs.lineHeight) / fs).toFixed(2), parseFloat(cs.letterSpacing) ? +(parseFloat(cs.letterSpacing) / fs).toFixed(3) : '', cs.textTransform === 'uppercase' ? 'caps' : ''].join('|'); fonts.set(k, (fonts.get(k) || 0) + len * fs); const tc = hex(cs.color); if (tc) text.set(tc, (text.get(tc) || 0) + len); }
      }
      for (const k of (e.shadowRoot || e).children) walk(k);
    };
    walk(rootEl);
    let p = rootEl, base = ''; while (p && !base) { base = hex(getComputedStyle(p).backgroundColor); p = p.parentElement; }
    const bcs = getComputedStyle(document.body);
    return { fonts: top(fonts, 5).map((k) => { const [f, fs, fw, lh, ls, tt] = k.split('|'); return { ff: f, fs: +fs, fw: +fw, ...(lh ? { lh: +lh } : {}), ...(ls ? { ls: +ls } : {}), ...(tt ? { caps: 1 } : {}) }; }), text: top(text, 4), bg: [...new Set([base || '#ffffff', ...top(bg, 4)])].slice(0, 5), radius: top(rad, 3), ...(sh.size ? { shadow: [...sh] } : {}), ...(btn.length ? { btn } : {}), page: { ff: ff(bcs.fontFamily), bg: hex(bcs.backgroundColor) || hex(getComputedStyle(document.documentElement).backgroundColor) || '#ffffff' } };
  }
  const rEnd = () => { rg = null; reg.hidden = true; }, rBox = (q) => { rb.style.cssText = `display:block;left:${q.x}px;top:${q.y}px;width:${q.w}px;height:${q.h}px`; };
  function region() { if (rg) return; hide(); say.hidden = true; show(); rg = { el: null }; up = 0; reg.hidden = false; rb.style.display = 'none'; $('rh').textContent = 'Drag an area or click an element. Enter saves the whole screen, Esc cancels.'; }
  async function takeArea(b, el, page) {
    const id = crypto.randomUUID(); let css = null; try { css = styles(b, page ? document.body : el); } catch {}
    const k = el && !page && kind(el), l = k === 'IMG' || k === 'SVG' ? await local(list(el)) : [];
    await calm(); tell('Getting it'); done(id, await send({ id, list: l, box: b, css }));
  }
  reg.addEventListener('pointermove', (e) => {
    if (!rg) return; if (rg.p) { rg.box = { x: Math.min(rg.p.x, e.clientX), y: Math.min(rg.p.y, e.clientY), w: Math.abs(e.clientX - rg.p.x), h: Math.abs(e.clientY - rg.p.y) }; if (rg.box.w > 6 || rg.box.h > 6) { rg.drag = true; rBox(rg.box); } return; }
    const m = media(e.clientX, e.clientY) || block(e.clientX, e.clientY); rg.el = m; if (m) rBox(rect(m)); else rb.style.display = 'none';
  });
  reg.addEventListener('pointerdown', (e) => { if (!rg || e.button) return; e.preventDefault(); e.stopPropagation(); try { reg.setPointerCapture(e.pointerId); } catch {} rg.p = { x: e.clientX, y: e.clientY }; rg.drag = false; });
  reg.addEventListener('pointerup', (e) => { if (!rg || !rg.p) return; e.preventDefault(); e.stopPropagation(); const g = rg; rEnd(); eat = Date.now(); if (g.drag && g.box.w > 12 && g.box.h > 12) return takeArea(g.box, null); const m = g.el || media(e.clientX, e.clientY) || block(e.clientX, e.clientY); if (m) takeArea(rect(m), m); });
  for (const t of ['mousedown', 'mouseup', 'click', 'contextmenu']) reg.addEventListener(t, (e) => { e.preventDefault(); e.stopPropagation(); });
  addEventListener('keydown', (e) => { if (!rg) return; if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); rEnd(); } else if (e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); rEnd(); takeArea({ x: 0, y: 0, w: innerWidth, h: innerHeight }, document.body, true); } }, true);
  chrome.runtime.onMessage.addListener((m) => { if (m.t === 'said') done(m.id, m.ok); if (m.t === 'region') region(); if (m.t === 'blank') { host.style.visibility = 'hidden'; setTimeout(() => { host.style.visibility = ''; }, 500); } });
})();
