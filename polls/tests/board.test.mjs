import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Board, LIMIT } from '../src/board.js';
import { draw } from '../../assets/board/draw.js';

function make(dice = () => 0) {
  let saved = null, ids = 0; const conns = [], store = { load: () => saved && JSON.parse(saved), save: s => { saved = JSON.stringify(s); }, clear: () => { saved = null; } };
  let room = new Board(store, () => [...conns], dice); room.create('hash', 0);
  const open = (m, h) => { const c = { id: ++ids, who: null, got: [], send: o => c.got.push(structuredClone(o)), close: () => { const i = conns.indexOf(c); if (i >= 0) conns.splice(i, 1); } }, r = room.hello(m, h); if (r.error) return r.error; c.who = r.who; conns.push(c); room.enter(c, 0); c.last = () => c.got.at(-1); c.do = (m, at = 0) => room.act(c, m, at); return c; };
  return { host: () => open({ t: 'host' }, 'hash'), wrong: () => open({ t: 'host' }, 'x'), screen: () => open({ t: 'screen' }), join: k => open({ t: 'join', token: String(k).padEnd(20, 'x') }), conns, get room() { return room; }, sleep: () => { room = new Board(store, () => [...conns], dice); } };
}
/* three teams with one phone each */
const game = (set = {}, dice) => { const r = make(dice), h = r.host(); h.do({ t: 'set', teams: 3, double: false, ...set }); const p = ['a', 'b', 'c'].map(r.join); h.do({ t: 'start', board: ['where', 'ct', 'sah'] }); return [r, h, ...p]; };

test('the first buzz answers, a wrong team pays and is out, and the next one can win', () => {
  const [, h, a, b, c] = game(); h.do({ t: 'open', tile: 2 }); assert.equal(h.last().step, 'read'); a.do({ t: 'buzz', n: 1 }); assert.equal(h.last().step, 'read'); // too early
  h.do({ t: 'buzzers' }); b.do({ t: 'buzz', n: 1 }); a.do({ t: 'buzz', n: 1 }); assert.equal(h.last().by, 1); a.do({ t: 'pick', n: 1, o: 0 }); assert.equal(h.last().pick, null); b.do({ t: 'pick', n: 1, o: 3 }); b.do({ t: 'pick', n: 1, o: 2 }); assert.equal(c.last().pick, 3);
  h.do({ t: 'judge', n: 1, o: 3, ok: false }); assert.deepEqual([h.last().step, h.last().scores, h.last().out, h.last().no], ['buzz', [0, -300, 0], [1], [3]]); b.do({ t: 'buzz', n: 1 }); assert.equal(h.last().step, 'buzz');
  c.do({ t: 'buzz', n: 1 }); c.do({ t: 'pick', n: 1, o: 3 }); assert.equal(h.last().pick, null); c.do({ t: 'pick', n: 1, o: 1 }); h.do({ t: 'judge', n: 1, o: 1, ok: true }); const s = a.last(); assert.deepEqual([s.step, s.scores, s.turn, s.done, s.right], ['answer', [0, -300, 300], 2, { 2: 2 }, 1]);
  h.do({ t: 'back' }); h.do({ t: 'open', tile: 2 }); assert.equal(h.last().step, 'board'); h.do({ t: 'open', tile: 15 }); assert.equal(h.last().step, 'board');
});
test('wrong answers cost nothing when the instructor says so', () => { const [, h, a] = game({ cost: false }); h.do({ t: 'open', tile: 4 }); h.do({ t: 'buzzers' }); a.do({ t: 'buzz', n: 1 }); h.do({ t: 'judge', n: 1, o: null, ok: false }); assert.deepEqual(h.last().scores, [0, 0, 0]); assert.deepEqual(h.last().out, [0]); assert.deepEqual(h.last().no, []); });
test('nobody knows it, or it is skipped', () => {
  const [, h, a] = game(); h.do({ t: 'open', tile: 0 }); h.do({ t: 'answer', right: 2 }); assert.deepEqual([h.last().step, h.last().done], ['answer', { 0: -1 }]); h.do({ t: 'back' });
  h.do({ t: 'open', tile: 1 }); h.do({ t: 'buzzers' }); a.do({ t: 'buzz', n: 2 }); h.do({ t: 'judge', n: 2, o: 0, ok: false }); assert.equal(h.last().scores[0], -200); h.do({ t: 'skip' }); assert.deepEqual([h.last().step, h.last().scores, h.last().done], ['board', [0, 0, 0], { 0: -1, 1: -2 }]);
});
test('undo takes back one step, and an undone answer is not judged again by itself', () => {
  const [, h, a] = game(); h.do({ t: 'open', tile: 0 }); h.do({ t: 'buzzers' }); a.do({ t: 'buzz', n: 1 }); a.do({ t: 'pick', n: 1, o: 1 }); h.do({ t: 'judge', n: 1, o: 1, ok: true }); h.do({ t: 'undo' }); const s = h.last(); assert.deepEqual([s.step, s.by, s.pick, s.scores, s.done, s.back], ['pick', 0, null, [0, 0, 0], {}, false]);
  h.do({ t: 'fix', team: 1, by: 100 }); h.do({ t: 'fix', team: 1, by: 5000 }); assert.equal(h.last().scores[1], 100); h.do({ t: 'undo' }); assert.equal(h.last().scores[1], 0);
});
test('every team answers: nobody sees the others before the answer, and all who are right get the points', () => {
  const [r, h, a, b, c] = game({ mode: 'all' }), x = r.screen(); h.do({ t: 'open', tile: 1 }); a.do({ t: 'pick', n: 1, o: 0 }); a.do({ t: 'pick', n: 1, o: 2 }); b.do({ t: 'pick', n: 1, o: 2 }); c.do({ t: 'pick', n: 1, o: 1 });
  for (const k of [h, x, b]) assert.ok(k.got.every(g => g.picks === undefined)); assert.deepEqual(x.last().ready, [0, 1, 2]); assert.equal(a.last().mine, 2); h.do({ t: 'answer', right: 2 }); assert.deepEqual([h.last().scores, h.last().done, h.last().picks], [[200, 200, 0], { 1: -3 }, { 0: 2, 1: 2, 2: 1 }]); assert.equal(h.last().turn, 1);
});
test('one hidden square counts double, and nobody is told before it opens', () => { const [r, h, a] = game({ double: true }, () => 0); assert.equal(r.room.s.twice, 2); assert.ok(!JSON.stringify([h.last(), a.last()]).includes('"twice":true')); h.do({ t: 'open', tile: 2 }); assert.deepEqual([h.last().twice, h.last().worth], [true, 600]); });
test('the last question: bets are hidden, limited, and won or lost', () => {
  const [, h, a, b, c] = game(); h.do({ t: 'fix', team: 0, by: 800 }); h.do({ t: 'bet' }); assert.equal(a.last().most, 800); assert.equal(b.last().most, 500); a.do({ t: 'bet', n: 1, v: 900 }); assert.equal(a.last().bet, null); a.do({ t: 'bet', n: 1, v: 800 }); b.do({ t: 'bet', n: 1, v: 500 });
  assert.deepEqual(h.last().ready, [0, 1]); assert.ok(!('bets' in h.last())); h.do({ t: 'final' }); a.do({ t: 'pick', n: 1, o: 1 }); c.do({ t: 'pick', n: 1, o: 1 }); assert.deepEqual(h.last().ready, [0]); b.do({ t: 'pick', n: 1, o: 0 }); h.do({ t: 'answer', right: 1 }); assert.deepEqual(h.last().scores, [1600, -500, 0]); assert.deepEqual(h.last().bets, { 0: 800, 1: 500 }); h.do({ t: 'over' }); assert.equal(c.last().step, 'over'); h.do({ t: 'again' }); assert.deepEqual([h.last().step, h.last().scores], ['wait', [0, 0, 0]]);
});
test('it can be played without phones', () => { const r = make(), h = r.host(); h.do({ t: 'set', teams: 2, double: false }); h.do({ t: 'start', board: ['where', 'ct'] }); h.do({ t: 'open', tile: 9 }); h.do({ t: 'give', team: 1 }); h.do({ t: 'judge', n: 1, o: 2, ok: true }); assert.deepEqual(h.last().scores, [0, 500]); });
test('only the instructor leads, and strange messages do nothing', () => {
  const [r, h, a] = game(), x = r.screen(), was = JSON.stringify(r.room.s); assert.equal(r.wrong(), 'key'); for (const k of [a, x]) for (const t of ['set', 'start', 'open', 'answer', 'judge', 'give', 'fix', 'undo', 'over', 'end']) k.do({ t, tile: 0, team: 0, by: 100, right: 0, ok: true, n: 0 }); for (const m of [{ t: 'open', tile: -1 }, { t: 'open', tile: '1' }, { t: 'fix', team: 9, by: 100 }, { t: 'judge', ok: true }, { t: '__proto__' }]) h.do(m); assert.equal(JSON.stringify(r.room.s), was);
  const y = make(), z = y.host(); for (const board of [['a'], ['a', 'a'], ['a', '<b>'], 'ab', Array.from('abcdefg')]) { z.do({ t: 'start', board }); assert.equal(z.last().step, 'wait'); } for (let i = 0; i < LIMIT.screens; i++) y.screen(); assert.equal(y.screen(), 'full');
});
test('it goes on after the server slept, and ends by itself', () => { const [r, h, a] = game(); h.do({ t: 'open', tile: 0 }); r.sleep(); h.do({ t: 'buzzers' }, 1000); a.do({ t: 'buzz', n: 1 }, 2000); assert.equal(h.last().by, 0); assert.ok(r.room.ring(3000) > 0); assert.equal(r.room.ring(2000 + LIMIT.idle), 0); assert.equal(r.conns.length, 0); assert.equal(a.last().t, 'ended'); });
test('every question of the game has one right answer and enough choices', () => { const D = JSON.parse(readFileSync(new URL('../../board/questions.json', import.meta.url))); for (const l of ['students', 'residents']) { assert.equal(D.cats.filter(c => c.level === l).length, 6); assert.equal(D.last[l].length, 3); } for (const c of D.cats) { assert.match(c.id, /^[a-z0-9-]{1,20}$/); assert.equal(c.q.length, 5); } for (const q of [...D.cats.flatMap(c => c.q.flat()), ...Object.values(D.last).flat()]) { assert.ok(q.id && q.o.length > 2 && q.o.length < 10 && q.o[q.a] && q.e, q.id); assert.ok(D.sims[q.sim || q.id.split('/')[0]] || q.id.startsWith('class/'), q.id); } });
test('a team names itself before the start, and the instructor can change a name at any time', () => {
  const r = make(), h = r.host(), a = r.join('a'), b = r.join('b'); a.do({ t: 'name', team: 0, name: '  Clot\n busters  with a long name ' }); assert.equal(h.last().names[0], 'Clot busters wit'); assert.equal(b.last().names[0], 'Clot busters wit');
  b.do({ t: 'name', team: 0, name: 'x' }); assert.equal(h.last().names[0], 'Clot busters wit'); a.do({ t: 'name', team: 0, name: 'Aces' }); b.do({ t: 'name', team: 1, name: 'aces' }); assert.deepEqual(h.last().names, ['Aces', 'aces 2', '', '']);
  h.do({ t: 'start', board: ['where', 'ct'] }); a.do({ t: 'name', team: 0, name: 'Late' }); assert.equal(h.last().names[0], 'Aces'); h.do({ t: 'name', team: 1, name: '' }); assert.deepEqual(a.last().names, ['Aces', '', '', '']); h.do({ t: 'name', team: 9, name: 'x' });
  h.do({ t: 'over' }); h.do({ t: 'again' }); r.sleep(); r.room.s.names.length = 0; assert.equal(r.host().last().names.length, 4);
});
test('every screen gets the same draw of questions, and a bad draw is dropped', () => {
  const r = make(), h = r.host(), a = r.join('a'), draw = Array.from({ length: 10 }, (_, i) => i % 3); h.do({ t: 'start', board: ['where', 'ct'], draw, final: 2 });
  assert.deepEqual(a.last().draw, draw); assert.equal(r.screen().last().final, 2); r.sleep(); h.do({ t: 'open', tile: 1 }); h.do({ t: 'undo' }); assert.deepEqual(h.last().draw, draw);
  for (const bad of [undefined, [1, 2], Array(10).fill('1'), Array(10).fill(10), Array(10).fill(-1), { length: 10 }]) { const y = make(), z = y.host(); z.do({ t: 'start', board: ['where', 'ct'], draw: bad, final: 'x' }); assert.equal(z.last().step, 'board'); assert.deepEqual(z.last().draw, []); assert.equal(z.last().final, 0); }
  h.do({ t: 'over' }); h.do({ t: 'again' }); assert.deepEqual(h.last().draw, []);
});
test('the next games have other questions, and no game has one patient twice', () => {
  const D = JSON.parse(readFileSync(new URL('../../board/questions.json', import.meta.url)));
  for (const l of ['students', 'residents']) { const P = D.cats.filter(c => c.level === l), seen = {}; let all = 0, again = 0;
    for (let k = 0; k < 3; k++) { const r = draw(P, D.last[l], seen), L = [...r.draw.map((v, i) => P[Math.floor(i / 5)].q[i % 5][v]), D.last[l][r.last]], w = L.map(q => q.w).filter(Boolean); assert.equal(L.length, 31); assert.equal(new Set(w).size, w.length); for (const q of L) { all++; if (seen[q.id]) again++; seen[q.id] = (seen[q.id] || 0) + 1; } }
    assert.ok(again < all / 5, `${l}: ${again} of ${all} came again in three games`); console.log(l, again, all); }
});
