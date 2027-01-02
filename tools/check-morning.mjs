/* Checks the morning reports: every question, scan, picture, case and source that they name has to exist. node tools/check-morning.mjs. tools/build.py runs it. */
import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs';
const R = new URL('../', import.meta.url), J = f => JSON.parse(readFileSync(new URL(f, R))), here = f => assert(existsSync(new URL(f, R)), `no file ${f}`);
const { REPORTS, REFS, TOPICS } = await import(new URL('assets/lecture/morning-reports.js', R)), { KIND } = await import(new URL('assets/lecture/scan.js', R)), B = J('teach/questions.json'), C = J('teach/cases.json');
const LICENSED = readFileSync(new URL('assets/board.js', R), 'utf8').match(/const LICENSE = \{(.*?)\};/)[1];
assert.equal(new Set(REPORTS.map(r => r.id)).size, REPORTS.length, 'two reports with one id');
for (const r of REPORTS) {
  const say = t => `${r.id}: ${t}`; for (const k of ['id', 'topic', 't', 'who', 'lead', 'big']) assert(r[k], say(`no ${k}`));
  assert(!r.t.toLowerCase().includes(r.topic.toLowerCase()), say('its name on the screen gives the diagnosis away')); assert(r.facts.length && r.facts.length < 6 && r.think.length === 2 && r.points.length > 1 && r.points.length < 4, say('facts, think or points'));
  assert(C[r.sim[0]]?.cases?.some(c => c[0] === r.sim[1]), say(`no case ${r.sim}`)); assert(r.src.length && r.src.every(k => REFS[k]), say('a source is missing'));
  assert(r.scan.ask && r.scan.find && LICENSED.includes(`'${r.scan.credit[2]}'`), say('scan')); for (const [f] of r.scan.p || []) here(f); for (const [k, z] of r.scan.k || []) { assert(KIND[k] && z < KIND[k].n, say(`no scan ${k}`)); KIND[k].files.forEach(f => here('simulators/' + f)); }
  if (r.scan.mark != null) assert(KIND[r.scan.k[r.scan.mark][0]].clot, say('nothing to mark on this scan'));
  assert.equal(r.q.length, 3, say('three questions')); assert(!r.q[r.one ?? 1].talk, say('the question of a 5-minute report has no answers to choose from'));
  for (const q of r.q) if (q.r) { const [s, i] = q.r.split('/'), x = B[s]?.find(x => x.i === i); assert(x && !x.x, say(`no question ${q.r}`)); (x.p || []).forEach(([f]) => here(f)); } else if (q.talk) assert.equal(q.talk.length, 2, say('talk')); else assert(q.q && q.why && q.o.length > 2 && new Set(q.o).size === q.o.length && q.o[q.a], say('question'));
}
const used = new Set(REPORTS.flatMap(r => r.src)); for (const k in REFS) assert(used.has(k), `source ${k} is not used`);
console.log(`Morning reports: ${REPORTS.length} on ${TOPICS.length} topics`);
