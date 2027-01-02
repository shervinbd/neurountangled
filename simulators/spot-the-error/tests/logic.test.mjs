import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync } from 'node:fs';
import { CASES, REFS, KINDS, wrong, text } from '../cases.js'; import { errors, mark, caught, falseAlarms, score, options, tally } from '../logic.js';
test('every document has three mistakes, each with a right version, two wrong ones and a reason', () => {
  assert.equal(CASES.length, 12); assert.equal(new Set(CASES.map(c => c.id)).size, 12);
  for (const c of CASES) { assert.equal(errors(c).length, 3, c.id); assert.ok(KINDS[c.kind] && c.keep && c.facts.length, c.id); assert.ok(c.lines.length >= 7 && c.lines.length <= 10, c.id);
    for (const l of c.lines) if (wrong(l)) { assert.ok(l.why && l.harm && l.no.length === 2, l.t); assert.equal(new Set([l.t, l.ok, ...l.no]).size, 4, l.t); for (const r of l.ref || []) assert.ok(REFS[r], l.t); } else assert.ok(text(l));
    if (c.pic) assert.ok(existsSync(new URL(`../img/${c.pic.f}.webp`, import.meta.url))); }
  for (const k of Object.keys(KINDS)) assert.equal(CASES.filter(c => c.kind === k).length, 4); });
test('every reference is used', () => { const u = new Set(CASES.flatMap(c => c.lines.flatMap(l => l.ref || []))); assert.deepEqual(REFS.map((_, i) => i).filter(i => !u.has(i)), []); });
test('sums and doses in the documents are right', () => {
  assert.equal(Math.min(25, .25 * 104), 25); assert.equal(.25 * 104, 26); assert.equal(Math.round(5 * 2.8 * 2.3 / 2), 16); assert.equal(10 - 6, 4); assert.equal(25 * 80, 2000); });
test('three marks at most, and a second tap takes one away', () => { let L = []; for (const i of [4, 1, 2, 7]) L = mark(L, i); assert.deepEqual(L, [1, 2, 4]); assert.deepEqual(mark(L, 2), [1, 4]); });
test('the score counts what was found and what was put right', () => { const c = CASES[0], E = errors(c), ok = E.find(i => i) && c.lines.findIndex(l => !wrong(l)); assert.equal(score(c, E, Object.fromEntries(E.map(i => [i, true]))), 1); assert.equal(score(c, [ok], {}), 0); assert.equal(score(c, [E[0], ok], { [E[0]]: true, [E[1]]: true }), .5); assert.deepEqual(caught(c, [E[0], ok].sort()), [E[0]]); assert.deepEqual(falseAlarms(c, [ok, E[0]]), [ok]); });
test('the right answer is not always in the same place', () => { const at = CASES.flatMap(c => errors(c).map(i => { const o = options(c, i); assert.equal(o.filter(x => x.ok).length, 1); return o.findIndex(x => x.ok); })); for (const k of [0, 1, 2]) assert.ok(at.filter(x => x === k).length >= 7, `${k}: ${at}`); });
test('a class is counted line by line', () => { const c = CASES[0]; assert.deepEqual(tally(c, { 1: { at: [1, 5] }, 2: { at: [1] }, 3: { at: [99] } }), { n: c.lines.map((_, i) => i === 1 ? 2 : i === 5 ? 1 : 0), all: 3 }); });
