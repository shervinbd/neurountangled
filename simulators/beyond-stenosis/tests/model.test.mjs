import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { T, Y0, HEALTHY, PLAQUE, PRESETS, tissue, blood, clot, channel, narrowing, thickness, flow, sources, canShed, tests } from '../model.js';
import { REFS, LESSONS, EVIDENCE, FOREST, REAL, CASES, GRADES } from '../content.js';
import { FILMS } from '../films.js';
const at = f => new URL('../' + f, import.meta.url), count = (s, t) => { let n = 0; for (let y = 2; y < 24; y += .25) for (let x = -2; x < 16; x += .25) n += tissue(s, x, y, 0) === t; return n; };
const area = (s, y) => { let n = 0; for (let x = -1; x < 16; x += .05) for (let z = -6; z < 6; z += .05) n += blood(s, x, y, z) < 0 && x > 0; return n * .0025; };
test('the slider is the narrowing that gets measured, whatever else changes', () => { for (const narrow of [0, 30, 50, 70, 90]) for (const o of [{}, { out: 4 }, { bleed: true, core: 2, cap: 1 }, { ulcer: true }, { calc: 2 }]) assert(Math.abs(narrowing({ ...PLAQUE, narrow, ...o }) - narrow) <= 1, `${narrow} ${JSON.stringify(o)}`); });
test('the drawn channel has that width too', () => { for (const narrow of [30, 60]) { const s = { ...PLAQUE, narrow, core: 2, cap: 0 }; const r = channel(s, Y0).r; assert(Math.abs(area(s, Y0) - Math.PI * r * r) < .25); } });
test('what is in the plaque never changes the channel', () => { const a = area(PLAQUE, 11); for (const o of [{ bleed: true }, { core: 2 }, { calc: 1 }, { calc: 2 }, { out: 4 }]) assert(Math.abs(area({ ...PLAQUE, ...o }, 11) - a) < .15, JSON.stringify(o)); });
test('each feature shows up, and only when it is on', () => {
  for (const [o, t] of [[{ bleed: true }, T.BLEED], [{ core: 2 }, T.LIPID], [{ calc: 1 }, T.CALC], [{ calc: 2 }, T.CALC], [{ clot: 1 }, T.CLOT], [{ clot: 2 }, T.CLOT]]) for (const narrow of [0, 30, 85]) assert(count({ ...PLAQUE, narrow, ...o }, t) > 2, JSON.stringify([o, narrow]));
  for (const t of [T.BLEED, T.LIPID, T.CALC, T.CLOT]) { assert.equal(count(PLAQUE, t), 0); assert.equal(count(HEALTHY, t), 0); }
  const web = { ...HEALTHY, kind: 'web' }; assert(count(web, T.FIBER) > 5); assert.equal(narrowing(web), 0);
});
test('a torn cap opens the core to the blood, a thick one covers it', () => { const open = s => { let n = 0; for (let y = 4; y < 20; y += .1) for (let x = 0; x < 14; x += .1) if (tissue(s, x, y, 0) === T.LIPID && [[.15, 0], [-.15, 0], [0, .15], [0, -.15]].some(([a, b]) => tissue(s, x + a, y + b, 0) === T.BLOOD)) n++; return n; }; for (const narrow of [10, 30, 70]) { assert(open({ ...PLAQUE, narrow, core: 2, cap: 2 }) > 0, narrow); assert.equal(open({ ...PLAQUE, narrow, core: 2, cap: 0 }), 0, narrow); assert.equal(open({ ...PLAQUE, narrow, core: 2, cap: 1 }), 0, narrow); } });
test('outward growth thickens the plaque and leaves the channel alone', () => { assert(thickness({ ...PLAQUE, out: 3 }) > thickness(PLAQUE) + 2.9); });
test('a floating clot is ringed by blood', () => { const s = PRESETS[7].s, y = 20, c = channel(s, y); assert(clot(s, c.x, y, 0) < 0); for (let a = 0; a < 6.28; a += .5) assert.equal(tissue(s, c.x + (c.r - .25) * Math.cos(a), y, (c.r - .25) * Math.sin(a)), T.BLOOD); });
test('flow: safe when mild, falls only when tight with poor help, and pressure never rises with stenosis', () => {
  for (const narrow of [0, 30, 50]) for (const backup of [true, false]) assert.equal(flow({ ...PLAQUE, narrow, backup }).state, 0); assert.equal(flow({ ...PLAQUE, narrow: 85, backup: false }).state, 2); assert(flow({ ...PLAQUE, narrow: 85, backup: true }).brain === 100);
  for (const backup of [true, false]) for (const bp of [95, 65]) { let p = 999; for (let n = 0; n <= 90; n += 5) { const q = flow({ ...PLAQUE, narrow: n, backup, bp }).pressure; assert(q <= p && q > 0); p = q; } }
});
test('what the plaque is made of does not change flow', () => { const a = flow(PLAQUE); for (const o of [{ bleed: true, cap: 2, core: 2 }, { out: 4 }, { calc: 2 }]) assert.deepEqual(flow({ ...PLAQUE, ...o }), a); });
test('clot sources', () => { assert.equal(sources(PLAQUE).length, 0); assert(!canShed({ ...PLAQUE, bleed: true })); assert(canShed({ ...PLAQUE, core: 1, cap: 2 })); assert(canShed({ ...HEALTHY, kind: 'web' })); assert(!/bright\./.test(tests(PLAQUE).mri)); assert(/bright/.test(tests({ ...PLAQUE, bleed: true }).mri)); });
test('lessons, evidence and cases use known sources and files', () => {
  const ok = r => (r || []).every(k => REFS[k]); for (const l of LESSONS) { assert(ok(l.ref), l.t); for (const p of l.fig.pics || []) assert(fs.existsSync(at(`real/${p.file}.webp`)), p.file); for (const [k] of l.fig.dwi || []) assert(fs.existsSync(at(`scans/${k}-d.webp`))); }
  for (const e of EVIDENCE) assert(ok(e.ref) && e.ref.length && GRADES[e.g], e.t); for (const f of Object.values(FOREST)) for (const [t, s, m, lo, hi] of f.rows) { assert(lo < m && m < hi, t); assert(Object.values(REFS).some(r => r[0] === s), s); }
  for (const r of REAL) assert(fs.existsSync(at(`plaques/${r.id}.bin`)));
  assert.equal(new Set(CASES.map(c => c.id)).size, 12); const place = [0, 0, 0, 0];
  for (const c of CASES) { assert(ok(c.ref) && c.ref.length, c.id); assert(c.wall ? fs.existsSync(at(`scans/${c.dwi}-d.webp`)) : c.pics.every(p => fs.existsSync(at(`real/${p}.webp`))), c.id); for (const q of c.qs) { assert.equal(q.o.filter(o => o[1]).length, 1, q.q); assert(q.why); place[q.o.findIndex(o => o[1])]++; } }
  assert(Math.max(...place) < 24, String(place));
});
test('the low-flow answers agree with the flow sum', () => { for (const [id, st] of [['tight', 2], ['two-routes', 2], ['same-number', 0], ['pit', 0], ['wrong-side', 0]]) assert.equal(flow(CASES.find(c => c.id === id).wall).state, st, id); assert(thickness(CASES.find(c => c.id === 'normal-angio').wall) > 5); });
test('a torn surface with nothing under it does not claim a core', () => { assert(!sources({ ...PLAQUE, cap: 2 }).some(x => /core/.test(x[1]))); assert(sources({ ...PLAQUE, cap: 2, core: 1 }).some(x => /core/.test(x[1]))); });
test('the animations keep to what their captions say', () => {
  for (const [id, f] of Object.entries(FILMS)) { assert(f.say[0][0] === 0 && f.say.every((x, i) => !i || x[0] > f.say[i - 1][0]), id); for (let t = 0; t <= 1; t += .05) f.read?.(f.state(t), t).forEach(r => assert(!/NaN|undefined/.test(r.join())), id); }
  for (const id of ['grow', 'bleed', 'tear', 'pit']) { const n = [0, .25, .5, .75, 1].map(t => narrowing(FILMS[id].state(t))); assert.equal(new Set(n).size, 1, id); assert.equal(n[0], id === 'grow' ? 0 : 30); }
  const { state } = FILMS.grow; assert(thickness(state(0)) < .1 && thickness(state(1)) > 5);
  const low = t => flow(FILMS.low.state(t)); assert.equal(low(0).state, 0); assert.equal(low(.55).state, 1); assert.equal(low(1).state, 2);
  assert.equal(flow(FILMS.clots.state(0)).state, 0); for (const l of [...LESSONS.flatMap(x => x.fig.film || []), ...CASES.map(c => c.film).filter(Boolean)]) assert(FILMS[l], l);
});
test('half-way bleeding fills part of the core and full bleeding matches the lab', () => {
  const s = { ...PLAQUE, core: 1, cap: 1, bleed: true }, count = q => { let n = 0; for (let y = 4; y < 20; y += .25) for (let x = 0; x < 14; x += .25) if (tissue(q, x, y, 0) === T.BLEED) n++; return n; }; const half = count({ ...s, leak: .5 }), full = count(s); assert(half > 0 && half < full); assert.equal(count({ ...s, leak: 1 }), full); assert.equal(count({ ...s, leak: 0 }), 0);
});
