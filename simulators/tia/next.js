// What happens next, for each patient: one sound plan, shown after the answer. It is not scored.
// Each row: [heading, text, sources]. ABCD2 is counted from the story alone, because the cases give no blood pressure on arrival.
const NEXT = {
words: [
  ['How urgent', 'An emergency, although he feels well. After a TIA, almost half of the strokes in the first 90 days come within two days.', ['amin']],
  ['ABCD2 score', 'At least 4, before his blood pressure is counted: age 1, weakness 2, 10 to 59 minutes 1. The score does not know about his carotid, and the carotid matters more.', ['wardlaw']],
  ['Tests', 'Look at the scan for blood before any antiplatelet. Then blood count, clotting, creatinine, lipids and HbA1c, and heart monitoring.', ['prev21']],
  ['The carotid', 'Call the vascular team today. From 70 to 99% with symptoms, surgery prevented about 16 strokes per 100 people over 5 years, even after counting strokes and deaths from the surgery. This does not hold if the artery beyond the narrowing has collapsed. Aim for a procedure within two weeks. At low or standard risk, surgery is usually preferred over a stent this early. After a stroke, the 2026 guideline advises against emergency surgery in the first 48 hours. After a TIA, the team picks the day.', ['cetc', 'prev21', 'svs', 'ais26']],
  ['Medicines', 'Aspirin plus clopidogrel today, with a loading dose of clopidogrel. The usual course is 21 days, then one of them. His score and his narrowed carotid both point to two drugs. If surgery is planned right away, decide with vascular surgery or neurosurgery whether either drug should be held, and for how long. Do not stop both on your own. Add a high-intensity statin and help to stop smoking.', ['ais26', 'amin', 'prev21']],
  ['Afterward', 'If any sign comes back, call the emergency number at once. Long term, blood pressure below 130/80 and LDL below 70 mg/dL.', ['prev21']]],
spot: [
  ['How urgent', 'Treat her as a new ischemic stroke today, although nothing is left. In people with minor spells, a new infarct on the scan went with a higher risk of another stroke.', ['prev21']],
  ['Tests', 'The cause is still missing. She needs heart monitoring, an echocardiogram, and blood count, clotting, creatinine, lipids and HbA1c. If all of it is clear, weeks of heart monitoring are reasonable.', ['prev21']],
  ['Medicines', 'No thrombolytic, because no deficit is left. If the scan shows no blood and there is no atrial fibrillation, give aspirin plus clopidogrel within 24 hours, with a loading dose of clopidogrel. After 21 days, continue one. Add a statin. If atrial fibrillation turns up, an anticoagulant takes the place of the antiplatelets.', ['ais26', 'prev21']],
  ['Afterward', 'A stroke clinic visit with the monitor results. Long term, blood pressure below 130/80, LDL below 70 mg/dL if plaque is found, and good control of her diabetes.', ['prev21']]],
numb: [
  ['How urgent', 'The same day. Atrial fibrillation is a cause that can be treated today.', ['amin']],
  ['ABCD2 score', 'Only 1 or 2: age 1, and 1 more if his blood pressure is 140/90 or higher. In pooled studies, of 100 people with a score below 4, about 13 had atrial fibrillation and about 15 had a carotid narrowed by more than half. A low score does not send anyone home.', ['wardlaw']],
  ['Tests', 'Blood count, creatinine and liver tests before choosing the dose of an anticoagulant. An echocardiogram, above all to look at the valves.', ['prev21']],
  ['Medicines', 'An anticoagulant, once the scan shows no blood. After a TIA it is reasonable to start right away. A direct oral anticoagulant suits most people. Warfarin is for a mechanical valve or a moderately to severely narrowed mitral valve. Do not add aspirin without a separate reason, such as a recent heart stent.', ['prev21', 'ais26']],
  ['Afterward', 'Give the first dose and book the next visit before he leaves. A neurologist should see him within a week, ideally within 48 hours, and check that he takes every dose.', ['amin']]],
creep: [
  ['How urgent', 'As urgent as a TIA, but the danger is bleeding. Blood on the surface can grow into a brain hemorrhage within a day. Watch her closely, above all on the first day.', ['tfne']],
  ['ABCD2 score', 'Do not use it here. It was made for TIA and knows nothing about bleeding.', []],
  ['Tests', 'Platelets and clotting. A picture of the arteries and veins, to look for an aneurysm, a malformation or a clotted vein. Scan again if she gets worse.', ['tfne']],
  ['Medicines', 'No aspirin, no clopidogrel, no anticoagulant and no thrombolytic for these spells. If she already takes one of these drugs, hold it for at least 24 to 48 hours, then weigh it again with a specialist. In the first hours, a systolic pressure of about 130 to 140 is reasonable. If the spells keep coming, a short course of an antiseizure drug may help. The evidence is a few small series.', ['caawso', 'tfne']],
  ['Afterward', 'Keep her blood pressure below 130/80 and have her memory assessed. Write the diagnosis clearly in her record, so that the next spell is not treated as a TIA.', ['tfne', 'caawso']]],
shade: [
  ['How urgent', 'The same day. A spell in the retina counts as a TIA, so she needs the same urgent workup. She has already lost a day.', ['easton', 'amin']],
  ['ABCD2 score', 'Only 1 or 2: age 1, and 1 more if her blood pressure is 140/90 or higher. It gives nothing for sight. She still has a carotid narrowed by 75%.', ['wardlaw']],
  ['Tests', 'The eyes and the inflammation markers are done. Still missing: a heart monitor, blood count, creatinine, lipids and HbA1c.', ['prev21']],
  ['The carotid', 'Call the vascular team today and aim for a procedure within two weeks. From 50 to 69%, surgery had no clear benefit after spells in one eye. At 75%, it is usually offered. Tell her that the stroke risk after an eye spell is lower than after a brain spell, so that she can weigh it.', ['prev21', 'svs', 'tuna']],
  ['Medicines', 'Aspirin plus clopidogrel today, with a loading dose of clopidogrel, once the scan shows no blood. The usual course is 21 days, then one of them. A score below 4 usually means one drug, but two can be considered when a neck artery is narrowed. If surgery is planned right away, decide with vascular surgery or neurosurgery whether either drug should be held, and for how long. Do not stop both on your own. Add a high-intensity statin.', ['ais26', 'amin', 'prev21']],
  ['Afterward', 'If sight goes again, or an arm, the face or speech fails, call the emergency number. New headache, sore scalp or jaw pain needs a visit the same day.', []]],
gray: [
  ['How urgent', 'No stroke workup. Make sure that nothing worse lowered his pressure, such as bleeding or a heart problem.', ['wieling2']],
  ['ABCD2 score', 'Do not use it. This was not a TIA.', []],
  ['Tests', 'Ask about black stools, chest pain, palpitations and every medicine, and whether he ever fainted during exercise or lying down. Check blood count, sodium, potassium and creatinine. The heart tracing is done. No brain scan and no carotid scan.', []],
  ['Medicines', 'Fluids, by mouth if he keeps them down. Pause drugs that lower blood pressure while he is ill. No antiplatelet.', ['wieling2']],
  ['Afterward', 'Before he goes home, he should be able to stand without symptoms, with a pressure that holds. He should stand up in stages, and sit or lie down when it begins. Measure his standing pressure again when he is well. If it still falls, look for another cause.', ['wieling2']]],
stutter: [
  ['How urgent', 'The most urgent of the patients who feel well. In the population study, 9 of 15 people with this pattern had a stroke within 7 days.', ['capsular']],
  ['Tests', 'A heart monitor, blood count, clotting, creatinine, lipids and HbA1c. Examine him again and again, and scan again if he changes.', ['prev21']],
  ['Medicines', 'Aspirin plus clopidogrel now, with a loading dose of clopidogrel, once the scan shows no blood. After 21 days, continue one. No treatment is proven to stop these spells. Avoid low blood pressure, and do not rush to lower a high one: in the first days that did not help.', ['ais26', 'martinez']],
  ['If it comes back', 'Every disabling spell is a new code stroke. The clock starts when he was last well, so a thrombolytic can still be possible. Taking two antiplatelets does not exclude it.', ['ais26']],
  ['Afterward', 'Blood pressure below 130/80 in the long term is likely to matter most. Add a statin.', ['prev21']]],
again: [
  ['How urgent', 'When she woke up weak, this was a code stroke, and calling for help was right. The milder name came only after the scan.', ['topcu']],
  ['Tests', 'Urine culture, sodium, glucose and blood count. Go through her medicines for sedatives, above all benzodiazepines.', ['topcu']],
  ['Medicines', 'Treat the infection and correct what else is off. No new course of two antiplatelets, because no new infarct was found. Check that the prevention from three years ago is still in place: an antiplatelet or an anticoagulant, a statin and blood pressure treatment.', ['topcu', 'prev21']],
  ['Afterward', 'Make sure that the fever goes and that she is back to her usual state. The old signs can return with the next illness. She should still call the emergency number each time, because nobody can tell the two apart at home.', ['topcu']]],
double: [
  ['How urgent', 'An emergency. Last week’s dizziness may have been a first warning, and the basilar artery feeds the brainstem.', ['paul']],
  ['ABCD2 score', 'At least 4, before her blood pressure is counted: age 1, slurred speech 1, 10 to 59 minutes 1, diabetes 1. Double sight and unsteadiness count for nothing, so the score can run low when the back of the brain is involved.', ['amin']],
  ['Tests', 'Measure how narrow the basilar artery is. A heart monitor, blood count, creatinine, lipids and HbA1c.', ['prev21']],
  ['Medicines', 'Aspirin plus clopidogrel today, with a loading dose of clopidogrel, once the scan shows no blood. The usual course is 21 days. If the basilar artery is narrowed by 70 to 99%, up to 90 days is reasonable. Continue aspirin after that. Add a high-intensity statin. A stent is not the first treatment: it caused more strokes than medicine.', ['ais26', 'prev21']],
  ['Afterward', 'Double sight, slurring, or getting drowsy again is an emergency: the basilar artery may be closing, and reopening it can save her life. Long term, systolic pressure below 140 and LDL below 70 mg/dL.', ['ais26', 'prev21']]],
early: [
  ['How urgent', 'This is not a TIA. Start the stroke pathway now. Do not wait for a second MRI.', ['ais26']],
  ['ABCD2 score', 'Do not use it. It is for signs that have gone.', []],
  ['First', 'Nothing by mouth until his swallowing is tested. He chokes on water. Watch his breathing, swallowing and heart rhythm closely.', ['ais26']],
  ['Tests', 'A CT for blood if the MRI cannot answer that. Ask about neck pain or a neck injury: at 58, a tear in the vertebral artery is possible. Repeat the MRI later.', ['ais26']],
  ['Medicines', 'At ten hours he is past the usual 4.5 hours for a thrombolytic. The stroke team decides whether any later treatment fits. If not, start an antiplatelet once there is no blood on the scan, by a route that is safe for his swallowing. Two drugs fit if his NIHSS is 3 or less. If the artery is torn, an antiplatelet or an anticoagulant for at least 3 months is reasonable.', ['ais26']],
  ['Afterward', 'Swallowing and balance therapy, and a search for the cause.', ['ais26']]],
shake: [
  ['How urgent', 'The same day. The artery is nearly closed, and the spells show that the flow is already too low. He should sit or lie down as soon as the arm shakes.', ['ali']],
  ['ABCD2 score', '3 or 4: age 1, weakness 2, under 10 minutes 0, and 1 more if his blood pressure is 140/90 or higher. The artery decides here, not the score.', ['wardlaw']],
  ['Tests', 'Look beyond the narrowing on the CT angiogram. If the artery there has collapsed, a procedure prevents few strokes, though some people choose one because their spells keep coming. A heart monitor, blood count, creatinine, lipids and HbA1c.', ['cetc', 'prev21']],
  ['The carotid', 'Call the vascular team today and aim for a procedure within two weeks. Opening the artery can also stop the spells. If the spots are new, the 2026 guideline advises against emergency surgery in the first 48 hours.', ['ali', 'svs', 'ais26']],
  ['Medicines', 'Until the artery is open, avoid low blood pressure, and review any drug that lowers it. Give aspirin plus clopidogrel today, with a loading dose of clopidogrel, once the scan shows no blood. The usual course is 21 days, then one of them. If surgery is planned right away, decide with vascular surgery or neurosurgery whether either drug should be held, and for how long. Do not stop both on your own. Add a high-intensity statin. No antiseizure drug, unless a seizure becomes more likely.', ['ali', 'amin', 'ais26', 'prev21']],
  ['Afterward', 'Help to stop smoking for good. Lower his blood pressure only after the artery is open.', ['ali', 'prev21']]],
loop: [
  ['How urgent', 'On the day itself, sudden memory loss is an emergency, and someone has to stay with her until new memories hold. Now that she has recovered, there is no hurry.', []],
  ['ABCD2 score', 'Do not use it. This was not a TIA.', []],
  ['Tests', 'They are done. The dot needs no repeat scan if the story is typical.', []],
  ['Medicines', 'None. The dot alone is no reason for an antiplatelet: people with this amnesia did not have more vascular disease than others.', ['enzinger']],
  ['Afterward', 'In one hospital, it came back in 11 of 100 people followed for at least 5 years. Short spells that repeat, above all on waking, need a visit to a neurologist and an EEG with sleep.', ['rogal', 'nicastro']]]
};
if (typeof module !== 'undefined') module.exports = { NEXT };
