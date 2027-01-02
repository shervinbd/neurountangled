import test from 'node:test';
import assert from 'node:assert/strict';
import { Mock, LIMIT, ROLES } from '../src/mock.js';

function make(now = 0) {
  let saved = null, ids = 0; const conns = [], store = { load: () => saved && JSON.parse(saved), save: s => { saved = JSON.stringify(s); }, clear: () => { saved = null; } };
  let room = new Mock(store, () => [...conns]); room.create('hash', now);
  const open = (m, h) => { const c = { id: ++ids, who: null, got: [], send: o => c.got.push(structuredClone(o)), close: () => { const i = conns.indexOf(c); if (i >= 0) conns.splice(i, 1); } }, r = room.hello(m, h); if (r.error) return r.error; c.who = r.who; conns.push(c); room.enter(c, now); c.last = () => c.got.at(-1); c.do = (m, at = 0) => room.act(c, m, at); return c; };
  const host = () => open({ t: 'host' }, 'hash'), join = (name, k = name) => open({ t: 'join', name, token: String(k).padEnd(20, 'x') });
  return { open, host, join, conns, get room() { return room; }, get saved() { return saved; }, sleep: () => { room = new Mock(store, () => [...conns]); } };
}
const go = (id, o, run = 1) => ({ t: 'do', run, id, ...(o ? { o } : {}) }), roles = r => r.room.s.people.map(p => p.role);

test('roles are given in the order that the code needs them, for a small and a large team', () => {
  const r = make(); for (let i = 1; i <= 14; i++) r.join('P' + i);
  assert.deepEqual(roles(r).slice(0, 6), ['lead', 'nurse', 'scan', 'pharm', 'family', 'watch']); assert.deepEqual(roles(r).slice(6), ['nurse', 'scan', 'pharm', 'watch', 'lead', 'watch', 'watch', 'watch']);
});
test('a role that was left free is given to the next person', () => {
  const r = make(), h = r.host(); r.join('A'); r.join('B'); h.do({ t: 'out', i: 1 }); r.join('C'); assert.deepEqual(roles(r), ['nurse', 'lead']);
});
test('the clock runs, stops and changes its speed', () => {
  const r = make(), h = r.host(), a = r.join('A'); h.do({ t: 'start' }, 1000); assert.equal(r.room.clock(1000 + 12000), 10); // 12 seconds are one minute
  h.do({ t: 'on', on: false }, 13000); assert.equal(r.room.clock(99000), 10); a.do(go('glu'), 50000); assert.equal(r.room.s.log.length, 0, 'nothing can be done while it stands still');
  h.do({ t: 'on', on: true }, 100000); h.do({ t: 'pace', pace: 6 }, 112000); assert.equal(r.room.clock(118000), 30); a.do(go('glu'), 118000); assert.deepEqual(r.room.s.log, [[30, 1, 'glu']]); assert.equal(a.last().clock, 30);
});
test('the entries are in order and a late phone gets all of them', () => {
  const r = make(), h = r.host(), a = r.join('A'); h.do({ t: 'start' }); a.do(go('ct'), 5000); h.do(go('x-bp'), 9000); a.do(go('lytic', { drug: 'tnk', mg: 17.5 }), 9500);
  const b = r.join('B'), s = b.got[0]; assert.equal(s.t, 'state'); assert.equal(s.me, 2); assert.deepEqual(s.log, [[4, 1, 'ct'], [7, 0, 'x-bp'], [7, 1, 'lytic', { drug: 'tnk', mg: 17.5 }]]);
});
test('only the instructor leads, and only with the key', () => {
  const r = make(), a = r.join('A'), sc = r.open({ t: 'screen' }); assert.equal(r.open({ t: 'host' }, 'other'), 'key');
  for (const c of [a, sc]) { c.do({ t: 'start' }); c.do({ t: 'end' }); c.do({ t: 'out', i: 1 }); } assert.equal(r.room.s.phase, 'wait'); assert.equal(r.room.s.people.length, 1);
  r.host().do({ t: 'start' }); sc.do(go('ct')); assert.equal(r.room.s.log.length, 0);
});
test('nothing that was typed gets in, except a short nickname', () => {
  const r = make(), h = r.host(), a = r.join('  Al\u0000 \n <b>' + 'y'.repeat(50), 'al'); assert.equal(r.room.s.people[0].name.length, 20); assert.equal(r.join(' \u200b ', 'blank'), 'name'); h.do({ t: 'start' });
  for (const m of [go('John Smith'), go('a', { text: 'x' }), go('a', { mg: '5' }), go('a', { mg: 1e9 }), go('a', { mg: NaN }), go('a', { drug: 'x' }), go('a', ['x']), go('a', 'x'), go('a', { __proto__x: 1 }), go(5), go('a', { constructor: 1 })]) a.do(m);
  assert.equal(r.room.s.log.length, 0); h.do({ t: 'case', id: 'Bad id' }); assert.equal(r.room.s.case, 'pressure');
});
test('a phone that comes back keeps its role, and a second copy of it takes over', () => {
  const r = make(), a = r.join('A'); a.do({ t: 'role', role: 'pharm' }); a.close(); r.room.left(); assert.equal(r.room.people()[0].here, false);
  const b = r.join('Other name', 'A'); assert.equal(b.who.i, 1); assert.equal(r.room.people()[0].name, 'A'); assert.equal(r.room.people()[0].role, 'pharm'); const c = r.join('A'); assert.deepEqual(b.last(), { t: 'error', error: 'moved' }); assert.equal(r.conns.length, 1); assert.ok(c.last());
});
test('no secret of another phone is sent', () => { const r = make(), a = r.join('A'), b = r.join('B'); assert.ok(!JSON.stringify([a.got, b.got]).includes('xxxx') && !JSON.stringify(a.got).includes('hash')); });
test('a second patient starts clean, and a late press for the first one is dropped', () => {
  const r = make(), h = r.host(), a = r.join('A'); h.do({ t: 'start' }); a.do(go('ct')); h.do({ t: 'stop' }, 6000); a.do(go('cta')); assert.equal(r.room.s.log.length, 1); assert.equal(r.room.s.phase, 'over'); assert.equal(r.room.clock(9e9), 5);
  h.do({ t: 'new' }); h.do({ t: 'case', id: 'warfarin' }); h.do({ t: 'start' }); a.do(go('cta')); assert.equal(r.room.s.log.length, 0); a.do(go('cta', null, 2)); assert.equal(r.room.s.log.length, 1); assert.equal(r.room.s.people.length, 1);
});
test('the server can sleep at any moment', () => { const r = make(), h = r.host(), a = r.join('A'); h.do({ t: 'start' }); a.do(go('ct')); r.sleep(); a.do(go('cta'), 12000); assert.deepEqual(r.room.s.log.map(e => e[0]), [0, 10]); });
test('it ends when the instructor says so, after a quiet hour, and at the latest after five', () => {
  let r = make(), h = r.host(), a = r.join('A'); assert.equal(h.do({ t: 'end' }), 'end'); assert.equal(a.last().t, 'ended'); assert.equal(r.saved, null); assert.equal(r.join('B'), 'gone');
  r = make(); h = r.host(); h.do({ t: 'start' }, 600e3); assert.equal(r.room.ring(LIMIT.idle), 600e3 + LIMIT.idle); assert.equal(r.room.ring(600e3 + LIMIT.idle), 0); assert.equal(r.saved, null);
});
test('limits', () => {
  const r = make(), h = r.host(); for (let i = 0; i < LIMIT.people; i++) r.join('P' + i, 't' + i + '-'); assert.equal(r.join('more'), 'full'); assert.equal(ROLES.length, 6);
  h.do({ t: 'start' }); for (let i = 0; i < LIMIT.log + 5; i++) h.do(go('a')); assert.equal(r.room.s.log.length, LIMIT.log); assert.ok(r.saved.length < 60000);
});
test('only the instructor can set the monitor and write a surprise, and only in a short line', () => {
  const r = make(), h = r.host(), a = r.join('A'); h.do({ t: 'start' }); for (const m of [go('x-own', { s: 'Hello' }), go('x-set', { a: 90 })]) a.do(m); assert.equal(r.room.s.log.length, 0);
  h.do(go('x-own', { s: '  The \n daughter\u0000 arrives  ' + 'y'.repeat(200), to: 'nurse' })); h.do(go('x-set', { a: 90, x: 85 })); assert.equal(r.room.s.log.length, 2); assert.match(r.room.s.log[0][3].s, /^The daughter arrives y+$/); assert.equal(r.room.s.log[0][3].s.length, LIMIT.own); assert.deepEqual(r.room.s.log[1].slice(1), [0, 'x-set', { a: 90, x: 85 }]);
  for (const o of [{ s: ' ' }, { s: 5 }, { a: 90.5 }, { a: 900 }, { to: 'boss', s: 'x' }, { q: 1 }]) h.do(go('x-own', o)); assert.equal(r.room.s.log.length, 2);
});
