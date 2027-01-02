// Boston criteria v2.0 (Charidimou et al., Lancet Neurol 2022, Table 2) as a pure function.
// Counts: ich, cmb, css, csah lobar; cssn siderosis touching a hematoma (not counted while that hematoma is there);
// dcmb, dich deep; cbl cerebellar cortex or vermis; cbd deep cerebellum. Levels: pvs, wmh 0 none, 1 below threshold, 2 above.
// ri: inflammatory edema, 1 one-sided, 2 both sides. cav, cal, vein: look-alikes. noswi, not2: images missing or unreadable.
// hage, sage: age of the hematoma and of the convexity blood; they change the pictures, never the category.
export const CATS = {
  definite: { name: 'Definite CAA', short: 'Definite', formal: true },
  support: { name: 'Probable CAA with supporting pathology', short: 'Probable + pathology', formal: true },
  probable: { name: 'Probable CAA', short: 'Probable', formal: true },
  possible: { name: 'Possible CAA', short: 'Possible', formal: true },
  mixed: { name: 'Mixed lobar and deep: outside the categories', short: 'Mixed' },
  outside: { name: 'Does not meet Boston v2.0', short: 'Not met' },
  unknown: { name: 'Cannot be classified: images missing', short: 'Cannot tell' },
};
export const PRES = {
  ich: 'Spontaneous ICH', tfne: 'Transient focal episodes', cog: 'Cognitive impairment or dementia', csah: 'Convexity subarachnoid hemorrhage alone',
  sub: 'Headache, seizures, drowsiness or behavior change over weeks', none: 'No symptoms (incidental)',
};
export const OTHER = {
  '': 'None found', trauma: 'Head trauma', transform: 'Hemorrhagic transformation of an infarct', avm: 'Vascular malformation', tumor: 'Hemorrhagic tumor',
  vasculitis: 'CNS vasculitis', sah: 'Another cause of sulcal blood (RCVS, venous thrombosis, aneurysm)', unrelated: 'Another disease that does not explain the bleeding',
};
export const BLANK = { age: 72, pres: 'cog', other: '', path: 'none', ich: 0, cmb: 0, css: 0, csah: 0, cssn: 0, pvs: 0, wmh: 0, dcmb: 0, dich: 0, cbl: 0, cbd: 0, cav: 0, cal: 0, vein: 0, ri: 0, noswi: 0, not2: 0, hage: 2, sage: 1 };
export const explains = s => !!s.other && s.other !== 'unrelated';

export function tally(s) {
  const beside = s.cssn && s.ich ? 1 : 0; // siderosis next to a lobar hematoma belongs to that hematoma
  const lobar = s.ich + s.cmb + s.css + s.csah + (s.cssn && !beside ? 1 : 0);
  const wm = (s.pvs > 1 ? 1 : 0) + (s.wmh > 1 ? 1 : 0);
  return { lobar, wm, deep: s.dcmb + s.dich, beside, ratio: s.dcmb ? s.cmb / s.dcmb : null };
}
const PL = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

// Leaves only what the available images can show.
export function visible(s) {
  const v = { ...s };
  if (s.noswi) for (const k of ['cmb', 'dcmb', 'css', 'cssn', 'cbl', 'cbd', 'cal', 'vein']) v[k] = 0;
  if (s.not2) { for (const k of ['pvs', 'wmh', 'ri']) v[k] = 0; if (s.sage === 0) v.csah = 0; }
  return v;
}

export function classify(s0) {
  const s = visible(s0);
  const t = tally(s), oth = explains(s), tissue = s.path !== 'none', mriPres = ['ich', 'tfne', 'cog'].includes(s.pres), anyPres = mriPres || s.pres === 'csah';
  let cat, why, detail = null;
  if (oth) {
    cat = 'outside'; why = 'Another cause explains the bleeding, so it cannot be counted as evidence of CAA.';
  } else if (s.pres === 'none') {
    cat = 'outside'; why = 'The criteria have not been validated in people without symptoms.';
  } else if (tissue && anyPres) {
    cat = s.path === 'autopsy' ? 'definite' : 'support';
    why = s.path === 'autopsy' ? 'Full post-mortem examination shows severe CAA with vasculopathy and no other diagnostic lesion.' : 'Evacuated hematoma or cortical biopsy shows some degree of CAA, with no other diagnostic lesion.';
  } else if (s.pres === 'sub') {
    cat = 'outside'; why = 'This is not one of the presentations the Boston criteria were built on. With edema on FLAIR, use the criteria for CAA-related inflammation instead.';
  } else if (s.age < 50) {
    cat = 'outside'; why = 'The MRI categories start at age 50. In a younger patient, ask about hereditary CAA and about childhood neurosurgery or cadaveric dura.';
  } else if (s.pres === 'csah') {
    const as = classify({ ...s, pres: 'tfne' });
    cat = 'outside'; why = 'Read to the letter, convexity bleeding is a listed presentation for the two tissue categories only.' + (as.cat === 'probable' || as.cat === 'possible' ? ` Ask about transient focal episodes, which often come with it: with those, this scan makes ${as.cat} CAA.` : '');
  } else if (t.deep && !(s.noswi && !s.dich)) {
    if (t.lobar) {
      // Charidimou 2027, table 3: siderosis or convexity blood names the subtype, with or without lobar microbleeds; otherwise a ratio of 4 or more
      cat = 'mixed';
      const sid = t.lobar > s.ich + s.cmb, high = t.ratio !== null && t.ratio >= 4, rt = high ? `a lobar to deep microbleed ratio of ${+t.ratio.toFixed(1)} (4 or more)` : '';
      detail = sid ? 'siderosis' : high ? 'lobar' : 'plain';
      why = 'A deep bleed rules out probable and possible CAA. ' + (sid
        ? `Still, ${s.css + s.cssn ? 'cortical superficial siderosis' : 'convexity blood'}${rt ? ' and ' + rt + ' support' : ' supports'} coexisting CAA.${rt ? ' Siderosis is the more specific of the two, so it names the group.' : ''} This is provisional.`
        : high ? `Still, ${rt} supports coexisting CAA, though less specifically than siderosis would. This is provisional.`
          : s.noswi
            ? 'Without a readable SWI or T2* scan, siderosis and microbleeds cannot be judged, so CAA stays open.'
          : t.ratio === null && s.cmb
            ? 'There is no siderosis, and the microbleed ratio cannot be calculated because there are no deep microbleeds. That leaves CAA open, not excluded.'
            : t.ratio === null
              ? 'There is no siderosis and there are no microbleeds, so neither provisional marker is met. That does not exclude coexisting CAA.'
              : 'Neither provisional marker is present, which does not exclude coexisting CAA.');
    } else {
      cat = 'outside'; why = 'Bleeding is deep only. This pattern points to arteriolosclerosis, usually with hypertension, instead of CAA.';
    }
  } else if (s.noswi) {
    cat = 'unknown'; why = 'Without a readable SWI or T2* scan, microbleeds and siderosis cannot be counted and deep bleeds cannot be ruled out. Not seen is not the same as absent.';
  } else if (t.lobar >= 2) {
    cat = 'probable'; why = `${t.lobar} strictly lobar hemorrhagic lesions and nothing deep.`;
  } else if (t.lobar === 1 && t.wm && !s.not2) {
    cat = 'probable'; why = 'One lobar hemorrhagic lesion plus a white matter feature.';
  } else if (t.lobar === 1) {
    cat = 'possible'; why = s.not2 ? 'One lobar hemorrhagic lesion makes at least possible CAA. T2 and FLAIR are missing, so a white matter feature that would lift it to probable cannot be ruled out.' : 'A single lobar hemorrhagic lesion with no white matter feature.';
  } else if (s.not2) {
    cat = 'unknown'; why = 'There is no bleed, and without T2 and FLAIR the white matter features cannot be judged. Possible CAA is neither met nor ruled out.';
  } else if (t.wm) {
    cat = 'possible'; why = t.wm === 2
      ? 'White matter features only. Two of them still make possible, not probable, because probable needs at least one lobar bleed.'
      : 'One white matter feature with no bleeding.';
  } else {
    cat = 'outside'; why = s.pvs || s.wmh ? 'White matter changes are present but below the thresholds, and there is no lobar bleed.' : 'No lobar hemorrhagic lesion and no white matter feature.';
  }

  // the checklist of the category reached; when none is reached, the checklist of possible CAA, the easiest to meet
  const R = (st, text, got = '') => ({ st, text, got }), ok = b => b ? 'ok' : 'no', wmGot = s.not2 ? 'white matter not assessed' : `${t.wm} white matter`, blood = s.noswi && !s.dich;
  let rules;
  if (cat === 'definite' || cat === 'support') rules = [
    R('ok', cat === 'definite' ? 'Severe CAA with vasculopathy at full autopsy' : 'Some degree of CAA in a biopsy or evacuated hematoma', 'tissue'),
    R('ok', 'ICH, transient focal episodes, convexity subarachnoid hemorrhage, or cognitive impairment or dementia', PRES[s.pres]),
    R('ok', 'No other diagnostic lesion', 'none found'),
    R('na', 'Minimum age', 'not required'), R('na', 'Lesion count on MRI', 'not required')];
  else {
    const top = [R(ok(s.age >= 50), 'Age 50 or over', `${s.age} years`), R(ok(mriPres), 'ICH, transient focal episodes, or cognitive impairment or dementia', PRES[s.pres])];
    const mid = cat === 'probable'
      ? [t.lobar >= 2 ? R('ok', 'Two or more strictly lobar hemorrhagic lesions', `${t.lobar} lobar`) : R('ok', 'One strictly lobar hemorrhagic lesion plus a white matter feature', `${t.lobar} lobar, ${wmGot}`),
        t.lobar >= 2 ? R('na', 'A white matter feature', 'not required') : R('na', 'A second lobar lesion', 'not required')]
      : [R(blood || (s.not2 && !t.lobar) ? 'q' : ok(t.lobar || (t.wm && !s.not2)), 'One strictly lobar hemorrhagic lesion, or at least one white matter feature', blood ? 'not assessed' : `${t.lobar} lobar, ${wmGot}`),
        ...(cat === 'possible' ? [R(s.not2 ? 'q' : 'ok', 'Does not reach probable CAA', s.not2 ? 'cannot be ruled out' : t.lobar ? 'no second finding' : 'no lobar bleed')] : [])];
    rules = [...top, ...mid, R(blood ? 'q' : ok(!t.deep), 'No deep hemorrhagic lesion', blood ? 'not assessed' : t.deep ? `${t.deep} deep` : 'none'), R(ok(!oth), 'No other cause of the bleeding', s.other ? OTHER[s.other] : 'none found')];
  }

  const notes = [];
  if (t.beside) notes.push('The siderosis beside the hematoma is not counted. It comes from the same bleed.');
  if (s.pvs === 1) notes.push('Perivascular spaces are visible but there are not more than 20 in either hemisphere on the fullest slice, so they do not count. Do not add slices or sides together.');
  if (s.wmh === 1) notes.push('There are 6 white matter spots. The multispot pattern needs more than 10.');
  if (cat === 'mixed') notes.push('The ratio counts microbleeds only. Hematomas and cerebellar bleeds are left out.' + (detail === 'siderosis' && !s.cmb && !s.ich ? ' None of the 38 patients studied had siderosis with deep bleeds and no lobar microbleed or hematoma, so this pattern is untested.' : ''));
  if (s.cbl || s.cbd) notes.push('Cerebellar bleeds do not change the category. ' + (s.cbl && !s.cbd ? 'Bleeds limited to the cerebellar cortex or vermis are seen more often with CAA, so they are a hint in its favor.' : s.cbd && !s.cbl ? 'Bleeds in the deep cerebellum point more toward other small vessel disease.' : 'When the deep cerebellum is involved, other small vessel disease is more likely than CAA alone.'));
  if (s.cav || s.cal || s.vein) notes.push(`Not counted: ${[s.cav && 'the cavernoma', s.cal && 'the calcification in the basal ganglia', s.vein && 'veins seen end-on'].filter(Boolean).join(', ')}.`);
  if (s.css >= 2) notes.push('Separate siderosis foci, or siderosis over three or more adjacent gyri, count as two or more lesions.');
  if (s.csah && s.css && s.sage < 2) notes.push('Acute convexity blood near old siderosis counts as a second lesion, because it shows bleeding at a different time.');
  if (s.other === 'unrelated') notes.push('Having another disease does not block the diagnosis. What matters is whether it explains these lesions. Leave out the lesions it explains and judge the rest.');
  if (oth) notes.push('Take out the lesions this cause explains. If others remain that it cannot explain, judge those on their own.');
  return { cat, why, detail, rules, notes, t, old: classify15(s) };
}

// Modified Boston criteria, v1.5 (Linn et al. 2010): age 55, siderosis of any extent is one lesion, no white matter features.
export function classify15(s) {
  if (explains(s) || ['none', 'sub', 'csah'].includes(s.pres) && s.path === 'none' || s.pres === 'none') return 'outside';
  if (s.path === 'autopsy') return 'definite';
  if (s.path === 'biopsy') return 'support';
  if (s.age < 55 || s.dcmb + s.dich) return 'outside';
  const h = s.ich + s.cmb, ss = s.css + s.csah > 0;
  if (h >= 2 || (h >= 1 && ss)) return 'probable';
  if (h === 1 || ss) return 'possible';
  return 'outside';
}

// CAA-related inflammation: Auriel et al. 2016, as reproduced in Seifert et al. 2025, Table 1.
export function inflammation(s) {
  s = visible(s); const hem = s.ich + s.cmb + s.css + s.csah + s.cssn, ok = b => b ? 'ok' : 'no', none = !explains(s);
  const rules = [
    { st: ok(s.age >= 40), text: 'Age 40 or over', got: `${s.age} years` },
    { st: ok(s.pres === 'sub'), text: 'Headache, reduced consciousness, behavior change, focal signs or seizures, not directly due to an acute hemorrhage', got: PRES[s.pres] },
    { st: s.not2 ? 'q' : ok(s.ri), text: 'White matter edema that reaches the immediate subcortical white matter', got: s.not2 ? 'not assessed' : s.ri ? 'present' : 'none' },
    { st: s.not2 ? 'q' : ok(s.ri === 1), text: 'Asymmetric, and not because of a past hemorrhage (needed for probable only)', got: s.not2 ? 'not assessed' : s.ri === 1 ? 'one side' : s.ri ? 'both sides' : '' },
    { st: s.noswi ? 'q' : ok(hem), text: 'At least one cortical or subcortical hemorrhage, microbleed or siderosis', got: s.noswi ? 'not assessed' : String(hem) },
    { st: ok(none), text: 'No tumor, infection or other explanation', got: s.other ? OTHER[s.other] : 'none found' }];
  const miss = rules.filter((r, i) => i !== 3 && r.st !== 'ok'), cat = miss.length ? (miss.some(r => r.st === 'no') ? 'not' : 'unknown') : s.ri === 1 ? 'probable' : 'possible';
  return { cat, rules, name: { probable: 'Probable CAA-related inflammation', possible: 'Possible CAA-related inflammation', not: 'Criteria for CAA-related inflammation not met', unknown: 'CAA-related inflammation: images missing' }[cat] };
}

export const PRESETS = {
  definite: [{ n: 'Autopsy', s: { path: 'autopsy', pres: 'ich', age: 78, ich: 2, cmb: 18, css: 2 }, m: 'cmb' }],
  support: [{ n: 'Hematoma evacuated', s: { path: 'biopsy', pres: 'ich', age: 70, ich: 1 }, m: 'ich' }],
  probable: [
    { n: 'Multiple microbleeds', s: { cmb: 12 }, m: 'cmb' },
    { n: 'Siderosis alone', s: { pres: 'tfne', css: 3 }, m: 'css' },
    { n: 'Two fresh convexity bleeds', s: { pres: 'tfne', csah: 2 }, m: 'csah' },
    { n: 'One bleed + perivascular spaces', s: { pres: 'ich', ich: 1, pvs: 2 }, m: 'ich' },
  ],
  possible: [
    { n: 'One microbleed', s: { cmb: 1 }, m: 'cmb' },
    { n: 'Perivascular spaces only', s: { pvs: 2 }, m: 'pvs' },
    { n: 'Multispot pattern only', s: { wmh: 2 }, m: 'wmh' },
    { n: 'Bleed with siderosis beside it', s: { pres: 'ich', ich: 1, cssn: 1 }, m: 'cssn' },
  ],
  mixed: [
    { n: 'With siderosis', s: { cmb: 16, dcmb: 2, css: 1 }, m: 'dcmb' },
    { n: 'Mostly lobar microbleeds', s: { cmb: 12, dcmb: 2 }, m: 'dcmb' },
    { n: 'Neither', s: { cmb: 3, dcmb: 4 }, m: 'dcmb' },
    { n: 'Ratio not calculable', s: { pres: 'ich', cmb: 5, dich: 1 }, m: 'dich' },
  ],
  outside: [
    { n: 'Deep bleeding only', s: { pres: 'ich', age: 64, dich: 1, dcmb: 3 }, m: 'dich' },
    { n: 'Below the thresholds', s: { pvs: 1, wmh: 1 }, m: 'pvs' },
    { n: 'Look-alikes only', s: { cav: 1, cal: 1, vein: 1 }, m: 'cav' },
    { n: 'CAA-related inflammation', s: { pres: 'sub', age: 70, cmb: 9, ri: 1 }, m: 'ri' },
  ],
  unknown: [
    { n: 'No blood-sensitive scan', s: { pres: 'tfne', noswi: 1, pvs: 2 }, m: 'pvs' },
    { n: 'No T2 or FLAIR', s: { not2: 1 }, m: 'cmb' },
  ],
};

export const CASES = [
  { v: 'Two years of slowly worsening word-finding and planning. No stroke.', s: { age: 74, cmb: 14 }, a: 'probable', m: 'cmb',
    t: 'Many microbleeds, all at the junction of cortex and white matter. Check every deep area before you commit: the thalamus, the basal ganglia and the brainstem are clean.' },
  { v: 'Three spells of tingling that spread from the left hand to the face over ten minutes.', s: { age: 68, pres: 'tfne', css: 1, csah: 1 }, a: 'probable', m: 'css',
    t: 'One focus of old siderosis and a separate focus of acute convexity blood. That is two lobar hemorrhagic lesions with no parenchymal bleed at all. Version 1.5 would have stopped at possible.' },
  { v: 'Sudden left visual field loss. The hematoma was managed without surgery.', s: { age: 71, pres: 'ich', ich: 1, pvs: 2 }, a: 'probable', m: 'pvs',
    t: 'The hemorrhage is single, so everything turns on the T2 images: more than 20 perivascular spaces in one centrum semiovale is the white matter feature that lifts this to probable.' },
  { v: 'Memory clinic referral with 18 months of forgetfulness.', s: { age: 66, pvs: 2, wmh: 2 }, a: 'possible', m: 'pvs',
    t: 'Both white matter features are present, but there is no bleed on SWI. Probable needs at least one lobar hemorrhagic lesion, so this stays possible.' },
  { v: 'Collapsed with right-sided weakness. Long-standing, poorly controlled hypertension.', s: { age: 63, pres: 'ich', dich: 1, dcmb: 4 }, a: 'outside', m: 'dich',
    t: 'The hematoma is in the left putamen and the microbleeds sit in the deep nuclei. This is the arteriolosclerosis pattern.' },
  { v: 'Stepwise cognitive decline. Treated hypertension.', s: { age: 77, cmb: 18, dcmb: 2, css: 1 }, a: 'mixed', m: 'dcmb',
    t: 'Two deep microbleeds take this out of probable CAA. Siderosis and a lobar to deep ratio of 9 support possible coexisting CAA, but those markers are provisional.' },
  { v: 'Mild memory complaints. Two dark dots are described in the cerebellum.', s: { age: 70, cmb: 1, cbl: 2 }, a: 'possible', m: 'cmb',
    t: 'Three microbleeds, but the two cerebellar ones do not enter the count. One lobar microbleed is left, which makes possible CAA. The cerebellar bleeds are both in the cortex, a pattern seen more often with CAA, so they are a hint and not a criterion.' },
  { v: 'Lobar hemorrhage. As a toddler the patient had neurosurgery with a dural graft.', s: { age: 44, pres: 'ich', ich: 1, cmb: 9 }, a: 'outside', m: 'ich',
    t: 'The scan looks like probable CAA, but the patient is 44 and the MRI categories start at 50. The exposure history raises iatrogenic CAA, which has its own criteria.' },
  { v: 'Lobar hemorrhage evacuated at surgery. Vessels in the specimen contain amyloid.', s: { age: 70, pres: 'ich', ich: 1, path: 'biopsy' }, a: 'support', m: 'ich',
    t: 'On MRI alone this is a single lobar bleed, so possible CAA. Tissue showing some degree of CAA moves it to probable CAA with supporting pathology.' },
  { v: 'Lobar hemorrhage five days ago. The report mentions siderosis.', s: { age: 73, pres: 'ich', ich: 1, cssn: 1, pvs: 1 }, a: 'possible', m: 'cssn',
    t: 'The siderosis touches the hematoma, so it is part of the same bleed and is not counted. The perivascular spaces are too few. One lobar lesion is left.' },
  { v: 'A year of slowing down. The report lists dark spots in both basal ganglia.', s: { age: 75, cmb: 4, cal: 1 }, a: 'probable', m: 'cal',
    t: 'The dark areas fill both globi pallidi evenly. That fits calcification and not bleeding. Symmetry alone does not prove it, so check it on CT. Four lobar microbleeds are left, with nothing deep.' },
  { v: 'Two spells of spreading numbness. The patient could not finish the scan, so no blood-sensitive images exist.', s: { age: 71, pres: 'tfne', noswi: 1, pvs: 2 }, a: 'unknown', m: 'pvs',
    t: 'It is tempting to say possible CAA from the perivascular spaces. But microbleeds, siderosis and deep bleeds have not been looked for, so no MRI category can be given yet.' },
  { v: 'Weakness and numbness of the right hand for 15 minutes, twice this week.', s: { age: 76, pres: 'tfne', csah: 2, sage: 0 }, a: 'probable', m: 'csah',
    t: 'Two separate sulci are bright on FLAIR: fresh convexity blood on both sides. In the first hours SWI can look normal, as here. Two foci are two lobar lesions.' },
  { v: 'Seizures and confusion building up over three weeks.', s: { age: 70, pres: 'sub', cmb: 9, ri: 1 }, a: 'outside', m: 'ri',
    t: 'The microbleeds are real, but the story and the one-sided edema up to the cortex belong to another set of criteria. They meet probable CAA-related inflammation.' },
  { v: 'Memory loss. A lobar hemorrhage 14 months ago in the other hospital, no images available.', s: { age: 79, ich: 1, hage: 4, cmb: 3, cav: 1 }, a: 'probable', m: 'ich',
    t: 'The old hematoma has shrunk to a cavity with an iron rim. Microbleeds add to it. The mulberry-shaped lesion in the left temporal lobe is a cavernoma and is left out.' },
];
