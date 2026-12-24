'use strict';
/* На странице: плюс на картинках, Alt для целых блоков. Работает, только пока Набросок открыт. */
(() => {
  if (globalThis.__nabrosok || /(^|\.)(figma\.com|miro\.com|docs\.google\.com)$/.test(location.hostname)) return; globalThis.__nabrosok = true;
  let beat = 0; const alive = () => { try { return !!chrome.runtime?.id; } catch { return false; } }, on = () => alive() && Date.now() - beat < 90000;
  chrome.storage.local.get('beat').then((r) => { beat = r.beat || 0; });
  chrome.storage.onChanged.addListener((c, a) => { if (a === 'local' && c.beat) { beat = c.beat.newValue || 0; if (!on()) hide(); } });
  const TAGS = ['Композиция', 'Шрифт', 'Цвет', 'Настроение'];
  const host = document.createElement('nabrosok-ui'), root = host.attachShadow({ mode: 'closed' });
  host.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483647;pointer-events:none;display:block';
  root.innerHTML = `<style>
*{box-sizing:border-box;font:500 14px/1.35 system-ui,sans-serif}[hidden]{display:none!important}
#p{position:absolute;width:40px;height:40px;border:0;border-radius:11px;background:#ff5a36;color:#16181a;display:grid;place-items:center;cursor:pointer;pointer-events:auto;box-shadow:0 2px 10px rgba(0,0,0,.35);padding:0}
#p:hover{background:#ff7354}#p svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round}
#b{position:absolute;border:2px solid #2f3cff;background:rgba(47,60,255,.12);border-radius:4px}
#b span{position:absolute;left:-2px;top:-30px;padding:4px 9px;border-radius:7px;background:#16181a;color:#fff;white-space:nowrap;font-size:13px}
#b.top span{top:4px;left:4px}
#s{position:absolute;left:50%;bottom:22px;transform:translateX(-50%);display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px;max-width:calc(100% - 24px);padding:8px 8px 8px 16px;border-radius:14px;background:#16181a;color:#fff;pointer-events:auto;box-shadow:0 8px 30px rgba(0,0,0,.4)}
#s b{margin-right:6px}#s button{height:36px;padding:0 12px;border:0;border-radius:9px;background:#3a4043;color:#fff;cursor:pointer}#s button:hover{background:#50585b}#s button[aria-pressed=true]{background:#ff5a36;color:#16181a}
button:focus-visible{outline:2px solid #fff;outline-offset:1px}</style>
<div id="b" hidden><span></span></div><button id="p" hidden aria-label="Положить в лоток" title="В лоток"><svg viewBox="0 0 20 20"><path d="M10 4v12M4 10h12"/></svg></button><div id="s" role="status" hidden></div>`;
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
    if (!ok) return tell('Не получилось забрать. Попробуй Alt и клик по блоку.');
    tell('В лотке. Что взять?'); let tags = []; clearTimeout(st); const later = () => { clearTimeout(st); st = setTimeout(() => { say.hidden = true; }, 5000); }; later();
    for (const t of TAGS) { const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-pressed', 'false'); b.onclick = () => { tags = tags.includes(t) ? tags.filter((q) => q !== t) : [...tags, t]; b.setAttribute('aria-pressed', tags.includes(t)); chrome.runtime.sendMessage({ t: 'tags', id, tags }).catch(() => {}); later(); }; say.append(b); }
  }
  async function takeMedia(e) { const id = crypto.randomUUID(), b = rect(e), l = await local(list(e)); await calm(); tell('Забираю'); if (!l.filter(Boolean).length) await calm(); done(id, await send({ id, list: l, box: b })); }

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
  async function takeBlock(e) { const id = crypto.randomUUID(), b = rect(e), parts = split(e); for (const p of parts) if (p.list) p.list = await local(p.list); await calm(); const ok = send({ id, parts, box: b }); setTimeout(() => { if (say.hidden) tell('Забираю блок'); }, 700); done(id, await ok); }
  function block(x, y) {
    let e = document.elementsFromPoint(x, y).find((q) => q !== host); if (!e) return null; const ok = (n) => { const r = n.getBoundingClientRect(); return r.width >= 180 && r.height >= 90; };
    while (e.parentElement && e.parentElement !== document.body && !ok(e)) e = e.parentElement;
    for (let k = 0; k < up; k++) { let p = e.parentElement; const r = e.getBoundingClientRect(); while (p && p !== document.body && Math.abs(p.getBoundingClientRect().width - r.width) < 4 && Math.abs(p.getBoundingClientRect().height - r.height) < 4) p = p.parentElement; if (!p || p === document.documentElement) break; e = p; }
    return e;
  }
  function paint(alt) {
    if (!on()) return hide(); show();
    if (alt) { plus.hidden = true; cur = null; blk = block(mx, my); if (!blk) return hide(); const r = blk.getBoundingClientRect(); box.hidden = false; box.classList.toggle('top', r.y < 34); box.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.width}px;height:${r.height}px`; box.firstChild.textContent = `${Math.round(r.width)} × ${Math.round(r.height)}. Клик берёт блок, колесо меняет охват`; return; }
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

  /* перетаскивание прямо в панель, даже если сайт накрыл картинку ссылкой */
  let lent = null; const unlend = () => { if (lent) { lent[1] === null ? lent[0].removeAttribute('draggable') : lent[0].setAttribute('draggable', lent[1]); lent = null; } };
  addEventListener('pointerdown', (e) => { unlend(); if (!on() || e.altKey || e.button || e.target === host || !(e.target instanceof Element) || e.target.closest('input,textarea,select,video,[contenteditable]')) return; const md = media(e.clientX, e.clientY); if (!md || /VIDEO|CANVAS/.test(kind(md) || '')) return; lent = [e.target, e.target.getAttribute('draggable')]; e.target.setAttribute('draggable', 'true'); }, true);
  addEventListener('pointerup', unlend, true); addEventListener('dragend', unlend, true);
  addEventListener('dragstart', (e) => {
    if (!on() || !e.dataTransfer) return; const m = media(e.clientX, e.clientY); if (!m) return; e.stopImmediatePropagation(); const id = crypto.randomUUID(), b = rect(m), l = list(m); hide();
    e.dataTransfer.effectAllowed = 'copy'; e.dataTransfer.setData('text/x-nabrosok', id); if (kind(m) === 'IMG') e.dataTransfer.setDragImage(m, Math.min(60, b.w / 2), Math.min(60, b.h / 2));
    local(l).then((q) => send({ id, list: q, box: b, tmp: true }));
  }, true);
  chrome.runtime.onMessage.addListener((m) => { if (m.t === 'said') done(m.id, m.ok); });
})();
