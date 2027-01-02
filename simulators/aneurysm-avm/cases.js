import { MRA, DSA } from './geometry.js?v=20261230rev14';
export { MRA, DSA };

export const SITES = { mca: ['Middle cerebral artery', 'Where the main trunk divides'], acom: ['Anterior communicating artery', 'In the midline, between the two anterior cerebral arteries'], peri: ['Distal anterior cerebral artery', 'In the midline, higher up, near the corpus callosum'], ica: ['Internal carotid artery', 'On the siphon or at its top'], pcom: ['Posterior communicating artery', 'On the back wall of the carotid'], bas: ['Basilar artery', 'In the midline at the back'] };

// pub and age: size and age in the table published with the dataset (Di Noto 2023, supplement 1).
// size: longest width measured on the close view. cal: the picture and the two ends of that line, in mm from the middle.
export const FIND = [
  { id: '471', site: 'mca', side: 'left', mm: 6, pub: 5.7, age: 60, cal: [16, -3.4, .1, 2.6, .1], shape: 'smooth',
    where: 'It sits at the first division of the left middle cerebral artery, where the blood stream hits the wall.',
    mean: 'It is under 7 mm, so PHASES gives no points for size and 2 for the site. In UCAS, a Japanese cohort, middle cerebral aneurysms of 5 to 6 mm ruptured at 0.31% a year (95% CI 0.10 to 0.96).', lab: 'mca' },
  { id: '104', site: 'acom', mm: 6, pub: 7.5, age: 49, cal: [20, .3, -4.9, -1.9, 1.2],
    where: 'It rises from the anterior communicating artery. The broad gray bands on this scan are veins, not a malformation.',
    mean: 'On this view it is as small as the one before, but the site counts more: PHASES gives 4 points here. The size matters too. At this site in UCAS, aneurysms of 5 to 6 mm ruptured at 0.75% a year (95% CI 0.28 to 2.02) and those of 7 to 9 mm at 1.97% (0.82 to 4.76). The published 7.5 mm belongs to the second group. Few of them ruptured, so the intervals are wide and overlap.', lab: 'acom' },
  { id: '151', none: true, look: 'The dataset lists this person in the group without aneurysms, and none shows on these views. That is not a guarantee: a small one can be missed. The looping carotids and the crowded branches of the middle cerebral arteries can look like small sacs. Turn the picture: a loop usually opens up. If it does not, look for the artery that leaves it.' },
  { id: '336', site: 'ica', side: 'right', mm: 13, pub: 14, age: 48, cal: [16, 0, -8.6, -1.2, 4.7], shape: 'irregular',
    where: 'It sits at the top of the right carotid, where it divides. Its outline is uneven and narrows to a point at the top, seen best from the front.',
    mean: 'Size and shape both count. In UCAS, 10 to 24 mm aneurysms ruptured about 9 times as often as 3 to 4 mm ones. PHASES gives 6 points for this size but does not include shape.', lab: 'ica' },
  { id: '408', site: 'mca', side: 'right', mm: 5, pub: 5.8, age: 42, cal: [20, -.3, -3.1, -.1, 1.7], shape: 'smooth',
    where: 'It is small and hides among the branches of the right middle cerebral artery. From some angles a branch lies across it.',
    mean: 'At 5 mm it is typical: in UCAS the average aneurysm measured 5.7 mm. A low rate is not zero. Many ruptured aneurysms are small, because small ones are so common. One millimeter less would put this one in a lower UCAS group, so do not read the exact rate too closely.', lab: 'mca' },
  { id: '473', site: 'peri', mm: 8, pub: 6.7, age: 74, cal: [20, -1.1, -4.1, 1.9, 3.7], more: 'The sac is long and mostly smooth. No separate second sac shows.',
    where: 'It is far from the circle of Willis, at a division of the distal anterior cerebral artery, probably where the pericallosal and callosomarginal arteries part. These pictures do not settle the exact branch or the side. Look all the way to the top of the picture.',
    mean: 'PHASES gives 3 points for size at 8 mm and none at 6.7 mm. It has no separate item for this far branch. The whole anterior cerebral artery, with the anterior communicating artery, gets 4.', lab: 'peri' },
  { id: '134', none: true, look: 'The dataset lists this person in the group without aneurysms, and none shows on these views. That is not a guarantee: a small one can be missed. Where two arteries cross, a single view can show a bright dot. It usually comes apart when you turn the picture.' },
  { id: '417', site: 'ica', side: 'left', mm: 9, pub: 13, age: 75, cal: [12, .8, -4.8, .5, 4.4], more: 'This is the size on this view only. The carotid covers part of the sac, and its longest line runs at a slant. The outline cannot be judged here, because vessels overlap it and its signal is low.',
    where: 'It lies inside the bend of the left carotid siphon and looks gray, not white. Slow or swirling blood gives less signal on this type of scan and may be the reason. A clot in part of the sac cannot be ruled out from this picture. Nor can the exact segment of the carotid be told.',
    mean: 'Size alone is not settled: PHASES gives 3 points at 9 mm and 6 at 13 mm. The site is not settled either. This scan does not show where the carotid passes through the dura. An aneurysm below that point, inside the cavernous sinus, lies outside the subarachnoid space. UCAS left such aneurysms out for that reason, and these rates do not fit them. The authors of the dataset gave this aneurysm no risk group either. So this case does not open in the aneurysm lab.' },
  { id: '452', age: '33 or 34', many: ['Right carotid, 2.3 mm', 'Right middle cerebral artery, 2.6 mm', 'Distal anterior cerebral artery, 3.1 mm'], pubs: [2.3, 2.6, 3.1],
    cals: [[18, -2.93, 1.12, 2.23, -1.96], [20, -2.65, .28, 2.32, -.28], [6, -.22, -2.46, -.06, 1.03]], mms: [6, 5, 3.5],
    notes: ['Too long. This line is about 6 mm because it spans the whole widened carotid. The published table lists the aneurysm as 2.3 mm.', 'Too long. This line is about 5 mm because it takes in the branches beside the sac. The published table lists the aneurysm as 2.6 mm.', 'Close. This sac stands clear of its artery, so the line from neck to top is about 3.5 mm. The published table lists 3.1 mm.'],
    where: 'These sizes come from the table published with the dataset. All three are small. Once you see one aneurysm, keep looking. In one series of 557 people with aneurysms, about one in four had more than one.',
    mean: 'PHASES can be worked out for each aneurysm on its own. Age and blood pressure are the same for all three, but the site differs. It has no item for having several, and the three results cannot be added up.' },
  { id: '132', fusi: true, site: 'bas', mm: 7, len: 11, age: 41, more: 'The published table lists 3.5 mm and does not say how it was measured. The artery below is about 3 mm wide, so that may be the extra width only.', cal: [2, -2.9, -2.1, 3.3, .7],
    where: 'The whole wall of the basilar artery bulges for about 11 mm. There is no neck and no sac.',
    mean: 'PHASES and ELAPSS were built from saccular aneurysms. They do not fit this one.' }
];

const DR = [['surface', 'Surface veins only', 'Toward the sagittal, transverse or sigmoid sinus'], ['deep', 'A deep vein', 'Internal cerebral, basal or precentral cerebellar vein, toward the vein of Galen']];
const GR = [['1', 'Grade I'], ['2', 'Grade II'], ['3', 'Grade III'], ['4', 'Grade IV'], ['5', 'Grade V']];
export const READ = [
  { id: 'a', name: 'On the surface', pics: [['sup-a', 'Front view'], ['sup-b', 'Side view']], src: 'arq', about: 'Left carotid injection.',
    steps: [{ tap: 'n', q: 'Tap the nidus, the tangle where arteries and veins meet.', say: 'The nidus is the dense tangle near the surface. The veins above it are already dark in the arterial phase. That early filling is the sign of a shunt.' },
      { q: 'Where does it drain?', o: DR, a: 'surface', say: 'The wide veins run up to the superior sagittal sinus.' },
      { q: 'The report puts it at 3 to 6 cm, in an eloquent area. Which Spetzler-Martin grade?', o: GR, a: '3', say: 'Size gives 2 points, the eloquent site 1, and surface drainage 0. The total is 3. The angiogram cannot show what the nearby cortex does. That comes from MRI.' },
      { q: 'Which of these raises its risk of bleeding?', o: [['size', 'Its size'], ['elo', 'Its eloquent site'], ['none', 'Neither has been shown to']], a: 'none', say: 'In the pooled studies, size was not clearly linked to bleeding, and an eloquent site is a matter of what surgery could damage.' }] },
  { id: 'b', name: 'Deep', pics: [['deep-a', 'Front view'], ['deep-b', 'Side view']], src: 'arq', about: 'Right carotid injection.',
    steps: [{ tap: 'n', q: 'Tap the nidus.', say: 'It lies in the basal ganglia. Small perforating arteries feed it, so its edge is less sharp than in the first case.' },
      { q: 'Where does it drain?', o: DR, a: 'deep', mark: 'v', say: 'The vein runs back in the midline, toward the vein of Galen. The paper reports deep drainage, but not whether all of the blood leaves that way.' },
      { q: 'It measures less than 3 cm. Which Spetzler-Martin grade?', o: GR, a: '3', say: 'Size gives 1 point, the basal ganglia count as eloquent for 1, and deep drainage adds 1. The total is 3.' },
      { q: 'The first case was also grade III. Is the bleeding risk the same?', o: [['same', 'Yes, the same grade means the same risk'], ['more', 'No, this one has more risk factors']], a: 'more', say: 'In pooled data on ruptured and unruptured AVMs, a deep site and drainage only through deep veins each went with about 2.4 times the bleeding rate. In MARS, on unruptured AVMs only, the deep site still counted (1.9 times), but the drainage did not clearly. The first case has neither. These are averages from groups, not a forecast for one person. The grade was made to predict the risk of surgery.' }] },
  { id: 'c', name: 'One thin vein', pics: [['vein', 'Front view']], src: 'arq', about: 'Left carotid injection. The arrow is from the original figure.',
    steps: [{ tap: 'n', q: 'Tap the nidus.', say: 'It is large and close to the surface. Most of it drains upward through surface veins.' },
      { q: 'The arrow marks one thin vein that runs to the midline. Does this count as deep drainage?', o: [['yes', 'Yes, 1 point'], ['no', 'No, most of the flow leaves by the surface']], a: 'yes', mark: 'v', say: 'For the grade, one deep vein is enough. Studies of bleeding mostly looked at something else: drainage only through deep veins.' },
      { q: 'Does this vein raise the risk of bleeding by itself?', o: [['yes', 'Yes, deep drainage always does'], ['no', 'That is not clear']], a: 'no', say: 'In pooled data, drainage only through deep veins went with 2.4 times the rate. Any deep drainage gave 1.3 times, which could be chance.' }] },
  { id: 'd', name: 'An 11-year-old', pics: [['child-a', 'Side view, carotid'], ['child-c', 'Side view, vertebral, later']], src: 'med', about: 'A girl with weakness on one side of the body. The AVM is in the right basal ganglia and thalamus, 3.0 cm wide, with no bleeding.',
    steps: [{ tap: 'n', q: 'Tap the nidus on either view.', say: 'The carotid and the vertebral arteries both feed it. One injection alone would miss part of it.' },
      { q: 'Look at the later picture. Where does it drain?', o: DR, a: 'deep', mark: 'v', say: 'Two veins lead to the vein of Galen. The upper one widens into a varix of 1.5 cm. That is a widened vein, not an aneurysm of an artery.' },
      { q: 'Which Spetzler-Martin grade?', o: GR, a: '4', say: '3.0 cm falls in the 3 to 6 cm band, for 2 points. The thalamus is eloquent for 1, and deep drainage adds 1. The authors also graded it IV. The size is borderline: just under 3 cm would make it III. The bleeding rates in this simulator come mostly from adults, so do not apply them to a child.' }] },
  { id: 'e', name: 'After a bleed', pics: [['rup-b', 'Side view, vertebral']], src: 'cmj', about: 'A 44-year-old man with a sudden severe headache. CT showed a hemorrhage in the right temporo-occipital region.',
    steps: [{ tap: 'n', q: 'Tap the nidus.', say: 'It is small and lies at the back, at the end of a widened artery.' },
      { q: 'Which artery is the main feeder?', o: [['pca', 'Posterior cerebral artery'], ['pica', 'Posterior inferior cerebellar artery'], ['mma', 'Middle meningeal artery']], a: 'pca', mark: 'f', say: 'The posterior cerebral artery is wider than its neighbors because it carries the shunt. Branches of the middle cerebral artery also fed it, seen on another injection.' },
      { q: 'What does the bleed say about the years ahead?', o: [['up', 'A higher yearly risk than if it had not bled'], ['no', 'Nothing, each year is the same for all AVMs'], ['down', 'A lower risk, the weak spot has sealed']], a: 'up', say: 'In two pooled studies, AVMs that had bled did so again at 4.5% and 4.8% a year. In MARS, those that had not bled did so at 1.4 per 100 person-years. These are averages over years. A fresh bleed like this one is an emergency, and they say nothing about the first days.' }] },
  { id: 'f', name: 'A large feeder', pics: [['fed-a', 'Front view'], ['fed-b', 'Side view']], src: 'fsu', about: 'A 21-year-old with a hemorrhage in the parietal lobe. The authors graded this AVM IV.',
    steps: [{ tap: 'n', q: 'Tap the nidus.', say: 'It is large and compact, near the midline.' },
      { q: 'Which artery is the main feeder?', o: [['aca', 'Anterior cerebral artery'], ['mca', 'Middle cerebral artery'], ['ach', 'Anterior choroidal artery']], a: 'aca', mark: 'f', say: 'On the side view it curves forward and up in the midline, then turns back to the nidus. It is as wide as the carotid. This one injection does not rule out other feeders.' },
      { q: 'What does grade IV predict?', o: [['bleed', 'A high chance of another bleed'], ['surg', 'A high risk with surgery']], a: 'surg', say: 'Higher grades went with more new deficits after surgery. For bleeding, what counts here is that it has already bled.' }] },
  { id: 'g', name: 'Aneurysms too', pics: [['flow-a', 'Side view'], ['flow-d', 'Front view']], src: 'fsg', about: 'A 66-year-old woman with a ruptured aneurysm elsewhere. This injection of the left carotid was a further finding.',
    steps: [{ tap: 'n', q: 'Tap the nidus.', say: 'The nidus is small and high, behind the central sulcus.' },
      { tap: 'a', many: 2, q: 'Two aneurysms sit on the artery that feeds it. Tap both on the side view.', say: 'They measured 20 mm and 8 mm. Both lie on the feeding branch of the middle cerebral artery. High flow through the shunt is thought to cause such aneurysms.' },
      { q: 'What do such aneurysms mean for bleeding?', o: [['up', 'They go with a higher risk'], ['no', 'They do not matter']], a: 'up', say: 'AVMs with an aneurysm bled at 1.8 times the rate of those without in pooled data, and 1.7 times in MARS. MARS counted associated arterial aneurysms in general, not only those on a feeder. The bleed can come from either one. Her own hemorrhage came from an aneurysm on another artery, so it does not count as a bleed from this AVM.' },
      { q: 'The authors gave 1 point for size and none for drainage or site. Would every reader agree?', o: [['yes', 'Yes, the angiogram settles it'], ['no', 'No, the site is open to debate']], a: 'no', say: 'The published points make it grade I. The authors place it in the postcentral gyrus. If the nidus reaches the sensorimotor cortex, which the original scale lists as eloquent, it is grade II. This angiogram cannot settle that. It takes MRI, and sometimes mapping of function.' }] }
];
export const SOURCES = { arq: ['Batista et al., 2022', '10.1590/0004-282X-ANP-2020-0291'], med: ['Li et al., 2019', '10.1097/MD.0000000000018418'], cmj: ['Smrcka et al., 2021', '10.3325/cmj.2021.62.353', '2.5'], fsu: ['Sousa et al., 2016', '10.3389/fsurg.2016.00037'], fsg: ['Andereggen et al., 2022', '10.3389/fsurg.2022.860416'] };

// Sites for the drawn aneurysm: neck in mm on angiogram 151, and the direction the sac points.
export const LAB = {
  mca: { n: 'Middle cerebral artery, first division', g: 'mca', p: [-26, 17, 49], d: [-.8, .3, -.5] },
  acom: { n: 'Anterior communicating artery', g: 'aca', p: [0, 11.5, 55], d: [0, .6, .8] },
  peri: { n: 'Distal anterior cerebral artery', g: 'aca', p: [2, 32, 75.5], d: [0, .95, .3] },
  top: { n: 'Top of the carotid', g: 'ica', p: [-14.5, 8.5, 52.5], d: [-.1, .1, 1] },
  oph: { n: 'Carotid, near the ophthalmic artery', g: 'ica', p: [-8, 12, 45.5], d: [.5, .6, .7] },
  pcom: { n: 'Posterior communicating artery', g: 'pcom', p: [-9, 3.5, 47.5], d: [-.5, -.8, -.4] },
  bas: { n: 'Basilar tip', g: 'post', p: [0, -7.5, 44], d: [0, -.1, 1] }
};
export const AVM_SITES = {
  frontal: { n: 'Front of the frontal lobe', e: 0, why: 'This spot is away from motor and speech cortex, so not eloquent. Other parts of the frontal lobe are.' },
  motor: { n: 'Motor cortex', e: 1, why: 'Sensorimotor cortex is eloquent.' },
  language: { n: 'Language area', e: 1, why: 'Language cortex is eloquent. Here it is on the left, near the angular gyrus.' },
  temporal: { n: 'Front of the temporal lobe', e: 0, why: 'This spot, at the front on the right, is not eloquent. Language can be on the right in some people.' },
  visual: { n: 'Visual cortex', e: 1, why: 'Primary visual cortex is eloquent.' },
  deep: { n: 'Basal ganglia', e: 1, deep: 1, why: 'The internal capsule, thalamus and hypothalamus are eloquent on the scale. A lesion here borders on them.' },
  cerebellum: { n: 'Cerebellar hemisphere', e: 0, cb: 1, why: 'The surface of the hemisphere is not eloquent. The deep nuclei, the peduncles and the brainstem are. Here, veins of the hemisphere that lead to the straight or transverse sinus count as surface drainage.' }
};
