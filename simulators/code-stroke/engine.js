/* The clock, the staff and the patient. No page code here, so it can be tested on its own. Time is in minutes from when the stroke team reaches the bedside. c.since is how long the patient had been in the hospital by then. */
export const WHO = { you: 'You', nurse: 'Nurse', scan: 'CT', call: 'Phone' };
/* d: minutes. who: whose hands it takes. need: what must be done first. */
export const ACTIONS = {
  lkw: { g: 'ask', t: 'When were they last well?', d: 1, who: 'you' },
  meds: { g: 'ask', t: 'Medications and last doses', d: 1, who: 'you' },
  risk: { g: 'ask', t: 'Bleeding risks and past illness', d: 1, who: 'you' },
  base: { g: 'ask', t: 'Function before today', d: 1, who: 'you' },
  glu: { g: 'exam', t: 'Fingerstick glucose', d: 1, who: 'nurse', again: 1 },
  iv: { g: 'exam', t: 'IV access', d: 2, who: 'nurse' },
  nihss: { g: 'exam', t: 'NIH Stroke Scale', d: 3, who: 'you', again: 1 },
  wt: { g: 'exam', t: 'Weigh on the bed scale', d: 1, who: 'nurse' },
  inr: { g: 'exam', t: 'Point-of-care INR', d: 2, who: 'nurse' },
  labs: { g: 'exam', t: 'Send blood to the lab', d: 1, who: 'nurse', need: ['iv'] },
  ecg: { g: 'exam', t: '12-lead ECG', d: 4, who: 'nurse' },
  swal: { g: 'exam', t: 'Swallow screen', d: 3, who: 'nurse' },
  ct: { g: 'scan', t: 'Non-contrast head CT', d: 4, who: 'scan' },
  cta: { g: 'scan', t: 'CT angiography, head and neck', d: 3, who: 'scan', need: ['iv', 'ct'] },
  ctp: { g: 'scan', t: 'CT perfusion', d: 4, who: 'scan', need: ['iv', 'ct'] },
  rad: { g: 'scan', t: 'Ask the radiologist to read it now', d: 2, who: 'call', need: ['ct'], again: 2 },
  ct2: { g: 'scan', t: 'Repeat head CT', d: 5, who: 'scan', need: ['ct'], again: 2 },
  prep: { g: 'treat', t: 'Ask pharmacy to ready the thrombolytic', d: 3, who: 'call' },
  lytic: { g: 'treat', t: 'Give the thrombolytic', d: 1, who: 'nurse', need: ['iv'], ask: 'dose' },
  lab: { g: 'treat', t: 'Labetalol 10 mg IV', d: 1, who: 'nurse', need: ['iv'], again: 1 },
  nic: { g: 'treat', t: 'Nicardipine or clevidipine infusion', d: 2, who: 'nurse', need: ['iv'], ask: 'goal', again: 1 },
  angio: { g: 'treat', t: 'Call the thrombectomy team', d: 1, who: 'call' },
  d50: { g: 'treat', t: 'Dextrose 25 g IV', d: 1, who: 'nurse', need: ['iv'] },
  o2: { g: 'treat', t: 'Oxygen by mask', d: 1, who: 'nurse' },
  asa: { g: 'treat', t: 'Aspirin alone', d: 1, who: 'nurse', need: ['swal'] },
  dapt: { g: 'treat', t: 'Aspirin and clopidogrel, loading doses', d: 1, who: 'nurse', need: ['swal'] },
  stop: { g: 'emerg', t: 'Stop the alteplase infusion', d: 1, who: 'nurse' },
  fib: { g: 'emerg', t: 'Urgent fibrinogen, blood count, INR, aPTT, type and cross', d: 1, who: 'nurse', need: ['iv'], again: 2 },
  pcc: { g: 'emerg', t: 'Four-factor PCC', d: 4, who: 'nurse', need: ['iv'] },
  vitk: { g: 'emerg', t: 'Vitamin K 10 mg IV, over 20 minutes', d: 1, who: 'nurse', need: ['iv'] },
  ffp: { g: 'emerg', t: 'Fresh frozen plasma', d: 25, who: 'nurse', need: ['iv'] },
  cryo: { g: 'emerg', t: 'Cryoprecipitate 10 units', d: 10, who: 'nurse', need: ['iv'], again: 2 },
  txa: { g: 'emerg', t: 'Tranexamic acid 1 g IV', d: 10, who: 'nurse', need: ['iv'], again: 2 },
  nsgy: { g: 'emerg', t: 'Call neurosurgery', d: 1, who: 'call', again: 2 },
  air: { g: 'emerg', t: 'Call anesthesia for the airway', d: 1, who: 'call', again: 2 },
  allergy: { g: 'emerg', t: 'Methylprednisolone 125 mg, diphenhydramine 50 mg, famotidine 20 mg IV', d: 2, who: 'nurse', need: ['iv'], again: 2 },
  epi: { g: 'emerg', t: 'Epinephrine 0.3 mg IM', d: 1, who: 'nurse' },
  go: { g: 'send', t: 'Angiography suite, for thrombectomy', d: 5, who: 'call' },
  icu: { g: 'send', t: 'Intensive care or a monitored stroke bed', d: 2, who: 'call' },
  unit: { g: 'send', t: 'Stroke unit bed', d: 2, who: 'call' },
  obs: { g: 'send', t: 'Observation bed, not on the stroke pathway', d: 2, who: 'call' },
};
export const GOALS = { '175': 'Just under 180', '135': '130 to 140' };
export const DRUGS = { tnk: ['Tenecteplase', .25, 25], alt: ['Alteplase, total dose', .9, 90] };
export const rightDose = (drug, kg) => Math.min(DRUGS[drug][1] * kg, DRUGS[drug][2]);
/* The guideline also gives tenecteplase by 10 kg bands (Table 7). Both the exact dose and the band dose are accepted. */
export const band = kg => kg < 60 ? 15 : kg >= 90 ? 25 : 17.5 + 2.5 * Math.floor((kg - 60) / 10);
const topDose = (drug, kg) => Math.max(rightDose(drug, kg) * 1.1, drug === 'tnk' ? band(kg) + .01 : 0);
/* A dose passes when it matches one of the two schemes. The only slack is the half milligram (alteplase: one milligram) that a syringe allows. */
export const doseOk = (drug, mg, kg) => mg <= DRUGS[drug][2] + .01 && (Math.abs(mg - rightDose(drug, kg)) <= (drug === 'tnk' ? .51 : 1.01) || drug === 'tnk' && Math.abs(mg - band(kg)) < .01);
/* What to draw up, as volumes. Tenecteplase is mixed to 5 mg/mL and alteplase to 1 mg/mL. */
export const volume = (drug, mg) => drug === 'tnk' ? `${mg} mg is ${+(mg / 5).toFixed(2)} mL at 5 mg/mL, as one bolus.` : `${mg} mg is ${mg} mL at 1 mg/mL: ${+(mg * .1).toFixed(1)} mg over 1 minute, then ${+(mg * .9).toFixed(1)} mg over 60 minutes.`;
/* Perfusion criteria of EXTEND: ratio above 1.2, more than 10 mL to save, core under 70 mL. */
export const mismatch = c => !!c.perf && c.perf[1] / c.perf[0] > 1.2 && c.perf[1] - c.perf[0] > 10 && c.perf[0] < 70;
/* Who speaks a line. */
export const TEAM = { nurse: 'Nurse', pharm: 'Pharmacist', rad: 'Radiologist', ivr: 'Interventionalist' };
const ANGIO_READY = 25, REPORT = 6, LAB = 25, WINDOW = 270, DRIP = 60;
export const has = (s, id, t = Infinity) => s.at[id] != null && s.at[id] <= t;
export const hm = m => { const d = ((Math.floor(m) % 1440) + 1440) % 1440; return `${d / 60 | 0}:${String(d % 60).padStart(2, '0')}`; };
/* Limits are compared with the rounded numbers on the monitor. For a thrombolytic the guideline asks for under 185 and under 110 before the dose and under 180/105 after it, so the limit itself is too high. Before thrombectomy alone, 185/110 is still fine. */
const over = (s, x, y) => Math.round(s.bp[0]) >= x || Math.round(s.bp[1]) >= y, above = (s, x, y) => over(s, x + 1, y + 1);
/* The later window: perfusion is done and shows tissue to save, thrombectomy is not an option, and no more than 24 hours have passed since last well. The guideline stops at 9 hours from the middle of sleep, OPTION and TRACE-III went to 24. */
const sleepAge = s => s.c.arr + s.c.since + s.t - s.c.mid;
const lateOk = s => s.c.ext && !s.c.evt && has(s, 'ctp') && mismatch(s.c) && onset(s) <= 1440;
export const door = (s, t = s.t) => t + s.c.since;
export const onset = (s, t = s.t) => s.c.arr + s.c.since + t - s.c.lkw;
export const span = m => { const n = Math.floor(Math.abs(m) + 1e-6); return n >= 60 ? `${n / 60 | 0} h ${n % 60} min` : `${n} min`; };
export const bp = s => `${Math.round(s.bp[0])}/${Math.round(s.bp[1])}`;
const total = c => c.nihss.reduce((a, b) => a + b, 0);
const They = c => /^Woman/.test(c.alert) ? 'She' : 'He';
const Their = c => /^Woman/.test(c.alert) ? 'Her' : 'His';
/* hands: how many tasks each can do at once. A team of real people (the mock code) can do more side by side than one learner. */
export function create(c, quiet = false, hands = null) {
  const v = { hr: c.hr, spo2: c.spo2, rr: c.rr };
  const s = { c, t: 0, at: {}, st: {}, run: [], queue: [], later: [], log: [], stops: [], orders: [], waste: [], harm: [], reads: {}, bp: [...c.bp], v, to: { ...v }, aim: null, over: false, sent: null, n: 0,
    fixed: false, event: null, ev: null, nih: null, told: {}, quiet, hands, recheck: null, reglu: null, acted: 0, asked: 0 };
  for (const id of c.got) { s.at[id] = 0; s.st[id] = 0; }
  say(s, 'done', 'You are at the bedside', c.door); say(s, 'talk', 'Handoff', c.hand, 'nurse');
  return s;
}
/* k: tone of the line. who: set when a member of the team says it. */
/* id: what the line is the result of, for a page that shows each result to one person. */
const say = (s, k, title, text, who, id) => { s.log.push({ n: s.n++, t: s.t, k, title, text, who, id }); };
export const low1 = t => t[0].toLowerCase() + t.slice(1);
const cap = (s, who) => s.hands?.[who] ?? (who === 'nurse' ? 3 : 1);
const busy = (s, id) => s.run.some(r => r.id === id) || s.queue.some(r => r.id === id);
/* Ordered, running or done since time t. */
const begun = (s, id, t = 0) => busy(s, id) || s.at[id] >= t;
const pressor = s => begun(s, 'nic') || begun(s, 'lab');
/* The team knows about the hemorrhage: from the reader, the report or a repeat scan. */
export const bleedKnown = s => s.event === 'bleed' || (s.c.blood && (s.reads.blood?.v === 'Hemorrhage' || has(s, 'ctrep') || s.ct2 != null));
/* Alteplase runs for an hour. Tenecteplase is a single bolus, so nothing is left to stop. */
export const drip = s => s.lytic?.drug === 'alt' && s.t < s.lytic.t + DRIP && !has(s, 'stop');
/* What the nurse reads out before the dose. It states what is known and does not say what is wrong. */
export const timeout = s => { const { c } = s, m = has(s, 'meds'); return [
  ['Head CT', !has(s, 'ct') ? 'Not done' : has(s, 'ctrep') ? `Radiology: ${c.blood ? 'hemorrhage' : 'no hemorrhage'}` : s.reads.blood ? `You read: ${s.reads.blood.v.toLowerCase()}. Radiology has not confirmed it` : 'Not read'],
  ['Glucose', !has(s, 'glu') ? 'Not checked' : s.reglu ? `${s.reglu} after dextrose` : begun(s, 'd50') ? `${c.glu}, dextrose ordered, not checked again` : `${c.glu}`],
  ['Pressure', `${bp(s)} now`], ['Last well', has(s, 'lkw') ? `${span(onset(s))} ago` : 'Not asked'], ...(c.mid != null && has(s, 'lkw') ? [['Middle of sleep', `${span(sleepAge(s))} ago`]] : []),
  ['Blood thinners', !m ? 'Not asked' : c.doac ? 'Apixaban at 6 this morning' : c.inr > 1.7 ? 'Warfarin' + (inrKnown(s) ? `, INR ${c.inr}` : ', no INR yet') : 'None'], ['Weight', has(s, 'wt') ? `${c.kg} kg` : 'Not measured']]; };
const inrKnown = s => has(s, 'inr') || has(s, 'labres');
const ctRead = s => !!s.reads.blood || has(s, 'ctrep');
/* Why an action cannot start now, or '' when it can. */
export function block(s, id) {
  const a = ACTIONS[id]; if (s.over) return 'The code is over';
  if (busy(s, id)) return 'In progress';
  if (id === 'glu' && has(s, 'glu') && (s.at.d50 == null || s.reglu)) return 'Done';
  if (id === 'rad' && has(s, 'ctrep') && (!has(s, 'cta') || has(s, 'ctarep'))) return 'The report is back';
  if (id === 'stop' && !drip(s)) return !s.lytic ? 'No infusion is running' : s.lytic.drug === 'tnk' ? 'Tenecteplase is a single bolus' : has(s, 'stop') ? 'Done' : 'The infusion has finished';
  if (!a.again && has(s, id)) return 'Done';
  const wait = (a.need || []).filter(n => !has(s, n) && !busy(s, n));
  if (wait.length) return { iv: 'Needs IV access', ct: 'Needs the head CT first', swal: 'Needs a swallow screen' }[wait[0]];
  if (a.g === 'send' && s.sent) return 'Already sent';
  return '';
}

/* ---------- the team speaks up ---------- */
/* Reasons to question an order. Each is { k, who, text }. An empty list means the order goes straight through. */
export function challenge(s, id, o) {
  const { c } = s, P = [], add = (k, text, who = 'nurse') => P.push({ k, who, text }), low = c.glu < 60 && !s.sweet, again = c.glu < 60 && !s.reglu, sugar = begun(s, 'd50') ? 'Dextrose is ordered, but nobody has checked the glucose again.' : `The glucose is ${c.glu} and has not been treated.`, b = bleedKnown(s), lytic = s.lytic || busy(s, 'lytic');
  if (id === 'lytic') {
    if (!has(s, 'ct')) add('ct', 'There is no head CT yet. We do not know if this is a bleed.'); else if (b) add('blood', 'The CT shows a hemorrhage. This drug could kill the patient.'); else if (!ctRead(s)) add('unread', 'Nobody has read the CT yet. Is there any bleeding?'); else if (!has(s, 'ctrep') && !o.own) add('own', 'Radiology has not confirmed the CT. Do you confirm that you see no bleeding?');
    if (!has(s, 'glu')) add('glu', 'Nobody has checked the glucose.'); else if (again) add('glu', sugar); else if (s.fixed) add('clear', 'The deficit cleared when the glucose came up. There is no deficit to treat now.');
    if (over(s, 185, 110)) add('bp', `The pressure is ${bp(s)}. It has to be below 185/110.`);
    if (!has(s, 'lkw')) add('time', 'We do not know when the patient was last well.', 'pharm'); else if (onset(s) > WINDOW && !lateOk(s)) add('time', `It has been ${span(onset(s))} since last well, past 4 and a half hours. ${c.ext && has(s, 'ctp') ? !mismatch(c) ? 'Perfusion does not show enough tissue to save.' : 'It is also more than 24 hours since last well.' : c.evt && has(s, 'cta') ? 'The later window is for patients who cannot have thrombectomy, and this one can.' : 'After that, perfusion or MRI has to show tissue to save first.'}`, 'pharm');
    if (!has(s, 'meds')) add('meds', 'Nobody has asked about blood thinners.', 'pharm'); else if (c.doac) add('doac', c.doac + ' Do not give a thrombolytic.', 'pharm'); else if (c.inr > 1.7) add('inr', inrKnown(s) ? `The INR is ${c.inr}. The limit is 1.7.` : 'The patient takes warfarin and we have no INR yet.', 'pharm');
    if (!has(s, 'meds') && c.inr > 1.7 && inrKnown(s)) add('inr', `The INR is ${c.inr}. The limit is 1.7.`, 'pharm');
    if (!has(s, 'wt')) add('wt', 'There is no weight, so I cannot check the dose. The bed scale takes a minute.', 'pharm'); else if (!doseOk(o.drug, o.mg, c.kg)) add('dose', `${o.mg} mg does not match a weight of ${c.kg} kg.`, 'pharm');
  }
  if (id === 'asa' || id === 'dapt') {
    if (b) add('blood', 'There is a hemorrhage. Antiplatelet drugs can make it grow.'); else if (!has(s, 'ct')) add('ct', 'There is no head CT yet.'); else if (!ctRead(s)) add('unread', 'Nobody has read the CT yet. Is there any bleeding?');
    if (lytic) add('anti', 'The thrombolytic is on board. Antiplatelet drugs usually wait for the 24-hour scan.', 'pharm');
  }
  if (id === 'pcc' || id === 'vitk' || id === 'ffp') { if (s.event === 'bleed' && !c.blood) add('rev', 'This reverses warfarin, not a thrombolytic. Cryoprecipitate replaces what the thrombolytic used up.', 'pharm'); else if (!b) add('rev', has(s, 'ct') && ctRead(s) ? 'There is no hemorrhage to treat. This can cause clots.' : 'We have no CT showing a hemorrhage yet.', 'pharm'); }
  if (id === 'cryo' || id === 'txa') { if (!s.lytic && c.blood && b) add('rev', 'No thrombolytic was given. This does not reverse warfarin.', 'pharm'); else if (!b) add('rev', 'There is no known hemorrhage to treat.', 'pharm'); }
  if (id === 'lab' || id === 'nic') {
    const [x, y] = s.lytic ? [180, 105] : [185, 110];
    if (!b && over(s, x, y) && !has(s, 'ct')) add('ct', 'There is no head CT yet, so we do not know if this is a bleed. I can have the drug ready and start it when you have seen the CT.'); else if (!b && over(s, x, y) && !ctRead(s)) add('unread', 'Nobody has read the CT yet. Is there any bleeding? The right pressure depends on it.');
    if (b) { if (s.bp[0] < 140 && c.blood) add('low', `The systolic is already ${Math.round(s.bp[0])}. Stop lowering at 130.`); }
    else if (!over(s, x, y)) add('low', `The pressure is ${bp(s)}, already under ${x}/${y}. Lowering it can starve the brain beyond a blocked artery.`);
    else if (id === 'nic' && o?.goal === '135') add('low', 'A goal of 130 to 140 is for a hemorrhage. We have not seen one. A blocked artery needs more pressure than that.');
  }
  if (ACTIONS[id].g === 'send' && id !== 'go') {
    if (low && !begun(s, 'd50')) add('leave', has(s, 'glu') ? `The glucose is still ${c.glu}. Treat it before we move.` : 'Nobody has checked the glucose.'); else if (again) add('recheck', 'Nobody has checked the glucose since the dextrose.');
    else if (!has(s, 'ct') && !s.fixed) add('leave', 'We are leaving without a head CT.');
    else if (b && c.blood) { if (vka(c) && !begun(s, 'pcc') && !begun(s, 'ffp')) add('leave', 'The warfarin has not been reversed.'); if (!pressor(s)) add('leave', `The pressure is ${bp(s)} and has not been treated.`); }
    else if (!s.fixed && !b) { if (!has(s, 'cta')) add('leave', 'We have not looked at the arteries.'); else if (c.evt) add('leave', 'The artery is still blocked. Is the angiography suite not the right place?'); }
    if (s.lytic && id !== 'icu') add('bed', 'After a thrombolytic, the patient needs checks every 15 minutes. That bed cannot do it.');
  }
  return P;
}
/* A test or treatment that adds nothing now. Said at the time and listed in the review. */
function needless(s, id) {
  const { c } = s, h = onset(s), low = c.glu < 60;
  if (id === 'ctp') {
    if (bleedKnown(s)) return 'Perfusion has no role in a hemorrhage. It only takes time away from treatment.';
    if (s.fixed) return 'The deficit cleared with glucose. There is nothing for perfusion to answer.';
    if (h <= 360) return `${has(s, 'lkw') ? `It has been ${span(h)} since last well.` : 'Ask when the patient was last well first.'} Within 6 hours, the plain CT decides the thrombolytic and the CT angiogram decides thrombectomy. Perfusion can only delay them.`;
  }
  if (id === 'ecg' && !(s.lytic || s.sent || s.fixed || bleedKnown(s) || has(s, 'cta'))) return 'An ECG is recommended, but it should not hold up treatment. It can wait until that is decided.';
  if (id === 'inr' && c.doac) return 'The INR does not measure apixaban. A normal value would not make a thrombolytic safe.';
  if (id === 'inr' && has(s, 'meds') && c.inr < 1.2) return 'The patient takes no blood thinner, so there is no reason to wait for an INR.';
  if (id === 'ct2' && !c.blood && !s.event && !s.harm.length) return 'Nothing has changed since the first CT. A repeat adds radiation and time.';
  if (id === 'o2' && s.v.spo2 > 94 && !c.nbo) return `The saturation is ${Math.round(s.v.spo2)}%. Oxygen is for a saturation of 94% or lower.`;
  if (id === 'd50' && (!low || s.sweet)) return has(s, 'glu') ? 'The glucose is not low. High glucose can make a stroke worse.' : 'Check the glucose first. It takes a minute.';
  if (id === 'ffp' && c.blood) return 'Plasma takes far longer than four-factor PCC and lowers the INR less reliably.';
  return '';
}
/* Returns true when the order is placed, false when it cannot be, or the list of objections when the team questions it. */
export function act(s, id, opt, force = false) {
  if (block(s, id)) return false;
  const P = challenge(s, id, opt); if (P.length && !force) return P;
  if (P.length) { s.stops.push({ t: s.t, id, k: P.map(x => x.k), text: P.map(x => x.text).join(' '), forced: true }); say(s, 'warn', `You go ahead: ${low1(ACTIONS[id].t)}`, ''); }
  const w = needless(s, id); if (w) { s.waste.push({ t: s.t, id, d: ACTIONS[id].d, text: w }); say(s, 'warn', ACTIONS[id].t, w, id === 'ctp' || id === 'ct2' ? 'rad' : id === 'ffp' ? 'pharm' : 'nurse'); }
  const rec = { id, t: s.t }; s.orders.push(rec); s.acted = s.t; s.queue.push({ id, opt, t: s.t, P, rec }); fill(s); return true;
}
/* The learner listened and changed the order. */
export function cancel(s, id, P) { s.stops.push({ t: s.t, id, k: P.map(x => x.k), text: P.map(x => x.text).join(' '), forced: false }); s.acted = s.t; }
function fill(s) {
  for (let i = 0; i < s.queue.length; i++) {
    const q = s.queue[i], a = ACTIONS[q.id];
    if (s.run.filter(r => ACTIONS[r.id].who === a.who).length >= cap(s, a.who)) continue;
    if ((a.need || []).some(n => !has(s, n))) continue;
    s.queue.splice(i--, 1); if (changed(s, q)) continue;
    let d = a.d; if (q.id === 'lytic' && !has(s, 'prep')) d += 3;
    if (q.id === 'go') { const no = refuse(s); if (no) { s.stops.push({ t: s.t, id: 'go', k: ['evt'], text: no }); say(s, 'warn', 'The interventionalist declines', no, 'ivr'); q.rec.stopped = s.t; continue; } const r = s.at.angio + ANGIO_READY; if (s.t < r) d += r - s.t; }
    /* The CT starts two minutes before its pictures are ready; the rest of its time is the walk to the scanner. */
    s.st[q.id] = a.again === 2 || s.st[q.id] == null ? s.t + (q.id === 'ct' ? d - 2 : 0) : s.st[q.id]; s.run.push({ id: q.id, opt: q.opt, P: q.P, rec: q.rec, from: s.t, to: s.t + d });
  }
}
/* An order is checked when it is placed, again when its turn comes, and a third time as the drug goes in. A new problem sends it back to the learner. */
const CHECKED = ['lytic', 'asa', 'dapt', 'lab', 'nic', 'pcc', 'cryo', 'txa'];
function changed(s, q) {
  if (!CHECKED.includes(q.id)) return false; const old = (q.P || []).map(x => x.k), P = challenge(s, q.id, q.opt), fresh = P.filter(x => !old.includes(x.k)); if (!fresh.length) return false;
  if (q.rec) q.rec.stopped = s.t; s.recheck = { id: q.id, opt: q.opt, P }; s.held = (s.held || 0) + 1; say(s, 'warn', `Stopped at the final check: ${low1(ACTIONS[q.id].t)}`, fresh.map(x => x.text).join(' '), fresh[0].who); return true;
}
/* Clear errors in a run, listed first in the review. */
/* Judged from the patient's real state as the drug goes in, whether or not anyone had asked. */
function hazards(s, o) {
  const { c } = s, B = []; if (c.blood) B.push('blood'); if (over(s, 185, 110)) B.push('bp'); if (c.glu < 60 && !s.sweet) B.push('glu'); if (s.fixed) B.push('clear'); if (c.doac) B.push('doac');
  if (onset(s) > WINDOW && !lateOk(s)) B.push('time'); if (c.inr > 1.7) B.push('inr'); if (o.mg > topDose(o.drug, c.kg) || o.mg < rightDose(o.drug, c.kg) * .9) B.push('dose'); return B;
}
export function failures(s) {
  const F = [], { c } = s, W = { ct: 'without a head CT', own: 'without confirming the CT', unread: 'before anyone had read the CT', glu: 'with a glucose problem still open', clear: 'after the deficit had cleared', bp: 'with the pressure above the limit', time: 'outside the time window', meds: 'before anyone had asked about blood thinners', inr: 'with the INR above 1.7', doac: 'hours after a dose of apixaban', dose: 'at a dose more than 10% off for the weight' };
  if (s.lytic) { if (c.blood) F.push(s.lytic.own ? 'A thrombolytic was given to a patient with a hemorrhage. It rested on your own reading of the CT, which was wrong.' : 'A thrombolytic was given to a patient with a hemorrhage.'); const x = s.stops.filter(x => x.id === 'lytic' && x.forced).at(-1), k = [...new Set([...s.lytic.bad, ...(x?.k || []).filter(k => k !== 'dose')])].filter(k => W[k]).map(k => W[k]); if (k.length) F.push(`The thrombolytic was given ${k.join(', ')}.` + (s.lytic.drug === 'tnk' && s.lytic.mg >= .35 * c.kg ? ' Tenecteplase 0.4 mg/kg is not a stroke dose: the 2026 guideline does not recommend it, because it may cause more bleeding without a better recovery. Use 0.25 mg/kg, 25 mg at most.' : '')); }
  for (const x of s.stops) if (x.forced && (x.id === 'asa' || x.id === 'dapt') && has(s, x.id) && c.swal) F.push(x.k.includes('anti') ? 'Antiplatelet drugs were given within 24 hours of a thrombolytic.' : 'Antiplatelet drugs were given before hemorrhage was excluded.');
  if (s.stops.some(x => x.forced && x.k.includes('leave'))) F.push('The patient left the emergency department with an urgent problem untreated.');
  return F;
}
function refuse(s) {
  if (!has(s, 'angio')) return 'Nobody has called us yet. Call the thrombectomy team first.';
  if (s.event === 'bleed') return 'The patient is bleeding. We cannot open the artery now.';
  if (!has(s, 'cta')) return 'There is no CT angiogram, so there is no target.';
  return s.c.evt ? '' : s.c.noevt;
}
function finish(s, r) {
  const { id, opt } = r, { c } = s; if (id === 'lytic' && changed(s, r)) return; if (r.rec) r.rec.done = s.t; s.at[id] = s.at[id] != null && ACTIONS[id].again === 1 ? s.at[id] : s.t;
  if (id === 'lab') { const from = s.aim ?? s.bp[0]; s.aim = Math.max(Math.min(from, s.bp[0]) * .88, 120); }
  if (id === 'nic') { s.aim = Math.min(+opt.goal, s.bp[0]); (s.goals ||= []).push([s.t, opt.goal]); }
  if (id === 'd50' && c.glu < 60) s.later.push({ t: s.t + 4, f: 'fix' });
  if (id === 'glu' && s.sweet) s.reglu = 148;
  if (id === 'rad') { for (const k of ['ct', 'cta']) if (has(s, k) && !has(s, k + 'rep')) { s.later = s.later.filter(l => !(l.f === 'rep' && l.id === k)); late(s, { f: 'rep', id: k }); } return; }
  if (id === 'cryo' && s.event === 'bleed') s.fibok = false;
  if (id === 'fib') s.later.push({ t: s.t + 15, f: 'fib', cryo: s.event === 'bleed' && s.at.cryo > s.at.event });
  if (id === 'labs') s.later.push({ t: s.t + LAB, f: 'labs' });
  if (id === 'ct' || id === 'cta') s.later.push({ t: s.t + REPORT, f: 'rep', id });
  if (id === 'lytic') {
    s.lytic = { ...opt, t: s.t, onset: onset(s), bad: hazards(s, opt) }; const why = [];
    if (c.blood) s.later.push({ t: s.t + 4, f: 'flood' });
    else {
      if (over(s, 185, 110)) why.push(`the pressure was ${bp(s)} when the drug went in`);
      if (opt.mg > topDose(opt.drug, c.kg)) why.push(`the dose of ${opt.mg} mg was too high for ${c.kg} kg`);
      if (s.lytic.onset > WINDOW && !lateOk(s)) why.push(`it was given ${span(s.lytic.onset)} after the patient was last well`);
      if (has(s, 'asa') && c.swal || has(s, 'dapt') && c.swal) why.push('antiplatelet drugs were already on board');
      if (why.length) s.later.push({ t: s.t + 12, f: 'leak', why }); if (c.event) s.later.push({ t: s.t + c.event.after, f: 'event' });
    }
  }
  if ((id === 'asa' || id === 'dapt') && c.swal && s.lytic && !s.event && !s.later.some(l => l.f === 'leak')) s.later.push({ t: s.t + 12, f: 'leak', why: ['antiplatelet drugs were added to the thrombolytic'] });
  if (id === 'angio') s.later.push({ t: s.t + ANGIO_READY, f: 'ready' });
  if (id === 'nihss' && s.sweet) s.after = true;
  if (id === 'ct2') s.ct2 = s.t;
  if (id === 'air') { s.to.spo2 = Math.max(s.to.spo2, 97); s.to.rr = Math.max(s.to.rr, 14); }
  if (id === 'o2') s.to.spo2 = Math.min(99, Math.max(s.to.spo2, s.to.spo2 + 3));
  if (ACTIONS[id].g === 'send') { s.sent = id; if (id === 'go') s.later.push({ t: s.t + 8, f: 'punct' }); else if (r.P?.some(x => x.k === 'leave')) s.later.push({ t: s.t + 6, f: 'left' }); }
  say(s, id in { ct: 1, cta: 1, ctp: 1, ct2: 1 } ? 'scan' : 'done', ...result(s, id, opt), undefined, id);
}
function result(s, id, o) {
  const { c } = s, x = c.say || {};
  if (id === 'glu') return [`Glucose ${s.sweet ? 148 : c.glu} mg/dL`, ''];
  if (id === 'wt') return [`Weight ${c.kg} kg`, ''];
  if (id === 'inr') return [`Point-of-care INR ${c.inr.toFixed(1)}`, c.inrNote || ''];
  if (id === 'lytic') return [`${DRUGS[o.drug][0].split(',')[0]} ${o.mg} mg given`, `${volume(o.drug, o.mg)} Exact dose: ${DRUGS[o.drug][1]} mg/kg × ${c.kg} kg = ${+rightDose(o.drug, c.kg).toFixed(1)} mg, maximum ${DRUGS[o.drug][2]} mg.` + (o.drug === 'tnk' ? ` Weight-band table: ${band(c.kg)} mg. Given ${span(s.lytic.onset)} after last well, ${s.lytic.onset <= 180 ? 'within the 3 hours of the US label.' : s.lytic.onset <= WINDOW ? 'past the 3 hours of the US label and within the 4.5 hours of the guideline.' : 'past the 3 hours of the US label and past 4.5 hours.'}` : '')];
  if (id === 'nic') return ['The pressure infusion is running', `Systolic goal: ${GOALS[o.goal].toLowerCase()}.`];
  if (id === 'ct2') return s.event === 'bleed' ? [c.blood ? 'Repeat CT: much larger hemorrhage' : 'Repeat CT: new hemorrhage', s.ev.ct] : c.blood && s.told.grow ? ['Repeat CT: larger hemorrhage', 'The hemorrhage has grown from about 22 mL to about 40 mL. No image is shown, because this did not happen to the patient whose scan you see.'] : ['Repeat CT: no change', 'No new finding.'];
  if (id === 'nihss') return s.nih ? [`NIH Stroke Scale: ${s.nih.n}`, s.nih.text] : [`NIH Stroke Scale: ${total(c)}`, c.exam];
  if (id === 'angio') return ['Thrombectomy team called', 'They will be ready in 25 minutes.'];
  if (id === 'go') return ['In the angiography suite', 'The groin is being prepared.' + (!s.lytic && above(s, 185, 110) ? ` The pressure is ${bp(s)}. We keep treating it here. The target before puncture is 185/110 or lower.` : '')];
  if (id === 'ct') return ['Head CT is on the screen', 'Read it now, or wait 6 minutes for the radiologist.'];
  if (id === 'cta') return ['CT angiogram is on the screen', 'Read it now, or wait 6 minutes for the radiologist.'];
  if (id === 'ctp') return ['CT perfusion is done', c.ctp];
  const base = {
    iv: ['IV access is in', ''], labs: ['Blood sent', 'Results take about 25 minutes.'],
    ecg: [c.af ? 'ECG: atrial fibrillation' : 'ECG: sinus rhythm', 'No ST elevation.'], swal: [c.swal ? 'Swallow screen passed' : 'Swallow screen failed', c.swal ? '' : 'Nothing by mouth.'], prep: ['Pharmacy is ready', 'The drug is at the bedside.'], lab: ['Labetalol 10 mg given', ''], d50: ['Dextrose given', 'Check the glucose and the patient again in a few minutes.'], stop: ['The alteplase is off', ''], fib: ['Blood sent', 'Fibrinogen is back in about 15 minutes. Blood is being matched.'],
    o2: ['Oxygen on', ''], asa: [c.swal ? 'Aspirin given' : 'Aspirin not given', c.swal ? '' : 'The patient failed the swallow screen.'], dapt: [c.swal ? 'Aspirin 325 mg and clopidogrel 300 mg given' : 'Not given', c.swal ? '' : 'The patient failed the swallow screen.'],
    pcc: ['Four-factor PCC is in', ''], vitk: ['Vitamin K 10 mg is running', 'Over 20 minutes, once.'], ffp: ['Plasma is in', 'It took 25 minutes.'], cryo: ['Cryoprecipitate is in', ''], txa: ['Tranexamic acid is in', ''], nsgy: ['Neurosurgery is on the way', ''], air: ['Anesthesia is at the bedside', s.v.spo2 < 92 ? 'The airway is secured.' : ''], allergy: ['All three drugs are in', ''], epi: ['Epinephrine given', ''],
    icu: ['The monitored bed is ready', 'The patient is moved with a nurse.'], unit: ['The stroke unit takes the patient', ''], obs: ['The observation unit takes the patient', ''],
  }[id];
  return x[id] || base;
}

/* ---------- when things go wrong ---------- */
/* w: { title, text, why, bp, hr, spo2, rr, add, exam }. why is the line for the review. */
function worse(s, k, w) {
  s.told[k] = 1; s.harm.push({ t: s.t, k, title: w.title, why: w.why });
  if (w.bp) { s.bp = [...w.bp]; s.aim = null; } for (const i of ['hr', 'spo2', 'rr']) if (w[i] != null) s.to[i] = w[i];
  if (w.add) s.nih = { n: Math.min(42, (s.nih?.n ?? total(s.c)) + w.add), text: w.exam };
  say(s, 'bad', w.title, w.text, 'nurse');
}
const NOIMAGE = 'No image is shown, because this did not happen to the patient whose scans you see.';
/* A hemorrhage that starts or grows because of a drug. The rest of the code is now about saving the patient. */
function bleed(s, k, w, ct, good) {
  const { c } = s; s.later = s.later.filter(l => !['event', 'leak', 'punct', 'left', 'ready'].includes(l.f)); s.run = s.run.filter(r => r.id !== 'go'); s.queue = s.queue.filter(r => r.id !== 'go');
  const stop = s.sent === 'go'; if (stop) s.sent = null;
  worse(s, k, { ...w, text: w.text + (stop ? ' The thrombectomy stops.' : '') }); s.event = 'bleed'; s.at.event = s.t; s.closed = false;
  s.ev = { k: 'bleed', ct, good, done: s => s.ct2 > s.at.event && s.at.nsgy > s.at.event && s.fibok && s.at.cryo > s.at.event && !drip(s) && s.bp[0] <= 181 }; s.later.push({ t: s.t + 45, f: 'end' });
}
const vka = c => c.inr > 1.7; // the hemorrhage of a mock code can come without warfarin
const occluded = c => !!(c.mark || c.markpx);
/* Checks the bedside every half minute: first what goes wrong, then what the team would say. Each line comes once. */
function watch(s) {
  const { c, t } = s, d = door(s), He = They(c), b = bleedKnown(s), once = (k, on) => on && !s.told[k] && (s.told[k] = 1), going = begun(s, 'go') || s.sent === 'go';
  if (s.sent && s.sent !== 'go' && !s.event) return;
  /* harms */
  if (c.glu < 60 && !s.sweet && !has(s, 'd50')) {
    if (t >= 9 && !s.told.seize) worse(s, 'seize', { title: `${He} is having a seizure`, text: 'All four limbs are shaking. The saturation is falling.', why: `The glucose was ${c.glu} mg/dL and had not been treated after 9 minutes. The brain has almost no store of glucose, so a level this low causes seizures and then coma.`, hr: 132, spo2: 89, rr: 26, add: 12, exam: 'Drowsy after a seizure. Does not follow commands.' });
    if (t >= 20 && !s.told.coma) worse(s, 'coma', { title: `${He} does not wake up`, text: 'No response to a loud voice. Breathing is slow.', why: 'The low glucose lasted more than 20 minutes at the bedside. Long, severe hypoglycemia can injure the brain for good.', hr: 112, spo2: 84, rr: 8, add: 12, exam: 'No response to voice.' });
  }
  if (c.blood && !s.event) {
    const open = [vka(c) && !has(s, 'pcc') && !has(s, 'ffp') && 'the warfarin was not reversed', !has(s, 'nic') && !has(s, 'lab') && 'the pressure was not treated'].filter(Boolean);
    if (d >= 60 && open.length && !s.told.grow) grow(s, open);
    if (d >= 90 && open.length && !s.told.herniate) worse(s, 'herniate', { title: vka(c) ? 'The left pupil is wide' : 'One pupil is wide', text: `${He} does not respond. The pulse is slow.`, why: `90 minutes after arrival, ${open.join(' and ')}. The growing hemorrhage pushed on the brainstem.`, bp: [226, 122], hr: 48, spo2: 88, rr: 8, add: 10, exam: `No response to voice. ${vka(c) ? 'The left' : 'One'} pupil is wide and does not react.` });
  }
  if (occluded(c) && !s.event && !s.at.punct && (has(s, 'lab') || has(s, 'nic')) && s.bp[0] < 142 && !s.told.starve) worse(s, 'starve', { title: 'The weakness is worse', text: `It got worse as the pressure fell. It is now ${bp(s)}.`, why: `The pressure was lowered to ${bp(s)} while the artery was still blocked. Tissue beyond the block depends on that pressure.`, add: 4, exam: 'All the earlier deficits are deeper than on arrival.' });
  if (c.evt && !going && !s.event && !s.sent) {
    if (c.id === 'basilar' && d >= 60 && !has(s, 'air') && !s.told.airway) worse(s, 'airway', { title: `${He} is snoring and hard to wake`, text: 'He is not protecting his airway. The saturation is falling.', why: 'An hour after arrival, the basilar artery was still blocked and nobody was watching the airway. This artery feeds the parts of the brainstem that keep a person awake and breathing.', spo2: 84, rr: 9, add: 8, exam: 'Does not wake to a firm touch. Weak on both sides.' });
    if (d >= 90 && !s.told.stroke) worse(s, 'stroke', { title: 'The deficit is worse', text: `${He} is drowsier and weaker than on arrival.`, why: '90 minutes after arrival, the artery was still blocked and the patient was not on the way to thrombectomy.', add: 4, exam: 'Drowsier. All the earlier deficits are deeper.' });
  }
  if (s.event === 'bleed' && t >= s.at.event + 12 && !begun(s, 'cryo', s.at.event) && !begun(s, 'txa', s.at.event) && !s.told.pupil && !s.told.flood && !s.closed) worse(s, 'pupil', { title: 'One pupil is wide', text: `${He} no longer opens the eyes. The pulse is slow.`, why: '12 minutes after the hemorrhage began, nothing had been given to correct clotting, so it kept growing.', bp: [224, 118], hr: 50, spo2: 88, rr: 8, add: 10, exam: 'No response to voice. One pupil is wide and does not react.' });
  if (s.event === 'tongue' && t >= s.at.event + 6 && !begun(s, 'air', s.at.event) && !s.told.stridor) worse(s, 'stridor', { title: 'You can hear every breath in', text: `${Their(c)} lips are turning blue. Anesthesia is not here.`, why: '6 minutes after the swelling began, nobody had called for airway help.', hr: 134, spo2: 80, rr: 34 });
  if (s.event && drip(s) && t >= s.at.event + 8 && !busy(s, 'stop') && !s.told.drip) worse(s, 'drip', s.event === 'tongue' ? { title: 'The swelling is spreading', text: 'The whole tongue is thick now. The alteplase is still running.', why: '8 minutes after the swelling began, the alteplase was still running.', spo2: 88, rr: 30 } : { title: `${He} is getting worse by the minute`, text: 'The alteplase is still running.', why: '8 minutes after the hemorrhage began, the alteplase was still running and kept dissolving clot.', add: 6, exam: 'Barely responds. The weak side does not move.' });
  if (s.over) return;
  /* reminders */
  const tell = (k, on, title, text, who = 'nurse') => { if (!s.quiet && once(k, on)) say(s, 'talk', title, text, who); }, noCt = s.st.ct == null && !busy(s, 'ct'), early = !s.lytic && !s.sent && !going && !b && !s.fixed && !s.event;
  for (const m of [10, 20, 30, 45, 60]) if (t >= m && t < m + 1 && !s.event && !s.sent) tell('m' + m, true, `${m} minutes at the bedside`, `${Math.floor(d)} minutes since arrival.` + (noCt ? ' No CT yet.' : ''));
  tell('ct15', d >= 15 && d < 25 && noCt && !s.fixed, 'The scanner is free', 'Can we go to CT?'); tell('ct25', d >= 25 && noCt && !s.fixed, 'No CT yet', 'It has been 25 minutes since arrival. The CT should have started by now.');
  tell('lkw', t >= 5 && !begun(s, 'lkw'), 'Last well', 'Do we know when the patient was last well?'); tell('glu', t >= 6 && !begun(s, 'glu'), 'Glucose', 'Nobody has checked the glucose.'); tell('meds', t >= 9 && !begun(s, 'meds') && !s.fixed, 'Blood thinners', 'Does the patient take a blood thinner? The family is still here.');
  tell('bp', t >= 4 && !b && over(s, 185, 110) && !pressor(s) && (ctRead(s) || !has(s, 'ct')), 'High pressure', `The pressure is ${bp(s)}. That is too high for a thrombolytic. ${ctRead(s) ? 'Do you want to treat it?' : 'I will have a drug ready for when you have seen the CT.'}`);
  if (b && c.blood) { s.tb ??= t; tell('bbp', t >= s.tb + 3 && !pressor(s), 'High pressure', `The pressure is ${bp(s)} and this is a hemorrhage. Which drug and what goal?`); tell('brev', (vka(c) || !has(s, 'meds')) && t >= s.tb + 5 && !begun(s, 'pcc') && !begun(s, 'ffp'), 'Reversal', has(s, 'meds') ? 'He is on warfarin. Do you want to reverse it?' : 'Is he on a blood thinner? Should we reverse something?', 'pharm'); }
  tell('dripq', s.event && drip(s) && t >= s.at.event + 2 && !busy(s, 'stop'), 'Alteplase', 'The alteplase is still running. Do you want it stopped?');
  tell('six', c.evt && !going && !s.event && onset(s, 0) < 360 && onset(s) >= 360, '6 hours since last well', 'Thrombectomy is still possible, but the criteria for 6 to 24 hours apply from now on. We have to look at the scans and the patient again.', 'ivr');
  tell('evt', c.evt && has(s, 'ctarep') && t >= s.at.ctarep + 2 && !begun(s, 'angio'), 'Blocked artery', 'The report shows a blocked artery. Has anyone called the thrombectomy team?', 'rad');
  tell('come', c.evt && s.at.angio != null && t >= s.at.angio + ANGIO_READY + 4 && !going && !s.event, 'The suite is waiting', 'We have been ready for 4 minutes. Are you coming?', 'ivr');
  for (const m of [30, 45, 60]) if (d >= m && d < m + 1) tell('dec' + m, early && has(s, 'ct') && has(s, 'lkw') && onset(s) <= WINDOW && !busy(s, 'lytic'), `${m} minutes since arrival`, 'Have we decided about the thrombolytic?', 'pharm');
  if (s.lytic && !s.event) { tell('hi', s.high, 'Pressure over the limit', `It is ${bp(s)}. After a thrombolytic it should stay below 180/105.`); for (const m of [15, 30]) tell('chk' + m, t >= s.lytic.t + m, `${m} minutes after the dose`, `Pressure ${bp(s)}. No new headache. Exam unchanged.`); }
  if (!s.quiet && !s.run.length && !s.queue.length && !s.sent && !s.lytic && s.asked < 3 && t >= Math.max(s.acted, s.idle ?? 0, s.log.at(-1).t) + 4) { s.asked++; s.idle = t; say(s, 'talk', 'Waiting for orders', ['What is next?', 'We have free hands. What do you need?', 'Nothing is running right now. What should we do?'][s.asked - 1], 'nurse'); }
}
const grow = (s, open) => worse(s, 'grow', { title: `${They(s.c)} is harder to wake`, text: `${They(s.c)} has vomited, and the headache is worse.`, why: `${s.sent ? `${They(s.c)} was moved while` : 'An hour after arrival,'} ${open.join(' and ')}. The hemorrhage kept growing.`, bp: [218, 120], hr: 64, spo2: 94, add: 7, exam: vka(s.c) ? 'Drowsy. Opens his eyes to a firm touch. The right side does not move.' : 'Drowsy. Opens the eyes to a firm touch. The weak side does not move.' });
/* Leaving the emergency department ends the code once running tasks are done and no complication is on its way. */
function settle(s) { if (s.sent && s.sent !== 'go' && !s.run.length && !s.queue.length && !s.event && !s.later.some(l => ['event', 'leak', 'flood', 'left'].includes(l.f))) s.over = true; }
function late(s, l) {
  const { c } = s, He = They(c);
  if (l.f === 'fix') { s.sweet = true; if (c.stay) { Object.assign(s.to, { hr: 86, spo2: 98, rr: 16 }); s.nih = { ...c.stay }; say(s, 'warn', `${He} is wide awake, but still weak`, c.stay.see, 'nurse'); return; } s.fixed = true; Object.assign(s.to, { hr: 88, spo2: 98, rr: 16 }); if (s.told.coma) { s.nih = { n: 4, text: 'Awake, but slow and confused. Strength is back.' }; say(s, 'good', 'He is opening his eyes', 'He is awake but confused.', 'nurse'); } else { s.nih = { n: 0, text: 'The weakness and the slurred speech are gone.' }; say(s, 'good', 'The patient is speaking clearly', 'The right arm is moving.', 'nurse'); } }
  if (l.f === 'fib') { s.at.fibres = s.t; s.at.labres ??= s.t; if (l.cryo) s.fibok = true; } if (l.f === 'fib') say(s, 'done', 'Urgent blood results', s.lytic && s.event === 'bleed' ? l.cryo ? 'Fibrinogen 168 mg/dL, up after cryoprecipitate. The aim is 150 or more.' : `Fibrinogen 118 mg/dL. The aim is 150 or more. ${has(s, 'cryo') ? 'This blood was drawn before the cryoprecipitate was in, so check again.' : 'Cryoprecipitate has not been given yet.'}` : `Fibrinogen 310 mg/dL. INR ${c.inr.toFixed(1)}.`, undefined, 'fibres');
  if (l.f === 'labs') { s.at.labres = s.t; say(s, 'done', 'Lab results', c.labs, undefined, 'labres'); }
  if (l.f === 'rep') { s.at[l.id + 'rep'] = s.t; say(s, 'scan', l.id === 'ct' ? 'Radiology report: head CT' : 'Radiology report: CT angiogram', c.rep[l.id], 'rad', l.id + 'rep'); }
  if (l.f === 'ready') say(s, 'good', 'The angiography suite is ready', '', 'ivr', 'ready');
  if (l.f === 'punct') { s.at.punct = s.t; const wait = s.later.some(x => x.f === 'leak'); say(s, 'good', 'Groin puncture', wait ? '' : 'Your part of the code is complete.'); if (!wait) s.over = true; }
  if (l.f === 'event') { const e = c.event; s.later = s.later.filter(x => x.f !== 'leak'); s.event = e.k; s.ev = e; s.at.event = s.t; if (e.bp) { s.bp = [...e.bp]; s.aim = null; } if (e.v) Object.assign(s.to, e.v); s.nih = { n: e.nihss, text: e.exam }; say(s, 'bad', e.title, e.text, 'nurse'); s.later.push({ t: s.t + (e.k === 'bleed' ? 45 : 30), f: 'end' }); }
  if (l.f === 'leak') bleed(s, 'leak', { title: `${He} has a severe headache and vomits`, text: `${They(c)} is much weaker than before.`, why: `A hemorrhage followed the thrombolytic, because ${l.why.join(' and ')}.`, bp: [206, 110], hr: 62, spo2: 93, add: 9, exam: 'Drowsy. The weak side does not move at all.' }, `A new hemorrhage in the damaged area, with swelling. ${NOIMAGE}`, 'Clotting is being corrected and neurosurgery has taken over. The disability will be far worse than it had to be.');
  if (l.f === 'flood') bleed(s, 'flood', { title: `${He} stops responding`, text: vka(c) ? 'He vomited, then his left pupil went wide.' : 'There was vomiting, then one pupil went wide.', why: `The thrombolytic was given to a patient who was already bleeding into the brain${vka(c) ? ', on top of warfarin' : ''}. The hemorrhage grew within minutes.`, bp: [232, 128], hr: 46, spo2: 86, rr: 8, add: 20, exam: `No response to voice. ${vka(c) ? 'The left' : 'One'} pupil is wide and does not react. Both arms stiffen to pain.` }, `The hemorrhage has more than tripled and has filled the ventricles. The midline is pushed over by 14 mm. ${NOIMAGE}`, `${He} is on a ventilator. The family is told that ${He.toLowerCase()} is unlikely to survive.`);
  if (l.f === 'left') {
    if (c.blood) { const open = [vka(c) && !has(s, 'pcc') && !has(s, 'ffp') && 'the warfarin was not reversed', !has(s, 'nic') && !has(s, 'lab') && 'the pressure was not treated'].filter(Boolean); if (open.length) grow(s, open); }
    else if (c.glu < 60) worse(s, 'seize2', { title: 'He has a seizure in the new bed', text: 'The nurse there finds a glucose of 31.', why: 'He left the emergency department with a glucose of 34 that was not treated.', hr: 132, spo2: 86, add: 12, exam: 'Drowsy after a seizure.' });
    else if (c.evt) worse(s, 'stroke', { title: 'The ward calls: the deficit is worse', text: `${He} is drowsier and weaker.`, why: 'The patient went to a bed while the artery was still blocked and could have been opened.', add: 5, exam: 'Drowsier. All the earlier deficits are deeper.' });
  }
  if (l.f === 'end') { say(s, 'warn', 'The next team takes over', `${s.event === 'bleed' ? 45 : 30} minutes have passed since the change.`); s.over = true; }
}
/* Move the clock on by dt minutes, in the order things happen. */
export function tick(s, dt) {
  const end = s.t + dt; fill(s);
  for (let guard = 0; guard < 3000 && !s.over; guard++) {
    const next = Math.min(end, s.t + .5, ...s.run.map(r => r.to), ...s.later.map(l => l.t)); flow(s, next - s.t); s.t = next;
    for (const r of s.run.filter(r => r.to <= next + 1e-9)) { s.run.splice(s.run.indexOf(r), 1); finish(s, r); }
    for (const l of s.later.filter(l => l.t <= next + 1e-9)) { const i = s.later.indexOf(l); if (i < 0) continue; s.later.splice(i, 1); if (!s.over) late(s, l); }
    if (!s.over) watch(s);
    if (s.event && !s.closed && s.ev.done(s)) { s.closed = true; s.later = s.later.filter(l => l.f !== 'end'); s.later.push({ t: s.t + 3, f: 'end2' }); }
    if (s.closed && !s.later.some(l => l.f === 'end2') && !s.over) { say(s, s.told.flood ? 'warn' : 'good', s.told.flood ? 'The bleeding has slowed' : 'The patient is stable', s.ev.good); s.over = true; }
    fill(s); settle(s); if (next >= end) break;
  }
  if (!s.over && s.t > 180) { say(s, 'warn', 'Three hours have passed', 'The code is closed.'); s.over = true; }
  return s;
}
function flow(s, dt) {
  if (s.lytic && !s.event && over(s, 180, 105)) { s.hot = (s.hot || 0) + dt; if (s.t > s.lytic.t + 5) s.high = true; if (s.hot > 10) s.long = true; }
  if (dt <= 0) return; for (const i of ['hr', 'spo2', 'rr']) s.v[i] = s.to[i] + (s.v[i] - s.to[i]) * Math.exp(-dt);
  if (s.aim == null) return; const [a, b] = s.bp, n = s.aim + (a - s.aim) * Math.exp(-dt / 5); s.bp = [n, b * (n / a) ** .9]; }
/* Minutes until something finishes, for the skip button. */
export const next = s => { const n = Math.min(...s.run.map(r => r.to), ...s.later.filter(l => !['leak', 'flood', 'event', 'left', 'end'].includes(l.f)).map(l => l.t)); return Number.isFinite(n) ? n - s.t : 0; };
/* Skip to the next result, or five minutes when nothing is running. Stops early when somebody speaks. */
export function skip(s) { const end = s.t + (next(s) || 5) + 1e-6, n = s.log.length; while (!s.over && s.t < end && s.log.length === n) tick(s, Math.min(.5, end - s.t)); return s; }
export function read(s, k, v) { if (s.reads[k]) return; s.reads[k] = { v, t: s.t, ok: s.c.read[k] === v }; s.acted = s.t; }
/* Steps for the review. c.steps: [label, test, why, sources, key]. */
export const review = s => s.c.steps.map(([t, f, why, src, key]) => ({ t, ok: !!f(s), why, src, key: !!key }));
