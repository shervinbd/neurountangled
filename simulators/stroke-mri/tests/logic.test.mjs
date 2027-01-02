// node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { mirror, readAt, spread, MIXED, sureSay, gradeSpot, hits, gradeSignals, gradeRead, total } from '../logic.js';
import { CASES, MIMICS, READS, REAL, NEXT, SOURCES, SIG, LIKE } from '../cases.js';
import { CHAPTERS } from '../lessons.js';
import { paint, curve, nameBleed, nameInfarct, BLEED, DEADS, stageAt } from '../model.js';
const LESSONS = [...CHAPTERS.flatMap(c => c.l), ...MIMICS];
const at = f => new URL('../' + f, import.meta.url);
test('mirror: straight head, tilted head, and back again', () => {
  assert.deepEqual(mirror({ mid: 103.5, ang: 0 }, 60, 100), [147, 100]);
  for (const c of CASES) for (const [x, y] of [[50, 60], [150, 190], [100, 128]]) { const q = mirror(c, ...mirror(c, x, y)); assert.ok(Math.hypot(q[0] - x, q[1] - y) <= 1.5); }
});
test('ADC reading averages the circle and needs enough brain', () => { assert.equal(readAt(() => 804, 9, 9), 800); assert.equal(readAt(() => null, 9, 9), null); assert.equal(readAt((x) => x > 10 ? 900 : null, 9, 9), null); });
test('a tap counts on or near the lesion only', () => { const on = (x, y) => x > 50 && x < 60 && y > 50 && y < 60; assert.ok(hits(on, 55, 55)); assert.ok(hits(on, 45, 55)); assert.ok(!hits(on, 30, 55)); });
test('scores: right answers give 6, another possible age 1 of 2', () => { for (const c of CASES) { const s = gradeSignals(c, c.sig.map(a => a[0])), r = gradeRead(c, c.read); assert.equal(total([{ pts: 1 }, s, r]), 6); for (const n of c.near || []) assert.equal(gradeRead(c, n).pts, n === 'recent' ? 2 : 1); assert.equal(gradeRead(c, 'nothing').pts, 0); } });
test('the infarct model follows the published order', () => {
  assert.ok(curve('adc', 3) < .8 && curve('adc', 72) < .6); assert.equal(curve('adc', 216), 1); assert.ok(curve('adc', 720) > 1.5);
  assert.ok(curve('flair', 3) < 1.06 && curve('flair', 48) > 1.4); assert.ok(curve('dwi', 72) > 1.9 && curve('dwi', 240) > 1.3 && curve('dwi', 2160) < .9);
});
const calm = { t1: .9, t2: 1, fl: 1, ss: 1, adc: 780, dwi: 1 };
test('each made bleed shows the letters of its stage', () => {
  for (const s of BLEED) { const o = [.5, .5, .5]; for (const h of [s.h]) { const p = paint(calm, { kind: 'bleed', h }, 9, 0, 100, 100, 12); const t1 = p.t1 > 1.15 ? 'B' : p.t1 < .6 ? 'D' : 'I', t2 = p.t2 > 1.3 ? 'B' : 'D'; assert.equal(t1 + t2, s.t1 + s.t2, s.t); assert.equal(nameBleed(t1, t2), s); } }
  assert.equal(nameBleed('D', 'B'), null);
  for (const h of [2, 48, 120, 240, 2160]) assert.ok(Math.min(...[-1, 0, .5, 1, 5, 6].map(d => paint(calm, { kind: 'bleed', h }, d, 0, 100, 100, 12).ss)) < .35, 'dark somewhere on T2* at ' + h);
});
test('each made infarct shows the signals of its stage', () => {
  for (const s of DEADS) { const p = paint(calm, { kind: 'infarct', h: s.h }, -99, 1, 100, 100, 12), a = p.adc / 780, dwi = p.dwi > 1.2 ? 'Bright' : 'No', adc = a < .8 ? 'Low' : a < 1.25 ? 'Near' : 'High', fl = p.fl > 1.2 ? 'Bright' : p.fl < .8 ? 'Hole' : 'Normal'; assert.equal(nameInfarct(dwi, adc, fl), s.id, `${s.t} ${dwi} ${adc} ${fl}`); }
});
test('stages cover all times once', () => { for (const l of [BLEED, DEADS]) { assert.equal(l[0].a, 0); for (let i = 1; i < l.length; i++) assert.equal(l[i].a, l[i - 1].b); for (const s of l) assert.equal(stageAt(l, s.h), s); } });
test('nothing changes outside a lesion', () => { const p = paint(calm, { kind: 'none' }, -99, 0, 9, 9, 9); assert.equal(p.t1, .9); assert.equal(p.dwi, 1); });
test('every case, lesson, figure and reference exists', () => {
  for (const c of CASES) { assert.ok(READS.some(r => r[0] === c.read)); assert.equal(c.sig.length, SIG.length); assert.ok(c.z < c.n); assert.equal(!!(c.made || c.none), !!c.real); for (const n of c.next || []) assert.ok(NEXT.some(q => q.id === n)); assert.ok(!c.real || REAL[c.real]); for (const k of 'df') assert.ok(fs.existsSync(at(`scans/${c.id}-${k}.webp`))); for (const l of c.labels) assert.ok(l[2] <= l[3] && l[3] < c.n); }
  for (const k in REAL) { assert.ok(fs.existsSync(at(`real/${k}.webp`))); assert.ok(REAL[k].url && REAL[k].by); }
  for (const c of CASES) { assert.ok(c.alt && c.nih !== 0); if (!c.made) assert.ok(c.nih); }
  for (const l of LESSONS) for (const [, L] of l.flip || []) assert.ok(L.kind !== 'spot' || L.z === l.z, l.t);
  for (const l of LESSONS) assert.ok(l.fig ? REAL[l.fig] : l.c === 'm' ? l.z < 23 : CASES.some(c => c.id === l.c && l.z < c.n), l.t);
  for (const n of NEXT) assert.ok(!n.fig || REAL[n.fig]);
  for (const s of DEADS) assert.ok(CASES.some(c => c.id === LIKE[s.id][0]));
  for (const k of ['t1', 't2', 'f', 's', 'd', 'l', 'v']) assert.ok(fs.existsSync(at(`scans/m-${k}.webp`)));
  for (const x of [...CASES, ...LESSONS]) for (const r of x.ref || []) assert.ok(SOURCES[r]);
});
test('the stated answers match the measured signals', () => { for (const c of CASES.filter(c => !c.none)) { const [d, a] = c.r; if (c.sig[1][0] === 0) assert.ok(a < .9, c.id); if (c.sig[1][0] === 2) assert.ok(a > 1.3, c.id); if (c.sig[0][0] === 0) assert.ok(d > 1.1, c.id); } });

test('an old spot with a hole, and one with only a scar', () => {
  const at = scar => paint({ ...calm, t1: 1 }, { kind: 'spot', x: 50, y: 50, z: 12, r: 6, h: 8760, scar }, -99, 0, 100, 100, 12), hole = at(0), scar = at(1);
  assert.ok(hole.fl < .8 && hole.adc > 1800); assert.ok(scar.fl > 1.4 && scar.adc < 1300 && scar.dwi < 1.6);
  assert.equal(paint(calm, { kind: 'spot', x: 50, y: 50, z: 12, r: 6, h: 30 }, -99, 0, 100, 100, 11).dwi, 1);
});
test('saying that the age is open earns full marks, and a missed lesion earns nothing', () => { for (const c of CASES) { if (['hours', 'week1', 'week2'].includes(c.read)) assert.equal(gradeRead(c, 'recent').pts, 2, c.id); assert.equal(gradeRead(c, 'none').pts, c.none ? 2 : 0); } });

test('the range in the circle uses the same points and flags mixed tissue', () => {
  assert.deepEqual(spread(() => 804, 9, 9), [800, 800]); assert.equal(spread(() => null, 9, 9), null);
  const edge = spread(x => x > 9 ? 2200 : 700, 9, 9); assert.ok(edge[1] - edge[0] > MIXED);
});
test('confidence feedback: high is too much for an age, and nothing is said when it is skipped', () => {
  for (const c of CASES) { const r = gradeRead(c, c.read); assert.equal(sureSay(c, r, ''), ''); for (const h of ['low', 'medium', 'high']) assert.ok(sureSay(c, r, h)); if (['hours', 'week1', 'week2', 'mixed'].includes(c.read)) assert.match(sureSay(c, r, 'high'), /cannot confirm/); if (c.none) assert.match(sureSay(c, r, 'high'), /stays open/); }
});
test('the clean scan is not called a proven DWI-negative infarct', () => { for (const c of CASES.filter(c => c.none)) assert.match(c.sure, /not a proven/); });

test('ADC practice accepts the right place only', () => {
  const m = x => x > 50 && x < 70, on = (x, y) => m(x) && m(y);
  assert.ok(gradeSpot('center', on, 60, 60, 400, [300, 500])); assert.ok(!gradeSpot('center', on, 51, 60, 400, [300, 500])); assert.ok(!gradeSpot('center', on, 60, 60, 900, [300, 1500]));
  assert.ok(gradeSpot('edge', on, 51, 60, 900, [400, 1800])); assert.ok(!gradeSpot('edge', on, 60, 60, 400, [300, 500]));
  assert.ok(gradeSpot('normal', on, 120, 60, 760, [650, 850])); assert.ok(!gradeSpot('normal', on, 73, 60, 760, [650, 850])); assert.ok(!gradeSpot('normal', on, 120, 60, 760, [650, 1800]));
  assert.ok(gradeSpot('fluid', on, 120, 60, 2500, [2300, 2550])); assert.ok(!gradeSpot('fluid', on, 120, 60, 1500, [700, 2550])); assert.ok(!gradeSpot('fluid', on, 60, 60, null, null));
});
test('T2* never stands alone: it is always given as GRE (T2*), or explained', () => {
  for (const f of ['cases.js', 'lessons.js', 'model.js', 'index.html']) for (const m of fs.readFileSync(at(f), 'utf8').matchAll(/.{0,40}T2\*/g)) assert.match(m[0], /GRE \(T2\*$|second name, T2\*$/, `${f}: ${m[0]}`);
});
test('no treatment content', () => {
  for (const f of ['app.js', 'cases.js', 'lessons.js', 'model.js', 'index.html']) assert.doesNotMatch(fs.readFileSync(at(f), 'utf8'), /treatment|thrombectom|thromboly|clot-dissolv|alteplase|tenecteplase|guideline|WAKE-UP|eligib/i, f);
});
test('no review or sourcing status', () => {
  for (const f of ['app.js', 'cases.js', 'lessons.js', 'model.js', 'index.html', 'LICENSE-SCANS.txt']) assert.doesNotMatch(fs.readFileSync(at(f), 'utf8'), /reviewed|validated|sign-off|abstract only|read in full|through PubMed|could not open|last checked|clinician|expert|radiologist/i, f);
});
