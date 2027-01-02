import test from 'node:test';
import assert from 'node:assert/strict';
import './hooks.mjs';
import { Mock, LIMIT, own } from '../src/mock.js';
const M = await import('../../assets/mock/team.js'), Y = await import('../../assets/mock/yours.js');
const play = (m, log, k = 900) => { const T = M.create(m.base, Y.clean(m)); for (const e of log) M.apply(T, e); M.advance(T, k); return T; }, hold = T => M.debrief(T).missed.concat(M.debrief(T).good).filter(r => /^Held/.test(r.t));

test('only known details in their range get in, and cleaning twice changes nothing', () => {
  const m = Y.clean({ base: 'pressure', name: ' My \n one ', age: 300, sys: 500, dia: 400, glu: 20, kg: 5, thin: 'warf', inr: 99, lkw: 240, nih: -3, off: ['x-bp', 'x-bp', 'x-own', 5], plan: [{ id: 'x-iv', at: 9 }, { id: 'x-iv' }, { s: 'Hello', to: 'boss', at: 5 }, null, { s: '' }], roles: ['nurse', 'boss'], ask: { lead: 'Sum up', boss: 'x' }, questions: ['', 'Why?'], drug: 'x', goals: { ct: 5, x: 1 }, evil: 1 });
  assert.deepEqual(m, { v: 1, name: 'My one', base: 'pressure', age: 100, sys: 240, dia: 140, glu: 60, kg: 35, thin: 'warf', inr: 8, nih: 0, off: ['x-bp'], plan: [{ id: 'x-iv', at: 9 }, { s: 'Hello', at: 5 }], roles: ['lead', 'nurse'], ask: { lead: 'Sum up' }, questions: ['Why?'], goals: { ct: 10 } });
  assert.deepEqual(Y.clean(m), m); assert.deepEqual(Y.clean(JSON.parse(JSON.stringify(m))), m); for (const x of [null, 5, 'x', {}, { base: 'no' }, []]) assert.equal(Y.clean(x), null);
  for (const c of M.CASES) assert.deepEqual(Y.clean({ base: c.id }), { v: 1, name: 'My patient', base: c.id });
});
test('an unchanged version is the original patient', () => {
  for (const c of M.CASES) { const a = M.create(c.id), b = M.create(c.id, Y.clean({ base: c.id })); assert.deepEqual(b.s.bp, a.s.bp); assert.equal(b.c.hand, a.c.hand); assert.equal(b.c.alert, a.c.alert); assert.deepEqual(b.c.steps.map(x => x[0]), a.c.steps.map(x => x[0])); }
});
test('the words follow the new numbers, and all screens get the same patient', () => {
  const m = Y.clean({ base: 'pressure', age: 61, sys: 170, dia: 90, glu: 210, lkw: 120, kg: 80 }), T = M.create('pressure', m); assert.match(T.c.alert, /^Woman, 61\./); assert.match(T.c.hand, /Glucose is 210.*170\/90/); assert.equal(T.c.kg, 80); assert.equal(T.c.arr - T.c.lkw, 120); assert.ok(!T.c.steps.some(x => /^Waited for the CT, then/.test(x[0]))); assert.ok(!/62 kg/.test(JSON.stringify(T.c.steps)));
  assert.equal(M.CASES[0].kg, 62, 'the original stays'); assert.match(M.CASES[0].alert, /84/);
});
test('a change that alters the right treatment changes the review', () => {
  for (const [m, n] of [[{ thin: 'apix' }, 1], [{ thin: 'warf', inr: 2.4 }, 1], [{ lkw: 300 }, 1], [{ thin: 'warf', inr: 1.4 }, 0], [{ lkw: 120 }, 0]]) {
    const T = play({ base: 'pressure', ...m }, []); assert.equal(hold(T).length, n, JSON.stringify(m)); assert.equal(T.c.steps.some(x => x[0] === 'Gave the thrombolytic'), !n); }
  const T = play({ base: 'walk', sys: 210, dia: 100 }, []); assert.ok(T.c.steps.some(x => /^Lowered the pressure before/.test(x[0]))); assert.equal(Y.can('walk').lkw.some(([m]) => m > 200), false); assert.ok(Y.can('pressure').lkw.some(([m]) => m === 300)); assert.ok(!Y.can('warfarin').thin && !Y.can('sugar').glu && !Y.can('wake').lkw.length);
});
test('surprises come at their minute, can be left out, and an own one reaches the right phone', () => {
  const m = { base: 'pressure', off: ['x-bp'], plan: [{ id: 'x-asks', at: 12 }, { id: 'x-tongue', at: 8 }, { s: 'The pump alarm rings', to: 'nurse', at: 10 }] }, T = play(m, [], 100);
  assert.deepEqual(T.surprises.map(x => [x.id, Math.round(x.t + T.c.since)]), [['x-own', 10], ['x-asks', 12]]); assert.ok(T.armed.includes('x-tongue')); assert.ok(!M.surprises(T).some(x => x.id === 'x-bp')); assert.ok(M.phone(T, 'nurse', new Set(['lead', 'nurse'])).say.some(f => /pump/.test(f.title)));
  const R = M.replay('pressure', [], 100); assert.equal(R.surprises.length, 0);
});
test('local rules and own review', () => {
  const T = play({ base: 'pressure', drug: 'alt', goals: { ct: 20, lytic: 45 }, questions: ['Why?'], points: ['Because'], nih: 9, alert: 'Woman, 40.' }, [], 10); assert.deepEqual(M.choices(T).map(x => x[0]), ['Alteplase', 'No thrombolytic']); const D = M.debrief(T); assert.deepEqual(D.times.slice(0, 2).map(x => x.goal), [20, 45]); assert.deepEqual([D.questions, D.points], [['Why?'], ['Because']]); assert.deepEqual(D.unjudged, ['the exam', 'the story in your own words']); assert.equal(M.create('pressure', Y.clean({ base: 'pressure', nih: 9 })).s.nih.n, 9);
});
test('a link gives back the same patient', async () => { const m = Y.clean({ base: 'walk', name: 'Älter Mann', questions: ['Was nun?'], sys: 200 }); assert.deepEqual(await Y.decode(await Y.encode(m)), m); await assert.rejects(Y.decode('abc')); });
test('the server keeps a small plain copy, gives it to everyone, and nobody but the instructor can send it', () => {
  let s = null; const conns = [], room = new Mock({ load: () => null, save: x => { s = structuredClone(x); }, clear: () => { s = null; } }, () => conns); room.create('h', 0);
  const open = (m, h) => { const c = { id: conns.length, who: room.hello(m, h).who, got: [], send: o => c.got.push(structuredClone(o)), close() {} }; conns.push(c); room.enter(c, 0); return c; }, h = open({ t: 'host' }, 'h'), a = open({ t: 'join', name: 'A', token: 'a'.repeat(20) });
  const m = Y.clean({ base: 'walk', roles: ['lead', 'nurse'], ask: { nurse: 'Sum up' } }); room.act(a, { t: 'case', id: 'walk', mine: m }, 1); assert.equal(s.mine, undefined); room.act(h, { t: 'case', id: 'walk', mine: m }, 1); assert.deepEqual(a.got.at(-1).mine, m); assert.equal(room.s.case, 'walk');
  open({ t: 'join', name: 'B', token: 'b'.repeat(20) }); open({ t: 'join', name: 'C', token: 'c'.repeat(20) }); assert.deepEqual(room.s.people.map(p => p.role), ['lead', 'nurse', 'nurse']);
  room.act(h, { t: 'case', id: 'pressure' }, 2); assert.equal(a.got.at(-1).mine, null);
  assert.equal(own([1]), null); assert.equal(own({ name: Array(40).fill('y'.repeat(400)) }), null); assert.deepEqual(own({ a: { b: { c: { d: { e: 1 } } } }, __proto__: { x: 1 }, 'bad key': 1 }), { a: { b: { c: { d: null } } } }); assert.ok(LIMIT.setup < 8000);
});
test('the largest version fits', () => { const w = 'ü'.repeat(500), m = Y.clean({ base: 'pressure', name: w, exam: w, alert: w, hand: w, plan: Array(8).fill({ s: w, to: 'nurse', at: 5 }), ask: Object.fromEntries(Y.ALL.map(r => [r, w])), questions: Array(5).fill(w), points: Array(5).fill(w), off: Object.keys(M.X) }); assert.ok(JSON.stringify({ t: 'case', id: 'pressure', mine: m }).length < LIMIT.setup); assert.deepEqual(own(m), m); });
test('with warfarin and a low INR, the surprises that still make sense can happen', () => {
  const T = play({ base: 'pressure', thin: 'warf', inr: 1.4, plan: [{ id: 'x-asks', at: 9 }] }, [], 60); assert.ok(T.surprises.some(x => x.id === 'x-asks')); const L = M.surprises(T).map(x => x.id); assert.ok(L.includes('x-surg')); for (const x of ['x-pills', 'x-warf', 'x-ctb']) assert.ok(!L.includes(x), x);
  assert.ok(!M.X['x-asks'].fits(play({ base: 'pressure', thin: 'warf', inr: 2.4 }, [], 5).c));
});
