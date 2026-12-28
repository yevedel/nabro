/* ===================== 0.24: копировать и вставлять, в том числе между двумя Nabro. У расширения, сайта и файла память разная, общий у них только буфер обмена ===================== */
/* Свой тип в буфере видят все окна Chrome, а в других программах вставится просто текст */
const CB = { type: 'application/x-nabro', card: null, said: false, last: '', n: 0 };
const cbTyping = () => /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || !!document.querySelector('dialog[open]');
function cbPack() {
  const fs = selItems().filter((i) => i.t === 'frame'), ids = new Set(sel); for (const f of fs) for (const k of kids(f)) ids.add(k.id);
  const items = S.items.filter((i) => ids.has(i.id) && (!i.a || (ids.has(i.a) && ids.has(i.b)))).map((i) => (i.hist ? { ...i, hist: undefined } : i)); if (!items.length) return null;
  const b = bbox(items), f = frames().find((q) => inside({ ...b, t: 'group' }, q)) || by(cur), ff = new Set(items.map((i) => i.ff).filter(Boolean));
  return { nabro: 1, id: Math.random().toString(36).slice(2), me: ME, pj: PJ.cur, at: { x: b.x - f.x, w: f.w }, items, wf: fs.length ? [] : frames().flatMap((q) => q.wf || []).filter((q, n, l) => ff.has(q.ff) && l.indexOf(q) === n) };
}
function cbCopy(e, cut) {
  const card = CB.card; CB.card = null; if (!card && (cbTyping() || editing || stage.hidden || !sel.size || String(getSelection()))) return;
  const d = card ? { nabro: 1, card } : cbPack(); if (!d) return; e.preventDefault(); e.stopImmediatePropagation();
  e.clipboardData.setData(CB.type, JSON.stringify(d)); const t = (d.items || card.parts || []).filter((i) => i.t === 'text').map((i) => i.raw ?? i.text).join('\n'); if (t) e.clipboardData.setData('text/plain', t);
  CB.last = d.id || ''; CB.n = 0; if (cut) { CB.last = ''; del(); } if (!CB.said || card) { CB.said = true; tell('Скопировал. Cmd+V вставит это здесь или в другом открытом Nabro.'); }
}
addEventListener('copy', (e) => cbCopy(e), true); addEventListener('cut', (e) => cbCopy(e, true), true);
const cbCard = (T) => { const { vid, tmp, pj, ...c } = clean(T); CB.card = c; document.execCommand('copy'); if (CB.card) { CB.card = null; tell('Не получилось скопировать.'); } };
addEventListener('paste', (e) => {
  if (cbTyping()) return; const s = e.clipboardData.getData(CB.type); if (!s) return; e.preventDefault(); e.stopImmediatePropagation();
  // В буфер мог положить что угодно любой сайт, поэтому чистим так же, как файл проекта
  let d; try { d = JSON.parse(s); if (d.nabro !== 1) throw 0; if (d.card) { d.card = svClean(d.card); if (!(d.card.w > 0 && d.card.h > 0) || !(d.card.src || Array.isArray(d.card.parts))) throw 0; } else { d.items = d.items.filter((i) => i && Number.isFinite(i.id) && [i.x, i.y, i.w, i.h].every(Number.isFinite)).map((i) => svClean(i)); if (!d.items.length) throw 0; } } catch { return tell('Не получилось вставить: в буфере повреждённая копия.'); }
  if (stage.hidden) $('vS').click(); if (d.card) put({ tags: [], ...d.card }); else cbPaste(d);
}, true);
function cbPaste(d) {
  const m = new Map(), id = (v) => { if (!v) return v; if (!m.has(v)) m.set(v, nid++); return m.get(v); }, fs = d.items.filter((i) => i.t === 'frame'), b = bbox(d.items);
  const r = stage.getBoundingClientRect(), v = { x: -view.x / view.z, y: -view.y / view.z, w: r.width / view.z, h: r.height / view.z }, seen = (q) => q.x < v.x + v.w && q.x + q.w > v.x && q.y < v.y + v.h && q.y + q.h > v.y;
  const near = d.id === CB.last && d.pj === PJ.cur ? 20 * ++CB.n : 0; let f = by(cur), dx, dy; keep();
  if (fs.length) { const a = bbox(fs); dx = Math.max(...frames().map((q) => q.x + q.w)) + 120 - a.x; dy = -a.y; }
  else if (near && seen({ ...b, x: b.x + near, y: b.y + near })) dx = dy = near;
  else {
    // В чужом окне кладём в середину того, что видно; широкую секцию ставим по артборду, а не по экрану
    if (!seen(f)) f = frames().find(seen) || f; const cx = clamp(v.x + v.w / 2, f.x, f.x + f.w), cy = clamp(v.y + v.h / 2, f.y, f.y + f.h);
    const x = b.w > f.w * .85 ? (d.at?.w === f.w && Number.isFinite(d.at.x) ? f.x + d.at.x : f.x + (f.w - b.w) / 2) : clamp(cx - b.w / 2, f.x, f.x + f.w - b.w); dx = R(x - b.x); dy = R(Math.max(f.y, cy - b.h / 2) - b.y); cur = f.id;
  }
  const names = new Set(frames().map((q) => q.name)), name = (n) => { let q = n || 'About', k = 2; while (names.has(q)) q = n + ' ' + k++; names.add(q); return q; };
  const add2 = d.items.map((i) => ({ ...i, id: id(i.id), x: i.x + dx, y: i.y + dy, ...(i.gid ? { gid: id(i.gid) } : {}), ...(i.bk ? { bk: id(i.bk) } : {}), ...(i.a ? { a: id(i.a), b: id(i.b) } : {}), ...(i.t === 'frame' ? { name: name(i.name), fid: undefined } : {}) }));
  // Собранная страница ссылается на картинки по номерам, а номера здесь новые
  for (const i of add2) if (i.page) i.page = i.page.replace(/img:(\d+)/g, (s, n) => (m.has(+n) ? 'img:' + m.get(+n) : s));
  const k = (q) => q.ff + q.fw + q.fst + (q.ur || '') + q.src.length, have = new Set((f.wf || []).map(k)), wf = fs.length || !Array.isArray(d.wf) ? [] : svClean(d.wf).filter((q) => q && typeof q.ff === 'string' && /^data:[\w/+.;,=-]+$/.test(q.src) && !have.has(k(q)));
  S = { ...S, items: [...(wf.length ? S.items.map((i) => (i.id === f.id ? { ...i, wf: [...(i.wf || []), ...wf] } : i)) : S.items), ...add2] };
  const nf = add2.find((i) => i.t === 'frame'); if (nf) cur = nf.id; sel = new Set(nf ? [nf.id] : add2.map((i) => i.id)); if (!nf) grow(); webFontsOn(); setTool('move'); draw(); save(); if (nf) fit();
}
