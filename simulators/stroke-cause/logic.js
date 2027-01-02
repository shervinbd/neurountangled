/* Scoring and the two PFO scores. No page code here, so it can be tested alone. */
import { ALWAYS } from './data.js?v=20261230basis3';
export const MAX = { pat: 2, tests: 4, cause: 2, group: 1, prev: 1 }, FULL = 10;
export const gradePattern = (c, id) => id === c.pat ? 2 : (c.near1 || []).includes(id) ? 1 : 0;
/* 'a|b' means that either test will do */
export const has = (got, spec) => spec.split('|').some(t => got.includes(t));
export const lacks = (got, specs) => specs.filter(s => !has(got, s));
/* A missed baseline test costs one point and a missed decisive one costs two. */
export function gradeTests(c, got) {
  const missed = lacks(got, c.need).map(s => s.split('|')[0]), key = lacks(got, c.key), wanted = [...c.need, ...c.key].flatMap(s => s.split('|'));
  const low = got.filter(t => !wanted.includes(t) && !c.ok.includes(t) && !ALWAYS.includes(t));
  return { missed, key, low, pts: Math.max(0, 4 - missed.length - key.length - (low.length > 2 ? 2 : low.length ? 1 : 0)) };
}
/* A correct cause without the test it rests on is provisional, and earns half. */
export function gradeCause(c, id, got) {
  const short = id === c.cause ? lacks(got, c.proof) : [];
  return { id, short, pts: id === c.cause ? (short.length ? 1 : 2) : c.near.includes(id) ? 1 : 0 };
}
/* The safety check is separate from the score: every decisive test seen, a cause that is right or close, and the right prevention. */
export const unsafe = r => [...(r.tests.key.length ? ['tests'] : []), ...(r.cause.pts ? [] : ['cause']), ...(r.prev.pts ? [] : ['prev'])];
export const gradeGroup = (c, id) => c.group.includes(id) ? 1 : 0;
export const total = r => r.pat.pts + r.tests.pts + r.cause.pts + r.group.pts + r.prev.pts;
/* Kent 2013: age points plus one each for no high blood pressure, no diabetes, no past stroke or TIA, no smoking, infarct in the cortex */
export const rope = (age, facts) => (age < 30 ? 5 : age < 40 ? 4 : age < 50 ? 3 : age < 60 ? 2 : age < 70 ? 1 : 0) + facts.filter(Boolean).length;
/* Kent 2021: high-risk feature = large shunt or atrial septal aneurysm. Then: hazard ratio with closure, its 95% interval, strokes and atrial fibrillation per 100 people. */
export const pascal = (score, feature) => [
  ['Unlikely', 1.14, '0.53 to 2.46', 'no clear difference: 0.7 more strokes per 100 people, with a range from 4 more to 2.6 fewer', '4.4 more per 100 (1.0 to 7.8)'],
  ['Possible', 0.38, '0.22 to 0.65', '2.1 fewer strokes per 100 people (0.6 to 3.6)', '1.5 more per 100 (0.3 to 2.7)'],
  ['Probable', 0.10, '0.03 to 0.35', '2.1 fewer strokes per 100 people (0.9 to 3.4)', '0.7 more per 100 (from 0.4 fewer to 1.7 more)'],
][(score >= 7) + !!feature];
