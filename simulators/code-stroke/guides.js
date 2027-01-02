/* What each guided run asks. One plan for each code: D holds the decisions in order, team is what the staff do for this patient without being asked. The advice repeats the review of the full code. No page code here.
   A decision: { k, ask, t, look, o, held, hold }. ask: it is due. An option: [button, right, what to learn, order, effect]. An order is [action, option]. Helpers that start with a small letter below build the parts that many codes share. */
import { has, bp, door, onset, span, band, rightDose } from './engine.js?v=20261230rev14';
const busy = (s, id) => s.run.some(r => r.id === id) || s.queue.some(r => r.id === id);
export const begun = (s, id) => busy(s, id) || has(s, id);
const She = s => /^Woman/.test(s.c.alert) ? 'She' : 'He', her = s => /^Woman/.test(s.c.alert) ? 'her' : 'him';
const under = s => Math.round(s.bp[0]) < 185 && Math.round(s.bp[1]) < 110;
export const seen = s => !!(s.reads.blood?.ok || has(s, 'ctrep'));
/* Effects. late: the team does it n minutes from now. */
const late = (id, n) => g => { g.wait[id] = g.s.t + n; };
const dose = mg => ['lytic', { drug: 'tnk', mg }];
const plan = n => g => { g.dose = { drug: 'tnk', mg: band(g.s.c.kg) }; g.wait.lytic = typeof n === 'number' ? g.s.t + n : n; };
const labs = s => has(s, 'labres');
const decline = g => { g.refuse = true; };
const why = s => { const { kg } = s.c, lo = Math.floor(kg / 10) * 10; return `That is the weight-band dose for ${lo} to ${lo + 9} kg. The exact dose, 0.25 mg/kg, is ${+rightDose('tnk', kg).toFixed(1)} mg, and both are accepted.`; };

/* ---------- decisions that many codes share ---------- */
const blood = (no, yes = 'There is none. Fresh blood is bright, brighter than gray matter. The radiologist looks at the scan with you, which takes 2 minutes.', after = 'The CT angiogram runs in the meantime.') => ({ k: 'blood', ask: s => has(s, 'ct'), t: () => 'The head CT is on the screen. Is there a hemorrhage?', look: 1, fixed: 1,
  o: s => { const b = !!s.c.blood; return [['No hemorrhage', !b, no], ['Yes, there is a hemorrhage', b, yes], ['I am not sure. Ask the radiologist to read it now', 1, `A good choice when you are not sure. It takes 2 minutes, against 6 for the routine report. ${after}`]]; } });
const CLEAN = 'Right. There is no bright blood in the brain or around it. Scroll through every slice before you say so.';
/* A: [button, what the engine calls it, what to learn]. The first one is right. */
const artery = (t, A) => ({ k: 'artery', ask: s => has(s, 'cta') && seen(s), t: () => t, look: 1, v: A.map(a => a[1]), o: () => A.map(([b, , w], i) => [b, !i, w]) });
const early = (right, w, wrong) => ({ k: 'asp', ask: seen, t: () => 'No hemorrhage. How much of the left middle cerebral artery territory is already dark? Give the ASPECTS.', look: 1, v: [right, '6 to 10', '0 to 2'], o: () => [['3 to 5', 1, w], ['6 to 10', 0, wrong], ['0 to 2', 0, w]] });
const PERF = 'Within 6 hours, CT and CT angiography are enough to decide. Perfusion only delays the call here.';
const fit = s => seen(s) && has(s, 'wt') && has(s, 'meds') && has(s, 'nihss') && has(s, 'glu');
const LAB = 'Nothing in the history suggests a bleeding problem, so the drug should not wait for the results. Only the glucose is needed before it.';

/* A hemorrhage after the thrombolytic, in any code. */
export const BLEED = { k: 'bleed', t: s => `${She(s)} has a severe headache, vomits and is much weaker. The pressure is ${bp(s)}. What now?`,
  o: s => [
    ['Treat it as a hemorrhage: CT, clotting and neurosurgery', 1, 'Assume a hemorrhage until the CT shows otherwise. The team repeats the CT, sends fibrinogen, gives cryoprecipitate, calls neurosurgery and lowers the pressure, all side by side. Tenecteplase is a single bolus, so there is no infusion to stop. Cryoprecipitate replaces the fibrinogen that it used up.', null, g => { g.wait.rescue = 0; }],
    s.c.evt ? ['Go on to thrombectomy', 0, 'A new headache and vomiting after a thrombolytic mean a hemorrhage until the CT shows otherwise. The interventionalist will not start. The rescue begins 3 minutes later.', null, late('rescue', 3)]
      : ['Give four-factor PCC and vitamin K', 0, 'These reverse warfarin. A thrombolytic breaks down fibrinogen, so the treatment is cryoprecipitate. The CT comes first or at the same time. The rescue begins 3 minutes later.', ['pcc'], late('rescue', 3)],
    [`Lower the pressure and watch ${her(s)}`, 0, 'Pressure control is one part of it. Without the CT and cryoprecipitate, the bleeding goes on. The rescue begins 10 minutes later.', ['nic', { goal: '135' }], late('rescue', 10)]],
  held: 'You held the order.' };
export const TONGUE = { k: 'tongue', t: () => 'The left half of her tongue and her lower lip are swelling, and her voice is muffled. What first?',
  o: () => [
    ['Call anesthesia for the airway, then give the drugs for swelling', 1, 'The swelling can close the airway within minutes. Not every patient needs a tube, but somebody who can place one has to be there. Methylprednisolone, diphenhydramine and famotidine are add-ons with weak evidence, because this swelling comes from bradykinin more than histamine. If it grows, add epinephrine 0.3 mg IM. Icatibant or C1 inhibitor are further options. Stop the ACE inhibitor.', null, g => { g.wait.air = g.wait.allergy = 0; }],
    ['Give the three drugs for swelling and watch her', 0, 'The drugs do not replace a person who can secure the airway, and they work poorly here, because the swelling comes from bradykinin more than histamine. Anesthesia is called 8 minutes later.', null, g => { g.wait.allergy = 0; g.wait.air = g.s.t + 8; }],
    ['Repeat the head CT to look for a hemorrhage', 0, 'Her strength and vision have not changed, and a hemorrhage does not make the tongue swell. This is a known reaction to a thrombolytic, more likely in people who take an ACE inhibitor. The airway cannot wait for a scan. The rescue begins 5 minutes later.', ['ct2'], g => { g.wait.air = g.wait.allergy = g.s.t + 5; }]] };

/* ---------- what the staff do ---------- */
/* The routine of most codes. Nothing leaves for the scanner before the first decision, unless the decision is about something else (free). */
const basic = (g, go, { free, cta = true } = {}) => { const { s } = g; if (!g.picks[0] && !free) return;
  for (const id of ['glu', 'iv', 'meds', 'nihss', 'base', 'risk', 'ct']) go(id); if (begun(s, 'ct')) { go('wt'); go('labs'); if (cta) go('cta'); } };
/* Off to the angiography suite, once the drug is in or ruled out. */
const suite = (g, go) => { const { s } = g; if (g.did('evt')) go('angio'); if (g.end() && has(s, 'angio') && s.t >= s.at.angio + 20 && (!g.dose || has(s, 'lytic') || s.t >= s.at.angio + 25) && !busy(s, 'lytic')) go('go'); };
const bed = (g, go, id = 'icu') => { const { s } = g; if (['icu', 'unit', 'obs'].some(k => begun(s, k))) return; if (g.end() && !(g.dose && !has(s, 'lytic')) && has(s, 'cta') && has(s, 'nihss') && !busy(s, 'lytic')) go(id); };
const CT = s => ['CT started', s.st.ct, 25], LYT = s => ['Thrombolytic given', s.lytic?.t, 60], PUNCT = s => ['Groin puncture', s.at.punct, 90];

export const PLANS = {
  pressure: { src: [0, 28], times: s => [CT(s), LYT(s), PUNCT(s)],
    team(g, go) {
      const { s } = g, first = g.did('first'); if (!first) return;
      for (const id of ['meds', 'base', 'nihss', 'ct']) go(id); if (begun(s, 'ct')) { go('wt'); go('labs'); go('cta'); }
      if (g.did('goal')) { go('prep'); if (g.did('artery') && g.did('evt') && !begun(s, 'nic')) go('nic', { goal: '175' }); }
      suite(g, go);
    },
    D: [
      { k: 'first', ask: s => has(s, 'lkw'), t: s => `Last well ${span(onset(s))} ago. The pressure is ${bp(s)}. What comes first?`, held: 'You held the order, and the team goes to CT.', hold: g => { delete g.wait.ct; },
        o: () => [
          ['Head CT now, with a pressure drug ready to start', 1, 'The CT decides everything that follows. Until then nobody knows if this is a hemorrhage or a blocked artery, and the two need different pressures. The team can take the history and weigh her on the way.', ['ct']],
          ['Bring the pressure down, then go to CT', 0, 'The right pressure depends on the CT. In the INTERACT4 trial, lowering it before the scan helped people with a hemorrhage and harmed people with ischemia. Have the drug ready, and start it once you have seen the scan.', ['nic', { goal: '175' }], g => { g.wait.ct = s => has(s, 'nic'); }],
          ['Finish the full exam and history, then go to CT', 0, 'This held up the scanner. The time last well and the glucose are enough to go. The rest can be done on the way, while other people work.', null, g => { g.wait.ct = s => has(s, 'nihss') && has(s, 'meds'); }]] },
      blood('Right. There is no bright blood in the brain or around it. Scroll through every slice before you say so. The pressure can be treated now, and the CT angiogram has started.'),
      { k: 'goal', ask: seen, t: s => `No hemorrhage. The pressure is ${bp(s)}${begun(s, 'nic') ? ' and the infusion is running' : ''}. What do you want?`, held: 'You held the order. The goal is now just under 180.', hold: g => { if (!begun(g.s, 'nic')) g.order('nic', { goal: '175' }); },
        o: s => [
          ['Systolic just under 180', 1, 'A thrombolytic needs less than 185/110 before the dose and less than 180/105 after it. This goal meets both and leaves enough pressure for the tissue beyond the blocked artery.', begun(s, 'nic') ? null : ['nic', { goal: '175' }]],
          ['Systolic of 130 to 140', 0, 'That goal is for a hemorrhage. Here an artery may be blocked, and the tissue beyond it depends on the pressure.', ['nic', { goal: '135' }]],
          begun(s, 'nic') ? null : ['Leave it alone below 220/120', 0, 'That fits a patient who will get neither a thrombolytic nor a thrombectomy. She may get both. The pressure is now the only thing that holds up the drug.', null]] },
      artery('The CT angiogram is on the screen. Which artery is blocked?', [
        ['Right middle cerebral artery, M1', 'MCA, M1', 'Right. It stops in the middle of the M1 segment, and little fills beyond it. That fits the exam: eyes to the right, left-sided paralysis and neglect.'],
        ['Right internal carotid artery', 'Internal carotid', 'The carotid is open up to the top. The block is just beyond it, in the middle of the M1 segment of the right middle cerebral artery. Follow each artery upward and compare the two sides.'],
        ['Basilar artery', 'Basilar', 'The basilar artery is open. The right middle cerebral artery stops in the middle of its M1 segment. The exam pointed there too: eyes to the right, left-sided paralysis and neglect.']]),
      { k: 'evt', ask: () => 1, t: () => 'M1 is blocked, the NIHSS is 20 and the ASPECTS is 6. What about thrombectomy?',
        o: () => [
          ['Call the thrombectomy team now', 1, 'She meets the strongest recommendation: M1, within 6 hours, NIHSS 6 or more, ASPECTS 3 to 10 and independent before. The suite needs 25 minutes, so every minute before the call is lost.', ['angio']],
          ['Give the thrombolytic first and call if she does not improve', 0, 'The guideline advises against waiting to see if the thrombolytic works. It rarely opens a large artery fast enough. The team is called 10 minutes late.', null, late('angio', 10)],
          ['Get CT perfusion first', 0, PERF, ['ctp'], g => { g.wait.angio = s => has(s, 'ctp'); }]] },
      { k: 'lytic', ask: s => has(s, 'nic') && under(s) && has(s, 'wt') && has(s, 'meds'), t: s => `The pressure is ${bp(s)}, low enough for the drug. She weighs ${s.c.kg} kg and takes no blood thinner. What do you order?`, held: 'You held the order. The pharmacist prepares 17.5 mg.', hold: g => plan(0)(g),
        o: s => [
          [`Tenecteplase ${band(s.c.kg)} mg`, 1, `${why(s)} A planned thrombectomy is no reason to skip it.`, dose(band(s.c.kg))],
          ['Tenecteplase 25 mg', 0, '25 mg is the maximum, for people of 90 kg or more. For her it is 0.40 mg/kg. The guideline does not recommend that dose, because it may cause more bleeding without a better recovery.', dose(25)],
          ['Wait for the platelets and INR from the lab', 0, 'Nothing in her history suggests a bleeding problem, so the drug should not wait for the results. Only the glucose is needed before it.', null, plan(labs)],
          ['No thrombolytic, go straight to thrombectomy', 0, 'When a person is eligible for both, the guideline recommends both. The drug can start to work while the suite gets ready.', null]] }] },

  doac: { src: [0, 13], glu: 1, times: s => [CT(s), PUNCT(s)], team(g, go) { basic(g, go, { free: 1 }); suite(g, go); },
    D: [
      { k: 'ask', ask: s => has(s, 'lkw'), t: s => `Last well ${span(onset(s))} ago. The nurse checks the glucose on the way to CT. Her husband has to move the car. What do you ask him before he goes?`,
        o: () => [
          ['Does she take a blood thinner, and when was the last dose?', 1, 'The answer can change the whole plan, and he may be the only one who knows it. Ask for the drug, the hour of the last dose and kidney disease.', ['meds']],
          ['What other illnesses does she have?', 0, 'Useful, but it can wait. The blood thinner and the hour of the last dose decide whether a thrombolytic is safe. He is back in 12 minutes, and only then do you learn about it.', ['risk'], late('meds', 12)],
          ['How did she manage at home before today?', 0, 'You need this for thrombectomy, but it can wait a few minutes. The blood thinner and the hour of the last dose decide whether a thrombolytic is safe. He is back in 12 minutes, and only then do you learn about it.', ['base'], late('meds', 12)]] },
      blood(CLEAN),
      artery('The CT angiogram is on the screen. Which artery is blocked?', [
        ['Left middle cerebral artery, M1', 'MCA, M1', 'Right. It stops in the middle of the M1 segment. That fits the weak right arm and the trouble with words.'],
        ['Left internal carotid artery', 'Internal carotid', 'The carotid is open. The block is just beyond it, in the middle of the M1 segment of the left middle cerebral artery.'],
        ['No artery is blocked', 'No blocked artery', 'The left middle cerebral artery stops in the middle of its M1 segment. Compare the two sides slice by slice.']]),
      { k: 'evt', ask: s => has(s, 'nihss'), t: s => `${has(s, 'meds') ? 'She took apixaban at 6:00 today. ' : ''}M1 is blocked, the NIHSS is 9 and the ASPECTS is 8. What about thrombectomy?`,
        o: s => [
          ['Call the thrombectomy team now', 1, 'A blood thinner does not rule out thrombectomy. She has the strongest recommendation, with or without a blood thinner: M1, within 6 hours, NIHSS 6 or more, ASPECTS 3 to 10 and independent before.', ['angio']],
          [has(s, 'meds') ? 'No, the bleeding risk on apixaban is too high' : 'Wait until you know if she takes a blood thinner', 0, 'A blood thinner is no reason to withhold thrombectomy. She has the strongest recommendation with or without one. The team is called 10 minutes late.', null, late('angio', 10)],
          ['Get CT perfusion first', 0, PERF, ['ctp'], g => { g.wait.angio = s => has(s, 'ctp'); }]] },
      { k: 'lytic', ask: s => has(s, 'wt') && has(s, 'meds'), t: s => `She is within 4.5 hours, and the last apixaban dose was ${span(s.c.arr + s.c.since + s.t - 360)} ago. What about a thrombolytic?`, held: 'You held the order. She goes to thrombectomy without it.', hold: g => { g.dose = null; g.wait = {}; },
        o: s => [
          ['No thrombolytic. Go straight to thrombectomy', 1, 'The guideline lists a direct oral anticoagulant within 48 hours as a relative contraindication, because its safety is unknown, and no trial has settled it. Her dose was hours ago, no drug level is available and the artery can be opened, so the answer is no.', null],
          ['Check the INR and give it if the INR is normal', 0, 'A normal INR does not rule out apixaban, because the INR does not measure it. It would not make the drug safe. She goes to thrombectomy without it.', ['inr']],
          [`Tenecteplase ${band(s.c.kg)} mg`, 0, 'She took apixaban a few hours ago. The guideline lists that as a relative contraindication, because the safety is unknown. The artery can be opened without the drug.', dose(band(s.c.kg))],
          ['Reverse the apixaban, then give tenecteplase', 0, 'Do not reverse the drug just to make a thrombolytic possible. Reversal can cause clots, and it delays the treatment that works for her.', ['pcc']]] }] },

  branch: { src: [0, 10, 11, 14], times: s => [CT(s), LYT(s)], team(g, go) { basic(g, go); if (seen(g.s)) go('prep'); bed(g, go); },
    D: [
      { k: 'first', ask: s => has(s, 'lkw'), t: s => `Last well ${span(onset(s))} ago. His family says he is confused. He calls a pen "the, the, writer". What do you do?`,
        o: () => [
          ['Treat it as aphasia from a stroke and go to CT', 1, 'He is alert, he tries to answer and the words come out wrong. That is aphasia. With a weak right hand and a sudden start, it is a stroke until proven otherwise.', ['ct']],
          ['Look for a cause of confusion first: urine, blood tests and medications', 0, 'A confused person loses attention. He is alert and frustrated, and only the words are wrong. That is aphasia, and it started suddenly. The CT starts 8 minutes later.', null, late('ct', 8)],
          ['Finish the full exam and history, then go to CT', 0, 'This held up the scanner. The time last well and the glucose are enough to go. The rest can be done on the way.', null, g => { g.wait.ct = s => has(s, 'nihss') && has(s, 'meds'); }]] },
      blood(CLEAN),
      artery('The CT angiogram is on the screen. Which artery is blocked?', [
        ['A branch of the left middle cerebral artery, M2', 'MCA, M2 branch', 'Right. The anterior M2 branch stops. It is easy to miss, because M1 and the larger posterior branch fill.'],
        ['Left middle cerebral artery, M1', 'MCA, M1', 'M1 is open. Follow it into its two branches. The larger posterior one fills, and the anterior one stops.'],
        ['No artery is blocked', 'No blocked artery', 'The anterior M2 branch of the left middle cerebral artery stops. It is easy to miss, because M1 and the larger posterior branch fill. Compare it with the right side.']]),
      { k: 'lytic', ask: fit, t: s => `The NIHSS is only 6, but he can hardly find a word. The pressure is ${bp(s)}, he weighs ${s.c.kg} kg and he takes no blood thinner. What do you order?`,
        o: s => [
          [`Tenecteplase ${band(s.c.kg)} mg`, 1, `Severe aphasia is disabling, so he should get it whatever the total score. ${why(s)}`, dose(band(s.c.kg))],
          ['No thrombolytic. The score is too low', 0, 'The guideline treats disabling deficits within 4.5 hours, whatever the total score. He can no longer hold a conversation or read. You change your mind, and the drug goes in 10 minutes late.', null, plan(10)],
          ['Wait for the platelets and INR from the lab', 0, LAB, null, plan(labs)]] },
      { k: 'evt', ask: () => 1, t: () => 'The blocked artery is the smaller of the two M2 branches. What about thrombectomy?',
        o: () => [
          ['No thrombectomy', 1, 'The guideline advises against it in a nondominant or codominant M2 branch. ESCAPE-MeVO and DISTAL found no gain in function. A newer trial in China, ORIENTAL-MeVO, did, with more hemorrhages. The guideline does not cite it. A dominant M2 near its origin is a different question, and thrombectomy can be reasonable there.', null],
          ['Call the thrombectomy team', 0, 'The interventionalist declines. The guideline advises against thrombectomy in the smaller M2 branch, because ESCAPE-MeVO and DISTAL found no gain in function. ORIENTAL-MeVO, a newer trial in China, did, but it has not changed the guideline. A dominant M2 near its origin is a different question.', ['angio'], decline],
          ['Get CT perfusion to decide', 0, 'The size of the area at risk does not change the answer. Thrombectomy in the smaller M2 branch brought no gain in function in ESCAPE-MeVO and DISTAL. It did in ORIENTAL-MeVO, a newer trial in China. The guideline advises against it.', ['ctp']]] }] },

  mild: { src: [0, 6, 7, 26, 27], glu: 1, times: s => [CT(s)],
    team(g, go) { basic(g, go); go('swal'); const p = g.did('drugs'); if (p && !g.s.lytic && !g.dose) go('dapt'); const b = g.did('bed'); if (b && (g.s.lytic || !begun(g.s, 'dapt') || has(g.s, 'dapt'))) bed(g, go, g.s.lytic ? 'icu' : 'unit'); },
    D: [
      { k: 'first', ask: s => has(s, 'lkw'), t: s => `It began ${span(onset(s))} ago. He walks, jokes and says it is nothing. What do you do?`,
        o: () => [
          ['Run the stroke code: glucose, IV access and CT now', 1, 'Mild symptoms can still be a stroke, and it can get worse. Until the CT and the exam are done, you do not know which treatment he needs. The time matters as much as in a severe stroke.', ['ct']],
          ['Call off the code and book an MRI for this week', 0, 'A sudden crooked smile and a numb hand are a stroke or a TIA until proven otherwise. The risk of a second stroke is highest in the first days, and treatment has to start today. The CT starts 10 minutes later.', null, late('ct', 10)],
          ['Watch him for an hour and scan if it gets worse', 0, 'Waiting uses up the time in which treatment works. Scan first, then decide how much treatment he needs. You change your mind, and the CT starts 10 minutes later.', null, late('ct', 10)]] },
      blood(CLEAN),
      artery('The CT angiogram is on the screen. Which artery is blocked?', [
        ['No artery is blocked', 'No blocked artery', 'Right. The large arteries are open. That does not rule out a stroke. The patient whose scan this is had a small infarct on MRI.'],
        ['Left middle cerebral artery, M1', 'MCA, M1', 'Both middle cerebral arteries fill to their branches. The large arteries are open. That does not rule out a stroke from a small artery.'],
        ['Left internal carotid artery', 'Internal carotid', 'Both carotids fill all the way up. The large arteries are open. That does not rule out a stroke from a small artery.']]),
      { k: 'lytic', ask: s => fit(s) && has(s, 'base'), t: () => 'The NIHSS is 2, for the face and the touch. He writes, buttons his shirt and says he could play the piano today. He is within 4.5 hours. What about a thrombolytic?',
        o: s => [
          ['No thrombolytic', 1, 'His deficits do not disable him, and then the guideline advises against it. In PRISMS, alteplase was no better than aspirin in people like him and caused more bleeding. Ask what the person can no longer do, compared with their own usual day.', null],
          [`Tenecteplase ${band(s.c.kg)} mg`, 0, 'He can do everything he did yesterday, so the deficits do not disable him. The guideline advises against a thrombolytic here. In PRISMS, alteplase was no better than aspirin in people like him and caused more bleeding.', dose(band(s.c.kg))]] },
      { k: 'drugs', ask: (s, g) => has(s, 'swal') && (!g.dose || has(s, 'lytic')), t: s => s.lytic ? 'He has had tenecteplase. When can he have an antiplatelet drug?' : 'He passed the swallow screen. He takes no antiplatelet drug. What do you start?', held: 'You held the order. The drugs wait for the scan at 24 hours.',
        o: s => s.lytic ? [
          ['After the scan at 24 hours shows no hemorrhage', 1, 'After a thrombolytic, antiplatelet drugs usually wait for the CT or MRI at 24 hours. Without the thrombolytic he could have had both drugs today.', null],
          ['Aspirin and clopidogrel now', 0, 'Together with a thrombolytic, these drugs raise the risk of a hemorrhage. They usually wait for the CT or MRI at 24 hours.', ['dapt']]] : [
          ['Aspirin and clopidogrel now, and one of them alone after 21 days', 1, 'For a minor stroke that was not caused by a clot from the heart, both drugs in the first weeks prevent more strokes than aspirin alone. In POINT, major ischemic events fell from 6.5% to 5.0% and major bleeding rose from 0.4% to 0.9%. Up to 90 days is for a large brain artery narrowed by 70 to 99%.', ['dapt']],
          ['Aspirin alone', 0, 'Two drugs prevent more strokes in the first weeks. In POINT, major ischemic events fell from 6.5% to 5.0% with clopidogrel added, and major bleeding rose from 0.4% to 0.9%. The team gives both.', null],
          ['Aspirin and clopidogrel for a year', 0, 'The right drugs for too long. Most of the gain comes in the first weeks, and the bleeding risk goes on. For most people, stop one after 21 days. Up to 90 days is for a large brain artery narrowed by 70 to 99%.', ['dapt']]] },
      { k: 'bed', ask: () => 1, t: () => 'He asks if he can go home now. Where does he go?',
        o: s => [
          s.lytic ? ['A monitored bed', 1, 'After a thrombolytic he needs checks every 15 minutes for 2 hours. He also needs heart rhythm monitoring and a search for the cause.', null] : ['A stroke unit bed', 1, 'He needs heart rhythm monitoring, a search for the cause and somebody who notices if he gets worse. The risk of a second stroke is highest in the first days.', null],
          ['Home, with a clinic visit next week', 0, `The risk of a second stroke is highest in the first days. He needs heart rhythm monitoring, a search for the cause and somebody who notices if he gets worse. He goes to ${s.lytic ? 'a monitored bed' : 'the stroke unit'}.`, null],
          ['Home once he has felt well for four hours', 0, `Feeling well does not lower the risk of a second stroke, which is highest in the first days. He goes to ${s.lytic ? 'a monitored bed' : 'the stroke unit'}, for heart rhythm monitoring and a search for the cause.`, null]] }] },

  walk: { src: [0, 6], glu: 1, times: s => [CT(s), LYT(s)], team(g, go) { basic(g, go); if (seen(g.s)) go('prep'); bed(g, go); },
    D: [
      { k: 'first', ask: s => has(s, 'lkw'), t: s => `Last well ${span(onset(s))} ago. His right leg gave way and he fell. He did not hit his head. He talks normally. What do you do?`,
        o: () => [
          ['CT now, while the nurse checks the glucose', 1, 'Sudden weakness of one leg can be a stroke, even when the speech, face and arms are normal. The glucose takes a minute and can be done on the way.', ['ct']],
          ['X-ray the hip and leg first', 0, 'He fell because the leg gave way, so the weakness came first. The brain is the urgent question. The CT starts 8 minutes later.', null, late('ct', 8)],
          ['Call off the code. One weak leg is not enough', 0, 'It is enough. The part of the brain that moves the leg can be hit alone, and he cannot walk. The CT starts 8 minutes later.', null, late('ct', 8)]] },
      blood(CLEAN),
      { k: 'ask', ask: s => has(s, 'nihss'), t: () => 'No hemorrhage. The NIHSS is 2, all from the right leg. What do you need to know before you decide on a thrombolytic?',
        o: () => [
          ['What he can no longer do, compared with this morning', 1, 'The function decides, not the number. Ask about walking, eating, washing, dressing and using the toilet. He lives alone on the third floor and walks everywhere. Now he cannot take a step.', null],
          ['Nothing more. A score of 2 is a mild stroke', 0, 'The score is low because the scale gives few points for one leg. Ask what he can no longer do. He lives alone on the third floor and walks everywhere. Now he cannot take a step.', null],
          ['If an MRI shows the stroke', 0, 'An MRI takes time, and the decision does not need it. Ask what he can no longer do. He lives alone on the third floor and walks everywhere. Now he cannot take a step.', null]] },
      artery('The CT angiogram is on the screen. Which artery is blocked?', [
        ['No artery is blocked', 'No blocked artery', 'Right. The large arteries are open. The stroke can come from an artery too small to see here.'],
        ['Left middle cerebral artery, M1', 'MCA, M1', 'Both middle cerebral arteries fill to their branches. The large arteries are open. The stroke can come from an artery too small to see here.'],
        ['Basilar artery', 'Basilar', 'The basilar artery is open to its tip. No large artery is blocked. The stroke can come from an artery too small to see here.']]),
      { k: 'lytic', ask: fit, t: s => `He cannot walk, and no large artery is blocked. The glucose is ${s.c.glu}, the pressure is ${bp(s)} and he weighs ${s.c.kg} kg. He takes aspirin. What do you order?`,
        o: s => [
          [`Tenecteplase ${band(s.c.kg)} mg`, 1, `A deficit that keeps him from walking is disabling, even with a score of 2. The drug does not depend on seeing a blocked artery, and his aspirin is no reason to hold it. ${why(s)}`, dose(band(s.c.kg))],
          ['Aspirin and clopidogrel, as for a minor stroke', 0, 'That is for minor strokes that do not disable. He cannot walk, so he should get a thrombolytic. You change your mind, and the drug goes in 10 minutes late.', null, plan(10)],
          ['No thrombolytic, because no artery is blocked', 0, 'The drug does not depend on seeing a blocked artery. Small arteries do not show on a CT angiogram. You change your mind, and the drug goes in 10 minutes late.', null, plan(10)]] },
      { k: 'after', ask: s => has(s, 'lytic'), t: s => `The drug is in. The pressure is ${bp(s)}. What are your orders for the next 24 hours?`, held: 'You held the order. He goes to a monitored bed.',
        o: () => [
          ['Monitored bed, pressure below 180/105, no aspirin until the 24-hour scan', 1, 'Check every 15 minutes for 2 hours, every 30 minutes for 6 hours, then every hour until 24 hours. Repeat the CT or MRI at 24 hours, before any antiplatelet drug.', null],
          ['Stroke unit bed, and his usual aspirin tonight', 0, 'He needs checks every 15 minutes for the first 2 hours. Aspirin waits for the CT or MRI at 24 hours, because it can add to the bleeding risk.', ['unit']],
          ['Monitored bed, with the systolic kept under 140', 0, 'The limit is 180/105. A systolic under 140 did not help after thrombolysis, so there is no need to push it down.', null]] }] },

  wake: { src: [0, 9, 12, 20], times: s => [CT(s), PUNCT(s)], team(g, go) { basic(g, go, { free: 1 }); suite(g, go); },
    D: [
      { k: 'time', ask: s => has(s, 'lkw'), t: () => 'The team is going to CT. His wife found him at 6:50. They said good night at 23:15. Which time do you count from?',
        o: s => [
          ['23:15, when he was last well', 1, `When someone wakes with symptoms, the clock starts when they were last seen well. That is ${span(onset(s))} ago.`, null],
          ['6:50, when she found him', 0, `Nobody knows what happened during the night. The clock starts when he was last seen well, at 23:15. That is ${span(onset(s))} ago, not one hour.`, null],
          ['3:00, about the middle of his sleep', 0, `The middle of sleep is used only for a thrombolytic chosen by perfusion. Everything else counts from when he was last seen well, at 23:15. That is ${span(onset(s))} ago.`, null]] },
      blood(CLEAN),
      early('3 to 5', 'Five regions are dark on the left: lentiform nucleus, insula, M2, M5 and M6. That makes an ASPECTS of 5.', 'More is dark than that. Five regions have changed on the left: lentiform nucleus, insula, M2, M5 and M6. That makes an ASPECTS of 5.'),
      artery('The CT angiogram is on the screen. Which artery is blocked?', [
        ['Left internal carotid artery', 'Internal carotid', 'Right. The left carotid stops at its end, and the left middle cerebral artery does not fill.'],
        ['A branch of the left middle cerebral artery, M2', 'MCA, M2 branch', 'The block is earlier. The left carotid stops at its end, so the whole left middle cerebral artery does not fill.'],
        ['Basilar artery', 'Basilar', 'The basilar artery is open. The left carotid stops at its end, and the left middle cerebral artery does not fill.']]),
      { k: 'evt', ask: s => has(s, 'nihss') && has(s, 'base'), t: s => `The left carotid is blocked. The ASPECTS is 5, he is 59, and it has been ${span(onset(s))} since he was last well. What about thrombectomy?`,
        o: () => [
          ['Call the thrombectomy team now', 1, 'Since 2026 this has the strongest recommendation: carotid or M1, 6 to 24 hours, ASPECTS 3 to 5, age under 80, NIHSS 6 or more, independent before and no significant mass effect. The CT and the CT angiogram are enough to choose him.', ['angio']],
          ['No, it is too late', 0, 'Thrombectomy can help up to 24 hours from last well. He meets the strongest recommendation for 6 to 24 hours. The team is called 10 minutes late.', null, late('angio', 10)],
          ['No, too much of the brain is already dark', 0, 'Trials of large strokes changed that. With an ASPECTS of 3 to 5, thrombectomy still improves recovery. The team is called 10 minutes late.', null, late('angio', 10)],
          ['Get CT perfusion first, then decide', 0, 'The CT and the CT angiogram are enough to choose him. Perfusion is optional and should not add delay. Call first, and scan while the team comes in.', ['ctp'], g => { g.wait.angio = s => has(s, 'ctp'); }]] },
      { k: 'lytic', ask: s => has(s, 'wt') && has(s, 'meds'), t: () => 'The team is on the way. What about a thrombolytic while the suite gets ready?', held: 'You held the order. He goes to thrombectomy without it.', hold: g => { g.dose = null; },
        o: s => [
          ['No thrombolytic', 1, 'More than 4.5 hours have passed. After waking there are two later routes, by MRI or by perfusion. The guideline limits the perfusion route to people who cannot have thrombectomy. He can, so nothing should delay it.', null],
          [`Tenecteplase ${band(s.c.kg)} mg`, 0, 'It has been far more than 4.5 hours since he was last well, and a wide area is already dark. The later routes need an MRI, or perfusion in people who cannot have thrombectomy.', dose(band(s.c.kg))],
          ['MRI first, to see if he is still in time for it', 0, 'That is a real route after waking: a lesion on DWI that FLAIR does not clearly show yet. Here it would delay thrombectomy, which matters more. He goes to the suite 10 minutes late.', null, g => { g.wait.go = g.s.at.angio == null ? g.s.t + 30 : g.s.at.angio + 30; }]] }] },

  late: { src: [0, 19, 25, 11], times: s => [CT(s)], team(g, go) { basic(g, go, { free: 1 }); if (g.did('next')) { go('ctp'); go('prep'); } bed(g, go, g.dose ? 'icu' : 'unit'); },
    D: [
      { k: 'time', ask: s => has(s, 'lkw'), t: () => 'The team is going to CT. He went to sleep well at 23:00 and woke at 6:30 with jumbled speech. How do you count the time?',
        o: s => [
          ['From 23:00, when he was last well', 1, `He was last well ${span(onset(s))} ago, so the standard window has closed. From 4.5 to 24 hours, the tissue decides: a thrombolytic can still be considered if perfusion shows tissue to save. The guideline supports this for up to 9 hours from the middle of sleep, which for him is 11:45. Newer trials went to 24 hours.`, null],
          ['From 6:30, when he woke', 0, `Nobody knows when it began. Count from when he was last well, at 23:00. That is ${span(onset(s))} ago. From 4.5 to 24 hours, the tissue decides: a thrombolytic can still be considered if perfusion shows tissue to save.`, null],
          ['The time is unknown, so he cannot be treated', 0, 'An unknown start is not the end of it. Count from when he was last well, at 23:00. From 4.5 to 24 hours, the tissue decides: a thrombolytic can still be considered if perfusion shows tissue to save.', null]] },
      blood(CLEAN),
      artery('The CT angiogram is on the screen. Which artery is blocked?', [
        ['A branch of the left middle cerebral artery, M2', 'MCA, M2 branch', 'Right. The anterior M2 branch stops. The larger posterior branch and M1 are open.'],
        ['Left middle cerebral artery, M1', 'MCA, M1', 'M1 is open. Follow it into its two branches. The larger posterior one fills, and the anterior one stops.'],
        ['No artery is blocked', 'No blocked artery', 'The anterior M2 branch of the left middle cerebral artery stops. It is easy to miss, because M1 and the larger posterior branch fill.']]),
      { k: 'next', ask: s => has(s, 'nihss'), t: s => `It has been ${span(onset(s))} since he was last well. The blocked artery is the smaller M2 branch. What next?`,
        o: () => [
          ['CT perfusion, to look for tissue to save', 1, 'This is where perfusion changes the plan. He is past 4.5 hours and has no target for thrombectomy. If perfusion shows tissue to save, a thrombolytic is still possible. MRI is the other route.', ['ctp']],
          ['Call the thrombectomy team', 0, 'The interventionalist declines. The guideline advises against thrombectomy in the smaller M2 branch, because trials found no gain in function. Perfusion can still open a later window for a thrombolytic, so the team does it next.', ['angio'], decline],
          ['It is too late for both. Aspirin and a bed', 0, 'It is too early to give up. Perfusion can still open a later window for a thrombolytic. You change your mind, and the scan starts 5 minutes later.', null, late('ctp', 5)]] },
      { k: 'perf', ask: s => has(s, 'ctp'), t: s => `Perfusion: core ${s.c.perf[0]} mL, delayed flow ${s.c.perf[1]} mL. Is there enough tissue to save?`,
        o: () => [
          ['Yes', 1, 'The delayed area is about four times the core, and 16 mL can be saved. EXTEND asked for a ratio above 1.2, more than 10 mL of mismatch and a core under 70 mL.', null],
          ['No, the area is too small', 0, 'It is small and still large enough. EXTEND asked for a ratio above 1.2, more than 10 mL of mismatch and a core under 70 mL. His ratio is about 4, with 16 mL to save.', null],
          ['No, there is already a core', 0, 'A small core does not rule him out. EXTEND accepted a core under 70 mL, with a ratio above 1.2 and more than 10 mL of mismatch. His ratio is about 4, with 16 mL to save.', null]] },
      { k: 'lytic', ask: s => fit(s) && has(s, 'risk'), t: s => `He has severe aphasia. The pressure is ${bp(s)}, the glucose is ${s.c.glu}, he weighs ${s.c.kg} kg and nothing in the history rules out the drug. What do you do?`, held: 'You held the order. The pharmacist prepares 22.5 mg.', hold: g => plan(0)(g),
        o: s => [
          [`Explain the risk to the family and give tenecteplase ${band(s.c.kg)} mg`, 1, `The guideline supports it (Class 2a). In EXTEND, 35% had an excellent recovery with alteplase and 30% with placebo, and symptomatic hemorrhage was 6% against 1%. The family should hear both numbers. The guideline does not limit this window to one drug, and OPTION later showed a benefit of tenecteplase up to 24 hours. ${why(s)}`, dose(band(s.c.kg))],
          ['Tenecteplase 25 mg', 0, 'The later window changes the clock, not the dose. 25 mg is the maximum, for people of 90 kg or more. For him it is too much, and too much raises the risk of a hemorrhage.', dose(25)],
          ['No thrombolytic. The bleeding risk is too high', 0, 'The risk is real: symptomatic hemorrhage was 6% against 1% in EXTEND. An excellent recovery was also more common, 35% against 30%. His aphasia is severe, and the guideline supports the drug here (Class 2a). The family should hear both numbers.', null]] }] },

  tongue: { src: [0, 11, 15], glu: 1, times: s => [CT(s), LYT(s)], team(g, go) { basic(g, go); if (seen(g.s)) go('prep'); bed(g, go); },
    D: [
      { k: 'first', ask: s => has(s, 'lkw'), t: s => `Last well ${span(onset(s))} ago. She drove into a parked car on her left and keeps bumping into the rail on her left. She has no injury. What do you do?`,
        o: () => [
          ['CT now, while the nurse checks the glucose', 1, 'Sudden loss of vision on one side with numbness on the same side is a stroke until proven otherwise. The crash was the result, not the cause.', ['ct']],
          ['Complete the trauma workup first', 0, 'The crash was slow and she has no injury. Ask why she crashed: she did not see the left side. The CT starts 8 minutes later.', null, late('ct', 8)],
          ['Send her for an eye exam', 0, 'She lost the left half of vision in both eyes. That comes from the brain behind the eyes, on the right. The CT starts 8 minutes later.', null, late('ct', 8)]] },
      blood(CLEAN),
      { k: 'old', ask: s => has(s, 'risk'), t: () => 'No hemorrhage. The CT shows an old infarct on the right, from her stroke four years ago. Does it rule out a thrombolytic?',
        o: () => [
          ['No', 1, 'A stroke four years ago does not count against treatment. One within three months would call for caution.', null],
          ['Yes, a previous stroke rules it out', 0, 'Only a recent one matters. A stroke within three months would call for caution. Hers was four years ago.', null],
          ['Yes, a dark area on the CT rules it out', 0, 'A wide new dark area would. This one is old, so it does not count. The report says that nothing new has changed, with an ASPECTS of 10.', null]] },
      artery('The CT angiogram is on the screen. Which artery is blocked?', [
        ['Right posterior cerebral artery', 'Posterior cerebral', 'Right. It stops in the P2 segment, as it curves around the brainstem. That fits the loss of vision on the left.'],
        ['Right middle cerebral artery, M1', 'MCA, M1', 'M1 is open. The right posterior cerebral artery stops in its P2 segment, as it curves around the brainstem. Loss of half of the vision in both eyes with little weakness points there.'],
        ['Basilar artery', 'Basilar', 'The basilar artery is open. The right posterior cerebral artery stops further on, in its P2 segment, as it curves around the brainstem.']]),
      { k: 'lytic', ask: fit, t: s => `She has lost the left half of her vision and has slight weakness. The pressure is ${bp(s)}, she weighs ${s.c.kg} kg and takes aspirin and lisinopril. What do you order?`,
        o: s => [
          [`Tenecteplase ${band(s.c.kg)} mg`, 1, `Losing half of her vision stops her from driving and reading, so it is disabling. ${why(s)} Because she takes an ACE inhibitor, watch her tongue and lips after the dose.`, dose(band(s.c.kg))],
          ['Thrombectomy without a thrombolytic', 0, 'The interventionalist declines. The guideline advises against thrombectomy in the posterior cerebral artery. DISTAL included P1 to P3 and found no gain. ORIENTAL-MeVO, a newer trial of medium-size arteries, did find one. The drug goes in 5 minutes late.', ['angio'], g => { decline(g); plan(5)(g); }],
          ['No thrombolytic. She can still walk and talk', 0, 'Losing half of her vision stops her from driving and reading. That is disabling, so she should get the drug. You change your mind, and it goes in 10 minutes late.', null, plan(10)]] }] },

  core: { src: [0, 9], times: s => [CT(s), PUNCT(s)], team(g, go) { basic(g, go, { free: 1 }); suite(g, go); },
    D: [
      { k: 'time', ask: s => has(s, 'lkw'), t: () => 'The team is going to CT. A colleague found her at 13:05. She last answered a call at 8:30. Can she have a thrombolytic in the standard window?',
        o: s => [
          ['No, count from 8:30', 1, `She was last known to be well at 8:30, ${span(onset(s))} ago. The standard window is 4.5 hours. Thrombectomy is still possible.`, null],
          ['Yes, count from 13:05', 0, `That is when she was found. Count from when she was last known to be well, at 8:30. That is ${span(onset(s))} ago, past the 4.5 hours of the standard window. Thrombectomy is still possible.`, null],
          ['Yes, count from halfway between the two', 0, `Nobody knows when it began, so the safe rule is to count from when she was last known to be well, at 8:30. That is ${span(onset(s))} ago, past 4.5 hours. Thrombectomy is still possible.`, null]] },
      blood(CLEAN),
      early('3 to 5', 'Six regions are dark on the left: caudate, lentiform nucleus, insula, M2, M5 and M6. That makes an ASPECTS of 4.', 'More is dark than that. Six regions have changed on the left: caudate, lentiform nucleus, insula, M2, M5 and M6. That makes an ASPECTS of 4.'),
      artery('The CT angiogram is on the screen. Which artery is blocked?', [
        ['Left internal carotid artery', 'Internal carotid', 'Right. The left carotid stops near its end. Some branches beyond it fill from collaterals.'],
        ['No artery is blocked', 'No blocked artery', 'The left carotid stops near its end. Some branches beyond it fill from collaterals, which can hide the block. Follow each carotid upward and compare the two sides.'],
        ['Basilar artery', 'Basilar', 'The basilar artery is open. The left carotid stops near its end. Speech loss and right-sided paralysis pointed to the left front of the brain too.']]),
      { k: 'evt', ask: s => has(s, 'nihss') && has(s, 'base'), t: s => `The left carotid is blocked. The ASPECTS is 4, and it has been ${span(onset(s))} since she was last well. What about thrombectomy?`,
        o: () => [
          ['Call the thrombectomy team now', 1, 'She has the strongest recommendation: carotid, within 6 hours, ASPECTS 3 to 10, NIHSS 6 or more and independent before. A few years ago this CT would have ended the discussion. Trials of large strokes changed that.', ['angio']],
          ['No, the damaged area is too large', 0, 'Trials of large strokes changed that. In SELECT2, 20% were independent at 90 days after thrombectomy and 7% without it. The team is called 10 minutes late.', null, late('angio', 10)],
          ['Get CT perfusion to see what can be saved', 0, PERF, ['ctp'], g => { g.wait.angio = s => has(s, 'ctp'); }]] },
      { k: 'family', ask: () => 1, t: () => 'Her family asks if the procedure will make her well again. What do you tell them?',
        o: () => [
          ['It raises her chance of living independently, but many still have a serious disability', 1, 'That is honest and gives them the reason to go ahead. In SELECT2, 20% were independent at 90 days after thrombectomy and 7% without it.', null],
          ['Most people recover fully when the artery is opened', 0, 'Not with a stroke this large. In SELECT2, 20% were independent at 90 days after thrombectomy and 7% without it. They should hear that the chance is better, and that many still have a serious disability.', null],
          ['It will save her life but not her function', 0, 'It improves function. In SELECT2, 20% were independent at 90 days after thrombectomy and 7% without it. They should hear that the chance is better, and that many still have a serious disability.', null]] }] },

  basilar: { src: [0, 17, 18], times: s => [CT(s), LYT(s), PUNCT(s)], rest: 'weight, blood tests, history and the NIHSS',
    team(g, go) { const { s } = g; basic(g, go, { cta: !!g.did('next') }); if (has(s, 'ct') && !has(s, 'ctrep')) go('rad'); if (seen(s)) go('prep'); if (g.did('air')) go('air'); suite(g, go); },
    D: [
      { k: 'first', ask: s => has(s, 'lkw'), t: s => `Last well ${span(onset(s))} ago. He was dizzy, vomited and is now hard to wake. He had one beer, and the medics suspect intoxication. What do you do?`,
        o: () => [
          ['Treat it as a stroke and go to CT', 1, 'Alcohol does not make the eyes point in different directions or one side weak. Dizziness and vomiting followed by drowsiness point to the back of the brain. Watch the airway on the way.', ['ct']],
          ['Wait for the alcohol level', 0, 'One beer does not explain eyes that point in different directions and a weak right side. The level takes time and would not rule out a stroke. The CT starts 10 minutes later.', null, late('ct', 10)],
          ['Give a drug for the dizziness and check again in 15 minutes', 0, 'Dizziness from the inner ear does not make a person drowsy or weak on one side. A sedating drug would also hide the change that matters. The CT starts 10 minutes later.', null, late('ct', 10)]] },
      { k: 'next', ask: s => has(s, 'ctrep'), t: () => 'The radiologist reads the head CT: no hemorrhage and no clear change in the back of the brain. What next?',
        o: () => [
          ['CT angiogram now', 1, 'A plain CT often misses a stroke in the back of the brain. When the exam fits, look at the arteries.', ['cta']],
          ['A normal CT rules out a stroke. Look for another cause', 0, 'It does not. A plain CT often misses a stroke in the back of the brain. When the exam fits, look at the arteries. The CT angiogram starts 8 minutes later.', null, late('cta', 8)],
          ['MRI, because it shows the back of the brain better', 0, 'It does, but it takes longer, and he is hard to wake. A CT angiogram takes 3 minutes while he is still in the scanner, and it shows if there is an artery to open. You change your mind, and it starts 5 minutes later.', null, late('cta', 5)]] },
      artery('The CT angiogram is on the screen. Which artery is blocked?', [
        ['Basilar artery', 'Basilar', 'Right. Follow the basilar artery up. It stops at its tip, and the left posterior cerebral artery is missing.'],
        ['No artery is blocked', 'No blocked artery', 'Follow the basilar artery up in front of the brainstem. It stops at its tip, and the left posterior cerebral artery is missing.'],
        ['Left middle cerebral artery, M1', 'MCA, M1', 'Both middle cerebral arteries are open. Follow the basilar artery up in front of the brainstem. It stops at its tip, and the left posterior cerebral artery is missing.']]),
      { k: 'evt', ask: s => has(s, 'nihss') && has(s, 'base'), t: s => `The basilar artery is blocked and the NIHSS is ${s.c.nihss.reduce((a, b) => a + b)}. What about thrombectomy?`,
        o: () => [
          ['Call the thrombectomy team now', 1, 'He has the strongest recommendation: basilar occlusion, within 24 hours, NIHSS 10 or more, posterior ASPECTS 6 or more and independent before. The evidence is weaker for NIHSS 6 to 9, but a low score does not make a basilar block mild.', ['angio']],
          ['Give the thrombolytic first and call if he does not improve', 0, 'The guideline advises against waiting to see if the thrombolytic works. He can stop breathing in the meantime. The team is called 10 minutes late.', null, late('angio', 10)],
          ['No, thrombectomy is for the front of the brain', 0, 'Two trials, ATTENTION and BAOCHE, showed that it helps in the basilar artery too. The guideline now gives it the strongest recommendation from NIHSS 10. The team is called 10 minutes late.', null, late('angio', 10)]] },
      { k: 'lytic', ask: fit, t: s => `It has been ${span(onset(s))} since he was last well. The pressure is ${bp(s)}, he weighs ${s.c.kg} kg and takes no blood thinner. What do you order?`,
        o: s => [
          [`Tenecteplase ${band(s.c.kg)} mg`, 1, `The 4.5-hour window is the same for the back of the brain, and a planned thrombectomy is no reason to skip it. ${why(s)}`, dose(band(s.c.kg))],
          ['No thrombolytic. He is going to thrombectomy', 0, 'When a person is eligible for both, the guideline recommends both. The drug can start to work while the suite gets ready.', null],
          ['Wait for the platelets and INR from the lab', 0, LAB, null, plan(labs)]] },
      { k: 'air', ask: () => 1, t: () => 'The suite will be ready soon. He is getting sleepier. What do you do while you wait?',
        o: () => [
          ['Ask anesthesia to come and watch the airway', 1, 'The basilar artery feeds the parts of the brainstem that keep a person awake and breathing. He can lose his airway within minutes, so somebody who can secure it should stay with him.', ['air']],
          ['Let him rest and check him again in the suite', 0, 'He is not resting. The sleepiness is part of the stroke. This artery feeds the parts of the brainstem that keep a person awake and breathing. Anesthesia is called 5 minutes later.', null, late('air', 5)],
          ['Give naloxone in case he took something', 0, 'Nothing in the story or the exam suggests an opioid, and the blocked artery explains the sleepiness. He needs somebody who can secure his airway. Anesthesia is called 3 minutes later.', null, late('air', 3)]] }] },

  sugar: { src: [0], glu: 1, bed: 1, times: s => [['Glucose checked', s.at.glu, 5], ['Dextrose given', s.at.d50, 10]], rest: 'IV access, history, weight and the first exam',
    team(g, go) { const { s } = g; if (!g.did('first')) return; for (const id of ['iv', 'glu', 'nihss', 'meds', 'base', 'wt']) go(id); if (g.did('dex')) go('d50'); if (g.did('again') && s.sweet) g.recheck(); if (g.did('bed') && !(g.dose && !has(s, 'lytic')) && s.reglu && s.after) go(s.lytic ? 'icu' : 'obs'); },
    D: [
      { k: 'first', ask: () => 1, t: () => 'He is confused and sweating, with a weak right arm. The medics had no glucose strips, and he has no IV. What first?',
        o: () => [
          ['Fingerstick glucose, while the nurse places the IV', 1, 'It takes one minute. Low glucose can look exactly like a stroke, and nobody has checked it yet.', ['glu']],
          ['Straight to CT', 0, 'The glucose takes one minute and comes first. Low glucose can look exactly like a stroke, and it harms the brain while you scan. It is checked 4 minutes later.', ['ct'], late('glu', 4)],
          ['Full NIH Stroke Scale', 0, 'The exam cannot tell a stroke from low glucose. One minute with a fingerstick can. It is checked 3 minutes later.', ['nihss'], late('glu', 3)]] },
      { k: 'dex', ask: s => has(s, 'glu'), t: s => `The glucose is ${s.c.glu}. What do you do?`,
        o: () => [
          ['Dextrose 25 g IV now', 1, 'Treat a glucose under 60 mg/dL at once. It works within minutes, and it is also the test: weakness from low glucose goes away.', null],
          ['Give him juice', 0, 'He is confused and nobody has checked his swallowing, so he could choke. IV dextrose is safer and faster. It is given 3 minutes later.', null, late('d50', 3)],
          ['Finish the CT scans first, then treat it', 0, 'A glucose this low can cause a seizure and then coma. Treat it at once. The scans can wait 5 minutes. Dextrose is given 8 minutes later.', null, late('d50', 8)]] },
      { k: 'again', ask: s => s.fixed, t: s => s.told.coma || s.told.seize ? 'He is awake again and his arm is moving. What next?' : 'He speaks clearly and his right arm is moving. What next?',
        o: () => [
          ['Check the glucose again and repeat the exam', 1, 'One dose may not be enough. Only a new reading shows that it worked, and only a new exam shows that nothing is left. If you still suspect a TIA or a stroke, image the brain and the arteries.', null],
          ['Nothing more. He is well', 0, 'He looks well, but one dose may not be enough and a slight weakness is easy to miss. The team checks both.', null],
          ['A second dose of dextrose, to be safe', 0, 'Check before you treat. High glucose can make a stroke worse, and the first dose may have been enough. The team checks the glucose and the exam.', null]] },
      { k: 'lytic', ask: s => s.reglu && s.after, t: s => `The glucose is ${s.reglu} and the exam is ${s.nih.n ? `close to normal, with an NIHSS of ${s.nih.n}` : 'normal'}. He is within 4.5 hours. His wife asks about the clot drug. What do you say?`, held: 'You held the order. He gets no thrombolytic.', hold: g => { g.dose = null; },
        o: s => [
          ['No. There is nothing left for it to treat', 1, 'The weakness went away with the glucose, which points strongly to the glucose. It does not prove that there was no TIA or small stroke. A thrombolytic is for a disabling deficit that is still there.', null],
          [`Yes, tenecteplase ${band(s.c.kg)} mg, in case it was a stroke`, 0, 'A thrombolytic is for a disabling deficit that is still there. He has none, so the drug can only harm him.', dose(band(s.c.kg))]] },
      { k: 'bed', ask: (s, g) => !g.dose || has(s, 'lytic'), t: () => 'He takes glipizide and insulin glargine, and skipped dinner. He wants to go home. Where does he go?',
        o: s => [
          s.lytic ? ['A monitored bed', 1, 'After a thrombolytic he needs checks every 15 minutes. He also needs repeat glucose checks, because both drugs last for hours.', null] : ['An observation bed, with repeat glucose checks', 1, 'Glipizide and glargine last for hours, so the glucose can fall again. He also needs a reason why it happened and a review of his drugs.', null],
          ['Home, after a meal', 0, `Glipizide and glargine last for hours, so the glucose can fall again at home, even after a meal. He goes to ${s.lytic ? 'a monitored bed' : 'an observation bed'} for repeat checks.`, null],
          s.lytic ? null : ['A stroke unit bed', 0, 'The low glucose explains it best, and the exam is back to normal. What he needs most is repeat glucose checks and a review of his drugs. He goes to an observation bed.', null]] }] },

  stay: { src: [0], glu: 1, times: s => [CT(s), LYT(s)],
    team(g, go) { const { s } = g; if (!g.did('first')) return; go('glu'); go('ct'); if (g.did('dex')) go('d50'); if (s.sweet) g.recheck(); go('meds'); go('base'); if (begun(s, 'ct')) { go('wt'); go('labs'); if (g.did('dex')) go('cta'); } if (seen(s)) go('prep'); if (!busy(s, 'nihss')) go('nihss'); bed(g, go); },
    D: [
      { k: 'first', ask: s => has(s, 'lkw'), t: s => `Last well ${span(onset(s))} ago. He is sweating and slow to answer, and his right side is weak. Nobody has checked the glucose. What do you order?`,
        o: () => [
          ['Glucose now, and go to CT without waiting for it', 1, 'The fingerstick takes a minute and can be done on the way. Low glucose can look exactly like a stroke, and it is the one blood test needed before a thrombolytic.', ['glu']],
          ['CT now. The lab will report the glucose', 0, 'The lab takes about 25 minutes. A fingerstick takes one and can be done on the way. Low glucose can look exactly like a stroke. It is checked 4 minutes later.', ['ct'], late('glu', 4)],
          ['Finish the full exam and history, then go to CT', 0, 'This held up the glucose and the scanner. Both can go ahead while you examine him.', null, g => { g.wait.glu = g.s.t + 3; g.wait.ct = s => has(s, 'nihss') && has(s, 'meds'); }]] },
      { k: 'dex', ask: s => has(s, 'glu'), t: s => `The glucose is ${s.c.glu}. What do you do?`,
        o: () => [
          ['Dextrose 25 g IV now, and carry on with the code', 1, 'Treat a glucose under 60 mg/dL at once. It explains the weakness only if the weakness goes away with it, so keep going until you know.', null],
          ['Dextrose 25 g IV now, and call off the code', 0, 'The dextrose is right. Low glucose and a stroke can come together, so do not stop until you know that the weakness has gone. The CT angiogram starts 10 minutes late.', null, late('cta', 13)],
          ['Finish the CT scans first, then treat it', 0, 'A glucose this low can cause a seizure and then coma. Treat it at once, and scan while it works. Dextrose is given 8 minutes later.', null, late('d50', 8)]] },
      blood(CLEAN),
      { k: 'left', ask: s => s.reglu && s.after, t: s => `The glucose is ${s.reglu} and he is wide awake. The right arm and leg still fall to the bed. What does that mean?`,
        o: () => [
          ['He also has a stroke', 1, 'A low glucose explains a deficit only if the deficit goes away with it. This is the exam that counts. What is left with a normal glucose is the deficit you treat.', null],
          ['The brain needs a few hours to recover. Wait', 0, 'Weakness from low glucose clears within minutes. If it stays with a normal glucose, treat it as a stroke. Waiting would use up the window.', null],
          ['He needs more dextrose', 0, 'The glucose is back to normal, and high glucose can make a stroke worse. Weakness that stays with a normal glucose is treated as a stroke.', null]] },
      artery('The CT angiogram is on the screen. Which artery is blocked?', [
        ['No artery is blocked', 'No blocked artery', 'Right. The large arteries are open, so there is nothing to remove. That does not rule out a stroke from a small artery.'],
        ['Left middle cerebral artery, M1', 'MCA, M1', 'Both middle cerebral arteries fill to their branches. No large artery is blocked. That does not rule out a stroke from a small artery.'],
        ['Left internal carotid artery', 'Internal carotid', 'Both carotids fill all the way up. No large artery is blocked. That does not rule out a stroke from a small artery.']]),
      { k: 'lytic', ask: fit, t: s => `The NIHSS is ${s.nih?.n ?? 6}, and it has been ${span(onset(s))} since he was last well. The pressure is ${bp(s)} and he weighs ${s.c.kg} kg. What do you order?`,
        o: s => [
          [`Tenecteplase ${band(s.c.kg)} mg`, 1, `A disabling deficit that stays after the glucose is corrected is treated as a stroke. ${why(s)}`, dose(band(s.c.kg))],
          ['No thrombolytic, because the glucose was low', 0, 'It is normal now. The guideline asks you to correct the glucose and look again, and the weakness is still there. You change your mind, and the drug goes in 10 minutes late.', null, plan(10)],
          ['No thrombolytic, because no artery is blocked', 0, 'The drug does not depend on seeing a blocked artery. Small arteries do not show on a CT angiogram. You change your mind, and the drug goes in 10 minutes late.', null, plan(10)]] }] },

  warfarin: { src: [2, 16, 28], rest: 'INR, weight, blood tests, history and the NIHSS', times: s => [CT(s), ['Pressure treatment started', s.at.nic, 60], ['PCC given', s.at.pcc, 60]],
    team(g, go) { const { s } = g; if (!g.did('first')) return; for (const id of ['meds', 'base', 'risk', 'nihss', 'ct', 'inr']) go(id); if (begun(s, 'ct')) { go('wt'); go('labs'); } if (g.did('rev')) { go('pcc'); if (has(s, 'pcc')) go('vitk'); } if (g.did('goal')) go('nic', { goal: '135' }); if (g.did('call')) go('nsgy'); if (g.end() && has(s, 'pcc') && has(s, 'vitk') && has(s, 'nic') && has(s, 'nsgy') && has(s, 'nihss') && !busy(s, 'ffp') && !g.lower) go('icu'); },
    D: [
      { k: 'first', ask: s => has(s, 'lkw'), t: s => `Last well ${span(onset(s))} ago. He has a headache, his right side is paralyzed and the pressure is ${bp(s)}. What comes first?`, held: 'You held the order, and the team goes to CT.', hold: g => { delete g.wait.ct; },
        o: () => [
          ['Head CT now, with a pressure drug ready to start', 1, 'The headache and the pressure suggest a hemorrhage, but only the CT can tell. The right pressure depends on the answer. Have the drug ready, and start it once you have seen the scan.', ['ct']],
          ['Bring the pressure down, then go to CT', 0, 'The right pressure depends on the CT. In the INTERACT4 trial, lowering it before the scan helped people with a hemorrhage and harmed people with ischemia. The exam alone cannot tell the two apart.', ['nic', { goal: '175' }], g => { g.wait.ct = s => has(s, 'nic'); }],
          ['Get the thrombolytic ready. He is well within 4.5 hours', 0, 'The time is right, but nobody knows yet if this is a hemorrhage. The CT comes first, and so does the question about blood thinners. The CT starts 3 minutes later.', ['prep'], late('ct', 3)]] },
      blood('Look again. A bright area with a gray part beside it lies deep in the left side of the brain. That is a hemorrhage. The radiologist confirms it, which takes 2 minutes.', 'Right. A bright area with a gray part beside it lies deep in the left side of the brain. The two parts meet at a sharp border. This is called a blend sign, and it suggests a higher risk of growth.', 'He does have a hemorrhage, deep in the left side of the brain.'),
      { k: 'rev', ask: s => seen(s) && has(s, 'meds') && has(s, 'inr'), t: s => `It is a hemorrhage. He took warfarin last night, and the INR is ${s.c.inr}. What do you give?`,
        o: () => [
          ['Four-factor PCC and vitamin K 10 mg IV', 1, 'PCC works within minutes and is preferred over plasma from an INR of 2.0. The dose follows the weight and the INR. It wears off within hours, and vitamin K keeps the INR from rising again.', null],
          ['Fresh frozen plasma', 0, 'Plasma takes far longer than PCC and lowers the INR less reliably, while the hemorrhage can grow. PCC follows 10 minutes later.', ['ffp'], late('pcc', 10)],
          ['Vitamin K 10 mg IV alone', 0, 'Vitamin K is needed, but it takes hours to work. PCC works within minutes and covers that time. PCC follows 10 minutes later.', ['vitk'], late('pcc', 10)]] },
      { k: 'goal', ask: () => 1, t: s => `The pressure is ${bp(s)}${begun(s, 'nic') ? ', and the infusion is running' : ''}. Which systolic goal?`, 
        o: s => [
          ['130 to 140', 1, 'For a hemorrhage with a systolic of 140 to 220, the guideline aims for 130 to 140 within 30 to 60 minutes of starting. Stop lowering at 130. Above 220 the drop should be slower.', ['nic', { goal: '135' }]],
          ['Just under 180', 0, 'That goal belongs to a blocked artery and a thrombolytic. In a hemorrhage, a high pressure helps it grow. Aim for 130 to 140. The lower goal starts 5 minutes later.', begun(s, 'nic') ? null : ['nic', { goal: '175' }], g => { g.wait.nic = g.s.t + 5; g.lower = 1; }],
          ['Under 120', 0, 'Too low. Stop lowering at 130, because going further can harm the kidneys and the brain. Aim for 130 to 140.', ['nic', { goal: '135' }]]] },
      { k: 'call', ask: () => 1, t: () => 'Reversal and pressure treatment are under way. The hemorrhage is deep and about 22 mL. Who do you call?',
        o: () => [
          ['Neurosurgery now, and intensive care', 1, 'The guideline asks for this call within an hour, above all from 20 mL or NIHSS 10. The benefit of surgery is uncertain in a deep hemorrhage of this size, but he can get worse. The first day carries the highest risk of growth.', ['nsgy']],
          ['The thrombectomy team', 0, 'There is no clot to remove. He needs neurosurgery and intensive care, because the first day carries the highest risk of growth. Neurosurgery is called 3 minutes later.', null, late('nsgy', 3)],
          ['A stroke unit bed. Neurosurgery only if he gets worse', 0, 'Call before he gets worse. The guideline asks for this call within an hour, above all from 20 mL or NIHSS 10. The first day carries the highest risk of growth, so he belongs in intensive care. Neurosurgery is called 5 minutes later.', null, late('nsgy', 5)]] }] },
};
