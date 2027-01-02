import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as L from '../logic.js'; import { FIND, READ, SITES, SOURCES, LAB, AVM_SITES, MRA, DSA } from '../cases.js';
const near = (a, b, e = .01) => assert.ok(Math.abs(a - b) < e, `${a} vs ${b}`), root = new URL('..', import.meta.url), has = f => fs.existsSync(new URL(f, root));

test('PHASES points and risk', () => {
  assert.deepEqual([L.phases({ mm: 5, site: 'ica' })].map(p => [p.score, p.risk])[0], [0, '0.4']);
  const p = L.phases({ mm: 7, site: 'aca', age: 70, htn: true, sah: true, pop: 'jp' }); assert.equal(p.score, 3 + 4 + 1 + 1 + 1 + 3); assert.equal(p.risk, '17.8');
  assert.equal(L.phases({ mm: 6.9, site: 'mca' }).score, 2); assert.equal(L.phases({ mm: 7, site: 'mca' }).risk, '1.3'); assert.equal(L.phases({ mm: 10, site: 'post' }).risk, '5.3'); assert.equal(L.phases({ mm: 20, site: 'ica', pop: 'fi' }).score, 15);
});
test('ELAPSS points and risk', () => {
  const base = { mm: 2, site: 'ica', age: 60 }; assert.equal(L.elapss(base).score, 1); assert.equal(L.elapss({ ...base, sah: true }).score, 0);
  assert.deepEqual([61, 65, 66, 95, 96, 99].map(age => L.elapss({ ...base, age }).score - 1), [1, 1, 2, 7, 8, 8]);
  assert.equal(L.elapss({ mm: 10, site: 'post', age: 96, pop: 'fi', shape: 'irregular' }).score, 1 + 5 + 8 + 7 + 22 + 4);
  const r = L.elapss({ mm: 5, site: 'mca', age: 50 }); assert.deepEqual([r.score, r.y3, r.y5], [14, '11.7', '19.3']);
});
test('unknown facts give a range, and known facts one figure', () => {
  const q = { mm: 13, site: 'ica', shape: 'irregular', age: null, htn: null, sah: null, pop: null }, p = L.span('phases', q), e = L.span('elapss', q);
  assert.deepEqual([p.lo.score, p.hi.score, p.known], [6, 14, false]); assert.deepEqual([p.lo.risk, p.hi.risk], ['1.7', '17.8']); assert.deepEqual([e.lo.score, e.hi.score], [26, 42]);
  const k = L.span('phases', { ...q, age: 55, htn: false, sah: false, pop: 'na' }); assert.ok(k.known); assert.equal(k.lo.risk, k.hi.risk);
});
test('largest diameter includes the lobes', () => { for (const s of ['smooth', 'irregular', 'daughter']) for (const mm of [2, 7, 28]) { const [a, b] = L.sacParts(mm, s); near(b ? Math.hypot(b.along, b.side) + a.r + b.r : 2 * a.r, mm, mm * .02); } });
test('opening a practice case in the lab carries only the published age', () => { const t = fs.readFileSync(new URL('app.js', root), 'utf8').match(/Object\.assign\(L, \{ site: c\.lab[^}]*\}/)[0]; assert.match(t, /age: c\.age \?\? null/); for (const k of ['htn', 'sah', 'pop']) assert.match(t, new RegExp(k + ': null')); assert.ok(!FIND.find(c => c.id === '417').lab); });
test('AVM rates and factors', () => { const m = L.RATES.first[0]; assert.deepEqual([m.v, m.lo, m.hi], [1.4, 1.2, 1.64]); near(159 / 11339 * 100, m.v, .01); assert.deepEqual(L.RATES.again.map(r => r.v), [4.8, 4.5]); assert.deepEqual(L.marsFactors({ cerebellum: 1 }).map(f => !!f.on), [true, false, false]); });
test('cohort rates', () => { assert.equal(L.isuia({ site: 'mca', mm: 6 }), '0'); assert.equal(L.isuia({ site: 'pcom', mm: 6 }), '2.5'); assert.equal(L.isuia({ site: 'post', mm: 25 }), '50'); assert.equal(L.isuia({ site: 'ica', mm: 13 }), '14.5'); assert.equal(L.ucas(2), null); assert.equal(L.ucas(9)[0], '1.69'); assert.equal(L.ucas(25)[0], '33.40'); assert.deepEqual(L.ucas(6, 'mca'), ['0.31', '0.10 to 0.96']); assert.equal(L.ucas(30, 'mca'), null);
  for (const r of Object.values(L.UCAS).flat()) if (r[1]) { const [a, b] = r[1].split(' to ').map(Number); assert.ok(a < +r[0] && +r[0] < b); near(Math.sqrt(a * b) / r[0], 1, .12); }
  L.PHASES_CI.forEach((c, i) => { const [a, b] = c.split(' to ').map(Number); assert.ok(a < +L.PHASES_RISK[i] && +L.PHASES_RISK[i] < b); }); });
test('Spetzler-Martin', () => { const g = (cm, eloquent, deep) => L.spetzler({ cm, eloquent, deep }).roman; assert.deepEqual([g(2.9, 0, 0), g(3, 0, 0), g(6, 1, 0), g(6.5, 1, 1), g(2, 1, 1)], ['I', 'II', 'III', 'V', 'III']); assert.equal(L.spetzler({ cm: 2, eloquent: 1, deep: 0 }).cls, 'A'); });
test('bleeding over years', () => { near(L.over(1.4, 10), 13.06, .02); near(L.over(4.8, 10), 38.12, .02); near(L.over(1.4, 0), 0); });
test('turning: front shows the right side of the body on the left, and half a turn mirrors it', () => {
  const p = { x: 30, y: 10, z: 5 }; assert.equal(L.project(p, 0).x, -30); near(L.project(p, 12).x, 10); near(L.project(p, 24).x, 30); near(L.project(p, 36).x, -10); for (let a = 0; a < 24; a++) near(L.project(p, a).x, -L.project(p, a + 24).x); assert.equal(L.facing(12), 'Right side'); assert.deepEqual(L.edges(0), ['R', 'L']); assert.deepEqual(L.edges(12), ['back', 'front']);
});
test('aneurysm cases are complete', () => { for (const c of FIND) { assert.ok(has(`img/${c.id}.webp`)); const n = MRA[c.id].les.length; if (c.none) { assert.equal(n, 0); continue; } if (c.many) { assert.equal(n, c.many.length); c.cals.forEach(([, a, b, d, e], i) => { near(Math.hypot(d - a, e - b), c.mms[i], .3); assert.ok(c.many[i].includes(`${c.pubs[i]} mm`) && c.notes[i].includes(`${c.pubs[i]} mm`) && c.notes[i].includes(`${c.mms[i]} mm`) && has(`img/${c.id}z${i + 1}.webp`)); }); assert.equal(c.cals.length, n); continue; } assert.equal(n, 1); assert.ok(SITES[c.site] && has(`img/${c.id}z1.webp`)); const [, a, b, d, e] = c.cal; near(Math.hypot(d - a, e - b), c.mm, .7); if (c.lab) assert.ok(LAB[c.lab] || c.lab === 'ica');
    const l = MRA[c.id].les[0]; if (c.side === 'left') assert.ok(l.x < -3); if (c.side === 'right') assert.ok(l.x > 3); } });
test('AVM cases are complete', () => { for (const c of READ) { assert.ok(SOURCES[c.src]); for (const [p] of c.pics) assert.ok(DSA[p] && has(`img/${p}.webp`)); for (const s of c.steps) { if (s.tap && !s.many) assert.ok(c.pics.every(([p]) => DSA[p].m[s.tap])); if (s.many) assert.ok(DSA[c.pics[0][0]].m.a1 && DSA[c.pics[0][0]].m.a2); if (s.o) assert.ok(s.o.some(o => o[0] === s.a)); } } });
test('AVM lab sites have vessels', () => { const v = JSON.parse(fs.readFileSync(new URL('data/veins.json', root))); for (const k of Object.keys(AVM_SITES)) assert.ok(v.sites[k]); });
test('wording stays with finding, grading and the natural course', () => { for (const f of ['index.html', 'cases.js', 'app.js']) { const t = fs.readFileSync(new URL(f, root), 'utf8'); assert.doesNotMatch(t, /not (yet )?reviewed|abstract only|should be treated|we recommend|recommended|\u2014/i, f); } });
test('no blue backgrounds', () => { const c = fs.readFileSync(new URL('style.css', root), 'utf8'); assert.doesNotMatch(c, /1745a8|7fa6ff|0b1020|--blue/); assert.match(c, /--head:#2a2a2c/); });
test('a fact the score does not use never leaves it open', () => {
  const k = { mm: 5, site: 'mca', shape: 'smooth', age: 55, htn: false, sah: false, pop: 'na' };
  assert.ok(L.span('phases', { ...k, shape: null }).known); assert.ok(L.span('elapss', { ...k, htn: null }).known); assert.ok(!L.span('phases', { ...k, htn: null }).known); assert.ok(!L.span('elapss', { ...k, shape: null }).known);
  const u = { ...k, shape: null, age: null, htn: null, sah: null, pop: null }; assert.deepEqual([L.span('phases', u).lo.risk, L.span('phases', u).hi.risk, L.span('elapss', u).lo.y5, L.span('elapss', u).hi.y5], ['0.4', '5.3', '19.3', '60.8']);
});
test('a population outside the score gets no figure', () => { const k = { mm: 5, site: 'mca', shape: 'smooth', age: 55, htn: false, sah: false }; assert.deepEqual(['na', 'jp', 'fi', 'cn', 'else', null].map(pop => [L.span('phases', { ...k, pop }).fits, L.span('elapss', { ...k, pop }).fits].map(Number).join('')), ['11', '11', '11', '01', '00', '11']); });
test('the oldest ELAPSS age group is in reach', () => { const k = { mm: 5, site: 'mca', shape: 'smooth', age: null, htn: false, sah: false, pop: 'na' }; assert.equal(L.span('elapss', k).hi.score, 14 + 8); assert.match(fs.readFileSync(new URL('app.js', root), 'utf8'), /id="age" min="20" max="100"/); });
test('half millimeters go with the lower group', () => { assert.equal(L.ISUIA_BANDS[L.isuiaBand(12.5)], '7 to under 13 mm'); assert.equal(L.ISUIA_BANDS[L.isuiaBand(24.5)], '13 to under 25 mm'); assert.equal(L.ucas(6.5)[0], '0.50'); });
test('cut-offs within 1 mm', () => { assert.deepEqual([6, 5, 8.5, 9, 12, 16].map(m => L.crossed(m).map(c => c[0]).join()), ['7', '5', '', '10', '13', '']); });
test('grade range when eloquence or drainage is not known', () => { const g = (cm, eloquent, deep) => { const r = L.gradeRange({ cm, eloquent, deep }); return `${r.roman} ${r.cls}`; }; assert.deepEqual([g(3, 1, 0), g(3, null, 0), g(2, null, null), g(7, 1, null)], ['III B', 'II to III A or B', 'I to III A or B', 'IV to V C']); });
test('the two sizes of a practice case', () => { const at = (mm, x) => ({ mm, site: 'aca', shape: 'smooth', age: 55, htn: false, sah: false, pop: 'na', ...x }); assert.deepEqual([6, 7.5].map(mm => { const p = L.phases(at(mm)), e = L.elapss(at(mm)); return [p.score, p.risk, e.score]; }), [[4, '0.9', 11], [7, '2.4', 14]]); assert.deepEqual(L.ucas(7.5, 'acom'), ['1.97', '0.82 to 4.76']); assert.equal(L.phases(at(6.7)).score, 4); for (const c of FIND) if (c.lab) assert.ok(c.pub >= 2); const m = L.phases(at(5, { site: 'mca' })); assert.deepEqual([m.score, m.risk], [2, '0.4']); assert.equal(L.phases(at(5, { age: 70 })).score - L.phases(at(5, { age: 69 })).score, 1); });
