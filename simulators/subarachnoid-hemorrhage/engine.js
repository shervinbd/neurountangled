/* The hospital course, with no screen code. The learner acts at a series of stops (arrival, that evening, day 1, day 3 ...).
   Leaving a stop applies what follows from the orders in place. Every rule is fixed, so the same choices give the same course. */
export const ORDERS = {
  nim: ['Nimodipine', { none: 'None', q4: '60 mg every 4 h', q2: '30 mg every 2 h' }],
  bp: ['Blood pressure', { none: 'No goal', low: 'Control, here under 160', high: 'Raise to effect, here 180 to 200' }],
  fluid: ['Fluids', { eu: 'Match losses', less: 'Restrict', more: 'Extra volume' }],
  aed: ['Antiseizure drug', { none: 'None', lev: 'Levetiracetam', phe: 'Phenytoin' }],
  vte: ['Clot prevention', { none: 'None', legs: 'Leg compression', hep: 'Leg compression and heparin' }],
  extra: ['Add-on drugs', { txa: 'Tranexamic acid', statin: 'Statin', mg: 'IV magnesium' }],
};
export const SITES = { acom: 'Anterior communicating', mca: 'Right middle cerebral', pcom: 'Posterior communicating', bas: 'Basilar tip', none: 'No aneurysm' };
export const ACTIONS = {
  exam: ['look', 'Examine the patient', 'GCS, cranial nerves, strength'], ct: ['look', 'Head CT', 'Blood, ventricles, infarct'], cta: ['look', 'CT angiogram', 'Aneurysm or vasospasm'],
  dsa: ['look', 'Catheter angiogram', 'The most detailed look at the arteries'], ctp: ['look', 'CT perfusion', 'Is flow delayed?'], tcd: ['look', 'Transcranial Doppler', 'Flow speed in the arteries'],
  eeg: ['look', 'Continuous EEG', 'Seizures, falling background'], labs: ['look', 'Blood tests', 'Sodium, hemoglobin, clotting'], echo: ['look', 'Echocardiogram', 'Is the heart stunned?'], csf: ['look', 'CSF sample', 'From the drain or by lumbar puncture'],
  pain: ['do', 'Treat pain and nausea', 'Acetaminophen, small opioid doses, ondansetron'], rev: ['do', 'Reverse the anticoagulant', 'Four-factor prothrombin complex, by local protocol'], evd: ['do', 'Place a ventricular drain', 'Leveled at the ear canal, set at 15 cmH₂O'], evdlow: ['do', 'Lower the drain', 'To 0 cmH₂O, drains fast'], coil: ['do', 'Coil the aneurysm', 'Through the artery'], clip: ['do', 'Clip the aneurysm', 'Open surgery'], evac: ['do', 'Clip and remove the clot', 'Open surgery'],
  salt: ['do', 'Replace salt', 'Hypertonic saline and fludrocortisone'], press: ['do', 'Support the pressure', 'Low-dose norepinephrine, keep nimodipine'], ia: ['do', 'Treat the spasm by catheter', 'Drug into the artery or a balloon'], abx: ['do', 'Give antibiotics', 'Vancomycin and cefepime'], diur: ['do', 'Give a diuretic', 'And stop the extra fluid'], blood: ['do', 'Transfuse red cells', 'One unit'], clamp: ['do', 'Clamp the drain', 'Test if it can come out'], shunt: ['do', 'Place a permanent shunt', 'Ventriculoperitoneal'],
};
const EVM = { 15: '4 5 6', 14: '4 4 6', 13: '3 4 6', 12: '3 4 5', 11: '3 3 5', 10: '3 2 5', 9: '2 2 5', 8: '2 2 4', 7: '1 2 4', 6: '1 1 4', 5: '1 1 3', 4: '1 1 2', 3: '1 1 1' };
export const evm = g => { const [e, v, m] = EVM[g].split(' '); return `E${e} V${v} M${m}`; };
export const dayName = (c, i) => { const d = c.days[i]; return d % 1 ? 'That evening' : i === 0 && !d ? 'Arrival' : `Day ${d}`; };

export function create(c) {
  const s = { c, i: 0, ord: { nim: 'none', bp: 'none', fluid: 'eu', aed: 'none', vte: 'none', txa: false, statin: false, mg: false }, did: {}, res: [], log: [], hist: [], gcs: [], tcd: [], reads: {},
    sec: null, evd: null, clot: !!c.clot, rev: !c.anticoag, bleeds: 0, dci: 0, dciAt: null, infarct: false, swell: false, dvt: false, vent: 0, na: 0, sz: 0, low: false, shunt: false, clampFail: false, dead: false, over: false, loss: 0, aug: 0, more: 0, marks: {} };
  s.gcs.push(gcs(s)); say(s, 'info', c.start[0], c.start[1]); return s;
}
export const day = s => s.c.days[s.i];
export const did = (s, a) => s.did[a] != null;
export const at = (s, a) => did(s, a) ? s.c.days[s.did[a]] : Infinity;
const say = (s, k, h, p = '') => s.log.push({ i: s.i, k, h, p });
const result = (s, id, p, img) => { s.res = s.res.filter(r => !(r.id === id && r.i === s.i)); s.res.push({ i: s.i, id, h: ACTIONS[id][1], p, img }); };
export function gcs(s) {
  if (s.dead) return 3; const c = s.c; let g = c.gcs; if (s.evd || s.shunt || s.weaned) g += c.gain || 0;
  if (s.recover) g += c.later || 0;
  g -= s.loss + (s.dci && !s.dciFixed ? c.drop ?? 2 : 0) + (s.vent === 1 ? 2 : 0) + (s.infarct ? 2 : 0) + (s.swell ? 1 : 0); return Math.max(4, Math.min(15, g));
}
export function vitals(s) {
  const c = s.c, o = s.ord, d = day(s); let b = s.sec ? 148 : d >= 1 && c.none ? 138 : c.sbp;
  if (o.bp === 'low') b = Math.min(b, 142); if (o.bp === 'high') b = 188; if (s.low) b = 92;
  return { sbp: b, dbp: Math.round(b * .55), hr: s.low ? 104 : c.hr + (s.vent === 1 ? 24 : 0) + (s.swell ? 20 : 0), temp: s.vent === 1 ? 38.9 : d >= 3 && !c.none ? 37.8 : 36.9, spo2: s.swell ? 88 : 97, na: did(s, 'labs') || s.naSeen ? sodium(s) : null, gcs: gcs(s) };
}
const sodium = s => s.na === 3 && s.did.salt === s.i && s.naWas ? s.naWas : s.na === 0 ? 138 : s.na === 1 ? 129 : s.na === 2 ? 121 : 136;
const active = s => s.dci && !s.dciFixed;
const window_ = s => s.c.spasm && day(s) >= s.c.spasm[0] && day(s) <= 11;

/* Why an action cannot be done now, or '' if it can. */
export function block(s, a) {
  const c = s.c; if (s.over) return 'Finished'; if (s.did[a] === s.i && ACTIONS[a][0] === 'look') return 'Done, see the result';
  const op = ['coil', 'clip', 'evac'];
  if (op.includes(a)) { if (s.sec) return 'The aneurysm is already closed'; if (c.none && (did(s, 'cta') || did(s, 'dsa'))) return 'No aneurysm has been found'; if (!did(s, 'cta') && !did(s, 'dsa')) return 'Find the aneurysm first'; if (did(s, 'cta') && !s.reads.site && !did(s, 'dsa')) return 'Read the CT angiogram first'; if (a === 'evac' && !c.clot) return 'No clot that needs removal'; }
  if (a === 'rev') { if (!c.anticoag) return 'Takes no anticoagulant'; if (did(s, a)) return 'Given'; }
  if (a === 'evd') return s.evd ? 'A drain is in place' : s.shunt ? 'A shunt is in place' : ''; if (a === 'evdlow') return !s.evd ? 'No drain' : s.evd === 'low' ? 'Already lowered' : '';
  if (a === 'pain') return did(s, a) ? 'Running' : ''; if (a === 'salt') return did(s, a) ? 'Running' : ''; if (a === 'press') return did(s, a) ? 'Running' : '';
  if (a === 'ia') return !s.c.spasm || day(s) < 4 ? 'No vasospasm this early' : did(s, a) ? 'Done' : !did(s, 'dsa') && !did(s, 'cta') ? 'Look at the arteries first' : ''; if (a === 'abx') return did(s, a) ? 'Running' : '';
  if (a === 'diur') return s.swell ? '' : 'No fluid overload'; if (a === 'clamp') return !s.evd ? 'No drain' : s.did[a] === s.i ? 'Clamped, see the result' : ''; if (a === 'shunt') return s.shunt ? 'Placed' : !s.evd ? 'No drain to replace' : '';
  if (a === 'blood') return did(s, a) ? 'Given' : did(s, 'labs') ? '' : 'Check the hemoglobin first'; return '';
}
export function act(s, a) {
  if (block(s, a)) return false; const c = s.c, first = !did(s, a), d = day(s), x = c.txt || {}; if (first || ACTIONS[a][0] === 'look') s.did[a] = s.i; (s.all ||= []).push([a, s.i]);
  const R = (p, img) => result(s, a, p, img);
  switch (a) {
    case 'exam': R(exam(s)); break;
    case 'ct': if (s.i === 0 || first && d < 3 && !s.bleeds) R('Scroll through the CT in the viewer, then grade it.', 'ct');
      else R(s.infarct ? 'New low density in a vascular territory: an infarct from delayed cerebral ischemia. An example is in the viewer.' : s.bleeds ? 'More blood in the cisterns and ventricles than on the first scan.' : active(s) ? 'No new blood, no infarct yet, ventricles unchanged. A normal follow-up CT does not rule out low flow.' : hydro(s) ? 'The ventricles are large. No new blood.' : s.sec === 'coil' || s.sec === 'clip' ? 'The blood is clearing. The ventricles are stable. No infarct.' : 'No change from the first scan.', s.infarct ? 'inf' : null); break;
    case 'cta': if (!s.reads.site) R(did(s, 'dsa') ? 'The catheter angiogram has already answered the question.' : 'Scroll through the arteries and tap the aneurysm.', 'cta'); else R(spasm(s) ? c.mild ? 'Only mild narrowing of the large arteries.' : `${c.where} narrowed compared with the first scan.` : 'No new narrowing of the arteries.'); break;
    case 'dsa': if (spasm(s)) { if (c.mild) R('Only mild narrowing of the large arteries. That does not rule out delayed ischemia. Small vessels, clotting and waves of depolarization can also cut flow.'); else R(`${c.where} narrowed. Compare the angiogram with the one from admission.`, 'dsa'); }
      else { R(c.none ? 'All vessels are seen, including both vertebral arteries. No aneurysm, no malformation, no fistula. All views are of good quality.' : `It shows ${c.an}.`); if (!c.none) { s.reads.site ||= c.site; } } break;
    case 'tcd': { const v = tcd(s); s.tcd.push([d, v[0]]); R(`${c.none || !c.spasm ? 'Middle cerebral' : c.side + ' middle cerebral'} mean velocity ${v[0]} cm/s, Lindegaard ratio ${v[1]}. ${v[0] >= 200 ? 'In the range of severe spasm.' : v[0] >= 120 ? 'Raised, in the range of spasm.' : 'Within the usual range.'}${x.tcd && v[0] >= 120 ? ' ' + x.tcd : ''}`); break; }
    case 'ctp': R(active(s) || s.dciHid ? `Flow is delayed in the ${c.terr}. Blood volume is kept, so the tissue can still be saved.` : s.infarct ? 'Low flow and low volume where the infarct is.' : 'Flow is even on both sides.'); break;
    case 'eeg': R(active(s) ? 'No seizures. Fast activity has dropped on the affected side over the past hours, a pattern seen with falling blood flow.' : s.sz ? 'Sharp waves over the right temporal region. No ongoing seizure.' : 'No seizures. The background is reactive.'); break;
    case 'labs': s.naSeen = true; R(`Sodium ${sodium(s)} mmol/L. ${s.na === 1 || s.na === 2 ? 'Urine sodium is high, and more has gone out than in. The patient is losing salt and water. ' : s.na === 3 && s.naWas && s.did.salt < s.i ? `That is up ${136 - s.naWas} over ${d - c.days[s.did.salt]} days of treatment. ` : ''}Hemoglobin ${c.hb && d >= 5 ? c.hb : '12.4'} g/dL. Glucose 142 mg/dL.${c.anticoag && d < 1 ? s.rev ? ' INR 1.1. It does not show how much apixaban is left.' : ' INR 1.1, which is normal, but anti-Xa activity is high: apixaban is on board.' : ' Clotting is normal.'}${c.stun && d < 3 ? ' Troponin is mildly raised.' : ''}`); break;
    case 'echo': R(c.stun && d < 5 ? 'Ejection fraction 35%. The base squeezes and the apex does not: a heart stunned by the hemorrhage. It usually recovers in days to weeks. Give fluid with care.' : c.stun ? 'Ejection fraction back to 55%.' : 'Normal heart function.'); break;
    case 'csf': R(s.vent === 1 ? 'White cells 480 per µL, mostly neutrophils. Glucose 28 mg/dL. Gram-positive cocci. This is ventriculitis.' : s.evd ? 'Bloody CSF. The white cells fit the amount of blood. No organisms.' : d >= .5 || c.days[0] ? 'Yellow CSF with 6,200 red cells per µL that do not clear from tube 1 to tube 4. This confirms the hemorrhage.' : 'Bloody CSF. With blood already on the CT, it adds nothing.'); break;
    case 'pain': say(s, 'good', 'Pain and nausea treated', 'Doses stay small so that a change in alertness is still easy to see.'); break;
    case 'rev': s.rev = true; say(s, 'good', 'Prothrombin complex given', 'Apixaban is stopped. The infusion helps blood clot but does not remove the drug.'); break;
    case 'evd': s.evd = 'std'; s.evdAt = s.i; say(s, 'info', 'The drain is in', hydro0(s) ? 'Opening pressure is high. Bloody CSF drains under pressure.' : 'Opening pressure is normal.'); break;
    case 'evdlow': s.evd = 'low'; say(s, 'warn', 'The drain is lowered', 'CSF now drains fast.'); break;
    case 'coil': case 'clip': case 'evac': s.sec = a === 'coil' ? 'coil' : 'clip'; s.secBy = a; s.secAt = s.i; if (a === 'evac') s.clot = false;
      if (!s.rev) { s.loss += 3; say(s, 'bad', 'Bleeding during the procedure', 'Apixaban was still active. The team controls it, but the patient wakes up worse.'); } else say(s, 'good', a === 'coil' ? 'The aneurysm is coiled' : a === 'evac' ? 'The clot is out and the aneurysm is clipped' : 'The aneurysm is clipped', 'No filling of the aneurysm at the end of the case.');
      if (c.post && a !== 'coil') { s.loss += 1; s.perf = true; say(s, 'bad', 'A small thalamic infarct after surgery', 'The deep perforating arteries sit behind a basilar tip aneurysm and are hard to spare.'); } break;
    case 'salt': say(s, s.na ? 'good' : 'info', 'Salt replacement started', s.na ? 'Sodium and volume start to come up. The nurse asks how often to repeat the sodium.' : 'Sodium was normal.'); if (s.na) { s.naWas = sodium(s); s.na = 3; } break;
    case 'press': s.low = false; say(s, 'good', 'Pressure supported', 'Systolic pressure holds above 120 with the nimodipine dose kept.'); break;
    case 'ia': s.iaAt = s.i; if (c.mild) { R('There was no tight segment to open. The procedure added risk and did not restore flow.'); break; } R(spasm(s) ? 'Verapamil into the narrowed arteries, then a balloon in the proximal segment. The arteries open. Compare before and after.' : 'The arteries were open. The procedure added risk and did nothing.', spasm(s) ? 'dsa2' : null); break;
    case 'abx': say(s, s.vent === 1 ? 'good' : 'warn', 'Antibiotics started', s.vent === 1 ? 'They cover skin organisms and gram-negative rods until the culture returns.' : 'There was no infection to treat.'); if (s.vent === 1) s.vent = 2; break;
    case 'diur': s.swell = false; s.ord.fluid = 'eu'; if (!active(s) && s.ord.bp === 'high') s.ord.bp = 'none'; say(s, 'good', 'Breathing easier', 'The lungs clear. Fluids are back to matching losses.'); break;
    case 'blood': say(s, 'info', 'One unit given', 'Hemoglobin rises by about 1 g/dL.'); break;
    case 'clamp': if (d < 9 || active(s) || s.vent === 1) { s.early = true; R('Within two hours the pressure climbs to 28 mmHg and the patient is drowsier. The drain is open again. This was too soon.'); }
      else if (c.wean) { R('Pressure stays under 15 mmHg for 24 hours, the exam holds and the CT is unchanged. The drain comes out.'); s.evd = null; s.weaned = true; s.recover = true; s.evdOut = s.i; } else { s.clampFail = true; R('By the next morning the patient is sleepier and the ventricles are larger on CT. The drain is open again.'); } break;
    case 'shunt': s.shunt = true; s.evd = null; s.recover = true; s.evdOut = s.i; say(s, s.clampFail ? 'good' : 'warn', 'Shunt placed', s.clampFail ? 'The patient is brighter the next day.' : 'Nobody had tested whether the drain could simply come out.'); break;
  }
  return true;
}
export const hydro0 = s => s.c.hydro && s.c.days[s.i] < 14;
const hydro = s => s.c.hydro && !s.evd && !s.shunt && !s.weaned;
export const spasm = s => !!window_(s);
export function order(s, k, v) { const o = s.ord; if (s.over || o[k] === v) return false; if (k === 'extra') o[v] = !o[v]; else o[k] = v; if (k === 'nim' && v !== 'q4' && s.low) { s.low = false; if (v === 'q2') say(s, 'good', 'The pressure settles', 'Half the dose, twice as often. The daily total is the same.'); } (s.all ||= []).push([k + ':' + v, s.i]); return true; }
export function tcd(s) { const d = day(s), c = s.c; if (!c.spasm) return [d < 3 ? 58 : 72, '1.8']; const f = d < 3 ? 0 : d < 5 ? .3 : d < 7 ? .65 : d < 9 ? 1 : d < 11 ? .85 : d < 13 ? .5 : .2, p = c.peak - (s.iaAt != null && !c.mild ? 60 : 0); const v = Math.round(62 + (p - 62) * f); return [v, (1.7 + f * (c.peak > 180 ? 4.7 : 3)).toFixed(1)]; }
function exam(s) {
  const c = s.c, g = gcs(s); let t = `GCS ${g} (${evm(g)}). `;
  if (s.i === 0) t += c.exam; else if (active(s) && c.sign && !s.dciHid) t += c.sign; else if (s.dciHid) t += 'The exam has not changed. The patient is sedated and too ill for the exam to show much.'; else if (s.vent === 1) t += 'Drowsier than before. Neck stiff. Warm to touch.'; else if (hydro(s)) t += 'Harder to wake. Upgaze is limited.'; else if (s.bleeds) t += 'Much worse than before the rebleed.'; else if (s.infarct) t += c.left; else t += c.steady || 'Oriented, moving all limbs well. Headache.';
  if (s.dvt) t += ' The left calf is swollen and tender.'; return t;
}
const boost = s => { let b = 0; const n = s.hist.filter(h => h.d >= 1 && h.d < 11); if (n.some(h => h.o.nim === 'none') && s.c.spasm) b++; if (n.some(h => h.o.fluid === 'less') || s.naBad) b++; if (s.lowLeft) b++; return b; };

/* Leave this stop. */
export function advance(s) {
  if (s.over) return; const c = s.c, o = s.ord, d = day(s), next = c.days[s.i + 1]; s.hist.push({ d, o: { ...o }, evd: !!s.evd, sec: !!s.sec }); const E = [], ev = (k, h, p) => E.push([k, h, p]);
  const bleed = p => { s.bleeds++; s.bleedDays = [...(s.bleedDays || []), next ?? d]; if (s.bleeds > 1) { s.dead = true; ev('bad', 'A second rebleed', p + ' The patient dies.'); } else { s.loss += 4; ev('bad', 'The aneurysm bleeds again', p); } };
  /* before the aneurysm is closed */
  if (!s.sec && !c.none) {
    if (s.evd === 'low') bleed('Fast drainage dropped the pressure around an open aneurysm. Keep the drain at 15 to 20 cmH₂O until it is closed.');
    else if (o.bp === 'high') bleed('The pressure was raised with the aneurysm still open.');
    else if (o.vte === 'hep') bleed('Heparin was given with the aneurysm still open.');
    else if (o.bp === 'none' && d < 1 + c.days[0]) bleed(`Systolic pressure stayed near ${c.sbp} with the aneurysm still open.`);
    else if (d >= 1 + c.days[0]) bleed('It was still open more than a day after arrival. Many aneurysms would not bleed again this soon. Here it always happens, to show the risk.');
  }
  if (!s.rev && !s.sec) { s.loss += 1; ev('bad', 'The clot has grown', 'Apixaban was not reversed.'); }
  if (c.clot && s.clot && d < 3) { s.loss += 3; s.mass = true; ev('bad', 'The right pupil is large', 'The temporal clot is pushing on the brainstem. Coiling alone leaves the clot in place.'); if (d >= .5) { s.clot = false; ev('warn', 'Emergency craniotomy', 'The clot is taken out late, and part of the damage stays.'); if (!s.sec) { s.sec = 'clip'; s.secBy = 'late'; s.secAt = s.i; } } }
  if (hydro(s)) { s.hyd = (s.hyd || 0) + 1; if (s.hyd <= 2) { s.loss += 2; ev('bad', 'Harder to wake', 'The ventricles are full of CSF that cannot leave.'); } else if (s.hyd === 3) { s.evd = 'std'; s.evdAt = s.i; ev('warn', 'The night team places a drain', 'It should have gone in days ago.'); } }
  if (s.evd && next >= 1 && !s.evdNote && c.gain) { s.evdNote = true; if (!s.bleeds) ev('good', 'More awake with the drain', 'Grade the patient again after this. The grade after treatment of hydrocephalus predicts outcome better.'); }
  /* seizure */
  if (c.seize && o.aed === 'none' && d < 1 && next >= 1) { s.sz = 1; ev('warn', 'A seizure', 'Two minutes of left arm and face jerking, then generalized. Lorazepam stops it.'); }
  /* nimodipine and pressure */
  if (s.low) { s.lowLeft = true; ev('bad', 'Still hypotensive', 'Hours with a systolic near 90 in a brain that needs flow.'); s.low = false; o.nim = 'q2'; }
  else if (c.nimlow && o.nim === 'q4' && !did(s, 'press') && !s.lowSeen) { s.lowSeen = s.low = true; ev('warn', 'Pressure drops after each nimodipine dose', 'Systolic pressure falls to 92 for an hour after every 60 mg tablet.'); }
  /* salt loss */
  if (s.na === 1) { s.naBad = true; s.na = 2; ev('bad', o.fluid === 'less' ? 'Restricting fluid made it worse' : 'Sodium falls further', 'The patient keeps losing salt and water. Sodium is 121 and the circulating volume is low.'); } else if (s.na === 2) { s.na = 3; ev('warn', 'The team starts hypertonic saline', 'Sodium recovers over two days.'); }
  if (c.naday && next === c.naday && !s.na) { if (did(s, 'salt')) s.na = 3; else { s.na = 1; ev('warn', 'Passing five liters of urine a day', 'Thirsty, with a dry mouth. More is going out than in.'); } }
  /* vasospasm */
  const treat = o.bp === 'high' && o.fluid !== 'less', sev = (c.spasm?.[1] || 0) + boost(s);
  if (active(s)) {
    s.tries = (s.tries || 0) + 1; const ia = s.iaAt === s.i && !c.mild;
    if (sev >= 4 && !ia) { s.infarct = true; } else if (ia || treat && (sev <= 1 || c.mild && s.tries > 1)) { s.dciFixed = true; } else if (!treat || s.tries > 1) s.infarct = true; else ev('warn', 'Better, but not back to normal', `With a systolic of 188, ${c.part || 'the exam is partly better'}. Raising the pressure ${c.mild ? 'needs more time here' : 'is not enough'}.`);
    if (s.dciFixed) { s.fixAt = s.i; ev('good', c.hidden ? 'Flow is back' : 'The deficit clears', ia ? 'The arteries were opened in time.' : 'It cleared within hours of raising the blood pressure.'); }
    if (s.infarct) { s.dciFixed = true; s.dciHid = false; ev('bad', 'An infarct', `Flow stayed too low for too long in the ${c.terr}. ${c.left}`); } else if (s.dciFixed) s.dciHid = false;
  }
  if (c.spasm && !s.dci && sev > 0 && next === c.spasm[0]) { s.dci = 1; s.dciAt = s.i + 1; if (c.hidden) { s.dciHid = true; } else ev('bad', c.dciNote[0], c.dciNote[1]); }
  if (s.dciHid && s.dciFixed) s.dciHid = false;
  /* too much */
  if (s.swell) { s.loss += 0; ev('warn', 'Transferred back to the ventilator', 'The team gives a diuretic and stops the extra fluid.'); s.swell = false; if (o.fluid === 'more') o.fluid = 'eu'; if (o.bp === 'high' && !active(s)) o.bp = 'none'; s.pulm = true; }
  else { if (o.fluid === 'more') s.more++; if (o.bp === 'high' && s.sec && !active(s) && s.fixAt !== s.i && s.fixAt !== s.i - 1) s.aug++; if (s.more >= (c.stun ? 1 : 2) || s.aug >= (s.dci ? 2 : 1)) { s.swell = true; s.edema = true; s.more = s.aug = -9; ev('bad', 'Short of breath, oxygen 88%', 'Pulmonary edema. Extra volume or a raised pressure was given with no ischemia to treat.'); } }
  if (s.vent === 1) { s.loss += 2; s.vent = 2; s.ventBad = true; ev('bad', 'Septic overnight', 'The infection was in the drain. The night team starts antibiotics.'); }
  if (c.vday && next === c.vday && s.evd && !did(s, 'abx')) { s.vent = 1; ev('warn', 'Fever of 38.9 and drowsier', 'The drain has been in for more than a week.'); }
  if (!c.none && s.sec && d >= 3 + c.days[0] && o.vte === 'none' && !s.dvt && next) { s.dvt = true; ev('warn', 'A swollen left leg', 'Ultrasound shows a clot in the left femoral vein.'); }
  if (next == null) { if (s.evd && !s.dead) { s.stuck = true; } s.over = true; for (const e of E) say(s, ...e); return; }
  s.i++; for (const e of E) say(s, ...e); if (s.dead) { s.over = true; s.gcs.push(3); return; }
  const n = c.notes[c.days[s.i]]; if (n) { const t = typeof n === 'function' ? n(s) : n; if (t && !E.some(e => e[0] === 'bad')) say(s, 'info', t[0], t[1]); }
  if (!E.length && !n) say(s, 'info', 'A quiet stretch', 'No new events overnight.');
  if (d >= 3 && c.later && !s.evd) s.recover = true; s.gcs.push(gcs(s));
}
/* What went wrong in this story. Events only, no predicted outcome. */
const bledOn = s => s.bleedDays.map(d => d % 1 ? 'on the first evening' : 'on day ' + d).join(' and ');
export function harms(s) { const o = []; if (s.bleeds) o.push(`Rebleeding ${bledOn(s)}`); if (!s.rev || s.secAt != null && s.c.anticoag && (s.did.rev ?? 99) > s.secAt) o.push('Bleeding with apixaban still active'); if (s.mass) o.push('Pressure on the brainstem from the clot'); if (s.hyd) o.push('Hydrocephalus left without a drain'); if (s.infarct) o.push('An infarct from delayed ischemia'); if (s.perf) o.push('A thalamic infarct after surgery'); if (s.lowLeft) o.push('Hours of low blood pressure'); if (s.naBad) o.push('Sodium down to 121'); if (s.edema) o.push('Pulmonary edema'); if (s.ventBad) o.push('Sepsis from the drain'); if (s.sz) o.push('A seizure'); if (s.dvt) o.push('A clot in the leg'); return o; }
/* Some scans support a second modified Fisher grade. */
export const fits = (c, k, v) => v === c.g[k] || k === 'mf' && c.g.alt != null && v === c.g.alt;

/* ---------- the review ---------- */
export function review(s) {
  const c = s.c, R = [], add = (ok, d, h, p, ref, now) => R.push({ ok, d, h, p, ref, now: !!now }), D0 = c.days[0], dn = i => dayName(c, i).toLowerCase(), H = s.hist, had = f => H.some(f);
  const g = s.reads; add(g.hh == null ? null : g.hh === c.g.hh && g.wfns === c.g.wfns && fits(c, 'mf', g.mf), 0, `Grade: Hunt-Hess ${c.g.hh}, WFNS ${c.g.wfns}, modified Fisher ${c.g.mf}${c.g.alt ? ` (${c.g.alt} also accepted)` : ''}`, g.hh == null ? 'You did not grade the patient. A grade at arrival guides what you tell the family and how closely you watch. ' + c.g.why : c.g.why, 'front');
  const negCT = () => add(null, 0, 'If the CT had been clear', 'Within 6 hours, a good CT read by an experienced radiologist can rule out a hemorrhage in a patient without a deficit. Later than that, or with a deficit, do a lumbar puncture. A CT angiogram alone can mislead, because about 3 in 100 adults carry an aneurysm that never bled.', 'aha');
  if (c.gcs >= 13) add(did(s, 'pain') && s.did.pain === 0 ? true : null, 0, 'Treat pain and vomiting', 'Both push the pressure up. Use acetaminophen, an antiemetic and small doses of a short-acting opioid, and avoid sedating the patient so much that you lose the exam.', null);
  const after = () => { if (!s.dead) add(null, 99, 'After discharge', 'Headache, fatigue, poor memory and low mood are common for months, even after a good recovery. Plan screening for mood and thinking, rehabilitation, advice on work and driving, ' + (c.none ? 'and a clear answer about whether more imaging is needed.' : 'imaging of the treated aneurysm, and a watch for late hydrocephalus.'), 'aha'); };
  if (c.none) {
    add(did(s, 'cta') && g.site === 'none', 0, 'The CT angiogram shows no aneurysm', 'The blood sits in front of the brainstem and does not reach far into the Sylvian fissures or the ventricles. That pattern usually has no aneurysm behind it.', 'gong');
    add(did(s, 'dsa') && at(s, 'dsa') <= 1 ? true : null, 1, 'Catheter angiogram to be sure', 'An aneurysm at the back of the circulation can bleed in the same pattern, and a small one can hide on a CT angiogram. For blood in this place only, the guideline leaves open whether a CT angiogram alone is enough, so centers differ. With diffuse blood there is no such choice: do a catheter angiogram whatever the CT angiogram shows.', 'aha');
    add(null, 7, 'Is one clear catheter angiogram enough?', 'It depends on the blood. With a typical pattern in front of the brainstem and good images of every vessel, a second study rarely finds anything. One hospital found 2 small basilar aneurysms in 60 patients, which is an example and not a risk you can quote to everyone. With diffuse blood, repeat it, because pooled studies found an aneurysm in about 1 in 10. The pattern, the image quality and the team decide.', ['nes', 'sch']);
    add(!H.some(h => h.o.bp === 'high' || h.o.fluid === 'more'), 3, 'No pressure or volume treatment without ischemia', 'He never had a new deficit, so raising pressure or volume could only add risk. Delayed ischemia is rare after this kind of hemorrhage but it does happen. If it did, you would treat it as you would after an aneurysm.', 'aha');
    add(s.ord.txa || had(h => h.o.txa) ? false : null, 1, 'Tranexamic acid', 'Routine use did not improve outcome in the largest trial, even in patients with an aneurysm.', 'ultra'); negCT(); after(); return tidy(R);
  }
  add(g.site ? g.site === c.site && !g.miss : false, 0, `Find the aneurysm: ${c.an}`, !g.site ? 'You never read the CT angiogram.' : g.miss ? 'You needed help to find it. Scroll through the circle of Willis slowly and compare the two sides.' : 'You found it on the CT angiogram.', null, 1);
  if (c.anticoag) add(did(s, 'rev') && s.did.rev === 0 && (s.secAt == null || s.secAt >= s.did.rev), 0, 'Reverse apixaban at once', 'The drug feeds the bleeding and makes surgery dangerous. Stop it and reverse it as soon as the bleed is seen, as the subarachnoid hemorrhage guideline recommends. The last dose and kidney function tell you whether it still matters: she took hers this morning and her kidneys work. Do not wait for clotting tests or a drug level, and do not let a normal INR reassure you: it can be normal with apixaban on board. Reversal has not been tested in subarachnoid hemorrhage, so the details come from the 2026 guideline for bleeding inside the brain. It says starting within 60 minutes of arrival is reasonable, and that four-factor or activated prothrombin complex may be reasonable for a factor Xa inhibitor. That evidence is weak. Prothrombin complex can cause clots. Andexanet left the US market in December 2025.', ['aha', 'ich', 'cuk'], 1);
  add(H[0]?.o.bp === 'low' || s.secAt === 0 && H[0]?.o.bp !== 'high', 0, 'Control the blood pressure until the aneurysm is closed', 'Guidelines ask you to avoid severe hypertension, hypotension and swings. Above 180 to 200, bring it down gradually with a short-acting drug, and examine the patient while you do. Never let the mean pressure fall below 65, because too low starves the brain. No single number is proven. Under 160 is a common local goal and the one used here.', 'aha', 1);
  add(s.secAt != null && s.secBy !== 'late' && c.days[s.secAt] <= D0 + 1 && !s.bleeds, 1, 'Close the aneurysm within 24 hours', s.bleeds ? `It bled again ${bledOn(s)}. The risk is highest in the first day.` : 'The risk of rebleeding is highest in the first day. Guidelines recommend closing it as early as you can, preferably within 24 hours of the bleed. A hospital that treats few of these patients should transfer them to an experienced center at once.', 'aha', 1);
  if (s.sec) {
    if (c.clot) add(s.secBy === 'evac', 0, 'Clip and take the clot out in one operation', 'A large temporal clot with a falling level of alertness needs to come out. Coiling closes the aneurysm but leaves the clot.', 'aha', 1);
    else if (c.post) add(s.secBy === 'coil', 0, 'Coil a basilar tip aneurysm', 'For ruptured aneurysms at the back of the circulation, coiling is preferred over clipping.', 'aha');
    else add(s.secBy === 'coil' ? true : null, 0, s.secBy === 'coil' ? 'Coiling was the preferred choice' : 'Clipping was acceptable, coiling is preferred', c.good ? 'In a good-grade patient whose anterior aneurysm suits both, coiling gives better one-year outcomes. Clipping may be considered under age 40.' : 'When an anterior aneurysm suits both, most centers coil first, more so in a patient this ill. The best evidence for coiling comes from patients in good condition.', 'aha');
  }
  if (c.hydro) add(s.evdAt === 0, 0, 'Drain the ventricles at once', 'Enlarged ventricles and a low level of alertness mean acute hydrocephalus. Urgent drainage can turn a poor grade into a better one, and it should not wait for the aneurysm to be closed. Drain in a controlled way, keep the drain level with the ear canal, and check that it still drips when the patient changes.', 'aha', 1);
  if ((s.all || []).some(a => a[0] === 'evdlow')) add(s.secAt != null && !s.bleeds ? null : false, 0, 'Lowering the drain', 'A sudden drop in pressure around an open aneurysm may set off a rebleed. Drain slowly until it is closed.', null);
  if (c.stun) add(did(s, 'echo') ? true : null, 1, 'Look at the heart', 'A raised troponin after a severe hemorrhage often means a stunned heart. An echocardiogram tells you how much fluid and pressure it can take.', 'aha');
  const nimLate = H.some(h => h.d >= 1 + D0 && h.o.nim === 'none');
  const nimEver = had(h => h.o.nim !== 'none');
  add(!nimEver && s.dead && !nimLate ? null : !nimLate && nimEver, 0, 'Nimodipine from day one, for 21 days', !nimEver ? 'It was never started. It is the one drug shown to improve outcome.' : nimLate ? 'It was missing for part of the stay. It is the one drug shown to improve outcome.' : 'It is the one drug shown to improve outcome. It works by protecting the brain more than by opening large arteries.', 'aha');
  if (s.lowSeen) add(!s.lowLeft && !nimLate, 0, 'Pressure drops after nimodipine', 'Splitting the dose to 30 mg every 2 hours is common and off label. In a cohort of 175 patients it was not linked to worse outcome, which does not prove that it works as well. Supporting the pressure is the other choice. The guideline advises steady dosing even when the pressure drops, as long as standard treatment can manage it. A short pause may be needed if the pressure keeps swinging. Missed and reduced doses have been linked to more delayed ischemia, though that does not prove cause.', ['aha', 'mah', 'ditz']);
  add(!had(h => h.o.fluid !== 'eu'), 1, 'Match fluids to losses', 'Aim for normal volume. Extra volume does not prevent ischemia and harms the heart and lungs. Restriction dries out a brain that needs flow.', 'aha');
  if (s.na || c.naday && H.some(h => h.d >= c.naday)) add(did(s, 'salt') && !s.naBad, c.naday, 'Salt loss is not SIADH', 'Judge the volume first. SIADH is the more common cause of low sodium after a hemorrhage, and high urine sodium or a high urine output alone cannot tell the two apart. Salt loss is the answer here because more went out than in and the patient was dry before the sodium fell. Replace both salt and water. Fludrocortisone is reasonable, and it can lower potassium. SIADH, with a normal volume, is usually treated by restricting fluid, but in the weeks after a hemorrhage that risks ischemia. Use hypertonic saline instead if the sodium needs treatment.', ['aha', 'verb']);
  if (did(s, 'salt') && s.na) add(s.res.some(r => r.id === 'labs' && r.i > s.did.salt) ? true : null, c.naday, 'Repeat the sodium after you treat it', 'Check it every 4 to 6 hours while hypertonic saline runs, and watch the urine output. If the sodium has been low for more than two days or an unknown time, aim for a rise of 4 to 8 mmol/L a day. Do not pass 10 to 12 in 24 hours or 18 in 48 hours. At high risk, aim for 4 to 6 and do not pass 8 in any 24 hours. High risk means a sodium of 105 or less, low potassium, heavy drinking, poor nutrition or advanced liver disease. Faster correction can damage the brainstem. Seizures or coma from low sodium need a quick first rise of 4 to 6, which then counts as that day\'s rise. If it climbs too fast, stop the saline and get expert help. Guidelines differ a little on these numbers.', ['verb', 'nag', 'tan']);
  if (c.spasm && H.some(h => h.d >= 5)) {
    const w = s.res.some(r => ['tcd', 'cta', 'ctp', 'eeg'].includes(r.id) && c.days[r.i] >= 3 && c.days[r.i] <= c.spasm[0]);
    add(w, 5, 'Watch the arteries through the risk window', c.hidden ? 'This patient could not show you a new deficit. Doppler, CT angiogram, perfusion and EEG had to do it.' : 'Doppler, CT angiogram and perfusion help find narrowing before or as it causes trouble.', 'aha');
    if (s.dci) { const on = k => s.res.some(r => r.id === k && r.i === s.dciAt), n = on('ct') + on('labs');
      if (c.hidden) add(on('ctp') || on('eeg'), c.days[s.dciAt], 'Confirm low flow before treating it', 'Narrow arteries are not the same as ischemia. When the exam cannot tell you, look for delayed flow on perfusion or a falling EEG, and repeat the tests over days.', 'aha', 1);
      else add(n === 2 ? true : n ? null : false, c.days[s.dciAt], 'Look for other causes the same hour', 'A head CT and blood tests check for rebleeding, hydrocephalus and low sodium. Then think of seizures, infection, sedation and low oxygen. The research definition asks for a new focal deficit or a GCS drop of 2 points that lasts an hour. Do not wait out that hour before you act.', 'ver', 1);
      const t = H.find(h => h.d === c.days[s.dciAt])?.o.bp === 'high'; add(t ? true : s.iaAt === s.dciAt ? null : false, c.days[s.dciAt], 'Delayed ischemia: raise the blood pressure', (s.infarct ? 'It ended in an infarct. ' : '') + (!t && s.iaAt === s.dciAt ? 'You went straight to the catheter. Raising the pressure is usually tried first or at the same time. ' : '') + 'With normal volume, a closed aneurysm and other causes excluded, raising the pressure in steps may be reasonable. Most patients improve in observational studies, but the evidence is weak. The one trial stopped early at 41 patients and found no benefit, with too few patients to settle the question. No single target is proven: raise it until the deficit clears, and stop if the heart suffers.' + (c.stun ? ' This patient had a stunned heart, so repeat the echocardiogram first.' : ''), ['aha', 'him'], 1);
      const need = c.spasm[1] + boostEnd(s) >= 2 && !c.mild; if (need) add(s.iaAt != null && !s.infarct, c.days[s.dciAt], 'When pressure is not enough, open the arteries', 'With severe narrowing, drugs into the artery or a balloon may be reasonable. The evidence is weak for both. A balloon tends to last longer but reaches only the larger arteries and can tear one. The drugs can drop the blood pressure. When the deficit stays despite a raised pressure, decide within hours.', 'aha', 1); else if (s.iaAt != null) add(c.mild ? false : null, c.days[s.iaAt], 'Catheter treatment', c.mild ? 'The large arteries were barely narrow, so there was nothing to open.' : 'Raising the pressure would have been enough here. A catheter treatment carries its own risks.', 'aha');
      if (c.mild) add(null, c.days[s.dciAt], 'Ischemia without much narrowing', 'Normal Doppler velocities and nearly normal arteries do not rule out delayed ischemia. The exam and the perfusion scan carried the diagnosis here.', 'ver');
    } else add(!had(h => h.o.bp === 'high'), c.spasm[0], 'Narrow arteries without symptoms', 'High Doppler velocities alone are a reason to look harder, not to raise the pressure. Preventive treatment does not help and can cause harm.', 'aha');
    if (!s.dci && s.iaAt != null) add(false, c.days[s.iaAt], 'Catheter treatment without symptoms', 'There was no ischemia to reverse, only the risk of the procedure.', 'aha');
    add(null, D0 + 1, 'An option to know: a lumbar drain', 'In one trial, draining 5 mL of CSF an hour from the lower back once the aneurysm was closed cut poor outcomes from 45% to 33%. It suits patients whose CSF flows freely, not those with blocked ventricles or a clot with mass effect, unless a specialist judges it safe. It is not in this simulator because practice varies.', 'early'); }
  if (s.edema) add(false, 7, 'Pulmonary edema', 'It came from extra volume or a raised pressure without ischemia to treat.', 'aha');
  if (c.seize) add(had(h => h.o.aed === 'lev') && !had(h => h.o.aed === 'phe') ? true : had(h => h.o.aed === 'phe') ? false : null, 0, 'Seizure prevention', 'Not routine, but it may be reasonable here: a middle cerebral aneurysm with a clot in the temporal lobe. Avoid phenytoin, which is linked to worse outcome. A seizure at the time of the bleed is treated for up to 7 days. One that comes later may need longer treatment, guided by a specialist.', 'aha');
  else if (had(h => h.o.aed === 'phe')) add(false, 0, 'Avoid phenytoin', 'It is linked to more complications and worse thinking after recovery.', 'aha'); else if (H.filter(h => h.o.aed === 'lev').length > 4) add(null, 7, 'Levetiracetam', 'Without a seizure or a high-risk feature, it is not needed for the whole stay.', 'aha');
  if (H.some(h => h.d >= 5 + D0)) add(H.filter(h => h.d >= 3 + D0).every(h => h.o.vte !== 'none') && !had(h => h.o.vte === 'hep' && !h.sec), D0 + 1, 'Prevent clots in the legs', (s.dvt ? 'A clot formed in the left leg. ' : '') + 'Once the aneurysm is closed, give heparin, use leg compression, or both. Many units start compression on arrival. Do not give heparin while the aneurysm is open.', 'aha');
  if (c.vday && (s.vent || s.evd)) add(s.vent === 2 && !s.ventBad, c.vday, 'Fever with a drain: test the CSF', 'Fever and a new drop in alertness on day 9 of a drain is ventriculitis until the CSF says otherwise. Start antibiotics while you wait. A standard care bundle lowers the risk.', 'aha', 1);
  if (c.hydro && H.some(h => h.d >= 12)) add(!s.stuck && (c.wean ? !!s.weaned : s.shunt && s.clampFail), 12, c.wean ? 'Clamp test, then take the drain out' : 'Clamp test fails, so place a shunt', c.wean ? 'Fast and slow weaning lead to the same number of shunts. Fast weaning shortens the stay.' : 'Large ventricles that return each time the drain is clamped mean chronic hydrocephalus. A permanent shunt is recommended.', c.wean ? 'brown' : 'aha');
  if (c.hb && did(s, 'labs')) add(null, 5, `Hemoglobin ${c.hb}: transfuse or not`, 'Both are defensible. A liberal strategy, up to 10 g/dL, gave 34% poor outcomes and a restrictive one 38%. The difference was not significant, and no single trigger is proven. Weigh the heart, active ischemia and the rest of the patient.', 'sahara');
  for (const [k, h, p, r] of [['txa', 'Tranexamic acid', 'Routine use did not improve outcome: rebleeding was 10% with it and 14% without, and recovery was the same.', 'ultra'], ['statin', 'Statin', 'Routine use is not recommended. Trials showed no benefit.', 'ncs'], ['mg', 'IV magnesium', 'Routine use is not recommended. Trials showed no benefit.', 'ncs']]) if (had(x => x.o[k])) add(false, 0, h, p, r);
  if (c.days[0]) negCT(); after();
  return tidy(R);
}
const boostEnd = s => boost(s);
const tidy = R => R.filter(r => r.h).sort((a, b) => a.d - b.d);
