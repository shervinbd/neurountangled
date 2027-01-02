import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PATTERNS, GROUPS, CAUSES, TESTS, CASES, RECORDED, SOURCES } from '../data.js';
import { SCANS, ODDS } from '../scans.js';
import { LESSONS } from '../lessons.js';
import { drawing } from '../draw.js';
import { FULL, gradePattern, gradeTests, gradeCause, gradeGroup, unsafe, total, rope, pascal } from '../logic.js';
const ids = l => l.map(x => x[0]), refsOk = r => r.every(i => SOURCES[i]), draws = d => !d || !/NaN|undefined/.test(drawing(d));
test('every case uses known ids, real scans and valid sources', () => {
  for (const c of CASES) {
    assert(SCANS[c.id] && ids(PATTERNS).includes(c.pat) && ids(CAUSES).includes(c.cause) && ids(GROUPS).includes(RECORDED[c.id]), c.id);
    for (const t of [...c.need, ...c.key, ...c.proof].flatMap(s => s.split('|')).concat(c.ok, Object.keys(c.res))) assert(TESTS[t], `${c.id} ${t}`);
    for (const n of c.near) assert(ids(CAUSES).includes(n)); for (const g of c.group) assert(ids(GROUPS).includes(g));
    assert(c.rivals.length > 1 && c.rivals.every(x => x.length === 3)); assert(c.sure && TESTS[c.need[0]].w); assert.equal(c.opts.filter(o => o[1]).length, 1); assert(refsOk([...c.ref, ...c.pref])); for (const r of Object.values(c.res)) assert(draws(r.d));
    for (const k of 'dafm') assert(fs.existsSync(new URL(`../scans/${c.id}-${k}.webp`, import.meta.url)));
  }
});
const first = c => c.need.map(s => s.split('|')[0]), at = id => CASES.find(c => c.id === id);
const play = (c, got, prev = 1) => ({ pat: { pts: gradePattern(c, c.pat) }, tests: gradeTests(c, got), cause: gradeCause(c, c.cause, got), group: { pts: gradeGroup(c, c.group[0]) }, prev: { pts: prev } });
test('a perfect run scores full marks and is safe in every case', () => { for (const c of CASES) { const r = play(c, first(c)); assert.equal(total(r), FULL, c.id); assert.deepEqual(unsafe(r), [], c.id); } });
test('leaving out any decisive test costs two points and fails the safety check', () => { for (const c of CASES) for (const k of c.key) { const r = play(c, first(c).filter(t => !k.split('|').includes(t))); assert(r.tests.pts <= 2, `${c.id} ${k}`); assert(unsafe(r).includes('tests'), `${c.id} ${k}`); } });
test('a wrong prevention fails the safety check at 9 points', () => { for (const c of CASES) { const r = play(c, first(c), 0); assert.equal(total(r), 9); assert.deepEqual(unsafe(r), ['prev']); } });
test('a correct guess without evidence is provisional', () => { for (const c of CASES) assert.equal(gradeCause(c, c.cause, ['labs']).pts, 1, c.id); });
test('the workup score', () => { const c = at('lacune'), n = first(c); assert.equal(gradeTests(c, [...n, 'tee']).pts, 3); assert.equal(gradeTests(c, Object.keys(TESTS)).pts, 2); assert.equal(gradeTests(c, ['ecg', 'cta', 'tele']).pts, 3); assert.equal(gradeTests(c, ['ecg', 'labs', 'tele']).pts, 2); assert.equal(gradeTests(c, [...n, 'tte', 'duplex']).pts, 4); for (const x of CASES) assert(gradeTests(x, Object.keys(TESTS)).pts < 4, x.id); });
test('ESUS without rhythm monitoring is only provisional and not safe', () => { const c = at('esus'), n = first(c).filter(t => t !== 'tele' && t !== 'long'), r = play(c, n); assert.equal(r.cause.pts, 1); assert(unsafe(r).includes('tests')); });
test('alternatives are accepted', () => { const c = at('pfo'), n = first(c).map(t => t === 'bubble' ? 'tee' : t); assert.equal(gradeTests(c, n).pts, 4); assert.equal(gradeCause(c, 'pfo', n).pts, 2); });
test('every low-yield test has a reason', () => { for (const c of CASES) for (const t of gradeTests(c, Object.keys(TESTS)).low) assert(TESTS[t].low, t); });
test('RoPE and PASCAL', () => { assert.equal(rope(34, [1, 1, 1, 1, 1]), 9); assert.equal(rope(25, [1, 1, 1, 1, 1]), 10); for (const [a, n] of [[18, 10], [29, 10], [30, 9], [39, 9], [40, 8], [49, 8], [50, 7], [59, 7], [60, 6], [69, 6], [70, 5]]) assert.equal(rope(a, [1, 1, 1, 1, 1]), n, a); assert.equal(pascal(6, true)[0], 'Possible'); assert.equal(pascal(7, true)[0], 'Probable'); assert.equal(pascal(6, false)[0], 'Unlikely'); assert.equal(pascal(7, false)[0], 'Possible'); assert.equal(rope(72, [0, 0, 0, 0, 0]), 0); assert.equal(pascal(9, true)[0], 'Probable'); assert.equal(pascal(9, false)[0], 'Possible'); assert.equal(pascal(3, true)[0], 'Possible'); assert.equal(pascal(3, false)[0], 'Unlikely'); });
test('lessons and the chart', () => { for (const l of LESSONS) { assert(l.scan ? SCANS[l.scan] : l.draw || l.chart, l.t); assert(refsOk(l.ref || [])); for (const [, o] of l.pairs || []) for (const [, k] of o) { assert(SCANS[k], k); for (const s of 'dafm') assert(fs.existsSync(new URL(`../scans/${k}-${s}.webp`, import.meta.url))); } for (const [, d] of l.draw || []) assert(draws(d)); } assert.equal(Object.values(ODDS).flat().reduce((a, b) => a + b), 930); });
