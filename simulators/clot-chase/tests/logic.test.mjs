import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { build, flow, about, ARCHES } from '../map.js'; import * as G from '../logic.js'; import { CASES, REFS } from '../cases.js';
const J = JSON.parse(readFileSync(new URL('../arteries.json', import.meta.url)));
const goodWay = s => G.options(s).filter(o => G.leads(s.map, o, s.clot) && !(G.here(s).dir > 0 && o.dir < 0));
/* pushes until something happens other than going on */
const run = (s, dir = 1) => { for (let i = 0; i < 2e5; i++) { const e = G.step(s, .02, dir); if (e && e !== 'enter') return e; } throw new Error('stuck in ' + G.here(s).e); };
const play = s => { for (let i = 0; i < 40; i++) { const e = run(s); if (e === 'clot') return s; assert.equal(e, 'fork', G.here(s).e); const g = goodWay(s); assert.ok(g.length >= 1, 'no way on from ' + G.here(s).e); G.aim(s, g[0].e); } throw new Error('lost'); };

test('arteries join without gaps, in every arch', () => {
  for (const a of Object.keys(ARCHES)) { const m = build(J, a); for (const [n, L] of Object.entries(m.nodes)) { const P = L.map(e => m.edges[e].from === n ? m.edges[e].p[0] : m.edges[e].p.at(-1)); for (const p of P) assert.ok(Math.hypot(...p.map((v, i) => v - P[0][i])) < .6, `${a}: gap at ${n}`); } for (const e of Object.values(m.edges)) { assert.ok(about(e.id)[0]); assert.ok(e.len > 5); } }
});
test('every patient can be treated, without a wrong turn and inside the time', () => {
  for (const c of CASES) { const m = build(J, c.arch, c.thin), s = play(G.start(m, c.entry, c.clot)); assert.ok(c.clot.d < m.edges[c.clot.e].len - 1, c.id); assert.equal(s.wrong.length, 0, c.id); G.inject(s); G.open(s); G.pull(s); assert.equal(s.phase, 'done'); const r = G.result(s); assert.equal(r.stars, 3, `${c.id} ${s.t}`); assert.equal(r.score, 1); console.log(c.id, Math.round(s.t), 'min', s.path.map(x => x.e).join(' ')); }
});
test('there is something to decide in every patient, and wrong openings count once', () => {
  for (const c of CASES) { const m = build(J, c.arch, c.thin), s = G.start(m, c.entry, c.clot); let tried = 0;
    for (let i = 0; i < 60; i++) { const e = run(s); if (e === 'clot') break; assert.equal(e, 'fork'); const good = goodWay(s), bad = G.options(s).filter(o => !good.some(g => g.e === o.e));
      for (const b of bad) { const n = s.wrong.length, len = s.path.length; G.aim(s, b.e); let ev; do ev = G.step(s, .02, 1); while (!ev); assert.equal(ev, 'wrong', `${c.id} ${b.e}`); assert.equal(s.wrong.length, n + 1); do ev = G.step(s, .02, -1); while (ev !== 'fork'); assert.equal(s.path.length, len); tried++; } G.aim(s, good[0].e); }
    assert.ok(tried >= 3, c.id); assert.equal(s.phase, 'clot'); }
});
test('a wire never goes up one carotid by way of the other side', () => {
  const m = build(J), way = e => ({ e, dir: 1 }); assert.equal(G.leads(m, way('lsa'), { e: 'lm1', d: 9 }), false); assert.equal(G.leads(m, way('lcca'), { e: 'lm1', d: 9 }), true); assert.equal(G.leads(m, way('leca'), { e: 'lm1', d: 9 }), false);
  for (const v of ['lsa', 'bct']) assert.equal(G.leads(m, way(v), { e: 'ba', d: 9 }), true); const x = build(J, 'lva', ['rva']); assert.equal(G.leads(x, way('bct'), { e: 'ba', d: 9 }), false); assert.equal(G.leads(x, way('lva'), { e: 'ba', d: 9 }), true);
});
test('order of the openings from the groin', () => {
  const met = (a, thin) => { const s = G.start(build(J, a, thin), 'groin'), L = []; while (true) { const e = run(s); if (e === 'end') return L; const o = G.options(s), on = o.find(x => x.dir < 0) || o.find(x => x.e === 'aao'); L.push(o.filter(x => x.e !== on?.e).map(x => x.e).join()); if (!on) return L; G.aim(s, on.e); } };
  assert.deepEqual(met('usual').slice(1), ['lsa', 'lcca', 'bct']); assert.deepEqual(met('shared').slice(1), ['lsa', 'bct1']); assert.deepEqual(met('lva').slice(1), ['lsa', 'lva', 'lcca', 'bct']); assert.deepEqual(met('arsa').slice(1), ['rsa', 'lsa', 'lcca', 'rcca']);
});
test('contrast follows the blood and stops at the clot', () => {
  const m = build(J), f = flow(m, 'lcca', 20, { e: 'lm1', d: 16 }); for (const e of ['lica', 'leca', 'la', 'lm1']) assert.ok(f.A.has(e), e); for (const e of ['lm2i', 'lm2s', 'rcca', 'ba', 'dao']) assert.ok(!f.A.has(e), e);
  const o = flow(m, 'lcca', 20, null); assert.ok(o.A.has('lm2i')); assert.ok(o.B.size > f.B.size + 40); const v = flow(m, 'rva', 9, null); assert.ok(v.A.has('lpca') && v.A.has('rpca') && !v.A.has('lva'));
});
test('the clock and the score', () => {
  const s = G.start(build(J), 'groin', CASES[0].clot); s.phase = 'done'; s.t = 20; assert.deepEqual([G.result(s).stars, G.result(s, false).stars, G.result(s, false).score], [3, 2, .8]); s.t = 40; s.wrong = ['lsa']; assert.deepEqual([G.result(s).stars, G.result(s).score], [1, .7]);
});
test('the text', () => {
  assert.equal(new Set(CASES.map(c => c.id)).size, CASES.length); for (const c of CASES) { assert.ok(c.known || c.plan && c.clotName, c.id); for (const n of c.cite || []) assert.ok(REFS[n]); assert.ok(!/—|–/.test(JSON.stringify(c)), c.id); assert.match(c.exam, /NIHSS \d+/); }
});
