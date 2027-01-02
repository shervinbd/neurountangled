/* The numbers behind the pictures, exactly as published, as [events, people]. shift holds the number needed to treat for one person to end up better, and worse, because of the drug, each with its 95% confidence interval. The 0 to 4.5 hour counts add up the two early groups of the Emberson paper, and the 4.5 to 24 hour counts add up the studies in figures 2A and 4 of that paper.
   tests/logic.test.mjs checks the counts against the published percentages. */
export const REFS = {
  emberson: ['Emberson J, et al. Effect of treatment delay, age, and stroke severity on the effects of intravenous thrombolysis with alteplase for acute ischaemic stroke: a meta-analysis of individual patient data from randomised trials. Lancet. 2014;384:1929-1935.', '10.1016/S0140-6736(14)60584-5'],
  lansberg: ['Lansberg MG, et al. Treatment time-specific number needed to treat estimates for tissue plasminogen activator therapy in acute stroke based on shifts over the entire range of the modified Rankin Scale. Stroke. 2009;40:2079-2084.', '10.1161/STROKEAHA.108.540708'],
  saver: ['Saver JL, et al. Number needed to treat to benefit and to harm for intravenous tissue plasminogen activator therapy in the 3- to 4.5-hour window: joint outcome table analysis of the ECASS 3 trial. Stroke. 2009;40:2433-2437.', '10.1161/STROKEAHA.108.543561'],
  whiteley: ['Whiteley WN, et al. Risk of intracerebral haemorrhage with alteplase after acute ischaemic stroke: a secondary analysis of an individual patient data meta-analysis. Lancet Neurol. 2016;15:925-933.', '10.1016/S1474-4422(16)30076-X'],
  thomalla: ['Thomalla G, et al. Intravenous alteplase for stroke with unknown time of onset guided by advanced imaging: systematic review and meta-analysis of individual patient data. Lancet. 2020;396:1574-1584.', '10.1016/S0140-6736(20)32163-2'],
  campbell: ['Campbell BCV, et al. Extending thrombolysis to 4·5–9 h and wake-up stroke using perfusion imaging: a systematic review and meta-analysis of individual patient data. Lancet. 2019;394:139-147.', '10.1016/S0140-6736(19)31053-0'],
  doheim: ['Doheim MF, et al. Exploring between-study heterogeneity in extended-window IV thrombolysis for acute ischemic stroke: a meta-analysis of 18 randomized controlled trials. Neurology. 2026;107:e218331.', '10.1212/WNL.0000000000218331'],
  trace3: ['Xiong Y, et al. Tenecteplase for ischemic stroke at 4.5 to 24 hours without thrombectomy (TRACE-III). N Engl J Med. 2024;391:203-212.', '10.1056/NEJMoa2402980'],
  hope: ['Zhou Y, et al. Alteplase for acute ischemic stroke at 4.5 to 24 hours: the HOPE randomized clinical trial. JAMA. 2025;334:788-797.', '10.1001/jama.2025.12063'],
  option: ['Ma G, et al. Tenecteplase for acute non–large vessel occlusion 4.5 to 24 hours after ischemic stroke: the OPTION randomized clinical trial. JAMA. 2026;335:1137-1147.', '10.1001/jama.2026.0210'],
  expects: ['Yan S, et al. Alteplase for posterior circulation ischemic stroke at 4.5 to 24 hours (EXPECTS). N Engl J Med. 2025;392:1288-1296.', '10.1056/NEJMoa2413344'],
  timeless: ['Albers GW, et al. Tenecteplase for stroke at 4.5 to 24 hours with perfusion-imaging selection (TIMELESS). N Engl J Med. 2024;390:701-711.', '10.1056/NEJMoa2310392'],
  tnkplus: ['Xiong Y, et al. Intravenous tenecteplase prior to endovascular treatment for ischemic stroke at 4.5 to 24 hours: the TNK-PLUS randomized clinical trial. JAMA. 2026;335:1849-1858.', '10.1001/jama.2026.4292'],
  act: ['Menon BK, et al. Intravenous tenecteplase compared with alteplase for acute ischaemic stroke in Canada (AcT): a pragmatic, multicentre, open-label, registry-linked, randomised, controlled, non-inferiority trial. Lancet. 2022;400:161-169.', '10.1016/S0140-6736(22)01054-6'],
  aha: ['Prabhakaran S, et al. 2026 guideline for the early management of patients with acute ischemic stroke: a guideline from the American Heart Association/American Stroke Association. Stroke. 2026;57:e316-e436.', '10.1161/STR.0000000000000513'],
  fix: ['Prabhakaran S, et al. Correction to: 2026 guideline for the early management of patients with acute ischemic stroke: a guideline from the American Heart Association/American Stroke Association. Stroke. 2026;57:e461-e467.', '10.1161/STR.0000000000000530'],
  aha19: ['Powers WJ, et al. Guidelines for the early management of patients with acute ischemic stroke: 2019 update to the 2018 guidelines for the early management of acute ischemic stroke: a guideline for healthcare professionals from the American Heart Association/American Stroke Association. Stroke. 2019;50:e344-e418.', '10.1161/STR.0000000000000211'],
  activase: ['Activase (alteplase) US prescribing information. Genentech. Revised September 2022.', 'https://www.gene.com/download/pdf/activase_prescribing.pdf'],
  tnkase: ['TNKase (tenecteplase) US prescribing information. Genentech. Revised February 2025.', 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/103909s5197lbl.pdf']
};

// a: without the drug, b: with it. sure: false where the difference may be chance.
// bleed: bleeding with clear worsening within 36 hours (the SITS-MOST definition). ph2: a large clot within 7 days, with or without worsening. how: the definition behind each bleeding count.
const EARLY = { bleed: { a: [19, 3365], b: [124, 3391], sure: true }, how: 'A large clot in the brain, with clear worsening, within 36 hours (SITS-MOST definition).', ph2: { a: [44, 3365], b: [231, 3391] }, fatal: { a: [13, 3365], b: [91, 3391] }, death: { a: [556, 3365], b: [608, 3391], sure: false } };
export const WINDOWS = [
  { id: 'early', late: false, name: '0 to 4.5 hours', sub: 'all together', src: 'emberson', n: 4361, good: { a: [608, 2199], b: [744, 2162], sure: true }, ...EARLY,
    who: 'People treated within 4.5 hours of the first symptom. A plain CT was enough to choose them.',
    guide: 'Within 4.5 hours, for a deficit that disables: recommended (Class 1). The US drug labels stop at 3 hours.',
    ci: ['Difference in little or no disability: 6.8 points (95% CI 4.0 to 9.5).', 'Difference in deaths from any cause: 0.9 points (95% CI −1.4 to 3.2).'], ciSrc: 'whiteley' },
  { id: 'to90', late: false, name: 'Within 90 minutes', src: 'emberson', shift: { nntb: [3.6, 3.1, 4.2], nnth: [65, 38, 111] }, good: { a: [176, 762], b: [259, 787], sure: true }, goodFor: 'within 3 hours', ...EARLY,
    who: 'People treated within 90 minutes of the first symptom. A plain CT was enough to choose them.',
    guide: 'Within 4.5 hours, for a deficit that disables: recommended (Class 1).',
    ci: ['Odds of little or no disability, within 3 hours: 1.75 times as high (95% CI 1.35 to 2.27).', 'Hazard of death over 90 days, every treatment time together: 1.11 (95% CI 0.99 to 1.25).'] },
  { id: 'to180', late: false, name: '90 minutes to 3 hours', src: 'emberson', shift: { nntb: [4.3, 3.6, 5.3], nnth: [38, 24, 61] }, good: { a: [176, 762], b: [259, 787], sure: true }, goodFor: 'within 3 hours', ...EARLY,
    who: 'People treated 91 to 180 minutes after the first symptom. A plain CT was enough to choose them. Strokes were slightly milder in the group that got the drug, so the benefit may be a little smaller than shown.',
    guide: 'Within 4.5 hours, for a deficit that disables: recommended (Class 1).',
    ci: ['Odds of little or no disability, within 3 hours: 1.75 times as high (95% CI 1.35 to 2.27).', 'Hazard of death over 90 days, every treatment time together: 1.11 (95% CI 0.99 to 1.25).'] },
  { id: 'to45', late: false, name: '3 to 4.5 hours', src: 'emberson', shift: { nntb: [5.9, 4.3, 8.2], nnth: [30, 20, 45] }, good: { a: [432, 1437], b: [485, 1375], sure: true }, goodFor: '3 to 4.5 hours', ...EARLY,
    who: 'People treated 181 to 270 minutes after the first symptom. A plain CT was enough to choose them. A separate count from the ECASS III trial, at the same hours, gave almost the same result: 16 better and 3 worse.',
    guide: 'Within 4.5 hours, for a deficit that disables: recommended (Class 1). The US drug labels stop at 3 hours.',
    ci: ['Odds of little or no disability: 1.26 times as high (95% CI 1.05 to 1.51).', 'Hazard of death over 90 days, every treatment time together: 1.11 (95% CI 0.99 to 1.25).'] },
  { id: 'wake', late: true, name: 'Start time unknown', sub: 'such as on waking', src: 'thomalla', n: 843, good: { a: [160, 409], b: [199, 420], sure: true }, bleed: { a: [2, 414], b: [11, 429], sure: true }, how: 'A large clot in the brain, with clear worsening (SITS-MOST definition).', death: { a: [14, 414], b: [27, 429], sure: true },
    who: 'People whose stroke had no known start, often found on waking. Only those whose MRI or perfusion scan showed a recent stroke or tissue to save were included.',
    guide: 'Within 4.5 hours of noticing the symptoms, when MRI shows a diffusion lesion smaller than one third of the middle cerebral artery territory and no marked change on FLAIR: can be beneficial (Class 2a).',
    ci: ['Odds of little or no disability: 1.50 times as high (95% CI 1.10 to 2.04).', 'Odds of living independently (Rankin 0 to 2, 65% against 58%): 1.50 times as high.', 'Severe disability or death (Rankin 4 to 6): 21% against 25%, odds ratio 0.76 (95% CI 0.52 to 1.11). This could be chance.', 'Odds of death: 2.06 times as high (95% CI 1.03 to 4.09). The trial authors linked 7 of the 27 deaths with the drug to brain hemorrhage.'] },
  { id: 'to9', late: true, name: '4.5 to 9 hours', sub: 'or on waking', src: 'campbell', n: 414, good: { a: [58, 199], b: [76, 211], sure: true }, bleed: { a: [1, 201], b: [10, 213], sure: true }, how: 'A large clot in the brain, with clear worsening or death, within 36 hours.', death: { a: [18, 201], b: [29, 213], sure: false },
    who: 'People 4.5 to 9 hours from the start, or who woke with symptoms. Only those whose perfusion scan showed tissue to save were included.',
    guide: 'When the patient is not eligible for thrombectomy and automated perfusion shows tissue to save: can be beneficial (Class 2a). The time must be 4.5 to 9 hours from last known well or, on waking, within 9 hours of the midpoint of sleep.',
    more: 'Whether thrombectomy is available. Only one of these people had it. In newer trials that permitted it at 4.5 to 9 hours, the drug added no clear benefit.', moreSrc: 'doheim',
    ci: ['Odds of a better result anywhere on the Rankin scale: 1.60 times as high (95% CI 1.12 to 2.27).', 'Odds of little or no disability: 1.86 times as high (95% CI 1.15 to 2.99).', 'Living independently (Rankin 0 to 2): 49% against 44%, odds ratio 1.74 (95% CI 1.08 to 2.81).', 'Odds of a serious bleed: 9.70 times as high (95% CI 1.23 to 76.55). The range is wide because few people bled.', 'Odds of death: 1.55 times as high (95% CI 0.81 to 2.97).'] },
  { id: 'to24', late: true, name: '4.5 to 24 hours', src: 'doheim', n: 5168, good: { a: [852, 2567], b: [1049, 2601], sure: true }, bleed: { a: [38, 2687], b: [87, 2733], sure: true }, how: 'Each trial used its own definition, so this is a mix.', death: { a: [351, 2708], b: [375, 2741], sure: false },
    who: 'People from 18 trials, counted as 15 studies. In 11 of the studies, a scan had to show tissue to save or a recent stroke. The other 4 used a plain CT, a CT angiogram or a standard MRI.',
    guide: 'With a large artery blocked, tissue to save on the scan, no way to get thrombectomy, and a stroke expert directing treatment: may be beneficial (Class 2b).',
    more: 'Whether thrombectomy is available. In the trials without it, 45 of 100 did well with the drug and 35 without. In the trials that permitted it, 35 did well with the drug and 31 without, which could be chance.', moreSrc: 'doheim',
    ci: ['Odds of a better result anywhere on the Rankin scale: 1.18 times as high (95% CI 1.07 to 1.32).', 'Chance of little or no disability: 1.21 times as high (95% CI 1.13 to 1.30).', 'Without thrombectomy 45% against 35%. Where it was permitted 35% against 31%, risk ratio 1.15 (95% CI 0.95 to 1.38). A test for a difference between the two was not significant for this outcome (P = 0.38), but it was for living independently (P = 0.003).', 'Chance of a serious bleed: 1.90 times as high (95% CI 1.28 to 2.84).', 'Chance of death: 1.04 times as high (95% CI 0.92 to 1.18).'] }
];

/* Single trials at 4.5 to 24 hours, by the stroke they studied. good counts Rankin 0 to 1 at 90 days; bleed and death are the published percentages, [without, with].
   gain: the trial's own main result favored the drug. aha: the guideline cites the trial. */
export const TRIALS = [
  { id: 'trace3', evt: false, name: 'TRACE-III', drug: 'tenecteplase', n: 516, what: 'Large artery blocked in the front of the brain', good: { a: [61, 252], b: [87, 264] }, bleed: [.8, 3], death: [13.1, 13.3], gain: true, aha: true },
  { id: 'hope', evt: false, name: 'HOPE', drug: 'alteplase', n: 372, what: 'Tissue to save on perfusion, any artery, no thrombectomy planned', good: { a: [49, 186], b: [75, 186] }, bleed: [.5, 3.8], death: [11, 11], gain: true },
  { id: 'option', evt: false, name: 'OPTION', drug: 'tenecteplase', n: 566, what: 'No large artery blocked, tissue to save on perfusion', good: { a: [97, 284], b: [123, 282] }, bleed: [0, 2.8], death: [3.2, 5], gain: true },
  { id: 'expects', evt: false, name: 'EXPECTS', drug: 'alteplase', n: 234, what: 'Back of the brain, mostly mild, no perfusion scan needed, no thrombectomy planned', good: { a: [71, 117], b: [85, 115] }, bleed: [.9, 1.7], death: [8.5, 5.2], gain: true, note: 'That result was living independently: 90 against 73. For the stricter outcome shown here, the difference could be chance.' },
  { id: 'timeless', evt: true, name: 'TIMELESS', drug: 'tenecteplase', n: 458, what: 'Large artery blocked in the front, and 77 of 100 had thrombectomy', good: { a: [61, 229], b: [73, 226] }, bleed: [2.3, 3.2], death: [18.2, 19.7], gain: false, aha: true },
  { id: 'tnkplus', evt: true, name: 'TNK-PLUS', drug: 'tenecteplase', n: 391, what: 'Middle cerebral artery blocked, on the way to thrombectomy', good: { a: [55, 192], b: [60, 199] }, bleed: [2.6, 5.1], death: [14.2, 12.7], gain: false }
];
/* AcT, within 4.5 hours: a, or the first number, is alteplase. b, or the second, is tenecteplase. */
export const ACT = { good: { a: [266, 765], b: [296, 802] }, bleed: [3.2, 3.4], death: [15.4, 15.3] };

export const pct = v => v[0] / v[1] * 100;
/* Figures to color out of 100. Below 1 the picture shows half a figure and the words say "fewer than 1". */
export const of100 = v => { const p = pct(v); return p < 1 ? .5 : Math.round(p); };
export const say = v => { const n = of100(v); return n < 1 ? 'fewer than 1' : String(n); };
export const exact = v => `${pct(v).toFixed(1)}% (${v[0]} of ${v[1]})`;

/* People out of 100 who end up better, and worse, because of the drug. */
export const shift = w => { const n = x => Math.round(100 / x), { nntb: b, nnth: h } = w.shift; return { better: n(b[0]), worse: n(h[0]), same: 100 - n(b[0]) - n(h[0]), range: [n(b[2]), n(b[1])], worseRange: [n(h[2]), n(h[1])] }; };
export const TOGETHER = WINDOWS.filter(w => w.shift);
/* All of 0 to 4.5 hours. No paper gives this, so it is our own weighted average of the three groups. The weights are the treated people in the Emberson paper: 787 within 3 hours and 1375 from 3 to 4.5 hours.
   We have no count that splits the first 3 hours at 90 minutes, so ends holds the average if all of them came after 90 minutes, and if all came before. The picture uses the middle. */
export const pooled = () => {
  const [a, b, c] = TOGETHER, t = TOGETHER[1].good.b[1], u = c.good.b[1];
  const mix = k => [b, a].map(x => (t * 100 / x.shift[k][0] + u * 100 / c.shift[k][0]) / (t + u)).sort((x, y) => x - y), mid = v => Math.round((v[0] + v[1]) / 2);
  const good = mix('nntb'), bad = mix('nnth');
  return { better: mid(good), worse: mid(bad), same: 100 - mid(good) - mid(bad), ends: good.map(Math.round) };
};

/* What to say aloud, built from the same numbers as the picture. */
export function script(w) {
  const nobody = ['What nobody knows', 'These are averages from studies. I cannot tell you which of the 100 you will be. What matters most to you as you think about this?'];
  const bleed = `The main danger is bleeding in the brain. ${w.id === 'to24' ? 'A serious bleed' : 'A bleed that makes things worse'} happens to about ${say(w.bleed.b)} of 100 people who get the drug, and to ${of100(w.bleed.a) < 1 ? '' : 'about '}${say(w.bleed.a)} of 100 who do not.${w.fatal ? ' Some of these bleeds are fatal.' : ''}${w.id === 'wake' ? ` More people died with the drug: about ${say(w.death.b)} of 100, against ${say(w.death.a)}.` : ' Overall, the studies did not show a clear difference in deaths.'}`;
  if (w.id === 'early') {
    const [a, , c] = TOGETHER.map(shift), all = pooled();
    return [
      ['The good it can do', `Think of 100 people treated within 4.5 hours. About ${all.better} of them end up less disabled because of the drug. The sooner it starts, the more people it helps: about ${a.better} of 100 in the first 90 minutes, and about ${c.better} of 100 after 3 hours.`],
      ['What it cannot do', `It is not a cure. For about ${all.same} of the 100, the drug makes no difference. Some of them recover well anyway, and some are left disabled anyway.`],
      ['The harm it can do', `About ${all.worse} of the 100 end up worse because of the drug. ${bleed}`], nobody
    ];
  }
  if (w.shift) {
    const s = shift(w);
    return [
      ['The good it can do', `Think of 100 people treated at this point. About ${s.better} of them end up less disabled because of the drug. For one person that can mean going back to usual activities. For another it can mean walking without help.`],
      ['What it cannot do', `It is not a cure. For about ${s.same} of the 100, the drug makes no difference. Some of them recover well anyway, and some are left disabled anyway.`],
      ['The harm it can do', `About ${s.worse} of the 100 end up worse because of the drug. ${bleed}`], nobody
    ];
  }
  const g = [of100(w.good.a), of100(w.good.b)], who = w.id === 'to24' ? 'people treated this late' : 'people like you, chosen by the same kind of scan';
  return [
    ['The good it can do', `Think of 100 ${who}. With the drug, about ${g[1]} of them recover with little or no disability. Without it, about ${g[0]} do. So the drug helps about ${g[1] - g[0]} more people out of 100 get that far.`],
    ['What it cannot do', `It is not a cure, and not everyone recovers fully. With the drug, about ${100 - g[1]} of 100 still do not reach that point. Some of them may be left with less disability because of it.`],
    ['The harm it can do', bleed], nobody
  ];
}
