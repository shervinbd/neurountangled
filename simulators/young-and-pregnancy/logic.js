// Decision rules, kept apart from the page so that they can be tested.
/** RoPE score, 0 to 10. A high score means few ordinary stroke risks, so the PFO is more likely to be the cause. */
export function rope({age,htn,dm,prior,smoker,cortical}){
 const a=age<30?5:age<40?4:age<50?3:age<60?2:age<70?1:0;
 return a+!htn+!dm+!prior+!smoker+!!cortical;
}
/** PASCAL: how likely the PFO caused this stroke. highRisk = large shunt or atrial septal aneurysm. */
export const pascal=(score,highRisk)=>score>=7?(highRisk?'probable':'possible'):(highRisk?'possible':'unlikely');
/** Closure results by PASCAL group. arr2/af: pooled trials, Kent 2021. arr5: Saver 2026. */
export const CLOSURE={unlikely:{hr:1.14,ci:'0.53 to 2.46',arr2:-.7,arr5:-.4,af:4.41},possible:{hr:.38,ci:'0.22 to 0.65',arr2:2.1,arr5:3.4,af:1.53},probable:{hr:.10,ci:'0.03 to 0.35',arr2:2.1,arr5:2.5,af:.65}};

// Pregnancy timeline. Stops 0..36 are weeks 4..40, then the time after birth.
const POST=[['First 48 hours',.1],['Day 3 to 7',.7],['Week 2',2],['Week 4',4],['Week 6',6],['Week 8',8],['Week 12',12]];
export const STOPS=[...Array.from({length:37},(_,i)=>({week:i+4,label:`Week ${i+4}`})),...POST.map(([label,post])=>({post,label:`${label} after birth`}))];
/** Level 0 to 3 of each cause at a stop, relative to that cause's own peak. */
export const CAUSES=[
 ['Pre-eclampsia, eclampsia, PRES',s=>s.post==null?(s.week<20?0:s.week<30?1:s.week<36?2:3):s.post<=1?3:s.post<=2?2:s.post<=6?1:0],
 ['Clot from the heart or an artery',s=>s.post==null?(s.week<28?1:2):s.post<=2?3:s.post<=6?2:1],
 ['Peripartum cardiomyopathy',s=>s.post==null?(s.week<36?0:2):s.post<=4?3:2],
 ['Venous sinus or cortical vein clot',s=>s.post==null?(s.week<28?1:2):s.post<=4?3:s.post<=6?2:1],
 ['RCVS',s=>s.post==null?(s.week<28?0:1):s.post<=2?3:s.post<=6?1:0],
 ['Neck artery dissection',s=>s.post==null?1:s.post<=2?3:s.post<=6?2:1],
 ['Bleed from an AVM or aneurysm',s=>s.post==null?(s.week<14?1:3):1]];
/** Status of each treatment: ok, care or no, with the reason. */
export function drugs(s){
 const p=s.post==null,w=s.week,d=s.post;
 return[
 ['Thrombectomy',...(p?['ok',`For a blocked large artery, with the same time and scan rules as for anyone else. Pregnancy is no reason to hold back. The wrist is preferred if that costs no time, because it may lower the X-ray dose to the baby.${w>=20?' Tilt her to the left so the uterus is off the vena cava.':''}${w>=28?' Consider monitoring the baby’s heart, with a team ready to deliver.':''}`]:['ok',d<.5?'First choice for a blocked large artery now, because it needs no clot-dissolving drug. Same time and scan rules as for anyone else. Tell the team about bleeding and any epidural.':'For a blocked large artery, with the same time and scan rules as for anyone else.'])],
 ['Clot-dissolving drug',...(p?['care','May be considered for a moderate or severe stroke when the benefit outweighs the risk of bleeding from the uterus. Call obstetrics at once. Alteplase and tenecteplase do not cross the placenta, but there is little experience with tenecteplase.']:d<.5?['care','High risk of bleeding from the uterus or the wound. If an artery can be opened by catheter, go straight there. Otherwise decide with obstetrics.']:d<=6?['care',d<1.5?'May be considered for a moderate or severe stroke. A cesarean in the last 10 days counts as major surgery: a reason to weigh the risk with obstetrics, not an automatic no. Ask about bleeding now, a difficult birth or tear, the placenta, an epidural or spinal, heparin and the platelet count. Call obstetrics at once.':'May be considered for a moderate or severe stroke. Ask obstetrics about bleeding, anemia and any surgery.']:['ok','Same rules as for anyone else.'])],
 ['Aspirin, low dose',...(p?['ok',w>=12&&w<=16?'The first-choice antiplatelet. Low dose: 81 mg a day in the United States, 75 to 150 mg elsewhere. Starting now also lowers the risk of pre-eclampsia if hers is high.':w>=36?'The first-choice antiplatelet, at low dose. Taken alone, it does not have to stop for a spinal or epidural.':'The first-choice antiplatelet. Low dose: 81 mg a day in the United States, 75 to 150 mg elsewhere.']:['ok','Safe with breastfeeding.'])],
 ['Clopidogrel',...(p?['care',w>=36?'Stop it 5 to 7 days before a spinal or epidural.':'For the shortest time that works. Animal studies show no harm, human data are few.']:['care','Weigh it case by case. The risk to a breastfed baby looks low, but data are few.'])],
 ['Heparin or LMWH',...(p?['ok',w>=36?'The anticoagulant of choice. Before a spinal or epidural wait 24 hours after full-dose LMWH, 12 hours after low-dose LMWH, and 4 to 6 hours after low-dose heparin.':'The anticoagulant of choice. It does not cross the placenta.']:d<.5?['care','When to restart depends on the dose, the bleeding and any epidural. Agree the hour with obstetrics and anesthesia.']:['ok','Safe with breastfeeding.'])],
 ['Warfarin',...(p?(w<=13?['no','Causes birth defects in the first trimester, most of all in weeks 6 to 12. A mechanical valve is the exception to discuss with the heart team: heparin is safer for the baby but protects the mother less. Warfarin at 5 mg a day or less carries less risk than a higher dose, but babies are still lost or harmed. See the table below.']:w>=36?['no','The baby is anticoagulated too and can bleed at birth. Change to heparin, and stop warfarin at least 5 days before any planned procedure.']:['care','Only for selected patients, such as those with a mechanical valve, and preferably under 5 mg a day. It crosses the placenta, so some risk to the baby remains even at that dose.']):['ok','Safe with breastfeeding.'])],
 ['DOACs',...(p?['no','Not enough data in pregnancy. Use LMWH.']:['care','Fine if she is not breastfeeding. If she is, use LMWH or warfarin. Avoid apixaban above all, because too much of it reaches the milk.'])],
 ['Statin',...(p?['care','Most women should stop when they become pregnant. After a stroke the risk is high enough that continuing can be considered, case by case. Studies have not shown more birth defects, but that does not prove it is safe.']:['care','Not advised while breastfeeding. Many can wait until it ends. If she cannot, discuss formula.'])],
 ['Labetalol or nifedipine',...['ok',p?'160 systolic or 110 diastolic, either one, confirmed within 15 minutes, is an emergency. Treat within 30 to 60 minutes: labetalol or hydralazine into the vein, or fast-acting nifedipine by mouth. The goal for chronic high pressure is below 140/90.':'The same emergency rule as in pregnancy: 160 systolic or 110 diastolic, either one, confirmed within 15 minutes. Treat within 30 to 60 minutes.']],
 ['Levetiracetam or lamotrigine',...(p?['ok','For seizures that are not eclampsia, when a daily drug is needed. Blood levels can fall as pregnancy goes on, so check them and adjust the dose. Add at least 0.4 mg of folic acid a day.']:['ok','Most seizure drugs can be used with breastfeeding. Watch the baby for sleepiness and poor feeding. If the dose went up in pregnancy, review it now.'])],
 ['Valproate',...(p?['no','Avoid it whenever another drug can do the job. It carries the highest risk of birth defects among seizure drugs and is linked to a lower IQ in the child. If she already takes it, do not stop it suddenly: call her neurologist now.']:['care','Not a first choice, because another pregnancy may follow. If she needs it, plan reliable birth control.'])],
 ['ACE inhibitor or ARB',...(p?['no','Harms the baby. The same goes for spironolactone.']:['care','Enalapril is safe with breastfeeding. There is less data on lisinopril and on the ARBs.'])],
 ['CT and CT angiogram',...['ok',p?'Do them. The dose to the baby from a head scan is tiny, 0.1 mGy at most. No lead apron on the belly, because it can raise the dose.':'Do them. Breastfeeding can continue.']],
 ['Gadolinium',...(p?['care','Only if the answer cannot wait and she needs it. It crosses the placenta. MRI, MRA and MRV work without it.']:['ok','Can be used. Breastfeeding can continue.'])]];
}
