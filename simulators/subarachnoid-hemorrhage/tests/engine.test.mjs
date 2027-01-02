import { CASES, REFS } from '../cases.js';
import { QUIZ } from '../quiz.js';
import { create, act, order, advance, gcs, review, harms, fits, block } from '../engine.js';
let bad = 0; const ok = (v, m) => { if (!v) { bad++; console.log('FAIL', m); } };
const grade = (s, site = s.c.site) => { act(s, 'exam'); act(s, 'ct'); act(s, 'cta'); Object.assign(s.reads, s.c.g, { site }); };
const run = (id, plan) => { const s = create(CASES.find(c => c.id === id)); let guard = 0; while (!s.over && guard++ < 20) { const d = s.c.days[s.i]; for (const x of plan[d] || []) { if (Array.isArray(x)) order(s, ...x); else if (x === 'G') grade(s); else ok(act(s, x), `${id} day ${d} ${x}: ${block(s, x)}`); } advance(s); } return s; };
const base = [['nim', 'q4'], ['bp', 'low'], ['vte', 'legs']], after = [['bp', 'none'], ['vte', 'hep']];
const good = {
  c1: { 0: ['G', ...base, 'coil', ...after], 5: ['tcd', 'labs', 'salt'], 7: ['exam', 'ct', 'labs', 'tcd', 'dsa', ['bp', 'high']], 9: [['bp', 'none']] },
  c2: { 0: ['G', ...base, 'evd', 'coil', ...after, 'echo'], 5: ['tcd', 'labs'], 7: ['exam', 'ct', 'labs', 'dsa', 'ctp', ['bp', 'high']], 9: [['bp', 'none'], 'csf', 'abx'], 12: ['clamp'] },
  c3: { 0: ['G', ...base, ['aed', 'lev'], 'rev', 'evac', ...after], 7: ['tcd', 'cta', ['aed', 'none']] },
  c4: { 0: ['G', ['bp', 'low']], 1: ['dsa'] },
  c5: { 4: ['G', ...base, 'coil', ...after], 4.5: [['nim', 'q2']], 7: ['tcd'], 8: ['exam', 'ct', 'labs', 'dsa', ['bp', 'high']], 9: ['ia'], 11: [['bp', 'none']] },
  c6: { 0: ['G', ...base, 'evd', 'coil', ...after], 5: ['tcd'], 7: ['tcd', 'ctp', ['bp', 'high']], 9: [['bp', 'none']], 12: ['clamp', 'shunt'] },
};
for (const [id, p] of Object.entries(good)) { const s = run(id, p), r = review(s), f = r.filter(x => x.ok === false); ok(!harms(s).length, `${id} good path harms ${harms(s)}`); ok(!f.length, `${id} good path flagged: ${f.map(x => x.h)}`); ok(r.every(x => !x.ref || [].concat(x.ref).every(k => REFS[k])), id + ' refs'); console.log(id, 'good', s.gcs.join(' '), r.length); }
for (const c of CASES) { const s = run(c.id, {}); console.log(c.id, 'nothing', s.gcs.join(' '), harms(s).join('; ')); ok(c.none ? !s.dead : s.dead, c.id + ' doing nothing'); review(s); }
const P = (id, f) => { const q = structuredClone(good[id]); f(q); return run(id, q); };
let s = P('c1', q => q[7] = ['exam']); ok(s.infarct, 'c1 untreated DCI infarcts'); ok(gcs(s) < 15, 'c1 infarct gcs');
s = P('c1', q => q[5] = [['fluid', 'less']]); ok(s.infarct || s.naBad, 'c1 restrict');
s = P('c1', q => q[1] = [['bp', 'high']]); ok(s.edema, 'c1 prophylactic augmentation');
s = P('c2', q => q[0] = ['G', ...base, 'evd', 'evdlow']); ok(s.bleeds === 1 || s.dead, 'c2 overdrain rebleeds');
s = P('c2', q => q[9] = [['bp', 'none']]); ok(s.ventBad, 'c2 missed ventriculitis');
s = P('c3', q => q[0] = ['G', ...base, 'coil', ...after]); ok(s.mass && s.sz, 'c3 coil without reversal');
s = P('c3', q => q[7] = [['bp', 'high']]); ok(s.edema && !s.dci, 'c3 treating a number');
s = P('c5', q => q[9] = []); ok(s.infarct, 'c5 no rescue');
s = P('c5', q => q[4.5] = [['nim', 'none']]); ok(s.lowSeen, 'c5 nim stop'); console.log('c5 nim stopped:', s.infarct, review(s).filter(x => x.ok === false).map(x => x.h));
s = P('c6', q => q[7] = ['exam']); ok(s.infarct, 'c6 silent DCI missed'); s = P('c6', q => q[0] = ['G', ...base, 'evd', 'clip', ...after]); ok(s.perf, 'c6 clip');
s = P('c2', q => q[7] = ['dsa', 'ia']); ok(s.infarct, 'c2 catheter treatment cannot fix ischemia without narrowing');
s = P('c2', q => { q[7] = ['dsa']; }); ok(s.infarct && !s.res.some(r => r.img === 'dsa'), 'c2 has no severe narrowing image');
s = P('c1', q => q[7] = [['bp', 'high']]); ok(review(s).some(r => r.ok === false && /other causes/.test(r.h)), 'c1 treating without looking for other causes');
s = P('c6', q => q[7] = ['tcd', ['bp', 'high']]); ok(review(s).some(r => r.ok === false && /Confirm low flow/.test(r.h)), 'c6 treating narrowing alone');
const c3 = CASES.find(c => c.id === 'c3'); ok(fits(c3, 'mf', 2) && fits(c3, 'mf', 4) && !fits(c3, 'mf', 3), 'c3 accepts both grades');
/* orders act only when the stop is left, and only once */
s = create(CASES[0]); order(s, 'bp', 'high'); order(s, 'bp', 'low'); advance(s); ok(!s.bleeds, 'an order taken back before leaving has no effect'); const n0 = s.log.length; act(s, 'evd'); ok(!act(s, 'evd') && s.log.length === n0 + 1, 'an action counts once');
for (const [id, p] of Object.entries(good)) { const q = structuredClone(p); const k = Object.keys(q).map(Number).sort((a, b) => a - b); const d = id === 'c5' ? 5 : 3; q[d] = [...(q[d] || []), ['bp', 'high']]; const x = run(id, q); ok(review(x).some(r => r.ok === false && /ischemia|Pulmonary/.test(r.h)), id + ' raising pressure with no deficit is never rewarded'); }
/* rebleed and delayed ischemia look alike at the bedside: the CT tells them apart */
s = create(CASES[0]); advance(s); act(s, 'ct'); ok(/More blood/.test(s.res.at(-1).p), 'CT shows a rebleed'); s = P('c1', q => q[7] = ['ct']); ok(/No new blood/.test(s.res.find(r => r.id === 'ct' && r.i === 5).p), 'CT excludes a rebleed in delayed ischemia');
s = P('c6', q => q[12] = ['clamp']); ok(/larger on CT/.test(s.res.at(-1).p) && review(s).some(r => r.ok === false && /shunt/.test(r.h)), 'c6 late hydrocephalus');
s = P('c1', q => { q[9].push('labs'); }); ok(review(s).some(r => r.ok && /Repeat the sodium/.test(r.h)), 'sodium recheck credited');
for (const k of QUIZ) ok(k.o.filter(o => o[1]).length === 1 && k.ref.every(r => REFS[r]), 'quiz ' + k.h);
s = create(CASES[0]); while (s.c.days[s.i] < 5) { order(s, 'bp', 'low'); if (!s.sec) { grade(s); act(s, 'coil'); order(s, 'nim', 'q4'); } advance(s); }
act(s, 'salt'); act(s, 'labs'); ok(/Sodium 129/.test(s.res.at(-1).p), 'sodium does not jump the moment salt is given'); advance(s); act(s, 'labs'); ok(/Sodium 136.*up 7 over 2 days/.test(s.res.at(-1).p), 'sodium recheck shows the rise');
s = create(c3); act(s, 'labs'); ok(/normal, but anti-Xa/.test(s.res.at(-1).p), 'a normal INR does not clear apixaban');
s = P('c1', q => q[0] = ['G', ...base, 'coil', ['bp', 'none']]); ok(!s.dvt && review(s).some(r => r.ok && /clots in the legs/.test(r.h)), 'leg compression alone is accepted'); s = P('c1', q => q[0] = ['G', ['nim', 'q4'], ['bp', 'low'], 'coil', ['bp', 'none']]); ok(s.dvt && review(s).some(r => r.ok === false && /clots in the legs/.test(r.h)), 'no clot prevention is flagged');
s = P('c4', q => q[1] = []); ok(!review(s).some(r => r.ok === false), 'c4 without a catheter angiogram is a note, not a miss');
console.log(bad ? bad + ' failed' : 'all passed');
