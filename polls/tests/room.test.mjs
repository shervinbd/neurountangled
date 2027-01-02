import test from 'node:test';
import assert from 'node:assert/strict';
import { Room, LIMIT } from '../src/room.js';

function make() {
  const db = { meta: null, voters: new Map(), votes: new Map() }, conns = [];
  const store = { load: () => { const votes = []; for (const [k, c] of db.votes) { const [n, i] = k.split('/').map(Number); (votes[n] ||= new Map()).set(i, c); } return { meta: db.meta && JSON.parse(db.meta), voters: [...db.voters.values()].map(v => JSON.parse(v)), votes }; },
    meta: m => { db.meta = JSON.stringify(m); }, voter: v => db.voters.set(v.i, JSON.stringify(v)), vote: (n, i, c) => db.votes.set(`${n}/${i}`, c), unvote: i => { for (const k of db.votes.keys()) if (k.endsWith('/' + i)) db.votes.delete(k); }, clear: () => { db.meta = null; db.voters.clear(); db.votes.clear(); } };
  let room = new Room(store, () => conns); room.create('BCDFG', 'hash');
  const join = (m, h) => { const c = { who: null, got: [], open: true, send: o => c.got.push(structuredClone(o)), close: () => { c.open = false; conns.splice(conns.indexOf(c), 1); } }; const r = room.hello(m, h); if (r.error) return r.error; c.who = r.who; conns.push(c); room.tell(c.who, true); c.last = () => c.got.at(-1); c.do = m => room.act(c.who, m); return c; };
  return { db, join, get room() { return room; }, wake: () => { room = new Room(store, () => conns); } };
}
const tok = n => 'token-token-token-' + n, Q = { t: 'ask', q: 'Which artery?', o: ['A', 'B', 'C'], a: 1 };

test('votes reach the instructor at once, and phones only when shown', () => {
  const r = make(), h = r.join({ t: 'host' }, 'hash'), a = r.join({ t: 'join', name: 'Ada', token: tok(1) }), b = r.join({ t: 'join', name: 'Bo', token: tok(2) });
  h.do(Q); assert.equal(a.last().q.q, 'Which artery?'); assert.equal(a.last().q.counts, null);
  a.do({ t: 'vote', n: 0, c: 1 }); assert.deepEqual(h.last().qs[0].counts, [0, 1, 0]); assert.equal(b.last().q.counts, null);
  a.do({ t: 'vote', n: 0, c: 2 }); assert.deepEqual(h.last().qs[0].counts, [0, 0, 1], 'a changed vote moves, it does not add');
  h.do({ t: 'show', on: true }); assert.deepEqual(b.last().q.counts, [0, 0, 1]);
  b.do({ t: 'vote', n: 0, c: 1 }); assert.deepEqual(a.last().q.counts, [0, 1, 1]);
});
test('phones never receive the right answer early, other names, tokens or who chose what', () => {
  const r = make(), h = r.join({ t: 'host' }, 'hash'), a = r.join({ t: 'join', name: 'Ada', token: tok(1) }); r.join({ t: 'join', name: 'Zelda', token: tok(2) });
  h.do(Q); let s = JSON.stringify(a.got); assert.ok(!s.includes('Zelda') && !s.includes('token')); assert.equal(a.last().q.a, null);
  assert.ok(!JSON.stringify(h.got).includes('token')); assert.ok(!('c' in h.last().people[0]));
  h.do({ t: 'answer', on: true }); assert.equal(a.last().q.a, 1); a.do({ t: 'vote', n: 0, c: 1 }); assert.equal(h.last().people[0].did, 0, 'no vote after the answer');
});
test('a wrong key, a wrong choice and a late vote change nothing', () => {
  const r = make(); assert.equal(r.join({ t: 'host' }, 'other'), 'key');
  const h = r.join({ t: 'host' }, 'hash'), a = r.join({ t: 'join', name: 'Ada', token: tok(1) }); h.do(Q);
  for (const m of [{ t: 'vote', n: 0, c: 9 }, { t: 'vote', n: 0, c: -1 }, { t: 'vote', n: 3, c: 1 }, { t: 'vote', n: 0, c: '1' }, { t: 'end' }, Q]) a.do(m);
  assert.deepEqual(r.room.counts(0), [0, 0, 0]); assert.equal(r.room.meta.qs.length, 1);
  h.do({ t: 'open', on: false }); a.do({ t: 'vote', n: 0, c: 1 }); assert.deepEqual(r.room.counts(0), [0, 0, 0]);
});
test('coming back keeps the name and the vote, also after the server slept', () => {
  const r = make(), h = r.join({ t: 'host' }, 'hash'), a = r.join({ t: 'join', name: 'Ada', token: tok(1) }); h.do(Q); a.do({ t: 'vote', n: 0, c: 2 }); a.close(); r.wake();
  const b = r.join({ t: 'join', name: '', token: tok(1) }); assert.equal(b.last().name, 'Ada'); assert.equal(b.last().mine, 2); assert.equal(h.last().people.length, 1);
  assert.equal(r.join({ t: 'join', name: 'ada', token: tok(2) }).last().name, 'ada 2');
});
test('removing a person takes their name and votes away, and ending deletes everything', () => {
  const r = make(), h = r.join({ t: 'host' }, 'hash'), a = r.join({ t: 'join', name: 'Rude', token: tok(1) }); h.do(Q); a.do({ t: 'vote', n: 0, c: 0 });
  h.do({ t: 'remove', i: 1 }); assert.equal(a.open, false); assert.deepEqual(h.last().qs[0].counts, [0, 0, 0]); assert.equal(h.last().people.length, 0); assert.ok(![...r.db.voters.values()].join().includes('Rude')); assert.equal(r.join({ t: 'join', name: 'Rude', token: tok(1) }), 'out');
  assert.equal(h.do({ t: 'end' }), 'end'); assert.equal(h.last().t, 'ended'); assert.equal(r.db.meta, null); assert.equal(r.db.voters.size + r.db.votes.size, 0); assert.equal(r.join({ t: 'join', name: 'x', token: tok(3) }), 'gone');
});
test('limits hold', () => {
  const r = make(), h = r.join({ t: 'host' }, 'hash'); for (let i = 0; i < LIMIT.people; i++) assert.ok(r.join({ t: 'join', name: 'p' + i, token: tok(i) }).who); assert.equal(r.join({ t: 'join', name: 'late', token: tok('late') }), 'full');
  h.do({ ...Q, q: 'x'.repeat(999), o: Array(20).fill('y'.repeat(999)) }); assert.equal(r.room.meta.qs[0].q.length, LIMIT.question); assert.equal(r.room.meta.qs[0].o.length, LIMIT.options); h.do({ ...Q, o: ['one'] }); assert.equal(r.room.meta.qs.length, 1);
});
test('asking the same question again goes back to it with its votes', () => {
  const r = make(), h = r.join({ t: 'host' }, 'hash'), a = r.join({ t: 'join', name: 'Ann', token: tok(1) });
  h.do({ t: 'ask', id: 'x/1', q: 'One?', o: ['a', 'b'] }); a.do({ t: 'vote', n: 0, c: 1 }); h.do({ t: 'ask', id: 'x/2', q: 'Two?', o: ['a', 'b'] });
  h.do({ t: 'ask', id: 'x/1', q: 'One?', o: ['a', 'b'] }); const v = h.last(); assert.equal(v.n, 0); assert.equal(v.qs.length, 2); assert.deepEqual(v.qs[0].counts, [0, 1]);
});
test('phones get the story with the question, and the explanation only with the right answer', () => {
  const r = make(), h = r.join({ t: 'host' }, 'hash'), a = r.join({ t: 'join', name: 'Ada', token: tok(1) });
  h.do({ ...Q, s: 'A woman of 60.', e: 'Because of the arm.' }); assert.equal(a.last().q.s, 'A woman of 60.'); a.do({ t: 'vote', n: 0, c: 1 });
  h.do({ t: 'show', on: true }); h.do({ t: 'open', on: false }); assert.ok(!JSON.stringify(a.got).includes('Because')); h.do({ t: 'answer', on: true }); assert.equal(a.last().q.e, 'Because of the arm.');
  h.do({ t: 'open', on: true }); assert.equal(a.last().q.e, ''); h.do({ ...Q, id: 'y', s: 'z'.repeat(5000), e: 'z'.repeat(5000) }); assert.equal(r.room.meta.qs[1].s.length, LIMIT.story); assert.equal(r.room.meta.qs[1].e.length, LIMIT.why);
  h.do({ ...Q, id: 'x' }); assert.equal(a.last().q.s, '');
});
