import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Group, LIMIT } from '../src/group.js';
import { unpack, near, grade, right, count, empty } from '../../assets/group/score.js';
import { CASES } from '../../simulators/spot-the-error/cases.js';

function make(now = 0) {
  let saved = null, ids = 0; const conns = [], store = { load: () => saved && JSON.parse(saved), save: s => { saved = JSON.stringify(s); }, clear: () => { saved = null; } };
  let room = new Group(store, () => [...conns]); room.create('hash', now);
  const open = (m, h) => { const c = { id: ++ids, who: null, got: [], send: o => c.got.push(structuredClone(o)), close: () => { const i = conns.indexOf(c); if (i >= 0) conns.splice(i, 1); } }, r = room.hello(m, h); if (r.error) return r.error; c.who = r.who; conns.push(c); room.enter(c, now); c.last = () => c.got.at(-1); c.do = (m, at = 0) => room.act(c, m, at); return c; };
  return { host: () => open({ t: 'host' }, 'hash'), wrong: () => open({ t: 'host' }, 'x'), join: k => open({ t: 'join', token: String(k).padEnd(20, 'x') }), conns, get room() { return room; }, get saved() { return saved; }, sleep: () => { room = new Group(store, () => [...conns]); } };
}
const class_ = (kind, n, teams = 3) => { const r = make(), h = r.host(); h.do({ t: 'set', kind, teams }); return [r, h, ...Array.from({ length: n }, (_, i) => r.join('p' + i))]; };

test('phones are dealt to the smallest team, and can change while they wait', () => {
  const [r, h, a, b, c, d] = class_('place', 4); assert.deepEqual(r.room.s.people.map(p => p.team), [0, 1, 2, 0]); a.do({ t: 'team', team: 1 }); assert.deepEqual(h.last().sizes, [1, 2, 1]); assert.equal(a.last().team, 1);
  h.do({ t: 'set', teams: 2 }); assert.deepEqual(h.last().sizes, [2, 2]); a.do({ t: 'team', team: 5 }); a.do({ t: 'team', team: -1 }); assert.ok(r.room.s.people.every(p => p.team < 2)); h.do({ t: 'ask', q: 'mcsL', n: 0 }); const t = a.last().team; a.do({ t: 'team', team: 1 - t }); assert.equal(r.room.s.people[0].team, t);
});
test('a team shares one mark, and nobody else sees it before it is shown', () => {
  const [, h, a, b, c, d] = class_('place', 4); h.do({ t: 'ask', q: 'mcsL', n: 0 }, 1000); a.do({ t: 'mark', n: 1, at: [-40.123, 1, 25] }, 3000);
  assert.deepEqual(d.last().mine, [{ at: [-40.1, 1, 25] }]); assert.deepEqual(b.last().mine, [null]); assert.deepEqual(h.last().ready, { 0: -1 }); assert.ok(![h, b, c].some(x => JSON.stringify(x.got).includes('40.1')));
  d.do({ t: 'lock', n: 1, on: true }, 5000); assert.deepEqual(h.last().ready, { 0: 4000 }); a.do({ t: 'mark', n: 1, at: [1, 1, 1] }, 6000); assert.deepEqual(a.last().mine[0].at, [-40.1, 1, 25]); b.do({ t: 'lock', n: 1, on: true }); assert.deepEqual(h.last().ready, { 0: 4000 });
  h.do({ t: 'marks' }); assert.deepEqual(b.last().rounds[0].marks, { 0: { at: [-40.1, 1, 25], lock: 4000 } }); b.do({ t: 'mark', n: 1, at: [1, 1, 1] }); assert.deepEqual(b.last().mine, [null]);
});
test('a scan: one tap for each phone, which can be changed, and a phone never gets the taps of others', () => {
  const [, h, a, b] = class_('scan', 2); h.do({ t: 'ask', q: 'ct-k', n: 0 }); a.do({ t: 'mark', n: 1, at: [20, 30] }); a.do({ t: 'mark', n: 1, at: [21, 31] }); b.do({ t: 'mark', n: 1, at: 'none' }); assert.equal(h.last().ready, 2); assert.deepEqual(h.last().rounds[0].marks, {});
  h.do({ t: 'answer' }); assert.deepEqual(h.last().rounds[0].marks, { 1: { at: [21, 31] }, 2: { at: 'none' } }); assert.equal(b.last().rounds, undefined); assert.ok(!JSON.stringify(b.got).includes('[21,31]')); assert.deepEqual(b.last().mine, [{ at: 'none' }]);
});
test('only the instructor leads, and only in order', () => {
  const [r, h, a] = class_('scan', 1); assert.equal(r.wrong(), 'key'); for (const t of ['set', 'ask', 'marks', 'answer', 'over', 'end']) a.do({ t, q: 'x', n: 0, kind: 'place' }); assert.equal(r.room.s.step, 'wait');
  h.do({ t: 'marks' }); h.do({ t: 'answer' }); assert.equal(r.room.s.step, 'wait'); h.do({ t: 'ask', q: 'a', n: 0 }); h.do({ t: 'ask', q: 'a', n: 0 }); h.do({ t: 'ask', q: 'b', n: 1 }); assert.equal(r.room.s.rounds.length, 1); h.do({ t: 'answer' }); h.do({ t: 'ask', q: 'b', n: 0 }); assert.equal(r.room.s.step, 'answer', 'a second press on Next does nothing'); h.do({ t: 'ask', q: 'b', n: 1 }); a.do({ t: 'mark', n: 1, at: [1, 1] }); assert.deepEqual(r.room.round.marks, {}, 'a late tap for the scan before');
  h.do({ t: 'answer' }); h.do({ t: 'over' }); assert.equal(a.last().step, 'over'); h.do({ t: 'again' }); assert.equal(a.last().n, 0);
});
test('nothing but numbers gets in', () => {
  const [r, h, a] = class_('scan', 1); h.do({ t: 'ask', q: 'John Smith', n: 0 }); assert.equal(r.room.s.step, 'wait'); h.do({ t: 'ask', q: 'a', n: 0 });
  for (const at of ['John', ['a', 1], [1], [1, 2, 3], [NaN, 1], [-1, 5], [101, 5], null, {}, [{}, 1]]) a.do({ t: 'mark', n: 1, at }); assert.deepEqual(r.room.round.marks, {}); a.do({ t: 'lock', n: 1, on: true }); assert.deepEqual(r.room.round.marks, {});
});
test('a document: three different lines for each phone, and nothing else', () => {
  const [r, h, a, b] = class_('text', 2); assert.equal(h.last().kind, 'text'); h.do({ t: 'ask', q: 'woke-up', n: 0 });
  for (const at of ['none', 'John', [1, 2], [1, 1, 2], [1, 2, 3, 4], [1, 2, 'x'], [1, 2, 2.5], [-1, 2, 3], [1, 2, 40], null, {}]) a.do({ t: 'mark', n: 1, at }); assert.deepEqual(r.room.round.marks, {});
  a.do({ t: 'mark', n: 1, at: [1, 5, 7] }); a.do({ t: 'mark', n: 1, at: [1, 5, 8] }); assert.equal(h.last().ready, 1); assert.deepEqual(h.last().rounds[0].marks, {}); assert.ok(!JSON.stringify(b.got).includes('[1,5,8]'));
  h.do({ t: 'marks' }); assert.deepEqual(h.last().rounds[0].marks, { 1: { at: [1, 5, 8] } }); assert.deepEqual(a.last().mine, [{ at: [1, 5, 8] }]); assert.equal(b.last().rounds, undefined);
});
test('a phone comes back to its place, the server can sleep, and no secret is sent', () => {
  const [r, h, a, b] = class_('place', 2); h.do({ t: 'ask', q: 'a', n: 0 }); b.do({ t: 'mark', n: 1, at: [1, 2, 3] }); b.close(); r.room.left(); r.sleep(); const c = r.join('p1'); assert.equal(c.who.i, 2); assert.deepEqual(c.last().mine, [{ at: [1, 2, 3] }]);
  const again = r.join('p1'); assert.deepEqual(c.last(), { t: 'error', error: 'moved' }); assert.ok(again.last()); assert.ok(![a, h, again].some(x => /xxxx|hash/.test(JSON.stringify(x.got))));
});
test('it ends when the instructor says so, after a quiet hour, and at the latest after five', () => {
  let [r, h, a] = class_('scan', 1); assert.equal(h.do({ t: 'end' }), 'end'); assert.equal(a.last().t, 'ended'); assert.equal(r.saved, null); assert.equal(r.join('b'), 'gone');
  [r, h, a] = class_('scan', 1); h.do({ t: 'ask', q: 'a', n: 0 }, 600e3); assert.equal(r.room.ring(LIMIT.idle), 600e3 + LIMIT.idle); assert.equal(r.room.ring(600e3 + LIMIT.idle), 0); assert.equal(r.saved, null);
});
test('a full class and many rounds stay small enough to store', () => {
  const [r, h] = class_('scan', LIMIT.people); assert.equal(r.join('more'), 'full'); const L = r.conns.filter(c => c.who.role === 'person');
  for (let n = 0; n < LIMIT.rounds + 1; n++) { h.do({ t: 'ask', q: 'a' + n, n }); if (n < 2) for (const c of L) c.do({ t: 'mark', n: n + 1, at: [12.3, 45.6] }); h.do({ t: 'answer' }); } assert.equal(r.room.s.rounds.length, LIMIT.rounds); assert.ok(r.saved.length / 2 * LIMIT.rounds < 2e6);
});

/* ---------- the answers ---------- */
const read = f => JSON.parse(fs.readFileSync(new URL('../../group/' + f, import.meta.url))), D = read('place.json'), S = read('scans.json');
test('Localize it: the middle of each infarct is right, the mirror place is not', async () => {
  assert.equal(D.cases.length, 11); for (const c of D.cases) {
    const g = await unpack(c.grid); assert.equal(near(D.grid, g, c.mid), 4, c.id); assert.ok(near(D.grid, g, [-c.mid[0] + (Math.abs(c.mid[0]) < 8 ? (c.side === 'L' ? 6 : -6) : 0), c.mid[1], c.mid[2]]) <= 1, c.id); assert.ok(c.area[c.k].length && c.signs.length && c.artery && c.what); assert.equal(near(D.grid, g, [0, 0, 190]), 0);
    // the infarct can be hit on a slice that the phone shows
    assert.ok(D.z.some(z => near(D.grid, g, [c.mid[0], c.mid[1], z]) === 4), c.id);
  }
});
test('Localize it: points, and one more for the first team in the infarct', async () => {
  const c = D.cases[0], g = await unpack(c.grid), m = (at, lock) => ({ at, ...(lock ? { lock } : {}) }), G = grade(D.grid, g, { 0: m(c.mid, 9000), 1: m(c.mid, 4000), 2: m([-c.mid[0], c.mid[1], c.mid[2]], 1000), 3: m(c.mid) }); assert.deepEqual(G.map(x => [x.team, x.points]), [[1, 4], [0, 3], [3, 3], [2, 0]]);
});
test('Scans: the answer is right and "nothing" is right only where there is nothing', () => {
  assert.equal(S.length, 19); assert.deepEqual(S.filter(empty).map(s => s.id), ['ct-p', 'mra-151']);
  for (const s of S) { assert.equal(right(s, 'none'), empty(s), s.id); assert.ok(!right(s, [1, 1]), s.id); assert.ok(s.say && s.w && s.h && fs.existsSync(new URL(`../../group/pics/${s.pic}.webp`, import.meta.url)), s.id); if (s.spot) assert.ok(right(s, [s.spot.x, s.spot.y]), s.id); if (s.area?.length) { const P = s.area[0], x = P.map(p => p[0]), y = P.map(p => p[1]); assert.ok(right(s, [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...y) + Math.max(...y)) / 2]), s.id); assert.ok(right(s, P[0]), s.id); } }
  assert.deepEqual(count(S[0], { 1: { at: 'none' }, 2: { at: [1, 1] }, 3: { at: S[0].area[0][0] } }), { all: 3, right: 1, none: 1 });
});
test('every set in class uses patients, scans and documents that exist', () => { const p = fs.readFileSync(new URL('../../assets/group/page.js', import.meta.url), 'utf8').match(/const SETS = \{([\s\S]*?)\n\};/)[1].split('\n  text:'), ids = [...p[0].matchAll(/'([a-z0-9]+-[a-z0-9]+|[a-z]+[LR])'/g)].map(m => m[1]); assert.ok(ids.length === 20, String(ids.length)); for (const i of ids) assert.ok(D.cases.some(c => c.id === i) || S.some(s => s.id === i), i); const docs = [...p[1].matchAll(/'([a-z-]+)'/g)].map(m => m[1]); assert.ok(docs.length === 7, String(docs.length)); for (const i of docs) assert.ok(CASES.some(c => c.id === i), i); });
