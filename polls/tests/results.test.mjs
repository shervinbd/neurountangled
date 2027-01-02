import test from 'node:test';
import assert from 'node:assert/strict';
import { Results, LIMITS } from '../src/results.js';
const DB = () => { const m = new Map(); return { m, get: async k => structuredClone(m.get(k)), put: async (k, v) => { m.set(k, structuredClone(v)); }, delete: async k => m.delete(k), list: async ({ prefix }) => new Map([...m].filter(([k]) => k.startsWith(prefix))), deleteAll: async () => m.clear() }; };
const PUB = 'A'.repeat(87), BOX = 'b'.repeat(200), T = n => 'learner-token-number-' + n, put = (r, n, box = BOX) => r.act({ t: 'put', token: T(n), box }, 'h' + n);
const make = async () => { const db = DB(), r = new Results(db); await r.make('owner', { pub: PUB, ends: Date.now() + 864e5 * 30 }); return { db, r }; };

test('a learner sends, sends again and is one row; only the key reads it', async () => {
  const { r } = await make(); assert.deepEqual((await put(r, 1)).ok, true); await put(r, 1, 'c'.repeat(200)); await put(r, 2);
  assert.equal((await r.act({ t: 'read' }, 'h1')).error, 'key'); const a = await r.act({ t: 'read' }, 'owner'); assert.deepEqual(a.rows.map(x => [x.i, x.box[0]]), [[1, 'c'], [2, 'b']]);
  assert.ok(!JSON.stringify(a).includes('h1')); assert.deepEqual(Object.keys(await r.act({ t: 'info' }, '')), ['pub', 'ends']);
});
test('a learner can take it back, and a removed learner stays out', async () => {
  const { r, db } = await make(); await put(r, 1); await put(r, 2); await r.act({ t: 'drop', token: T(1) }, 'h1'); assert.equal(db.m.has('r:h1'), false);
  assert.equal((await r.act({ t: 'remove', i: 2 }, 'h1')).error, 'key'); await r.act({ t: 'remove', i: 2 }, 'owner'); assert.equal((await put(r, 2)).error, 'out'); assert.equal((await r.act({ t: 'info', token: 'x' }, 'h2')).error, 'out'); assert.ok(!JSON.stringify([...db.m]).includes(BOX));
  assert.equal((await r.act({ t: 'read' }, 'owner')).rows.length, 0); assert.ok((await put(r, 1)).ok);
});
const count = (r, n, d) => r.act({ t: 'count', token: T(n), d }, 't' + n), totals = async r => (await r.act({ t: 'read' }, 'owner')).totals;
test('class totals appear from five people on, hold no person, and never move for one person alone', async () => {
  const { r, db } = await make(); for (let i = 1; i < 5; i++) assert.ok((await count(r, i, { 'a/x': 1, 'a/y': 0 })).ok); assert.deepEqual(await totals(r), { n: 4, least: 5, shown: null });
  await count(r, 4, { 'a/x': 1, 'a/y': 1 }); assert.equal((await totals(r)).shown, null, 'the same person twice is one person');
  await count(r, 5, { 'a/x': 0 }); const first = await totals(r); assert.deepEqual(first, { n: 5, least: 5, shown: { n: 5, c: { 'a/x': [5, 4] } } }, 'a case that four finished is left out');
  await count(r, 6, { 'a/x': 1, 'a/y': 0 }); assert.deepEqual((await totals(r)).shown, first.shown, 'the sixth does not show in the difference'); for (let i = 7; i < 11; i++) await count(r, i, { 'a/x': 0, 'a/y': 0 }); assert.deepEqual((await totals(r)).shown, { n: 10, c: { 'a/x': [10, 5], 'a/y': [9, 1] } });
  assert.ok(!JSON.stringify(await r.act({ t: 'read' }, 'owner')).includes('t1')); assert.equal((await r.act({ t: 'read' }, 't1')).error, 'key');
});
test('someone can leave the totals, nonsense is refused, and the end takes them too', async () => {
  const { r, db } = await make(); for (let i = 1; i < 6; i++) await count(r, i, { 'a/x': 1 }); await r.act({ t: 'uncount', token: T(1) }, 't1'); assert.deepEqual(await totals(r), { n: 4, least: 5, shown: null }); assert.equal(db.m.has('t:t1'), false);
  await count(r, 1, { 'a/x': 1 }); assert.equal((await totals(r)).shown, null, 'leaving and coming back does not bring them out'); for (const d of [null, [], 'x', { 'a/x': 2 }, { '<b>': 1 }, { x: 1 }, Object.fromEntries(Array.from({ length: 251 }, (_, i) => ['a/' + i, 1]))]) assert.equal((await count(r, 9, d)).error, 'bad');
  assert.equal((await r.act({ t: 'read' }, 'owner')).rows.length, 0); await r.act({ t: 'end' }, 'owner'); assert.equal(db.m.size, 0);
});
test('the end deletes everything, and nothing can be sent afterward', async () => {
  const { r, db } = await make(); await put(r, 1); assert.equal((await r.act({ t: 'end' }, 'h1')).error, 'key'); await r.act({ t: 'end' }, 'owner'); assert.equal(db.m.size, 0); assert.equal((await put(r, 1)).error, 'gone');
});
test('the same key finds the same results, and limits hold', async () => {
  const { r, db } = await make(), was = db.m.get('meta').ends; assert.equal((await r.make('owner', { pub: 'B'.repeat(87), ends: 0 })).ends, was); assert.equal(db.m.get('meta').pub, PUB);
  const far = new Results(DB()); assert.ok((await far.make('o', { pub: PUB, ends: 9e15 }, 0)).ends === LIMITS.days * 864e5); assert.equal((await new Results(DB()).make('o', { pub: 'x' })).error, 'bad');
  for (const box of ['short', 'b'.repeat(LIMITS.box + 1), '<script>'.repeat(40), 7]) assert.equal((await put(r, 1, box)).error, 'bad');
  for (let i = 0; i < LIMITS.people; i++) assert.ok((await put(r, i)).ok); assert.equal((await put(r, 9999)).error, 'full'); assert.ok((await put(r, 3)).ok, 'someone already in can still send');
});
