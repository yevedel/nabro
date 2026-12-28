// Viewer for share links. Everything that came from the link is drawn in frames without scripts and without this site's origin.
const $ = (i) => document.getElementById(i), id = location.pathname.split('/').pop();
let D = null, tab = 'board', at = { board: 0, page: 0 }, V = { x: 0, y: 0, z: 1 }, fonts = '', free = false;
const say = (t) => { $('msg').textContent = t; $('msg').hidden = false; };

async function part(q) { const r = await fetch('/api/share?' + new URLSearchParams({ id, ...q }), { cache: 'no-store' }); if (!r.ok) throw Object.assign(new Error('share'), { status: r.status }); return r; }
async function grab() {
  const m = await (await part({})).json(), l = await Promise.all(Array.from({ length: m.parts }, (_, n) => part({ v: m.v, n }).then((r) => r.blob())));
  return new Response(new Blob(l).stream().pipeThrough(new DecompressionStream('gzip'))).json();
}
// A frame without an origin cannot load the site's fonts, so they go in as data.
const b64 = async (u) => { const r = await fetch(u), b = await r.blob(); return new Promise((y) => { const f = new FileReader(); f.onload = () => y(f.result); f.readAsDataURL(b); }); };
async function font() {
  const l = await Promise.all([['latin', 'U+0-3FF,U+2000-20CF,U+2100-2BFF'], ['cyrillic', 'U+400-4FF,U+2116']].map(async ([n, r]) => `@font-face{font-family:Onest;font-weight:100 900;unicode-range:${r};src:url(${await b64(`/nabrosok/onest-${n}-wght-normal.woff2`)})}`));
  fonts = `<style>${l.join('')}</style>`;
}
function frame(html, title, sandbox) { const f = document.createElement('iframe'); f.setAttribute('sandbox', sandbox); f.referrerPolicy = 'no-referrer'; f.title = title; f.srcdoc = html; return f; }

const list = () => (tab === 'page' ? D.pages : D.boards), one = () => list()[at[tab === 'page' ? 'page' : 'board']];
function place() { const f = $('board').firstChild; if (!f) return; f.style.transform = `translate(${V.x}px,${V.y}px) scale(${V.z})`; $('zoom').children[1].textContent = Math.round(V.z * 100) + '%'; }
function fit() { const b = one(), W = $('board').clientWidth, H = $('board').clientHeight, z = Math.min(1, (W - 48) / b.w); V = { z, x: (W - b.w * z) / 2, y: b.h * z < H - 48 ? (H - b.h * z) / 2 : 24 }; free = false; place(); }
function zoom(k, x = $('board').clientWidth / 2, y = $('board').clientHeight / 2) { const z = Math.min(8, Math.max(.05, V.z * k)), q = z / V.z; V = { z, x: x - (x - V.x) * q, y: y - (y - V.y) * q }; free = true; place(); }

function draw() {
  const b = one(); for (const t of ['board', 'page', 'brief']) $(t).hidden = t !== tab; $('zoom').hidden = tab !== 'board'; $('acts').hidden = tab === 'board';
  for (const t of $('tabs').children) t.setAttribute('aria-pressed', t.dataset.t === tab);
  $('pick').replaceChildren(...list().map((q, n) => new Option(q.name, n))); $('pick').value = at[tab === 'page' ? 'page' : 'board']; $('pick').hidden = list().length < 2; $('copy').textContent = tab === 'page' ? 'Copy code' : 'Copy brief';
  if (tab === 'brief') { $('brief').firstChild.textContent = b.brief; $('brief').scrollTop = 0; return; }
  if ($(tab).data === b) return tab === 'board' && !free ? fit() : undefined; $(tab).data = b;
  if (tab === 'page') { const f = frame(b.html.replace(/<head[^>]*>|^/i, (m) => m + '<base target="_blank">'), b.name, 'allow-popups allow-popups-to-escape-sandbox'); if (b.m) f.style.maxWidth = b.w + 'px'; $('page').replaceChildren(f); return; }
  const f = frame(`<!doctype html><meta charset="utf-8">${fonts}<style>html,body{margin:0;overflow:hidden}svg{display:block}</style>${b.svg}`, b.name, ''); f.style.width = b.w + 'px'; f.style.height = b.h + 'px'; $('board').replaceChildren(f); fit();
}

$('tabs').onclick = (e) => { const t = e.target.dataset.t; if (t) { tab = t; draw(); } };
$('pick').onchange = () => { at[tab === 'page' ? 'page' : 'board'] = +$('pick').value; draw(); };
$('zoom').onclick = (e) => { const z = e.target.dataset.z; if (z) +z ? zoom(+z) : fit(); };
const text = () => (tab === 'page' ? one().html : one().brief);
$('copy').onclick = async () => { const b = $('copy'), was = b.textContent; try { await navigator.clipboard.writeText(text()); b.textContent = 'Copied'; } catch { b.textContent = 'Copy failed'; } setTimeout(() => { if (b.textContent.startsWith('Cop')) b.textContent = was; }, 1500); };
$('save').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text()], { type: 'application/octet-stream' })); a.download = one().name.replace(/[\\/:*?"<>|]+/g, '-') + (tab === 'page' ? '.html' : '.md'); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };

const B = $('board'), P = new Map(), pos = (e) => { const r = B.getBoundingClientRect(); return [e.clientX - r.x, e.clientY - r.y]; };
B.addEventListener('wheel', (e) => { e.preventDefault(); const k = e.deltaMode ? 16 : 1; if (e.ctrlKey || e.metaKey) zoom(Math.exp(-Math.max(-60, Math.min(60, e.deltaY * k)) * .01), ...pos(e)); else { V.x -= (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * k; V.y -= (e.shiftKey && !e.deltaX ? 0 : e.deltaY) * k; free = true; place(); } }, { passive: false });
B.onpointerdown = (e) => { B.setPointerCapture(e.pointerId); P.set(e.pointerId, pos(e)); B.classList.add('on'); };
B.onpointermove = (e) => {
  const a = P.get(e.pointerId); if (!a) return; const b = pos(e), o = [...P].find(([k]) => k !== e.pointerId)?.[1]; free = true;
  if (o) { const d = (p) => Math.hypot(p[0] - o[0], p[1] - o[1]), m = [(b[0] + o[0]) / 2, (b[1] + o[1]) / 2]; V.x += (b[0] - a[0]) / 2; V.y += (b[1] - a[1]) / 2; zoom(d(b) / Math.max(1, d(a)), ...m); } else { V.x += b[0] - a[0]; V.y += b[1] - a[1]; place(); }
  P.set(e.pointerId, b);
};
B.onpointerup = B.onpointercancel = (e) => { P.delete(e.pointerId); if (!P.size) B.classList.remove('on'); };
B.onkeydown = (e) => { const s = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key]; if (s) { V.x += s[0]; V.y += s[1]; free = true; place(); } else if (e.key === '+' || e.key === '=') zoom(1.25); else if (e.key === '-') zoom(.8); else if (e.key === '0') fit(); else return; e.preventDefault(); };
addEventListener('resize', () => { if (D && tab === 'board' && !free) fit(); });

(async () => {
  try {
    const [d] = await Promise.all([grab(), font().catch(() => {})]); if (d.nabro !== 1 || !d.boards?.length) throw new Error('data'); D = d;
    document.title = d.name + ', Nabro'; $('name').textContent = d.name; $('when').textContent = new Date(d.ts).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    $('tabs').children[1].hidden = !d.pages.length; $('msg').hidden = true; document.querySelector('header').hidden = false; draw();
  } catch (x) { console.warn(x); say(x.status === 404 || x.status === 400 ? 'This link is closed or does not exist. Ask its author for a new one.' : 'Could not load the project. Reload the page to try again.'); }
})();
