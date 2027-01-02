import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVERS, START, path, fewer, span, clock } from '../logic.js';
import { WAITS, BESIDE, ASKS, GAPS, VERDICTS, FIXES } from '../content.js';
import { REFS, short } from '../refs.js';
const go = s => path({ ...START, ...s });

test('the shortest path is the shortest', () => {
  for (const [place] of LEVERS[0].options) for (const [ride] of LEVERS[1].options) for (const [call] of LEVERS[2].options) assert.ok(go({ place, ride, call }).puncture >= path(START).puncture, `${place} ${ride} ${call}`);
});
test('language and insurance never move the clock', () => {
  for (const [lang] of LEVERS[3].options) for (const [cover] of LEVERS[4].options) assert.equal(go({ lang, cover }).puncture, path(START).puncture);
});
test('each answer agrees with the model', () => {
  const later = id => { const a = ASKS.find(x => x.id === id); return go(a.to).puncture - go(a.from).puncture; };
  assert.ok(Math.abs(later('path-place') - 180) < 20); assert.ok(later('path-ride') > 60);
  assert.ok(Math.abs(later('path-ahead') - 20) < 5);
  const late = go(ASKS.find(x => x.id === 'path-late').to); assert.equal(late.drug, 'no'); assert.equal(late.evt, 'late');
  assert.equal(go({ place: 'rural' }).drug, 'yes'); assert.equal(go({ place: 'rural' }).evt, 'early');
  assert.equal(later('path-lang'), 0); assert.equal(later('path-cover'), 0);
});
test('a car reaches a hospital sooner, as the answer says', () => assert.ok(go({ ride: 'car' }).arrive < path(START).arrive));
test('steps built on published data have a source and assumptions have none', () => {
  for (const [place] of LEVERS[0].options) for (const [ride] of LEVERS[1].options) for (const x of go({ place, ride }).steps) { assert.ok(['published', 'estimate', 'illustrative'].includes(x.basis)); assert.equal(x.refs.length > 0, x.basis !== 'illustrative', x.label); if (x.id === 'dido') assert.equal(x.basis, 'estimate'); }
});
test('the outcome uses the published slope and gives no number after 270 minutes', () => {
  assert.equal(fewer(206, 146), 4); assert.equal(fewer(270, 146), 8); assert.equal(fewer(271, 146), null); assert.equal(fewer(146, 146), 0);
  assert.equal(go({ place: 'rural' }).puncture > 270, true);
});
test('times read well', () => { assert.equal(span(60), '1 h'); assert.equal(span(83), '1 h 23 min'); assert.equal(clock(180), '12:00\u00a0PM'); assert.equal(clock(83), '10:23\u00a0AM'); });
test('every source exists and is used', () => {
  const used = new Set([...WAITS, ...Object.values(BESIDE).flatMap(Object.values).filter(Boolean), ...ASKS, ...GAPS, ...GAPS.flatMap(g => g.charts), ...FIXES].flatMap(x => x.refs || []));
  for (const [place] of LEVERS[0].options) for (const [ride] of LEVERS[1].options) for (const x of go({ place, ride }).steps) x.refs.forEach(r => used.add(r));
  used.add('guideline');
  for (const k of used) assert.ok(REFS[k], k);
  for (const k of Object.keys(REFS)) { assert.ok(used.has(k), `unused ${k}`); assert.match(short(k), /, (19|20)\d\d$/); }
});
test('ratios sit inside their ranges, and ids are unique', () => {
  for (const c of [...GAPS, ...FIXES].flatMap(g => g.charts)) if (c.kind !== 'pairs' && c.kind !== 'facts') for (const r of c.rows) if (r[2] != null) assert.ok(r[2] <= r[1] && r[1] <= r[3], `${c.t || c.cap}: ${r[0]}`);
  const ids = [...ASKS, ...GAPS, ...FIXES].map(x => x.id); assert.equal(new Set(ids).size, ids.length); assert.equal(ids.length, 23);
  for (const f of FIXES) { assert.ok(VERDICTS[f.v]); assert.equal(f.d.length, 4, f.id); }
  for (const k of Object.keys(VERDICTS)) assert.ok(FIXES.some(f => f.v === k), k);
  for (const c of GAPS.flatMap(g => g.charts)) assert.equal(c.d?.length, 4, c.t);
});
