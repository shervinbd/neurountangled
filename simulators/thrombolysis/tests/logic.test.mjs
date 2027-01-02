import test from 'node:test';
import assert from 'node:assert/strict';
import { WINDOWS, REFS, TRIALS, ACT, TOGETHER, shift, pooled, pct, of100, say, script } from '../numbers.js';
import { ASKS, asksFor } from '../asked.js';
import { CATS, PLACES, ITEMS, FIRST, ALSO, ASKED, tally } from '../checklist.js';

const W = Object.fromEntries(WINDOWS.map(w => [w.id, w])), one = v => pct(v).toFixed(1);
test('counts give the published percentages', () => {
  const P = { to180: { good: ['23.1', '32.9'], bleed: ['0.6', '3.7'], death: ['16.5', '17.9'] }, to45: { good: ['30.1', '35.3'], bleed: ['0.6', '3.7'], death: ['16.5', '17.9'] }, wake: { good: ['39.1', '47.4'], bleed: ['0.5', '2.6'], death: ['3.4', '6.3'] }, to9: { good: ['29.1', '36.0'], bleed: ['0.5', '4.7'], death: ['9.0', '13.6'] }, to24: { good: ['33.2', '40.3'], bleed: ['1.4', '3.2'], death: ['13.0', '13.7'] } };
  for (const [id, r] of Object.entries(P)) for (const [k, [a, b]] of Object.entries(r)) { assert.equal(one(W[id][k].a), a, `${id} ${k} without`); assert.equal(one(W[id][k].b), b, `${id} ${k} with`); }
});
test('0 to 4.5 hours is the two early groups together, with the published difference of 6.8', () => {
  for (const k of ['a', 'b']) for (const i of [0, 1]) assert.equal(W.to180.good[k][i] + W.to45.good[k][i], W.early.good[k][i]);
  assert.equal((pct(W.early.good.b) - pct(W.early.good.a)).toFixed(1), '6.8');
});
test('better and worse per 100 follow from the published numbers needed to treat', () => {
  assert.deepEqual(TOGETHER.map(w => { const s = shift(w); return [w.id, s.better, s.worse, s.same]; }), [['to90', 28, 2, 70], ['to180', 23, 3, 74], ['to45', 17, 3, 80]]);
  assert.deepEqual(TOGETHER.map(w => [shift(w).range, shift(w).worseRange]), [[[24, 32], [1, 3]], [[19, 28], [2, 4]], [[12, 23], [2, 5]]]);
});
test('0 to 4.5 hours is the average of the three groups, by people treated', () => { assert.deepEqual(pooled(), { better: 20, worse: 3, same: 77, ends: [19, 21] }); assert.match(script(W.early)[0][1], /About 20 of them/); });
test('the split by thrombectomy adds up to the pooled count', () => {
  // events and people in the trials without, then with, thrombectomy, from figure 2A
  const no = { b: [630, 1412], a: [486, 1380] }, yes = { b: [419, 1189], a: [366, 1187] };
  for (const k of ['a', 'b']) for (const i of [0, 1]) assert.equal(no[k][i] + yes[k][i], W.to24.good[k][i]);
  assert.deepEqual([no.b, no.a, yes.b, yes.a].map(of100), [45, 35, 35, 31]);
});
test('the wider bleeding counts and the single trials give the published percentages', () => {
  const e = W.early; assert.deepEqual([e.ph2.a, e.ph2.b, e.fatal.a, e.fatal.b].map(one), ['1.3', '6.8', '0.4', '2.7']);
  const P = { trace3: ['24.2', '33.0'], hope: ['26.3', '40.3'], option: ['34.2', '43.6'], expects: ['60.7', '73.9'], timeless: ['26.6', '32.3'], tnkplus: ['28.6', '30.2'] };
  for (const t of TRIALS) { assert.deepEqual([one(t.good.a), one(t.good.b)], P[t.id]); assert.ok(REFS[t.id]); }
  assert.deepEqual([one(ACT.good.b), one(ACT.good.a)], ['36.9', '34.8']);
});
test('every bleeding count says what was counted, and every window gives its uncertainty', () => { for (const w of WINDOWS) { assert.ok(w.how); assert.ok(w.ci.length >= 2); } });
test('fewer than one is never drawn as nobody', () => { assert.equal(of100([2, 414]), .5); assert.equal(say([2, 414]), 'fewer than 1'); assert.equal(of100(W.to180.good.b), 33); });
test('every window has a source, a script of four parts and answers', () => {
  for (const w of WINDOWS) { assert.ok(REFS[w.src]); const s = script(w); assert.equal(s.length, 4); assert.ok(s.every(([, t]) => !/undefined|NaN/.test(t))); assert.ok(asksFor(w).length >= 3); for (const a of asksFor(w)) assert.ok(!/undefined|NaN/.test(a.say(w))); }
  assert.ok(ASKS.every(a => ['both', 'early', 'late'].includes(a.when)));
});
test('the checklist holds the rows of Table 8, two it leaves out and two from the labels', () => {
  const n = c => ITEMS.filter(i => i.cat === c).length; assert.deepEqual(Object.keys(CATS).map(n), [10, 18, 2, 2, 9]);
  assert.equal(new Set(ITEMS.map(i => i.id)).size, 41);
  for (const i of ITEMS) { assert.ok(PLACES[i.at], i.id); assert.match(i.p, /^e3\d\d$/); assert.ok(i.t && i.g); }
  assert.ok([...FIRST, ...ALSO].every(r => r.length === 4 && /^e3\d\d$/.test(r[3])));
});
test('the tally names what was marked and gives no verdict', () => {
  const t = tally({ blood: 'yes', doac: 'unsure', gi: 'no' });
  assert.deepEqual(Object.keys(t), ['yes', 'unsure', 'left', 'all']); assert.equal(t.yes[0].id, 'blood'); assert.equal(t.unsure[0].id, 'doac'); assert.equal(t.left, 29); assert.equal(t.all, ASKED.length);
});
