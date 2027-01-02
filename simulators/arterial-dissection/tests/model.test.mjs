import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, existsSync } from 'node:fs';
import { loadTree, lesion, plaque, COURSE, DAYS, numbers, bright, sample, onAngio, split, flowBeyond, middle } from '../model.js';
import { outcome, isShut } from '../strokes.js';
import { CASES, MIMICS, SERIES, REF, PIC, WHEN, PROOF, REFS, VERDICT, today } from '../content.js';
const at = f => new URL('../' + f, import.meta.url); loadTree(JSON.parse(readFileSync(at('scans/tree.json'))));
const on = (c, t, side = 'R') => numbers(lesion(c), side, t);
test('each course ends as its name says', () => {
  assert.ok(on('heal', 7).narrow > 50 && on('heal', 365).narrow < 5); assert.ok(on('stay', 365).narrow > 40); assert.ok(on('shut', 365).lumen < .2 && on('shut', 365).outer < on('shut', 0).normal); assert.ok(on('reopen', 3).lumen < .2 && on('reopen', 180).narrow < 10);
  assert.ok(on('sac', 0).sac < 1 && on('sac', 365).sac > 5); assert.ok(on('fade', 14).sac > 5 && on('fade', 365).sac < 1);
});
test('the channel never leaves the artery', () => { for (const c in COURSE) for (const t of DAYS) for (const side of ['R', 'L']) for (let s = 0; s < 100; s += 3) { const q = sample(lesion(c), side, 'ica', s, t); assert.ok(q.r <= q.out + 1e-9 && Math.hypot(q.ox, q.oy) + q.r <= q.out + .31, `${c} ${t} ${s}`); } });
test('blood in the wall is gray on day 1, bright in week 2 and gone at 6 months', () => { const l = lesion('heal'); assert.ok(bright(l, 1).t1 < .15 && bright(l, 14).t1 > .9 && bright(l, 180).t1 < .1); assert.ok(bright(plaque(), 365).t1 > .5); });
test('a slow channel fills only on the delayed scan', () => { const l = lesion('heal', { slow: true, lum: .2 }), s = middle(l); assert.ok(sample(l, 'R', 'ica', s, 2).f < .1 && sample(l, 'R', 'ica', s, 2, true).f > .7); assert.ok(onAngio(l, 'R', 'ica', 60, 1.2, 2).f < onAngio(null, 'R', 'ica', 60, 1.2, 2).f); });
test('blood near the channel narrows, blood near the outer layer bulges', () => { const a = split(.05, .8), b = split(.95, .8); assert.ok(a.lum < .4 && a.push < .1 && b.lum > .9 && b.push > 1); });
test('pressure falls with narrowing, poor side routes and low blood pressure', () => { const P = (...a) => flowBeyond(...a).P; assert.ok(P(80, 2) < P(50, 2) && P(80, .5) < P(80, 6) && P(80, 2, 65) < P(80, 2, 90)); assert.ok(flowBeyond(100, .5).share < .4); });
test('a closed artery with good side routes is not called safe', () => { const h = outcome({ narrow: 100, route: 6, map: 90, clot: 0 }).h; assert.match(h, /^Closed, but/); assert.ok(isShut(100) && !isShut(99) && !isShut(98) && flowBeyond(99, 6).own > 0 && flowBeyond(100, 6).own === 0); assert.doesNotMatch(outcome({ narrow: 99, route: 6, map: 90, clot: 0 }).h, /[Cc]losed/); assert.doesNotMatch(outcome({ narrow: 20, route: 2, map: 90, clot: 0 }).h, /expected/); });
test('every day of every course has a verdict for every test', () => { for (const c in COURSE) for (const t of DAYS) { const l = lesion(c), r = today(numbers(l, 'R', t), bright(l, t), t); for (const k of ['cta', 't1', 't2', 'mra', 'dsa']) assert.ok(VERDICT[r[k][0]] && r[k][1].length > 10); } });
test('cases are complete and their pictures and sources exist', () => {
  const ids = new Set(); let n = 0; for (const c of CASES) { assert.ok(!ids.has(c.id)); ids.add(c.id); assert.ok(c.sim || PIC[c.p]); for (const v of c.visits) { n++; assert.equal(new Set(v.o).size, 4); assert.ok(v.o[v.a] && v.e); if (c.sim) assert.ok(v.tests.includes(v.first)); else for (const [f] of v.pics) assert.ok(existsSync(at(`real/${f}.webp`)), f); } }
  assert.equal(CASES.length, 12); assert.equal(n, 40); for (const k of [...WHEN, ...PROOF].flatMap(x => x[2]).concat(MIMICS.flatMap(m => m.refs))) assert.ok(REF[k], k);
  for (const m of MIMICS) { if (!m.sim) assert.ok(PIC[m.p]); for (const [f] of m.img || []) assert.ok(existsSync(at(`real/${f}.webp`)), f); } for (const s of SERIES) assert.ok(existsSync(at(`real/${s.f}.webp`)) && PIC[s.p]);
  const html = readFileSync(at('index.html'), 'utf8'); for (const [, d] of [...REFS, ...Object.values(PIC)]) assert.ok(html.includes(d), d);
});
test('the numbers in the cases match the model', () => { const c = CASES.find(x => x.id === 'white-artery').sim.R, n = numbers(c, 'R', 11); assert.ok(Math.abs(n.lumen - 1.4) < .15 && Math.abs(numbers(CASES.find(x => x.id === 'clean-angiogram').sim.L, 'L', 90).sac - 7) < .5, JSON.stringify(n)); });
