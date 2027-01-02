/* The ready-made parts of the lecture builder. Each one is a scene of a lecture on this site: 'lecture/scene': [title, minutes, the steps it suits, what happens, more].
   more: vote (the class votes), needs (a part that has to come before it), back (the part where its first question returns) */
export const STEPS = [
  { t: 'Open with a patient', name: 'The patient', hint: 'One person, and a question that the class cannot fully answer yet.' },
  { t: 'Teach the foundations', name: 'Foundations', hint: 'What do they need to know to solve it? Anatomy, physiology, how to read the scan.' },
  { t: 'Practice', name: 'Practice', hint: 'Short cases. The class answers before the screen does.' },
  { t: 'Return to the patient', name: 'Back to the patient', hint: 'Ask the first question again. Now they can explain the answer.' },
  { t: 'Finish with a new patient', name: 'A new patient', hint: 'Somebody they have not seen, without help. Then what to take away.' }
];
const V = { vote: 1 };
export const TOPICS = [
  ['Localize a stroke', {
    'sudden-weakness/story': ['Meet Daniel', 2, [1], 'A music teacher, found on the kitchen floor. The class questions his wife.'],
    'sudden-weakness/exam': ['Examine Daniel', 3, [1], 'Speech, eyes, face, arms and leg. Then a first vote: which vessel?', { vote: 1, back: 'sudden-weakness/again' }],
    'sudden-weakness/supply': ['Two systems and a circle', 3, [2], 'How blood reaches the brain, on a 3D model.'],
    'sudden-weakness/lands': ['What does each artery feed?', 4, [2], 'Close one artery after another in 3D, and name what is lost.'],
    'sudden-weakness/deep': ['Cortex or capsule?', 4, [2, 3], 'The same weakness from a large and from a small infarct.', V],
    'sudden-weakness/fluent': ['He was found confused', 2, [3], 'Listen to fluent speech that means nothing, and localize it.', V],
    'sudden-weakness/neglect': ['Whose hand is this?', 2, [3], 'Examine a woman who has lost the left side of her world.'],
    'sudden-weakness/field': ['Half the page is gone', 2, [3], 'Test her visual fields, then localize.', V],
    'sudden-weakness/stem': ['Dizzy and hoarse', 3, [3], 'Crossed signs. Test pain on both sides and find the level.', V],
    'sudden-weakness/again': ['Back to Daniel: which vessel?', 2, [4], 'The first question again. With phones, both votes stand side by side.', { vote: 1, needs: 'sudden-weakness/exam' }],
    'sudden-weakness/final': ['A new patient: “I am fine”', 4, [5], 'A man with neglect. In pairs: the syndrome, where, what and why.', V],
    'sudden-weakness/call': ['Call your resident', 3, [5], 'One student presents him in a minute.', { needs: 'sudden-weakness/final' }]
  }],
  ['Physiology, onset and cause', {
    'sudden-weakness/onset': ['Stroke, aura, seizure or low glucose?', 3, [2], 'Watch how each of them begins.'],
    'sudden-weakness/penumbra': ['Dead, or only silent?', 4, [2], 'Core and penumbra: change time, collaterals and pressure.'],
    'sudden-weakness/causes': ['Read the infarct, find the cause', 3, [2], 'Five patterns on MRI, and what each one suggests.'],
    'sudden-weakness/clock': ['When did it start?', 2, [2, 3], 'Well at 11 pm, found weak at 7 am. When does the clock start?', V],
    'sudden-weakness/why': ['Why did Daniel have a stroke?', 3, [4], 'His arteries, his heart, his rhythm. Then name the cause.', { vote: 1, needs: 'sudden-weakness/story' }]
  }],
  ['Read the scans', {
    'sudden-weakness/normal': ['A normal CT', 2, [2, 3], 'Severe signs and a clean CT. Then look at the arteries.'],
    'lead-a-code-stroke/aspects': ['Score the CT', 4, [2], 'The ten ASPECTS regions, then a scan to score.', V],
    'lead-a-code-stroke/targets': ['Is this artery worth opening?', 3, [3], 'Three CT angiograms. Find the block, then decide.'],
    'sudden-weakness/dx': ['Is Daniel bleeding?', 3, [4], 'Two CTs. Which one could be his?', { vote: 1, needs: 'sudden-weakness/story' }],
    'sudden-weakness/cta': ['Find Daniel’s clot', 2, [4], 'Scroll his CT angiogram and click where the artery stops.', { needs: 'sudden-weakness/story' }],
    'unclear-reperfusion/number': ['Where a core volume comes from', 6, [2], 'Move the limits on a real perfusion map and watch the core change.', V],
    'unclear-reperfusion/traps': ['Perfusion: trust it, or not?', 8, [3], 'Five maps, and the MRI that came later.', V],
    'unclear-reperfusion/fit': ['The picture does not fit the patient', 4, [3], 'What did nobody look at?'],
    'brain-hemorrhage/place': ['Hemorrhage: where is it, and why?', 4, [2], 'Four CTs, four causes.'],
    'brain-hemorrhage/size': ['Measure a hemorrhage', 3, [2], 'A × B × C ÷ 2 on a real scan.', V]
  }],
  ['Treat an ischemic stroke', {
    'lead-a-code-stroke/alert': ['Meet Ruth', 2, [1], 'Sudden weakness at lunch, pressure 206/112. A first vote on the plan.', { vote: 1, back: 'lead-a-code-stroke/again' }],
    'unclear-reperfusion/nadia': ['Meet Nadia', 3, [1], 'Five hours, a blocked carotid and a low ASPECTS. What do you recommend?', { vote: 1, back: 'unclear-reperfusion/again' }],
    'lead-a-code-stroke/doors': ['What is still open?', 3, [2], 'The treatment windows, hour by hour.'],
    'lead-a-code-stroke/stops': ['What stops the drug?', 3, [2], 'Sort seven findings: stop, fix it first, or go on.'],
    'lead-a-code-stroke/dose': ['Pressure and dose', 3, [2], 'Four pressure limits, then a tenecteplase order.', V],
    'unclear-reperfusion/which': ['Which scan decides?', 4, [2], 'Six patients. Is there enough to act?'],
    'unclear-reperfusion/large': ['A large infarct: what can she gain?', 5, [2], '100 people with and without thrombectomy. Then tell the family.'],
    'lead-a-code-stroke/same': ['Two people, one score', 3, [3], 'Both have an NIHSS of 2. Who is disabled?', V],
    'lead-a-code-stroke/first': ['Run Ruth’s code', 4, [3], 'The class gives the orders while the clock runs.'],
    'lead-a-code-stroke/turn': ['30 minutes after the dose', 4, [3], 'Headache and vomiting during alteplase. Run the response.'],
    'lead-a-code-stroke/tongue': ['The tongue is swelling', 2, [3], 'Angioedema after a thrombolytic. What comes first?', V],
    'lead-a-code-stroke/again': ['Back to Ruth: your plan', 2, [4], 'The first question again.', { vote: 1, needs: 'lead-a-code-stroke/alert' }],
    'lead-a-code-stroke/second': ['Run Ruth’s code again', 5, [4], 'The same code, now with everything the class has learned.', { needs: 'lead-a-code-stroke/first' }],
    'lead-a-code-stroke/compare': ['What did the class gain?', 2, [4], 'Both runs of Ruth’s code, side by side.', { needs: 'lead-a-code-stroke/second' }],
    'sudden-weakness/orders': ['Treat Daniel', 2, [4], 'Pressure 198/112. The class gives the orders.', { needs: 'sudden-weakness/story' }],
    'sudden-weakness/open': ['Open Daniel’s artery', 3, [4], 'Dissolve the clot, take it out, and see him the next morning.', { needs: 'sudden-weakness/story' }],
    'unclear-reperfusion/again': ['Back to Nadia', 2, [4], 'The first question again.', { vote: 1, needs: 'unclear-reperfusion/nadia' }],
    'unclear-reperfusion/defend': ['Defend the decision for Nadia', 4, [4], 'Three colleagues disagree. One resident answers.', { needs: 'unclear-reperfusion/nadia' }],
    'lead-a-code-stroke/final': ['A new patient on apixaban', 3, [5], 'Vera, a blocked M1 and a blood thinner. In pairs: your plan.', V],
    'unclear-reperfusion/final': ['A new patient with a mild deficit', 4, [5], 'Paul, a blocked M1 and an NIHSS of 4. No firm rule.', V]
  }],
  ['Treat a brain hemorrhage', {
    'brain-hemorrhage/alert': ['Meet Rosa', 2, [1], 'She takes warfarin and stopped making sense an hour ago. What first?', { vote: 1, back: 'brain-hemorrhage/again' }],
    'brain-hemorrhage/race': ['What are you racing?', 3, [2], 'Three versions of the same hour, and how large the bleed becomes.'],
    'brain-hemorrhage/reverse': ['Which drug, which antidote?', 3, [2], 'Match each blood thinner to its reversal, then give the order.', V],
    'brain-hemorrhage/press': ['Hemorrhage: how low, how fast?', 2, [2], 'Three pressures, and the goal for each.'],
    'brain-hemorrhage/day': ['Hemorrhage: what helps today?', 3, [2], 'Sort seven treatments: today, later, or no.'],
    'brain-hemorrhage/surgeon': ['Who needs the surgeon now?', 4, [3], 'Four patients. What can surgery offer?', V],
    'brain-hemorrhage/first': ['Run Rosa’s first hour', 4, [3], 'The class gives the orders while she bleeds.'],
    'brain-hemorrhage/family': ['“Should we let her go?”', 3, [3], 'Rosa’s daughter asks. A resident has one minute.', { needs: 'brain-hemorrhage/alert' }],
    'brain-hemorrhage/again': ['Back to Rosa: what first?', 2, [4], 'The first question again.', { vote: 1, needs: 'brain-hemorrhage/alert' }],
    'brain-hemorrhage/call': ['Call the neurosurgeon', 3, [4], 'One minute on the phone, then three hard questions.', { needs: 'brain-hemorrhage/alert' }],
    'brain-hemorrhage/final': ['A new patient on apixaban, bleeding', 3, [5], 'Omar, found on the floor. In pairs: stabilize, reverse, call.', V]
  }],
  ['Care on the ward', {
    'when-the-patient-changes/meet': ['Take over Marcus', 3, [1], 'A handoff at 19:00: “He is stable.” Compared with what?'],
    'when-the-patient-changes/when': ['What do you check, and when?', 4, [2], 'How often to check after a thrombolytic, and what belongs to a neuro check.', V],
    'when-the-patient-changes/limits': ['One number, four limits', 3, [2], '194/108 in four different patients.'],
    'when-the-patient-changes/three': ['Fever, sugar, swallowing', 3, [2], 'Three nurse-led protocols and what they achieve.'],
    'when-the-patient-changes/swell': ['His brain swells', 4, [2], 'The scan and the exam from day 1 to day 3. What changes first?'],
    'when-the-patient-changes/spot': ['Is this new?', 5, [3], 'Marcus at 19:00 and at 21:00. Find what changed.', { needs: 'when-the-patient-changes/meet' }],
    'when-the-patient-changes/scope': ['What can a nurse do alone?', 4, [3], 'Do it now, with an order, or call first.'],
    'when-the-patient-changes/tablets': ['The evening tablets', 2, [3], 'He is awake, and nobody has screened his swallowing.', V],
    'when-the-patient-changes/evening': ['Work an evening shift', 5, [3], 'Something changes, and nobody is told. When does the class notice?', { needs: 'when-the-patient-changes/meet' }],
    'when-the-patient-changes/handoff': ['Say it in under a minute', 4, [3, 4], 'Repair a vague phone call, then make a better one.', { needs: 'when-the-patient-changes/meet' }],
    'when-the-patient-changes/groin': ['After a thrombectomy', 5, [3], 'A shift with Nora. What gives the bleeding away?'],
    'when-the-patient-changes/final': ['A new patient: “finally resting”', 4, [5], 'Ines, the day after a cerebellar stroke.', V]
  }]
];
export const PIECES = Object.assign({}, ...TOPICS.map(t => t[1]));
/* An opening question keeps its answer for later. When a lecture leaves out the part where it returns, the answer is shown at once, with this reason */
export const REASON = {
  'sudden-weakness/exam': ['Cortex and dense weakness.', 'Aphasia and gaze point to cortex. From the left pons, the eyes would turn right.'],
  'lead-a-code-stroke/alert': ['All of it, at once.', 'Pressure comes down in minutes. Age does not exclude her. Nobody waits for the drug to work.'],
  'brain-hemorrhage/alert': ['All of it, now.', 'Plasma is slow, vitamin K alone takes hours, and 14 mL is not a surgical clot.'],
  'unclear-reperfusion/nadia': ['Every reading gives the same answer.', 'So another scan costs time and changes nothing.']
};
export const EXAMPLE = { title: 'Where is the stroke?', who: 'Medical students', goal: 30, parts: [[0, 'sudden-weakness/story'], [0, 'sudden-weakness/exam'], [1, 'sudden-weakness/supply'], [1, 'sudden-weakness/lands'], [2, 'sudden-weakness/fluent'], [2, 'sudden-weakness/deep'], [2, 'sudden-weakness/stem'], [3, 'sudden-weakness/again'], [4, 'sudden-weakness/final']],
  end: { t: 'What to take away', lines: 'Cortical signs mean cortex\nCrossed signs mean brainstem\nWeakness alone is often deep\nThe exam cannot tell bleeding from blockage' } };
