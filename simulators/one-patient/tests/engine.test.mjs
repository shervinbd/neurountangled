import test from 'node:test'; import assert from 'node:assert/strict'; import * as E from '../engine.js'; import { REFS, url } from '../refs.js';
const near = (a, b, d = .01) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`);
const GOOD = { watch: 'q15', top: '180', eat: 'npo', anti: 'ct', legs: 'ipc', mon: 'tele', sugar: 'mid' };
const bed = s => { for (const k of ['alert', 'well', 'meds', 'glu', 'iv', 'kg']) E.task(s, k, 'you', 1); E.leave(s); E.exam(s); E.toScanner(s); };
const run = ({ when = 'now', bp = 'drip', evt = 'now', pass = 'again', orders = GOOD } = {}) => { const s = E.create(); bed(s); E.catchUp(s); E.timing(s, when); if (s.d.lytic) { E.pressure(s, bp); E.give(s, 'tnk', 20.5); } E.angiogram(s, false); E.team(s, evt); if (s.d.evt) { E.firstPass(s); E.again(s, pass); } E.orders(s, orders); return s; };
test('doses follow weight and stop at the maximum', () => { near(E.tnk(82), 20.5); near(E.alt(82), 73.8); assert.equal(E.tnk(140), 25); assert.equal(E.alt(140), 90); assert.ok(E.doseOk('tnk', 20.5)); assert.ok(E.doseOk('tnk', 22.5)); assert.ok(!E.doseOk('tnk', 25)); assert.ok(!E.doseOk('tnk', 23)); assert.ok(!E.doseOk('tnk', 21.5)); assert.ok(!E.doseOk('tnk', 18)); assert.deepEqual([59, 60, 75, 82, 90].map(E.band), [15, 17.5, 20, 22.5, 25]); assert.ok(E.doseOk('alt', 74)); assert.ok(!E.doseOk('alt', 82)); });
test('the clock starts at 09:05 and last well is 08:10', () => { assert.equal(E.clock(0), '09:05'); assert.equal(E.clock(-E.LAG), '08:10'); });
test('stage weights add up to 100', () => assert.equal(Object.values(E.WEIGHT).reduce((a, b) => a + b, 0), 100));
test('a fast run opens the artery early and leaves the small infarct', () => { const s = run(); assert.ok(s.at.open < 110); assert.equal(E.infarct(s), 's'); assert.equal(E.mrs(s), 1); });
test('waiting an hour before thrombectomy costs brain', () => { const s = run({ evt: 'wait' }); assert.ok(s.at.open > run().at.open + 50); assert.equal(E.infarct(s), 'm'); });
test('a closed artery leaves the large infarct', () => { for (const o of [{ evt: 'no' }, { pass: 'stop' }]) { const s = run(o); assert.equal(E.infarct(s), 'l'); assert.equal(E.mrs(s), 4); assert.equal(E.lost(s), null); } });
test('waiting for blood tests adds 25 minutes', () => near(run({ when: 'labs' }).at.lytic - run().at.lytic, 25));
test('unsafe orders cause the matching harm', () => { assert.deepEqual(run({ orders: { ...GOOD, top: '220' } }).harm, ['bleed']); assert.deepEqual(run({ orders: { ...GOOD, anti: 'now' } }).harm, []); assert.deepEqual(run({ when: 'never', orders: { ...GOOD, anti: 'now' } }).harm, []); assert.deepEqual(run({ orders: { ...GOOD, top: '140' } }).harm, ['low']); assert.deepEqual(run({ orders: { ...GOOD, eat: 'eat' } }).harm, ['lungs']); assert.deepEqual(run({ when: 'never', evt: 'no', orders: { ...GOOD, top: '220' } }).harm, []); });
test('the swelling harms him only when nobody acts', () => { let s = run(); E.swelling(s, ['wait']); assert.deepEqual(s.harm, ['airway']); s = run(); E.swelling(s, ['stop', 'air', 'drugs']); assert.deepEqual(s.harm, []); });
test('missed bedside tasks are made up later at a cost in time', () => { const s = E.create(), t = s.t, m = E.catchUp(s); assert.equal(m.length, 5); assert.ok(s.t > t); assert.equal(E.catchUp(s).length, 0); });
test('the right response limits a complication', () => {
  const mk = (h, o) => { const s = run(o); s.harm.push(h); return s; }; let s = mk('bleed'); assert.equal(E.mrs(s), 3); assert.ok(E.rescue(s, 'bleed', ['bct', 'cryo', 'press'])); assert.equal(E.mrs(s), 2);
  s = mk('bleed'); assert.ok(!E.rescue(s, 'bleed', ['bct', 'cryo', 'more'])); s = mk('bleed'); assert.ok(!E.rescue(s, 'bleed', ['bct'])); s = mk('bleed', { when: 'never' }); assert.ok(E.rescue(s, 'bleed', ['bct']));
  for (const [h, p] of [['low', ['fluid', 'scan']], ['lungs', ['sit', 'film']], ['airway', ['awake']]]) { s = mk(h); assert.equal(E.mrs(s), 2); assert.ok(!E.rescue(s, h, [p[0] === 'awake' ? 'steroid' : p[0]])); assert.ok(E.rescue(s, h, p)); assert.equal(E.mrs(s), 1); }
});
test('the last check stops an unsafe drug', () => {
  const ok = { ct: 'clear', late: 95, sbp: 184, dbp: 109, inr: 1, glu: 134 }, why = o => E.stops({ ...ok, ...o }); assert.deepEqual(why({}), []); assert.deepEqual(why({ late: 270 }), []);
  assert.deepEqual(why({ late: null }), ['time']); assert.deepEqual(why({ late: 271 }), ['time']); assert.deepEqual(why({ ct: 'blood' }), ['ct']); assert.deepEqual(why({ ct: undefined }), ['ct']); assert.deepEqual(why({ sbp: 185 }), ['pressure']); assert.deepEqual(why({ dbp: 110 }), ['pressure']); assert.deepEqual(why({ inr: 3 }), ['clotting']); assert.deepEqual(why({ glu: 38 }), ['glucose']); assert.deepEqual(why({ glu: null }), ['glucose']);
});
test('an unsafe order stays on the record', () => { const s = run(); assert.deepEqual(s.near, []); E.pressure(s, 'now'); E.give(s, 'tnk', 60); assert.equal(s.near.length, 2); });
test('any unsafe order caps the final score', () => {
  const full = s => { for (const st of E.ORDER) E.mark(s, st, { stage: st, k: 1 }); return s; }; let s = full(run()); assert.equal(E.final(s), 100); assert.deepEqual(E.unsafe(s), []);
  for (const o of [{ top: '220' }, { top: '140' }, { eat: 'eat' }]) { s = full(run({ orders: { ...GOOD, ...o } })); assert.equal(E.total(s), 100); assert.equal(E.final(s), E.CAP); assert.equal(E.unsafe(s).length, 1); }
  s = full(run({ bp: 'now' })); assert.equal(E.final(s), E.CAP); s = full(run()); E.give(s, 'alt', 90); assert.equal(E.final(s), E.CAP); s = full(run()); E.swelling(s, ['wait']); assert.equal(E.final(s), E.CAP);
  s = full(run({ orders: { ...GOOD, top: '220' } })); s.d.start = 'd3'; assert.equal(E.unsafe(s).length, 2); s = full(run()); s.d.start = 'd3'; assert.equal(E.unsafe(s).length, 0);
});
test('orders on every path are judged by what was done', () => {
  for (const when of ['now', 'labs', 'never']) for (const evt of ['now', 'wait', 'no']) for (const pass of ['again', 'stop']) { const o = { when, evt, pass }, rep = when !== 'never' || (evt !== 'no' && pass === 'again'); assert.deepEqual(run({ ...o, orders: { ...GOOD, top: '220' } }).harm, rep ? ['bleed'] : []); assert.deepEqual(run({ ...o, orders: GOOD }).harm, []); }
});
test('the device clock stops at the first pass', () => { const s = run(); near(s.at.pass - s.at.groin, 25); assert.ok(s.at.pass <= 90); assert.ok(s.at.pass < s.at.open); });
test('disability never goes above 5', () => { const s = run({ evt: 'no', orders: { ...GOOD, top: '220', anti: 'now', eat: 'eat' } }); E.swelling(s, ['wait']); assert.equal(E.mrs(s), 5); });
test('scores: wrong picks take away, all right gives 100, all wrong gives 0', () => { near(E.setScore(['a', 'b'], ['a', 'b']), 1); near(E.setScore(['a', 'x'], ['a', 'b']), 0); near(E.setScore(['a'], ['a', 'b']), .5); for (const k of [1, 0]) { const s = E.create(); for (const st of E.ORDER) E.mark(s, st, { stage: st, k }); assert.equal(E.total(s), k * 100); } });
test('every source has a title and a link', () => { for (let i = 0; i < REFS.length; i++) { assert.ok(REFS[i][0].length > 20); assert.match(url(i), /^https:\/\/(doi\.org\/10\.|www\.heart\.org)/); } });
