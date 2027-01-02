import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PROCS, bridge, DRUGS, EVER, alerts, antiplatelet, blank, carotid, dual, grade, pfo, timing } from '../logic.js?v=2';
import { CASES, EV, GROUPS, SRC } from '../cases.js?v=2';
const C = id => CASES.find(c => c.id === id), row = (id, plan, t) => grade({ ...structuredClone(C(id).best), ...plan }, C(id)).R.find(r => r.t.startsWith(t)).ok, bad = (id, plan) => grade({ ...structuredClone(C(id).best), ...plan }, C(id)).R.filter(r => !r.ok).length;
const L = EVER;
test('the suggested plan fits everywhere and raises no question', () => { for (const c of CASES) { const g = grade(c.best, c); assert.deepEqual(g.R.filter(r => r.ok !== 2).map(r => r.t), [], c.id); assert.deepEqual(alerts(c.best, c), [], c.id); assert.equal(g.spare.length, 0); } });
test('signing without changing anything passes only where nothing needs a change', () => { for (const c of CASES) assert.equal(grade(blank(c), c).R.every(r => r.ok === 2), !!c.same, c.id); });
test('every case is complete', () => { for (const c of CASES) { assert.ok(GROUPS.some(g => g[0] === c.g)); assert.ok(c.fig || fs.existsSync(new URL(`../scans/${c.scan[0]}.webp`, import.meta.url)), c.id); if (c.scan) assert.ok(c.scan[2] < c.scan[1]); for (const r of c.rules) { for (const k of r.ref) assert.ok(SRC[k], k); if (r.ev) assert.ok(EV[r.ev], r.ev); assert.ok(r.why); } } for (const e of Object.values(EV)) assert.ok(SRC[e.ref]); });
test('a debatable grade always has its own explanation', () => { const plans = []; for (const a of [...Object.keys(DRUGS), null]) for (const b of [...Object.keys(DRUGS), null]) for (const s of [0, 5, 12]) for (const n of [21, 90, L]) for (const proc of ['none', 'car', 'laa', 'pfo', 'ics']) plans.push({ meds: { ...(a && { [a]: [s, L] }), ...(b && { [b]: [0, n] }) }, proc, when: 'soon', tests: [], bp: '140', ldl: '100' }); for (const c of CASES) for (const p of plans) for (const r of grade(p, c).R) if (r.ok === 1 && r.t !== 'Asundexian') assert.ok(r.mid, `${c.id}: ${r.t} ${JSON.stringify(p)}`); });
test('dangerous plans are caught', () => {
  assert.equal(row('mca', { proc: 'ics' }, 'No procedure'), 0); assert.equal(row('plaque', { meds: { asa: [0, L] } }, 'Two'), 0); assert.equal(row('plaque', { meds: { asa: [0, L], clo: [0, L] } }, 'Two'), 0); assert.equal(row('plaque', { meds: { asa: [0, 90], clo: [0, L] } }, 'Two'), 1);
  assert.equal(row('afsmall', { meds: { api: [2, L] } }, 'Start'), 2); assert.equal(row('afsmall', { meds: { api: [5, L] } }, 'Start'), 1); assert.equal(row('afsmall', { meds: { api: [12, L] } }, 'Start'), 1); assert.equal(row('afsmall', { meds: { api: [19, L] } }, 'Start'), 0); assert.equal(row('afsmall', { meds: { war: [0, L] } }, 'Start'), 1); assert.equal(row('afsmall', { meds: { apl: [0, L] } }, 'Full'), 0); assert.equal(row('afsmall', { meds: { api: [0, L], asa: [0, L] } }, 'Stop'), 0);
  assert.equal(row('afbig', { meds: { api: [0, L] } }, 'Wait'), 0); assert.ok(alerts({ ...C('afbig').best, meds: { api: [0, L] } }, C('afbig')).some(a => /hematoma/.test(a.text))); assert.equal(row('afbig', { tests: [] }, 'Repeat'), 0); assert.equal(bad('afbig', { meds: { asa: [0, 11], api: [11, L] } }), 0); assert.ok(bad('afbig', { meds: { asa: [0, L], api: [11, L] } }));
  assert.equal(row('carotid', { when: 'late' }, 'Carotid'), 0); assert.equal(row('carotid2', { proc: 'none' }, 'Carotid'), 1); assert.equal(row('wrongside', { proc: 'car' }, 'No procedure'), 0);
  assert.equal(row('pfo', { proc: 'none' }, 'Offer'), 1); assert.equal(row('pfo2', { proc: 'pfo' }, 'No procedure'), 0); assert.equal(row('aps', { meds: { api: [0, L] } }, 'Change'), 0); assert.equal(row('esus', { meds: { api: [0, L] } }, 'An antiplatelet'), 0); assert.equal(row('lobar', { meds: { api: [0, L] } }, 'No antico'), 0); assert.equal(bad('lobar', { proc: 'none' }), 0);
});
test('the 2026 guideline: ticagrelor is a weaker option, 21 days is enough in the brain artery, no surgery in 48 hours', () => { for (const id of ['plaque', 'mca', 'wrongside']) { assert.equal(row(id, { meds: { asa: [0, L], tic: [0, 21] } }, 'Two'), 1); assert.equal(row(id, { meds: { asa: [0, L], clo: [0, 21] } }, 'Two'), 2); assert.equal(row(id, { meds: { asa: [0, L], clo: [0, 180] } }, 'Two'), 0); } assert.match(carotid({ sten: 75, sym: 'same', age: 72, sex: 'm', days: 1 }).head, /day 3/); assert.match(antiplatelet({ cause: 'icas', sev: 'minor', hrs: 72 }).why, /21 days/); });
test('the 2021 guideline: aspirin stays in the brain artery, systolic below 140, no ticagrelor alone', () => {
  assert.equal(row('mca', { meds: { asa: [0, 90], clo: [0, L] } }, 'Two'), 1); assert.equal(row('mca', { bp: '140' }, 'Blood'), 2); assert.equal(row('plaque', { bp: '140' }, 'Blood'), 1);
  assert.equal(row('lacune', { meds: { tic: [0, L] } }, 'Go down'), 1); assert.equal(row('esus', { meds: { tic: [0, L] } }, 'An anti'), 1);
  const m = antiplatelet({ cause: 'icas', sev: 'minor', hrs: 72 }).meds; assert.equal(m.asa[1], L); assert.equal(m.clo[1], 90); assert.equal(pfo({ age: 30, cortex: true }).go, 1);
});
test('asundexian only where the label and the trial fit', () => { const add = id => grade({ ...C(id).best, meds: { ...C(id).best.meds, asx: [0, L] } }, C(id)).R.find(r => r.t === 'Asundexian').ok; for (const id of ['plaque', 'mca', 'wrongside']) assert.equal(add(id), 2, id); assert.equal(add('carotid'), 1); assert.equal(add('carotid2'), 1); for (const id of ['lacune', 'afsmall', 'doac', 'lobar', 'pfo', 'pfo2', 'aps', 'esus']) assert.equal(add(id), 0, id); });
test('decision tools', () => {
  assert.equal(dual({ meds: antiplatelet({ cause: 'laa', sev: 'minor', hrs: 24 }).meds }), 21); { const o = antiplatelet({ cause: 'lac', sev: 'mild', hrs: 24 }); assert.equal(dual({ meds: o.meds }), 21); assert.match(o.why, /further than the guideline/); for (const sev of ['mild', 'minor', 'tia']) { const l = antiplatelet({ cause: 'lac', sev, hrs: 72 }); assert.equal(dual({ meds: l.meds }), 21); assert.match(l.why, /one antiplatelet after 24 hours is also accepted/); } } assert.equal(dual({ meds: antiplatelet({ cause: 'icas', sev: 'minor', hrs: 72 }).meds }), 90); for (const o of [{ cause: 'lac', sev: 'low', hrs: 72 }, { cause: 'laa', sev: 'minor', hrs: 99 }, { cause: 'laa', sev: 'more', hrs: 24 }, { cause: 'laa', sev: 'minor', hrs: 24, lysis: true }]) assert.equal(dual({ meds: antiplatelet(o).meds }), 0);
  assert.equal(timing({ size: 'small', bleed: 'none' }).to, 4); assert.equal(timing({ size: 'large', bleed: 'none' }).from, 6); assert.equal(timing({ size: 'small', bleed: 'clot' }).from, 14);
  const ca = o => carotid({ sten: 75, near: false, sym: 'same', age: 72, sex: 'm', days: 5, ...o }).go; assert.deepEqual([ca({}), ca({ sten: 60 }), ca({ sten: 49 }), ca({ near: true }), ca({ sym: 'none' }), ca({ days: 120 })], [2, 2, 0, 1, 0, 1]);
  const a = pfo(C('pfo').tool[1]), b = pfo(C('pfo2').tool[1]); assert.deepEqual([a.rope, a.cls, b.rope, b.cls], [9, 'probable', 3, 'unlikely']); assert.ok(C('pfo').rules[0].why.includes('is 9') && C('pfo2').rules[0].why.includes('is 3'));
});

const G = (id, plan) => grade({ ...structuredClone(C(id).best), ...plan }, C(id)), xi = (id, meds) => G(id, { meds }).R.find(r => r.t === 'Asundexian'), harm = (id, plan) => G(id, plan).R.filter(r => r.harm).map(r => r.t);
test('review: two antiplatelets need the right pair, an early start and no gap', () => {
  for (const id of ['plaque', 'mca', 'wrongside']) { assert.equal(row(id, { meds: { clo: [0, L], tic: [0, 21] } }, 'Two'), 0, id); assert.ok(harm(id, { meds: { clo: [0, L], tic: [0, 21] } }).includes('Never clopidogrel with ticagrelor')); assert.equal(row(id, { meds: { asa: [0, L], clo: [30, 21] } }, 'Two'), 0, id); assert.equal(row(id, { meds: { asa: [0, L], clo: [1, 21] } }, 'Two'), 1, id); }
  assert.equal(row('plaque', { meds: { asa: [0, L], clo: [13, 21] } }, 'Two'), 0);
  assert.ok(harm('lacune', { meds: { clo: [7, L] } }).includes('No days without an antiplatelet')); assert.ok(alerts({ ...C('esus').best, meds: { asa: [0, 90] } }, C('esus')).some(a => /no antiplatelet at all/.test(a.text)));
});
test('review: an anticoagulant has to be one, lasting and not forgotten', () => {
  for (const id of ['afsmall', 'doac']) { assert.ok(harm(id, { meds: { api: [0, 1] } }).includes('An anticoagulant without a stop date'), id); assert.ok(harm(id, { meds: { api: [0, L], dab: [0, L] } }).includes('One anticoagulant at a time'), id); assert.deepEqual(harm(id, { meds: { dab: [0, 21], api: [21, L] } }), []); }
  assert.ok(harm('afbig', { meds: { api: [11, 90] } }).length); assert.equal(row('afbig', { meds: { api: [27, L] } }, 'Wait'), 1); assert.equal(row('afbig', { meds: { api: [90, L] } }, 'Wait'), 0); assert.ok(harm('afbig', { tests: [] }).length); assert.ok(harm('afbig', { meds: { api: [0, L] } }).length);
});
test('review: the change to warfarin needs its full course', () => {
  assert.equal(row('aps', { meds: { api: [0, 7], war: [0, L] } }, 'Change'), 0); assert.ok(harm('aps', { meds: { api: [0, 7], war: [0, L] } }).includes('One anticoagulant at a time')); assert.ok(alerts({ ...C('aps').best, meds: { api: [0, 7], war: [0, L] } }, C('aps')).some(a => /injectable/.test(a.text))); assert.equal(row('aps', { meds: { api: [0, L], war: [0, L] } }, 'Change'), 0); assert.equal(row('aps', { meds: { war: [7, L] } }, 'Change'), 0); assert.ok(harm('aps', { meds: { api: [0, L] } }).length);
  assert.equal(row('lobar', { meds: {} }, 'Discuss'), 1);
});
test('review: asundexian needs an antiplatelet all along, and leaving it out costs nothing', () => {
  assert.equal(xi('plaque', { clo: [7, L], asx: [0, L] }).ok, 0); assert.equal(xi('plaque', { asa: [0, L], clo: [0, 21], asx: [0, 21] }).ok, 1); assert.equal(xi('plaque', { asa: [0, L], clo: [0, 21], asx: [6, L] }).ok, 1); assert.ok(xi('afsmall', { api: [0, L], asx: [0, L] }).harm);
  for (const id of ['plaque', 'mca', 'wrongside']) assert.ok(G(id, {}).R.every(r => r.ok === 2) && G(id, {}).option);
  assert.match(antiplatelet({ cause: 'laa', sev: 'tia', hrs: 24 }).xi, /6 or 7/); assert.match(antiplatelet({ cause: 'laa', sev: 'low', hrs: 24 }).xi, /high-risk/);
});
test('calculator boundaries', () => {
  const ca = o => carotid({ sten: 75, near: false, sym: 'same', age: 72, sex: 'm', days: 5, ...o }); assert.deepEqual([29, 30, 49, 50, 69, 70, 99].map(sten => ca({ sten }).arr), [-2.2, 3.2, 3.2, 4.6, 4.6, 16, 16]); assert.match(ca({ days: 2 }).head, /two weeks/); assert.equal(ca({ days: 84 }).go, 2); assert.equal(ca({ days: 85 }).go, 1); assert.match(ca({ age: 90 }).why, /no fixed upper age/); assert.match(ca({ sym: 'none' }).why, /44 days/);
  assert.deepEqual([29, 30, 39, 40, 50, 60, 70].map(age => pfo({ age, cortex: true }).parts[0][1]), [5, 4, 4, 3, 2, 1, 0]); assert.equal(pfo({ age: 60, cortex: true, shunt: true }).cls, 'possible'); assert.match(pfo({ age: 61, cortex: true, shunt: true }).head, /team/);
});

test('second review: no full credit for warfarin first and a direct drug later', () => { for (const id of ['afsmall', 'doac']) for (const meds of [{ war: [0, 21], api: [21, L] }, { api: [0, 21], war: [21, L] }]) { const g = G(id, { meds }); assert.equal(g.R.find(r => r.t === 'One anticoagulant from the start').ok, 1); assert.equal(row(id, { meds }, id === 'doac' ? 'Restart' : 'Start'), id === 'afsmall' && meds.war[0] === 0 ? 0 : 1); assert.ok(alerts({ ...C(id).best, meds }, C(id)).some(a => /INR/.test(a.text))); } assert.ok(harm('afsmall', { meds: { war: [0, L], api: [2, L] } }).length); assert.match(carotid({ sten: 75, sym: 'same', age: 72, sex: 'm', days: 1 }).why, /not advised/); });

test('third review: a real bridge to warfarin and the scan that decides', () => {
  assert.equal(bridge(C('aps').best), 7); for (const [meds, ok] of [[{ war: [0, L] }, 0], [{ hep: [0, L] }, 0], [{ hep: [0, 7], war: [7, L] }, 0], [{ hep: [7, 7], war: [0, L] }, 0], [{ war: [0, L], hep: [0, 21] }, 1], [{ war: [0, L], hep: [0, 7], api: [0, 7] }, 0]]) assert.equal(row('aps', { meds }, 'Change'), ok, JSON.stringify(meds)); assert.ok(alerts({ ...C('aps').best, meds: { war: [0, L] } }, C('aps')).some(a => /five days/.test(a.text)));
  for (const id of ['afsmall', 'afbig', 'doac']) assert.ok(harm(id, { meds: { hep: [0, 7], api: [7, L] } }).includes('No heparin bridge'), id);
  assert.equal(row('afsmall', { meds: { war: [0, 10], api: [10, L] } }, 'Start'), 1); assert.equal(row('afsmall', { meds: { war: [0, 21], api: [21, L] } }, 'Start'), 0);
  for (const id of ['afbig', 'aps']) { const act = (scan, go) => G(id, { scan, go }).R.find(r => C(id).chk.t.includes(r.t)); C(id).scans.forEach((s, i) => { assert.equal(act(i, s.best).ok, 2); const o = act(i, s.best === 'start' ? 'wait' : 'start'); assert.equal(o.ok, s.other); assert.ok(o.ok ? o.mid : o.harm && o.risk); }); }
  assert.ok(xi('plaque', { clo: [7, L], asx: [0, L] }).harm);
});

test('carotid revascularization is one choice, and an antiplatelet plan that suits any procedure passes', () => {
  assert.deepEqual(Object.keys(PROCS).filter(k => /arotid/.test(PROCS[k])), ['car']);
  for (const id of ['carotid', 'carotid2']) { for (const meds of [{ asa: [0, L] }, { clo: [0, L] }, { asa: [0, L], clo: [0, 21] }, { asa: [0, L], clo: [0, 30] }, { asa: [0, L], clo: [0, 90] }, { asa: [0, 90], clo: [0, L] }]) { assert.ok(G(id, { meds }).R.every(r => r.ok === 2), id + JSON.stringify(meds)); assert.deepEqual(alerts({ ...C(id).best, meds }, C(id)), []); } assert.ok(bad(id, { meds: { asa: [0, L], clo: [0, L] } })); assert.ok(bad(id, { meds: {} })); assert.match(C(id).rules[0].why, /many factors/); }
  for (const age of [50, 90]) assert.match(carotid({ sten: 75, sym: 'same', age, sex: 'm', days: 5 }).why, /many factors/);
});

test('fourth review: no anticoagulant is unsafe where one is needed, and a good plan can stay', () => {
  for (const id of ['afsmall', 'afbig', 'doac', 'steady', 'aps']) for (const meds of [{}, { asa: [0, L], clo: [0, 21] }]) assert.ok(harm(id, { meds }).length, id);
  assert.equal(row('steady', { meds: { apl: [0, L] } }, 'Keep'), 0); assert.equal(row('steady', { meds: { dab: [0, L] } }, 'Keep'), 1); assert.equal(row('steady', { meds: { api: [7, L] } }, 'No break'), 0); assert.ok(harm('steady', { meds: { api: [0, L], asa: [0, L] } }).length);
});

test('cholesterol drugs: a high-intensity statin first, add-ons only when needed', () => {
  const g = (id, plan) => row(id, plan, 'Cholesterol');
  for (const c of CASES.filter(c => c.rules.some(r => r.t === 'LDL goal'))) { assert.equal(g(c.id, { statin: 'ator', lip: [] }), 2, c.id); assert.equal(g(c.id, { statin: 'mod', lip: [] }), 1); assert.equal(g(c.id, { statin: 'none', lip: ['eze'] }), 0); assert.equal(g(c.id, { statin: '', lip: [] }), 0); assert.equal(g(c.id, { statin: 'rosu', lip: ['pcsk'] }), 1); assert.ok(alerts({ ...c.best, statin: '', lip: [] }, c).some(a => /statin/.test(a.text))); }
  assert.equal(g('plaque', { ldl: '70', statin: 'ator', lip: ['eze'] }), 1); assert.equal(g('plaque', { ldl: '55', statin: 'ator', lip: ['eze'] }), 2);
});
