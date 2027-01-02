// Turns the solved flow into words. Every line follows from the numbers in flow.js, so any mix of settings gets its own text.
import { solve, classify, strain } from './flow.js?v=20261229use';
const c = n => ` <a class="cite" href="#r${n}">${n}</a>`;
const VEIN = { lab: 'the vein of Labbé', ana: '', smc: 'the Sylvian vein', tro: 'the vein of Trolard', bvr: 'the basal vein', icv: 'the internal cerebral veins', fro: 'the frontal veins', orb: '', unc: '', lmv: '', ver: 'the vermian vein', brg: '' };
export const LEVELS = [['open', 'Open'], ['narrow', 'Narrow'], ['closed', 'Closed']];

// Each place: its controls and a few steps to walk through.
export const PLACES = [
  { id: 'ts', name: 'Behind the ear', full: 'Left transverse and sigmoid sinus', a: 'Way down to the neck (sigmoid sinus)', b: 'Way back to the middle (transverse sinus)', hole: true,
    steps: [['Both ways open', { size: 'small', a: 'open', b: 'open' }], ['The way down narrows', { size: 'large', a: 'narrow', b: 'open' }], ['Both ways narrow', { size: 'large', a: 'narrow', b: 'narrow' }], ['Sealed at both ends', { size: 'large', a: 'closed', b: 'closed' }], ['Hole in a brain vein', { size: 'large', hole: 'vein' }], ['The vein balloons', { size: 'large', hole: 'vein', balloon: true }]] },
  { id: 'cav', name: 'Behind the eye', full: 'Left cavernous sinus', a: 'Way back (petrosal sinuses)', b: 'Way forward (eye vein)',
    steps: [['Way back open', { size: 'small', a: 'open', b: 'open' }], ['Way back closed', { size: 'small', a: 'closed', b: 'open' }], ['Eye vein narrow too', { size: 'large', a: 'closed', b: 'narrow' }]] },
  { id: 'sss', name: 'Top of the head', full: 'Superior sagittal sinus', a: 'Sagittal sinus behind the hole', b: 'Both transverse sinuses',
    steps: [['Everything open', { size: 'small', a: 'open', b: 'open' }], ['Both sides narrow', { size: 'small', a: 'open', b: 'narrow' }], ['Closed behind the hole', { size: 'large', a: 'closed', b: 'open' }]] },
  { id: 'fro', name: 'Above the nose', full: 'Front of the skull base (ethmoidal)', a: 'Where the vein joins the sagittal sinus',
    steps: [['Small hole', { size: 'small', a: 'open' }], ['Large hole, narrow end', { size: 'large', a: 'narrow' }], ['The vein balloons', { size: 'large', a: 'narrow', balloon: true }]] },
  { id: 'ver', name: 'Deep in the middle', full: 'Tentorium, near the straight sinus', a: 'Straight sinus',
    steps: [['Straight sinus open', { size: 'small', a: 'open' }], ['Straight sinus closed', { size: 'large', a: 'closed' }], ['The vein balloons', { size: 'large', a: 'open', balloon: true }]] },
  { id: 'pet', name: 'Beside the brainstem', full: 'Petrous ridge', a: 'Way out to the petrosal sinus', b: 'Way up to the deep veins',
    steps: [['Ways out open', { size: 'small', a: 'open', b: 'open' }], ['Only the way up is left', { size: 'small', a: 'closed', b: 'open' }], ['Only the cord is left', { size: 'large', a: 'closed', b: 'closed' }]] },
];
export const fresh = (site, s = {}) => ({ site, size: 'small', a: 'open', b: 'open', hole: 'sinus', balloon: false, ...s });

const RATE = {
  I: ['No bleeding seen', 'No bleed in 409 years of follow-up in pooled studies.' + c(3) + ' In one group, 2 of 23 people later drained into brain veins, about 1% a year.' + c(4)],
  II: ['About 6 bleeds per 100 patient-years', 'The estimate is loose: 95% confidence interval 0.1 to 19.' + c(3) + ' It counts bleeds only. New deficits come on top.'],
  III: ['About 10 bleeds per 100 patient-years', '95% confidence interval 4 to 20. The difference from type II could still be chance.' + c(3) + ' It counts bleeds only. New deficits come on top.'],
  IV: ['About 21 bleeds per 100 patient-years', 'For type III with a ballooned vein. The 95% confidence interval is very wide: 4 to 66.' + c(3) + ' It counts bleeds only. New deficits come on top.'],
  V: ['Mostly damage to the brainstem and cord', 'Of 37 patients, 25 came with a deficit and 5 with a bleed. One had both.' + c(8) + ' This is how they first came to a doctor. It is not a risk per year.'],
};
const TEXT = {
  I: ['The sinus copes', 'The extra blood leaves the usual way. The brain\'s own veins still empty into the sinus.'],
  IIa: ['Blood turns around in the sinus', 'The usual way out cannot take it all, so blood runs backward along the sinus and leaves by another route. The brain\'s veins still empty.'],
  IIb: ['Blood is pushed into the brain\'s veins', 'Pressure in the sinus is now above the pressure in the brain\'s veins.'],
  'IIa+b': ['Blood runs backward in the sinus and in the brain\'s veins', 'The sinus has turned around, and it is still not enough. Pressure in the sinus is now above the pressure in the brain\'s veins.'],
  III: ['A brain vein is the only way out', 'The hole opens straight into a vein on the brain. That vein was built for slow, low-pressure blood and now carries artery blood.'],
  IV: ['The brain vein has ballooned', 'Artery blood has stretched the wall of the vein. Doctors call this ectasia. It marks a fistula that bleeds more often.'],
  V: ['Blood runs down onto the spinal cord', 'With the ways up blocked, artery blood runs down the veins around the brainstem and cord. The swelling can sit far from the hole.'],
};

export function tell(state) {
  const r = solve(state), t = classify(r), s = strain(r), site = state.site; if (!t.on) return { r, t, s };
  let [head, what] = TEXT[t.cognard]; const veins = [...new Set(t.reflux.map(k => VEIN[k]).filter(Boolean))].slice(0, 3), list = veins.length > 1 ? veins.slice(0, -1).join(', ') + ' and ' + veins.at(-1) : veins[0];
  const back = r.flow.sov < -.1;
  if (site === 'cav' && t.cognard === 'IIa') { head = 'Blood runs forward into the eye vein'; what = 'The way back cannot take it all. The eye vein, which normally brings blood in from the orbit, now carries artery blood out into it.'; }
  if (t.trapped && t.cvd) { head = 'The sinus is sealed, so the brain\'s veins take everything'; what = 'Both ends of the sinus are closed. The pressure inside climbs until all of the blood is forced backward into the brain\'s veins.'; }
  if (t.cvd && list && !r.inVein) what += ` Blood runs backward in ${list}.`;
  if (r.inVein && site === 'ts') what += ' The vein\'s own mouth into the sinus is shut, so the blood goes up over the brain.';
  if (site === 'ver' && s.deep) what += ' The deep veins of both thalami share this exit, so they back up too.';
  const bed = [], add = (k, x) => bed.push([k, x]), ear = r.flow.sigL * r.share.sigL;
  if (site === 'ts') { if (ear > .55 * r.shunt) add('Left ear', 'A whoosh in time with the pulse. The fast blood runs just behind the ear.'); else add('Left ear', 'Less of the fast blood passes the ear, so the whoosh can change or fade. That is not a cure. A change in symptoms was often the first sign of a riskier type.' + c(4)); }
  if (site === 'pet' || site === 'fro') add('Ears', 'Usually no whoosh. Little of the blood passes near the ear.');
  if (site === 'cav') { if (back) add('Left eye', 'Red, bulging, watery eye. Double vision. The pressure in the eye can rise and sight can fail.'); else add('Left eye', state.b === 'closed' ? 'The eye can stay white, with only pain or double vision. A closed eye vein hides the fistula.' : 'Few or no signs, or double vision from the nerves in the cavernous sinus.'); }
  if (s.topP > 2.4) add('Whole head', 'Headache, swollen optic discs and fading sight. All of the brain\'s blood is leaving against higher pressure.');
  if (s.temporal && t.cvd) add('Left temporal lobe', s.temporal > 1 ? 'Lost words, trouble understanding, seizures. It can look like a stroke.' : 'Under strain. Seizures or word-finding trouble are possible.');
  if (s.sylvian) add('Left side of the brain', 'Weak right face or arm, seizures.');
  if (s.top) add('Top of the brain', 'Slowed thinking, seizures, weak legs.');
  if (s.frontal && site !== 'sss') add('Frontal lobe', 'Change in behavior, seizures. Many people notice nothing before a bleed.');
  if (s.deep) add(site === 'sss' ? 'Deep brain' : 'Both thalami', 'Sleepy, slow, forgetful. It can look like dementia that came on over weeks.');
  if (s.vermis) add('Cerebellum', 'Unsteady walking.');
  if (s.stem) add('Brainstem', 'Trouble swallowing and speaking, double vision, unsteadiness.');
  if (t.spinal) add('Spinal cord', 'Weak, numb legs and trouble passing urine that get worse over weeks.');
  if (!bed.length) add('Often nothing', 'Many are found by chance.');
  let note = '';
  if (t.trapped && t.cvd) note = 'Borden counted a sealed piece of sinus as type III, because brain veins are the only way out.' + c(2) + ' Cognard has no name for it. IIb is near, because the hole is in a sinus. One report called such a fistula Cognard IV.' + c(19);
  else if (site === 'cav') note = 'Fistulas here also have a scale of their own (Barrow), which goes by the feeding arteries. Cognard counted drainage into the eye vein alone as IIa, and warned that his scale leaves out the risk to the eye.' + c(1);
  else if (t.spinal) note = 'In this example the way down to the cord opens only when both other ways are tight. Real fistulas in other places can drain to the cord too.' + c(8) + ' Borden has no separate type for it. In Cognard\'s 12 patients, the 6 with a failing cord had drainage down to the chest or lower back. When it stopped at the neck, 5 of 6 had bled.' + c(1);
  else if (state.balloon && t.borden === 'II') note = 'A ballooned vein raises the risk in any fistula with drainage to brain veins, but only Cognard IV is named for it.' + c(7);
  const key = t.cognard === 'V' ? 'V' : t.cognard === 'IV' ? 'IV' : t.borden;
  const rate = [...RATE[key]]; if (t.cognard === 'IIa' && site !== 'cav') rate[1] += ' Of 27 people with type IIa, 8 had raised pressure in the head.' + c(1);
  return { r, t, s, head, what, bed, note, rate };
}
