/* A guided run of a code. The team does the routine work, and the clock stops at the decisions that change what happens (guides.js). It gives its orders to the same engine as the full code, so wrong turns have the same results. No page code here. */
import { act, has, block, challenge, read, door } from './engine.js?v=20261230rev14';
import { PLANS, BLEED, TONGUE, begun } from './guides.js?v=20261230rev14';
export { PLANS };
const busy = (s, id) => s.run.some(r => r.id === id) || s.queue.some(r => r.id === id);
/* wait: when the team may do something, as a minute or a test. dose: the thrombolytic that was decided on. */
export function guide(s) {
  const g = { s, P: PLANS[s.c.id], i: 0, picks: [], ask: null, note: null, stop: null, wait: {}, forced: {}, dose: null };
  g.did = k => g.picks.find(p => p.k === k); g.end = () => g.i >= g.P.D.length; g.order = (id, opt) => order(g, id, opt, true);
  /* After the dextrose: the glucose and the exam again. */
  g.recheck = () => { for (const [id, on] of [['glu', s.reglu], ['nihss', s.after]]) if (!on && !busy(s, id) && !block(s, id)) order(g, id, undefined, true); };
  return g;
}
/* A pause of the clock: a decision, what came of it, or an order that the team questions. */
export const paused = g => !!(g.ask || g.note || g.stop);
const ready = (g, id) => { const w = g.wait[id]; return w == null || (typeof w === 'function' ? w(g.s) : g.s.t >= w); };
const EVENTS = { bleed: BLEED, tongue: TONGUE };
const due = g => { const { s, P } = g; if (s.over) return null; if (s.event) return g.did(s.event) ? null : EVENTS[s.event]; const d = P.D[g.i]; return d?.ask(s, g) ? d : null; };
const order = (g, id, opt, force) => { if (block(g.s, id)) return true; const r = act(g.s, id, opt, force); return r === true || r; };
/* What the team does without being asked. Called after each step of the clock. */
export function run(g) {
  const { s, P } = g, go = (id, opt) => { if (!begun(s, id) && ready(g, id) && !block(s, id)) order(g, id, opt, true); }; s.recheck = null; if (s.over || paused(g)) return g;
  if (s.event) { if (g.did(s.event)) after(g); }
  else {
    go('lkw'); P.team(g, go);
    if (g.lower && s.t >= g.wait.nic && has(s, 'nic') && !busy(s, 'nic')) { g.lower = 0; order(g, 'nic', { goal: '135' }, true); }
    if (g.refuse && has(s, 'angio')) { g.refuse = false; order(g, 'go', undefined, true); }
    const o = dosing(g); if (g.did('lytic') && o && ready(g, 'lytic') && !has(s, 'lytic') && !busy(s, 'lytic') && challenge(s, 'lytic', o).every(x => g.forced.lytic?.includes(x.k))) order(g, 'lytic', o, true);
  }
  const d = due(g); if (d) g.ask = { k: d.k, t: d.t(s, g), look: d.look, fixed: d.fixed, d, o: d.o(s, g).filter(Boolean).map(x => ({ t: x[0], ok: !!x[1], why: x[2], act: x[3], fx: x[4] })) };
  return g;
}
const dosing = g => g.dose && { ...g.dose, ...(has(g.s, 'ctrep') || !g.s.reads.blood ? {} : { own: true }) };
/* The rescue after a complication. */
function after(g) {
  const { s } = g, late = id => g.wait[id] != null && s.t >= g.wait[id], fresh = id => !busy(s, id) && !(s.at[id] > s.at.event);
  if (s.event === 'tongue') { for (const id of ['air', 'allergy']) if (late(id) && fresh(id)) order(g, id, undefined, true); return; }
  if (late('rescue')) { delete g.wait.rescue; for (const [id, o] of [['ct2'], ['fib'], ['cryo'], ['nsgy'], ['nic', { goal: '135' }]]) if (!busy(s, id)) order(g, id, o, true); g.fib = 1; }
  if (g.fib && s.at.cryo > s.at.event && !busy(s, 'fib')) { g.fib = 0; order(g, 'fib', undefined, true); }
}
/* The learner chooses option n. */
export function pick(g, n) {
  const { s, ask } = g, o = ask?.o[n]; if (!o) return; const { d } = ask;
  g.at = { k: ask.k, n, d, q: ask.t, t: o.t, ok: o.ok, why: o.why, m: s.t, held: false, best: ask.o.find(x => x.ok).t }; g.ask = null;
  if (ask.k === 'blood') { if (n < 2) read(s, 'blood', n ? 'Hemorrhage' : 'No hemorrhage'); if (!s.reads.blood?.ok) order(g, 'rad'); }
  if (ask.k === 'artery') read(s, 'occ', d.v[n]); if (ask.k === 'asp') read(s, 'asp', d.v[n]);
  o.fx?.(g); if (s.event === 'bleed') after(g);
  if (o.act) { const [id] = o.act; if (id === 'lytic') g.dose = o.act[1]; const opt = id === 'lytic' ? dosing(g) : o.act[1], r = order(g, id, opt); if (Array.isArray(r)) { g.stop = { id, opt, P: r }; return; } }
  settle(g);
}
/* The team questioned the order. force: go ahead anyway. Holding it lets the team do what is right instead. */
export function answer(g, force) {
  const { id, opt, P } = g.stop, { s, at } = g; g.stop = null; at.held = !force;
  if (force) { g.forced[id] = P.map(x => x.k); order(g, id, opt, true); }
  else { s.stops.push({ t: s.t, id, k: [], text: '', forced: false }); at.d.hold?.(g); }
  settle(g);
}
function settle(g) { const p = g.at; g.at = null; g.picks.push(p); if (!EVENTS[p.k]) g.i++; g.note = { ok: p.ok, title: p.held ? p.d.held || 'You held the order.' : p.t, text: p.why }; }
export const go = g => { g.note = null; };
/* The goals for the review, counted from arrival, or from the bedside when nothing before it counts. */
export const times = s => { const P = PLANS[s.c.id]; return P.times(s).map(([t, v, goal]) => [t, v == null ? null : Math.round(P.bed ? v : door(s, v)), goal]); };
