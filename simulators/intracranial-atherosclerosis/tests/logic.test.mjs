import test from 'node:test'; import assert from 'node:assert/strict';
import { SITES, START, TASKS, branches, check, cover, footAt, growth, lumenAt, outcome, turn, wallOf } from '../logic.js';
import { section, planar } from '../../../lib/artery3d.mjs';
const q = o => ({ ...START, ...o });
test('a ventral basilar plaque closes nothing, a dorsal one closes paramedian branches', () => {
  assert.equal(outcome(q({ angle: 180 })).shut.length, 0);
  const o = outcome(q({ angle: 0, arc: 'narrow' })); assert.ok(o.shut.length && o.shut.every(b => b.kind === 'paramedian')); assert.equal(new Set(o.shut.map(b => b.side)).size, 2);
});
test('rotating slightly to one side gives a one-sided infarct', () => { const o = outcome(q({ angle: -30, arc: 'narrow' })); assert.ok(o.shut.length && o.shut.every(b => b.side === 'right')); });
test('sides mirror', () => { for (const a of [20, 50, 90]) assert.deepEqual(outcome(q({ angle: a })).shut.map(b => b.kind + b.level), outcome(q({ angle: -a })).shut.map(b => b.kind + b.level)); });
test('a plaque can cover mouths with a normal angiogram', () => { const o = outcome(q({ site: 'mca', angle: 25, pos: 10, narrow: 0 })); assert.ok(o.shut.length); assert.equal(o.angiogram, 'normal'); });
test('an inferior M1 plaque spares the lenticulostriates', () => assert.equal(outcome(q({ site: 'mca', angle: 195, pos: 10 })).shut.length, 0));
test('tearing the surface adds emboli and closes covered mouths', () => {
  const a = outcome(q({ angle: -30, arc: 'narrow' })), b = outcome(q({ angle: -30, arc: 'narrow', torn: true }));
  assert.ok(!a.emboli && b.emboli && b.shut.length > a.shut.length && a.risk.length && !b.risk.length);
});
test('low flow needs a severe stenosis and weak collaterals', () => { for (const [n, w, r] of [[80, true, true], [80, false, false], [60, true, false], [70, true, true]]) assert.equal(outcome(q({ narrow: n, weak: w })).low, r); });
test('the narrowest width equals the narrowing, and the lumen stays inside the wall', () => {
  for (const arc of ['narrow', 'side', 'round']) for (const n of [0, 30, 50, 70, 90]) {
    const p = q({ arc, narrow: n, angle: 0 }), A = lumenAt(p, p.pos, 0), B = lumenAt(p, p.pos, 180);
    assert.ok(Math.abs((A[0] - B[0]) / 2 - (1 - n / 100)) < 1e-9, `${arc} ${n}`);
    for (let a = 0; a < 360; a += 5) { const l = lumenAt(p, p.pos, a); assert.ok(Math.hypot(...l) <= footAt(p, p.pos, a) + 1e-9); }
    assert.ok(section((t, r) => lumenAt(p, p.pos, r * 180 / Math.PI), 0).area > 0);
  }
});
test('the narrowing seen from outside equals the slider, for every plaque', () => {
  for (const arc of ['narrow', 'side', 'round']) for (const len of [4, 7, 12, 20]) for (let n = 0; n <= 90; n += 5) for (const angle of [0, 37, -120]) {
    const p = q({ arc, len, narrow: n, angle }), P = Array.from({ length: 720 }, (_, i) => lumenAt(p, p.pos, i / 2)), seen = Array.from({ length: 180 }, (_, i) => { const t = i * Math.PI / 180, w = P.map(([x, y]) => x * Math.cos(t) + y * Math.sin(t)); return 100 * (1 - (Math.max(...w) - Math.min(...w)) / 2); });
    assert.ok(Math.abs(Math.max(...seen) - n) < .5, `${arc} ${len} mm ${n}%: ${Math.max(...seen)}`); assert.ok(Math.abs(seen[(angle + 360) % 180] - n) < .5);
    for (let a = 0; a < 360; a += 2) if (Math.hypot(...lumenAt(p, p.pos, a)) < 1 - 1e-6) assert.ok(cover(p, p.pos, a) > 0, 'the channel is narrow only where there is plaque');
  }
});
test('a mouth with plaque in front of it is never called open', () => {
  for (const site of ['basilar', 'mca']) for (const arc of ['narrow', 'side', 'round']) for (const narrow of [30, 60, 90]) for (let angle = -180; angle < 180; angle += 15) {
    const p = q({ site, arc, narrow, angle, pos: 10 }), o = outcome(p); for (const b of o.list) if (o.st[b.id] === 'open') { const a = b.a * Math.PI / 180, m = [Math.cos(a), Math.sin(a)], near = Math.min(...Array.from({ length: 360 }, (_, i) => { const l = lumenAt(p, b.s, i); return Math.hypot(l[0] - m[0], l[1] - m[1]); })); assert.ok(near < .3, `${site} ${arc} ${narrow} ${angle} ${b.id} ${near}`); }
  }
});
test('a plaque makes the artery larger outside before it closes the channel', () => {
  const none = growth(q({ where: 'deep' })); assert.ok(Math.abs(none.whole - 1) < 1e-9 && Math.abs(none.channel - 1) < 1e-9);
  for (const arc of ['narrow', 'side', 'round']) { const g = n => growth(q({ arc, narrow: n })); assert.ok(g(0).whole > 1.1 && Math.abs(g(0).channel - 1) < 1e-9, arc); for (let n = 5; n <= 90; n += 5) assert.ok(g(n).channel < g(n - 5).channel && g(n).whole >= g(0).whole - 1e-9, `${arc} ${n}`); }
  assert.ok(Math.abs(growth(q({ arc: 'round', narrow: 50 })).channel - .25) < 1e-6);
});
test('deep disease gives one lacune and no parent plaque', () => { const o = outcome(q({ where: 'deep', angle: 20, pos: 15 })); assert.equal(o.deep.length, 1); assert.equal(o.shut.length, 0); assert.equal(cover(q({ where: 'deep' }), 15, 0), 0); });
test('walls are named in order', () => { assert.deepEqual([0, 90, 180, 270].map(a => wallOf('basilar', a)), SITES.basilar.walls); assert.equal(wallOf('basilar', -90), 'right lateral'); assert.equal(turn(270), -90); });
test('another person keeps the same branches', () => { for (const s of ['basilar', 'mca']) for (let v = 1; v < 6; v++) { const b = branches(s, v); assert.deepEqual(b.map(x => x.id), SITES[s].branches.map(x => x.id)); assert.ok(b.every(x => x.s > 0 && x.s < SITES[s].length)); } });
test('the shown answer for the tall infarct closes one branch', () => { const t = TASKS.find(t => t.id === 'place-tall'); assert.equal(outcome(q({ site: t.site, ...t.start, ...t.show })).shut.length, 1); });
for (const t of TASKS) test('task ' + t.id, () => {
  const base = q({ site: t.site, ...t.start }); assert.equal(check(t, base).ok, false, 'not solved at the start');
  const r = check(t, { ...base, ...t.show }); assert.deepEqual(r.miss, []);
});
test('planar', () => assert.deepEqual(planar([1, 2], 0), [1, 2]));
