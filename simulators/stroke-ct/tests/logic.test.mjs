// Run: node tests/logic.test.mjs [ans.json]
import assert from 'node:assert';import fs from 'node:fs';
import { CASES, LESSONS, SOURCES, REGIONS, SEGS } from '../cases.js';import * as L from '../logic.js';
for (const c of CASES) {
  const g = L.gradeAspects(c, c.side || 'L', c.core || []); assert.equal(g.pts, 2); assert.equal(g.right, 10 - (c.core || []).length);
  if (c.core?.length) { assert.equal(L.gradeAspects(c, c.side === 'L' ? 'R' : 'L', c.core).pts, 0); assert.equal(L.gradeAspects(c, c.side, []).pts, c.core.length === 1 ? 1 : 0); assert.equal(L.gradeAspects(c, c.side, c.core.slice(1)).pts, 1); }
  assert.equal(L.mismatch([c.vol.core, c.vol.t6]), c.perf, c.id); assert(c.vol.t4 >= c.vol.t6 && c.vol.t6 >= c.vol.t8 && c.vol.t8 >= c.vol.t10 && c.vol.cbf38 >= c.vol.core, c.id);
  if (c.occ) for (const o of c.occ) { const [x, y] = L.toAxial(o), k = L.sliceA(o[2]); assert(L.gradeArtery(c, { view: 'cta', x, y, k }).ok); assert(L.gradeArtery(c, { view: '3d', p: o }).ok); assert(!L.gradeArtery(c, { view: '3d', p: [-o[0], o[1], o[2]] }).ok || Math.abs(o[0]) < 7, 'mirror'); assert.equal(x < 208 ? 'R' : 'L', c.side); assert(!L.gradeArtery(c, 'none').ok); } else assert(L.gradeArtery(c, 'none').ok);
}
assert.equal(L.gradeAspects(CASES[0], 'L', []).yours, 10);
for (const l of LESSONS) { assert(CASES.find(c => c.id === l.c)); assert(l.ref != null, l.t); for (const r of [l.ref].flat()) assert(SOURCES[r]); }
const M = JSON.parse(fs.readFileSync(new URL('../build/measured.json', import.meta.url)));
for (const c of CASES) { const m = M.find(x => x.id === c.id); assert.equal(c.src, m.src); if (c.vol) for (const k in c.vol) assert.equal(c.vol[k], m.vol[k]); if (c.val) for (const k in c.val) assert.deepEqual(c.val[k], m.val[k]); if (c.occ) assert.deepEqual(c.occ.at(-1), m.occ.at(-1)); }
const ok = CASES[0]; assert.equal(CASES.length, 8); assert.equal(LESSONS.length, 14);
assert.equal(L.full, 5); assert.equal(L.total([{ pts: 2 }, { pts: 2 }, { pts: 1 }]), L.full); assert.equal(L.total([{ pts: 1 }, undefined, { pts: 1 }]), 2);
for (const [v, w] of [[[0, 0], 0], [[4, 4], 0], [[0, 15], 1], [[49.9, 100], 1], [[50, 100], 2], [[10, 25], 1], [[100, 110], 2]]) assert.equal(L.mismatch(v), w, String(v));
for (const c of CASES) if (c.vol) assert(c.vol.core <= c.vol.t6);
assert(L.gradeArtery(ok, { view: '3d', p: [-41, 0, -7] }).wrongSide); assert(!L.gradeArtery(ok, { view: '3d', p: [60, 0, 20] }).wrongSide); { const [x, y] = L.toAxial([-41, 0, -7]); assert(L.gradeArtery(ok, { view: 'cta', x, y, k: 18 }).wrongSide); }
for (const c of CASES) for (const o of c.occ || []) for (const [n, P] of Object.entries(L.PLANES)) {
  const k = P.at(o), [x, y] = P.to(o), back = P.from(x, y, k), view = n === 'ax' ? 'cta' : n; assert(back.every((v, i) => Math.abs(v - o[i]) <= 1.6), n + ' round trip'); assert(x > 0 && x < 416 && y > 0 && y < 516);
  assert(L.gradeArtery(c, { view, x, y, k }).ok); assert(!L.gradeArtery(c, { view, x: x + 60, y, k }).ok); assert(!L.gradeArtery(c, { view, x, y, k: k + 6 }).ok);
}
for (const [v, w] of [[[0, 4.9], 0], [[1.3, 64.6], 1], [[undefined, 50], null], [[5, NaN], null], [[10, 5], null], [[-1, 20], null]]) assert.equal(L.mismatch(v), w, String(v));
assert.equal(L.gradeArtery(ok, { view: '3d', p: ok.occ[0] }).mm, 0); for (const [x, y] of [[2, 2], [414, 2], [2, 514], [414, 514]]) for (const c of CASES) if (c.occ) for (const view of ['cta', 'cor', 'sag']) assert(!L.gradeArtery(c, { view, x, y, k: L.PLANES[view === 'cta' ? 'ax' : view].at(c.occ.at(-1)) }).ok, 'outside the head');
assert.deepEqual([...new Set(fs.readdirSync(new URL('../cases/', import.meta.url)).map(f => f[0]))].sort(), CASES.map(c => c.id).sort(), 'every scan belongs to a case');
for (const c of CASES) if (c.occ) {
  const m = M.find(x => x.id === c.id); assert.deepEqual(c.range, m.range); assert.equal(c.ref, m.ref); assert(c.range[0] <= c.vol.core && c.vol.core <= c.range[1]);
  assert(c.seg.every(s => SEGS[s] && L.gradeName(c, s, false) && !L.gradeName(c, s, true))); for (const s in SEGS) assert.equal(L.gradeName(c, s, false), c.seg.includes(s)); assert(!L.gradeName(c, '', false));
}
for (const c of CASES) if (c.range) for (const r of c.range) assert.equal(L.mismatch([r, c.vol.t6]), c.perf, c.id + ' holds across the range');
assert(!/DEFUSE|eligib|contraindic/i.test(['app.js', 'cases.js', 'index.html'].map(f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')).join()), 'no treatment criteria');
/* the distance rule on the reconstruction and on each plane, around every mark, and both marks of a double block */
for (const c of CASES) for (const o of c.occ || []) for (const [d, want] of [[0, 1], [6, 1], [11.5, 1], [20, 0]]) {
  const far = c.occ.length > 1 ? null : want; if (far == null && !want) continue;
  assert.equal(L.gradeArtery(c, { view: '3d', p: [o[0], o[1] + d, o[2]] }).ok, !!want, `${c.id} ${d} mm`);
  const [x, y] = L.toAxial([o[0], o[1] + d, o[2]]); assert.equal(L.gradeArtery(c, { view: 'cta', x, y, k: L.sliceA(o[2]) }).ok, !!want, `${c.id} axial ${d} mm`);
}
console.log('ok', CASES.length, 'cases');
