/* Scoring: reading 2, first hours 2, tests 3 (one for each key test), diagnosis 3, guideline 2. The first impression has no points. */
export const MAX = { read: 2, first: 2, tests: 3, verdict: 3, guide: 2 }, FULL = 12;
export const total = r => Object.keys(MAX).reduce((a, k) => a + (r[k]?.pts || 0), 0);
export const testPoints = (c, picked) => picked.filter(i => c.tests[i].key).length;
/* Where the balance hangs after these tests: -1 sterile, 0 level, 1 infected. */
export const lean = (c, picked) => Math.max(-1, Math.min(1, picked.reduce((a, i) => a + (typeof c.tests[i].w === 'number' ? c.tests[i].w : 0), 0) / 6));
export const says = w => w === 'o' ? 'Points to something else' : w > 1 ? 'Points to infection' : w > 0 ? 'Leans infected' : w < -1 ? 'Points to sterile' : w < 0 ? 'Leans sterile' : 'Does not separate them';
/* "Not enough evidence" earns part of the points: more when no tissue ever proved the diagnosis. */
export const verdictPoints = (c, v) => v === c.v ? 3 : v === 'open' ? c.open || 1 : 0;
/* 2023 Duke-ISCVID criteria, shortened: [id, kind, label, examples]. */
export const DUKE = [
  ['path', 'path', 'Germ or active endocarditis in tissue', 'From a valve, a device or an embolus'],
  ['micro', 'major', 'Germs', 'A typical germ in 2 or more separate culture sets, or another germ in 3 or more. DNA of Bartonella, Coxiella or Tropheryma whipplei in blood. Bartonella IgG of at least 1:800. Coxiella phase I IgG above 1:800, or Coxiella in one culture'],
  ['image', 'major', 'Heart imaging', 'Echo or heart CT: vegetation, perforation, aneurysm of the valve, abscess, false aneurysm or fistula. A significant new leak compared with earlier imaging, not the worsening of an old one. An artificial valve that has newly come loose. PET/CT: abnormal activity at a valve or device, for an artificial valve at least 3 months after surgery'],
  ['knife', 'major', 'Seen at surgery', 'Endocarditis seen during heart surgery. Counts only if heart imaging and tissue tests have not shown it'],
  ['risk', 'minor', 'Risk', 'Earlier endocarditis, artificial or repaired valve, heart disease present from birth, a thick heart muscle that blocks the outflow, a pacemaker or similar device, more than mild valve disease, injected drugs'],
  ['fever', 'minor', 'Fever', 'Above 38.0 °C (100.4 °F)'],
  ['vessel', 'minor', 'Blood vessels', 'Emboli to arteries, infected pieces in the lungs, infected aneurysm, brain bleed, brain or spleen abscess, bleeding spots on the white of the eye, Janeway lesions, purple spots with pus'],
  ['immune', 'minor', 'Immune signs', 'Osler nodes, Roth spots, rheumatoid factor, immune complex kidney disease'],
  ['weak', 'minor', 'Germs, weaker evidence', 'A fitting germ in the blood that falls short of the major criterion, or one found at another normally sterile site. A single skin germ found by PCR on a valve or wire does not count without other support'],
  ['pet', 'minor', 'Early PET/CT', 'Abnormal activity less than 3 months after a valve or device was implanted'],
  ['murmur', 'minor', 'New murmur of a leak', 'Only when no echo is available'],
  ['else', 'else', 'A firm other diagnosis explains everything', 'For example, a proven tumor on the valve']
];
/* A line that cannot count together with others: surgery only when nothing else showed it, weaker germ evidence only without the major one. */
export const BLOCKS = { knife: ['path', 'image'], weak: ['micro'] };
export const blocked = (k, on) => (BLOCKS[k] || []).some(b => on.includes(b));
export function duke(all) {
  const on = all.filter(k => !blocked(k, all));
  const n = k => DUKE.filter(d => d[1] === k && on.includes(d[0])).length, M = n('major'), m = n('minor'), say = `${M} major, ${m} minor`;
  if (n('path')) return ['Definite', 'Shown in tissue']; if (n('else')) return ['Rejected', 'A firm other diagnosis'];
  if (M >= 2 || (M && m >= 3) || m >= 5) return ['Definite', say]; if ((M && m) || m >= 3) return ['Possible', say]; return ['Not met', say];
}
