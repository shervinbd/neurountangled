import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { Usage, LIMIT, parse } from '../src/usage.js';
const SQL = () => { const db = new DatabaseSync(':memory:'); return { db, exec: (q, ...v) => { const r = db.prepare(q).all(...v); return { toArray: () => r }; } }; }, T = Date.parse('2026-12-29T23:59:00Z'), DAY = 864e5;

test('only a known simulator and three small numbers get in', () => {
  assert.deepEqual(parse('aphasia 1 2 1'), { sim: 'aphasia', o: 1, s: 2, f: 1 }); assert.ok(parse('clinical-trials 0 0 3'));
  for (const t of ['', 'aphasia', 'aphasia 0 0 0', 'aphasia 2 0 0', 'aphasia 1 99 0', 'aphasia 1 -1 0', 'aphasia 1 1 1 1', 'aphasia 1 1 1\nname', 'nobody 1 0 0', 'Aphasia 1 0 0', 'constructor 1 0 0', "x'; DROP TABLE uses;-- 1 0 0"]) assert.equal(parse(t), null, t);
});
test('numbers add up by simulator and UTC day, and survive a sleep', () => {
  const s = SQL(), u = new Usage(s); u.add(parse('aphasia 1 0 0'), T); u.add(parse('aphasia 0 2 1'), T); u.add(parse('nihss 1 0 0'), T); new Usage(s).add(parse('aphasia 1 1 0'), T + 120e3);
  const r = new Usage(s).read(T + 120e3); assert.deepEqual(r.days, [['2026-12-29', 'aphasia', 1, 2, 1], ['2026-12-29', 'nihss', 1, 0, 0], ['2026-12-30', 'aphasia', 1, 1, 0]]); assert.deepEqual(r.months, []); assert.equal(r.since, '2026-12-29'); assert.equal(r.today, '2026-12-30'); assert.equal(r.full, 0);
});
test('nothing but the day, the simulator and numbers is stored', () => {
  const s = SQL(), u = new Usage(s); u.add(parse('aphasia 1 0 0'), T); assert.deepEqual(Object.keys(s.db.prepare('SELECT * FROM uses').get()), ['day', 'sim', 'o', 's', 'f', 'n']);
});
test('old days are added up by month, and no day is lost or counted twice', () => {
  const s = SQL(), u = new Usage(s); for (let d = 0; d < 400; d++) u.add(parse('tia 1 1 0'), T - d * DAY); const r = u.read(T), sum = L => L.reduce((n, x) => n + x[2], 0);
  assert.equal(sum(r.days) + sum(r.months), 400); assert.ok(r.days.length >= LIMIT.daily); assert.ok(r.days[0][0].endsWith('-01'), 'a month is never split'); assert.ok(r.months.every(x => /^\d{4}-\d\d$/.test(x[0]) && x[0] < r.days[0][0].slice(0, 7)));
});
test('a day stops at its limit, also after a sleep, and the next day starts again', () => {
  const s = SQL(), u = new Usage(s); s.exec('INSERT INTO uses VALUES (?, ?, 1, 0, 0, ?)', '2026-12-29', 'tia', LIMIT.day - 1); assert.equal(u.add(parse('tia 1 0 0'), T), true); assert.equal(u.add(parse('tia 1 0 0'), T), false); assert.equal(new Usage(s).add(parse('nihss 1 0 0'), T), false);
  assert.equal(u.add(parse('tia 1 0 0'), T + DAY), true); assert.equal(u.read(T).full, 1);
});
