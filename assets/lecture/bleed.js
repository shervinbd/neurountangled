/* The first hours of a brain hemorrhage on the same board as the code stroke. The patients, the staff and the clock come from
   "The first day after a brain hemorrhage" (engine.js and cases.js). How the clot grows there is a model, made to show a direction. */
import { CASES } from 'ich-cases';
import { ACTIONS, WHO, GOALS, PCC, VOICES, create, act, cancel, block, tick, has, span, bp, metrics } from 'ich-engine';
import { el } from 'lecture';
const NAMES = { hx: 'Onset', meds: 'Blood thinners', base: 'Function before', fam: 'Talk with family', gcs: 'Coma scale', iv: 'IV lines', inr: 'Bedside INR', labs: 'Blood to the lab', swal: 'Swallow screen', ct: 'Head CT', cta: 'CT angiogram', ct2: 'Repeat CT', stopac: 'Stop thinners', pcc: 'Four-factor PCC', vitk: 'Vitamin K', ffp: 'Plasma', ida: 'Idarucizumab', plt: 'Platelets', nic: 'Pressure infusion', lab: 'Labetalol', nsgy: 'Neurosurgery', icu: 'Intensive care', evd: 'Ventricular drain', mis: 'Remove the clot', post: 'Open the back', air: 'Intubate', ipc: 'Leg compression', dex: 'Dexamethasone', lev: 'Levetiracetam', cards: 'Cardiology', unit: 'Stroke unit' };
const PLACE = { deep: 'Deep, in the basal ganglia', lobar: 'Lobar, near the surface', cereb: 'In the cerebellum', stem: 'In the brainstem' };
const SITE = { deep: ['deep'], xa: ['deep'], vka: ['lobar'], lobar: ['lobar'], apl: ['lobar'], cereb: ['cereb'] };
const LINE = { vka: { who: 'Rosa', hand: 'She is drowsy but wakes to voice. Her left arm is weak, and she does not see to the left. Her daughter says she takes warfarin.' } };
const lanes = Object.entries({ ...WHO, scan: 'Scanner' });
export const caseOf = id => { const c = CASES.find(x => x.id === id); return { ...c, ...LINE[id] }; };
export const GOAL = [['img', 'CT', 25], ['rev', 'Reversal', 60], ['bpstart', 'Drip started', 60], ['range', 'In range', 30]];
const sync = (s, starts) => { for (const r of s.run) if (!starts.has(r)) starts.set(r, r.from); };
export function record(s, starts) {
  const at = Object.fromEntries(metrics(s).map(m => [m.k, m.at])), items = [...starts].map(([r, from]) => { const live = s.run.includes(r); return { id: r.id, lane: ACTIONS[r.id].who, t: NAMES[r.id] || ACTIONS[r.id].t, from, to: live ? s.t : Math.min(r.to, s.t), live }; });
  return { now: s.t, since: 0, lanes, goals: GOAL, items: items.sort((a, b) => a.from - b.from), marks: { ...at, img: s.at.ct ?? null, range: at.bptarget == null ? null : at.bptarget - at.bpstart }, hist: s.hist, vol: s.vol, s };
}
/* the systolic pressure over the run, with the target as a band. It lines up with the lanes above it */
export function curve(run, max) {
  const X = t => t / max * 1000, Y = v => 100 - (Math.max(110, Math.min(230, v)) - 110) / 120 * 100, d = run.hist.map(([t, v], i) => `${i ? 'L' : 'M'}${X(t).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
  const box = el('div', { class: 'press' }); box.innerHTML = `<svg viewBox="0 0 1000 100" preserveAspectRatio="none"><rect x="0" y="${Y(140)}" width="1000" height="${Y(130) - Y(140)}" class="band"/><path d="${d}"/></svg><span style="top:${Y(135)}%">130 to 140</span>`;
  return el('div', { class: 'lane' }, el('b', { text: 'Systolic' }), box);
}
export const BLEED = {
  caseOf, create(c) { const s = create(c); s.hist = [[0, s.bp[0], s.vol]]; return s; }, act, cancel, block, sync, record,
  // the engine lets the clot grow by a fixed amount per call, so it always gets half a minute
  tick(s, dt) { for (s.due = (s.due || 0) + dt; s.due > .499 && !s.over; s.due -= .5) { tick(s, .5); s.hist.push([s.t, s.bp[0], s.vol]); } },
  short: id => NAMES[id] || ACTIONS[id].t, team: VOICES, goals: GOAL, now: s => s.t, redo: 'gcs',
  mon: ['Since arrival', 'Pressure', 'Coma scale', 'INR'], hot: s => s.bp[0] > 160,
  vitals: s => [`${Math.floor(s.t + 1e-6)} min`, bp(s), has(s, 'gcs') || s.told.grow ? `${s.gcs}` : 'Not done', has(s, 'inr') ? (s.c.ac === 'vka' && s.at.inr > (s.at.pcc ?? 1e9) ? 1.2 : s.c.inr).toFixed(1) : 'Not done'],
  ask: {
    pcc: (s, k) => ['How much PCC?', has(s, 'inr') ? `Bedside INR ${k.inr.toFixed(1)}. Weight ${k.kg} kg.` : `No INR yet. Weight ${k.kg} kg.`, ['low', 'a', 'b', 'c'].map(d => [`${PCC[d][1]} units/kg, ${(PCC[d][1] * Math.min(k.kg, 100)).toLocaleString('en-US')} units`, { dose: d }]), 'Hold the PCC'],
    nic: () => ['Which systolic goal?', '', Object.entries(GOALS).map(([goal, t]) => [t, { goal }]), 'Leave the pressure for now']
  },
  read(s, o) { if (!o.deep || s.saw || !has(s, 'ct')) return null; const k = SITE[s.c.scan][0]; return { h: 'Where is the blood?', opts: Object.values(PLACE), a: PLACE[k], kind: 'ich-' + s.c.scan, z: s.c.z0, title: 'Head CT', note: `The report: ${s.c.ctshort}.`, answer() { s.saw = 1; } }; },
  span: 60, extra: curve, rest: s => s.hit130 != null || s.t >= 60
};
/* how the clot grows in several runs of one patient: [name, run, class] */
export function growth(list, max, top) {
  const lo = 10, X = t => 60 + t / max * 700, Y = v => 600 - (v - lo) / (top - lo) * 540, line = h => h.filter(p => p[0] <= max).map(([t, , v], i) => `${i ? 'L' : 'M'}${X(t).toFixed(1)} ${Y(v).toFixed(1)}`).join(''), box = el('div', { class: 'grow' });
  const ticks = [...Array(Math.floor(max / 60) + 1).keys()].map(h => `<text x="${X(h * 60)}" y="634" text-anchor="middle">${h}</text>`).join('') + [10, 15, 20, 25, 30].filter(v => v <= top).map(v => `<path class="g" d="M60 ${Y(v)}H760"/><text x="48" y="${Y(v) + 6}" text-anchor="end">${v}</text>`).join('');
  box.innerHTML = `<svg viewBox="0 0 1000 690" role="img" aria-label="Volume of the hemorrhage over time">${ticks}<text x="420" y="676" text-anchor="middle">Hours since arrival</text><text x="14" y="30">Milliliters of blood</text>${list.map(([n, h, k]) => { const e = h.filter(p => p[0] <= max).at(-1); return `<g class="${k}"><path d="${line(h)}"/><text x="${X(e[0]) + 10}" y="${Y(e[2]) + 6}">${n}</text></g>`; }).join('')}</svg>`;
  return { box, show(k) { box.querySelector('.' + k)?.classList.add('on'); } };
}
export { has, span };
