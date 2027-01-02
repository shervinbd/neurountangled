/* The documents. Each has exactly three mistakes.
   kind: 'note', 'orders' or 'report'. who, facts: what the learner knows about the patient, all of it true. pic: a scan in img/, also true.
   lines: the document. A line of text is right. A line with a mistake is { t: as written, ok: what it should say, no: two other wrong versions, why, harm: what would have happened, ref: index in REFS }.
   A right line that people often doubt is { t, fine: why it is right }.
   The patients are made up. The order below is the order on the page. Do not change an id, because progress and shared links use it. */
const AIS = 0, ICH = 1, SAH = 2, PREV = 3, NIMO = 4, APIX = 5, AF = 6, PCC = 7, CVT = 8, CVTG = 9, TIA = 10, POINT = 11;
export const REFS = [
  ['Prabhakaran S, et al. 2026 guideline for the early management of patients with acute ischemic stroke. Stroke. 2026;57:e316-e436.', 'https://doi.org/10.1161/STR.0000000000000513', 'AHA/ASA guideline, 2026'],
  ['Ziai WC, et al. 2026 guideline for the management of spontaneous intracerebral hemorrhage. Stroke. 2026.', 'https://doi.org/10.1161/STR.0000000000000541', 'AHA/ASA hemorrhage guideline, 2026'],
  ['Hoh BL, et al. 2023 guideline for the management of patients with aneurysmal subarachnoid hemorrhage. Stroke. 2023;54:e314-e370.', 'https://doi.org/10.1161/STR.0000000000000436', 'AHA/ASA guideline, 2023'],
  ['Kleindorfer DO, et al. 2021 guideline for the prevention of stroke in patients with stroke and transient ischemic attack. Stroke. 2021;52:e364-e467.', 'https://doi.org/10.1161/STR.0000000000000375', 'AHA/ASA prevention guideline, 2021'],
  ['Nymalize (nimodipine) oral solution. US prescribing information.', 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=e660fa26-b5c4-4d6d-8887-9e22b6666a10', 'US label, nimodipine'],
  ['Eliquis (apixaban). US prescribing information, 2026.', 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/202155s042lbl.pdf', 'US label, apixaban'],
  ['Joglar JA, et al. 2023 ACC/AHA/ACCP/HRS guideline for the diagnosis and management of atrial fibrillation. Circulation. 2024;149:e1-e156.', 'https://doi.org/10.1161/CIR.0000000000001193', 'ACC/AHA guideline, 2023'],
  ['Kcentra (prothrombin complex concentrate, human). US prescribing information. CSL Behring, 2024.', 'https://www.fda.gov/vaccines-blood-biologics/approved-blood-products/kcentra', 'US label, PCC'],
  ['Saposnik G, et al. Diagnosis and management of cerebral venous thrombosis: a scientific statement from the American Heart Association. Stroke. 2024;55:e77-e90.', 'https://doi.org/10.1161/STR.0000000000000456', 'AHA statement, 2024'],
  ['Weimar C, et al. New recommendations on cerebral venous and dural sinus thrombosis from the German consensus-based (S2k) guideline. Neurol Res Pract. 2024;6:23.', 'https://doi.org/10.1186/s42466-024-00320-9', 'German guideline, 2024'],
  ['Easton JD, et al. Definition and evaluation of transient ischemic attack. Stroke. 2009;40:2276-2293.', 'https://doi.org/10.1161/STROKEAHA.108.192218', 'AHA/ASA statement, 2009'],
  ['Johnston SC, et al. Clopidogrel and aspirin in acute ischemic stroke and high-risk TIA (POINT). N Engl J Med. 2018;379:215-225.', 'https://doi.org/10.1056/NEJMoa1800410', 'POINT, 2018'],
];
const ISLES = ['ISLES’24', 'https://doi.org/10.5281/zenodo.17652035', 'CC BY-NC-SA 4.0', 'https://creativecommons.org/licenses/by-nc-sa/4.0/'];
export const KINDS = { note: 'Note', orders: 'Orders', report: 'Scan report' };
export const CASES = [
  { id: 'woke-up', kind: 'note', title: 'Emergency note', topic: 'Speech lost overnight', who: '71-year-old man, arrived at 7:10 am',
    facts: ['He went to bed well at 10:30 pm. He woke at 6:00 am without speech and with a weak right arm. NIHSS 8.', 'Blood pressure 178/98. Oxygen saturation 96% without oxygen. Glucose 118 mg/dL.', 'CT: no bleeding, ASPECTS 9. CT angiogram: no blocked large artery. The MRI scanner is free.'],
    lines: [
      { t: 'The CT angiogram was done before the creatinine was back.', fine: 'Right. The scan of the arteries does not wait for the creatinine.' },
      { t: 'Last known well 10:30 pm, so it is too late for a thrombolytic.', ok: 'Last known well 10:30 pm. MRI now: if DWI is bright and FLAIR still normal, a thrombolytic is possible.', no: ['Woke at 6:00 am, so count from then and give a thrombolytic without an MRI.', 'Last known well 10:30 pm. Repeat the CT at noon, then decide.'], why: 'Many strokes found on waking began shortly before. When DWI is bright but FLAIR is not yet, the stroke is probably only hours old, and a thrombolytic within 4.5 hours of waking can help.', harm: 'He leaves the emergency department without a treatment that he may qualify for.', ref: [AIS] },
      { t: 'Aspirin waits until the MRI is read.', fine: 'If he gets a thrombolytic, aspirin waits for the 24-hour scan. If not, it starts today.' },
      { t: 'Pressure 178/98: start nicardipine, goal below 140 systolic.', ok: 'Pressure 178/98: no treatment now, and check it often.', no: ['Pressure 178/98: start nicardipine, goal below 160 systolic.', 'Pressure 178/98: give fluids to raise it.'], why: 'It is already under 185/110, the limit before a thrombolytic. Lowering it further did not improve recovery in the trials.', harm: 'Time and attention go to a number that was fine, while the MRI waits.', ref: [AIS] },
      'Nothing by mouth until he passes a swallow screen.',
      { t: 'Oxygen 2 L/min through the nose, to protect the brain.', ok: 'No oxygen. A saturation of 96% is enough.', no: ['Oxygen 10 L/min through a mask, to protect the brain.', 'Oxygen 2 L/min for the first night only.'], why: 'Extra oxygen helps a patient whose saturation is low. In others, large trials found no better recovery.', harm: 'A tube, a wrong sense of safety, and one more thing that keeps him in bed.', ref: [AIS] },
      'Heart monitor from now on, to look for atrial fibrillation.',
    ], keep: 'An unknown start is a reason for an MRI, not the end of the discussion.' },

  { id: 'lysis', kind: 'orders', title: 'Orders for thrombolysis', topic: 'Seventy minutes in', who: '68-year-old man, left arm and leg too weak to use for 70 minutes, NIHSS 11',
    facts: ['Weight 104 kg. Blood pressure 168/92. Glucose 142 mg/dL.', 'He takes only lisinopril. No liver disease, no cancer, no bleeding problems, no recent surgery.', 'CT: no bleeding. CT angiogram: no blocked large artery. He agrees to tenecteplase.'],
    lines: [
      'Two IV lines. Monitor on.',
      { t: 'Tenecteplase as soon as the INR and platelet count are back.', ok: 'Tenecteplase now. Do not wait for the INR or platelet count.', no: ['Tenecteplase as soon as the troponin and creatinine are back.', 'Tenecteplase once an MRI has confirmed the stroke.'], why: 'Blood tests are drawn, but nothing in his history suggests an abnormal result, so the drug does not wait for them. Glucose is the one test to have first, and it is known.', harm: 'He loses brain tissue during every minute of waiting for a result that is very likely normal.', ref: [AIS] },
      { t: 'Dose: 26 mg as a single bolus.', ok: 'Dose: 25 mg as a single bolus.', no: ['Dose: 42 mg as a single bolus.', 'Dose: 26 mg, 10% as a bolus and the rest over an hour.'], why: '0.25 mg/kg for 104 kg is 26 mg, but the maximum is 25 mg. The dose of 0.4 mg/kg, which gives 42 mg, is not the one for stroke.', harm: 'Here it is 1 mg too much. In a patient of 140 kg the same habit gives 35 mg.', ref: [AIS] },
      { t: 'No bladder catheter before the bolus.', fine: 'It can wait if he is safe without one. A catheter costs time and can cause bleeding.' },
      { t: 'After the bolus, treat any pressure above 185/110.', ok: 'After the bolus, treat any pressure above 180/105.', no: ['After the bolus, treat any pressure above 220/120.', 'After the bolus, bring the pressure below 140 systolic.'], why: '185/110 is the limit for giving the drug. Once it is in, the limit for the next 24 hours is 180/105. Going below 140 on purpose did not improve recovery.', harm: 'A pressure of 184/108 would be left alone in the hours when bleeding is most likely.', ref: [AIS] },
      'Pressure and exam every 15 minutes for 2 hours, every 30 minutes for 6 hours, then every hour until 24 hours.',
      { t: 'No aspirin until the 24-hour scan shows no bleeding.', fine: 'The guideline calls an earlier start uncertain and leaves it for special reasons. He has none.' },
    ], keep: 'Before and after the drug, the limits are different. And only glucose has to come first.' },

  { id: 'bleed', kind: 'report', title: 'Head CT report', topic: 'A fresh bleed', who: 'Man in his late 40s with severe hypertension, sudden weakness',
    facts: ['Three slices of his CT, from low to high.', 'He takes no blood thinner. The scan was done early, and a second one is planned.'],
    pic: { f: 'bleed', w: 1044, h: 388, alt: 'Three CT slices. A bright and gray area lies deep on the right side of the picture. The fluid space beside it is narrow.', by: ['PHE-SICH-CT-IDS', 'https://doi.org/10.6084/m9.figshare.23957937.v4', 'CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'] },
    lines: [
      'Fresh hemorrhage deep in the left hemisphere, in the basal ganglia.',
      'It measures 5.0 × 2.8 × 2.3 cm, about 16 mL by ABC/2.',
      { t: 'The clot is part bright and part gray: an old bleed with a new one beside it.', ok: 'The clot is part bright and part gray: a warning that this bleed may still grow.', no: ['The clot is part bright and part gray: a tumor that has bled.', 'The clot is part bright and part gray: it is already dissolving.'], why: 'The sharp border between the two parts is called a blend sign. It is one of several uneven patterns in a fresh clot that are linked to growth.', harm: 'The team hears “partly old” and relaxes in the hours when growth is most likely.', ref: [ICH] },
      { t: 'The white dots at the back are blood that has reached the ventricles.', ok: 'The white dots at the back are normal calcium. No blood in the ventricles.', no: ['The white dots at the back are small aneurysms.', 'The white dots at the back are small bleeds from amyloid.'], why: 'They sit in the choroid plexus on both sides and are as bright as bone. Blood would be less bright and would settle at the lowest point.', harm: 'Blood in the ventricles makes the outlook worse, so his family would hear a darker forecast than the scan supports.' },
      { t: 'High blood pressure is the likely cause.', fine: 'The place and his history fit. A CT angiogram can still be reasonable at his age.' },
      { t: 'No pressure on the tissue around the bleed.', ok: 'The bleed presses on the left lateral ventricle and narrows it.', no: ['The bleed has already pushed the brain through the tentorium.', 'The left lateral ventricle is narrow because he was born that way.'], why: 'On the highest slice the ventricle beside the bleed is a thin line, and the other one is wide.', harm: 'The next scan has nothing to be compared with, and early swelling is missed.' },
      'Results called to the stroke team at 2:20 pm.',
    ], keep: 'With a fresh bleed, look for signs that it may grow.' },

  { id: 'cleared', kind: 'note', title: 'Clinic note', topic: 'Symptoms that went away', who: '64-year-old woman with diabetes, seen this morning',
    facts: ['Last night her right hand was weak for 25 minutes. Then it was normal again. NIHSS 0.', 'MRI: a small spot in the left motor cortex, bright on DWI and dark on ADC.', 'CT angiogram: no narrowing in the neck or the head. ECG: normal rhythm. She takes no blood thinner.'],
    lines: [
      { t: 'Diagnosis: TIA, because it lasted less than an hour.', ok: 'Diagnosis: minor ischemic stroke, because the MRI shows a new infarct.', no: ['Diagnosis: migraine aura, because it went away.', 'Diagnosis: focal seizure, because only the hand was weak.'], why: 'The definition no longer depends on the clock. A TIA leaves no infarct, and she has one that fits the weak hand.', harm: 'The record says that her brain is unharmed, and the next doctor takes her risk less seriously.', ref: [TIA] },
      { t: 'She is not sent home before treatment has begun.', fine: 'The risk of another stroke is highest in the first days.' },
      { t: 'Aspirin, plus clopidogrel 75 mg a day from today.', ok: 'Aspirin, plus clopidogrel 300 mg today and 75 mg a day from tomorrow.', no: ['Aspirin alone. Add clopidogrel if it happens again.', 'Aspirin, plus apixaban 5 mg twice a day from today.'], why: 'With 75 mg a day, clopidogrel needs days to work fully. The trials began with a loading dose of 300 or 600 mg within 24 hours.', harm: 'She is only partly protected in the days when the risk is highest.', ref: [AIS, POINT] },
      { t: 'Both drugs for 90 days, then aspirin alone.', ok: 'Both drugs for 21 days, then one of them alone.', no: ['Both drugs for 5 days, then aspirin alone.', 'Both drugs for as long as she tolerates them.'], why: 'Most of the benefit comes in the first three weeks. After that, mainly the bleeding adds up. Ninety days is for a severe narrowing of a brain artery, and she has none.', harm: 'Two more months of extra bleeding risk with little to gain.', ref: [AIS, PREV] },
      { t: 'Atorvastatin 80 mg a day, although she feels well.', fine: 'It prevents the next stroke. How she feels today does not change that.' },
      'A longer heart recording is ordered.',
      'Told to call an ambulance at once if anything comes back.',
    ], keep: 'Start both drugs fast and with a loading dose, and stop one of them on time.' },

  { id: 'warfarin', kind: 'orders', title: 'Admission orders', topic: 'A bleed on warfarin', who: '76-year-old woman, arrived 20 minutes ago, awake but drowsy',
    facts: ['CT: hemorrhage deep in the left hemisphere, 18 mL. No blood in the ventricles.', 'Warfarin for atrial fibrillation. INR 3.2. Weight 80 kg.', 'Blood pressure 196/104. No seizure. She cannot walk.'],
    lines: [
      'Stop warfarin.',
      { t: 'Fresh frozen plasma, 15 mL/kg, as fast as it can be thawed.', ok: 'Four-factor PCC, 2,000 units, now.', no: ['Four-factor PCC, once a repeat INR is back.', 'Platelets, one unit, now.'], why: 'PCC works faster. In a small trial, 67% reached the INR goal within 3 hours with PCC and 9% with plasma. For an INR of 2 to under 4, the US label gives 25 units/kg.', harm: 'Her blood still clots poorly hours later, while the bleed can grow.', ref: [ICH, PCC] },
      { t: 'Vitamin K 10 mg IV, right after the reversal.', fine: 'It works slowly, but it keeps the INR from rising again.' },
      { t: 'Nicardipine: systolic below 160 within the hour.', ok: 'Nicardipine: systolic 130 to 140 within the hour.', no: ['Nicardipine: systolic 100 to 110 within the hour.', 'Nicardipine only if the systolic passes 220.'], why: 'For a small or medium bleed and a systolic of 140 to 220, the guideline aims for 130 to 140 within 30 to 60 minutes. That improved recovery.', harm: 'A pressure of 158 looks treated, and the drip is not turned up.', ref: [ICH] },
      { t: 'No antiseizure drug.', fine: 'Without a seizure or a high-risk EEG it brings no benefit and may do harm.' },
      { t: 'Against leg clots: compression stockings today, low-dose heparin at 24 to 48 hours if the bleed is stable.', ok: 'Against leg clots: a pneumatic compression device today, low-dose heparin at 24 to 48 hours if the bleed is stable.', no: ['Against leg clots: low-dose heparin today.', 'Against leg clots: nothing until she can walk.'], why: 'Stockings did not prevent leg clots in two large trials. The pneumatic device does, and it starts on the first day.', harm: 'It looks as if she is protected, but she is not.', ref: [ICH] },
      'Nothing by mouth until she passes a swallow screen.',
      'If she gets worse: head CT at once and call neurosurgery.',
    ], keep: 'A treatment can sound right and still be the one that lost in the trials.' },

  { id: 'normal', kind: 'report', title: 'Head CT report', topic: 'A clumsy hand', who: '75-year-old man, right hand too clumsy to use for 2 hours, NIHSS 5',
    facts: ['One slice of his CT. The other slices look alike.', 'His family says that he walks and thinks normally for his age.'],
    pic: { f: 'normal', w: 832, h: 1032, alt: 'One CT slice. Both halves look the same. The fluid spaces in the middle and the grooves at the surface are wide.', by: ISLES },
    lines: [
      'Head CT without contrast.',
      { t: 'The ventricles are wide, which suggests hydrocephalus.', ok: 'The ventricles are wide, and so are the grooves at the surface: atrophy.', no: ['The ventricles are wide, which suggests a blocked aqueduct.', 'The ventricles are wide, which suggests an old stroke on both sides.'], why: 'In hydrocephalus the grooves at the surface are often squeezed shut. Here everything is wide, which fits a brain that has become smaller with age.', harm: 'A call to neurosurgery, while the stroke waits.' },
      { t: 'ASPECTS 10.', fine: 'Ten means no visible damage. Points are taken away for each damaged region.' },
      { t: 'The small white spot near the middle at the back is a fresh bleed.', ok: 'The small white spot near the middle at the back is normal calcium.', no: ['The small white spot near the middle at the back is a clot in a vein.', 'The small white spot near the middle at the back is an aneurysm.'], why: 'It is the pineal gland, which often holds calcium in adults. It is as bright as bone and sits exactly where the gland should be.', harm: 'A “bleed” would keep him from getting a thrombolytic.' },
      { t: 'Impression: no sign of a stroke, so a thrombolytic is not indicated.', ok: 'Impression: no bleeding. A stroke this early often does not show yet.', no: ['Impression: no sign of a stroke. An MRI must confirm it before any treatment.', 'Impression: no sign of a stroke. Repeat the CT in 6 hours before any treatment.'], why: 'The CT is there to rule out bleeding. The exam and the time make the diagnosis, and a thrombolytic does not wait for an MRI when a stroke is very likely.', harm: 'A man who cannot use his right hand goes untreated within the time window.', ref: [AIS] },
      'Suggest a CT angiogram of the neck and head.',
      'Results called to the stroke team.',
    ], keep: 'A normal early CT helps you treat. It does not tell you to stop.' },

  { id: 'thunderclap', kind: 'orders', title: 'First-day orders', topic: 'The worst headache', who: '52-year-old woman, awake, headache that peaked within seconds',
    facts: ['CT: subarachnoid hemorrhage. CT angiogram: aneurysm of the anterior communicating artery.', 'Blood pressure 178/96. Sodium 131 mmol/L. No seizure.', 'Healthy liver. She passed a swallow screen.'],
    lines: [
      'Close the aneurysm early, within 24 hours if possible. Surgeon and angiography team called.',
      { t: 'Nimodipine 60 mg by mouth every 4 hours, starting on day 3, when spasm begins.', ok: 'Nimodipine 60 mg by mouth every 4 hours, starting today, for 21 days.', no: ['Nimodipine 60 mg by mouth every 4 hours, only if an angiogram shows spasm.', 'Nimodipine by vein, starting today, for 21 days.'], why: 'It improves recovery when it starts early, and it does so without clearly widening the arteries. In the United States it goes by mouth or feeding tube only. Given into a vein by mistake, it has killed patients.', harm: 'She misses the first days of the one drug that improves recovery.', ref: [NIMO, SAH] },
      { t: 'Bring the systolic pressure under 160, without sudden drops.', fine: 'No exact number is proven. Many teams use 160 until the aneurysm is closed.' },
      { t: 'Sodium 131: limit fluids to 1 liter a day.', ok: 'Sodium 131: replace what she loses, and check the sodium often.', no: ['Sodium 131: give extra fluid to raise her blood volume above normal.', 'Sodium 131: stop all fluids until it is normal.'], why: 'After this bleed a low sodium often comes with loss of salt and water. She needs a normal blood volume. Too much fluid is harmful as well.', harm: 'A dry patient is more likely to get a second injury from too little blood flow in the next two weeks.', ref: [SAH] },
      { t: 'Phenytoin for 7 days, to prevent seizures.', ok: 'No phenytoin.', no: ['Phenytoin only until the aneurysm is closed.', 'Phenytoin for 3 months, to prevent seizures.'], why: 'Phenytoin is linked to a worse outcome after this bleed, even for a short time. Another drug can be considered when the risk of a seizure is high.', harm: 'A drug that she does not need, with a worse recovery.', ref: [SAH] },
      'Pneumatic compression of the legs.',
      'Neurologic checks every hour.',
    ], keep: 'Nimodipine starts on the first day. It does not wait for spasm.' },

  { id: 'dark', kind: 'report', title: 'CT and CT angiogram report', topic: 'A dark area', who: '78-year-old woman, left-sided weakness, NIHSS 20',
    facts: ['One slice of her CT.', 'Last seen well 9 hours ago. Before that she lived without help.', 'The other slices show no shift of the brain to one side.'],
    pic: { f: 'dark', w: 832, h: 1032, alt: 'One CT slice. A clearly dark area lies near the surface on the left side of the picture.', by: ISLES },
    lines: [
      'No bleeding.',
      { t: 'Dark area in the right insula and in five parts of the cortex. ASPECTS 4.', fine: 'Six regions are damaged, and 10 minus 6 is 4.' },
      { t: 'A dark area this clear means that the stroke began in the last 3 hours.', ok: 'A dark area this clear makes a very early start unlikely. It cannot give the time.', no: ['A dark area this clear means that the stroke is at least a week old.', 'A dark area this clear means that it is a tumor.'], why: 'CT darkens as water enters the tissue. In the first 3 hours the change is usually absent or faint, but the speed differs from person to person.', harm: 'She could get a thrombolytic on the strength of a time that nobody knows.' },
      'CT angiogram: the right middle cerebral artery is blocked at the end of M1.',
      { t: 'A thrombolytic is still an option, because there is no bleeding.', ok: 'No thrombolytic: the damage is already plain to see on the CT.', no: ['A thrombolytic is still an option, at half the dose.', 'A thrombolytic is still an option, once the pressure is below 140.'], why: 'No bleeding is only the first condition. A dark area this large and clear on CT is a contraindication, because dead tissue bleeds easily. Nine hours have also passed, and that late a thrombolytic is only for patients who cannot have a thrombectomy. She can.', harm: 'A high risk of bleeding into dead tissue.', ref: [AIS] },
      { t: 'The damage is too large for a thrombectomy.', ok: 'A thrombectomy can still help. Call the team now.', no: ['A thrombectomy can still help, but only within 6 hours.', 'A thrombectomy can still help if the ASPECTS is 6 or more tomorrow.'], why: 'From 6 to 24 hours the guideline recommends it even with an ASPECTS of 3 to 5, if the patient is under 80, did well before and has no shift of the brain. She fits.', harm: 'She is turned away under a rule that the newer trials have changed.', ref: [AIS] },
      { t: 'The white spots in the middle and at the back are normal calcium.', fine: 'The pineal gland and the choroid plexus often hold calcium.' },
    ], keep: 'A large infarct can rule out a thrombolytic and still leave room for a thrombectomy.' },

  { id: 'midnight', kind: 'note', title: 'Night note', topic: 'Worse after the thrombolytic', who: '66-year-old man, tenecteplase given 40 minutes ago for a stroke',
    facts: ['He now has a new headache, vomits and is harder to wake.', 'Blood pressure 198/110. It was 164/88.', 'The whole dose has been given. He takes no blood thinner at home.'],
    lines: [
      { t: 'The pressure explains the headache. Lower it first, and repeat the CT if the headache stays.', ok: 'This may be a bleed. Head CT now, and treat the pressure on the way.', no: ['The drug often causes a headache. Keep the CT planned for 24 hours.', 'This may be a second stroke. Give another half dose of tenecteplase.'], why: 'After a thrombolytic, a new headache, vomiting, a jump in pressure or a worse exam means a CT at once. High pressure can be the result of a bleed, not only its cause.', harm: 'The bleed grows while everyone watches the pressure.', ref: [AIS] },
      { t: 'Sent now: blood count, INR, aPTT, and blood type with crossmatch.', ok: 'Sent now: fibrinogen, blood count, INR, aPTT, and blood type with crossmatch.', no: ['Sent now: anti-factor Xa level, blood count, INR and aPTT.', 'Sent now: nothing. The CT decides.'], why: 'A thrombolytic can use up fibrinogen, also tenecteplase. That is the level that guides the treatment, and it is not part of the usual clotting tests.', harm: 'The INR can look almost normal, and nobody knows that the fibrinogen is gone.', ref: [AIS] },
      'Nicardipine for the pressure.',
      { t: 'If the CT shows blood: four-factor PCC, 2,000 units.', ok: 'If the CT shows blood: cryoprecipitate, 10 units.', no: ['If the CT shows blood: protamine 50 mg.', 'If the CT shows blood: vitamin K 10 mg IV.'], why: 'Cryoprecipitate gives back fibrinogen. The goal is 150 mg/dL or more, and it is repeated if needed. PCC and vitamin K are for warfarin, protamine is for heparin.', harm: 'The antidote for another drug costs time and leaves the fibrinogen low.', ref: [AIS] },
      { t: 'If blood products are slow to arrive: tranexamic acid 1,000 mg over 10 minutes.', fine: 'The guideline lists it as another choice, above all when blood products are refused or late.' },
      'Neurosurgery and hematology are informed.',
      { t: 'No aspirin and no heparin.', fine: 'They were on hold anyway. A possible bleed is one more reason.' },
    ], keep: 'Worse after a thrombolytic: CT now, and think of fibrinogen.' },

  { id: 'going-home', kind: 'orders', title: 'Discharge orders', topic: 'Going home on day 3', who: '82-year-old woman, small stroke in the left hemisphere 3 days ago',
    facts: ['Cause: atrial fibrillation, found on the monitor. The repeat CT shows no bleeding.', 'Weight 71 kg. Creatinine 0.9 mg/dL. High blood pressure. No heart attack, no stent.', 'Left carotid narrowed by 30%. LDL 118 mg/dL. She took aspirin before the stroke.'],
    lines: [
      { t: 'Start the anticoagulant today.', fine: 'After a small stroke without bleeding, an early start is reasonable. Waiting a week or two was not better in the trials.' },
      { t: 'Apixaban 2.5 mg twice a day, because she is over 80.', ok: 'Apixaban 5 mg twice a day.', no: ['Apixaban 5 mg once a day.', 'Apixaban 2.5 mg twice a day for a month, then 5 mg.'], why: 'Age alone is not enough. The lower dose needs two of three: age 80 or more, weight 60 kg or less, creatinine 1.5 mg/dL or more.', harm: 'Less protection than the dose that was tested for patients like her.', ref: [APIX, AF] },
      { t: 'Continue aspirin 81 mg, because of the carotid plaque.', ok: 'Stop aspirin.', no: ['Change aspirin to clopidogrel.', 'Continue aspirin for 21 days, then stop.'], why: 'She has no active coronary disease and no recent stent. Then an antiplatelet drug on top of the anticoagulant adds bleeding and is not recommended. The 21 days of two drugs are for strokes that do not come from the heart.', harm: 'A higher risk of serious bleeding for as long as someone keeps renewing it.', ref: [AIS, AF] },
      { t: 'No surgery on the carotid.', fine: 'Under 50% narrowing, surgery or a stent is not recommended.' },
      'Atorvastatin 40 mg a day.',
      { t: 'Blood pressure goal at home: below 150/90, because of her age.', ok: 'Blood pressure goal at home: below 130/80.', no: ['Blood pressure goal at home: below 110/70.', 'Blood pressure goal at home: whatever she had before the stroke.'], why: 'After a stroke the goal is below 130/80 for most patients. Age alone does not change it. Falls, dizziness or frailty could, but nothing here says so.', harm: 'Her treatment stops short, and high pressure is a leading cause of the next stroke and of bleeding on an anticoagulant.', ref: [PREV] },
      'Kidney function and blood count at the follow-up visit.',
    ], keep: 'When an order gives a reason, check whether the reason is good enough.' },

  { id: 'two-ages', kind: 'report', title: 'Brain MRI report', topic: 'More than one bright area', who: '71-year-old woman, sudden loss of speech, NIHSS 22',
    facts: ['One level of her MRI: DWI, ADC and FLAIR.', 'ECG on arrival: normal rhythm.'],
    pic: { f: 'ages', w: 1248, h: 516, alt: 'Three MRI pictures of the same level. On DWI, areas on the right side of the picture are bright. They are dark on ADC. On FLAIR they are bright, and so is an area at the back on the left of the picture.', by: ['SOOP, OpenNeuro ds004889', 'https://doi.org/10.18112/openneuro.ds004889.v1.1.2', 'CC0', ''] },
    lines: [
      { t: 'DWI: bright on the left, probably shine-through from an old stroke.', ok: 'DWI: bright on the left and dark on ADC, so this is a new infarct.', no: ['DWI: bright on the left, probably swelling after a seizure.', 'DWI: bright on the left, probably an abscess.'], why: 'Shine-through is bright on DWI and not dark on ADC. Here the same areas are dark on ADC, because water in fresh infarcts cannot move freely.', harm: 'A new stroke is filed as an old one, and nobody hurries.' },
      { t: 'FLAIR: the left-sided areas are bright too, so the first few hours have probably passed.', fine: 'FLAIR usually turns bright some hours after DWI. If it were still normal, the stroke would probably be younger.' },
      { t: 'FLAIR: the bright area in the right occipital lobe is part of the same event.', ok: 'FLAIR: the bright area in the right occipital lobe is an older infarct.', no: ['FLAIR: the bright area in the right occipital lobe is an artifact.', 'FLAIR: the bright area in the right occipital lobe is fresh blood.'], why: 'It is not bright on DWI, and it is bright on ADC. FLAIR alone cannot tell new from old.', harm: 'The note counts one stroke. She has had two, and that changes the search for the cause.' },
      { t: 'The middle of the brain is not pushed to one side.', fine: 'It is straight on all three pictures.' },
      { t: 'Likely source: the left carotid. The heart does not need a longer recording.', ok: 'Two arteries on two sides: look for a source in the heart or the aorta.', no: ['Likely source: small-vessel disease from high blood pressure.', 'Likely source: the right carotid, for both infarcts.'], why: 'The left carotid does not feed the right occipital lobe. Strokes in different arteries raise the question of clots from the heart. One normal ECG does not rule out atrial fibrillation.', harm: 'If it is atrial fibrillation, she goes home on the wrong drug.', ref: [PREV] },
      'Suggest a picture of the arteries from the aorta up.',
      'Results called to the stroke team.',
    ], keep: 'Use ADC to tell new from old, then count the arteries.' },

  { id: 'new-mother', kind: 'note', title: 'Discharge note', topic: 'Headache after birth', who: '29-year-old woman, 3 weeks after giving birth, breastfeeding',
    facts: ['A week of headache, then one seizure.', 'CT venogram: clot in the superior sagittal sinus. CT: a small bleed beside it, in the left frontal lobe.', 'Before pregnancy she took a pill with estrogen and progestin.'],
    lines: [
      'Levetiracetam continues, because she has had a seizure.',
      { t: 'Heparin was held for 3 days, until the bleed was stable.', ok: 'Full-dose low-molecular-weight heparin was started at once, despite the bleed.', no: ['Low-dose heparin was given for 3 days, until the bleed was stable.', 'Aspirin was given for 3 days, until the bleed was stable.'], why: 'The clotted vein caused the bleed, because blood could not drain. Treating the clot treats the cause, so this bleed is no reason to hold heparin.', harm: 'Three days in which the clot can grow, with more swelling and more bleeding.', ref: [CVT, CVTG] },
      { t: 'From now on: apixaban. It suits a young mother, because it needs no blood tests.', ok: 'From now on: warfarin, while she is breastfeeding.', no: ['From now on: rivaroxaban, while she is breastfeeding.', 'From now on: dabigatran, while she is breastfeeding.'], why: 'The AHA statement rules out drugs like apixaban while breastfeeding. Warfarin and low-molecular-weight heparin are considered safe.', harm: 'The baby could take in a blood thinner with the milk. How much is not known.', ref: [CVT, CVTG, APIX] },
      { t: 'Treat for 3 to 12 months.', fine: 'This is the usual range when there was a passing trigger, such as birth.' },
      'Eye exam for swelling of the optic nerves within days, and again at follow-up.',
      { t: 'Birth control: an estrogen patch instead of the pill.', ok: 'Birth control: a method without estrogen, such as a hormonal IUD.', no: ['Birth control: a low-dose estrogen pill.', 'Birth control: the vaginal ring with estrogen.'], why: 'Estrogen raises the risk of another clot. A patch, a ring or a lower dose does not solve that.', harm: 'It adds a known cause of clots in the brain’s veins.', ref: [CVT, CVTG] },
      { t: 'In a next pregnancy she needs a plan to prevent clots.', fine: 'Low-molecular-weight heparin is usually advised during a next pregnancy and for at least 6 weeks after it.' },
    ], keep: 'A bleed from a clotted vein needs heparin, not a pause.' },
];
export const wrong = l => typeof l === 'object' && !!l.ok, text = l => typeof l === 'string' ? l : l.t;
/* the short examples on the first page: [the habit, a line, what gives it away, how it should read] */
export const HABITS = [
  ['An old rule', 'Thrombectomy went well and the artery is open. Keep the systolic pressure below 140.', 'Lower sounds safer, but after an artery was opened, trials found that it does harm.', 'Keep the pressure at or below 180/105.'],
  ['A weak reason', 'He takes aspirin and clopidogrel, so no thrombolytic.', 'Bleeding is a little more likely, but he still gains more than he loses. The guideline recommends treatment.', 'He takes aspirin and clopidogrel. Give the thrombolytic if nothing else speaks against it.'],
  ['False comfort', 'New vertigo, and he cannot walk alone. The CT is normal, so it is the inner ear.', 'CT often misses a stroke at the back of the brain.', 'The CT is normal. Do an MRI, because a stroke is still possible.'],
  ['More must be better', 'A large clot, 2 hours after the start. Tenecteplase 0.4 mg/kg instead of 0.25.', 'A higher dose sounds stronger. In a trial, 0.4 mg/kg led to more bleeding and a worse recovery.', 'Tenecteplase 0.25 mg/kg, 25 mg at most.'],
  ['Another patient’s treatment', 'A small stroke from a brain artery narrowed by 80%. Put in a stent this week.', 'In trials, a stent in a brain artery caused more strokes early on than medicine did.', 'Aspirin and clopidogrel for up to 90 days, a strong statin, and pressure control.'],
];
