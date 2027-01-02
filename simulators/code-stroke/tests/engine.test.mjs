import test from 'node:test'; import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { CASES, SOURCES, rightDose, FIXED, TALK, cor, part, PARTS } from '../cases.js'; import { ACTIONS, create, act, tick, read, review, block, challenge, cancel, skip, band, doseOk, volume, mismatch, failures, drip, timeout } from '../engine.js';
const C = id => CASES.find(c => c.id === id), dose = c => ({ drug: 'tnk', mg: Math.round(rightDose('tnk', c.kg) * 2) / 2, own: true });
/* A script is a list of [minute at the bedside, action or function, options]. force: go ahead when the team objects. */
function play(id, script, until = 200, force = false) {
  const c = C(id), s = create(c), q = script.map(x => [...x]).sort((a, b) => a[0] - b[0]);
  while (!s.over && s.t < until) { while (q.length && q[0][0] <= s.t + 1e-9) { const [, a, o] = q.shift(); if (typeof a === 'function') a(s); else { const r = act(s, a, o, force); assert.ok(r === true, `${id}: ${a} at ${s.t.toFixed(1)}: ${block(s, a)} ${JSON.stringify(r)}`); } } tick(s, .25); }
  return s;
}
const missed = s => review(s).filter(r => !r.ok).map(r => r.t);
const readAll = s => { for (const [k, v] of Object.entries(s.c.read)) read(s, k, v); };
const open = c => [...['glu', 'iv'].filter(i => !c.got.includes(i)).map(i => [0, i]), [0, 'wt'], [0, 'lkw'], [0, 'ct'], [1, 'meds'], [2, 'risk'], [3, 'base'], [4, 'cta'], [4, 'nihss']];
const best = {
  pressure: c => [...open(c), [1, 'prep'], [5, readAll], [5, 'nic', { goal: '175' }], [8, 'angio'], [15, 'lytic', dose(c)], [30, 'go']],
  doac: c => [...open(c), [8, readAll], [8, 'angio'], [20, 'go']],
  branch: c => [...open(c), [5, 'prep'], [8, readAll], [9, 'lytic', dose(c)], [14, 'icu'], [41, 'ct2'], [41, 'nsgy'], [41, 'cryo'], [41, 'fib'], [52, 'fib'], [41, 'nic', { goal: '175' }]],
  mild: c => [...open(c), [6, 'swal'], [8, readAll], [12, 'dapt'], [16, 'unit']],
  walk: c => [...open(c), [5, 'prep'], [8, readAll], [9, 'lytic', dose(c)], [14, 'icu']],
  wake: c => [...open(c), [8, readAll], [8, 'angio'], [20, 'go']],
  late: c => [...open(c), [5, 'prep'], [8, readAll], [8, 'ctp'], [13, 'lytic', dose(c)], [15, 'icu']],
  tongue: c => [...open(c), [5, 'prep'], [8, readAll], [9, 'lytic', dose(c)], [14, 'icu'], [31, 'air'], [31, 'allergy']],
  core: c => [...open(c), [8, readAll], [8, 'angio'], [20, 'go']],
  basilar: c => [...open(c), [5, 'prep'], [8, readAll], [8, 'angio'], [9, 'lytic', dose(c)], [30, 'go']],
  sugar: () => [[0, 'glu'], [0, 'iv'], [0, 'lkw'], [1, 'meds'], [2, 'd50'], [8, 'nihss'], [8, 'glu'], [12, 'obs']],
  stay: c => [...open(c), [1.5, 'd50'], [5, 'prep'], [8, readAll], [7.5, 'nihss'], [7.5, 'glu'], [11, 'lytic', dose(c)], [14, 'icu']],
  warfarin: c => [...open(c), [4, 'inr'], [6, readAll], [6, 'pcc'], [6, 'vitk'], [6, 'nic', { goal: '135' }], [7, 'nsgy'], [20, 'icu']],
};
for (const c of CASES) test(`best play of ${c.id} earns every step, harms nobody and ends`, () => { const s = play(c.id, best[c.id](c)); assert.deepEqual(missed(s), []); assert.deepEqual([s.harm, s.waste, s.stops], [[], [], []]); assert.ok(s.over); assert.ok(s.t < 120, `${s.t}`); });
for (const c of CASES) test(`doing nothing in ${c.id} ends and misses the key steps`, () => { const s = play(c.id, []); assert.ok(s.over); assert.ok(review(s).some(r => r.key && !r.ok)); if (c.evt || c.blood || c.glu < 60) assert.ok(s.harm.length); });
test('stroke scale items add up', () => { const T = { pressure: 20, doac: 9, branch: 6, mild: 2, walk: 2, wake: 20, late: 6, tongue: 8, core: 18, basilar: 14, sugar: 5, stay: 8, warfarin: 17 }; for (const c of CASES) { assert.equal(c.nihss.length, 15); assert.equal(c.nihss.reduce((a, b) => a + b), T[c.id], c.id); } });
test('every source index exists', () => { for (const c of CASES) for (const s of c.steps) for (const i of s[3]) assert.ok(SOURCES[i], c.id); });
const at = (id, script, t) => play(id, script, t);
const kinds = (s, id, o) => { const r = challenge(s, id, o); return r.map(x => x.k); };
test('the team questions unsafe orders, for the right reason', () => {
  const p = C('pressure'), d = dose(p);
  assert.deepEqual(kinds(at('pressure', [], 1), 'lytic', d), ['ct', 'bp', 'time', 'meds', 'wt']);
  assert.deepEqual(kinds(at('branch', open(C('branch')), 8), 'lytic', dose(C('branch'))), ['unread']);
  assert.deepEqual(kinds(at('branch', [...open(C('branch')), [7, readAll]], 8), 'lytic', dose(C('branch'))), []);
  assert.deepEqual(kinds(at('branch', [...open(C('branch')), [7, readAll]], 8), 'lytic', { drug: 'tnk', mg: 31, own: true }), ['dose']);
  assert.deepEqual(kinds(at('wake', [...open(C('wake')), [7, readAll]], 8), 'lytic', dose(C('wake'))), ['time']);
  assert.deepEqual(kinds(at('doac', [...open(C('doac')), [7, readAll]], 8), 'lytic', dose(C('doac'))), ['doac']);
  assert.ok(kinds(at('warfarin', [...open(C('warfarin')), [7, readAll]], 8), 'lytic', dose(C('warfarin'))).includes('blood'));
  assert.ok(kinds(at('sugar', open(C('sugar')), 8), 'lytic', dose(C('sugar'))).includes('glu'));
  const s = at('pressure', [], 1), n = act(s, 'lytic', d); assert.ok(Array.isArray(n)); assert.equal(s.queue.length + s.run.length, 0); cancel(s, 'lytic', n); assert.equal(s.stops[0].forced, false);
  assert.deepEqual(kinds(at('core', open(C('core')), 8), 'nic', { goal: '175' }), ['low']); assert.deepEqual(kinds(at('pressure', [], 1), 'nic', { goal: '175' }), ['ct']); assert.deepEqual(kinds(at('pressure', open(C('pressure')), 6), 'nic', { goal: '175' }), ['unread']); assert.deepEqual(kinds(at('pressure', [...open(C('pressure')), [5, readAll]], 6), 'nic', { goal: '175' }), []);
});
test('a missed hemorrhage on CT is not given away by the nurse, and the drug does harm', () => {
  const s = play('warfarin', [...open(C('warfarin')), [6, s => read(s, 'blood', 'No hemorrhage')], [6, 'lytic', dose(C('warfarin'))]], 200, true);
  assert.ok(!s.stops.some(x => x.k.includes('blood'))); assert.equal(s.harm[0].k, 'flood'); assert.ok(s.harm[0].t - s.lytic.t <= 4.5); assert.ok(missed(s).includes('Gave no thrombolytic')); assert.ok(s.v.spo2 < 90 && s.v.hr < 50); assert.ok(s.nih.n > 30);
});
test('each mistake has its consequence', () => {
  const H = (id, sc, t = 200) => play(id, sc, t, true).harm.map(x => x.k), rd = [7, readAll];
  assert.ok(H('pressure', [...open(C('pressure')), rd, [8, 'lytic', dose(C('pressure'))]]).includes('leak'));
  assert.ok(H('wake', [...open(C('wake')), rd, [8, 'lytic', dose(C('wake'))]]).includes('leak'));
  assert.ok(H('basilar', [...open(C('basilar')), rd, [8, 'lytic', { drug: 'tnk', mg: 40 }]]).includes('leak'));
  assert.ok(H('mild', [...open(C('mild')), [6, 'swal'], rd, [8, 'lytic', dose(C('mild'))], [14, 'dapt']]).includes('leak'));
  assert.deepEqual(H('mild', [...open(C('mild')), rd, [8, 'lytic', dose(C('mild'))], [14, 'icu']]), []);
  assert.ok(H('core', [...open(C('core')), rd, [8, 'nic', { goal: '135' }]], 30).includes('starve'));
  assert.deepEqual(H('sugar', []), ['seize', 'coma']); assert.deepEqual(H('warfarin', []), ['grow', 'herniate']);
  assert.deepEqual(H('warfarin', [...open(C('warfarin')), rd, [9, 'icu']]), ['grow']); assert.deepEqual(H('core', [...open(C('core')), rd, [9, 'icu']]), ['stroke']); assert.deepEqual(H('sugar', [[0, 'glu'], [2, 'obs']]), ['seize2']);
  assert.ok(H('basilar', []).includes('airway')); const T = best.tongue(C('tongue')).slice(0, -2); assert.deepEqual(H('tongue', T), ['stridor']);
  const B = best.branch(C('branch')).filter(x => x[0] < 41); assert.deepEqual(H('branch', B), ['pupil']);
});
test('a hemorrhage stops the thrombectomy', () => {
  const s = play('wake', [...open(C('wake')), [7, readAll], [8, 'angio'], [8, 'lytic', dose(C('wake'))], [14, 'go']], 200, true); assert.ok(s.harm.some(h => h.k === 'leak')); assert.equal(s.at.punct, undefined); assert.equal(s.sent, null); assert.ok(s.over);
});
test('needless tests are named', () => {
  const W = (id, sc, t = 14) => play(id, sc, t).waste.map(x => x.id), p = id => [...open(C(id)), [8, 'ctp']];
  for (const id of ['pressure', 'doac', 'branch', 'mild', 'tongue', 'core', 'basilar', 'warfarin']) assert.deepEqual(W(id, p(id)), ['ctp'], id); for (const id of ['wake', 'late']) assert.deepEqual(W(id, p(id)), []); assert.deepEqual(W('pressure', [[0, 'o2']]), []);
  assert.deepEqual(W('branch', [[0, 'ecg'], [0, 'o2'], [0, 'meds'], [2, 'inr'], [2, 'd50']]), ['ecg', 'o2', 'inr', 'd50']); assert.deepEqual(W('doac', [[0, 'inr']]), ['inr']); assert.deepEqual(W('warfarin', [[0, 'meds'], [2, 'inr']]), []);
  assert.deepEqual(W('branch', [...open(C('branch')), [8, 'ct2']]), ['ct2']); assert.deepEqual(W('warfarin', [...open(C('warfarin')), [6, readAll], [7, 'ffp']]), ['ffp']);
});
test('reminders come once and only when they apply', () => {
  for (const c of CASES) { const s = play(c.id, []), T = s.log.filter(l => l.who).map(l => l.title + l.text); assert.equal(new Set(T).size, T.length, c.id); assert.ok(T.length > 5 && T.length < 32, `${c.id} ${T.length}`); }
  const s = play('pressure', best.pressure(C('pressure'))), R = s.log.filter(l => l.k === 'talk').map(l => l.title); assert.ok(!R.some(t => /Glucose|Last well|High|Blood thin|free/.test(t)), R.join());
  assert.ok(play('pressure', [], 6).log.some(l => l.title === 'High pressure'));
});
test('thrombectomy is declined without a target', () => { for (const id of ['branch', 'late', 'mild', 'walk', 'tongue', 'sugar', 'warfarin']) { const s = play(id, [...open(C(id)), [9, 'angio'], [11, 'go']], 20); assert.equal(s.stops.filter(x => x.id === 'go').length, 1, id); assert.equal(s.sent, null); } });
test('alteplase works, skipping ends every code, and random play never hangs or throws', () => {
  const s = play('basilar', [...open(C('basilar')), [8, readAll], [10, 'lytic', { drug: 'alt', mg: 74, own: true }]], 20); assert.equal(s.lytic.mg, 74);
  for (const c of CASES) { const s = create(c); let n = 0; while (!s.over && n++ < 400) skip(s); assert.ok(s.over); }
  let r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647, ids = Object.keys(ACTIONS);
  for (let n = 0; n < 1500; n++) { const c = CASES[n % CASES.length], s = create(c); let k = 0; while (!s.over && k++ < 900) { const id = ids[rnd() * ids.length | 0]; act(s, id, id === 'lytic' ? { drug: 'tnk', mg: rnd() < .6 ? dose(c).mg : 40 } : id === 'nic' ? { goal: rnd() < .5 ? '175' : '135' } : undefined, rnd() < .4); if (rnd() < .3) skip(s); else tick(s, rnd() * 3); assert.ok(s.bp.every(v => v > 50 && v < 260)); assert.ok(s.v.spo2 <= 100 && s.v.spo2 > 70); } assert.ok(s.over, `${c.id} ${s.t}`); review(s); for (const l of s.log) assert.ok(!/undefined|NaN/.test(l.title + l.text), l.title + l.text); }
});
test('a step that was never done is never marked done', () => { for (const c of CASES) for (const r of review(play(c.id, []))) if (/^(Gave (?!no)|Called|Started|Sent|Groin|Thrombolytic|Repeated|Corrected|Lowered|Found|Checked|Asked|Read)/.test(r.t)) assert.equal(r.ok, false, `${c.id}: ${r.t}`); });

/* ---------- added after the clinical review ---------- */
const ready = c => [...open(c), [7, readAll]], shift = (id, x) => ({ ...C(id), ...x }), run = (c, script, until, quiet) => { const s = create(c, quiet), q = script.map(x => [...x]).sort((a, b) => a[0] - b[0]); while (!s.over && s.t < until) { while (q.length && q[0][0] <= s.t + 1e-9) { const [, a, o, f] = q.shift(); typeof a === 'function' ? a(s) : act(s, a, o, !!f); } tick(s, .25); } return s; };
test('an order placed at 269 minutes is stopped when 270 passes before the drug goes in', () => {
  const b = C('branch'), c = shift('branch', { lkw: b.arr + b.since + 9 - 269 }), s = run(c, [...ready(c), [9, 'lytic', dose(c)]], 20); assert.equal(s.lytic, undefined); assert.deepEqual(s.recheck.P.map(p => p.k), ['time']); assert.equal(s.held, 1);
  const c2 = shift('branch', { lkw: b.arr + b.since + 9 - 255 }); assert.ok(run(c2, [...ready(c2), [9, 'lytic', dose(c2)]], 20).lytic);
});
test('a pressure that rises, or a result that arrives, between order and dose stops the drug', () => {
  const c = C('branch'), s = run(c, [...ready(c), [9, 'lytic', dose(c)], [10, s => { s.bp = [204, 108]; s.aim = null; }]], 20); assert.equal(s.lytic, undefined); assert.deepEqual(s.recheck.P.map(p => p.k), ['bp']);
  const w = C('warfarin'), z = run(w, [...open(w).filter(x => x[1] !== 'meds'), [1, 'nic', { goal: '175' }], [14, s => read(s, 'blood', 'No hemorrhage')], [3, 'lytic', dose(w), true]], 30); assert.ok(!z.lytic || z.stops.some(x => x.forced));
});
test('dextrose that is ordered is not dextrose that worked', () => {
  const c = C('sugar'), k = s => challenge(s, 'lytic', dose(c)).map(x => x.k), base = [...open(c), [7, readAll]];
  let s = run(c, [...base, [8, 'd50']], 8.5); assert.ok(k(s).includes('glu')); s = run(c, [...base, [8, 'd50']], 16); assert.ok(k(s).includes('glu')); s = run(c, [...base, [8, 'd50'], [16, 'glu']], 20); assert.ok(!k(s).includes('glu')); assert.ok(k(s).includes('clear'));
});
test('warfarin blocks the dose until the INR is known, and a known INR gives its value', () => {
  const c = shift('branch', { inr: 2.4, say: C('warfarin').say }); let s = run(c, ready(c), 9), P = challenge(s, 'lytic', dose(c)); assert.deepEqual(P.map(x => x.k), ['inr']); assert.match(P[0].text, /no INR yet/); s = run(c, [...ready(c), [5, 'inr']], 9); P = challenge(s, 'lytic', dose(c)); assert.match(P[0].text, /2\.4/);
  const ok = shift('branch', { inr: 1.6 }); assert.deepEqual(challenge(run(ok, ready(ok), 9), 'lytic', dose(ok)), []);
});
test('both ways to dose tenecteplase are accepted, and too much is not', () => {
  assert.deepEqual([45, 60, 69, 70, 80, 90, 120].map(band), [15, 17.5, 17.5, 20, 22.5, 25, 25]);
  for (const c of CASES.filter(c => !c.blood && c.glu > 60 && !c.doac && c.id !== 'pressure')) { const s = run(c, [...ready(c), [8, 'ctp']], 14); for (const mg of [dose(c).mg, band(c.kg)]) assert.ok(!challenge(s, 'lytic', { drug: 'tnk', mg }).some(x => x.k === 'dose'), `${c.id} ${mg}`); for (const mg of [c.kg * .4, c.kg * .15, c.kg]) assert.ok(challenge(s, 'lytic', { drug: 'tnk', mg }).some(x => x.k === 'dose'), `${c.id} ${mg}`); }
  const c = C('pressure'), s = run(c, [...ready(c), [7, 'nic', { goal: '175' }], [17, 'lytic', { drug: 'tnk', mg: 17.5, own: true }], [30, 'go'], [8, 'angio']], 90); assert.ok(s.lytic); assert.deepEqual(s.harm, []);
});
test('the late window needs perfusion and no thrombectomy target', () => {
  const c = C('late'), k = (c, x) => challenge(run(c, [...ready(c), ...x], 14), 'lytic', dose(c)).map(x => x.k); assert.deepEqual(k(c, []), ['time']); assert.deepEqual(k(c, [[8, 'ctp']]), []); assert.deepEqual(k(C('wake'), [[8, 'ctp']]), ['time']);
});
test('alteplase keeps running after a complication until it is stopped; tenecteplase cannot be', () => {
  for (const id of ['branch', 'tongue']) { const c = C(id), alt = { drug: 'alt', mg: Math.round(c.kg * .9), own: true }, a = [...ready(c), [5, 'prep'], [9, 'lytic', alt], [14, 'icu']], ev = 9 + 1 + c.event.after; let s = run(c, a, ev + 9); assert.ok(drip(s)); assert.ok(s.harm.some(h => h.k === 'drip'), id); s = run(c, [...a, [ev + 1, 'stop']], ev + 9); assert.ok(!drip(s)); assert.ok(!s.harm.some(h => h.k === 'drip'), id); s = run(c, [...ready(c), [9, 'lytic', dose(c)]], ev + 9); assert.ok(!drip(s)); assert.equal(block(s, 'stop'), 'Tenecteplase is a single bolus'); }
});
test('tenecteplase at 0.4 mg/kg is named as the wrong stroke dose, and a right dose is not', () => {
  for (const id of ['branch', 'pressure']) { const c = C(id), g = mg => failures(run(c, [...ready(c), [9, 'lytic', { drug: 'tnk', mg }, true]], 18)).join(' ');
    assert.match(g(+(c.kg * .4).toFixed(1)), /0\.4 mg\/kg is not a stroke dose/); assert.doesNotMatch(g(dose(c).mg), /0\.4 mg/); }
});
test('the radiologist can read the CT at once', () => { const c = C('warfarin'), s = run(c, [[0, 'ct'], [4.5, 'rad']], 8); assert.ok(s.at.ctrep < 7.5); assert.ok(s.log.some(l => l.title === 'Radiology report: head CT')); assert.equal(s.log.filter(l => l.title === 'Radiology report: head CT').length, 1); });
test('a second order for the same drug is refused', () => { const c = C('branch'), s = run(c, [...ready(c), [9, 'lytic', dose(c)]], 9.5); assert.equal(act(s, 'lytic', dose(c), true), false); assert.ok(run(c, [...ready(c), [9, 'lytic', dose(c)]], 18).lytic); assert.equal(act(run(c, [...ready(c), [9, 'lytic', dose(c)]], 18), 'lytic', dose(c), true), false); });
test('safety failures are named, and a thrombolytic after apixaban is one', () => {
  const w = play('warfarin', [...open(C('warfarin')), [6, s => read(s, 'blood', 'No hemorrhage')], [6, 'lytic', dose(C('warfarin'))]], 200, true); assert.match(failures(w)[0], /hemorrhage/);
  const c = C('doac'), s = create(c); for (const [t, a, o] of ready(c)) { while (s.t < t) tick(s, .25); typeof a === 'function' ? a(s) : act(s, a, o); } while (s.t < 9) tick(s, .25); act(s, 'lytic', dose(c), true); tick(s, 6); assert.ok(s.lytic); assert.match(failures(s).join(), /hours after a dose of apixaban/); assert.ok(!review(s).find(r => r.t === 'Did not give a thrombolytic').ok, 'a drug that was given is never marked as not given');
  for (const c of CASES) assert.deepEqual(failures(play(c.id, best[c.id](c))), []);
});
test('without reminders nobody prompts, and warnings still come', () => { const s = run(C('pressure'), [], 30, true); assert.ok(!s.log.some(l => /minutes at the bedside|Waiting|High pressure|Last well/.test(l.title))); assert.ok(Array.isArray(act(run(C('pressure'), [], 1, true), 'lytic', dose(C('pressure'))))); for (const r of timeout(s)) assert.ok(!/undefined/.test(r.join())); });

/* ---------- second review ---------- */
test('hemorrhage is never excluded silently: unread, own read, wrong read, late report', () => {
  const w = C('warfarin'), go = [...open(w).filter(x => x[1] !== 'meds'), [0, 'meds'], [0, 'nic', { goal: '175' }]], k = (s, o) => challenge(s, 'lytic', { ...dose(w), ...o }).map(x => x.k), bad = s => read(s, 'blood', 'No hemorrhage');
  assert.ok(k(run(w, go, 5)).includes('unread')); const s = run(w, [...go, [5, bad]], 6); assert.ok(k(s, { own: false }).includes('own')); assert.ok(!k(s).includes('own')); assert.ok(!k(s).includes('blood'));
  assert.ok(k(run(w, [...go, [5, bad]], 12)).includes('blood'), 'the report overrides a wrong read');
  const late = run(w, [...go, [5, bad], [8, 'lytic', dose(w), true]], 30); assert.equal(late.lytic, undefined, 'report arrives between order and dose'); assert.ok(late.recheck.P.some(p => p.k === 'blood'));
  const own = play('warfarin', [...go, [4, bad], [4.25, 'prep'], [5, 'lytic', dose(w)]], 200, true); if (own.lytic) assert.match(failures(own)[0], /own reading/); assert.equal(create(w).lytic, undefined); assert.deepEqual(create(w).reads, {});
});
test('without overruling the team, no unsafe thrombolytic ever goes in', () => {
  let r = 11, given = 0; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647, ids = ['lkw', 'meds', 'glu', 'iv', 'wt', 'ct', 'cta', 'ctp', 'rad', 'inr', 'nic', 'lab', 'd50', 'prep', 'lytic', 'lytic', 'lytic'];
  for (let n = 0; n < 3600; n++) { const c = CASES[n % CASES.length], s = create(c), right = rnd() < .8; let k = 0; while (!s.over && !s.lytic && k++ < 60) { const id = ids[rnd() * ids.length | 0], own = rnd() < .5; act(s, id, id === 'lytic' ? { drug: 'tnk', mg: rnd() < .7 ? dose(c).mg : rnd() * 50, own } : id === 'nic' ? { goal: '175' } : undefined); if (rnd() < .2 && s.at.ct != null) read(s, 'blood', right ? c.read.blood : 'No hemorrhage'); const b4 = s.bp.map(Math.round); tick(s, rnd() * 3);
      if (s.lytic) { given++; const L = s.lytic; assert.ok(!c.blood && !c.doac && c.inr <= 1.7, c.id); assert.ok(s.at.ct <= L.t && s.at.glu <= L.t && s.at.lkw <= L.t && s.at.meds <= L.t && s.at.wt <= L.t); assert.ok(c.glu >= 60 || c.id === 'stay' && s.reglu); assert.ok(L.onset <= 270 || c.id === 'late' && s.at.ctp <= L.t, `${c.id} ${L.onset}`); assert.ok(doseOk('tnk', L.mg, c.kg)); assert.ok(L.own || s.at.ctrep <= L.t); assert.ok(!s.later.some(l => l.f === 'leak' || l.f === 'flood')); } } }
  assert.ok(given > 300, `${given}`);
});
test('a pressure below 185/110 on the monitor is accepted, and a short rise after the dose is not a miss', () => {
  const c = C('branch'), s = run(c, ready(c), 9), k = b => { s.bp = b; return challenge(s, 'lytic', dose(c)).map(x => x.k); }; assert.deepEqual(k([184.4, 109.4]), []); assert.deepEqual(k([184.6, 100]), ['bp']); assert.deepEqual(k([170, 109.6]), ['bp']);
  const p = m => { const w = C('walk'), z = run(w, [...ready(w), [9, 'lytic', dose(w)], [15, s => { s.bp = [190, 98]; }], [15 + m, s => { s.bp = [170, 90]; }]], 40); return review(z).find(r => /^Kept the blood/.test(r.t)).ok; }; assert.equal(p(5), true); assert.equal(p(15), false);
});
test('the perfusion route depends on the tissue and closes 24 hours after last well', () => { const at = m => { const c = shift('late', { lkw: C('late').arr + C('late').since + 13 - m }), s = run(c, [...ready(c), [8, 'ctp']], 13); return challenge(s, 'lytic', dose(c)).map(x => x.k); }; assert.deepEqual(at(700), []); assert.deepEqual(at(1435), []); assert.deepEqual(at(1445), ['time']); });
test('fibrinogen shows what was drawn, and the result has to be seen', () => {
  const c = C('branch'), b = best.branch(c), F = s => s.log.filter(l => l.title === 'Urgent blood results').map(l => l.text.match(/\d+/)[0]); const s = play('branch', b); assert.deepEqual(F(s), ['118', '168']); const y = run(c, b.filter(x => x[0] !== 52), 200); assert.ok(!review(y).find(r => /after cryo/.test(r.t)).ok); const z = run(c, [...b.filter(x => x[1] !== 'fib'), [52, 'fib']], 200); assert.deepEqual(F(z), ['168']); assert.ok(review(z).find(r => /fibrinogen/.test(r.t)).ok);
});
test('every order ends as done, stopped or not completed, and every case has its extras', () => {
  for (const c of CASES) { assert.equal(TALK[c.id].length, 2); const s = play(c.id, best[c.id](c)); for (const o of s.orders) assert.ok(o.done >= o.t || o.stopped >= o.t || s.over, o.id); assert.ok(s.orders.filter(o => o.done != null).length >= s.orders.length - 1, c.id); } for (const k in FIXED) assert.ok(C(k));
});
test('the same score with a different deficit leads to a different treatment', () => { const T = c => c.nihss.reduce((a, b) => a + b); assert.equal(T(C('mild')), T(C('walk'))); assert.ok(C('mild').steps.some(x => x[0] === 'Did not give a thrombolytic')); assert.ok(C('walk').steps.some(x => x[0] === 'Gave the thrombolytic')); });

/* ---------- third review ---------- */
const K = (c, mod = () => {}, o = {}) => { const s = run(c, ready(c), 9); mod(s); return challenge(s, 'lytic', { ...dose(c), ...o }).map(x => x.k); };
test('limits: 184/109, 185/109 and 184/110, INR 1.7 and 1.71, 270 and 271 minutes', () => {
  const c = C('branch'); assert.deepEqual(K(c, s => { s.bp = [184, 109]; }), []); assert.deepEqual(K(c, s => { s.bp = [185, 109]; }), ['bp']); assert.deepEqual(K(c, s => { s.bp = [184, 110]; }), ['bp']);
  assert.deepEqual(K(shift('branch', { inr: 1.7 })), []); assert.deepEqual(K(shift('branch', { inr: 1.71 })), ['inr']); const w = m => shift('branch', { lkw: c.arr + c.since + 9 - m }); assert.deepEqual(K(w(270)), []); assert.deepEqual(K(w(271)), ['time']);
});
test('the later window needs mismatch, 24 hours or less from last well, and no thrombectomy', () => {
  const L = x => { const c = shift('late', x), s = run(c, [...ready(c), [8, 'ctp']], 13); return challenge(s, 'lytic', dose(c)).map(x => x.k); }, now = C('late').arr + C('late').since + 13; assert.deepEqual(L({}), []); assert.deepEqual(L({ lkw: now - 1440 }), []); assert.deepEqual(L({ lkw: now - 1441 }), ['time']);
  for (const perf of [[5, 14], [72, 160], [60, 71], null]) assert.deepEqual(L({ perf }), ['time'], `${perf}`); assert.deepEqual(L({ evt: 1 }), ['time']); assert.ok(mismatch({ perf: [5, 21] }));
});
test('doses match one of the two schemes and nothing else', () => {
  for (const [kg, b] of [[59.9, 15], [60, 17.5], [69.9, 17.5], [70, 20], [79.9, 20], [80, 22.5], [89.9, 22.5], [90, 25], [140, 25]]) { assert.ok(doseOk('tnk', b, kg), `${kg}`); assert.ok(doseOk('tnk', Math.min(25, Math.round(kg * .5) / 2), kg)); assert.ok(!doseOk('tnk', 25.5, kg)); }
  assert.ok(!doseOk('tnk', 21.5, 82)); assert.ok(doseOk('tnk', 20.5, 82)); assert.ok(doseOk('tnk', 22.5, 82)); assert.ok(doseOk('alt', 90, 110)); assert.ok(!doseOk('alt', 99, 110)); assert.match(volume('tnk', 17.5), /3.5 mL/); assert.match(volume('alt', 90), /9 mg over 1 minute, then 81 mg/);
});
test('a safety failure rests on the facts, not on what the learner clicked', () => {
  const F = (c, sc) => failures(run(c, sc, 12)).join(' '), w = C('warfarin'), g = (c, o = {}) => ['lytic', { ...dose(c), ...o }, true]; const x = shift('pressure', {});
  assert.match(F(x, [[0, 'ct'], [4, readAll], [5, ...g(x)]]), /pressure above the limit/); const t = shift('wake', {}); assert.match(F(t, [[0, 'ct'], [4, readAll], [5, ...g(t)]]), /outside the time window/); assert.match(F(w, [[0, 'ct'], [4, s => read(s, 'blood', 'No hemorrhage')], [5, ...g(w)]]), /hemorrhage.*INR above 1.7/);
  const u = C('sugar'); assert.match(F(u, [[0, 'iv'], [0, 'ct'], [4, readAll], [5, ...g(u)]]), /glucose/); const b = C('branch'); assert.match(F(b, [[0, 'ct'], [4, readAll], [5, ...g(b, { mg: 25 })]]), /10% off/);
});
test('low glucose with a deficit that stays: no drug before the recheck, then the drug', () => {
  const c = C('stay'), k = (x, t) => challenge(run(c, [...ready(c), ...x], t), 'lytic', dose(c)).map(x => x.k); assert.deepEqual(k([], 8), ['glu']); assert.deepEqual(k([[1.5, 'd50']], 9), ['glu']); assert.deepEqual(k([[1.5, 'd50'], [8, 'glu']], 9.5), []);
  const s = run(c, [...ready(c), [1.5, 'd50'], [8, 'nihss']], 12); assert.equal(s.fixed, false); assert.equal(s.nih.n, 6); assert.ok(run(c, [], 30).harm.some(h => h.k === 'seize'));
});
test('high pressure does not hold up the move to the angiography suite', () => { const c = C('pressure'), s = run(c, [...ready(c), [7, 'angio'], [8, 'go']], 100); assert.ok(s.at.punct); assert.ok(!s.stops.some(x => x.id === 'go')); assert.ok(s.log.some(l => /target before puncture/.test(l.text))); });
test('every step has a group, and classes sit on the right steps', () => { for (const c of CASES) for (const x of c.steps) assert.ok(part(x[0]) < 4 || /bed$|care$|observation$/.test(x[0]), x[0]); assert.equal(PARTS.length, 5); assert.equal(cor('stay', 'Gave the thrombolytic'), '1, C-LD'); assert.equal(cor('late', 'Gave the thrombolytic after the perfusion scan'), '2a, B-R'); assert.equal(cor('wake', 'Did not give a thrombolytic'), ''); });

/* ---------- fourth review ---------- */
test('tranexamic acid alone does not correct clotting when cryoprecipitate is at hand', () => {
  const c = C('branch'), b = best.branch(c), swap = b.map(x => x[1] === 'cryo' ? [x[0], 'txa'] : x), s = run(c, swap, 200), R = review(s), ok = t => R.find(r => r.t === t).ok;
  assert.ok(s.at.txa > s.at.event); assert.ok(!s.fibok); assert.ok(!ok('Corrected clotting')); assert.ok(!ok('Checked the fibrinogen again after cryoprecipitate')); assert.ok(!s.log.some(l => l.title === 'The patient is stable'));
  const both = run(c, [...b, [42, 'txa']], 200); assert.ok(review(both).find(r => r.t === 'Corrected clotting').ok); assert.ok(both.log.some(l => l.title === 'The patient is stable'));
});
test('the last pressure goal counts in the warfarin code', () => {
  const c = C('warfarin'), t = 'Aimed for a systolic of 130 to 140', s = play('warfarin', best.warfarin(c)); assert.ok(review(s).find(r => r.t === t).ok);
  s.goals.push([s.t, '175']); assert.ok(!review(s).find(r => r.t === t).ok); s.goals = undefined; assert.ok(!review(s).find(r => r.t === t).ok);
});
test('every source has a short name', () => { const n = readFileSync(new URL('../app.js', import.meta.url), 'utf8').match(/const SHORT = \[(.*?)\];/)[1].match(/'[^']+'/g).length; assert.equal(n, SOURCES.length); for (const c of CASES) for (const x of c.steps) for (const i of x[3] || []) assert.ok(SOURCES[i], `${c.id}: ${x[0]}`); });
