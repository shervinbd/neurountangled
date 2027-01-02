/* Checks assets/transfer.js: progress survives the trip to an empty device, two devices combine without losing anything, and a made-up link cannot save anything unexpected. */
import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
const R = new URL('../', import.meta.url), { KEYS, simOf, collect, whole, pieces, decode, encode, merge } = await import(new URL('assets/transfer.js', R));
const store = (o = {}) => { const m = new Map(Object.entries(o).map(([k, v]) => [k, JSON.stringify(v)])); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), all: () => Object.fromEntries([...m].map(([k, v]) => [k, JSON.parse(v)])) }; };
const add = async (code, s) => { const m = merge(await decode(code), s); for (const [k, v] of Object.entries(m.save)) s.setItem(k, JSON.stringify(v)); return m; };
const T = Math.floor((Date.now() - 864e5) / 6e4) * 6e4, C = JSON.parse(readFileSync(new URL('teach/cases.json', R))), sims = {}, S = JSON.parse(readFileSync(new URL('simulators.json', R))).simulators;
for (const s of S) sims[s.slug] = { last: T, items: Object.fromEntries((C[s.slug].cases?.map(c => c[0]) || Array.from({ length: s.track.total }, (_, i) => `case ${i + 1}`)).map((id, i) => [id, [[1, .67, null, 0][i % 4], T - i * 6e4]])) };
const FULL = {
  'neurountangled-progress': { sims, skills: { 'ct-early': { 'stroke-ct/j': [0, T, ['stroke-ct/k']], 'stroke-ct/k': [1, T] } } }, 'neurountangled-visits': { nihss: T, 'path basics': T - 6e4 },
  'neurountangled-review': { v: 1, q: { 'nihss/q1': [1, '2026-12-29', T], 'tia/q2': [9, '', T] }, today: { d: '2026-12-27', at: T, ids: ['nihss/q1', 'tia/q2'], a: [2, null] } },
  'neurountangled-saved': { nihss: T, 'tia/open/words': T - 6e4, 'tia/go/lesson-low-flow-for-a-short-time-the-tissue-can-stop-working-and-still-live': T },
  'neurountangled-badges': { log: [['hemorrhage-ct/c1', T - 6e6, 0], ...Array.from({ length: 30 }, (_, i) => ['eye-movements/e' + i, T - 6e4 * (40 - i), i % 2]), ['hemorrhage-ct/c2', T, 1]], got: { mri: T } },
  'thrombectomy-sim-1': { name: { s41: 3 }, find: { x: 2 }, grade: { r: 'unsure' } }, 'coma-exam-v2': { rose: { notes: {}, answer: 'pons', safe: { neck: 1 } } }, 'nihss-seen': ['a', 'b'], 'one-patient-1': { best: 81 },
  'code-stroke-1': { mild: '7 of 9', doac: 'unsafe' }, 'stroke-ct-scores-4': { j: '9/12' }, 'hemorrhage-ct-done': { c1: '7/9, danger missed' }, 'sah-course-1': { c1: '5 of 8 steps' }, 'secondary-prevention-clinic': { mca: [4, 5, 0] }, 'cvgl-ans-2026-12e': { 0: [[0], [1, 0]] }, 'stroke-cause-scores-2': { af: 9, '!af': 0 }, 'endocarditis-lessons': { 0: 1, 3: 1 }
};
const same = (a, b) => assert.deepEqual(a.all(), b.all());
{ const a = store(FULL), b = store(), m = await add(await whole(a), b); same(b, a); assert.equal(m.cases, m.fresh); assert.deepEqual((await add(await whole(a), b)).save, {}); } // everything arrives, and a second time changes nothing
{ const a = store(FULL), b = store(), L = await pieces(a, 1100); assert(L.length > 1 && L.every(c => c.length <= 1100)); for (const c of L.reverse()) await add(c, b); assert.deepEqual(b.all(), a.all()); } // in several codes, in any order
{ const a = store(FULL), t = await whole(a), b = store(); await add(`Here it is:\n https://neurountangled.com/progress/#add=${t.replace(/(.{70})/g, '$1\r\n')}\n\nSent from my phone`, b); same(b, a); await assert.rejects(decode(t.slice(0, -9)), /short/); for (const x of ['', 'hello', 'https://neurountangled.com/', '5.aaaaa']) await assert.rejects(decode(x), /none/); }
{ // both devices have something: nothing is lost, and the better score decides, in the simulator's own list too
  const one = (v, w, x) => store({ 'neurountangled-progress': { sims: { 'code-stroke': { last: T, items: { mild: [v, T], [x]: [1, T] } } } }, 'code-stroke-1': { mild: w, [x]: '9 of 9' }, 'mimic-done': { [x]: 2 } });
  for (const [a, b] of [[one(.5, '5 of 10', 'doac'), one(.9, '9 of 10', 'branch')], [one(.9, '9 of 10', 'doac'), one(.5, '5 of 10', 'branch')]]) { await add(await whole(a), b); const o = b.all(); assert.deepEqual(o['neurountangled-progress'].sims['code-stroke'].items, { mild: [.9, T], doac: [1, T], branch: [1, T] }); assert.deepEqual(o['code-stroke-1'], { mild: '9 of 10', doac: '9 of 9', branch: '9 of 9' }); assert.deepEqual(o['mimic-done'], { doac: 2, branch: 2 }); }
}
{ // two saved lists become one, and what this device already has keeps its own time
  const b = store({ 'neurountangled-saved': { nihss: T - 6e5, caa: T } }); await add(await whole(store(FULL)), b); assert.deepEqual(b.all()['neurountangled-saved'], { ...FULL['neurountangled-saved'], nihss: T - 6e5, caa: T });
  const c = store(); await add(await encode({ v: 1, n: [1, 1], s: { '<b>x</b>': 9, '../teach': 9, 'tia/run/x': 9, 'tia/open/<i>': 9, constructor: 9, nihss: 4e7, tia: 'x' } }), c); assert.deepEqual(c.all(), {});
}
{ // an open examination and an open case on this device stay as they are
  const b = store({ 'coma-exam-v2': { omar: { notes: { eyes: ['Eyes', 'Shut'] } } }, 'one-patient-1': { best: 90, at: 'ct', snaps: { ct: '{}' }, sound: false } }); await add(await whole(store(FULL)), b);
  assert.deepEqual(b.all()['coma-exam-v2'], { omar: { notes: { eyes: ['Eyes', 'Shut'] } }, ...FULL['coma-exam-v2'] }); assert.deepEqual(b.all()['one-patient-1'], { best: 90, at: 'ct', snaps: { ct: '{}' }, sound: false });
}
{ // private and foreign things do not leave, and do not come in
  assert.deepEqual(collect(store({ 'neurountangled-name': 'Ann', 'neurountangled-joined': { x: { token: 't' } }, 'neurountangled-teach-draft': {}, 'nihss-muted': true })), []);
  const x = '<img src=x onerror=alert(1)>', b = store(), far = 4e7; await add(await encode({ v: 1, n: [1, 1], p: { [x]: [9, { a: [100, 0] }], tia: [far, { a: [100, 0] }], nihss: [9, { [x]: [100, 0], b: [x, 0], c: [101, 0] }] }, k: { s: { 'a/b': [0, 9, [x]] } }, w: { [x]: 1, tia: far }, r: { q: { 'a/b': [1, x, 9] }, today: { d: '2026-01-01', at: 9, ids: [x], a: [0] } }, o: { 'code-stroke-1': { mild: x }, 'coma-exam-v2': { rose: { answer: 'pons', notes: { a: [x, x] }, safe: { neck: x } } }, 'neurountangled-joined': { a: 1 }, 'doppler-1': { a: '2' } } }), b); assert(!JSON.stringify(b.all()).includes('<') && !Object.keys(b.all()).length, JSON.stringify(b.all()));
  await add(await encode({ v: 1, n: [1, 1], b: { g: { [x]: 9, junk: 9, mri: far }, l: [['hemorrhage-ct/' + x, 9, 1], ['nihss-x/a', 9, 1], ['nihss/a', far, 1], ['nihss/a', 9, 2], x] } }), b); assert.deepEqual(b.all(), {});
  await add(await encode(JSON.parse('{"v":1,"p":{"__proto__":[9,{"a":[100,0]}],"constructor":[9,{"a":[100,0]}]}}')), b); assert.equal({}.items, undefined); assert.deepEqual(b.all(), {});
}
{ // every storage key named in transfer.js is still used by its simulator
  const code = d => readdirSync(new URL(d, R)).filter(f => f.endsWith('.js')).map(f => readFileSync(new URL(d + f, R), 'utf8')).join('\n');
  for (const k of KEYS) { const sim = simOf(k), t = code(sim === 'clinical-trials' ? 'trials/' : `simulators/${sim}/`); assert(t.includes(`'${k}'`) || k.endsWith('-times') && t.includes(`'${k.slice(0, -6)}'`) || /^(mimic|tia)-done$/.test(k) && t.includes("'done'") || k === 'nihss-seen' && t.includes("'seen'") || k.startsWith('cvgl-ans-') && t.includes(`'${k.slice(9)}'`), `${sim} no longer saves ${k}`); }
}
console.log('transfer: all checks passed');
