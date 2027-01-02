import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { IOD, CAL, split, pair, mixed, iodine, vnc, vnca, kev, perKev, verdict, twin, MAX, fits, right, grade, order } from '../logic.js';
import { SRC, FIGS, SCANS, ANS, LESSONS, CASES } from '../cases.js';
const near = (a, b, d = .01) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`);
test('blood stays on VNC and never reaches the iodine map', () => { const [l, h] = pair(65, 0, 0); near(iodine(l, h), 0); near(vnc(l, h), 65); near(vnca(l, h), 65); });
test('iodine is taken out completely', () => { const [l, h] = pair(34, 1.8, 0); near(iodine(l, h), 1.8); near(vnc(l, h), 34); assert.ok(mixed(l, h) > 80); assert.ok(vnca(l, h) < 0); });
test('blood with iodine keeps both', () => { const [l, h] = pair(60, 1.2, 0); near(iodine(l, h), 1.2); near(vnc(l, h), 60); });
test('calcium mimics blood with contrast, until calcium is removed', () => { const [l, h] = pair(34, 0, 32); assert.ok(iodine(l, h) > 1); assert.ok(vnc(l, h) > 34 + 20); near(vnca(l, h), 34); });
test('iodine is three times as bright at 80 kV, calcium about twice', () => { near(IOD[0] / IOD[1], 3.05, .02); near(CAL[0] / CAL[1], 1.84, .02); });
test('splitting stored brightness gives the scanned density back on the mixed image', () => { for (const v of [0, 60, 120, 140, 200, 255]) { const [t, c] = split(v); near(mixed(...pair(t, 0, c)), v - 40, .05); } });
test('keV images: contrast fades as keV rises, and 70 keV is close to the mixed image', () => { let p = 1e9; for (let k = 40; k <= 190; k += 5) { const x = perKev(k); assert.ok(x < p && x > 2); p = x; } const [l, h] = pair(34, 1.5, 0); assert.equal(perKev(10), perKev(40)); assert.equal(perKev(400), perKev(190)); near(kev(l, h, 70), mixed(l, h), 5); assert.ok(kev(l, h, 190) < 40); });
test('the lab names every mixture', () => { const s = new Set(); for (const b of [0, 26]) for (const i of [0, 1.8]) for (const c of [0, 32]) s.add(verdict(b, i, c)); assert.equal(s.size, 8); });
test('grading', () => { const c = CASES[0]; assert.equal(grade(c, c.a, 0).pts, 2); assert.equal(grade(c, 'x', 0).pts, 1); assert.equal(grade(c, 'x', 1).pts, 0); });
test('right answers do not sit in one place', () => { const n = [0, 0, 0]; for (const c of CASES) { const o = order(c.id, 3); assert.deepEqual([...o].sort(), [0, 1, 2]); n[o.indexOf(0)]++; } assert.ok(Math.min(...n) >= 4, n.join()); });
test('every case, lesson, image and source exists', () => {
  const has = f => assert.ok(fs.existsSync(new URL('../' + f, import.meta.url)), f), used = new Set();
  for (const [k, f] of Object.entries(FIGS)) { assert.ok(SRC[f.src][2], k); for (const [v] of [...f.v, ...f.later || []]) { has(`figs/${k}-${v}.webp`); used.add(`${k}-${v}.webp`); } }
  for (const k of Object.keys(SCANS)) { has(`scans/${k}-b.webp`); has(`scans/${k}-m.webp`); }
  for (const f of fs.readdirSync(new URL('../figs', import.meta.url))) assert.ok(used.has(f), 'unused ' + f);
  for (const l of LESSONS) { assert.ok(l.s ? SCANS[l.s] : FIGS[l.f]); for (const r of l.r) assert.ok(SRC[r]); if (l.f) for (const [, v] of l.go) assert.ok(v === 'all' || FIGS[l.f].v.some(x => x[0] === v), l.t + v); }
  assert.equal(CASES.length, 22); assert.equal(new Set(CASES.map(c => c.id)).size, 22); for (const c of CASES) { assert.ok(ANS[c.a] && c.o.length === 3 && (c.s ? SCANS[c.s] : FIGS[c.f]), c.id); }
});
test('no treatment advice and no review notes', () => { const t = ['cases.js', 'logic.js', 'index.html'].map(f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')).join(' '); assert.doesNotMatch(t, /anticoag|antiplatelet|blood thinner|aspirin|heparin|clopidogrel|\bdose\b|not reviewed|abstract only/i); });

test('calcium and its twin of blood with iodine give the same two values, and swapping goes both ways', () => {
  const same = (p, q) => { const a = pair(34 + p[0], p[1], p[2]), b = pair(34 + q[0], q[1], q[2]); near(a[0], b[0], 1e-9); near(a[1], b[1], 1e-9); };
  const t = twin(0, 0, 32); near(t[0], 24.704, .001); near(t[1], 1.12, .001); same([0, 0, 32], t); twin(...t).forEach((v, k) => near(v, [0, 0, 32][k], 1e-6));
  for (const m of [[26, 1.2, 0], [10, 3, 0], [40, .4, 0], [0, 1.2, 28], [20, 1, 10]]) same(m, twin(...m)); assert.equal(twin(26, 0, 0), null); assert.equal(twin(0, 2, 0), null);
});
test('readings that a careful reader could also give earn full credit', () => { for (const id of ['zao3', 'zao4']) { const c = CASES.find(c => c.id === id); assert.ok(right(c, 'ind') && c.okw); assert.equal(grade(c, 'ind', 0).pts, 2); assert.equal(grade(c, 'cal', 0).pts, 1); } });
test('every published view names its panel and time', () => { for (const [k, f] of Object.entries(FIGS)) for (const v of [...f.v, ...f.later || []]) assert.ok(v[2] && v[3], k); });
test('no image is said to prove calcium or rule out blood', () => { const t = fs.readFileSync(new URL('../cases.js', import.meta.url), 'utf8'); assert.doesNotMatch(t, /gives it away|rules out blood|\bproves\b/i); });

test('a twin is offered for swapping only when the sliders can hold it', () => {
  assert.ok(!fits(twin(75, 6, 50))); assert.ok(!fits(twin(75, 6, 0))); assert.ok(fits(twin(0, 0, 32))); assert.ok(fits(twin(...twin(0, 0, 32)))); assert.deepEqual(MAX, [75, 6, 50]);
});
