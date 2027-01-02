import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync as rd, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
const need = createRequire(import.meta.url), dir = new URL('../', import.meta.url), text = f => rd(new URL(f, dir), 'utf8');
globalThis.window = globalThis;
for (const f of ['brain/data.js', 'logic.js', 'cases.js', 'content.js']) need('../' + f);
const { read, crisis, patient, PACE, exam, edema, offLine, toHours, toSlider, pressure, STOPS } = Logic, peak = 96, at = (b, k, h) => read(BRAINS[b], k, h);

test('nothing has moved at the start', () => {
  for (const b of ['young', 'old']) for (const k of ['part', 'mca', 'ica', 'cbl']) { const r = at(b, k, 0); assert.equal(r.pineal + r.septum + r.dark, 0); assert.equal(r.level, 0); assert.ok(Math.abs(r.ratio - 1) < .03, 'the two sides start alike'); }
});
test('swelling peaks on day 4 and settles', () => {
  for (const k of ['mca', 'ica']) { const v = STOPS.map(h => at('young', k, h).pineal); assert.equal(STOPS[v.indexOf(Math.max(...v))], peak); assert.ok(v.at(-1) < v[STOPS.indexOf(peak)] / 2); }
});
test('shift stays inside the published ranges', () => {
  const m = at('young', 'mca', peak); assert.ok(m.pineal >= 8 && m.pineal <= 13, 'Ropper: 8 to 13 mm in coma'); assert.ok(m.septum > m.pineal, 'the septum moves further');
  assert.equal(m.level, 3); assert.equal(at('young', 'mca', 24).level, 0); assert.ok(at('young', 'mca', 24).ratio < .5, 'fluid ratio under a half at 24 h');
});
test('a smaller infarct or a shrunken brain shifts less', () => {
  for (const b of ['young', 'old']) assert.ok(at(b, 'part', peak).pineal < at(b, 'mca', peak).pineal && at(b, 'mca', peak).pineal < at(b, 'ica', peak).pineal);
  for (const k of ['part', 'mca', 'ica']) assert.ok(at('old', k, peak).septum < at('young', k, peak).septum);
});
test('the cerebellar patient is awake on day 1 and worst after day 3, without a midline shift', () => {
  assert.equal(at('young', 'cbl', 24).level, 0); assert.ok(at('young', 'cbl', 72).level >= 2); assert.equal(at('young', 'cbl', peak).level, 3); assert.ok(at('young', 'cbl', peak).pineal < 1);
});
test('after stupor nobody wakes by themselves', () => {
  for (const b of ['young', 'old']) for (const k of ['part', 'mca', 'ica', 'cbl']) for (const p of Object.values(PACE)) {
    const c = crisis(BRAINS[b], k, p); if (c === null) continue;
    let worst = 0; for (let h = c; h <= 336; h += 2) { const { r } = patient(BRAINS[b], k, h, p); assert.ok(r.level >= Math.max(2, worst), `${b} ${k} ${h}`); worst = r.level; }
  }
  for (const k of ['mca', 'ica', 'cbl']) assert.ok(crisis(BRAINS.young, k) > 24);
});
test('the first warning comes before the crisis', () => {
  for (const b of ['young', 'old']) for (const k of ['part', 'mca', 'ica', 'cbl']) for (const p of Object.values(PACE)) { const w = Logic.warning(BRAINS[b], k, p), c = crisis(BRAINS[b], k, p); if (c !== null) assert.ok(w !== null && w < c); }
  assert.ok(Logic.warning(BRAINS.old, 'cbl') !== null && crisis(BRAINS.old, 'cbl') === null);
});
test('the fluid ratio is the plain ratio of the two sides, as in Dhar 2021', () => {
  const b = BRAINS.young.runs.mca.at[4], r = at('young', 'mca', peak); assert.ok(Math.abs(r.ratio - (b.cL + b.lvL) / (b.cR + b.lvR)) < 1e-9);
});
test('the cerebellum grows for two days, then stays near a plateau, unlike the hemisphere', () => {
  const g = (k, h) => at('young', k, h).s; assert.ok(g('cbl', 48) >= .7 && g('cbl', 168) === 1 && g('mca', 168) < .9 && g('mca', 24) < g('cbl', 24));
  const c = crisis(BRAINS.young, 'cbl'); const first = n => { let h = 0; while (at('young', 'cbl', h).level < n) h += .5; return h; };
  assert.ok(c <= 72 && first(1) >= 48 && first(3) - first(1) <= 24, 'Hornig: first signs on the third day, coma within 24 hours of them');
});
test('every level has a full exam', () => {
  for (const k of ['part', 'mca', 'ica', 'cbl']) for (let level = 0; level < 4; level++) for (const [n, v] of exam(k, { level, pineal: 5 }).rows) assert.ok(n && v);
});
test('every face shows the signs of its exam, and has its pictures', () => {
  const states = JSON.parse(text('face/states.json')), used = new Set();
  for (const b of ['young', 'old']) for (const k of ['part', 'mca', 'ica', 'cbl']) for (let h = 0; h <= 336; h += 1) {
    const r = patient(BRAINS[b], k, h).r, e = exam(k, r), n = Logic.portrait(e, b), s = states[n]; used.add(n);
    assert.deepEqual(s, { level: r.level, lids: e.lids, gaze: e.gaze, pupils: e.pupils.map(x => +(3.5 * x).toFixed(2)), weak: e.droop, old: b === 'old' });
  }
  assert.deepEqual([...used].sort(), Object.keys(states).sort());
  for (const n of used) for (const v of ['face', 'eyes']) assert.ok(existsSync(new URL(`face/${n}-${v}.webp`, dir)), n);
});
test('EDEMA score, line distance, clock and pressure', () => {
  assert.equal(edema({ cistern: 1, glucose: 1, none: 1, first: 1, shift: 4 }), 14); assert.equal(edema({}), 0);
  assert.equal(offLine([0, 0], [0, 10], [3, 5]), 3);
  for (const h of [0, 7, 24, 60, 100, 336]) assert.ok(Math.abs(toHours(toSlider(h)) - h) < 1e-6);
  assert.ok(pressure(20, 40) < 15 && pressure(70, 40) > 60);
});
test('practice cases are complete', () => {
  assert.equal(CASES.length, 7); assert.equal(new Set(CASES.map(c => c.id)).size, 7);
  for (const c of CASES) { assert.ok(existsSync(new URL(`scans/${c.file}.webp`, dir)), c.file); assert.ok(c.start >= 0 && c.start < 18);
    for (const q of c.q) { assert.ok(q.o.length >= 2 && q.o[q.a] && q.w, q.t); assert.equal(new Set(q.o).size, q.o.length); }
    if (c.line && /\d/.test(c.line.text)) { const n = c.line.text.match(/[\d.]+/g).map(Number), d = offLine(c.line.a, c.line.b, c.line.p) * c.mm; assert.ok(d > n[0] - 1.5 && d < (n[1] ?? n[0]) + 1.5, `${c.id}: ${d.toFixed(1)} mm, says ${c.line.text}`); } }
});
test('references are all cited and all exist', () => {
  const page = text('index.html') + text('app.js') + (text('content.js') + text('treatment.js').replace(/\bref:(\d+)/g, 'c($1)')).replace(/\bc\((\d+)\)/g, '#refs">[$1]');
  const used = new Set([...page.matchAll(/#refs">\[(\d+)\]/g)].map(m => +m[1]));
  assert.deepEqual([...used].sort((a, b) => a - b), REFS.map((_, i) => i + 1));
  for (const r of REFS) assert.match(r, /doi\.org\/10\./);
});
test('surgery trials: the counts give the published results', () => {
  const { T, share, sum } = need('../treatment.js'), of = (t, g) => ['surgery', 'medical'].map(k => share(T[t][k], g).p);
  assert.deepEqual([sum(T.under.surgery), sum(T.under.medical), sum(T.over.surgery), sum(T.over.medical)], [51, 42, 47, 62]);
  assert.deepEqual([of('under', 'alive'), of('under', 'four'), of('under', 'three')], [[78, 29], [75, 24], [43, 21]], 'Vahedi 2007');
  assert.deepEqual([of('over', 'alive'), of('over', 'three')], [[57, 24], [6, 5]], 'DESTINY II at 12 months');
});
test('wording', () => {
  const all = ['index.html', 'content.js', 'app.js', 'cases.js', 'logic.js', 'treatment.js'].map(text).join('\n');
  assert.doesNotMatch(all, /not (been )?(peer.)?reviewed|abstract only|we recommend/i);
});
