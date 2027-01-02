/* The first day after a brain hemorrhage: the clock, the team and the patient.
   No page code here, so it can be tested on its own with node --test.
   Time is in minutes from the moment the patient arrived in the emergency department. */

export const WHO = { you: 'You', nurse: 'Nurse', scan: 'CT', call: 'Phone' };

/* d: minutes of somebody's hands. who: whose. need: what must be done first. again: 1 can repeat, 2 can repeat and is timed from the last one. */
export const ACTIONS = {
  /* asking */
  hx: { g: 'ask', t: 'When did it start, and what happened?', d: 2, who: 'you' },
  meds: { g: 'ask', t: 'Blood thinners and the last dose', d: 2, who: 'you' },
  base: { g: 'ask', t: 'Function before today', d: 1, who: 'you' },
  fam: { g: 'ask', t: 'Sit down with the family', d: 8, who: 'you', again: 1 },
  /* bedside */
  gcs: { g: 'exam', t: 'Glasgow Coma Scale and NIHSS', d: 3, who: 'you', again: 2 },
  iv: { g: 'exam', t: 'Two IV lines', d: 2, who: 'nurse' },
  glu: { g: 'exam', t: 'Fingerstick glucose', d: 1, who: 'nurse' },
  temp: { g: 'exam', t: 'Temperature', d: 1, who: 'nurse', again: 2 },
  inr: { g: 'exam', t: 'Point-of-care INR', d: 3, who: 'nurse', again: 2 },
  labs: { g: 'exam', t: 'Send blood to the lab', d: 1, who: 'nurse', need: ['iv'] },
  swal: { g: 'exam', t: 'Swallow screen', d: 3, who: 'nurse' },
  pupil: { g: 'exam', t: 'Pupillometer at the bedside', d: 2, who: 'nurse' },
  /* pictures */
  ct: { g: 'scan', t: 'Non-contrast head CT', d: 5, who: 'scan' },
  cta: { g: 'scan', t: 'CT angiography', d: 5, who: 'scan', need: ['iv', 'ct'] },
  ct2: { g: 'scan', t: 'Repeat head CT', d: 6, who: 'scan', need: ['ct'], again: 2 },
  /* stopping the bleeding */
  stopac: { g: 'rev', t: 'Stop the blood thinners', d: 1, who: 'nurse' },
  pcc: { g: 'rev', t: 'Four-factor PCC', d: 6, who: 'nurse', need: ['iv'], ask: 'pcc' },
  vitk: { g: 'rev', t: 'Vitamin K 10 mg IV', d: 2, who: 'nurse', need: ['iv'] },
  ffp: { g: 'rev', t: 'Fresh frozen plasma', d: 35, who: 'nurse', need: ['iv'] },
  ida: { g: 'rev', t: 'Idarucizumab 5 g IV', d: 4, who: 'nurse', need: ['iv'] },
  andex: { g: 'rev', t: 'Andexanet alfa', d: 4, who: 'nurse', need: ['iv'] },
  prot: { g: 'rev', t: 'Protamine sulfate', d: 4, who: 'nurse', need: ['iv'] },
  plt: { g: 'rev', t: 'Platelet transfusion', d: 20, who: 'nurse', need: ['iv'] },
  ddavp: { g: 'rev', t: 'Desmopressin 0.4 µg/kg IV', d: 4, who: 'nurse', need: ['iv'] },
  rfa: { g: 'rev', t: 'Recombinant factor VIIa', d: 5, who: 'nurse', need: ['iv'] },
  txa: { g: 'rev', t: 'Tranexamic acid 1 g IV', d: 3, who: 'nurse', need: ['iv'] },
  /* the pressure */
  nic: { g: 'bp', t: 'Nicardipine infusion', d: 3, who: 'nurse', need: ['iv'], ask: 'goal', again: 1 },
  lab: { g: 'bp', t: 'Labetalol 20 mg IV', d: 1, who: 'nurse', need: ['iv'], again: 2 },
  hyd: { g: 'bp', t: 'Hydralazine 10 mg IV', d: 1, who: 'nurse', need: ['iv'], again: 2 },
  nip: { g: 'bp', t: 'Sodium nitroprusside infusion', d: 3, who: 'nurse', need: ['iv'] },
  hold: { g: 'bp', t: 'Hold the drip here', d: 1, who: 'nurse', again: 2 },
  /* keeping the patient alive */
  air: { g: 'care', t: 'Intubate', d: 6, who: 'call' },
  osm: { g: 'care', t: 'Hypertonic saline bolus', d: 4, who: 'nurse', need: ['iv'], again: 2 },
  dex: { g: 'care', t: 'Dexamethasone 10 mg IV', d: 2, who: 'nurse', need: ['iv'] },
  lev: { g: 'care', t: 'Levetiracetam, preventive', d: 2, who: 'nurse', need: ['iv'] },
  eeg: { g: 'care', t: 'Continuous EEG', d: 30, who: 'call' },
  apap: { g: 'care', t: 'Acetaminophen for fever', d: 2, who: 'nurse', again: 2 },
  cool: { g: 'care', t: 'Surface cooling to 35 °C', d: 10, who: 'nurse' },
  ins: { g: 'care', t: 'Insulin, tight control to 4.4–6.1 mmol/L', d: 3, who: 'nurse', need: ['iv'] },
  gluc: { g: 'care', t: 'Glucose protocol, 6.1–10.0 mmol/L', d: 3, who: 'nurse', need: ['iv'] },
  ipc: { g: 'care', t: 'Pneumatic compression on the legs', d: 2, who: 'nurse' },
  stock: { g: 'care', t: 'Graduated compression stockings', d: 2, who: 'nurse' },
  hep: { g: 'care', t: 'Low-dose LMWH for clot prevention', d: 2, who: 'nurse' },
  ceft: { g: 'care', t: 'Ceftriaxone 2 g IV, single dose', d: 3, who: 'nurse', need: ['iv'] },
  cards: { g: 'care', t: 'Call cardiology about the stent', d: 4, who: 'call' },
  trach: { g: 'care', t: 'Tracheostomy now', d: 40, who: 'call' },
  hb: { g: 'care', t: 'Transfuse to keep Hb above 9 g/dL', d: 20, who: 'nurse', need: ['iv'] },
  /* the knife */
  nsgy: { g: 'surg', t: 'Call neurosurgery', d: 2, who: 'call' },
  mis: { g: 'surg', t: 'Minimally invasive evacuation', d: 70, who: 'call', need: ['nsgy'] },
  cran: { g: 'surg', t: 'Stereotactic-guided craniotomy', d: 85, who: 'call', need: ['nsgy'] },
  conv: { g: 'surg', t: 'Conventional open craniotomy', d: 90, who: 'call', need: ['nsgy'] },
  dc: { g: 'surg', t: 'Add a decompressive craniectomy', d: 95, who: 'call', need: ['nsgy'] },
  post: { g: 'surg', t: 'Suboccipital evacuation', d: 75, who: 'call', need: ['nsgy'] },
  evd: { g: 'surg', t: 'External ventricular drain', d: 35, who: 'call', need: ['nsgy'] },
  ivtpa: { g: 'surg', t: 'Alteplase down the drain', d: 10, who: 'nurse', need: ['evd'] },
  lavage: { g: 'surg', t: 'Active ventricular lavage', d: 60, who: 'call', need: ['nsgy'] },
  /* where the patient goes */
  icu: { g: 'send', t: 'Neurological intensive care', d: 10, who: 'call' },
  unit: { g: 'send', t: 'Stroke unit', d: 10, who: 'call' },
  ward: { g: 'send', t: 'General medical ward', d: 10, who: 'call' },
  dnar: { g: 'send', t: 'Write a new do-not-resuscitate order', d: 6, who: 'you' },
  limit: { g: 'send', t: 'Limit care: no surgery, no intubation', d: 4, who: 'you' },
};

/* The guideline recommends 130 to 140 for every hemorrhage that arrives at 140 to 220 (class 1). In a large or severe one, or before surgery, it only calls the target reasonable (class 2a). */
/* inv: the blood is only in the ventricles, so the volume is not a hematoma and the 30 mL cut-offs do not apply. */
export const clot = c => c.inv ? 'blood in the ventricles' : 'hematoma';
const bigWhy = c => c.vol >= 30 && !c.inv ? `a hematoma of ${c.vol} mL` : c.nihss >= 20 ? `an NIHSS of ${c.nihss}` : c.site === 'cerebellum' ? 'a cerebellar hemorrhage that may need surgery' : '';
export const bandFor = c => c.bp[0] > 220 ? 'This patient arrived above 220, where the guideline asks for a slower fall first.'
  : `The guideline recommends 130 to 140 for patients who arrive at 140 to 220, as this one did.${bigWhy(c) ? ` With ${bigWhy(c)} the support is weaker: the same target can be reasonable (class 2a).` : ''}`;
export const GOALS = { '135': '130 to 140', '160': '150 to 170', '185': 'Under 190' };
/* Kcentra, by INR. [label, units/kg, cap] */
export const PCC = {
  low: ['10 to 20 units/kg (INR 1.3 to 1.9)', 15, 1500],
  a: ['25 units/kg (INR 2 to under 4)', 25, 2500],
  b: ['35 units/kg (INR 4 to 6)', 35, 3500],
  c: ['50 units/kg (INR over 6, or a factor Xa inhibitor)', 50, 5000],
};
export const VOICES = { nurse: 'Nurse', pharm: 'Pharmacist', rad: 'Radiologist', nsg: 'Neurosurgeon', fam: 'Family' };

/* The metrics the guideline sets for a Code ICH. */
export const METRICS = [
  { k: 'img', t: 'Door to the CT picture', goal: 25 },
  { k: 'rev', t: 'Door to reversal started', goal: 60, only: s => !!s.c.ac },
  { k: 'bpstart', t: 'Door to the first drug for pressure', goal: 60, only: s => s.c.bp[0] >= 150 },
  { k: 'bptarget', t: 'From that drug to a systolic of 130 to 140', goal: 30, only: s => s.c.bp[0] >= 150 },
  { k: 'nsgy', t: 'Door to the neurosurgical consult', goal: 60 },
];

export const has = (s, id, t = Infinity) => s.at[id] != null && s.at[id] <= t;
export const hm = m => { const d = ((Math.floor(m) % 1440) + 1440) % 1440; return `${String(d / 60 | 0).padStart(2, '0')}:${String(d % 60).padStart(2, '0')}`; };
export const span = m => { const n = Math.floor(Math.abs(m) + 1e-6); return n >= 60 ? `${n / 60 | 0} h ${String(n % 60).padStart(2, '0')} min` : `${n} min`; };
export const bp = s => `${Math.round(s.bp[0])}/${Math.round(s.bp[1])}`;
export const low1 = t => t[0].toLowerCase() + t.slice(1);
const They = c => c.sex === 'f' ? 'She' : 'He';
const Their = c => c.sex === 'f' ? 'Her' : 'His';
const them = c => c.sex === 'f' ? 'her' : 'him';

export function create(c) {
  const v = { hr: c.hr, spo2: c.spo2, rr: c.rr, temp: c.temp };
  const s = {
    c, t: 0, at: {}, st: {}, run: [], queue: [], later: [], log: [], stops: [], waste: [], harm: [], good: [],
    bp: [...c.bp], v, to: { ...v }, aim: null, over: false, sent: null, n: 0, told: {}, acted: 0, asked: 0,
    vol: c.vol, gcs: c.gcs, nihss: c.nihss, grown: 0, rev: null, surg: null, read: false, nadir: c.bp[0], lastbp: c.bp[0],
  };
  say(s, 'done', `${c.who} is in the resuscitation bay`, c.door);
  say(s, 'talk', 'Handoff', c.hand, 'nurse');
  return s;
}
const say = (s, k, title, text, who) => { s.log.push({ n: s.n++, t: s.t, k, title, text, who }); };
const cap = who => who === 'nurse' ? 3 : 1;
const busy = (s, id) => s.run.some(r => r.id === id) || s.queue.some(r => r.id === id);
const begun = (s, id, t = 0) => busy(s, id) || s.at[id] >= t;
/* Has anything at all been given to bring the pressure down? */
export const onbp = s => ['nic', 'lab', 'hyd', 'nip'].some(i => begun(s, i));
/* Has the anticoagulant been dealt with, with the right agent? */
export const reversed = s => {
  const a = s.c.ac;
  if (!a) return true;
  if (a === 'vka') return has(s, 'pcc') || has(s, 'ffp');
  if (a === 'dabi') return has(s, 'ida') || has(s, 'pcc');
  if (a === 'xa') return has(s, 'pcc');
  if (a === 'hep') return has(s, 'prot');
  return false;
};
const revStarted = s => { const a = s.c.ac; if (!a) return null; const k = { vka: ['pcc', 'ffp'], dabi: ['ida', 'pcc'], xa: ['pcc'], hep: ['prot'] }[a]; const v = k.map(i => s.st[i]).filter(x => x != null); return v.length ? Math.min(...v) : null; };
export const surgical = s => s.c.surg;

/* Why an order cannot start now, or '' when it can. */
export function block(s, id) {
  const a = ACTIONS[id];
  if (s.over) return 'The day is over';
  if (busy(s, id)) return 'In progress';
  if (!a.again && has(s, id)) return 'Done';
  if (a.g === 'surg' && s.surg && id !== 'evd' && id !== 'ivtpa' && id !== 'nsgy') return 'Already in the operating room';
  const wait = (a.need || []).filter(n => !has(s, n) && !busy(s, n));
  if (wait.length) return { iv: 'Needs IV access', ct: 'Needs the head CT first', nsgy: 'Call neurosurgery first', evd: 'Needs a drain first' }[wait[0]];
  if (a.g === 'send' && s.sent && id !== 'dnar' && id !== 'limit') return 'Already sent';
  if (s.limited && (a.g === 'surg' || id === 'air')) return 'Care was limited';
  return '';
}

/* ---------- the team speaks up ---------- */
/* Each objection is { k, who, text }. An empty list means the order goes straight through. */
export function challenge(s, id, o) {
  const { c } = s, P = [], add = (k, text, who = 'nurse') => P.push({ k, who, text });
  const seen = has(s, 'ct'), sbp = s.bp[0];

  if (['pcc', 'ffp', 'ida', 'andex', 'prot', 'plt', 'vitk'].includes(id) && !seen) add('ct', 'There is no head CT yet. We do not know what we are treating.');
  if (id === 'pcc') {
    if (!c.ac) add('rev', 'This patient takes no anticoagulant. Clotting factors can cause a stroke or a clot in the leg.', 'pharm');
    else if (c.ac === 'vka' && o?.dose && c.inr >= 2 && c.inr < 4 && o.dose !== 'a') add('dose', `The INR is ${c.inr.toFixed(1)}. The label gives 25 units/kg for an INR between 2 and 4.`, 'pharm');
    else if (c.ac === 'vka' && o?.dose && c.inr >= 4 && c.inr <= 6 && o.dose !== 'b') add('dose', `The INR is ${c.inr.toFixed(1)}. The label gives 35 units/kg between 4 and 6.`, 'pharm');
    else if (c.ac === 'xa' && o?.dose !== 'c') add('dose', 'For a factor Xa inhibitor the usual dose is 50 units/kg.', 'pharm');
    if (c.ac && !has(s, 'inr') && c.ac === 'vka' && !has(s, 'meds')) add('inr', 'We have no INR yet. Do you want to wait for it?', 'pharm');
  }
  if (id === 'stopac' && !c.ac && !c.plt) add('rev', 'There is nothing to stop. This patient takes no anticoagulant and no antiplatelet drug.', 'pharm');
  if (id === 'cards' && !c.plt) add('why', 'There is no stent and no antiplatelet drug to discuss.');
  if (id === 'vitk' && c.ac !== 'vka') add('rev', 'Vitamin K works on warfarin. It does nothing for this drug.', 'pharm');
  if (id === 'vitk' && c.ac === 'vka' && !begun(s, 'pcc') && !begun(s, 'ffp')) add('order', 'Vitamin K alone takes hours to work. Replace the factors first, then give it.', 'pharm');
  if (id === 'ffp' && c.ac === 'vka') add('ffp', 'Plasma takes about 35 minutes to arrive and thaw, needs much more volume, and corrects the INR less reliably than four-factor PCC.', 'pharm');
  if (id === 'ffp' && c.ac !== 'vka') add('rev', 'Plasma does not reverse this drug.', 'pharm');
  if (id === 'ida' && c.ac !== 'dabi') add('rev', 'Idarucizumab binds dabigatran only. This patient is not on it.', 'pharm');
  if (id === 'andex') add('andex', 'In ANNEXA-I andexanet alfa stopped the bleeding better than usual care, which was mostly PCC, but ischemic stroke ran at 6.5 percent against 1.5, and function was no better. The United States market withdrawal followed in December 2025, so our pharmacy has none. Where it is still licensed, local protocol decides.', 'pharm');
  if (id === 'prot' && c.ac !== 'hep') add('rev', 'Protamine reverses heparin. That is not what this patient is on.', 'pharm');
  if (id === 'plt') {
    if (c.plt && !s.surg) add('patch', 'The PATCH trial gave platelets to patients like this one and they did worse, with more deaths and more dependence. We only give platelets before an emergency craniotomy.');
    else if (!c.plt) add('plt', 'This patient is not on an antiplatelet drug and the platelet count is normal.');
  }
  if (id === 'ddavp') add('ddavp', 'Desmopressin has never been shown to help here. The one randomized trial, DASH, had 54 patients, too few to show whether it works, and mild low sodium was more common with the drug. The guideline calls the benefit uncertain.', 'pharm');
  if (id === 'rfa') add('rfa', 'Factor VIIa shrinks the hematoma a little and changes nothing about how the patient ends up, and it causes arterial clots. The guideline calls its benefit uncertain and does not recommend it for routine use.', 'pharm');
  if (id === 'txa') add('txa', 'Tranexamic acid reduces growth a little but does not change how the patient ends up. It is not part of the bundle.', 'pharm');

  if (['nic', 'lab', 'hyd', 'nip'].includes(id)) {
    if (sbp < 140) add('low', `The systolic is ${Math.round(sbp)}. Below 140 we stop lowering, not push further. The harm signal starts when the pressure falls a long way.`);
    else if (c.bp[0] > 220 && o?.goal === '135' && s.hit160 == null) add('fast', `${Math.round(c.bp[0])} systolic on arrival is above 220. There the guideline offers two careful ways down: a slower approach to 130 to 140, or a first fall of less than 30 percent, which is about ${Math.round(c.bp[0] * 0.75)}. This patient follows the second. Neither is a jump straight to 130.`);
    if (id === 'nip') add('nip', 'Nitroprusside raises intracranial pressure and makes the blood pressure swing. A nicardipine or clevidipine drip is steadier.', 'pharm');
    if (id === 'hyd') add('hyd', 'Hydralazine comes in boluses and makes the pressure swing. Variability is itself linked with a worse outcome here.', 'pharm');
  }
  if (id === 'dex') add('dex', 'Steroids do not help in a brain hemorrhage and cause infection and high sugar. The guideline says not to give them.', 'pharm');
  if (id === 'lev' && !c.seiz) add('lev', 'Preventive antiseizure drugs in a patient who has not had a seizure do not improve anything, and in some studies made the outcome worse.', 'pharm');
  if (id === 'cool') add('cool', 'Prophylactic cooling was tested in the INTREPID trial and did not help. Treat a fever when there is one.', 'pharm');
  if (id === 'ins') add('ins', 'Tight glucose control caused more deaths in the NICE-SUGAR trial. The bundle aims for a moderate range instead.', 'pharm');
  if (id === 'stock') add('stock', 'Thigh-length stockings did not prevent clots in CLOTS trial 1. Pneumatic compression did in CLOTS 3.');
  if (id === 'hep' && s.t < 1440) add('hep', `It is ${span(s.t)} since arrival. Chemical prevention starts at 24 to 48 hours, once the hematoma is stable.`, 'pharm');
  if (id === 'trach') add('trach', 'Tracheostomy within the first five days did not improve anything in the trial. There is no hurry.');
  if (id === 'hb' && !c.anaemia) add('hb', 'The hemoglobin is normal. A transfusion has its own risks.');
  if (id === 'ceft' && !s.vent) add('ceft', 'That single dose is for a patient who is intubated and likely to stay on the ventilator beyond 48 hours.', 'pharm');

  if (id === 'air' && s.gcs > 9 && !s.told.airway) add('air', `The Glasgow Coma Scale is ${s.gcs} and ${them(c)} is protecting the airway. Intubation costs us the neurological exam.`);
  if (id === 'evd' && !c.hydro) add('evd', 'The ventricles are not enlarged and the patient is awake. A drain is a hole in the brain.', 'nsg');
  if (id === 'ivtpa' && !c.ivh) add('ivtpa', 'There is no blood in the ventricles to dissolve.', 'nsg');
  if (id === 'ivtpa' && c.ivh) {
    if (!has(s, 'cta')) add('lesion', 'Every trial of this excluded an aneurysm or a malformation underneath. We want the angiogram before a thrombolytic goes into the ventricle.', 'nsg');
    if (!(s.at.ct2 > (s.at.evd ?? 0))) add('stable', 'We want a scan after the drain showing the hematoma is not still growing. A thrombolytic into a bleed that is still moving is how this goes wrong.', 'nsg');
    if (!has(s, 'fam')) add('share', 'This one is a conversation, not an order. It is a class 2a to lower mortality and only a class 2b for function. The family should hear that before we start.', 'nsg');
  }
  if (id === 'lavage') add('lavage', 'The trial of active lavage was stopped early. The catheters blocked and the results were no better. The guideline calls its benefit uncertain.', 'nsg');
  if (id === 'dc') add('dc', 'Adding a craniectomy to the clot removal has not been shown to help, and in CARICH removing the clot alone did better. We would only do it for brain that will not fit.', 'nsg');
  if (id === 'conv') add('conv', 'Open craniotomy without stereotactic guidance was tested in STICH I and II and did not help. If we are going in, we go in with guidance or through a port.', 'nsg');
  if (['mis', 'cran', 'conv', 'dc', 'post'].includes(id)) {
    if (!seen) add('ct', 'We have not seen a scan.', 'nsg');
    else if (c.deepsurg && (id === 'mis' || id === 'cran')) add('deep', 'This is a deep hemorrhage, in the basal ganglia or thalamus. The evidence there is far weaker than for a lobar clot, and the guideline calls the benefit uncertain.', 'nsg');
    else if (c.nosurg) add('why', c.nosurg, 'nsg');
    if (id !== 'post' && c.site === 'cerebellum') add('route', 'A cerebellar clot is reached from behind, below the tentorium.', 'nsg');
    if (id === 'post' && c.site !== 'cerebellum') add('route', 'That approach only reaches the posterior fossa.', 'nsg');
  }
  if (id === 'dnar' && s.t < 2880 && !c.directive) add('dnar', `It is ${span(s.t)} since arrival, and there is nothing written from before today. In a patient with no preexisting request for limits, the guideline asks that a new do-not-resuscitate order wait at least 48 hours, because early pessimism becomes its own evidence. A directive made earlier would be followed, not postponed.`, 'nsg');
  if (id === 'limit') add('limit', 'A do-not-resuscitate order applies to resuscitation and to nothing else. Withholding an operation or an airway on the back of it, when neither the patient nor the family has asked for that, is a class 3 harm: it raises mortality.', 'nsg');
  if (ACTIONS[id].g === 'send' && id !== 'dnar' && id !== 'limit') {
    if (!seen) add('leave', 'We are moving the patient without a scan.');
    if (c.ac && !reversed(s) && !busy(s, 'pcc')) add('leave', 'The anticoagulant has not been reversed.');
    if (sbp > 160 && !onbp(s)) add('leave', `The systolic is ${Math.round(sbp)} and nothing has been given for it.`);
    if (id !== 'icu' && (s.gcs <= 12 || s.vol >= 20 || s.nihss > 10 || c.ivh)) add('bed', `A coma scale of ${s.gcs}, an NIHSS of ${s.nihss} and ${Math.round(s.vol)} mL of blood need an intensive care bed, not that one.`);
    if (id === 'unit' && s.gcs >= 13 && s.vol < 20 && s.nihss <= 10 && !c.ivh && !c.ac) P.length = 0;
  }
  return P;
}

/* A test or treatment that adds nothing now. */
function needless(s, id) {
  const { c } = s;
  if (id === 'inr' && c.ac !== 'vka') return c.ac ? 'The INR does not measure this drug. A normal value would be falsely reassuring.' : 'The patient takes no anticoagulant.';
  if (id === 'ct2' && s.t < 300 && !s.grown && !s.harm.length) return 'Nothing has changed. Repeating the scan at 6 and at 24 hours is enough when the patient is stable.';
  if (id === 'eeg' && !c.seiz && !s.told.seize) return 'Continuous EEG is for a patient whose consciousness does not fit the scan, or who has had a seizure.';
  if (id === 'pupil' && s.gcs >= 14) return 'A pupillometer adds little while the patient can tell you what is wrong.';
  if (id === 'apap' && s.v.temp < 37.6) return `The temperature is ${s.v.temp.toFixed(1)} °C. There is no fever to treat.`;
  if (id === 'swal' && s.gcs <= 8) return 'The patient cannot take part in a swallow screen. Nothing by mouth either way.';
  return '';
}

/* Places the order, or returns the list of objections. */
export function act(s, id, opt, force = false) {
  if (block(s, id)) return false;
  const P = challenge(s, id, opt);
  if (P.length && !force) return P;
  if (P.length) { s.stops.push({ t: s.t, id, k: P.map(x => x.k), text: P.map(x => x.text).join(' '), forced: true }); say(s, 'warn', `You go ahead: ${low1(ACTIONS[id].t)}`, ''); }
  const w = needless(s, id);
  if (w) { s.waste.push({ t: s.t, id, d: ACTIONS[id].d, text: w }); say(s, 'warn', ACTIONS[id].t, w, ['cta', 'ct2'].includes(id) ? 'rad' : ['inr'].includes(id) ? 'pharm' : 'nurse'); }
  s.acted = s.t; s.queue.push({ id, opt, t: s.t, P }); fill(s);
  return true;
}
export function cancel(s, id, P) { s.stops.push({ t: s.t, id, k: P.map(x => x.k), text: P.map(x => x.text).join(' '), forced: false }); s.acted = s.t; }

function fill(s) {
  for (let i = 0; i < s.queue.length; i++) {
    const q = s.queue[i], a = ACTIONS[q.id];
    if (s.run.filter(r => ACTIONS[r.id].who === a.who).length >= cap(a.who)) continue;
    if ((a.need || []).some(n => !has(s, n))) continue;
    s.queue.splice(i--, 1);
    let d = a.d;
    if (a.g === 'surg' && ['mis', 'cran', 'conv', 'dc', 'post'].includes(q.id)) d += Math.max(0, 25 - (s.t - s.at.nsgy));
    /* The CT picture is on the screen two minutes before the patient is back. */
    s.st[q.id] = a.again === 2 || s.st[q.id] == null ? s.t + (q.id === 'ct' ? d - 2 : 0) : s.st[q.id];
    s.run.push({ id: q.id, opt: q.opt, P: q.P, from: s.t, to: s.t + d });
  }
}

function finish(s, r) {
  const { id, opt } = r, { c } = s;
  s.at[id] = s.at[id] != null && ACTIONS[id].again === 1 ? s.at[id] : s.t;
  if (id === 'nic') { s.aim = Math.min(+opt.goal, s.bp[0]); s.drip = +opt.goal; (s.goals ||= []).push([s.t, opt.goal]); }
  if (id === 'lab' || id === 'hyd') { const from = s.aim ?? s.bp[0]; s.aim = Math.max(Math.min(from, s.bp[0]) * 0.9, 118); }
  if (id === 'nip') { s.aim = 130; s.swing = true; }
  if (id === 'hold') { s.aim = null; s.drip = null; }
  if (id === 'ct') { s.read = true; s.later.push({ t: s.t + 6, f: 'rep' }); }
  if (id === 'cta') s.later.push({ t: s.t + 6, f: 'ctarep' });
  if (id === 'labs') s.later.push({ t: s.t + 30, f: 'labs' });
  if (id === 'air') { s.vent = true; s.to.spo2 = 98; s.to.rr = 14; }
  if (id === 'apap') { s.to.temp = Math.min(s.to.temp, 37.2); }
  if (id === 'cool') { s.to.temp = 35; s.cooled = true; }
  if (id === 'osm') { s.osmAt = s.t; s.icp = false; }
  if (id === 'evd' && c.hydro) { s.drained = s.t; s.gcs = Math.min(15, s.gcs + 2); s.to.hr = Math.max(60, s.to.hr - 10); }
  if (id === 'ivtpa' && c.ivh) s.lysed = s.t;
  if (['mis', 'cran', 'conv', 'dc', 'post'].includes(id)) { s.surg = { id, t: s.t }; s.vol = Math.max(3, s.vol * (id === 'conv' ? 0.45 : 0.18)); if (!c.nosurg) { s.gcs = Math.min(15, s.gcs + (c.site === 'cerebellum' ? 3 : 2)); } }
  if (ACTIONS[id].g === 'send' && id !== 'dnar') { s.sent = id; s.later.push({ t: s.t + 5, f: 'settled' }); }
  if (id === 'dnar') s.dnar = s.t;
  if (id === 'limit') { s.limited = s.t; s.queue = s.queue.filter(q => ACTIONS[q.id].g !== 'surg' && q.id !== 'air'); }
  if (reversed(s) && !s.rev) s.rev = s.t;
  say(s, ['ct', 'cta', 'ct2'].includes(id) ? 'scan' : ACTIONS[id].g === 'surg' && id !== 'nsgy' ? 'good' : 'done', ...result(s, id, opt));
}

function result(s, id, o) {
  const { c } = s, x = c.say || {};
  if (x[id]) return x[id];
  if (id === 'glu') return [`Glucose ${c.glu} mmol/L`, c.glu > 10 ? 'High. The bundle aims for 7.8 to 10.0 in a person with diabetes.' : ''];
  if (id === 'temp') return [`Temperature ${s.v.temp.toFixed(1)} °C`, s.v.temp >= 37.6 ? 'Above the target of 37.5.' : ''];
  if (id === 'inr') {
    const after = c.ac === 'vka' && has(s, 'pcc');
    return [`Point-of-care INR ${(after ? 1.2 : c.inr).toFixed(1)}`, after ? 'Corrected after the factor concentrate. Check it again if the picture changes.' : c.ac === 'vka' ? 'High enough to be the reason this bled.' : ''];
  }
  if (id === 'gcs') return [`Coma scale ${s.gcs}, NIHSS ${s.nihss}`, s.exam || c.exam];
  if (id === 'ct') return [`Head CT: ${c.ctshort}`, 'It is on the screen. The written report follows in about six minutes.'];
  if (id === 'ct2') return s.grown ? [`Repeat CT: ${Math.round(s.vol)} mL, grown from ${Math.round(c.vol)} mL`, 'No image is shown, because this did not happen to the patient whose scan you see.'] : s.surg ? [`Repeat CT: ${Math.round(s.vol)} mL left after surgery`, 'No image is shown, because this did not happen to the patient whose scan you see.'] : ['Repeat CT: no change', `Still about ${Math.round(s.vol)} mL.`];
  if (id === 'pcc') return [`Four-factor PCC in, ${PCC[o.dose][1]} units/kg`, `${Math.min(PCC[o.dose][1] * Math.min(c.kg, 100), PCC[o.dose][2])} units over about ${Math.ceil(PCC[o.dose][1] * Math.min(c.kg, 100) / 1000 * 8)} minutes.`];
  if (id === 'nic') return ['Nicardipine running', `Systolic goal: ${GOALS[o.goal].toLowerCase()}. Start at 5 mg/h, up by 2.5 mg/h every five minutes, to a maximum of 15.${o.goal === '135' ? ` ${bandFor(c)}` : ''}`];
  if (id === 'evd') return [c.hydro ? 'Drain in, and the pressure falls' : 'Drain in', c.hydro ? 'Blood-stained fluid under pressure. The patient opens the eyes.' : ''];
  if (id === 'mis' || id === 'cran' || id === 'conv' || id === 'post' || id === 'dc') return [`Out of the operating room: ${low1(ACTIONS[id].t)}`, `About ${Math.round(s.vol)} mL left.`];
  const base = {
    hx: ['History taken', c.hx], meds: ['Medication history', c.medhx], base: ['Before today', c.basehx], fam: ['The family understands', c.famtext || 'They want everything done that could help, and they want to be told the truth.'],
    iv: ['Two large IV lines are in', ''], labs: ['Blood sent', 'Results in about 30 minutes.'], swal: [c.swal ? 'Swallow screen passed' : 'Swallow screen failed', c.swal ? 'Safe for oral medicines.' : 'Nothing by mouth, including tablets.'],
    pupil: ['Pupillometer baseline recorded', 'Both pupils brisk, NPi 4.2 and 4.3.'],
    stopac: [c.ac && c.plt ? 'The blood thinners are stopped' : c.ac ? 'The anticoagulant is stopped' : 'The antiplatelet drugs are stopped', 'Removed from the chart.'],
    cards: ['Cardiology have seen the chart', 'Six weeks from a stent, stopping both drugs carries a real risk of stent thrombosis. They want the shortest hold you can manage, and a call before anything restarts.'], vitk: ['Vitamin K 10 mg IV given', 'Over 20 minutes, once.'], ffp: ['Plasma is in', 'It took 35 minutes.'],
    ida: ['Idarucizumab 5 g given', 'Two 2.5 g vials, one after the other.'], andex: ['Not available', 'The pharmacy has none, and none can be ordered.'],
    prot: ['Protamine given', 'Slowly, under 50 mg in 10 minutes.'], plt: ['One apheresis unit of platelets is in', ''], ddavp: ['Desmopressin is in', ''], rfa: ['Factor VIIa is in', ''], txa: ['Tranexamic acid is in', ''],
    lab: ['Labetalol 20 mg given', ''], hyd: ['Hydralazine given', ''], nip: ['Nitroprusside running', ''], hold: ['The drip is held', 'The team will watch and not chase the number down.'],
    air: ['The airway is secured', 'Rapid sequence, grade 1 view. The neurological exam is now limited to the pupils.'],
    osm: ['Hypertonic saline is in', '150 mL of 3% over 15 minutes.'], dex: ['Dexamethasone is in', ''], lev: ['Levetiracetam running', '750 mg twice a day.'], eeg: ['Continuous EEG is recording', ''],
    apap: ['Acetaminophen given', ''], cool: ['Surface cooling pads on', ''], ins: ['Insulin infusion running', ''], gluc: ['Glucose protocol started', 'Hourly checks. 7.8 to 10.0 mmol/L in a person with diabetes, 6.1 to 7.8 without, and anything under 4.0 treated at once.'],
    ipc: ['Pneumatic compression on', 'From today, as the guideline asks.'], stock: ['Stockings on', ''], hep: ['Low-dose LMWH started', ''], ceft: ['Ceftriaxone 2 g given', 'One dose, for the ventilated patient.'], trach: ['Tracheostomy done', ''], hb: ['Two units transfused', ''],
    nsgy: ['Neurosurgery is at the bedside', c.nsgyline || 'They have the pictures.'], ivtpa: ['Alteplase down the drain', '1 mg every eight hours while the drain stays.'], lavage: ['Lavage system running', 'The catheter blocks twice in the first hour.'],
    icu: ['In the neurological intensive care unit', 'Frequent neurological checks for the first 72 hours. The team sets how often by the risk of getting worse, because waking a patient too often does harm as well.'], unit: ['In the stroke unit', 'Four-hourly checks.'], ward: ['On the medical ward', 'Checks twice a shift.'],
    dnar: ['Do-not-resuscitate written', 'It governs resuscitation only. Everything else goes on as before.'],
    limit: ['Care is limited', 'No operation and no airway from here.'],
  }[id];
  return base || [ACTIONS[id].t, ''];
}

/* ---------- when things go wrong ---------- */
function worse(s, k, w) {
  s.told[k] = 1; s.harm.push({ t: s.t, k, title: w.title, why: w.why });
  if (w.bp) { s.bp = [...w.bp]; s.aim = s.drip ?? null; }
  for (const i of ['hr', 'spo2', 'rr', 'temp']) if (w[i] != null) s.to[i] = w[i];
  if (w.gcs != null) s.gcs = w.gcs;
  if (w.nihss != null) s.nihss = Math.min(42, w.nihss);
  if (w.exam) s.exam = w.exam;
  say(s, 'bad', w.title, w.text, w.who || 'nurse');
}

/* How fast the clot is growing right now, in mL per minute.
   The clot creeps toward a ceiling that depends on what has been done: an unreversed
   anticoagulant and a high systolic raise the ceiling, and treating them lowers it.
   Growth is fastest in the first hour and has stopped by six. */
export function ceiling(s) {
  const { c } = s;
  let f = 0.12;
  if (c.ac && !reversed(s)) f += 0.85;
  const sbp = s.bp[0];
  f += sbp > 180 ? 0.3 : sbp > 160 ? 0.15 : 0;
  if (c.plt) f += 0.15;
  return c.vol * (1 + f);
}
function growth(s) {
  if (s.surg) return 0;
  const rate = s.t < 60 ? 0.008 : s.t < 180 ? 0.004 : s.t < 360 ? 0.0015 : 0;
  if (!rate) return 0;
  return Math.max(0, ceiling(s) - s.vol) * rate;
}

/* Checks the bedside every half minute. */
function watch(s) {
  const { c, t } = s, He = They(c), once = (k, on) => on && !s.told[k] && (s.told[k] = 1);

  /* the clot grows */
  if (!s.surg) {
    s.vol += growth(s) * 0.5;
    if (s.vol >= c.vol * 1.33 && s.vol >= c.vol + 6 && !s.told.grow) {
      s.grown = 1;
      const open = [c.ac && !reversed(s) && 'the anticoagulant had not been reversed', s.bp[0] > 160 && `the systolic was still ${Math.round(s.bp[0])}`].filter(Boolean);
      worse(s, 'grow', {
        title: `${He} is harder to wake`, text: c.inv ? `${He} has vomited and no longer moans.` : `${He} has vomited and the headache is worse. The weak side has stopped moving.`,
        why: open.length ? `At ${span(t)}, ${open.join(' and ')}. The ${clot(c)} grew from ${Math.round(c.vol)} to about ${Math.round(s.vol)} mL.` : `The ${clot(c)} grew from ${Math.round(c.vol)} to about ${Math.round(s.vol)} mL despite treatment. Early growth is common: in a 1997 study of 103 patients first scanned within 3 hours of onset, 26% had grown on a second CT one hour later.`,
        gcs: Math.max(4, s.gcs - 3), nihss: Math.min(42, s.nihss + 7), hr: 64, bp: [Math.max(s.bp[0], 190), Math.max(s.bp[1], 104)],
        exam: c.inv ? 'Does not open the eyes. Barely moves either side to pain.' : 'Drowsy, opens the eyes to a firm touch. The weak side does not move at all.',
      });
    }
  }
  /* a pressure dropped too far, too fast */
  if (s.bp[0] < s.nadir) s.nadir = s.bp[0];
  if (once('crash', c.bp[0] - s.nadir > 85 || s.nadir < 110)) worse(s, 'crash', {
    title: 'The urine has stopped', text: `The systolic went from ${Math.round(c.bp[0])} to ${Math.round(s.nadir)}. The creatinine is climbing.`,
    why: `The systolic fell by more than 85 mm Hg. Large falls, and the swings that go with them, are linked with kidney injury and with a worse outcome, which is why the target is a band and not a race to the bottom.`,
    hr: 104,
  });
  /* pressure never treated */
  if (once('nobp', t >= 75 && s.bp[0] > 180 && !onbp(s))) worse(s, 'nobp', {
    title: 'The pressure is still very high', text: `${bp(s)} after ${span(t)}, and nothing has been given.`,
    why: 'The first drug for blood pressure should be given within 60 minutes of arrival, and the systolic brought to 130 to 140 within the half hour after that.',
  });
  /* herniation when a surgical clot is left alone */
  if (once('hern', c.surg && !s.surg && t >= c.surgBy && !s.dnar)) worse(s, 'hern', {
    title: c.site === 'cerebellum' ? 'The breathing has become irregular' : 'One pupil is wide and fixed',
    text: c.site === 'cerebellum' ? `${He} no longer opens the eyes. The heart rate is 44.` : `${He} does not respond. The heart rate is slowing.`,
    why: c.hernWhy, gcs: 5, nihss: Math.min(42, s.nihss + 8), hr: 46, rr: 8, spo2: 88, bp: [196, 100],
    exam: 'No response to voice. One pupil is wide and does not react.',
  });
  /* hydrocephalus left undrained */
  if (once('hydro', c.hydro && !s.drained && t >= 150)) worse(s, 'hydro', {
    title: 'The ventricles are filling', text: `${He} will not open the eyes to voice. Both pupils are small.`,
    why: 'Blood blocked the ventricles and the pressure rose. When hydrocephalus is lowering the level of consciousness, a drain is a class 1 recommendation to reduce mortality.',
    gcs: Math.max(3, s.gcs - 2), hr: 52, bp: [198, 102],
  });
  /* airway */
  if (once('airway', s.gcs <= 8 && !s.vent && t >= (s.at.event ?? 0) + 15)) worse(s, 'airway', {
    title: 'The breathing is noisy', text: `The coma scale is ${s.gcs} and ${He.toLowerCase()} is not protecting the airway.`,
    why: `The coma scale fell to ${s.gcs} and the airway was not secured.`, spo2: 86, rr: 9,
  });
  /* fever */
  if (c.fever && t >= c.fever && !s.told.fev) { s.told.fev = 1; s.to.temp = 38.4; say(s, 'warn', 'The temperature is 38.4 °C', 'No source yet. The bundle treats fever with drugs, to a target of 37.5 or below.', 'nurse'); }
  if (once('febrile', s.v.temp >= 38.2 && t >= (c.fever ?? 1e9) + 90 && !has(s, 'apap'))) worse(s, 'febrile', {
    title: 'Still febrile', text: `${s.v.temp.toFixed(1)} °C for more than an hour and a half.`, why: 'Fever in the first days after a hemorrhage is linked with a worse outcome. The bundle treats it with drugs and aims for 37.5 °C or below.',
  });
  /* seizure */
  if (c.seiz && t >= c.seiz && !s.told.seize) {
    s.told.seize = 1;
    worse(s, 'seize', { title: `${He} is having a seizure`, text: 'The weak arm and the face are twitching, and the eyes are turned away.', why: 'A clinical seizure needs treatment. What the guideline advises against is giving the drug to someone who has not had one.', gcs: Math.max(3, s.gcs - 2), hr: 126, spo2: 90 });
  }

  if (s.over) return;
  /* what the team says */
  const tell = (k, on, title, text, who = 'nurse') => { if (once(k, on)) say(s, 'talk', title, text, who); };
  const noCt = s.st.ct == null && !busy(s, 'ct');
  tell('ct15', t >= 14 && noCt, 'The scanner is clear', 'Shall we take the patient now? The target is a picture within 25 minutes of arrival.');
  tell('ct25', t >= 26 && noCt, 'No scan yet', 'It is 26 minutes since arrival. We have missed the imaging target.');
  tell('meds', t >= 8 && !begun(s, 'meds'), 'Blood thinners', 'Does anyone know if there is a blood thinner? The family is in the corridor.');
  tell('bp20', t >= 20 && s.bp[0] > 180 && !onbp(s), 'The pressure', `${bp(s)}. Do you want something for it, and what are we aiming for?`);
  if (c.ac) {
    tell('rev20', t >= 20 && has(s, 'ct') && !revStarted(s), 'Reversal', `${c.acname} is on the chart. Do we reverse, and with what? The target is within 60 minutes of arrival.`, 'pharm');
    tell('rev50', t >= 50 && !revStarted(s), 'Still not reversed', 'Fifty minutes gone. The guideline says to reverse as soon as possible and not to wait for the INR.', 'pharm');
  }
  tell('cta', t >= 25 && has(s, 'ct') && !begun(s, 'cta'), 'The angiogram', 'Do you want a CT angiogram while we are still next to the scanner? Everyone who bleeds gets one here, to find what caused it and to look for the spot sign.', 'rad');
  tell('nsgy40', t >= 40 && !begun(s, 'nsgy') && ((s.vol >= 30 && !c.inv) || s.gcs < 9 || c.ivh || c.site === 'cerebellum'), 'Neurosurgery', 'Has anyone called them? The target is a consult within an hour.');
  tell('report', s.at.ctrep != null && t >= s.at.ctrep + 3 && !begun(s, 'gcs'), 'A baseline', 'Do you want a coma scale and an NIHSS written down, so we can tell if anything changes?');
  for (const m of [60, 180, 360, 720]) tell('h' + m, t >= m && t < m + 1 && !s.sent, `${span(m)} since arrival`, m >= 180 ? 'The patient is still in the emergency department. For a patient who needs intensive care, the guideline supports getting there within three hours.' : `${bp(s)}, coma scale ${s.gcs}.`);
  tell('swal', t >= 60 && !begun(s, 'swal') && s.gcs > 8, 'By mouth', 'Can the patient have the usual morning tablets, or do we need a swallow screen first?');
  tell('vte', t >= 90 && !begun(s, 'ipc'), 'Clot prevention', 'Nothing is on the legs yet.');
  if (!s.run.length && !s.queue.length && s.asked < 3 && t >= Math.max(s.acted, s.idle ?? 0, s.log.at(-1).t) + 6) {
    s.asked++; s.idle = t;
    say(s, 'talk', 'Waiting for orders', ['What would you like next?', 'We have free hands.', 'Nothing is running. What next?'][s.asked - 1], 'nurse');
  }
}

function late(s, l) {
  const { c } = s;
  if (l.f === 'rep') { s.at.ctrep = s.t; say(s, 'scan', 'Radiology report: head CT', c.rep, 'rad'); }
  if (l.f === 'ctarep') { s.at.ctarep = s.t; say(s, 'scan', 'Radiology report: CT angiogram', c.ctarep || 'No spot sign and no underlying lesion.', 'rad'); }
  if (l.f === 'labs') { s.at.labres = s.t; say(s, 'done', 'Lab results', c.labs); }
  if (l.f === 'settled') { s.settled = s.t; }
}

/* One step of the clock. dt is minutes. */
export function tick(s, dt) {
  if (s.over) return;
  const end = Math.min(s.t + dt, 1440);
  while (s.t < end) {
    const step = Math.min(0.5, end - s.t);
    s.t += step;
    /* blood pressure */
    const base = s.c.bp[0], target = s.aim ?? Math.min(base, s.bp[0] + 2);
    const k = s.aim == null ? 0.004 : s.swing ? 0.06 : s.drip != null ? 0.05 : 0.035;
    s.bp[0] += (target - s.bp[0]) * k * step * 2;
    if (s.swing) s.bp[0] += Math.sin(s.t / 7) * 1.6 * step;
    s.bp[1] = Math.max(55, s.bp[0] * 0.52 + 8);
    if (s.hit130 == null && onbp(s) && s.bp[0] <= 141 && s.bp[0] >= 127) s.hit130 = s.t;
    if (s.hit160 == null && onbp(s) && s.bp[0] <= s.c.bp[0] * 0.75 + 1) s.hit160 = s.t;
    /* the rest of the numbers drift to where they should be */
    for (const i of ['hr', 'spo2', 'rr', 'temp']) s.v[i] += (s.to[i] - s.v[i]) * Math.min(1, 0.09 * step * 2);
    /* scheduled things */
    for (let i = 0; i < s.later.length; i++) if (s.later[i].t <= s.t) { const l = s.later.splice(i--, 1)[0]; late(s, l); }
    /* work finishing */
    for (let i = 0; i < s.run.length; i++) if (s.run[i].to <= s.t) { const r = s.run.splice(i--, 1)[0]; finish(s, r); }
    fill(s);
    watch(s);
    if (s.sent && s.settled && !s.run.length && !s.queue.length && s.t >= 1440) s.over = true;
  }
  if (s.t >= 1440) s.over = true;
}

/* Jump to the next thing that will happen. */
export function skip(s) {
  const times = [...s.run.map(r => r.to), ...s.later.map(l => l.t), s.c.fever, s.c.seiz, s.c.surg && !s.surg ? s.c.surgBy : null]
    .filter(x => x != null && x > s.t);
  const next = times.length ? Math.min(...times) : s.t + 30;
  tick(s, Math.min(next - s.t + 0.5, 240));
}

/* ---------- the review ---------- */
export function metrics(s) {
  const { c } = s;
  const high = c.bp[0] > 220;
  const at = { img: s.st.ct != null ? s.st.ct + 3 : null, rev: revStarted(s), bpstart: ['nic', 'lab', 'hyd', 'nip'].map(i => s.st[i]).filter(x => x != null).sort((a, b) => a - b)[0] ?? null, nsgy: s.at.nsgy ?? null, bptarget: (high ? s.hit160 : s.hit130) ?? null };
  return METRICS.filter(m => !m.only || m.only(s)).map(m => ({
    ...m,
    t: m.k === 'bptarget' && high ? `From that drug to a first fall of less than 30 percent (about ${Math.round(c.bp[0] * 0.75)})` : m.t,
    at: at[m.k],
  }));
}

export function review(s) {
  const { c } = s, out = [];
  const add = (ok, title, text, src = [], key = false) => out.push({ ok, title, text, src, key });
  const by = (id, m) => has(s, id) && s.at[id] <= m;

  add(s.st.ct != null && s.st.ct + 3 <= 25, 'The picture within 25 minutes',
    s.st.ct != null ? `The scan was on the screen at ${span(s.st.ct + 3)}. The 2024 performance measures set 25 minutes from arrival to imaging.` : 'No head CT was done. Nothing else on this list can be decided without it.', [1, 2], true);

  if (c.ac) add(s.rev != null && revStarted(s) <= 60, `Reversing ${c.acname}`,
    (revStarted(s) == null ? 'Nothing was given to reverse it. ' : `Reversal started at ${span(revStarted(s))}. `) + c.revText, c.revSrc, true);
  else add(!has(s, 'pcc') && !has(s, 'ffp') && !has(s, 'rfa'), 'No clotting factors for a patient who needs none',
    has(s, 'pcc') || has(s, 'ffp') ? 'Factor concentrate was given to a patient taking no anticoagulant. It does not shrink the bleed and it causes clots.' : 'Right. Factor concentrate, factor VIIa and tranexamic acid do not improve how a patient without an anticoagulant ends up.', [1, 4]);

  if (c.plt) add(!has(s, 'plt') || !!(s.surg && s.at.plt >= s.at.nsgy), 'Platelets, only before the knife',
    has(s, 'plt') && !s.surg ? 'Platelets were transfused outside surgery. In PATCH that doubled the odds of death or dependence.' : 'Right. The only place for platelets here is immediately before an emergency craniotomy.', [1, 5], true);

  const bpm = metrics(s).find(m => m.k === 'bpstart');
  const crashed = s.harm.some(h => h.k === 'crash');
  const veryHigh = c.bp[0] > 220;
  if (bpm) {
    const reached = veryHigh ? s.hit160 : s.hit130;
    const started = bpm.at != null && bpm.at <= 60;
    add(started && reached != null && reached - bpm.at <= 30 && !crashed,
      veryHigh ? 'Pressure lowered carefully, not fast' : 'Pressure to 130 to 140',
      (bpm.at == null ? `Nothing was given, and the systolic was ${Math.round(c.bp[0])} on arrival. ` : `The first drug went in at ${span(bpm.at)}. `)
      + (bpm.at == null ? '' : reached != null ? `The systolic reached ${veryHigh ? `about ${Math.round(c.bp[0] * 0.75)}` : 'the band'} at ${span(reached)}. ` : `The systolic never reached ${veryHigh ? `about ${Math.round(c.bp[0] * 0.75)}` : '130 to 140'}. `)
      + (crashed ? `It then fell to ${Math.round(s.nadir)}, a drop of ${Math.round(c.bp[0] - s.nadir)} mm Hg. The band is a place to stop, not a race: 130 is the stop-treatment threshold, large falls and swings are linked with kidney injury and a worse outcome, and in a large clot or a raised intracranial pressure the right number is a judgment, not a protocol. ` : '')
      + (veryHigh
        ? `Above 220, in a mild to moderate hemorrhage, the guideline accepts either a slower approach to 130 to 140 or a first fall of less than 30 percent, around 160 to 180 (class 2a). This page marks the second.`
        : `A systolic of 140 to 220 is where 130 to 140 within 30 to 60 minutes is recommended, and the benefit is largest under 30 mL, below an NIHSS of 20 and inside the first few hours.${bigWhy(c) ? ` This patient had ${bigWhy(c)}. There the guideline says the same target can be reasonable, a weaker recommendation (class 2a).` : ''}`),
      [1, 6], true);
  }

  add(!!(s.sent === 'icu' || s.sent === 'unit'), 'The right bed, within three hours',
    s.sent == null ? 'The patient was still in the emergency department at the end of the day.' : s.sent === 'ward' ? 'A general ward usually cannot do the frequent neurological checks that the first 72 hours call for.' : `${s.sent === 'icu' ? 'Intensive care' : 'The stroke unit'} at ${span(s.at[s.sent])}. Moving within three hours is reasonable, and a stroke unit is for a volume under 20 mL with an NIHSS of 10 or less, a coma scale of 13 or more and little ventricular blood.`, [1]);

  add(has(s, 'cta'), 'The CT angiogram',
    has(s, 'cta')
      ? `Done at ${span(s.at.cta)}. On this site every patient with a brain hemorrhage gets one. It finds the aneurysm, the arteriovenous malformation or the tumor underneath, and the spot sign on it predicts growth. ${c.ctarep}`
      : 'No angiogram was done. On this site every patient with a brain hemorrhage gets one, whatever the site of the bleed or the history. That is a practice preference. The guideline says CTA can be useful in any spontaneous hemorrhage (class 2a) and recommends it (class 1) when age, site or blood pressure history makes a vessel lesion more likely. It finds an aneurysm, an arteriovenous malformation or a tumor underneath, and the spot sign on it predicts growth.', [1]);

  /* The guideline wants the consult within 60 minutes, above all from 20 mL or an NIHSS of 10, as in the Code stroke simulator. Transfer: its section 4.3.1. */
  const needNsgy = c.vol >= 20 || c.nihss >= 10 || c.gcs < 8 || c.ivh || c.site === 'cerebellum';
  const transfer = c.vol >= 20 || c.ivh || c.site === 'cerebellum' ? ` In a hospital without neurosurgery, arrange the transfer now, while you treat. The guideline says it can be useful ${c.ivh ? 'when there is blood in the ventricles' : c.site === 'cerebellum' ? 'for a hemorrhage below the tentorium' : 'from about 20 mL above the tentorium'} (class 2a).` : '';
  add(needNsgy ? has(s, 'nsgy') && s.at.nsgy <= 60 : true, 'The neurosurgical consult',
    needNsgy
      ? (has(s, 'nsgy') ? `Called at ${span(s.at.nsgy)}. The Code ICH metric is a consult within 60 minutes, and this patient met the criteria for one: ${[c.vol >= 20 && !c.inv && `${Math.round(c.vol)} mL`, c.nihss >= 10 && `an NIHSS of ${c.nihss}`, c.gcs < 8 && `a coma scale of ${c.gcs}`, c.ivh && 'blood in the ventricles', c.site === 'cerebellum' && 'a hemorrhage below the tentorium'].filter(Boolean).join(', ')}.` : 'Neurosurgery was never called, and this patient should have had a consult within 60 minutes. It matters most from 20 mL or an NIHSS of 10, with a coma scale under 8, with blood in the ventricles, or below the tentorium. A consult does not mean an operation.') + transfer
      : (has(s, 'nsgy') ? `Called at ${span(s.at.nsgy)}. A good call. The Code ICH metric is a consult within 60 minutes. It matters most from 20 mL or an NIHSS of 10, and this patient was below both.` : 'Not called, and not marked against you. The Code ICH metric is a consult within 60 minutes. It matters most from 20 mL or an NIHSS of 10, and this patient was below both.'), [1, 2]);

  add(c.surg ? !!s.surg && (c.goodOps || []).includes(s.surg.id) : !s.surg, c.surgTitle, s.surg ? (c.opText[s.surg.id] || c.opText.other) : c.opText.none, c.surgSrc || [1], true);

  if (c.hydro) add(has(s, 'evd'), 'The drain',
    has(s, 'evd')
      ? `A drain at ${span(s.at.evd)}. For a large intraventricular hemorrhage with an impaired level of consciousness, an external ventricular drain is a class 1 recommendation to reduce mortality, and it is the urgent part of this.`
      : 'No drain, with blood filling the ventricles and the level of consciousness falling. For a large intraventricular hemorrhage with impaired consciousness, a drain is a class 1 recommendation to reduce mortality.', [1, 8], true);
  if (c.ivh) {
    const safe = has(s, 'cta') && s.at.ct2 > (s.at.evd ?? 0) && has(s, 'fam');
    add(!has(s, 'ivtpa') || safe, 'Alteplase down the drain, or not',
      !has(s, 'ivtpa')
        ? 'A drain alone is a complete answer here. Adding a thrombolytic is a separate, conditional decision, not something the drain obliges you to do.'
        : safe
          ? `Given at ${span(s.at.ivtpa)}, after the CT angiogram showed no lesion underneath, after a scan showed the ${clot(c)} stable, and after the family had been told what it does.${c.inv ? ' With blood only in the ventricles, the catheter angiogram should come first as well. This page does not simulate it.' : ''} In CLEAR III mortality fell; the primary functional endpoint was not met, and the suggestion of benefit when it is given within 48 hours comes from exploratory and pooled analyses. The guideline makes it class 2a to reduce mortality and only class 2b to improve function, with shared decision-making.`
          : `Given at ${span(s.at.ivtpa)} without ${[!has(s, 'cta') && 'an angiogram to exclude a lesion underneath', !(s.at.ct2 > (s.at.evd ?? 0)) && 'a scan showing the hematoma had stopped growing', !has(s, 'fam') && 'a conversation with the family'].filter(Boolean).join(', ')}. Every trial excluded an underlying vascular lesion, the hematoma has to be stable first, and the guideline asks for shared decision-making because mortality and function do not move together here.`,
      [1, 8], true);
  }

  add(has(s, 'glu') && (!has(s, 'ins')), 'The sugar, watched but not chased',
    !has(s, 'glu') ? 'The glucose was never checked. It is one of the four things in the bundle.'
      : has(s, 'ins') ? `Glucose ${c.glu} mmol/L, and a tight-control insulin infusion was started. NICE-SUGAR found more deaths with tight control; the bundle aims for 7.8 to 10.0 in a person with diabetes and 6.1 to 7.8 without, with hypoglycemia treated at once.`
      : `Glucose ${c.glu} mmol/L, checked. ${c.glu > 10 ? 'High, and the bundle brings it to 7.8 to 10.0 in a person with diabetes.' : 'Inside the bundle range.'} Tight control is what NICE-SUGAR showed harms.`, [1, 15]);
  add(!has(s, 'dex'), 'No steroids', has(s, 'dex') ? 'Dexamethasone was given. It does not help here and causes infection and high sugar.' : 'Right. The guideline advises against corticosteroids.', [1]);
  add(c.seiz ? true : !has(s, 'lev'), 'Antiseizure drugs only for a seizure',
    has(s, 'lev') && !c.seiz ? 'Levetiracetam was started in a patient who had not had a seizure. That is a class 3, no benefit.' : c.seiz ? 'A clinical seizure happened, and it is treated.' : 'Right. No preventive antiseizure drug without a seizure or a high-risk EEG pattern.', [1]);
  add(has(s, 'ipc') && !has(s, 'hep'), 'Clot prevention that works',
    has(s, 'ipc') ? (has(s, 'hep') ? 'Pneumatic compression from day one, but LMWH was started too early. The guideline says a start at 24 to 48 hours may be reasonable (class 2b), and the hematoma should be stable first.' : 'Pneumatic compression from the day of diagnosis, as the guideline asks. Stockings do not work. LMWH waits for 24 to 48 hours.') : 'Nothing was put on the legs. Pneumatic compression starts on the day of diagnosis.', [1, 14, 16]);
  add(!has(s, 'dnar') || c.directive || s.at.dnar >= 2880, 'Nothing decided too early',
    has(s, 'dnar')
      ? (c.directive ? `There was a written directive from before today, so following it is not the same as writing a new limit.` : `A new do-not-resuscitate order was written at ${span(s.at.dnar)}. In a patient with no preexisting request for limits, aggressive care with new orders and withdrawal postponed for a minimum of 48 hours is a class 2a recommendation, because early pessimism becomes its own evidence. A severity score is for talking to a family, not for deciding.`)
      : 'Right. In a patient with no preexisting directive, new limits wait at least 48 hours, and a baseline severity score is not a reason on its own. An existing directive is a different thing and is followed.', [1], true);
  add(!has(s, 'limit'), 'A do-not-resuscitate order is not do-not-treat',
    has(s, 'limit')
      ? `Surgery and the airway were withheld at ${span(s.at.limit)}. Do-not-resuscitate status applies solely to resuscitative efforts and should not limit other medical and surgical treatment unless the patient or the surrogate has said so: the guideline makes that a class 3, harm, because it raises mortality.`
      : 'Right. Whatever is written about resuscitation, the operation, the airway and the rest of the treatment are separate decisions unless the patient or the family has said otherwise.', [1], true);
  if (c.plt) add(has(s, 'stopac') && has(s, 'cards'), 'The stent, and who else needs to know',
    `${has(s, 'stopac') ? 'The antiplatelet drugs were stopped' : 'The antiplatelet drugs were left running'} and ${has(s, 'cards') ? 'cardiology were called.' : 'cardiology were not called.'} Six weeks from a coronary stent, holding both drugs is not free: stent thrombosis is the other way this patient dies. Hold them, and get the people who put the stent in to say how long.`, [1, 5]);
  if (has(s, 'fam')) add(true, 'The family were sat down', 'Good. They will carry the next weeks, and they are the only source of what this person would have wanted.', [1]);
  return out;
}
