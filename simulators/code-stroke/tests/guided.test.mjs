import test from 'node:test'; import assert from 'node:assert/strict';
import { CASES } from '../cases.js'; import { create, tick, failures } from '../engine.js';
import { guide, run, pick, answer, go, paused, times, PLANS } from '../guided.js';
const c = CASES.find(x => x.id === 'pressure');
/* Plays one path. path: for each decision [option, go ahead when questioned]. */
export function play(path, kase = c) {
  const s = create(kase, true), g = guide(s); let n = 0;
  for (let guard = 0; !s.over && guard < 5000; guard++) {
    run(g); if (g.ask) { const [k, f] = path[g.ask.k] || [0, 0]; pick(g, Math.min(k, g.ask.o.length - 1)); n++; if (g.stop) answer(g, f); assert.ok(g.note); go(g); assert.ok(!paused(g)); continue; } tick(s, .25);
  } return { s, g, n };
}
test('the best guided run is safe and meets the goals', () => { const { s, g } = play({}); assert.ok(s.over); assert.deepEqual(failures(s), []); assert.deepEqual([s.harm, s.waste, s.stops], [[], [], []]); assert.equal(g.picks.length, 6); assert.ok(g.picks.every(p => p.ok)); for (const [t, v, goal] of times(s)) assert.ok(v <= goal, `${t} ${v}`); });
test('every path through the guided case ends, with a groin puncture unless there was a hemorrhage', () => {
  let bled = 0; const best = play({}).s.at.punct;
  for (const a of [[0], [1, 0], [1, 1], [2]]) for (const b of [[0], [1], [2]]) for (const d of [[0], [1, 0], [1, 1], [2]]) for (const x of [[0], [1], [2]]) for (const e of [[0], [1], [2]]) for (const l of [[0], [1, 0], [1, 1], [2], [3]]) for (const r of l[1] ? [[0], [1], [2]] : [[0]]) {
    const { s, g } = play({ first: a, blood: b, goal: d, artery: x, evt: e, lytic: l, bleed: r }), id = JSON.stringify([a, b, d, x, e, l, r]);
    assert.ok(s.over, id); assert.ok(s.t < 120, `${id} ${s.t}`); assert.ok(g.picks.length >= 6, `${id} ${g.picks.length}`); assert.equal(new Set(g.picks.map(p => p.k)).size, g.picks.length, id);
    if (s.event) { bled++; assert.ok(l[1], id); assert.ok(g.picks.at(-1).k === 'bleed', id); assert.ok(s.log.some(q => q.title === 'The patient is stable'), id); }
    else { assert.ok(s.at.punct >= best - .6, `${id} ${s.at.punct}`); assert.equal(!!s.lytic, l[0] !== 3, id); if (l[0] !== 3) assert.equal(s.lytic.mg, 17.5, id); assert.deepEqual(failures(s), [], id); }
  } assert.ok(bled > 100);
});
test('each wrong turn costs something', () => {
  const best = play({}).s, T = p => play(p).s; assert.ok(T({ first: [2] }).st.ct > best.st.ct + 3); assert.ok(T({ evt: [1] }).at.punct > best.at.punct + 8); assert.ok(T({ evt: [2] }).at.punct > best.at.punct + 3);
  assert.ok(T({ goal: [2] }).lytic.t > best.lytic.t); assert.ok(T({ lytic: [2] }).lytic.t > best.lytic.t + 10); assert.ok(T({ goal: [1, 1] }).harm.some(h => h.k === 'starve')); assert.equal(T({ lytic: [1, 1] }).event, 'bleed'); assert.ok(T({ lytic: [1, 1], bleed: [2] }).t > T({ lytic: [1, 1] }).t);
});
/* ---------- the other codes ---------- */
import { review } from '../engine.js';
/* As play, but the choice is made by a function: choose(ask) gives [option, go ahead when questioned]. */
function follow(kase, choose) {
  const s = create(kase, true), g = guide(s);
  for (let i = 0; !s.over && i < 5000; i++) { run(g); if (g.ask) { const [k, f] = choose(g.ask); pick(g, k); if (g.stop) answer(g, f); assert.ok(g.note, kase.id); go(g); assert.ok(!paused(g)); continue; } tick(s, .5); }
  return { s, g };
}
const right = a => [a.o.findIndex(o => o.ok), false];
for (const kase of CASES) {
  test(`${kase.id}: the best guided run also completes the full review`, () => {
    const { s, g } = follow(kase, right); assert.ok(s.over); assert.deepEqual(failures(s), []); assert.deepEqual([s.harm, s.waste, s.stops], [[], [], []]); assert.ok(g.picks.every(p => p.ok)); assert.ok(g.end());
    assert.deepEqual(review(s).filter(r => !r.ok).map(r => r.t), []); for (const [t, v, goal] of times(s)) assert.ok(v != null && v <= goal, `${t} ${v}`);
  });
  if (kase.id !== 'pressure') test(`${kase.id}: every path ends safely, in the right place`, () => {
    let runs = 0; const want = { ...Object.fromEntries(CASES.map(c => [c.id, 'icu'])), doac: 'go', wake: 'go', core: 'go', basilar: 'go', mild: 'unit', sugar: 'obs' }[kase.id];
    /* A walk through the tree: each run follows a script and then takes the first option, and the script is counted up like a clock. */
    let script = []; for (;;) {
      const sizes = []; let n = 0; const { s, g } = follow(kase, a => { sizes[n] = a.o.length * 2; const v = script[n] ?? 0; n++; return [v >> 1, !!(v & 1)]; }), id = `${kase.id} ${script}`; runs++;
      assert.ok(s.over && s.t < 120, `${id} ${s.t}`); assert.ok(!s.log.some(l => /Three hours|next team takes over/.test(l.title)), id); assert.equal(new Set(g.picks.map(p => p.k)).size, g.picks.length, id);
      const forced = !!Object.keys(g.forced).length; if (!forced) assert.deepEqual(failures(s), [], id); if (s.event !== 'bleed') { assert.ok(g.end(), `${id} ${g.i}`); if (!forced) assert.ok(s.sent === (kase.id === 'mild' && s.lytic ? 'icu' : want) || kase.id === 'late' && !s.lytic && s.sent === 'unit', `${id} ${s.sent}`); }
      if (kase.event && (!g.did('lytic') || s.lytic) && s.event !== 'bleed') assert.equal(s.event, kase.event.k, id); if (s.event === 'bleed') assert.ok(forced || kase.id === 'branch', id);
      const cur = sizes.map((_, i) => script[i] ?? 0); let i = cur.length - 1; for (; i >= 0; i--) { const odd = cur[i] & 1, asked = g.picks[i]; /* the odd half matters only when the team questioned the order */ if (!odd && asked?.held) { cur[i]++; break; } const nx = (cur[i] >> 1) * 2 + 2; if (nx < sizes[i]) { cur[i] = nx; break; } } if (i < 0) break; script = cur.slice(0, i + 1);
    } assert.ok(runs > 100, `${runs}`);
  });
  test(`${kase.id}: the text of each decision is complete`, () => { const P = PLANS[kase.id]; assert.ok(P.src.length); const { g } = follow(kase, right); for (const p of g.picks) for (const x of [p.q, p.t, p.why]) assert.ok(x && !/undefined|NaN|[—–;]|null/.test(x), x); });
}
