import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CASES, VERDICTS, QUESTIONS } from '../cases.js';
import { LESSONS } from '../lessons.js';
import { CREDITS, REFS } from '../sources.js';
import { CLIPS, RHYTHM } from '../media.js';
import { DRAW, track, mix, beats } from '../draw.js';
import { FULL, MAX, gradeVerdict, inside, holds, total, clock } from '../logic.js';
const here = f => fs.existsSync(new URL('../' + f, import.meta.url)), app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const clipOk = n => { assert(CLIPS[n], n); for (let i = 0; i < Math.ceil(CLIPS[n][2] / 48); i++) assert(here(`clips/${n}-${i}.webp`), n); };
test('cases are complete', () => {
  assert.equal(new Set(CASES.map(c => c.id)).size, CASES.length);
  for (const c of CASES) {
    assert.match(c.id, /^[a-z0-9-]+$/); assert.equal(c.opts.filter(o => o[1]).length, 1, c.id); assert.equal(c.people.length, 2);
    for (const p of c.people) { assert(VERDICTS.some(v => v[0] === p.v)); assert.equal(p.q.length, QUESTIONS.length); assert(p.who && p.t && p.next); }
    for (const r of c.ref) assert(REFS[r], r);
    if (c.rhythm) assert(RHYTHM[c.rhythm] && here(`rhythm/${c.rhythm}.bin`)); else { assert(CREDITS[c.pmc] && c.real, c.id); c.views.forEach(v => clipOk(v[0])); for (const [x, y, a, b] of c.tap.hit) assert(x - a >= 0 && x + a <= 1 && y - b >= 0 && y + b <= 1, c.id); }
  }
});
test('case hints in assignments do not give the finding away', () => { for (const c of CASES) assert.doesNotMatch(c.hint + c.topic, /clot|thromb|vegetation|fibroelast|Lambl|plaque|PFO|fibrillation|aneurysm/i); });
test('all three verdicts are used and the same answer twice does not always win', () => { const n = [0, 0, 0]; CASES.forEach(c => c.people.forEach(p => n[p.v]++)); assert(n.every(x => x >= 6), n); });
test('lessons are complete', () => { for (const l of LESSONS) { assert(l.p.length && l.view.length); for (const v of l.view) v.length > 3 ? assert(v[3] < RHYTHM[v[2]].at.length) : clipOk(v[2]); for (const r of l.ref || []) assert(REFS[r], r); } });
test('every clip names its source, and every clip is used', () => { const from = app.slice(app.indexOf('const FROM'), app.indexOf('const origin')), used = JSON.stringify([CASES, LESSONS]); for (const n of Object.keys(CLIPS)) { assert(from.includes(`'${n}'`), n); assert(used.includes(`"${n}"`), n); } for (const c of CASES) if (c.pmc) assert(from.split(`${c.pmc}: [`)[1].split(']')[0].includes(`'${c.views[0][0]}'`), c.id); });
test('scores', () => { assert.equal(Object.values(MAX).reduce((a, b) => a + b), FULL); assert.deepEqual([[2, 2], [2, 1], [2, 0], [1, 0], [0, 0]].map(([a, b]) => gradeVerdict(a, b)), [2, 1, 0, 1, 2]); assert.equal(total({ read: { pts: 2 }, tap: { pts: 1 }, a: { pts: 2 }, b: { pts: 2 } }), FULL); });
test('taps', () => { const h = [[.5, .5, .1, .1]]; assert(inside(h, .5, .5) && inside(h, .61, .5) && !inside(h, .7, .5)); });
test('proof strips', () => {
  const n = r => RHYTHM[r].at.filter(t => holds(RHYTHM[r].af, t)).length, long = r => Math.max(...RHYTHM[r].af.map(([a, b]) => b - a));
  assert(n('118') >= 49 && n('118') <= 52); assert(n('38') >= 5 && n('38') <= 6); assert.equal(n('05'), 3); assert.deepEqual(RHYTHM['05'].flag.filter(i => !holds(RHYTHM['05'].af, RHYTHM['05'].at[i])), []);
  assert.equal(Math.round(long('118') / 60), 252); assert.equal(Math.round(long('38') / 60), 26); assert(long('05') < 30);
  for (const r of ['118', '38', '05']) assert.equal(fs.statSync(new URL(`../rhythm/${r}.bin`, import.meta.url)).size, RHYTHM[r].at.length * 1280);
});
test('clock', () => { assert.equal(clock(3725), '1 h 02 min'); });

test('every clip has a drawing that runs over all its frames', () => {
  assert.deepEqual(Object.keys(DRAW).sort(), Object.keys(CLIPS).sort());
  const nums = (...a) => { for (const x of a.flat(3)) if (typeof x === 'number') assert(Number.isFinite(x)); };
  const pen = new Proxy({}, { get: (_, k) => k === 'inside' ? (p, f) => { nums(p); f(); } : (...a) => nums(...a) });
  for (const [n, [text, f]] of Object.entries(DRAW)) { assert(text.length > 20); for (let i = 0; i < CLIPS[n][2]; i += .5) f(pen, i); }
});
test('tracks', () => { assert.equal(track('0:0 4:1', 1), .25); assert.equal(track('0:0 4:1', 9), 1); assert.deepEqual(track('0:0,2 2:2,4', 1), [1, 3]); assert.deepEqual(mix('0,0 2,2', '2,2 4,4', .5), [[1, 1], [3, 3]]); });
test('the drawn heart beats as often as the recording', () => {
  for (const r of ['118', '38', '05']) { const b = new Int8Array(fs.readFileSync(new URL(`../rhythm/${r}.bin`, import.meta.url))), R = RHYTHM[r]; let good = 0, all = 0;
    R.at.forEach((t, i) => { const [lo, , hi] = R.trend[Math.min(R.trend.length - 1, t / 60 | 0)]; if (!hi) return; const x = beats(b.subarray(i * 1280, i * 1280 + 1280)), rate = 60 * (x.length - 1) / (x.at(-1) - x[0]); all++; if (rate > lo * .85 && rate < hi * 1.15) good++; }); assert(good / all > .93, `${r}: ${good} of ${all}`); }
});
test('early beats from the database labels land on beats of the strip, and stay out of AF', () => {
  let n = 0, hit = 0; for (const r of ['118', '38', '05']) { const b = new Int8Array(fs.readFileSync(new URL(`../rhythm/${r}.bin`, import.meta.url))), R = RHYTHM[r];
    for (const [i, list] of Object.entries(R.early)) { const x = beats(b.subarray(i * 1280, i * 1280 + 1280)); assert(!R.uneven.includes(+i)); for (const [t, k] of list) { assert(k === 'A' || k === 'V'); assert(!R.af.some(([p, q]) => R.at[i] + t > p && R.at[i] + t < q)); n++; if (x.some(y => Math.abs(y - t) < .15)) hit++; else console.log(r, i, t, k); } } }
  assert(n > 60 && hit / n > .95, `${hit} of ${n}`);
});
test('no source is listed twice', () => { const k = [...fs.readFileSync(new URL('../sources.js', import.meta.url), 'utf8').matchAll(/^  '?([\w-]+)'?: \[/gm)].map(m => m[1]); assert.equal(new Set(k).size, k.length); });
