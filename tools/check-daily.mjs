/* Tests assets/daily.js on the real questions: node tools/check-daily.mjs. tools/build.py runs it. */
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const R = new URL('../', import.meta.url), J = f => JSON.parse(readFileSync(new URL(f, R)));
const { pick, after, date, due, current, KNOWN, alone, TOPICS } = await import(new URL('assets/daily.js', R));
const Q = J('teach/questions.json'), S = Object.fromEntries(J('simulators.json').simulators.map(s => [s.slug, s])), sim = id => id.split('/')[0], get = id => Q[sim(id)].find(x => x.i === id.split('/')[1]);
let h = 7; const rnd = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; }, at = d => new Date(2026, 1, 1 + d, 9);

assert.equal(date(1, new Date(2026, 11, 31, 23, 59)), '2027-01-01'); assert.equal(date(1, new Date(2026, 2, 7, 23, 30)), '2026-03-08'); // the year, and the change of clocks
assert.deepEqual(after(undefined, true, at(0)).slice(0, 2), [2, date(21, at(0))]); assert.deepEqual(after([2, '', 0], true, at(0)).slice(0, 2), [KNOWN, '']); assert.equal(after([2, '', 0], false, at(0))[0], 0); assert.equal(after([KNOWN, '', 0], true, at(0))[0], KNOWN);
assert.equal(due({ q: { a: [2, '2026-01-01', 1], b: [1, '2026-01-01', 1] } }, '2026-01-02'), 1); // a check is not a miss
 assert.deepEqual(after(undefined, false, at(0)).slice(0, 2), [0, date(1, at(0))]);
assert.deepEqual(after([0, '', 0], true, at(0)).slice(0, 2), [1, date(7, at(0))]); assert.deepEqual(after([1, '', 0], true, at(0)).slice(0, 2), [KNOWN, '']); assert.equal(after([1, '', 0], false, at(0))[0], 0);
assert.equal(current({ today: { d: '2026-01-01' } }, '2026-01-02'), null);

for (const miss of [0, .35, 1]) { // someone who is always right, someone usual, someone always wrong
  const r = { q: {} }, seen = new Set(), missed = new Map(); let late = 0;
  for (let d = 0; d < 200; d++) {
    const ids = pick(Q, S, r, {}, { now: at(d), rnd }), today = date(0, at(d));
    assert.equal(ids.length, 5, `day ${d}`); assert.equal(new Set(ids.map(sim)).size, 5, 'two from one simulator');
    for (const id of ids) {
      const q = get(id), old = r.q[id]; assert(q && alone(q), id); if (miss < 1 && old && old[0] < KNOWN) assert(old[1] <= today, `${id} came back too early`);
      if (q.c != null) for (const b of Q[sim(id)].filter(x => x.c === q.c)) { if (b.i === q.i) break; if (alone(b)) assert(seen.has(`${sim(id)}/${b.i}`), `${id} came before ${b.i}`); }
      if (missed.has(id)) { late = Math.max(late, d - missed.get(id)); missed.delete(id); }
      const ok = rnd() >= miss; if (!ok) missed.set(id, d); seen.add(id); r.q[id] = after(old, ok, at(d));
    }
    assert(ids.filter(id => r.q[id]).length === 5);
  }
  if (miss === .35) assert(late <= 21, `a missed question took ${late} days to come back`);
  if (miss < 1) assert(seen.size > 240, `only ${seen.size} questions in 200 days`);
  console.log(`missing ${miss * 100}%: ${seen.size} different questions in 200 days, ${due(r, date(0, at(200)))} due at the end, the slowest return took ${late} days`);
}
{ // a missed question that is not asked any more stops counting, and today's set with it is replaced
  const kept = new Map(); globalThis.localStorage = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) }; const { open, waiting, read, KEY } = await import(new URL('assets/daily.js', R));
  const no = Object.entries(Q).flatMap(([s, L]) => L.filter(x => !alone(x)).map(x => `${s}/${x.i}`))[0]; kept.set(KEY, JSON.stringify({ v: 1, q: { [no]: [0, date(), 5], 'nihss/gone-1': [1, date(), 5], 'nihss/rule-5': [0, date(), 5] }, today: { d: date(), at: 5, ids: [no, 'nihss/rule-5'], a: [null, null] } }));
  const r = open(Q, S); assert.equal(waiting(r), 1); assert.equal(waiting(read()), 1); assert.equal(r.today.ids.length, 5); assert(r.today.ids.includes('nihss/rule-5') && r.today.ids.every(id => alone(get(id)))); assert.deepEqual(open(Q, S), r);
}
{ // a case that went badly in a simulator brings its question, and the most that comes back is three
  const P = { sims: { 'venous-thrombosis': { items: { 'case-arm': [.4, 1] } } }, skills: { find: { 'malignant-edema/scan-1': [0, 1, []] } } }, ids = pick(Q, S, { q: {} }, P, { now: at(0), rnd });
  assert(ids.includes('venous-thrombosis/arm-1') && ids.includes('malignant-edema/scan-1-1'));
  assert(pick(Q, S, { q: {} }, { sims: { 'code-stroke': { items: { tongue: [.4, 1] } } } }, { now: at(0), rnd }).includes('code-stroke/topic-11')); // a topic question follows its cases too
  const q = Object.fromEntries(Object.entries(Q).filter(([, L]) => L.some(alone)).slice(0, 8).map(([s, L]) => [`${s}/${L.find(alone).i}`, [0, date(0, at(0)), 1]])); assert.equal(pick(Q, S, { q }, {}, { now: at(0), rnd }).filter(id => q[id]).length, 3);
  assert(pick(Q, S, { q: {} }, {}, { plain: true, rnd }).every(id => !get(id).p)); assert.equal(sim(pick(Q, S, { q: {} }, {}, { n: 1, used: ['nihss'], rnd })[0]) === 'nihss', false);
}
// one topic: always five, all of that topic, never two about one case, a case in order, and at most three old ones while there are new ones
assert.deepEqual(Object.values(TOPICS).flatMap(t => t[1]).sort(), J('simulators.json').groups.map(g => g.id).sort(), 'a group of simulators has no topic');
for (const [t, [, groups]] of Object.entries(TOPICS)) for (const miss of [0, .35, 1]) {
  const r = { q: {} }; let had = [];
  for (let d = 0; d < 40; d++) {
    const ids = pick(Q, S, r, {}, { now: at(d), rnd, topic: t, skip: d % 2 ? had : [] }), key = id => get(id).c == null ? id : `${sim(id)}/${get(id).c}`; had = ids;
    assert.equal(ids.length, 5, `${t}, day ${d}`); assert.equal(new Set(ids.map(key)).size, 5, `${t}: two about one case`); assert(ids.every(id => groups.includes(S[sim(id)].group)), t);
    for (const id of ids) { if (get(id).c != null) for (const b of Q[sim(id)].filter(x => x.c === get(id).c)) { if (b.i === get(id).i) break; if (alone(b)) assert(r.q[`${sim(id)}/${b.i}`], `${id} came before ${b.i}`); } }
    if (d < 3) assert(ids.filter(id => r.q[id]).length <= 3, `${t}: too many old ones`);
    for (const id of ids) r.q[id] = after(r.q[id], rnd() >= miss, at(d));
  }
}
{ // the choice lasts for the set, a new day is mixed again, and an unknown topic is mixed
  const { open, read, swap, KEY } = await import(new URL('assets/daily.js', R)); localStorage.setItem(KEY, '{"v":1,"q":{}}');
  let r = open(Q, S, true, 'bleeding'); assert.equal(r.today.t, 'bleeding'); assert.deepEqual(open(Q, S).today, r.today);
  r = swap(Q, S, 0); assert.equal(new Set(r.today.ids).size, 5); assert(r.today.ids.every(id => S[sim(id)].group === 'bleeding'));
  localStorage.setItem(KEY, JSON.stringify({ ...read(), today: { ...r.today, d: '2020-01-01' } })); assert.equal(open(Q, S).today.t, undefined); assert.equal(open(Q, S, true, 'nothing').today.t, undefined);
}
