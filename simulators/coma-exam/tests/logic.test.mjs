import test from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const r = createRequire(import.meta.url), C = r('../logic.js'), { CASES, PLACES } = r('../cases.js'), F = n => C.four(n).total, G = n => C.gcs(n).total;
const ACTS = ['look', 'breathe', 'name', 'cmd', 'gaze', 'fist', 'trap', 'nail', 'lids', 'light', 'turn', 'nod', 'cold', 'cornea', 'cough', 'neck', 'ears'];
const all = [...C.central, ...['L', 'R'].flatMap(s => [0, 1].flatMap(n => [0, 1, 2, 3, 4, 5].map(i => C.uncal(s, i, n)))), ...CASES.map(c => c.f)];
test('scores stay in range and fall as the levels fail', () => {
  for (const f of all) { if (f.tube) { assert.equal(G(f), null); assert.equal(C.gcs(f).V, 'NT'); } else assert.ok(G(f) >= 3 && G(f) <= 15); assert.ok(F(f) >= 0 && F(f) <= 16); }
  for (const list of [C.central, [0, 1, 2, 3, 4, 5].map(i => C.uncal('R', i))]) for (let i = 1; i < 6; i++) { if (G(list[i])) assert.ok(G(list[i]) <= G(list[i - 1])); assert.ok(F(list[i]) < F(list[i - 1])); }
  assert.equal(F(C.central[0]), 16); assert.equal(F(C.central[5]), 0);
});
test('FOUR brainstem score follows its definition', () => {
  assert.equal(C.four(C.uncal('L', 2)).B, 3); assert.equal(C.four(C.central[3]).B, 2); assert.equal(C.four(C.central[4]).B, 1); assert.equal(C.four(C.central[5]).B, 0);
  assert.equal(C.four(CASES.find(c => c.id === 'theo').f).E, 4);
});
test('sides are right: pupil on the side of the mass, weakness opposite unless there is a notch', () => {
  for (const s of ['L', 'R']) { const o = C.other(s), a = C.uncal(s, 2), b = C.uncal(s, 2, 1); assert.equal(a.pup[s][1], 0); assert.equal(a.pup[o][1], 1); assert.ok(a.arm[o] < a.arm[s]); assert.ok(b.arm[s] < b.arm[o]); assert.equal(a.move[s][s === 'L' ? 'r' : 'l'], 0); assert.ok(a.rest[s][0] * (s === 'L' ? 1 : -1) > 0); }
});
test('cold water pulls towards the ear, and a midbrain lesion spares the outward eye only', () => {
  const m = C.central[3]; assert.ok(m.move.L.l > .5 && m.move.L.r < .3 && m.move.R.r > .5 && m.move.R.l < .3); assert.match(C.see(C.central[2], 'cold', 'L')[1], /to the left and stay/);
});
test('every patient has an answer and every test has wording', () => {
  for (const c of CASES) assert.ok(PLACES[c.place]); assert.equal(new Set(CASES.map(c => c.place)).size, Object.keys(PLACES).length);
  for (const f of all) for (const a of ACTS) for (const s of ['L', 'R']) { const [d, n] = C.see(f, a, s); assert.ok(d && n); assert.doesNotMatch(d + n, /undefined|NaN|null/); }
});
test('breathing stays between empty and full', () => { for (const k in C.BREATH) for (let t = 0; t < 200; t += .1) { const v = C.BREATH[k].at(t); assert.ok(v >= 0 && v <= 1.001, k + t); } });
test('page keeps the disclosure and has no treatment advice beyond one safety line, or banned wording', () => {
  const line = 'Support breathing first, then give naloxone in small doses.', all = ['index.html', 'app.js', 'cases.js', 'logic.js'].map(f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')).join('\n');
  assert.equal(all.split(line).length, 2); const t = all.replace(line, '');
  assert.match(t, /AI-assisted content creation and software development/); assert.doesNotMatch(t, /not reviewed|abstract only|mannitol|naloxone|hypertonic|craniotomy/i);
});
test('FOUR eyes: open without tracking is 3, tracking or blinking on request is 4', () => { assert.equal(C.four(C.base({ track: 0 })).E, 3); assert.equal(C.four(C.base({ track: 1 })).E, 4); });
test('FOUR brainstem uses all four blink observations, and patterns the scale does not grade are flagged', () => {
  const crossed = C.base({ v5: { L: 1, R: 0 }, v7: { L: 0, R: 1 } }), gone = C.base({ v5: { L: 0, R: 0 } }), small = C.base({ pup: { L: [4, 0], R: [3, 1] } });
  assert.equal(C.four(crossed).B, 'NT'); assert.equal(C.four(crossed).total, null); assert.match(C.four(crossed).note, /only the right blinks/); assert.match(C.see(crossed, 'cornea', 'L')[1], /Only the right/); assert.equal(C.four(gone).B, 2); assert.equal(C.four(small).B, 'NT');
  for (const f of all) assert.notEqual(C.four(f).B, 'NT');
  const untested = { ...C.central[4], tube: 0 }; assert.equal(C.four(untested).B, 'NT'); assert.match(C.four(untested).note, /Cough not tested/);
});
test('tests wait for their safety checks, and cannot be done where unsafe', () => {
  const by = id => CASES.find(c => c.id === id).f, ok = { neck: 1, ears: 1 };
  for (const c of CASES) { assert.ok(C.blocked(c.f, 'turn', null, {})); assert.ok(C.blocked(c.f, 'cold', 'L', {})); }
  assert.match(C.blocked(by('omar'), 'turn', null, ok), /Not testable/); assert.match(C.blocked(by('lena'), 'cold', 'L', ok), /Not testable/); assert.equal(C.blocked(by('lena'), 'cold', 'R', ok), ''); assert.match(C.blocked(by('rose'), 'cough'), /Not tested/); assert.equal(C.blocked(by('nils'), 'cough'), '');
});
test('speech findings can be observed', () => { for (const f of all) if (f.verbal === 2) assert.match(C.see(f, 'trap', 'R')[1], /groan/); });
test('ventilator grades are reachable', () => { assert.equal(C.four(C.central[4]).R, 1); assert.equal(C.four(C.central[5]).R, 0); });
test('both ears unsafe: no water in either, and no advice to use the other', () => { const f = C.base({ ears: { L: 0, R: 0 } }); assert.match(C.see(f, 'ears')[1], /either ear/); for (const s of ['L', 'R']) { assert.match(C.blocked(f, 'cold', s, { ears: 1 }), /Not testable/); assert.doesNotMatch(C.blocked(f, 'cold', s, { ears: 1 }), /other ear/); } });
test('speech follows the verbal score, whatever the eyes do', () => { const say = (v, wake, x) => C.see(C.base({ wake, verbal: v, arm: { L: 4, R: 4 }, ...x }), 'name')[1]; assert.match(say(5, 'voice'), /right month/); assert.match(say(4, 'open'), /1998/); assert.match(say(3, 'open'), /Single words/); assert.match(say(2, 'voice'), /groan/); assert.match(say(1, 'open'), /No sound/); assert.match(say(1, 'voice', { tube: 1 }), /cannot be tested/); });
test('cough: present, absent and not tested stay apart', () => {
  const f = c => C.base({ tube: 1, wake: 'none', verbal: 1, arm: { L: 1, R: 1 }, pup: { L: [5, 0], R: [5, 0] }, v5: { L: 0, R: 0 }, v7: { L: 0, R: 0 }, breath: 'vent', cough: c });
  assert.equal(C.four(f(1)).B, 1); assert.equal(C.four(f(0)).B, 0); assert.equal(C.four(f(0)).total, 0);
  for (const c of [null, undefined]) { const r = C.four(f(c)); assert.equal(r.B, 'NT'); assert.equal(r.total, null); assert.match(r.note, /Cough not tested/); assert.match(C.blocked(f(c), 'cough'), /Not tested yet/); assert.match(C.see(f(c), 'cough')[1], /Not tested yet/); }
  assert.equal(C.blocked(f(0), 'cough'), ''); assert.equal(C.four({ ...f(null), v5: { L: 1, R: 1 }, v7: { L: 1, R: 1 } }).B, 2); // cough is not needed when the cornea works
});
test('speech fits the stimulus: silent to voice, heard with pressure', () => {
  const f = v => C.base({ wake: 'pain', verbal: v, arm: { L: 5, R: 5 } });
  for (const v of [2, 3]) assert.match(C.see(f(v), 'name')[1], /No sound to your voice/); assert.match(C.see(f(2), 'trap', 'R')[1], /A groan/); assert.match(C.see(f(3), 'trap', 'R')[1], /A single word/);
  assert.match(C.see(C.base({ wake: 'voice', verbal: 4, arm: { L: 5, R: 5 } }), 'nail', 'L')[1], /They say "stop"/); assert.doesNotMatch(C.see(C.base({ tube: 1, wake: 'pain', verbal: 2, arm: { L: 5, R: 5 } }), 'trap', 'R')[1], /groan|word|say/);
});
test('danger comes first: the opioid patient has a step before the exam, and brainstem strokes say what cannot wait', () => {
  const by = id => CASES.find(c => c.id === id); assert.ok(by('sam').alert && by('sam').ack);
  for (const id of ['nils', 'theo']) assert.match(by(id).now.join(' '), /emergency.*basilar.*imaging.*arteries/); assert.match(by('theo').now[1], /communicate/);
});
test('one nail tests one arm, the trapezius shows both', () => {
  for (const f of all) for (const s of ['L', 'R']) { const t = C.see(f, 'nail', s)[1]; assert.doesNotMatch(t, /Both (arms|hands)|Neither arm|legs/); if (f.wake !== 'open') { assert.match(t, new RegExp('^The ' + C.NAME[s] + ' arm')); assert.doesNotMatch(t, new RegExp(C.NAME[C.other(s)] + ' (arm|hand)')); } }
  assert.match(C.see(CASES.find(c => c.id === 'sam').f, 'trap', 'R')[1], /Both arms pull away/);
});
test('no head turn or cold water in an aware patient', () => {
  const f = CASES.find(c => c.id === 'theo').f; for (const k of ['turn', 'nod', 'cold']) { assert.match(C.blocked(f, k, 'L', { neck: 1, ears: 1 }), /may be aware/); assert.match(C.blocked(f, k, 'L', { neck: 1, ears: 1, cmd: 1 }), /^Not needed/); }
  assert.match(C.see(f, 'gaze')[1], /do not go to either side/); assert.match(C.see(C.AWAKE(), 'gaze')[1], /left, then right/); assert.equal(C.see(C.central[3], 'gaze')[1], 'Nothing happens.');
});
test('light has an input and an output side', () => {
  const eq = (f, s) => C.lit(f, s), input = C.base({ aff: { L: 1, R: .2 } }), output = C.base({ pup: { L: [3.5, 1], R: [7, 0] } });
  assert.equal(eq(input, 'L').L, eq(input, 'L').R); assert.equal(eq(input, 'R').L, eq(input, 'R').R); assert.ok(eq(input, 'R').L > eq(input, 'L').L + .8);
  for (const s of ['L', 'R']) { assert.equal(eq(output, s).R, 7); assert.ok(eq(output, s).L < 2.5); } for (const f of all) for (const s of ['L', 'R']) assert.equal(C.lit(f, s).L, C.after(f.pup.L));
});
test('any Glasgow part can be untestable, and then there is no total', () => { for (const k of ['E', 'V', 'M']) { const g = C.gcs(C.base({ nt: { [k]: 'reason' } })); assert.equal(g[k], 'NT'); assert.equal(g.total, null); } assert.equal(C.four(C.base({ nt: { E: 'swollen lids' } })).total, null); });
test('emergencies are named without the answer, and only CT confirms bleeding', () => {
  for (const id of ['rose', 'omar', 'lena', 'jin', 'ada', 'sam', 'theo', 'nils']) { const c = CASES.find(q => q.id === id); assert.ok(c.alert && c.ack); assert.doesNotMatch(c.alert, /midbrain|\bpons\b|pontine|thalam|uncus|third nerve|opioid|pupil/i); }
  assert.match(CASES.find(q => q.id === 'ada').near, /only CT can/); assert.match(CASES.find(q => q.id === 'jin').near, /CT or MR angiography/); // a plain CT cannot rule out a blocked basilar artery for (const c of CASES) for (const p of c.also || []) assert.ok(PLACES[p] && p !== c.place);
  for (const id of ['sam', 'jin']) { const c = CASES.find(q => q.id === id); assert.ok(c.after.vit.o2 > c.f.vit.o2); }
});
