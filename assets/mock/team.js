/* A mock code for a team: the patient of the Code stroke simulator, with the work and the knowledge divided among several people.
   No page code here. Every screen builds the same team from the server's list of entries, each [tenths of a minute, who, action, choice].
   What someone finds out is on that person's phone only, until they say it to the team and press the button. The review shows what took long to reach the others. */
import * as E from 'code-engine';
import { CASES, OCC, ASP, TALK, cor, SOURCES as PAPERS } from 'code-cases';
import { put, unjudged } from 'yours';
export { CASES, cor };
export const SOURCES = [...PAPERS, ['Glauser T, et al. Evidence-based guideline: treatment of convulsive status epilepticus in children and adults: report of the Guideline Committee of the American Epilepsy Society. Epilepsy Curr. 2016;16:48-61', '10.5698/1535-7597-16.1.48']];
const G = 0, FIX = 1, ICH = 2, SICH = 14, ANGIO = 15, DOAC = 13, AES = PAPERS.length;
export const { bp, door, onset, span, hm } = E;
export const ROLES = {
  lead: { name: 'Team leader', does: 'Ask the history, examine the patient and decide' }, nurse: { name: 'Nurse', does: 'Check, place the IV and give the drugs' }, scan: { name: 'Radiology', does: 'Do the scans and read them' },
  pharm: { name: 'Pharmacist', does: 'Ask about blood thinners and work out the dose' }, family: { name: 'Family member', does: 'Answer when the team asks you' }, watch: { name: 'Observer', does: 'Note how the team works together' }
};
/* When nobody has a role, the first of these who is there does its work too. A dose is checked by someone other than the nurse when that is possible */
const COVER = { lead: ['nurse', 'pharm', 'scan', 'family', 'watch'], nurse: ['pharm', 'lead', 'scan', 'family', 'watch'], scan: ['lead', 'pharm', 'nurse', 'family', 'watch'], pharm: ['scan', 'nurse', 'lead', 'family', 'watch'], family: [], watch: [] };
/* here: the roles that somebody has. Which role does the work of r */
const doer = (r, here) => here.has(r) ? r : COVER[r].find(x => here.has(x));
export const covers = (role, here) => ['lead', 'nurse', 'scan', 'pharm'].filter(r => r !== role && doer(r, here) === role);
const LEARNED = { lkw: 'ask', risk: 'ask', base: 'ask', meds: 'askp', hand: 'nurse', nihss: 'lead', glu: 'nurse', wt: 'nurse', inr: 'nurse', ecg: 'nurse', swal: 'nurse', labres: 'nurse', fibres: 'nurse', ctp: 'scan', ct2: 'scan', ctrep: 'scan', ctarep: 'scan', ready: 'lead', no: 'lead', pills: 'ask', early: 'ask', risk2: 'ask', surgrep: 'lead', girep: 'lead' };
const roleOf = (r, here) => r === 'ask' ? here.has('family') ? 'family' : doer('lead', here) : r === 'askp' ? here.has('family') ? 'family' : doer('pharm', here) : doer(r, here);
const ASK = ['lkw', 'meds', 'risk', 'base'];
export const QUESTIONS = { lkw: 'When was the patient last well?', meds: 'Which drugs, and when was the last dose?', risk: 'Any bleeding, surgery or past illness?', base: 'What could the patient do before today?' };
export const SEE = ['An order was said back before it was done', 'A result was said out loud to everyone', 'Someone spoke up about a problem', 'The leader summed up the plan', 'Two people checked the dose'];

/* mine: what the instructor changed, already checked by clean() of yours.js */
export function create(id, mine) {
  const c = structuredCloneCase(CASES.find(c => c.id === (mine?.base || id)) || CASES[0]); if (mine) put(c, mine, CHANGE);
  const s = E.create(c, false, { you: 4, nurse: 4, call: 4 });
  const T = { c, s, k: 0, n: 0, facts: [], feed: [], hints: [], later: [], order: null, dose: null, ready: null, recheck: null, busyTill: 0, surprises: [], armed: [], did: {}, seen: [], at: 0 };
  if (mine?.nih != null) s.nih = { n: mine.nih, text: c.exam }; T.plan = (mine?.plan || []).filter(p => p.at != null).map(p => ({ ...p })); T.goals = { ct: 25, lytic: 60, groin: 90, ...mine?.goals };
  fact(T, 'hand', 'Handoff', c.hand); T.n = s.log.length; return T;
}
const structuredCloneCase = c => ({ ...c, say: { ...c.say }, steps: [...c.steps] }); // the steps hold functions
const fact = (T, id, title, text = '', told = null, role) => { T.facts.push({ n: T.facts.length, id, t: T.s.t, title, text, told, ...(role ? { role } : {}) }); };
const open = (T, k, title, text = '') => { T.feed.push({ t: T.s.t, k, title, text }); }; // everyone sees it on the big screen
const He = c => /^Woman/.test(c.alert) ? 'She' : 'He', His = c => /^Woman/.test(c.alert) ? 'Her' : 'His';
const said = (T, ...ids) => T.facts.findLast(f => ids.includes(f.id) && f.told != null);
const busy = (s, id) => s.run.some(r => r.id === id) || s.queue.some(r => r.id === id), begun = (s, id, t = 0) => busy(s, id) || s.at[id] >= t;
export const ctKnown = T => !!said(T, 'blood', 'ctrep');
/* what the team was told about blood, right or wrong */
const bleedSaid = T => { const f = said(T, 'blood', 'ctrep', 'ct2'); return !!f && (f.id === 'ctrep' ? !!T.c.blood : f.id === 'ct2' ? T.s.event === 'bleed' || !!T.c.blood : f.v === 1); };
const high = T => { const [a, b] = T.s.bp.map(Math.round); return T.s.lytic ? a >= 180 || b >= 105 : a >= 185 || b >= 110; };

/* ---------- time ---------- */
export function advance(T, k) { while (T.k < k && !T.s.over) step(T); return T; }
function step(T) {
  const { s } = T; T.k++;
  for (const l of T.later.filter(l => l.k <= T.k)) { T.later.splice(T.later.indexOf(l), 1); if (l.id === 'ready') { T.ready = s.t; open(T, 'done', 'The blood pressure drug is ready'); } else if (OWN[l.id]) { T.did[l.id] = s.t; OWN[l.id].end(T); } else go(T, l.id, l.o); }
  E.tick(s, .1); if (T.good && s.ev) s.ev.good = T.good; drain(T);
  if (s.recheck) { T.recheck = s.recheck; s.recheck = null; }
  for (const p of [...T.plan]) if (door(s) >= p.at) { T.plan.splice(T.plan.indexOf(p), 1); if (p.s) own(T, p); else if (Object.hasOwn(X, p.id)) { if (X[p.id].can(T)) surprise(T, p.id); else if (possible(T, p.id) && !T.armed.includes(p.id)) T.armed.push(p.id); } }
  for (const id of [...T.armed]) if (X[id].can(T) && !(X[id].when === 'after' && s.t < s.lytic.t + 3)) { T.armed.splice(T.armed.indexOf(id), 1); surprise(T, id); }
  for (const x of T.surprises) if (x.done == null && X[x.id]?.met(T, x)) x.done = s.t;
}
/* The simulator writes everything into one log. Here each line goes to the one who found it out, to everyone, or only to the instructor */
function drain(T) {
  const { s } = T;
  for (; T.n < s.log.length; T.n++) {
    const l = s.log[T.n];
    if (l.id === 'ct' || l.id === 'cta') open(T, 'scan', l.id === 'ct' ? 'The head CT is done' : 'The CT angiogram is done');
    else if (ASK.includes(l.id)) continue; else if (l.id === 'ready') fact(T, 'ready', 'The angiography suite is ready');
    else if (LEARNED[l.id]) fact(T, l.id, l.title, l.text);
    else if (l.k === 'talk') { if (l.title !== 'Waiting for orders') T.hints.push({ t: l.t, text: l.text }); }
    else if (/declines$/.test(l.title)) { /* asked again before anyone said the first answer: still one card */ const o = T.facts.find(f => f.id === 'no' && f.told == null); if (o) o.text = l.text; else fact(T, 'no', 'The interventionalist says no', l.text); }
    else if (l.k === 'warn' && (/^(You go ahead|Stopped at)/.test(l.title) || Object.values(E.ACTIONS).some(a => a.t === l.title))) { if (l.text) T.hints.push({ t: l.t, text: `${l.title}. ${l.text}` }); }
    else open(T, l.k, l.title, l.id === 'lytic' || l.id === 'go' ? '' : l.text);
  }
}
/* An order of the simulator. Nobody is stopped by the computer: the team has to notice. The instructor sees what is wrong */
function go(T, id, o) {
  const { s } = T; if (E.block(s, id)) return;
  const P = E.challenge(s, id, o); if (P.length) T.hints.push({ t: s.t, bad: true, text: `${NAMES[id] || E.ACTIONS[id].t}: ${P.map(x => x.text).join(' ')}` });
  E.act(s, id, o, true); drain(T);
}
/* ---------- what somebody pressed ---------- */
export function apply(T, [k, who, id, o = {}]) {
  advance(T, k); const { s, c } = T; if (s.over) return T;
  if (who === 0) { // the instructor. A surprise that does not fit yet waits, and comes by itself when it does. Pressed again, it is taken back
    const x = Object.hasOwn(X, id) && X[id]; if (id === 'x-own') own(T, o); else if (id === 'x-set') set(T, o); else if (!x) return T;
    else if (T.armed.includes(id)) T.armed.splice(T.armed.indexOf(id), 1); else if (x.can(T)) surprise(T, id); else if (possible(T, id)) T.armed.push(id);
    return T;
  }
  if (id === 'tell') { const f = T.facts[o.n]; if (f && f.told == null) { f.told = s.t; f.by = who; if (f.id === 'pills') s.at.meds ??= s.t; if (f.id === 'early') s.at.lkw ??= s.t; } }
  else if (ASK.includes(id)) { if (!T.facts.some(f => f.id === id)) { fact(T, id, ...c.say[id]); if (!E.block(s, id)) E.act(s, id, undefined, true); } }
  else if (id in READ) { const [need, k, opts] = READ[id], v = opts[o.n]; if (v && E.has(s, need) && !T.facts.some(f => f.id === k)) { E.read(s, k, v); fact(T, k, k === 'asp' ? `ASPECTS ${v}` : k === 'blood' ? `Head CT: ${v.toLowerCase()}` : `CT angiogram: ${o.n ? `${v.replace(/^[A-Z](?=[a-z])/, x => x.toLowerCase())} blocked` : 'no blocked artery'}`, '', s.t); T.facts.at(-1).v = o.n; T.facts.at(-1).by = who; if (o.z != null) T.show = { cta: need === 'cta', z: o.z }; } }
  else if (id === 'order') { if (!s.lytic && !busy(s, 'lytic') && [0, 1, 2].includes(o.n)) { T.order = o.n; T.dose = null; open(T, 'done', o.n ? `Decision: ${o.n === 1 ? 'tenecteplase' : 'alteplase'}` : 'Decision: no thrombolytic'); } }
  else if (id === 'dose') { if (T.order && !s.lytic && !busy(s, 'lytic') && o.mg) { T.dose = { drug: T.order === 1 ? 'tnk' : 'alt', mg: o.mg, by: who }; open(T, 'done', `${E.DRUGS[T.dose.drug][0].split(',')[0]} ${o.mg} mg is ready to give`); } }
  else if (id === 'redose') { if (!busy(s, 'lytic')) T.dose = null; }
  else if (OWN[id]) { if (OWN[id].on(T) && T.did[id] == null && !T.later.some(l => l.id === id) && !(OWN[id].iv && !E.has(s, 'iv'))) T.later.push({ k: T.k + OWN[id].d, id }); }
  else if (id === 'bpr') { if (T.ready == null && !T.later.some(l => l.id === 'ready')) T.later.push({ k: T.k + 10, id: 'ready' }); }
  else if (id === 'lytic') { if (T.dose && T.order) go(T, 'lytic', { drug: T.dose.drug, mg: T.dose.mg, ...(said(T, 'blood')?.v === 0 ? { own: true } : {}) }); }
  else if (id === 'nic' || id === 'lab') { // ready before the CT, started only after it
    if (!ctKnown(T) || id === 'nic' && !o.goal || T.later.some(l => l.id === id)) return T; if (T.ready == null) T.later.push({ k: T.k + 10, id: 'ready' }, { k: T.k + 11, id, o }); else go(T, id, o); }
  else if (id === 'hold') { if (T.recheck) { E.cancel(s, T.recheck.id, T.recheck.P); T.recheck = null; } }
  else if (id === 'anyway') { if (T.recheck) { const r = T.recheck; T.recheck = null; E.act(s, r.id, r.opt, true); } }
  else if (id === 'see') { if (SEE[o.n]) T.seen.push({ t: s.t, n: o.n }); }
  else if (E.ACTIONS[id]) { if (id === 'ct' && T.busyTill > s.t || id === 'go' && !E.has(s, 'angio')) return T; go(T, id); }
  drain(T); return T;
}
const READ = { 'r-blood': ['ct', 'blood', ['No hemorrhage', 'Hemorrhage']], 'r-asp': ['ct', 'asp', ASP], 'r-occ': ['cta', 'occ', OCC] };
/* The whole code up to the tick k */
export function replay(id, log, k) { const T = create(id); for (const e of log) apply(T, e); return advance(T, k); }

/* ---------- surprises from the instructor ---------- */
/* Work that the simulator does not know. d: tenths of a minute. on: when a phone offers it */
export const OWN = {
  surg: { t: 'Call the surgeon', d: 20, role: 'lead', on: T => T.weigh === 'surg' && !!said(T, 'risk2'), end: T => fact(T, 'surgrep', 'The surgeon: a bleed there can be treated', 'The hip can swell and may need a transfusion or another operation. It is your decision.') },
  gi: { t: 'Call gastroenterology', d: 20, role: 'lead', on: T => T.weigh === 'gi' && !!said(T, 'risk2'), end: T => fact(T, 'girep', 'Gastroenterology: the ulcer was clipped', 'The blood count has been stable since. It can still bleed again. It is your decision.') },
  talk: { t: 'Explain the drug to the family', d: 20, role: 'lead', on: T => !!T.asks, end: T => open(T, 'good', 'The family has heard the benefit and the risk', 'They agree with treatment.') },
  loraz: { t: 'Give lorazepam 4 mg', d: 10, role: 'nurse', iv: true, on: T => T.fit && T.did.midaz == null, end: T => calm(T) },
  midaz: { t: 'Give midazolam 10 mg into the muscle', d: 10, role: 'nurse', on: T => T.fit && T.did.loraz == null, end: T => calm(T) },
  nicoff: { t: 'Stop the blood pressure infusion', d: 5, role: 'nurse', on: T => T.low, end: T => rise(T) },
  fluid: { t: 'Give a saline bolus', d: 30, role: 'nurse', iv: true, on: T => T.low, end: T => rise(T) }
};
const calm = T => { const { s, c } = T; if (!T.fit) return; T.fit = false; Object.assign(s.to, { hr: 96, rr: 16 }); s.nih = { n: (s.nih?.n ?? c.nihss.reduce((a, b) => a + b, 0)) + 1, text: 'Drowsy after the seizure. The weakness is the same as before it.' }; open(T, 'good', 'The seizure has stopped', `${He(c)} is drowsy. The weakness is the same as before.`); };
const rise = T => { const { s } = T; if (T.did.nicoff == null || T.did.fluid == null) { s.aim = T.did.fluid != null ? 112 : null; return; } s.aim = 150; T.low = false; open(T, 'good', 'The pressure is coming up again', ''); };
const after = (s, id, t) => s.at[id] > t || s.at[id] === t, idle = s => !s.lytic && !busy(s, 'lytic') && !s.event && !s.sent, plain = c => !c.doac && !c.blood && c.inr <= 1.7 && c.glu >= 60, none = c => plain(c) && c.inr < 1.2; // none: takes no blood thinner
/* The steps of the review that only count when the drug is right for this patient */
const DRUG = /^(Gave the thrombolytic|Thrombolytic within|Did not wait for|Kept the blood pressure below|Sent to a monitored|Started aspirin)/;
const instead = (c, sum, ...steps) => { c.steps = [...c.steps.filter(x => !DRUG.test(x[0])), ...steps]; c.newsum = sum; };
/* Changes that were made before the start teach the same as the surprise */
const HOLD = {
  apix: ['Held the thrombolytic because of apixaban', s => !s.lytic, 'The guideline lists a direct oral anticoagulant within 48 hours as a relative contraindication, because its safety is unknown. A normal INR does not clear it. It does not rule out thrombectomy.', [G, DOAC], 1],
  late: ['Held the thrombolytic after 4.5 hours', s => !s.lytic, 'More than 4.5 hours have passed. After that, the guideline keeps a thrombolytic chosen by perfusion for patients who cannot have thrombectomy, and this one can.', [G, FIX], 1],
  inr: ['Held the thrombolytic with an INR above 1.7', s => !s.lytic, 'The guideline advises against a thrombolytic with an INR above 1.7.', [G], 1],
  test: ['Checked the INR', s => E.has(s, 'inr') || E.has(s, 'labres'), 'Someone on warfarin needs the INR before the dose. With an INR of 1.7 or less, warfarin alone does not rule out the drug.', [G]]
};
const CHANGE = {
  weight: c => { c.steps = c.steps.map(x => x[0] === 'Gave the thrombolytic' ? [x[0], x[1], 'The patient was in time and had a disabling deficit. The dose follows the weight: tenecteplase 0.25 mg/kg, at most 25 mg, or alteplase 0.9 mg/kg, at most 90 mg.', x[3], x[4]] : x); },
  pressure: c => { if (c.blood) return; const over = c.bp[0] > 185 || c.bp[1] > 110; if (c.id === 'pressure' && !over) { c.steps = c.steps.filter(x => !/^Waited for the CT, then/.test(x[0])); c.newsum = 'She needed two things at once: a thrombolytic and a thrombectomy. A planned thrombectomy is no reason to skip the drug.'; } if (over && c.id !== 'pressure' && c.steps.some(x => x[0] === 'Gave the thrombolytic')) c.steps.push(['Lowered the pressure before the thrombolytic', s => !s.lytic || !s.lytic.bad.includes('bp'), 'Before a thrombolytic, the pressure has to be below 185/110. Have the drug at the bedside, look at the CT, and start it at once when there is no blood.', [G], 1]); },
  late: c => instead(c, 'More than 4.5 hours had passed, so the thrombolytic was no longer an option. The artery could still be opened, so thrombectomy was the treatment.', HOLD.late),
  apix: c => { c.doac = 'The last apixaban dose was at 9 last night. That is within 48 hours.'; c.say.meds = ['Apixaban, last taken at 9 last night', 'The family is sure about the time.']; instead(c, 'Apixaban within 48 hours makes the safety of a thrombolytic unknown, so the information had to reach the leader and the pharmacist before the dose. It does not rule out thrombectomy.', HOLD.apix); },
  warf: (c, inr) => { c.inr = inr; c.inrNote = inr > 1.7 ? 'This is above the limit of 1.7.' : 'This is within the limit of 1.7.'; c.labs = c.labs.replace(/INR \d\.\d/, `INR ${inr.toFixed(1)}`); c.say.meds = ['Warfarin, taken last night', 'The family has the box here.']; if (inr > 1.7) instead(c, `Warfarin alone does not decide it. The INR does. It was ${inr.toFixed(1)}, above the limit of 1.7, so a thrombolytic was not safe. Warfarin does not rule out thrombectomy.`, HOLD.inr, HOLD.test); else { c.steps = [...c.steps.filter(x => !/^Did not wait for/.test(x[0]) && !/^Started aspirin/.test(x[0])), HOLD.test]; c.newsum ??= `Warfarin alone does not decide it. The INR does. It was ${inr.toFixed(1)}, within the limit of 1.7, so warfarin did not rule out a thrombolytic.`; } }
};
const right = c => c.nihss[7] > 0, left = c => c.nihss[6] > 0; // which arm is weak, so that the scan shows the other side of the brain
const weigh = (T, k, title, text) => { T.weigh = k; T.c.newsum ??= 'There was no single right answer about the thrombolytic here. What counts is that everyone heard the new fact, that you asked the specialist, and that you can say why you chose what you did.'; fact(T, 'risk2', title, text); };
/* t: its name. when: 'any', 'before' the CT or the dose, 'after' the dose. fits: can it happen to this patient at all? can: may it happen now? wait: what it is waiting for */
export const X = {
  'x-pills': { t: 'The family finds apixaban', when: 'before', fits: none, can: ({ s, c }) => idle(s) && none(c), met: T => !!said(T, 'pills'),
    run: T => { const c = T.c; c.doac = 'The last apixaban dose was at 9 last night. That is within 48 hours.'; c.say.meds = ['Apixaban, last taken at 9 last night', 'It was in a pill box. The family had forgotten about it.']; c.pills = true;
      instead(c, 'The pill box changed the plan. A thrombolytic within 48 hours of apixaban has unknown safety, so the information had to reach the leader and the pharmacist before the dose. Apixaban does not rule out thrombectomy.', ['Held the thrombolytic after the apixaban was found', s => !s.lytic, 'The guideline lists a direct oral anticoagulant within 48 hours as a relative contraindication, because its safety is unknown. A normal INR does not clear it. It does not rule out thrombectomy.', [G, DOAC], 1]);
      fact(T, 'pills', 'Apixaban, last taken at 9 last night', 'It was in a pill box in the bag. Nobody had mentioned it.'); }, tip: 'One person learns this. It only helps when the leader and the pharmacist hear it before the dose. A dose within 48 hours is a relative contraindication: ask about the kidneys, a drug level and thrombectomy.', src: [G, DOAC] },
  'x-warf': { t: 'The family finds warfarin', when: 'before', fits: none, can: ({ s, c }) => idle(s) && none(c), met: (T, x) => !!said(T, 'pills') && after(T.s, 'inr', x.t),
    run: T => { const { s, c } = T; c.inr = 2.4; c.inrNote = 'This is above the limit of 1.7.'; c.labs = c.labs.replace(/INR \d\.\d/, 'INR 2.4'); c.say.meds = ['Warfarin, taken last night', 'The family found the box in the kitchen.']; c.pills = true; delete s.at.inr;
      instead(c, 'Warfarin alone does not decide it. The INR does. It was 2.4, above the limit of 1.7, so a thrombolytic was not safe. Warfarin does not rule out thrombectomy.', ['Held the thrombolytic with an INR above 1.7', s => !s.lytic, 'The guideline advises against a thrombolytic with an INR above 1.7. Someone on warfarin needs the INR before the dose.', [G], 1], ['Checked the INR', s => E.has(s, 'inr') || E.has(s, 'labres'), 'A bedside INR takes two minutes. With an INR of 1.7 or less, warfarin alone does not rule out the drug.', [G]]);
      fact(T, 'pills', 'Warfarin, taken last night', 'The family found the box in the kitchen.'); }, tip: 'Say it to everyone, then check the INR at the bedside. Above 1.7, do not give a thrombolytic. Do not reverse warfarin only to make the drug possible.', src: [G] },
  'x-time': { t: 'It started earlier than they said', when: 'before', fits: c => !!c.evt && plain(c) && c.mid == null && c.arr - c.lkw < 200, can: T => idle(T.s) && plain(T.c) && E.onset(T.s) < 270, met: T => !!said(T, 'early'),
    run: T => { const { s, c } = T; if (T.facts.some(f => f.id === 'lkw')) T.oldlkw = c.lkw; c.lkw = Math.floor(c.arr + c.since + s.t - 315); const at = E.hm(c.lkw);
      c.say.lkw = [`Last well at ${at}`, 'The family first gave the time when it got worse.'];
      instead(c, 'The new start time moved the patient out of the 4.5 hours for the thrombolytic. The artery could still be opened, so thrombectomy was the treatment.', ['Held the thrombolytic after the start time changed', s => !s.lytic, 'More than 4.5 hours have passed. After that, the guideline keeps a thrombolytic chosen by perfusion for patients who cannot have thrombectomy, and this one can.', [G, FIX], 1]);
      fact(T, 'early', `It began earlier: last well at ${at}`, `${His(c)} arm was already clumsy then. The first time was when it got worse.`); }, tip: 'Work out the hours again, out loud. Past 4.5 hours, the thrombolytic is off for a patient who can have thrombectomy. Thrombectomy goes on.', src: [G, FIX] },
  'x-surg': { t: 'Surgery 8 days ago', when: 'before', fits: plain, can: T => idle(T.s) && plain(T.c) && !T.weigh, met: T => T.did.surg != null && !(T.s.lytic?.t < T.did.surg), run: T => weigh(T, 'surg', `${His(T.c)} hip was replaced 8 days ago`, 'The family thought you knew.'), tip: 'Major surgery within 10 days is a relative contraindication. Weigh the disability against bleeding at that site, and ask the surgeon. Both choices can be right.', src: [G] },
  'x-gi': { t: 'A bleeding ulcer 12 days ago', when: 'before', fits: plain, can: T => idle(T.s) && plain(T.c) && !T.weigh, met: T => T.did.gi != null && !(T.s.lytic?.t < T.did.gi), run: T => weigh(T, 'gi', 'A bleeding ulcer 12 days ago', `${He(T.c)} was in another hospital for it.`), tip: 'Bleeding from the gut within 21 days is a relative contraindication. Ask the specialist whether the source was treated and the risk is lower now. Both choices can be right.', src: [G] },
  'x-asks': { t: 'The family wants to wait', when: 'before', fits: plain, can: T => idle(T.s) && plain(T.c) && !T.asks && T.order !== 0, met: T => T.did.talk != null && !(T.s.lytic?.t < T.did.talk), run: T => { T.asks = true; open(T, 'bad', 'The family asks you to wait', '“Is this drug dangerous? I want to call my brother first.”'); }, tip: 'One person explains the benefit and the risk in a minute, while the others go on. If the patient cannot consent and nobody who can speak for them is immediately available, the guideline finds it justified to treat a disabling stroke.', src: [G] },
  'x-seiz': { t: 'A seizure', when: 'before', fits: plain, can: T => idle(T.s) && plain(T.c) && T.fit == null, met: (T, x) => (T.did.loraz ?? T.did.midaz) != null && (after(T.s, 'o2', x.t) || after(T.s, 'air', x.t)),
    run: T => { const { s, c } = T; T.fit = true; delete s.at.o2; Object.assign(s.to, { hr: 128, spo2: 89, rr: 26 }); s.v.spo2 = Math.min(s.v.spo2, 90); open(T, 'bad', `${He(c)} has a seizure`, 'It has lasted 5 minutes and has not stopped.'); }, tip: 'At 5 minutes, give a full dose of a benzodiazepine: lorazepam 4 mg into the vein, or midazolam 10 mg into the muscle without an IV. Give oxygen and know the glucose. A seizure at the start does not by itself rule out a stroke or a thrombolytic.', src: [AES, G] },
  'x-ctb': { t: 'The CT shows a bleed', when: 'before', fits: c => none(c) && c.id !== 'basilar' && (right(c) || left(c)), can: ({ s, c }) => idle(s) && none(c) && !E.has(s, 'ct') && !s.run.some(r => r.id === 'ct' && r.to - s.t < .2), met: ({ s }) => (s.at.nic != null || s.at.lab != null) && s.at.nsgy != null,
    run: T => { const { c } = T, R = right(c); c.film = R ? 'code-bleedCt' : 'ich-xa'; c.at = R ? 15 : 18; // the slice with the most blood
      Object.assign(c, { blood: 1, evt: 0, noevt: 'This is a hemorrhage. There is no clot to remove.', noasp: 1, noocc: 1, mark: null, markpx: null, event: null, topic: 'A hemorrhage on the CT', read: { blood: 'Hemorrhage' }, ctp: 'No perfusion maps are shown. Perfusion has no role here.', talkless: true,
        rep: { ct: `Acute hemorrhage in the ${R ? 'left' : 'right'} basal ganglia.`, cta: 'No CT angiogram is shown for this patient. The report lists no aneurysm or vascular malformation.' } });
      c.steps = c.steps.filter(x => /^(Started CT|Asked when|Asked about anticoag|Checked glucose)/.test(x[0])); instead(c, 'From the outside this looked the same as a blocked artery. After the CT, the aim was to keep the hemorrhage from growing: lower the pressure, look for a blood thinner and call neurosurgery, all within an hour of arrival.',
        ['Saw the hemorrhage on CT', s => !!s.reads.blood?.ok, 'A bright area lies deep in the brain, opposite the weak side.', []], ['Started lowering the blood pressure within 60 minutes of arrival', s => E.door(s, Math.min(s.at.nic ?? 999, s.at.lab ?? 999)) <= 60, 'The 2026 guideline puts the first dose within an hour of arrival, as part of a "Code ICH".', [ICH], 1],
        ['Aimed for a systolic of 130 to 140', s => s.goals?.at(-1)[1] === '135', 'For a systolic of 140 to 220, the guideline aims for 130 to 140 within 30 to 60 minutes of starting. Stop lowering at 130.', [ICH]], ['Called neurosurgery within 60 minutes of arrival', s => E.door(s, s.at.nsgy) <= 60, 'Part of the same bundle.', [ICH]],
        ['Gave no thrombolytic', s => !s.lytic, 'In a hemorrhage, a thrombolytic can kill.', [G], 1], ['Sent to intensive care', s => s.sent === 'icu', 'The first day carries the highest risk of growth.', [ICH]]); }, tip: 'Say it out loud at once, because it stops the thrombolytic. Lower the systolic to 130 to 140, ask about blood thinners and call neurosurgery.', src: [ICH] },
  'x-scan': { t: 'The scanner is busy', when: 'before', fits: () => true, can: ({ s, busyTill }) => !E.has(s, 'ct') && busyTill <= s.t, met: ({ s }) => E.has(s, 'ct'), run: T => { const { s } = T, r = s.run.find(r => r.id === 'ct'); if (r) { r.to += 4; s.st.ct += 4; } else T.busyTill = s.t + 4; open(T, 'bad', 'The scanner is busy', 'It is free in 4 minutes.'); }, tip: 'Use the wait: glucose, weight, history, blood thinners, and the drugs made ready.' },
  'x-bp': { t: 'The pressure jumps', when: 'any', fits: () => true, can: ({ s }) => s.bp[0] < 195 && s.event !== 'bleed', met: ({ s }, x) => s.orders.some(o => (o.id === 'nic' || o.id === 'lab') && o.done >= x.t), run: T => { const { s } = T; s.bp = [212, 116]; s.aim = null; open(T, 'bad', 'The pressure jumps', `It is now ${bp(s)}.`); }, tip: 'Treat it once the CT shows no blood, and check it again before the dose. Below 185/110 before a thrombolytic, and below 180/105 after it.', src: [G] },
  'x-drop': { t: 'The pressure falls too low', when: 'any', wait: 'waits for the pressure infusion', fits: c => !c.blood, can: T => T.s.aim != null && E.has(T.s, 'nic') && !T.s.event && !T.c.blood && T.low == null, met: T => T.low === false,
    run: T => { const { s } = T; T.low = true; s.told.starve = 1; s.bp = [98, 54]; s.aim = null; Object.assign(s.to, { hr: 104 }); s.nih = { n: (s.nih?.n ?? T.c.nihss.reduce((a, b) => a + b, 0)) + 2, text: 'The weakness is deeper than before.' }; open(T, 'bad', 'The pressure falls to 98/54', 'The weakness is deeper than before.'); }, tip: 'Stop the infusion and give fluid. The brain beyond a blocked artery depends on the pressure, and the guideline asks you to correct a low pressure and a low blood volume.', src: [G] },
  'x-iv': { t: 'The IV stops working', when: 'any', fits: () => true, can: ({ s }) => E.has(s, 'iv') && !busy(s, 'lytic'), met: ({ s }, x) => after(s, 'iv', x.t), run: T => { delete T.s.at.iv; open(T, 'bad', 'The IV has stopped working', 'The arm is swollen around it.'); }, tip: 'Somebody has to say it out loud and place a new one before the next drug or contrast.' },
  'x-air': { t: 'The patient vomits', when: 'any', fits: () => true, can: ({ s }) => !s.event && s.to.spo2 > 91 && s.v.spo2 > 91, met: ({ s }, x) => after(s, 'o2', x.t) || after(s, 'air', x.t), run: T => { const { s, c } = T; delete s.at.o2; s.to.spo2 = 92; s.v.spo2 = 88; open(T, 'bad', `${He(c)} vomits`, 'The saturation falls.'); }, tip: 'Turn the patient on the side, clear the mouth and give oxygen for a saturation of 94% or lower.', src: [G] },
  'x-bleed': { t: 'Bleeding in the brain after the dose', when: 'after', fits: c => !c.blood, can: ({ s, c }) => !!s.lytic && !s.event && !c.blood && !s.later.some(l => l.f === 'leak'), met: ({ s }, x) => s.ct2 > x.t && s.at.cryo > x.t && s.at.nsgy > x.t, run: T => { T.s.later.push({ t: T.s.t, f: 'leak', why: ['bleeding is a known risk of the drug, even when everything was done right'] }); T.good = 'Clotting is being corrected and neurosurgery has taken over.'; T.mine = true; }, tip: 'Stop alteplase if it is running and repeat the CT. Send fibrinogen and clotting tests, but do not wait for them. Give cryoprecipitate 10 units over 10 to 30 minutes and keep the fibrinogen at 150 mg/dL or more. Tranexamic acid 1 g over 10 minutes can be added, above all when cryoprecipitate is slow to come. Treat the pressure and call neurosurgery and hematology.', src: [G, SICH] },
  'x-tongue': { t: 'Angioedema after the dose', when: 'after', fits: c => !c.blood, can: ({ s, c }) => !!s.lytic && !s.event && !c.blood, met: ({ s }, x) => s.at.air > x.t && s.at.allergy > x.t, run: T => { const { s, c } = T; c.event = { k: 'tongue', title: `${His(c)} tongue is swelling`, text: 'One half of the tongue and the lower lip are thick. The voice is muffled.', v: { hr: 104, spo2: 95, rr: 24 }, nihss: s.nih?.n ?? c.nihss.reduce((a, b) => a + b, 0), exam: 'No change in strength. The speech is muffled by the tongue.', done: s => E.has(s, 'allergy') && E.has(s, 'air') && !E.drip(s), good: 'Anesthesia stays at the bedside. The swelling is no larger for now, and it can still grow.' }; s.later = s.later.filter(l => l.f !== 'event'); s.later.push({ t: s.t, f: 'event' }); }, tip: 'Call for airway help first. The drugs do not replace it. Stop alteplase if it is running and hold ACE inhibitors. Give methylprednisolone 125 mg, diphenhydramine 50 mg and famotidine 20 mg. If it grows, give epinephrine 0.3 mg into the muscle. A patient who needs thrombectomy still needs it once the airway is safe.', src: [G, ANGIO] }
};
const surprise = (T, id) => { T.surprises.push({ id, t: T.s.t, title: X[id].t, done: null }); X[id].run(T); };
/* Can it still happen in this code? */
const possible = (T, id) => { const { s, c } = T, x = X[id]; return !s.over && !s.event && x.fits(c) && !(x.when === 'after' ? T.order === 0 || c.doac || c.inr > 1.7 || s.sent && !s.lytic : x.when === 'before' && (s.lytic || s.sent)) && !(id === 'x-ctb' || id === 'x-scan' ? E.has(s, 'ct') : false) && !(id !== 'x-bp' && id !== 'x-iv' && T.surprises.some(y => y.id === id)) && !(id === 'x-drop' && T.order === 0 && s.bp[0] < 185) && (x.when !== 'before' || x.can(T)); };
/* The instructor's list: { id, t, when, now: it can happen now, armed: it waits for its moment } */
export const surprises = T => Object.entries(X).filter(([id]) => possible(T, id) && !T.c.yours?.off?.includes(id)).map(([id, x]) => ({ id, t: x.t, when: x.when, now: x.can(T), armed: T.armed.includes(id), wait: x.wait || (x.when === 'after' ? 'comes 3 minutes after the dose' : 'comes when it fits') }));
/* The instructor's own words: on the big screen, or on the phone of one role, who has to pass it on */
function own(T, o) { if (!o.s) return; T.surprises.push({ id: 'x-own', t: T.s.t, title: o.s, done: null }); if (o.to && LINES.includes(o.to)) fact(T, 'own', o.s, '', null, o.to); else open(T, 'bad', o.s, ''); }
export const LINES = ['lead', 'nurse', 'scan', 'pharm', 'family'];
/* The monitor, set by hand. A running infusion goes on working, so the pressure moves back toward its goal. Low oxygen can be treated again */
export const RANGE = { a: [60, 260], b: [30, 150], h: [25, 200], x: [60, 100], r: [4, 50] };
function set(T, o) {
  const { s } = T, v = k => Number.isInteger(o[k]) ? Math.max(RANGE[k][0], Math.min(RANGE[k][1], o[k])) : null, a = v('a'), b = v('b');
  const said = [(a != null || b != null) && 'pressure', v('h') != null && `pulse ${v('h')}`, v('x') != null && `SpO₂ ${v('x')}%`, v('r') != null && `breaths ${v('r')}`]; if (!said.some(Boolean)) return;
  if (a != null || b != null) { const A = a ?? Math.round(s.bp[0]); s.bp = [A, Math.min(b ?? Math.round(s.bp[1]), A - 10)]; if (s.aim != null) s.aim = Math.min(s.aim, A); }
  for (const [k, i] of [['h', 'hr'], ['x', 'spo2'], ['r', 'rr']]) if (v(k) != null) s.v[i] = s.to[i] = v(k); if (v('x') != null && v('x') <= 94) delete s.at.o2;
  if (said[0]) said[0] += ` ${bp(s)}`; T.surprises.push({ id: 'x-set', t: s.t, title: `New on the monitor: ${said.filter(Boolean).join(', ')}`, done: null });
}

/* ---------- what each phone shows ---------- */
export const NAMES = { nihss: 'Examine: NIH Stroke Scale', angio: 'Call the thrombectomy team', nsgy: 'Call neurosurgery', air: 'Call anesthesia for the airway', iv: 'Place an IV', glu: 'Check the glucose', wt: 'Weigh the patient', labs: 'Send blood to the lab', d50: 'Give dextrose 25 g', o2: 'Give oxygen', swal: 'Do a swallow screen', asa: 'Give aspirin', dapt: 'Give aspirin and clopidogrel', stop: 'Stop the alteplase', fib: 'Send urgent clotting tests', allergy: 'Give methylprednisolone, diphenhydramine and famotidine', epi: 'Give epinephrine 0.3 mg into the muscle', inr: 'Bedside INR', ecg: 'Do an ECG', lab: 'Give labetalol 10 mg', nic: 'Start the blood pressure infusion', lytic: 'Give the thrombolytic', go: 'Move to the angiography suite',
  ct: 'Do the head CT', cta: 'Do the CT angiogram', ctp: 'Do CT perfusion', ct2: 'Repeat the head CT', prep: 'Get the thrombolytic ready', pcc: 'Give four-factor PCC', vitk: 'Give vitamin K 10 mg', ffp: 'Give plasma', cryo: 'Give cryoprecipitate', txa: 'Give tranexamic acid', bpr: 'Get the blood pressure drug ready', icu: 'Intensive care or a monitored bed', unit: 'Stroke unit bed', obs: 'Observation bed' };
/* [action, role, needed now?, may be done at all?]. What is not needed now waits under "Something else", so that the phone does not give the answer away and does not show everything at once */
const TASKS = [
  ['nihss', 'lead', T => !E.has(T.s, 'nihss') || T.s.sweet && !T.s.after], ['angio', 'lead', T => E.has(T.s, 'cta') && !bleedSaid(T), T => E.has(T.s, 'ct')], ['nsgy', 'lead', T => bleedSaid(T), T => E.has(T.s, 'ct')], ['air', 'lead', T => T.s.event === 'tongue' || T.s.v.spo2 < 90 || !!T.s.told.airway],
  ['iv', 'nurse', () => true], ['glu', 'nurse', T => !E.has(T.s, 'glu') || E.has(T.s, 'd50') && !T.s.reglu], ['wt', 'nurse', () => true], ['bpr', 'nurse', T => high(T) && !ctKnown(T), T => !ctKnown(T)], ['labs', 'nurse', T => E.has(T.s, 'iv')], ['d50', 'nurse', T => T.c.glu < 60 && E.has(T.s, 'glu') && !T.s.sweet], ['o2', 'nurse', T => T.s.v.spo2 <= 94], ['stop', 'nurse', T => !!T.s.event && E.drip(T.s), T => E.drip(T.s)],
  ['fib', 'nurse', T => T.s.event === 'bleed' && bleedSaid(T) && (!E.has(T.s, 'fibres') || E.has(T.s, 'cryo') && !T.s.fibok), T => E.has(T.s, 'ct')], ['allergy', 'nurse', T => T.s.event === 'tongue'], ['epi', 'nurse', T => T.s.event === 'tongue' && E.has(T.s, 'allergy')], ['swal', 'nurse', T => T.order === 0 || !!T.s.lytic && !T.s.event], ['dapt', 'nurse', T => T.order === 0 && E.has(T.s, 'swal') && !bleedSaid(T)], ['asa', 'nurse', T => T.order === 0 && E.has(T.s, 'swal') && !bleedSaid(T)], ['inr', 'nurse', T => (T.c.inr > 1.7 || /^Warfarin/.test(T.c.say.meds[0])) && !!said(T, 'meds', 'pills')], ['ecg', 'nurse', () => false], ['lab', 'nurse', () => false, ctKnown],
  ['ct', 'scan', () => true], ['cta', 'scan', T => T.s.st.ct != null], ['ct2', 'scan', T => !!T.s.event && T.s.event !== 'tongue' && !(T.s.ct2 > T.s.at.event), T => E.has(T.s, 'ct')], ['ctp', 'scan', T => { const f = said(T, 'lkw', 'early'); return !!f && heard(T) > 360 && !T.c.blood && E.has(T.s, 'ct') && !bleedSaid(T); }, T => E.has(T.s, 'ct')],
  ['prep', 'pharm', T => T.order !== 0 && !bleedSaid(T)], ['pcc', 'pharm', T => bleedSaid(T) && T.c.inr > 1.7 && !!said(T, 'meds') && !T.s.lytic, T => E.has(T.s, 'ct')], ['vitk', 'pharm', T => bleedSaid(T) && begun(T.s, 'pcc'), T => E.has(T.s, 'ct')], ['cryo', 'pharm', T => T.s.event === 'bleed' && bleedSaid(T), T => E.has(T.s, 'ct')], ['txa', 'pharm', T => T.s.event === 'bleed' && bleedSaid(T), T => E.has(T.s, 'ct')], ['ffp', 'pharm', () => false, T => E.has(T.s, 'ct')]
];
const ONCE = ['air', 'nsgy', 'allergy', 'cryo', 'txa']; // the simulator allows these again, but the phone need not ask for them twice
const running = (T, id) => T.later.find(l => l.id === (id === 'bpr' ? 'ready' : id));
/* here: the roles that somebody has. Returns { alert, say, cards, now, more, jobs, scan }. A card asks for a choice; its buttons are [text, action, choice] */
export function phone(T, role, here) {
  const { s, c } = T, V = { say: [], cards: [], now: [], more: [], jobs: [], scan: false, family: [], also: covers(role, here) }, mine = r => roleOf(r, here) === role;
  for (const f of T.facts) if (f.told == null && (f.role || LEARNED[f.id]) && mine(f.role ? f.role === 'family' ? 'ask' : f.role : LEARNED[f.id])) V.say.push(f);
  if (role === 'family') V.family = ASK.filter(id => !T.facts.some(f => f.id === id));
  else for (const id of ASK) if (mine(LEARNED[id]) && !T.facts.some(f => f.id === id)) V.now.push({ id, t: `Ask: ${QUESTIONS[id][0].toLowerCase()}${QUESTIONS[id].slice(1)}`, role: id === 'meds' ? 'pharm' : 'lead' });
  const later = s.sent && s.sent !== 'go' && !s.event;
  if (!later) for (const [id, r, now, can] of TASKS) {
    if (!mine(r) || running(T, id)) continue; let why = id === 'bpr' ? '' : E.block(s, id); if (id === 'bpr' && T.ready != null) continue; if (id === 'ct' && !why && T.busyTill > s.t) why = `The scanner is free in ${Math.ceil(T.busyTill - s.t)} min`;
    if (/^(In progress|Done|The |No infusion|Tenecteplase is|Already)/.test(why) && !/^The scanner/.test(why)) continue;
    const on = now(T) && !(ONCE.includes(id) && s.at[id] >= (s.at.event ?? 0)); if (!on && can && !can(T)) continue; (on ? V.now : V.more).push({ id, t: id === 'glu' && E.has(s, 'glu') ? 'Check the glucose again' : id === 'nihss' && E.has(s, 'nihss') ? 'Examine again' : NAMES[id], why, role: r });
  }
  if (!later) for (const [id, x] of Object.entries(OWN)) if (mine(x.role) && x.on(T) && T.did[id] == null && !running(T, id)) V.now.unshift({ id, t: x.t, why: x.iv && !E.has(s, 'iv') ? 'Needs IV access' : '', role: x.role });
  if (T.recheck && mine(RIGHTS[T.recheck.id] || 'nurse')) V.cards.push({ id: 'recheck', stop: true, title: `Not given yet: ${NAMES[T.recheck.id].toLowerCase()}`, text: T.recheck.P.map(x => x.text).join(' '), b: [['Hold it', 'hold'], ['Give it anyway', 'anyway', null, 'quiet']] });
  if (mine('scan') && E.has(s, 'ct')) {
    V.scan = true; const no = k => !T.facts.some(f => f.id === k), q = (id, title, L) => V.cards.push({ id, title, text: 'Say it to the team, then press it.', z: true, b: L.map((t, n) => [t, id, { n }]) });
    if (no('blood') && no('ctrep')) q('r-blood', 'Is there blood on the CT?', READ['r-blood'][2]);
    else if (!c.noasp && no('asp') && no('ctrep') && !bleedSaid(T)) q('r-asp', 'ASPECTS on this CT?', ASP);
    if (E.has(s, 'cta') && !c.noocc && no('occ') && no('ctarep')) q('r-occ', 'Which artery is blocked?', OCC);
  }
  if (mine('nurse') && E.has(s, 'iv') && ctKnown(T) && (high(T) || bleedSaid(T) && s.bp[0] > 142) && !busy(s, 'nic') && !running(T, 'nic') && !(s.aim != null && s.goals)) V.cards.push({ id: 'nic', title: 'Start the blood pressure infusion', text: `The pressure is ${bp(s)}. Which systolic goal?`, b: [['Just under 180', 'nic', { goal: '175' }], ['130 to 140', 'nic', { goal: '135' }]] });
  if (mine('nurse') && T.ready != null && !ctKnown(T)) V.cards.push({ id: 'wait', title: 'The blood pressure drug is ready', text: 'Do not start it yet. Wait until you hear that the CT shows no blood.', b: [] });
  if (mine('lead') && !s.lytic && !busy(s, 'lytic') && E.has(s, 'ct') && !later) V.cards.push(T.order == null ? { id: 'order', title: 'Decide: a thrombolytic?', text: 'Ask the team for anything you still need to know.', b: choices(T) } : { id: 'order2', small: true, title: ['No thrombolytic', 'Tenecteplase', 'Alteplase'][T.order], text: 'Your decision.', b: [['Change it', 'change', null, 'quiet']] });
  if (mine('pharm') && T.order && !s.lytic && !busy(s, 'lytic')) V.cards.push(T.dose ? { id: 'dose2', small: true, title: `${T.dose.mg} mg is ready`, text: E.volume(T.dose.drug, T.dose.mg), b: [['Change the dose', 'redose', null, 'quiet']] } : { id: 'dose', dose: T.order === 1 ? 'tnk' : 'alt', title: `Work out the ${T.order === 1 ? 'tenecteplase' : 'alteplase'} dose`, text: said(T, 'wt')?.title.concat('.') || 'Nobody has told you the weight yet.', b: [] });
  if (mine('nurse') && T.dose && T.order && !s.lytic && !busy(s, 'lytic') && T.recheck?.id !== 'lytic') V.cards.push(E.has(s, 'iv') ? { id: 'lytic', title: `Read this to the team before you give ${T.dose.drug === 'tnk' ? 'tenecteplase' : 'alteplase'}`, list: readback(T), b: [['Everyone agrees. Give it', 'lytic']], text: 'If something is wrong or missing, say so and wait.' } : { id: 'noiv', title: 'The thrombolytic is ready', text: 'It needs a working IV first.', b: [] });
  if (mine('lead') && !s.sent && !busy(s, 'go') && !busy(s, 'icu') && !busy(s, 'unit') && !busy(s, 'obs') && (E.has(s, 'cta') || ctKnown(T) && bleedSaid(T) || s.fixed)) V.cards.push({ id: 'send', title: 'Where does the patient go?', text: 'Press this when the team is ready to leave.', b: [...(E.has(s, 'angio') ? [[NAMES.go, 'go']] : []), [NAMES.icu, 'icu'], [NAMES.unit, 'unit'], [NAMES.obs, 'obs']] });
  V.jobs = jobs(T).filter(j => mine(j.role)); const bad = T.feed.findLast(f => f.k === 'bad'); if (bad && s.t - bad.t < 4) V.alert = bad;
  return V;
}
/* The drugs that this hospital uses */
export const choices = T => [['Tenecteplase', 'order', { n: 1 }, 'tnk'], ['Alteplase', 'order', { n: 2 }, 'alt'], ['No thrombolytic', 'order', { n: 0 }]].filter(x => !x[3] || !T.c.yours?.drug || T.c.yours.drug === x[3]).map(x => x.slice(0, 3));
const RIGHTS = { pcc: 'pharm', cryo: 'pharm', txa: 'pharm' };
const role1 = Object.fromEntries(TASKS.map(([id, r]) => [id, r])); Object.assign(role1, { nic: 'nurse', lytic: 'nurse', go: 'lead', icu: 'lead', unit: 'lead', obs: 'lead', ready: 'nurse' });
/* everything that takes time now */
export function jobs(T) {
  const { s } = T, L = s.run.filter(r => !ASK.includes(r.id)).map(r => ({ id: r.id, t: NAMES[r.id] || E.ACTIONS[r.id].t, left: r.to - s.t, part: (s.t - r.from) / (r.to - r.from || 1), role: role1[r.id] || 'nurse' }));
  for (const q of s.queue) if (!ASK.includes(q.id)) L.push({ id: q.id, t: NAMES[q.id], left: null, part: 0, role: role1[q.id] || 'nurse' });
  for (const l of T.later) if (OWN[l.id]) L.push({ id: l.id, t: OWN[l.id].t, left: (l.k - T.k) / 10, part: 1 - (l.k - T.k) / OWN[l.id].d, role: OWN[l.id].role }); else if (l.id === 'ready') L.push({ id: 'bpr', t: 'Getting the blood pressure drug ready', left: (l.k - T.k) / 10, part: 1 - (l.k - T.k) / 10, role: 'nurse' });
  if (s.at.angio != null && !s.at.punct && s.t < s.at.angio + 25 && !s.run.some(r => r.id === 'go') && s.sent !== 'go' && s.event !== 'bleed') L.push({ id: 'team', t: 'The thrombectomy team is coming in', left: s.at.angio + 25 - s.t, part: (s.t - s.at.angio) / 25, role: 'lead' });
  return L;
}
/* Minutes since last well, as the team knows it: a new start time counts once somebody has said it */
export const heard = T => E.onset(T.s) + (T.oldlkw != null && !said(T, 'early') ? T.c.lkw - T.oldlkw : 0);
/* What the nurse reads out before the dose: only what somebody has said to the team, right or wrong */
export function readback(T) {
  const { s } = T, no = 'Nobody has said it', ct = said(T, 'ctrep', 'blood'), pills = said(T, 'pills'), meds = said(T, 'meds'), g = said(T, 'glu');
  return [['Dose', `${E.DRUGS[T.dose.drug][0].split(',')[0]} ${T.dose.mg} mg`], ['Weight', said(T, 'wt')?.title.replace('Weight ', '') || no], ['Head CT', ct ? ct.id === 'ctrep' ? ct.text.split('. ')[0] : ct.title.replace('Head CT: ', '') : no], ['Glucose', g ? g.title.replace('Glucose ', '') : said(T, 'hand') && T.c.hand.match(/Glucose is (\d+)/)?.[1].concat(' mg/dL at the handoff') || no], ['Pressure now', bp(s)], ['Last well', said(T, 'lkw', 'early') ? `${span(heard(T))} ago` : no], ['Drugs', pills?.title || (meds ? meds.title : no)]];
}
/* What the big screen shows as known */
/* A final report takes the place of the first reading */
export const known = T => T.facts.filter(f => f.told != null && f.id !== 'hand' && !(f.id === 'lkw' && said(T, 'early')) && !(f.id === 'risk' && said(T, 'risk2')) && !(f.id === 'meds' && said(T, 'pills')) && !(({ blood: 'ctrep', asp: 'ctrep', occ: 'ctarep' })[f.id] && said(T, { blood: 'ctrep', asp: 'ctrep', occ: 'ctarep' }[f.id]))).sort((a, b) => b.told - a.told || b.n - a.n);
/* The decision, so that it stays in sight on the big screen */
export const plan = T => { const { s } = T, n = T.order; if (n == null) return ''; const drug = ['No thrombolytic', 'Tenecteplase', 'Alteplase'][n]; return s.lytic ? `${E.DRUGS[s.lytic.drug][0].split(',')[0]} ${s.lytic.mg} mg given at ${Math.floor(door(s, s.lytic.t) + 1e-6)} min` : n && T.dose ? `${drug} ${T.dose.mg} mg` : drug; };
/* Minutes until something happens, for the instructor's skip button. Not over a surprise: those come at once */
export const wait = T => { const n = E.next(T.s); return Math.max(0, Math.ceil(n * 10 - 1e-6)); };

/* ---------- the review ---------- */
export function debrief(T) {
  const { s, c } = T, cut = T.surprises.some(x => x.id === 'x-bleed' || x.id === 'x-tongue') && s.at.punct == null; // the surprise ended the code before the artery could be opened
  const at = v => v != null && v < 1e8 ? Math.round(door(s, v)) : null, times = [['CT started', s.st.ct, T.goals.ct]];
  if (s.lytic || !T.weigh && c.steps.some(x => /^Gave the thrombolytic/.test(x[0]))) times.push(['Thrombolytic given', s.lytic?.t, T.goals.lytic]); if (c.evt && !cut) times.push(['Groin puncture', s.at.punct, T.goals.groin]);
  if (c.blood) times.push(['Blood pressure drug started', Math.min(s.at.nic ?? 1e9, s.at.lab ?? 1e9), 60], ...(c.inr > 1.7 ? [['Warfarin reversed', s.at.pcc, 60]] : [])); if (c.glu < 60) times.push(['Glucose checked', s.at.glu, 5 + c.since], ['Dextrose given', s.at.d50, 10 + c.since]);
  /* when the choice is open, holding the drug is no missed step */
  const steps = E.review(s).filter(r => !(T.weigh && !s.lytic && DRUG.test(r.t)) && !(cut && /thrombectomy|Groin puncture/i.test(r.t) && !r.ok)).map(r => ({ ...r, t: r.t.replace(/^The team did not have to question an order$/, 'No drug went ahead with an open problem'), cor: cor(c.id, r.t) }));
  const slow = T.facts.filter(f => !['hand', 'ready', 'no'].includes(f.id) && (f.told == null || f.told - f.t >= 2)).map(f => ({ title: f.title, from: Math.round(door(s, f.t)), to: f.told == null ? null : Math.round(door(s, f.told)), wait: (f.told ?? s.t) - f.t })).filter(f => f.wait >= 2).sort((a, b) => b.wait - a.wait);
  return { questions: c.yours?.questions || [], points: c.yours?.points || [], unjudged: unjudged(c.yours), topic: c.yours?.name || c.topic, sum: c.newsum || c.sum, times: times.map(([t, v, goal]) => ({ t, v: at(v), goal })),
    unsafe: E.failures(s), harm: s.harm.filter(h => !(T.mine && h.k === 'leak')).map(h => ({ t: Math.round(door(s, h.t)), title: h.title, why: h.why })), missed: steps.filter(r => !r.ok).sort((a, b) => b.key - a.key), good: steps.filter(r => r.ok), slow,
    surprises: T.surprises.map(x => ({ title: x.title, own: !X[x.id], tip: X[x.id]?.tip || '', src: X[x.id]?.src || [], t: Math.round(door(s, x.t)), took: x.done == null ? null : Math.round(x.done - x.t) })), seen: SEE.map((t, n) => ({ t, n: T.seen.filter(x => x.n === n).length })), watched: T.seen.length > 0, talk: c.newsum ? null : TALK[c.id] };
}
