import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const M = createRequire(import.meta.url)('../model.js');

// anatomy covers a sensible area and every tissue appears
const st = M.create();
const count = c => st.t.reduce((a, v) => a + (v === c), 0);
assert.ok(count(2) > 4000, 'cortex');
assert.ok(count(4) > 500 && count(5) > 200 && count(6) > 300, 'deep structures');
const area = st.t.reduce((a, v) => a + (v >= 2), 0) * M.PX ** 2 / 100;
assert.ok(area > 120 && area < 190, 'slice area cm2: ' + area.toFixed(0));
// the slice is a real brain: the gray image and the two maps are the same size, both hemispheres are there
assert.equal(st.gray.length, M.W * M.H); assert.equal(st.t.length, M.W * M.H);
{
  const n = {}; for (const z of st.z) n[z] = (n[z] || 0) + 1;
  for (const code of [1, 2, 3, 4, 5, 11, 12, 13, 14, 15]) assert.ok(n[code] > 800, 'territory ' + code + ' present: ' + n[code]);
  const mca = n[2] + n[3] + n[4], other = n[12] + n[13] + n[14];
  assert.ok(Math.abs(mca - other) / mca < .15, 'the two MCA territories are about the same size');
  assert.ok(Math.abs(mca * st.vox - 240) < 1e-6, 'one MCA territory is scaled to 240 mL');
  console.log('slice', M.W, 'x', M.H, 'px at', M.PX, 'mm; tissue', area.toFixed(0), 'cm2; MCA share of the hemisphere',
    (mca / (n[1] + mca + n[5]) * 100).toFixed(0) + '%');
}

// time to infarction falls as flow falls, and above the threshold tissue holds
assert.equal(M.tInfarct(0.4, 1), Infinity);
assert.ok(M.tInfarct(0.3, 1) > M.tInfarct(0.2, 1));
assert.ok(M.tInfarct(0.02, 1) <= 1, 'near-zero flow infarcts within about an hour');

// good collaterals save cortex; the deep gray dies whatever the collaterals
const run = (coll, hours, map = 95, site = 'm1') => {
  const s = M.create(); M.reset(s, { coll, map, site });
  for (let i = 0; i < hours * 12; i++) M.step(s, 1 / 12);
  return s;
};
const poor = run(1, 6), good = run(3, 6);
assert.ok(good.m.core < poor.m.core * 0.7, `good ${good.m.core.toFixed(0)} vs poor ${poor.m.core.toFixed(0)}`);
assert.ok(good.m.regions.DGR > 0.7 && good.m.regions.DGR > good.m.regions.COR * 4, 'perforator territory infarcts even with good collaterals: ' + good.m.regions.DGR.toFixed(2));
assert.ok(good.m.hir < poor.m.hir, 'HIR tracks collaterals');

// lowering the pressure grows the infarct
const hi = run(2, 4, 110), lo = run(2, 4, 70);
assert.ok(lo.m.core > hi.m.core + 5, `MAP 70 ${lo.m.core.toFixed(0)} vs 110 ${hi.m.core.toFixed(0)}`);

// sparing the perforators: an M2 occlusion leaves the deep gray alone
const m2 = run(1, 6, 95, 'm2i');
assert.equal(m2.m.regions.DGR, 0);
assert.ok(m2.m.core < poor.m.core);

// growth rates land in the published range (roughly 1-20 mL/h)
for (const s of [poor, good, hi, lo]) {
  const r = s.m.core / 6;
  assert.ok(r >= 0 && r < 40, 'growth rate ' + r.toFixed(1));
}
console.log('core mL at 6 h — absent/poor/moderate/good:',
  [0, 1, 2, 3].map(c => run(c, 6).m.core.toFixed(0)).join(' / '));
console.log('MAP 70/95/110 at 4 h, moderate:', [70, 95, 110].map(p => run(2, 4, p).m.core.toFixed(0)).join(' / '));
console.log('HIR poor/good:', poor.m.hir.toFixed(2), good.m.hir.toFixed(2));
console.log('penumbra at 2 h (moderate):', run(2, 2).m.risk.toFixed(0), 'mL');

// regression checks: volumes stay sane, the core never shrinks, reperfusion freezes it
{
  const s = M.create(); M.reset(s, { coll: 2, map: 95, site: 'm1' });
  let last = -1;
  for (let i = 0; i < 48; i++) {
    M.step(s, 1 / 12);
    const m = s.m;
    assert.ok(m.core >= last - 1e-9, 'core never shrinks');
    assert.ok(m.core >= 0 && m.risk >= 0 && m.rcbf30 >= 0, 'volumes nonnegative');
    assert.ok(m.hir >= 0 && m.hir <= 1, 'HIR within 0 to 1: ' + m.hir);
    last = m.core;
  }
  const before = s.m.core;
  s.open = true; M.flow(s);
  for (let i = 0; i < 24; i++) M.step(s, 1 / 12);
  assert.ok(Math.abs(s.m.core - before) < 1e-6, 'reperfusion stops the damage');
  assert.equal(s.m.rcbf30, 0, 'no low-flow tissue once the artery is open');
}

// the same hours in finer steps give the same answer within a few mL
{
  const run = dt => { const s = M.create(); M.reset(s, { coll: 2, map: 95, site: 'm1' }); for (let i = 0; i < 3 / dt; i++) M.step(s, dt); return s.m.core; };
  const a = run(1 / 12), b = run(1 / 60);
  assert.ok(Math.abs(a - b) < 6, `timestep stability: ${a.toFixed(1)} vs ${b.toFixed(1)}`);
}

// a model core of zero can sit beside a large rCBF under 30% volume: the ghost core
{
  const s = M.create(); M.reset(s, { coll: 2, map: 95, site: 'm1' });
  assert.equal(s.m.core, 0);
  assert.ok(s.m.rcbf30 > 80, 'low flow at time zero: ' + s.m.rcbf30.toFixed(0));
  console.log('at time zero — dead:', s.m.core.toFixed(0), 'mL, under rCBF 30%:', s.m.rcbf30.toFixed(0), 'mL');
}

// an ICA terminus run may pass 240 mL, so charts must not assume that ceiling
{
  const s = M.create(); M.reset(s, { coll: 0, map: 95, site: 'ica' });
  for (let i = 0; i < 24; i++) M.step(s, 1 / 12);
  console.log('ICA-T, absent collaterals, 2 h:', s.m.core.toFixed(0), 'mL');
  assert.ok(s.m.core > 240, 'ICA-T can exceed one MCA territory');
}

// the no-clot baseline: nothing dies, nothing is below threshold, at any pressure
{
  for (const map of [70, 95, 130]) {
    const s = M.create(); M.reset(s, { coll: 0, map, site: 'none' });
    for (let i = 0; i < 144; i++) M.step(s, 1 / 12);
    assert.equal(s.m.core, 0, `no occlusion at MAP ${map}: nothing dies`);
    assert.equal(s.m.risk, 0, `no occlusion at MAP ${map}: nothing at risk`);
    assert.equal(s.m.rcbf30, 0, `no occlusion at MAP ${map}: nothing under rCBF 30%`);
  }
  console.log('no-clot baseline at 12 h: 0 mL dead at 70, 95 and 130 mmHg');
}

// mass balance: dead plus at risk plus the rest is the whole slice, and never more
{
  const s = M.create(); M.reset(s, { coll: 1, map: 95, site: 'ica' });
  let total = 0;
  for (let i = 0; i < s.t.length; i++) if (M.TISSUE(s.t[i])) total++;
  const whole = total * s.vox;
  for (let i = 0; i < 48; i++) {
    M.step(s, 1 / 12);
    assert.ok(s.m.core + s.m.risk <= whole + 1e-6, 'dead plus at risk never exceeds the slice');
  }
  console.log('whole slice:', whole.toFixed(0), 'mL; dead + at risk at 4 h:', (s.m.core + s.m.risk).toFixed(0), 'mL');
}

// the slow progressor stays under 30 mL for a day, in a small and in a large territory
{
  const s = run(4, 24);
  assert.ok(s.m.core > 1 && s.m.core < 30, 'exceptional at 24 h: ' + s.m.core.toFixed(1));
  const before = s.m.core, frac = s.m.ratio, n = s.hist.length;
  M.setTerritory(s, 320);
  assert.ok(Math.abs(s.m.core / before - 320 / 240) < 1e-6 && s.m.core < 30, 'volumes scale with the territory');
  assert.ok(Math.abs(s.m.ratio - frac) < 1e-9 && s.hist.length === n && Math.abs(s.hist[n - 1].core - s.m.core) < 1e-6, 'ratio and history stay consistent');
  M.reset(s); assert.equal(s.terr, 320, 'a reset keeps the territory');
  console.log('exceptional at 24 h:', before.toFixed(1), 'mL');
}
// at every hour a better grade never has the bigger infarct
for (const h of [1, 3, 6, 12, 24]) {
  const v = [0, 1, 2, 3, 4].map(c => run(c, h).m.core);
  for (let i = 1; i < 5; i++) assert.ok(v[i] <= v[i - 1] + 1e-6, `order at ${h} h: ${v.map(x => x.toFixed(0))}`);
}
console.log('ok');
