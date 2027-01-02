import test from 'node:test';
import assert from 'node:assert/strict';
import { Rounds, LIMIT } from '../src/rounds.js';

function make(now = 0) {
  let saved = null, ids = 0; const conns = [], store = { load: () => saved && JSON.parse(saved), save: s => { saved = JSON.stringify(s); }, clear: () => { saved = null; } };
  let room = new Rounds(store, () => [...conns]); room.create('hash', now);
  const join = (t, h) => { const c = { id: ++ids, who: null, got: [], send: o => c.got.push(structuredClone(o)), close: () => conns.splice(conns.indexOf(c), 1) }, r = room.hello({ t }, h); if (r.error) return r.error; c.who = r.who; conns.push(c); room.enter(c); c.last = () => c.got.at(-1); c.do = (m, at = 1) => room.act(c, m, at); return c; };
  return { join, conns, get saved() { return saved; }, get room() { return room; }, sleep: () => { if (room.stale) room.save(); room = new Rounds(store, () => [...conns]); }, crash: () => { room = new Rounds(store, () => [...conns]); } };
}
const page = (seed = 5, url = 'simulators/penumbra/') => ({ t: 'page', url, seed }), tap = (n, seed = 5, p = 'go/1') => ({ t: 'do', seed, n, s: ['c', p, 77] });

test('a learner sees the page and each tap, also when joining late', () => {
  const r = make(), t = r.join('teach', 'hash'), a = r.join('watch'); assert.equal(a.last().page, null);
  t.do(page()); assert.equal(a.last().page.url, 'simulators/penumbra/'); t.do(tap(1)); assert.deepEqual(a.last(), { t: 'do', seed: 5, n: 1, s: ['c', 'go/1', 77] });
  const b = r.join('watch'); assert.deepEqual(b.last().steps, [[1, ['c', 'go/1', 77], 0]]); assert.deepEqual(t.last(), { t: 'people', n: 2 });
  t.do(page(6, 'trials/#explorer')); assert.deepEqual(b.last(), { t: 'state', page: { url: 'trials/#explorer', seed: 6 }, n: 0, steps: [] });
});
test('only the teacher can show something, and only with the key', () => {
  const r = make(), a = r.join('watch'); assert.equal(r.join('teach', 'other'), 'key'); assert.equal(r.join('join'), 'bad');
  a.do(page()); a.do({ t: 'end' }); assert.equal(r.room.s.page, null);
});
test('nothing that was typed, and no other address, gets through', () => {
  const r = make(), t = r.join('teach', 'hash');
  for (const url of ['https://example.com/', '//example.com/', 'simulators/../vote/', 'simulators/x/?q=Smith', 'simulators/x/#<b>', 'vote/', 5]) t.do(page(5, url)); assert.equal(r.room.s.page, null);
  t.do(page());
  for (const s of [['c', 'John Smith'], ['v', 'name', 'John'], ['v', 'a', { x: 1 }], ['x', 'a'], ['c'], 'c', ['c', 'a', NaN], ['c', 'a', 1, 2, 3, 4, 5, 6]]) t.do({ t: 'do', seed: 5, n: 1, s });
  assert.equal(r.room.s.n, 0); t.do(tap(1)); assert.equal(r.room.s.n, 1);
});
test('a step that is sent twice, too early or for an older page changes nothing', () => {
  const r = make(), t = r.join('teach', 'hash'), a = r.join('watch'); t.do(page()); t.do(tap(1)); t.do(tap(1)); t.do(tap(3)); t.do(tap(2, 4)); t.do(page()); assert.equal(r.room.s.n, 1); assert.equal(a.got.filter(m => m.t === 'do').length, 1);
});
test('the server can sleep or stop, and the session goes on', () => {
  const r = make(), t = r.join('teach', 'hash'); t.do(page()); t.do(tap(1)); r.sleep(); t.do(tap(2)); assert.equal(r.room.s.n, 2);
  r.crash(); t.do({ t: 'again' }); assert.equal(t.last().n, 1, 'the teacher’s page learns what is missing'); t.do(tap(2)); assert.equal(r.join('watch').last().steps.length, 2);
});
test('a late learner does not repeat every scroll, slider value and movement', () => {
  const r = make(), t = r.join('teach', 'hash'); t.do(page()); let n = 0; const go = (...s) => t.do({ t: 'do', seed: 5, n: ++n, s });
  go('s', 'a', .1); go('s', 'b', .2); go('v', 'x', 1, 0); go('v', 'x', 2, 0); go('v', 'x', 2, 1); go('p', 'c', 0, 0, 0); for (let i = 1; i <= 60; i++) go('p', 'c', 1, i, 0); go('p', 'c', 2, 60, 0);
  const L = r.room.s.steps.map(x => x[1]); assert.deepEqual(L.slice(0, 2), [['s', 'b', .2], ['v', 'x', 2, 1]]); assert.ok(L.length < 14); assert.deepEqual(L.at(-2), ['p', 'c', 1, 60, 0]); assert.ok(r.room.s.steps.every((x, i, A) => !i || x[0] > A[i - 1][0]), 'still in order');
  for (let i = 0; i < 900; i++) go('c', 'k' + i, 1); assert.equal(r.room.s.steps.length, LIMIT.steps); assert.ok(r.saved.length < 1e5);
});
test('it ends when the teacher says so, after a quiet while, and at the latest after four hours', () => {
  let r = make(), t = r.join('teach', 'hash'), a = r.join('watch'); assert.equal(t.do({ t: 'end' }), 'end'); assert.equal(a.last().t, 'ended'); assert.equal(r.saved, null); assert.equal(r.conns.length, 0); assert.equal(r.join('watch'), 'gone');
  r = make(); t = r.join('teach', 'hash'); t.do(page(), 600e3); assert.equal(r.room.ring(LIMIT.idle), 600e3 + LIMIT.idle); assert.equal(r.room.ring(600e3 + LIMIT.idle), 0); assert.equal(t.last().t, 'ended');
  r = make(); t = r.join('teach', 'hash'); t.do(page(), LIMIT.most - 1e6); assert.equal(r.room.ends, LIMIT.most);
});
test('the teacher’s page that was opened last leads', () => {
  const r = make(), a = r.join('teach', 'hash'), b = r.join('teach', 'hash'); assert.deepEqual(a.last(), { t: 'error', error: 'moved' }); assert.equal(r.conns.length, 1); b.do(page()); assert.equal(r.room.s.page.seed, 5);
});
test('a code that is in use is not given to someone else, and a full session says so', () => {
  const r = make(); assert.equal(r.room.create('other'), false); assert.equal(r.room.create('hash'), true);
  for (let i = 0; i < LIMIT.people; i++) r.join('watch'); assert.equal(r.join('watch'), 'full'); assert.notEqual(r.join('teach', 'hash'), 'full');
});
