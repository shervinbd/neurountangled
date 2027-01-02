/* The categories of Brain Board, the quiz game for teams. Run: node tools/board-sets.mjs. It writes board/questions.json from teach/questions.json, and tools/build.py runs it.
   Each category has five squares, from the easiest (100) to the hardest (500). A square has one question or a list of them, and each game draws one from the list. A name with a / is a question of teach/questions.json, any other is one of tools/board-new.mjs.
   level: the set that has it at the start, or '' for one that can be swapped in.
   Choose questions that have at least three answers, because a wrong team leaves the others a guess, and that make sense without opening a case.
   No question of a board may give away another one, so look at the stories of the same patient before you add one. */
import { readFileSync, writeFileSync } from 'node:fs';
import { NEW as WRITTEN, EDIT as CHANGED } from './board-new.mjs';
import { SCANS, READ } from './board-scans.mjs';
import { TOPICS } from './topic-questions.mjs';
import { draw } from '../assets/board/draw.js';
const R = new URL('../', import.meta.url), B = JSON.parse(readFileSync(new URL('teach/questions.json', R)));
const NEW = { ...WRITTEN, ...READ }, EDIT = { ...CHANGED }; for (const id in SCANS) EDIT[id] = { ...CHANGED[id], ...SCANS[id] };
const v = 'venous-thrombosis/', n = 'nihss/rule-', m = 'stroke-or-mimic/', h = 'subarachnoid-hemorrhage/quiz-', y = 'young-and-pregnancy/', d = 'arterial-dissection/', i = 'intracranial-atherosclerosis/scan-', w = 'vasculopathies/', e = 'malignant-edema/scan-', t = 'thrombectomy/', a = 'aneurysm-avm/', c = 'spinal-cord/case-', o = 'doppler/', k = 'carotid-occlusion/scan-', s = 'small-vessel/', g = 'genetics/';
/* A topic with an approved set is played from that set, in its published words. Its squares go by the level of the questions:
   100 and 200 two S each, 300 and 400 two R each, 500 the four F. BET holds those that are the last question of a game instead */
const BET = ['stroke-or-mimic/topic-5', 'spinal-cord/topic-5'];
const set = (...slugs) => { const of = l => slugs.flatMap(s => TOPICS[s].filter(x => x.lev === l && !BET.includes(s + '/' + x.i)).map(x => s + '/' + x.i)); const S = of('S'), R = of('R'), half = (L, n) => L.filter((_, i) => i % 2 === n); return [half(S, 0), half(S, 1), half(R, 0), half(R, 1), of('F')]; };
export const CATS = [
  { id: 'where', level: 'students', name: 'Start from the scan', q: set('lesion-first') },
  { id: 'nihss', level: 'students', name: 'Score the exam', q: set('nihss') },
  { id: 'mimic', level: 'students', name: 'Stroke or mimic?', q: set('stroke-or-mimic') },
  { id: 'ct', level: 'students', name: 'Read the CT', q: set('stroke-ct') },
  { id: 'next', level: 'students', name: 'Code stroke', q: set('code-stroke') },
  { id: 'sah', level: 'students', name: 'Subarachnoid hemorrhage', q: [[h + 2, 'the-drug', 'first-hour'], [h + 1, 'hunt-hess', 'wide-ventricles'], [h + 5, h + 4, 'day-seven'], [h + 6, 'fisher', 'apixaban'], [h + 3, 'wfns', 'dips']] },
  { id: 'disease', level: 'residents', name: 'Name the disease', q: [[w + 'c6', w + 'c3', w + 'c8'], [w + 'c4', w + 'c9', w + 'c13'], [w + 'c1', w + 'c5', w + 'c10'], [w + 'c7', w + 'c2', w + 'c14'], [w + 'c11', w + 'c12', w + 'c16']] },
  { id: 'lysis', level: 'residents', name: 'Who gets the drug?', q: set('thrombolysis') },
  { id: 'firstday', level: 'residents', name: 'A bleed, day one', q: set('ich-first-day') },
  { id: 'clinic', level: 'residents', name: 'Before the next one', q: set('prevention-clinic') },
  { id: 'thunder', level: 'residents', name: 'Thunderclap', q: set('subarachnoid-hemorrhage') },
  { id: 'source', level: 'residents', name: 'Where it came from', q: set('stroke-cause') },
  { id: 'heart', level: 'residents', name: 'Heart to head', q: set('heart-brain') },
  { id: 'valves', level: 'residents', name: 'Fever and a murmur', q: set('endocarditis') },
  { id: 'words', level: 'residents', name: 'Lost for words', q: set('aphasia') },
  { id: 'rehab', level: 'residents', name: 'Getting better', q: set('stroke-recovery') },
  { id: 'fistulas', level: 'residents', name: 'A whoosh in the ear', q: set('dural-fistula') },
  { id: 'gapcare', level: 'residents', name: 'Who gets care', q: set('stroke-disparities') },
  { id: 'angio', level: 'residents', name: 'On the angiogram', q: set('thrombectomy') },
  { id: 'veins', level: 'residents', name: 'Not the usual stroke', q: [[v + 'repeat-3', v + 'crohn-3', v + 'sight-4'], [v + 'arm-2', v + 'repeat-2', v + 'cavern-1'], [v + 'preg-4', v + 'ear-2', v + 'sight-2'], [v + 'lysed-3', v + 'lysed-1', v + 'crohn-2'], [v + 'onesided-2', v + 'flu-1', v + 'preg-2']] },
  { id: 'genes', level: 'residents', name: 'It runs in the family', q: [[g + '1-1', g + '2-1', g + '10-1'], [g + '11-3', g + '7-3', g + '9-3'], [g + '5-1', g + '5-2', g + '14-1'], [g + '8-3', g + '6-1', g + '3-2'], [g + '12-3', g + '9-2', g + '13-3']] },
  { id: 'dissection', level: 'residents', name: 'Follow the artery', q: set('arterial-dissection') },
  { id: 'traps', level: 'residents', name: 'NIHSS traps', q: [[n + 31, n + 17, n + 12], [n + 19, n + 20, n + 14], [n + 15, n + 26, n + 36], [n + 32, n + 33, n + 35], [n + 29, n + 25, n + 18]] },
  { id: 'syndromes', level: '', name: 'Stroke syndromes', q: set('stroke-syndromes') },
  { id: 'territories', level: '', name: 'Vascular territories', q: set('vascular-territories') },
  { id: 'tia', level: '', name: 'Brief spells', q: set('tia') },
  { id: 'bleed', level: '', name: 'Blood on the scan', q: set('hemorrhage-ct') },
  { id: 'mri', level: '', name: 'Read the MRI', q: set('stroke-mri') },
  { id: 'ctp', level: '', name: 'CT perfusion', q: set('ct-perfusion') },
  { id: 'dect', level: '', name: 'Dual-energy CT', q: set('dual-energy-ct') },
  { id: 'penumbra', level: '', name: 'Penumbra and collaterals', q: set('penumbra') },
  { id: 'vision', level: '', name: 'Loss of vision', q: set('vision-loss') },
  { id: 'eyes', level: '', name: 'Eye movements', q: set('eye-movements') },
  { id: 'coma', level: '', name: 'Coma', q: set('coma-exam') },
  { id: 'cord', level: '', name: 'Spinal cord', q: set('spinal-cord') },
  { id: 'young', level: '', name: 'Young or pregnant', q: [y + 'seizure-after-birth-3', y + 'nine-weeks-1', y + 'fever-1', y + 'hole-1', y + 'four-spells-2'] },
  { id: 'avm', level: '', name: 'AVMs', q: [a + 'e-2', a + 'f-2', a + 'a-3', a + 'e-3', a + 'a-4'] },
  { id: 'edema', level: '', name: 'Swelling on CT', q: [[e + '3-1', e + '4-1', e + '7-1'], [e + '1-1', e + '2-1', e + '6-2'], [e + '2-3', e + '1-2', e + '5-1'], [e + '7-2', e + '2-2', e + '5-2'], [e + '4-2', e + '3-2']] },
  { id: 'plaque', level: '', name: 'Find the mechanism', q: set('intracranial-atherosclerosis') },
  { id: 'vulnerable', level: '', name: 'Beyond the narrowing', q: set('beyond-stenosis') },
  { id: 'carotid', level: '', name: 'The carotid in the neck', q: set('carotid-occlusion') },
  { id: 'doppler', level: '', name: 'Doppler', q: set('doppler') },
  { id: 'small', level: '', name: 'Small vessels', q: set('small-vessel') }
];
/* The last question, on which the teams bet, also drawn at random. name: what they see before they bet */
export const LAST = {
  students: [{ name: 'Sudden neck pain', q: BET[0] }, { name: 'Legs that suddenly fail', q: BET[1] }, { name: 'Bulging eyes and a fever', q: v + 'cavern-3' }],
  residents: [{ name: 'Nimodipine in intensive care', q: h + 7 }, { name: 'An infected heart valve', q: y + 'fever-2' }, { name: 'Drowsy after influenza', q: v + 'flu-3' }]
};
/* Questions about one patient can give each other away, so a game takes only one of them where it can. Which patient: the name without the number at its end */
const SAME = new Set(['arterial-dissection', 'venous-thrombosis', 'young-and-pregnancy', 'genetics', 'malignant-edema', 'doppler', 'thrombectomy']), ONE = { 'genetics/14': 'genetics/3', 'genetics/12': 'genetics/4' };
const who = id => { if (!SAME.has(id.split('/')[0]) || /\/topic-/.test(id)) return; const p = id.replace(/-\d+$/, ''); return ONE[p] || p; };
/* the answers of a new question, mixed the same way every time */
const mix = (id, o) => { let x = [...id].reduce((n, l) => Math.imul(n ^ l.charCodeAt(0), 16777619) >>> 0, 2166136261); const k = o.map((_, i) => i); for (let i = k.length - 1; i > 0; i--) { x = Math.imul(x ^ x >>> 15, 2246822519) + 1 >>> 0; const j = (x >>> 8) % (i + 1); [k[i], k[j]] = [k[j], k[i]]; } return { o: k.map(i => o[i]), a: k.indexOf(0) }; };
const T = JSON.parse(readFileSync(new URL('simulators.json', R))).simulators, SIMS = new Map(T.map(x => [x.slug, x.title]));
/* Questions with a picture that already ask for a reading, as they stand */
const PLAIN = new Set([k + 7, k + 8, k + 9, k + 10]);
const used = new Set(), get = id => {
  const bad = m => { throw new Error(`Brain Board, ${id}: ${m}`); }; if (used.has(id)) bad('it is used twice'); used.add(id); let out;
  if (NEW[id]) { const x = NEW[id]; if (!SIMS.has(x.sim)) bad('no such simulator'); out = { id: 'new/' + id, sim: x.sim, s: x.s, q: x.q, ...(x.a == null ? mix(id, x.o) : { o: x.o, a: x.a }), e: x.e, p: x.p, k: x.k, w: x.w }; }
  else {
    const [slug, q] = id.split('/'), x = B[slug]?.find(x => x.i === q), E = EDIT[id] || {}; if (!x) bad('this question is gone'); if (x.x && !E.e && !(E.s && E.q)) bad('it needs its case open');
    const D = typeof x.d === 'object' ? x.d : {}, p = E.p === false ? undefined : (E.p || x.p)?.map(([f, t], n) => [f, E.cap?.[n] ?? t]); if (E.cap && E.cap.length !== p.length) bad('it has ' + p.length + ' pictures and ' + E.cap.length + ' captions'); if (p && !SCANS[id] && !PLAIN.has(id) && !/\/topic-/.test(id)) bad('its picture has not been checked: see tools/board-scans.mjs'); out = { id, s: E.s || D.s || x.s, q: E.q || D.q || x.q, ...(E.order ? { o: E.order.map(i => E.o[i]), a: E.order.indexOf(0) } : E.o ? mix(id, E.o) : { o: x.o, a: x.a }), e: E.e || D.e || x.e, p, k: p && x.k, c: x.c, w: who(id) };
  }
  // with a picture, the right answer must not stand out by its length
  if (out.p && !/\/topic-/.test(id) && out.o.some(o => o.length > 5) && out.o[out.a].length > 1.3 * Math.max(...out.o.filter((_, i) => i !== out.a).map(o => o.length)) + 2) bad('its right answer is the longest by far');
  if (out.o.length < 3) bad('it has only two answers'); if (new Set(out.o).size !== out.o.length || !out.o[out.a]) bad('its answers are wrong'); if (out.s && out.s.length > 520) bad('the story is too long for a game: ' + out.s.length); return out;
};
const cats = CATS.map(x => { if (x.q.length !== 5) throw new Error('Brain Board: five squares in ' + x.id); return { ...x, q: x.q.map(L => [L].flat().map(get)) }; }), last = Object.fromEntries(Object.entries(LAST).map(([l, L]) => [l, L.map(x => ({ name: x.name, ...get(x.q) }))]));
/* questions of board-new.mjs and board-scans.mjs that no square names are kept for later */
const sims = Object.fromEntries(T.filter(x => [...used].some(id => id.startsWith(x.slug + '/') || NEW[id]?.sim === x.slug)).map(x => [x.slug, x.title]));
/* A hundred games of each set: no patient comes twice */
for (const l of ['students', 'residents']) for (let k = 0; k < 100; k++) { const P = cats.filter(c => c.level === l), r = draw(P, last[l], {}), L = [...r.draw.map((v, i) => P[Math.floor(i / 5)].q[i % 5][v]), last[l][r.last]].map(q => q.w).filter(Boolean); if (new Set(L).size !== L.length) throw new Error('Brain Board: one patient twice in a game for ' + l + ': ' + L.sort().join(' ')); }
writeFileSync(new URL('board/questions.json', R), JSON.stringify({ cats, last, sims }) + '\n');
console.log(`${cats.length} categories for Brain Board, ${used.size} questions`);
