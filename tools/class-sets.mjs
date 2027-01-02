/* Teaching content for live polls that the simulators do not hold themselves. tools/questions.mjs puts it into teach/questions.json.
   OWN  questions written for a ready-made set. They follow the lecture's own explanations, with the side or the times changed, so the second round tests the idea and not the memory of a slide.
        go: the page of the site that teaches the point again: [address, what the link says]
   SETS the ready-made sets on the instructor page. of: the lecture it belongs to
   WHY  what may be behind a wrong answer: { simulator: { question: { 'the wrong answer': text } } }.
        Write one only when the question's own explanation says it. An answer without one shows the explanation alone. The build stops if an answer or a question is gone.
        Three simulators already answer each wrong choice in their own cases, and tools/questions.mjs takes those texts from there: venous thrombosis, stroke in the young, and subarachnoid hemorrhage. */
const syn = (id, name) => [`simulators/stroke-syndromes/?open=${id}`, `Open ${name}`];
export const OWN = [
  { i: 'gaze', q: 'Eyes turned to the left. Right face and arm weak. Cannot find words. Where is the lesion?', o: ['Left hemisphere, with the cortex', 'Right hemisphere', 'Left internal capsule', 'Left side of the pons'], a: 0, go: syn('mca-left', 'left MCA syndrome'),
    e: 'Aphasia and gaze point to the cortex. The eyes look toward a hemisphere stroke, but away from a stroke in the pons.',
    w: { 'Right hemisphere': 'They may be missing that the eyes look toward a hemisphere stroke. The weak right side and the aphasia also point to the left.', 'Left internal capsule': 'It explains the weakness, not the aphasia or the gaze.', 'Left side of the pons': 'From the left pons the eyes would turn right, away from the lesion, and there would be no aphasia.' } },
  { i: 'capsule', q: 'Left face, arm and leg equally weak, slurred speech. No neglect, fields full, sensation normal. Where?', o: ['Right MCA, superior division', 'Right anterior cerebral artery', 'Right internal capsule', 'Left internal capsule'], a: 2, go: syn('pure-motor', 'pure motor stroke'),
    e: 'Pure motor stroke. Dense weakness of face, arm and leg without a cortical sign suggests a small deep infarct. The base of the right pons could do the same.',
    w: { 'Right MCA, superior division': 'This would take the face and arm more than the leg. Here all three are equally weak, and no sign of cortex is present.', 'Right anterior cerebral artery': 'The leg would be weaker than the arm.', 'Left internal capsule': 'They may have the side reversed. The weakness is on the side opposite the lesion.' } },
  { i: 'clock', q: 'Well at 10 pm. Woke at 6 am with a weak arm. It is now 7 am. For the treatment window, how long has it been?', o: ['1 hour', '5 hours', '9 hours', 'Unknown, so there is no need to call'], a: 2, go: ['simulators/code-stroke/?open=wake', 'Open a code stroke with wake-up symptoms'],
    e: 'Count from when the patient was last known to be well, 10 pm. Imaging can still find people to treat this late, so call anyway.',
    w: { '1 hour': 'They may be counting from when the weakness was found. Count from the last time the patient was known to be well.', 'Unknown, so there is no need to call': 'They may think that nothing can be done after waking up with a stroke. Imaging can still find people to treat, so call.' } },
  { i: 'field', q: 'The right half of what he sees is gone, in both eyes. No weakness, and his speech is normal. Where is the problem most likely?', o: ['Right eye', 'Left middle cerebral artery', 'Brainstem', 'Left posterior cerebral artery'], a: 3, go: syn('pca', 'PCA syndrome'),
    e: 'Losing the same half in both eyes means the brain, not the eye. The posterior cerebral artery feeds the occipital lobe.',
    w: { 'Right eye': 'They may take a lost right half for a problem of the right eye. The same half is gone in both eyes, so the lesion is in the brain.' } },
  { i: 'crossed', q: 'Vertigo, hoarse, chokes on water, falls to the right. Pain lost on the right face and left body. Normal strength and hearing. Where?', o: ['Right lateral medulla', 'Right lateral pons', 'Right medial medulla', 'Left thalamus'], a: 0, go: syn('wallenberg', 'Wallenberg syndrome'),
    e: 'Crossed signs mean the brainstem. Hoarse voice and choking put it in the medulla.',
    w: { 'Right lateral pons': 'The lateral pons would take hearing and the face. Hoarse voice and choking mean the medulla.', 'Right medial medulla': 'The medial medulla would take strength, and his is normal.' } }
];
export const SETS = [
  { t: 'Sudden onset weakness', of: 'sudden-weakness', q: OWN.map(q => 'class/' + q.i) },
  { t: 'NIH Stroke Scale rules', q: ['nihss/rule-1', 'nihss/rule-9', 'nihss/rule-13', 'nihss/rule-17', 'nihss/rule-38'] },
  { t: 'Subarachnoid hemorrhage', q: ['subarachnoid-hemorrhage/quiz-1', 'subarachnoid-hemorrhage/quiz-3', 'subarachnoid-hemorrhage/quiz-4', 'subarachnoid-hemorrhage/quiz-5', 'subarachnoid-hemorrhage/quiz-6'] },
  { t: 'Venous thrombosis', q: ['venous-thrombosis/arm-1', 'venous-thrombosis/ear-1', 'venous-thrombosis/lysed-3', 'venous-thrombosis/preg-1', 'venous-thrombosis/lysed-4'] }
];
/* the page of each NIHSS item, for a question that names one */
export const ITEM = { '1b': 'Questions', '1c': 'Commands', 2: 'Gaze', 3: 'Visual fields', 4: 'Face', 7: 'Ataxia', 8: 'Sensory', 9: 'Language', 10: 'Dysarthria', 11: 'Neglect' };
export const WHY = { nihss: {
  'rule-1': { 0: 'They may have counted the corrected answer. Only the first one counts.' },
  'rule-2': { 0: 'They may have given credit for what she wrote. A patient who cannot speak because of a tube scores 1.' },
  'rule-4': { 1: 'They may have scored the weakness. A clear attempt gets full credit.', 2: 'They may have scored the weakness. A clear attempt gets full credit.' },
  'rule-5': { 0: 'The head turn overcomes it, so they may have called it normal. A deviation that can be overcome is still 1.', 2: 'They may have gone by the eyes at rest. This deviation can be overcome, so it is 1.' },
  'rule-7': { 0: 'They may have left it out because it is old and not from a stroke. Blindness from any cause scores 3.' },
  'rule-9': { 3: 'They may have scored the lower face alone as complete. A 3 needs the upper face as well.' },
  'rule-10': { 1: 'They may have called it a drift. A 1 never touches the bed, and this arm reached it before 10 seconds.' },
  'rule-11': { 4: 'They may have missed the small movements on the bed. A 4 means no movement at all.' },
  'rule-12': { UN: 'They may have taken pain as a reason for UN. Only an amputation or a fused joint is.' },
  'rule-13': { 1: 'They may have scored the paralysis as ataxia. A paralyzed limb cannot show ataxia, so the form gives 0.', UN: 'The test cannot be done, so they may have used UN. That is only for an amputation or a fused joint.' },
  'rule-14': { 1: 'They may have counted the loss from diabetes. Only loss from the stroke counts.' },
  'rule-17': { UN: 'He makes no words, so they may have used UN. That needs a tube or another physical barrier.' },
  'rule-18': { 1: 'They may have gone by how fluent he is. What counts is whether you can tell the card from his words.' },
  'rule-19': { UN: 'Severe aphasia makes her hard to test, but this item is never untestable.' },
  'rule-25': { 1: 'They may have scored his silence at the cards. He cannot see them, and by touch and repetition his language is normal.', 2: 'They may have scored his silence at the cards. He cannot see them, and by touch and repetition his language is normal.' },
  'rule-26': { 2: 'They may have scored it like aphasia. A language barrier is another reason, so it is 1.' },
  'rule-27': { 0: 'They may have put it down to the weakness. It is far more than the drift explains, so it counts.' },
  'rule-28': { 1: 'They may have taken slowness for ataxia. Slowness from weakness is not ataxia.' },
  'rule-30': { 0: 'They may have left out the old weakness. Score what he does now, even if it is old.' },
  'rule-31': { 2: 'They may have scored her as mute. A tube is a physical barrier, so it is UN.' },
  'rule-33': { 'Pinch the arm': 'The form does not allow a painful stimulus here.', 'Score UN': 'Aphasia is never a reason for UN.' },
  'rule-34': { 0: 'They may have scored the second, coached try. Score what he did without coaching.' },
  'rule-37': { Yes: 'They may trust a low total too much. It lowers the chance of a large vessel occlusion but does not exclude it.' },
  'rule-38': { Yes: 'They may trust a total of 0 too much. The scale does not test balance or gait.' },
  'rule-39': { Yes: 'They may have gone by the total. The decision turns on whether the deficit is disabling.' },
  'rule-40': { 1: 'They may have scored the aphasia here as well. It belongs in item 9.', 2: 'They may have scored the aphasia here as well. It belongs in item 9.' }
} };
