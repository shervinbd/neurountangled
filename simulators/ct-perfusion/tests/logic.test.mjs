import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { W, H, A, blur, clean, measure, volume, hu, mirror, pattern, quality, right, total } from '../logic.js';
import { CASES, LESSONS, SOURCES, STEPS } from '../cases.js';
import { DATA } from '../data.js';

const block = (n, x0, x1, y0, y1, z0, z1, v = 1, fill = 0, T = Float32Array) => { const m = new T(n * A).fill(fill); for (let z = z0; z < z1; z++) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) m[z * A + y * W + x] = v; return m; };

test('blur keeps a flat map flat and keeps the total', () => {
  const flat = blur(new Float32Array(3 * A).fill(5), 3); assert.ok(flat.every(v => Math.abs(v - 5) < 1e-3));
  const b = block(3, 60, 80, 90, 120, 1, 2), s = blur(b, 3), sum = a => a.reduce((x, y) => x + y); assert.ok(Math.abs(sum(s) - sum(b)) < 1);
});
test('clean drops thin lines and small pieces and keeps large ones', () => {
  const m = block(2, 40, 60, 40, 60, 0, 2, 1, 0, Uint8Array); for (let x = 90; x < 150; x++) m[100 * W + x] = 1; for (let y = 150; y < 155; y++) for (let x = 20; x < 25; x++) m[y * W + x] = 1;
  const o = clean(m, 2, .005, 1); assert.equal(o.reduce((a, b) => a + b), 800); assert.equal(o[100 * W + 120], 0); assert.equal(o[152 * W + 22], 0);
});
test('core lies inside the slow tissue and volumes are in mL', () => {
  const n = 2, T = block(n, 20, 60, 50, 100, 0, 2, 10, 2), F = block(n, 10, 40, 60, 80, 0, 2, .1, 1), tissue = new Uint8Array(n * A).fill(1), m = measure({ T, F, tissue, n, mm: 5 });
  assert.equal(volume(m.slow, m.ml), 20); assert.equal(volume(m.core, m.ml), 4); assert.equal(volume(m.slow, m.ml, 0, 1), 10); assert.ok(m.core.every((v, i) => !v || m.slow[i]));
  assert.equal(volume(measure({ T: T.fill(2), F, tissue, n, mm: 5 }, 30, 6, 'R').core, .005), 6);
  assert.equal(volume(measure({ T, F, tissue, n, mm: 5 }, 30, 6, 'L').core, .005), 0);
});
test('stored brightness turns back into Hounsfield units', () => { assert.equal(hu(80), 30); assert.equal(hu(192), 100); assert.equal(Math.round(hu(255)), 740); });
test('the mirror point goes back to where it started', () => { const mid = [.2, 3], [x, y] = mirror(...mirror(50, 70, mid), mid); assert.ok(Math.hypot(x - 50, y - 70) < 1e-9); assert.deepEqual(mirror(84, 104, [0, 0]), [84, 104]); });
test('pattern at its edges', () => { assert.equal(pattern({ core: 0, slow: 4.9 }), 0); assert.equal(pattern({ core: 0, slow: 5 }), 1); assert.equal(pattern({ core: 49, slow: 100 }), 1); assert.equal(pattern({ core: 50, slow: 100 }), 2); });
test('scan quality at its edges', () => { assert.equal(quality({ move: [0, 5], vof: [0, 100, 70] }), 0); assert.equal(quality({ move: [5.1], vof: [0, 100, 10] }), 1); assert.equal(quality({ move: [1], vof: [0, 100, 71] }), 2); });
test('scoring', () => { assert.ok(right([0, 2], 2)); assert.ok(right(1, 1)); assert.ok(!right(0, 1)); assert.equal(total([{ ok: true }, { ok: false }, undefined, { ok: true }]), 2); });

test('expected answers', () => {
  const want = { k: [0, 1], l: [0, 2], m: [0, 0], n: [0, 1], o: [0, 1], e: [1, 1], q: [0, 1], r: [0, 1], t: [0, 1], u: [2, 2] };
  for (const c of CASES) assert.deepEqual([quality(c.d), pattern(c.d.vol)], want[c.id], c.id);
});
test('expected CT readings', () => { const want = { k: 0, l: 2, m: 0, n: 1, o: 0, e: 0, q: 0, r: 0, t: 1, u: [3, 0] }; for (const c of CASES) assert.deepEqual(c.ct, want[c.id], c.id); });
test('every lesson and case has its scans, slices and sources', () => {
  const has = f => assert.ok(fs.existsSync(new URL(`../cases/${f}.webp`, import.meta.url)), f);
  for (const l of LESSONS) { assert.ok(l.p && l.t); for (const r of l.ref || []) assert.ok(SOURCES[r]); if (l.fig) has('fig' + l.fig); else { assert.ok(l.z < DATA[l.c].n, l.t); for (const n of ['ct', 'cine', 'maps', 'mask', 'mri']) has(`${l.c}-${n}`); } }
  for (const c of CASES) { assert.ok([...c.z, c.mz].every(z => z >= 0 && z < c.d.n), c.id); for (const n of ['ct', 'cine', 'maps', 'mask', 'mri']) has(`${c.id}-${n}`); for (const [z, a] of Object.entries(c.arrow || {})) assert.ok(+z < c.d.n && a.length === 4 && a.every(v => v > 0 && v < 516)); assert.ok(!c.arrow || c.arrow[c.z[2]], c.id); for (const k of ['q', 'm', 'c', 'e']) assert.ok(c[k].length > 10); assert.ok([c.ct].flat().every(a => a < STEPS[2].o.length)); assert.equal(c.d.aif.length, c.d.secs); assert.equal(c.d.move.length, c.d.secs); }
  const used = new Set(LESSONS.flatMap(l => l.ref || [])); assert.ok(SOURCES.every((s, i) => used.has(i) || i > 13));
});
test('no patient is used both in a lesson and in a practice case', () => { const l = new Set(LESSONS.map(x => x.c)); assert.ok(CASES.every(c => !l.has(c.id))); });
