(function(){'use strict';
const r=(t,doi)=>`${t}. <a href="https://doi.org/${doi}">doi:${doi}</a>`;
window.REFS=[
r('Hacke W. \'Malignant\' middle cerebral artery territory infarction: clinical course and prognostic signs. Arch Neurol. 1996;53:309-315','10.1001/archneur.1996.00550040037012'),
r('Qureshi AI, et al. Timing of neurologic deterioration in massive middle cerebral artery infarction: a multicenter review. Crit Care Med. 2003;31:272-277','10.1097/00003246-200301000-00043'),
r('Ropper AH. Lateral displacement of the brain and level of consciousness in patients with an acute hemispheral mass. N Engl J Med. 1986;314:953-958','10.1056/NEJM198604103141504'),
r('Ross DA, et al. Brain shift, level of consciousness, and restoration of consciousness in patients with acute intracranial hematoma. J Neurosurg. 1989;71:498-502','10.3171/jns.1989.71.4.0498'),
r('Pullicino PM, et al. Mass effect and death from severe acute stroke. Neurology. 1997;49:1090-1095','10.1212/wnl.49.4.1090'),
r('Frank JI. Large hemispheric infarction, deterioration, and intracranial pressure. Neurology. 1995;45:1286-1290','10.1212/wnl.45.7.1286'),
r('Poca MA, et al. Monitoring intracranial pressure in patients with malignant middle cerebral artery infarction: is it useful?. J Neurosurg. 2010;112:648-657','10.3171/2009.7.JNS081677'),
r('Wijdicks EFM, et al. Recommendations for the management of cerebral and cerebellar infarction with swelling: a statement for healthcare professionals from the American Heart Association/American Stroke Association. Stroke. 2014;45:1222-1238','10.1161/01.str.0000441965.15164.d6'),
r('Thomalla G, et al. Prediction of malignant middle cerebral artery infarction by magnetic resonance imaging within 6 hours of symptom onset: a prospective multicenter observational study. Ann Neurol. 2010;68:435-445','10.1002/ana.22125'),
r('Oppenheim C, et al. Prediction of malignant middle cerebral artery infarction by diffusion-weighted imaging. Stroke. 2000;31:2175-2181','10.1161/01.str.31.9.2175'),
r('Kasner SE, et al. Predictors of fatal brain edema in massive hemispheric ischemic stroke. Stroke. 2001;32:2117-2123','10.1161/hs0901.095719'),
r('Wu S, et al. Early prediction of malignant brain edema after ischemic stroke: a systematic review and meta-analysis. Stroke. 2018;49:2918-2927','10.1161/STROKEAHA.118.022001'),
r('Miao J, et al. Predictors of malignant cerebral edema in cerebral artery infarction: a meta-analysis. J Neurol Sci. 2020;409:116607','10.1016/j.jns.2019.116607'),
r('Minnerup J, et al. Prediction of malignant middle cerebral artery infarction using computed tomography-based intracranial volume reserve measurements. Stroke. 2011;42:3403-3409','10.1161/STROKEAHA.111.619734'),
r('Park J, et al. Timely assessment of infarct volume and brain atrophy in acute hemispheric infarction for early surgical decompression: strict cutoff criteria with high specificity. Acta Neurochir (Wien). 2012;154:79-85','10.1007/s00701-011-1178-z'),
r('Dhar R, et al. Hemispheric CSF volume ratio quantifies progression and severity of cerebral edema after acute hemispheric stroke. J Cereb Blood Flow Metab. 2021;41:2907-2915','10.1177/0271678X211018210'),
r('Schleicher RL, et al. Analysis of brain edema in RHAPSODY. Int J Stroke. 2024;19:68-75','10.1177/17474930231187268'),
r('Ong CJ, et al. Enhanced detection of edema in malignant anterior circulation stroke (EDEMA) score: a risk prediction tool. Stroke. 2017;48:1969-1972','10.1161/STROKEAHA.117.016733'),
r('Foroushani HM, et al. Accelerating prediction of malignant cerebral edema after ischemic stroke with automated image analysis and explainable neural networks. Neurocrit Care. 2022;36:471-482','10.1007/s12028-021-01325-x'),
r('Hornig CR, et al. Space-occupying cerebellar infarction. Clinical course and prognosis. Stroke. 1994;25:372-374','10.1161/01.str.25.2.372'),
r('Wang Y, et al. Rate of infarct–edema growth on CT predicts need for surgical intervention and clinical outcome in patients with cerebellar infarction. Neurocrit Care. 2022;36:1011-1021','10.1007/s12028-021-01414-x'),
r('Broocks G, et al. Early prediction of malignant cerebellar edema in posterior circulation stroke using quantitative lesion water uptake. Neurosurgery. 2021;88:531-537','10.1093/neuros/nyaa438'),
r('Stokum JA, et al. Molecular pathophysiology of cerebral edema. J Cereb Blood Flow Metab. 2016;36:513-538','10.1177/0271678X15617172'),
r('Becker H, et al. CT fogging effect with ischemic cerebral infarcts. Neuroradiology. 1979;18:185-192','10.1007/BF00345723'),
r('Prabhakaran S, et al. 2026 guideline for the early management of patients with acute ischemic stroke: a guideline from the American Heart Association/American Stroke Association. Stroke. 2026;57:e316-e436','10.1161/STR.0000000000000513'),
r('Vahedi K, et al. Early decompressive surgery in malignant infarction of the middle cerebral artery: a pooled analysis of three randomised controlled trials. Lancet Neurol. 2007;6:215-222','10.1016/S1474-4422(07)70036-4'),
r('Vahedi K, et al. Sequential-design, multicenter, randomized, controlled trial of early decompressive craniectomy in malignant middle cerebral artery infarction (DECIMAL trial). Stroke. 2007;38:2506-2517','10.1161/STROKEAHA.107.485235'),
r('Jüttler E, et al. Decompressive surgery for the treatment of malignant infarction of the middle cerebral artery (DESTINY): a randomized, controlled trial. Stroke. 2007;38:2518-2525','10.1161/STROKEAHA.107.485649'),
r('Hofmeijer J, et al. Surgical decompression for space-occupying cerebral infarction (the hemicraniectomy after middle cerebral artery infarction with Life-threatening edema trial [HAMLET]): a multicentre, open, randomised trial. Lancet Neurol. 2009;8:326-333','10.1016/S1474-4422(09)70047-X'),
r('Jüttler E, et al. Hemicraniectomy in older patients with extensive middle-cerebral-artery stroke. N Engl J Med. 2014;370:1091-1100','10.1056/NEJMoa1311367'),
r('Reinink H, et al. Surgical decompression for space-occupying hemispheric infarction: a systematic review and individual patient meta-analysis of randomized clinical trials. JAMA Neurol. 2021;78:208-216','10.1001/jamaneurol.2020.3745'),
r('Geurts M, et al. Surgical decompression for space-occupying cerebral infarction: outcomes at 3 years in the randomized HAMLET trial. Stroke. 2013;44:2506-2508','10.1161/STROKEAHA.113.002014'),
r('Sheth KN, et al. Intravenous glibenclamide for cerebral oedema after large hemispheric stroke (CHARM): a phase 3, double-blind, placebo-controlled, randomised trial. Lancet Neurol. 2024;23:1205-1213','10.1016/S1474-4422(24)00425-3'),
r('Rahme R, et al. Decompressive hemicraniectomy for malignant middle cerebral artery territory infarction: is life worth living?. J Neurosurg. 2012;117:749-754','10.3171/2012.6.JNS111140')];
const c=n=>`<a href="#refs">[${n}]</a>`;
window.SIGNS=[
['Diffusion MRI lesion over 82 mL','Within 6 h',`Specificity 98%, sensitivity 52%. 140 patients with a blocked MCA main stem ${c(9)}`],
['Diffusion MRI lesion over 145 mL','Within 14 h',`Sensitivity 100%, specificity 94%. Only 28 patients, all with a blocked MCA or carotid T ${c(10)}`],
['Dark area over half the MCA territory','First CT',`Odds ratio about 5 in a pooled analysis of 420 patients ${c(12)}, and 6 for fatal edema in 201 patients with a large MCA stroke ${c(11)}`],
['ACA or PCA territory infarcted too','Early CT',`Odds ratio 3.3 for fatal edema in the same 201 patients ${c(11)}`],
['Lesion with low blood volume on perfusion CT, divided by all fluid: 0.92','On arrival',`Sensitivity and specificity 96%. 52 patients with a blocked carotid T or MCA main stem ${c(14)}`],
['Infarct over 220 mL, or shift over 3.7 mm','CT at 24 h',`Specificity 100% and 98%. 50 patients without marked atrophy ${c(15)}`],
['Fluid on the infarct side less than half that of the other side','CT at 24 h',`Sensitivity 90%, specificity 82%, among patients whose infarct took over a third of the hemisphere ${c(16)}`],
['Pineal shift of 4 mm or more','Within 48 h',`Specificity 89%, sensitivity 46% for death within 14 days, 62 patients with infarcts or hemorrhages ${c(5)}`],
['Younger age, higher NIHSS','At arrival',`Both more common with malignant edema in pooled studies ${c(12)} ${c(13)}`]];
window.KINDS=[['part','Part of the MCA'],['mca','Whole MCA'],['ica','MCA and ACA'],['cbl','Cerebellum']];
window.BRAINS_UI=[['young','Tight brain'],['old','Shrunken brain']];
/* landmarks in grid voxels: z up, y back, x toward the patient's left */
window.MARKS={
young:{range:[34,140],cor:[80,175],coronal:122,axial:{part:96,mca:96,ica:96,cbl:46},
  dark:{part:[84,100,150],mca:[78,118,150],ica:[78,118,150],cbl:[48,172,128]},
  sulci:[112,107,157],horn:[96,107,113],septum:[96,109,107],sepLine:[[50,110],[202,102]],pineal:[78,141,104],pinLine:[[52,110],[207,102]],
  uncus:[62,112,122],atrium:[89,151,85],fourth:[45,151,104],cistern:[66,150,103]},
old:{range:[34,148],cor:[70,165],coronal:112,axial:{part:104,mca:104,ica:104,cbl:46},
  dark:{part:[92,92,150],mca:[86,105,152],ica:[86,105,152],cbl:[46,155,128]},
  sulci:[112,85,153],horn:[104,88,113],septum:[104,91,105],sepLine:[[42,104],[183,110]],pineal:[86,129,109],pinLine:[[55,107],[192,115]],
  uncus:[62,104,130],atrium:[98,140,92],fourth:[46,131,113],cistern:[70,138,111]}};
const mm=x=>x<.5?'on the midline':`≈ ${Math.round(x)} mm across`,pc=x=>Math.round((1-x)*100);
const closed=x=>pc(x)<8?'open':pc(x)>88?'closed':`${pc(x)}% smaller`;
const fossa=r=>r.squeeze<.02?'open':`${Math.round(r.squeeze*100)}% less fluid`;
/* id, name, what it means, status text */
window.FINDS={
hemi:[
 ['dark','The infarct turns dark','Water makes it darker, and gray and white matter look alike.',r=>r.dark<.05?'not yet':r.dark<.35?'faint':r.dark<.8?'clear':'very clear'],
 ['sulci','Sulci close','The first fluid to go is the fluid next to the infarct.',r=>closed(r.sulci)],
 ['horn','The ventricle is squeezed','The lateral ventricle on the side of the infarct flattens.',r=>closed(r.left)],
 ['septum','The septum crosses the midline','Measured from a line between the two ends of the falx.',r=>mm(r.septum)],
 ['pineal','The pineal gland moves','The shift that goes with sleepiness.',r=>mm(r.pineal)],
 ['uncus','The temporal lobe crowds the midbrain','The uncus moves toward the edge of the tentorium. The cistern beside the brainstem can widen at first, as the brainstem is pushed away, and close late.',r=>r.fossa>.93?'room left':r.fossa>.82?'crowded':'tight'],
 ['atrium','The other ventricle','Pressure on the third ventricle can block its outflow. Then it widens while everything else shrinks.',r=>r.right>1.06?`${Math.round(r.right*100-100)}% wider`:r.right<.92?`${pc(r.right)}% smaller`:'unchanged']],
cbl:[
 ['dark','The infarct turns dark','Often faint at first, because bone on both sides blurs this region on CT.',r=>r.dark<.05?'not yet':r.dark<.35?'faint':r.dark<.8?'clear':'very clear'],
 ['fourth','The fourth ventricle is pushed and narrowed','It lies between the cerebellum and the pons. The number is for all the fluid in the posterior fossa, not for this ventricle alone.',r=>fossa(r)],
 ['cistern','The cistern behind the midbrain fills','A sign that the cerebellum is pushing up through the tentorium.',()=>''],
 ['atrium','The ventricles above widen','Fluid backs up when its way out through the fourth ventricle is pressed.',r=>r.vent>1.015?`${Math.round(r.vent*100-100)}% larger`:r.vent<.985?`${Math.round(100-r.vent*100)}% smaller`:'unchanged']]};
window.STAGES=[
['Minutes','Normal','<h3>Before the stroke</h3><p>Pumps driven by ATP keep sodium outside the cells. The capillary wall lets little salt and protein through, so little extra water follows.</p>'],
['Minutes to hours','Cells swell','<h3>Cytotoxic edema</h3><p>Without ATP the pumps stop. Sodium enters the cells and water follows, mostly into astrocytes. Water only changes place, from outside the cells to inside, so the brain does not swell yet. This is the early bright signal on diffusion MRI, when CT may still look normal.</p>'],
['Hours to a day','Salt and water cross','<h3>Ionic edema</h3><p>The space outside the cells is now short of sodium. The capillary lining, still closed to protein, passes sodium in from the blood, and water follows. New water has entered the brain: this is where the brain starts to swell and CT darkens.</p>'],
['Days 1 to 5','The wall leaks','<h3>Vasogenic edema</h3><p>The capillary wall opens and plasma protein leaks out, drawing more water behind it. The edema peaks. It needs blood flow at the edges of the infarct to supply the water.</p>'],
['In some patients','Blood escapes','<h3>Hemorrhagic transformation</h3><p>In some infarcts the wall breaks down altogether and red cells get out too. Many never bleed. Blood adds its own volume to the edema.</p>'],
['Weeks','It drains','<h3>Resolution</h3><p>Water and debris are cleared. Around the second and third week the infarct can match normal brain on CT and almost disappear, which is called fogging '+c(24)+'. Later, lost tissue leaves a space, and the midline can drift toward the infarct.</p>']];
})();
