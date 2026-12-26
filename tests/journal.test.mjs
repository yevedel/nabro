// The save journal: a difference between two boards, applied to the old one, gives the new one, and stays small.
// Run: node tests/journal.test.mjs
import fs from 'node:fs'; import assert from 'node:assert';
const src = fs.readFileSync(new URL('../src/save.js', import.meta.url), 'utf8'), cut = src.slice(src.indexOf('const svCut'), src.indexOf('function svJot')), { svDiff, svJoin } = new Function(cut + ';return { svDiff, svJoin }')();
const rnd = (n) => Math.random() * n | 0, big = (c) => c.repeat(300000), clean = (o) => JSON.parse(JSON.stringify(o)); let max = 0;
for (let run = 0; run < 300; run++) {
  let a = { items: [{ id: 1, t: 'frame', page: '<p>старый текст</p>' + big('я'), hist: [{ h: big('b'), ts: 1 }] }, ...Array.from({ length: 12 }, (_, k) => ({ id: k + 2, t: 'img', x: k, src: big('q') + k }))], notes: [], skills: [] }, b = a, id = 20;
  for (let k = 0; k < 6; k++) { const n = rnd(b.items.length), l = b.items, op = rnd(7), up = (f) => ({ ...b, items: l.map((i, q) => (q === n ? { ...i, ...f(i) } : i)) });
    b = op === 0 ? up(() => ({ x: rnd(999), lw: undefined })) : op === 1 && l[n].t !== 'frame' ? { ...b, items: l.filter((_, q) => q !== n) } : op === 2 ? { ...b, items: [...l, { id: id++, t: 'rect', x: 1 }] } : op === 3 ? { ...b, items: [...l].reverse() } : op === 4 ? { ...b, notes: [...b.notes, 'n' + k] } : op === 5 ? up(({ x, ...i }) => i) : { ...b, items: l.map((i) => (i.id === 1 ? { ...i, page: i.page.replace(/^<p>[^<]*/, '<p>новый ' + rnd(1e6)), hist: [...i.hist, { h: i.page, ts: k }] } : i)) }; }
  const d = structuredClone(svDiff(a, b)); assert.deepEqual(clean(svJoin(a, d)), clean(b)); if (b.items.find((i) => i.id === 1).hist.length <= 2) max = Math.max(max, JSON.stringify(d).length);
}
assert(max < 20000, 'the difference is small, got ' + max); console.log('ok, 300 random edits, largest difference', max, 'characters of', 12 * 300000);
