/* The words of poll questions that belong to a later step of a case. In the simulator the learner has just read the earlier steps. In class the question stands alone,
   so the story here says who the patient is and what is already known. tools/questions.mjs puts it in place of the simulator's story and question.
   [story, question]. An empty place keeps the one of the simulator. The answers and the explanation stay the same.
   Questions that are also in tools/daily-questions.mjs do not need an entry: the polls use the words given there. */
const GOLF = 'A 47-year-old had neck pain right after a hard golf swing, then unsteady walking. The first scan showed a stroke in the right cerebellum, with no flow in the last part of the right vertebral artery.';
const WOMAN26 = 'A 26-year-old woman gave birth 10 days before she came in with heart failure from peripartum cardiomyopathy.';
export default {
  doppler: {
    'c1-2': ['A 67-year-old man lost power in his right hand and could not find words for 15 minutes this morning. He is well now. Doppler shows plaque and a stenosis of 50 to 69% in the left internal carotid artery.', 'Is this artery the likely cause, and what follows?'],
    'c3-2': ['A 70-year-old man had two spells of right arm weakness this week. On Doppler the channel of the left internal carotid is long and thin, with a peak of only 58 cm/s and a slow trickle above it. You suspect near-occlusion.'],
    'c4-2': ['A 63-year-old smoker has old small infarcts on the right in the border zones. The right internal carotid artery is blocked. The report had called it open, because the external carotid was measured by mistake.', 'Which finding in the head fits a blocked right internal carotid?'],
    'c5-2': ['A 69-year-old man has no recent symptoms. A report calls a right carotid stenosis of 50 to 69% from a peak of 184 cm/s alone. In fact there is little plaque on the right. The left internal carotid is blocked, and extra flow on the right makes up for it.'],
    'c7-2': ['A 78-year-old man fainted on the stairs. Doppler shows slow, rounded waves with low peaks in every artery, on both sides, in the neck, the arm and the head. There is no fast jet anywhere.'],
    'c10-2': ['A 45-year-old man is on day 6 after subarachnoid hemorrhage. He is awake with no deficit. Temperature is 38.6 °C and hemoglobin 7.4. The MCA mean is 146 cm/s. The Lindegaard ratio is 2.3, and the basilar and the other side are fast as well.'],
    'c12-2': ['A 60-year-old man with diabetes has had three spells of right face and arm weakness in two days, each when he stood up. The neck arteries are clean. Doppler shows one short fast segment in the left MCA, with a mean of about 160 cm/s, three times the speed just before it. This is read as a stenosis of 70% or more.', 'Why is this not called vasospasm?'],
    'c13-2': ['A 74-year-old woman has had left-sided weakness and neglect for 70 minutes. The scanner is busy for a few minutes. Your Doppler shows only tiny spikes in the right MCA, which suggests that it is blocked.', 'What do you do with this finding?'],
    'c15-2': ['A 27-year-old man is sedated after a motorcycle crash. There is no pressure monitor yet. His heart rate has dropped to 58. Doppler shows sharp peaks with little diastolic flow in both MCAs. The pulsatility index is about 2.5, which raises concern for high pressure in the head.', 'How far can you trust the pulsatility index?'],
    'c16-2': [s => s + ' Doppler shows flow in and back out, or only short spikes, in both MCAs and the basilar artery. The net flow is about zero.', 'What can you conclude from the Doppler study?'],
    'c17-2': ['A 7-year-old girl with sickle cell disease, type SS, has a yearly screening study on a machine without an image. She is well. The mean speed in the right MCA is about 216 cm/s, which is abnormal.'],
    'c18-2': ['A 44-year-old man had 25 minutes of zigzag lines and then tingling in his left hand that spread over 10 minutes. A headache followed. His Doppler study of the neck and head is normal.', 'Which wave most often fools a beginner in a normal study?'],
    'c19-2': ['A 71-year-old man with heart failure had 20 minutes of right face droop yesterday. The left internal carotid peak is 158 cm/s. Plaque fills more than half of its width and the ratio to the common carotid is 2.6, so a stenosis of 50 to 69% fits better than the report’s “under 50%”.'],
    'c21-2': ['A 61-year-old woman is on day 7 after an aneurysm bled. She is on a ventilator and hard to examine, and nothing has changed at the bedside. The right MCA mean was 104 cm/s yesterday and is about 168 today. The Lindegaard ratio rose from 2.6 to about 4.3. This is moderate spasm.']
  },
  'arterial-dissection': {
    'after-golf-2': [`${GOLF} These are the scans at week 6.`],
    'after-golf-3': [`${GOLF} By week 6 the artery had filled again and widened into an aneurysm with clot in its wall. These are the scans at week 9. The MRA report reads: “No change in the channel.”`, 'Is the artery stable?'],
    'vanished-2': ['A 40-year-old had one day of headache at the back left of the head. The cause was a dissection of the left vertebral artery inside the skull, with a small aneurysm. The patient refused an operation. These are the scans at month 3.', 'What do you see now?'],
    'better-but-bigger-2': ['A 48-year-old had a sudden throbbing headache on the right four days ago, without a stroke or bleeding. A small artery to the cerebellum has widened, and its shape changes within days. This wall MRI shows no blood in the wall (arrow).', 'Does this rule out a dissection?'],
    'swollen-tongue-3': ['A 36-year-old had a headache on the left, then a numb and swollen left half of the tongue. The cause was a dissection of the left carotid artery, with narrowing, an aneurysm and blood in the wall. These are the scans at month 3.']
  },
  'small-vessel': {
    'c2': ['A 74-year-old woman is a volunteer in a study of aging. Her MRI shows two small dark spots, both in the lobes of the brain. Suppose that both are microbleeds.', 'What does this pattern raise?'],
    'c6': ['A 75-year-old woman is a volunteer in a study of aging. Her MRI shows small dark spots in the lobes and one deep in the brain. Suppose that all of them are microbleeds.', 'What is this pattern called?']
  },
  'intracranial-atherosclerosis': { 'scan-lateral-3': ['A person has a new infarct in the right side of the pons, away from the midline. The basilar artery is less than 50% narrow. Small branches to the right side of the pons leave from its right wall.'] },
  thrombectomy: { ab: ['Angiogram before treatment, front and side view. A block in one branch was added by computer.'] },
  'malignant-edema': {
    'scan-6-2': ['Head CT of a person who had a stroke. The large area on the right is as dark as the fluid in the ventricles, and the ventricle has widened toward it. Tissue has been lost there.'],
    'scan-7-3': ['Head CT of a person with a new infarct in the left cerebellum. The lateral ventricles are wide.', 'Does this prove that fluid is backing up?']
  },
  'aneurysm-avm': { 'b-4': ['Two people each have a brain AVM of Spetzler-Martin grade III. The first is 3 to 6 cm wide, in an eloquent area, and drains into surface veins. The second, shown here, is smaller, lies in the basal ganglia and drains into a deep vein.', 'Is the bleeding risk of the second the same as that of the first?'] },
  'venous-thrombosis': {
    'flu-2': ['A 52-year-old woman had influenza B five days ago. Now she has a headache and falling alertness, but no weakness. MRI shows swelling of both thalami. The spinal fluid pressure is high, with only 4 white cells. The first diagnosis is acute necrotizing encephalopathy from influenza.'],
    'crohn-3': ['A 25-year-old woman has a clotted vein in the brain, with blood inside the infarct. She has Crohn’s disease and had infliximab one and three months ago. Her hemoglobin is 7 g/dL and her ferritin is 5.'],
    'cavern-4': ['A 39-year-old man has septic thrombosis of both cavernous sinuses, and MRSA in his blood. The first CT showed fluid in the sphenoid sinus. Three weeks before, he had burst a boil above his upper lip. On antibiotics he still has a fever every day and is getting weaker. Two heart ultrasounds show no infection on the valves.'],
    'sight-3': ['A 4-year-old girl had fever and left ear pain, then headache, vomiting and double vision. Both optic discs are badly swollen. A venogram shows a clot in the left transverse and sigmoid sinuses. Lumbar puncture shows a pressure of 42 cm of water, normal cell counts and no bacteria.']
  },
  'young-and-pregnancy': {
    'hole-3': ['A healthy 45-year-old man had a stroke in two territories at the back of the brain. A PFO with an atrial septal aneurysm is the probable cause. His RoPE score is 8, and no other cause was found. He takes aspirin and a statin.', 'What do you offer to prevent another stroke?'],
    'fever-2': ['A 31-year-old woman, one month after a cesarean, is on antibiotics for endocarditis of the aortic valve, with Enterococcus faecalis in her blood. She suddenly slurs and her right side is weak. MRI shows a fresh stroke in the left basal ganglia. The left middle cerebral artery is blocked at its origin.'],
    'fever-3': ['A 31-year-old woman with endocarditis of the aortic valve had a stroke from a blocked left middle cerebral artery. One pass of thrombectomy opens the artery completely.'],
    'nine-weeks-2': ['A 28-year-old woman, 9 weeks pregnant, woke with a weak right side and slurred speech. NIHSS 13. CT shows no bleed and early change, ASPECTS 8. The left middle cerebral artery is blocked at its first part. She is seen by video 3 hours after waking. The report does not say when she was last well. The thrombectomy center is 2 hours away.'],
    'nine-weeks-3': ['A 28-year-old woman, 9 weeks pregnant, had a stroke from a blocked left middle cerebral artery. Thrombectomy opened it, and the NIHSS fell from 13 to 1. No cause is found, and the antibody and clotting tests are normal.'],
    'breathless-3': [`${WOMAN26} Now she cannot find words. NIHSS moves between 4 and 7. The upper M2 branch of the left middle cerebral artery is blocked near its origin, and perfusion shows a large area at risk. The CT shows no bleed. There was no surgery and no bleeding, the checks before alteplase are clear, and she was last well less than 2 hours ago.`],
    'breathless-4': [`${WOMAN26} The first echo showed an ejection fraction of 22% and no clot. Then a branch of the left middle cerebral artery was blocked. The artery is open again, and the MRI shows only a small stroke.`],
    'ten-days-3': ['A 19-year-old woman gave birth 10 days ago. After 4 days of headache she had seizures, with a pressure of 188/120. CT shows PRES and a little blood over the left frontal lobe. Magnesium, nifedipine and levetiracetam are running for late postpartum eclampsia.']
  }
};
