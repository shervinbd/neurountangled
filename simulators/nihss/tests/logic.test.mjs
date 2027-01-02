import { createRequire } from 'node:module'; import assert from 'node:assert'; import test from 'node:test'; import fs from 'node:fs';
const r = createRequire(import.meta.url), { CASES, NORMAL } = r('../cases.js'), { ITEMS, scoreFrom, sum, compare, untested, okFor, RULES } = r('../logic.js');
for (const c of CASES) test(c.id + ': key equals the score worked out from the findings', () => { assert.deepEqual(scoreFrom(c.f), c.key); });
test('every score exists on its item', () => { for (const c of CASES) c.key.forEach((k, i) => assert.ok(k === 'UN' ? ITEMS[i].un : k < ITEMS[i].s.length && k >= 0, c.id + ' ' + ITEMS[i].n)); });
test('coma rules', () => { for (const c of CASES.filter(c => c.key[0] === 3)) assert.deepEqual([1, 2, 11, 12].map(i => c.key[i]), [2, 2, 2, 3]); });
test('UN adds nothing', () => assert.equal(sum([1, 'UN', 2]), 3));
test('maximum is 42', () => assert.equal(ITEMS.reduce((a, i) => a + i.s.length - 1, 0), 42));
test('perfect run', () => { for (const c of CASES) assert.equal(compare(c, c.key).right, 15); });
test('item 11 in coma: 0 and 2 both count, 1 does not, and the total shows both', () => { const c = CASES.find(c => c.id === 'coma'), at = v => compare(c, c.key.map((k, i) => i === 14 ? v : k)); assert.deepEqual([0, 2, 1].map(v => at(v).right), [15, 15, 14]); assert.equal(at(0).high - at(0).alt, 2); });
test('language barrier, tube and dysarthria: 1b is 1. Aphasia without comprehension: 2', () => { const q = o => scoreFrom({ loc: 0, cmd: [1, 1], lang: 0, dys: 0, ...o })[1]; assert.deepEqual([q({ barrier: 1 }), q({ tube: 1 }), q({ unclear: 1 }), q({ noComp: 1 })], [1, 1, 1, 2]); });
test('aphasia alone adds no dysarthria, ataxia or UN', () => { const k = CASES.find(c => c.id === 'wernicke').key; assert.equal(k[13], 0); for (const c of CASES.filter(c => c.f.noComp)) { assert.equal(c.key[10], 0); assert.deepEqual(untested(c.key), []); } });
test('UN only for an amputated limb or a tube', () => { for (const c of CASES) for (const i of untested(c.key)) assert.ok(i === 13 ? c.f.tube : [6, 7].includes(i) && c.f.arm[i === 6 ? 'L' : 'R'] === 'UN', c.id); });
test('each limb is scored on its own', () => { const k = scoreFrom({ loc: 0, cmd: [1, 1], lang: 0, dys: 0, arm: { L: 1, R: 2 }, leg: { L: 3, R: 4 } }); assert.deepEqual(k.slice(6, 10), [1, 2, 3, 4]); });
test('the pair has the same total and a different answer on disability', () => { const [a, b] = CASES.filter(c => c.dis); assert.equal(sum(a.key), 2); assert.equal(sum(b.key), 2); assert.notEqual(a.dis.yes, b.dis.yes); });
test('the normal man scores 0', () => assert.equal(sum(scoreFrom(NORMAL.f)), 0));
test('every score level appears among the patients', () => { ITEMS.forEach((it, i) => { const v = new Set(CASES.map(c => c.key[i])); assert.ok(v.size > 1, it.n); }); });
test('rule answers point at an option', () => { for (const [q, o, a] of RULES.filter(Boolean)) assert.ok(a < o.length, q); });
test('no question asks about visual extinction, and the others keep their numbers', () => { const quiz = RULES.filter(Boolean); assert.equal(RULES.length, 42); assert.equal(quiz.length, 39); for (const [q] of quiz) assert.doesNotMatch(q, /together/, q); });
test('spoken month and age match the chart when scored correct', () => { for (const c of CASES) { assert.ok(c.date.includes(c.month)); if (c.say.month && !c.f.q && !c.f.barrier) assert.ok(c.say.month.includes(c.month), c.id); } });
const base = { loc: 0, cmd: [1, 1], lang: 0, dys: 0 }, at = (i, f) => scoreFrom({ ...base, ...f })[i];
test('visual fields: partial loss on both sides is not bilateral hemianopia', () => {
  for (const [vf, s] of [[[], 0], [['UL'], 1], [['UL', 'UR'], 1], [['LL', 'LR'], 1], [['UL', 'LR'], 1], [['UL', 'LL'], 2], [['UL', 'LL', 'UR'], 2], [['UL', 'LL', 'UR', 'LR'], 3]]) assert.equal(at(4, { vf }), s, vf.join());
  assert.equal(at(4, { ext: { vis: 'L' } }), 1); });
test('ataxia is absent in a limb too weak to test, without comprehension, and in coma', () => {
  assert.equal(at(10, { atx: { aR: 1, lR: 1 } }), 2); assert.equal(at(10, { atx: { aR: 1 }, arm: { R: 1 } }), 1); assert.equal(at(10, { atx: { aR: 1, lR: 1 }, arm: { R: 4 } }), 1);
  assert.equal(at(10, { atx: { aR: 1 }, arm: { R: 3 } }), 0); assert.equal(at(10, { atx: { aR: 1 }, noComp: 1 }), 0); assert.equal(at(10, { atx: { aR: 1 }, loc: 3 }), 0); });
test('sensory: 2 for face, arm and leg together, brainstem loss on both sides, quadriplegia without response, coma', () => {
  const z = n => ({ f: n, a: n, t: n, l: n }), limbs = { arm: { L: 4, R: 4 }, leg: { L: 4, R: 4 } };
  assert.equal(at(11, { sens: { R: z(2) } }), 2); assert.equal(at(11, { sens: { R: z(1) } }), 1); assert.equal(at(11, { sens: { R: { a: 2 } } }), 1);
  assert.equal(at(11, { sens: { L: z(1), R: z(1) }, stem: 1 }), 2); assert.equal(at(11, { sens: { L: { a: 1 }, R: { f: 1 } }, stem: 1 }), 1);
  assert.equal(at(11, { ...limbs, loc: 2 }), 2); assert.equal(at(11, { ...limbs, loc: 0 }), 0); assert.equal(at(11, { loc: 3 }), 2); });
test('UN stays UN', () => { const c = CASES.find(c => c.id === 'amputee'); assert.deepEqual(untested(c.key), [7]); assert.equal(okFor(c, 7, 0), false); assert.equal(okFor(c, 10, 'UN'), true); assert.equal(compare(c, c.key).alt, 7); });
test('reasons sit on the right item', () => { const w = { 3: /eye|gaze|head|movement/i, 6: /arm|drift/i, 7: /arm/i, 8: /leg/i, 9: /leg/i, 13: /word|sound|slur|anarthric|mute|tube|hoarse|rhythm|articul/i };
  for (const c of CASES) for (const [i, t] of Object.entries(c.why)) { assert.ok(i < 15, c.id); if (w[i]) assert.match(t, w[i], c.id + ' item ' + i); } });
test('every numeric score level of every item appears in a patient, left and right limbs together', () => { const pair = { 6: 7, 7: 6, 8: 9, 9: 8 };
  ITEMS.forEach((it, i) => it.s.forEach((_, v) => assert.ok(CASES.some(c => c.key[i] === v || pair[i] && c.key[pair[i]] === v), it.n + ' ' + v))); });
test('every open item has a reason written for both scores', () => { for (const c of CASES) for (const i of Object.keys(c.alt || {})) { for (const v of c.alt[i]) assert.match(c.why[i], new RegExp(`For ${v}:`)); } });
