/* Writes assets/find.json, the list that the search and the menu read: the simulators, what is inside them, and other words for it (tools/words.mjs).
   Also writes assets/find-more.json: the words in the text of each simulator that the list does not have.
   Lessons, syndromes and tools come from tools/places.json (see tools/places.mjs), cases from teach/cases.json, trials from trials/landmarks.js.
   Cases are listed only by the title that a learner sees, never by the diagnosis. tools/build.py runs this. */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { norm, places } from '../assets/find.js';
import { SAME, ASK, START } from './words.mjs';
const R = new URL('../', import.meta.url), read = f => JSON.parse(readFileSync(new URL(f, R))), D = read('simulators.json'), C = read('teach/cases.json');
const { DEFICITS } = await import(new URL('simulators/vision-loss/deficits.js', R)), { LANDMARKS } = await import(new URL('trials/landmarks.js', R)), { CASES: CODES } = await import(new URL('simulators/code-stroke/cases.js', R));

/* other words that people type for the same thing. Where a title fits the first part, the second part finds it too */
const ALSO = [
  [/wallenberg/, 'lateral medullary syndrome medulla PICA'], [/\bpica\b/, 'posterior inferior cerebellar artery'], [/\baica\b/, 'anterior inferior cerebellar artery'], [/\bsca\b/, 'superior cerebellar artery'],
  [/\bmca\b|middle cerebral/, 'MCA middle cerebral artery'], [/\baca\b|anterior cerebral/, 'ACA anterior cerebral artery'], [/\bpca\b|posterior cerebral/, 'PCA posterior cerebral artery'], [/\bm[12]\b/, 'middle cerebral artery MCA'], [/\ba[12]\b/, 'anterior cerebral artery ACA'], [/\bp[12]\b/, 'posterior cerebral artery PCA'], [/internal carotid/, 'ICA'], [/communicating/, 'ACOM PCOM'],
  [/aspects/, 'Alberta early CT score'], [/insular ribbon/, 'early ischemic change'], [/dense artery/, 'hyperdense MCA sign'], [/look at the eyes/, 'gaze deviation'], [/core and mismatch|four maps/, 'CTP perfusion Tmax CBF penumbra'], [/^collaterals|collaterals /, 'collateral score'],
  [/\bcrao\b/, 'central retinal artery occlusion'], [/\bbrao\b/, 'branch retinal artery occlusion'], [/\bcrvo\b/, 'central retinal vein occlusion'], [/\bbrvo\b/, 'branch retinal vein occlusion'], [/\bnaion\b/, 'nonarteritic anterior ischemic optic neuropathy'], [/\baion\b|giant cell/, 'GCA giant cell temporal arteritis'], [/amaurosis/, 'transient monocular vision loss TMVL'], [/angle closure/, 'glaucoma'], [/occipital stroke/, 'hemianopia'],
  [/\bpres\b/, 'posterior reversible encephalopathy syndrome'], [/\brcvs/, 'reversible cerebral vasoconstriction syndrome thunderclap'], [/cns vasculitis/, 'PACNS primary angiitis'], [/moyamoya/, 'RNF213'], [/fibromuscular/, 'FMD'], [/\bvzv\b/, 'varicella zoster shingles'], [/vasospasm/, 'delayed cerebral ischemia DCI'], [/thunderclap/, 'worst headache'],
  [/internuclear|\bino\b/, 'INO MLF medial longitudinal fasciculus'], [/hints/, 'HINTS head impulse nystagmus test of skew vertigo dizziness'], [/third nerve/, 'CN3 oculomotor'], [/fourth nerve/, 'CN4 trochlear'], [/sixth nerve/, 'CN6 abducens'], [/parinaud/, 'dorsal midbrain'], [/bppv/, 'benign paroxysmal positional vertigo'], [/supranuclear/, 'PSP'], [/myasthenia/, 'MG'], [/vestibular neuritis/, 'labyrinthitis vertigo'], [/\bpprf\b|frontal eye field/, 'gaze palsy'],
  [/locked/, 'ventral pontine'], [/top of the basilar|percheron/, 'thalamus thalamic'], [/pure motor|pure sensory|sensorimotor|ataxic hemiparesis|clumsy/, 'lacunar lacune small vessel'], [/barrel/, 'watershed border zone'], [/border zone/, 'watershed'], [/dejerine/, 'thalamic pain central'], [/gerstmann/, 'agraphia acalculia finger agnosia'],
  [/anterior spinal|clot at cord/, 'ASA spinal cord infarction'], [/broca|wernicke|conduction|transcortical|anomic|^global$/, 'aphasia'],
  [/glasgow/, 'GCS'], [/uncal/, 'herniation blown pupil'], [/central, straight/, 'transtentorial herniation'], [/breathing patterns/, 'Cheyne-Stokes apneustic ataxic'], [/blood pressure and pulse/, 'Cushing triad'], [/pressure in the head|intracranial pressure/, 'ICP'], [/circulatory arrest/, 'brain death'], [/bubble/, 'PFO agitated saline right-to-left shunt'], [/watch for emboli/, 'HITS microemboli'],
  [/abc\/2/, 'hematoma volume'], [/spot sign/, 'contrast extravasation'], [/blend sign|satellite|dark areas inside|irregular edge/, 'hematoma expansion sign'], [/predicts growth/, 'hematoma expansion'],
  [/tici/, 'thrombolysis in cerebral infarction mTICI eTICI reperfusion'], [/grade a run/, 'TICI mTICI'], [/shine-through/, 'DWI ADC'], [/dwi-flair/, 'wake-up stroke'], [/gre \(t2/, 'susceptibility microbleeds'], [/how old is it/, 'hemorrhage age hematoma stages methemoglobin age of an infarct'],
  [/microbleed/, 'CMB SWI'], [/perivascular/, 'Virchow-Robin'], [/white matter/, 'leukoaraiosis Fazekas WMH'], [/lacune/, 'lacunar'], [/siderosis/, 'cSS'], [/inflammation/, 'CAA-ri ARIA'], [/amyloid|caa/, 'CAA cerebral amyloid angiopathy'], [/^probable|^possible|^definite/, 'Boston criteria CAA'],
  [/tenecteplase|alteplase/, 'TNK tPA thrombolytic'], [/oral anticoagulant/, 'DOAC apixaban rivaroxaban dabigatran'], [/amyloid antibody/, 'lecanemab donanemab'], [/hemicraniectomy/, 'decompressive craniectomy surgery DESTINY'], [/medicines/, 'mannitol hypertonic saline osmotic'], [/pineal/, 'midline shift'], [/edema score/, 'malignant infarction'],
  [/phases|elapss/, 'aneurysm rupture growth risk score'], [/grade: the risk/, 'Spetzler-Martin AVM'], [/borden|cognard/, 'classification dAVF'], [/^the whoosh/, 'pulsatile tinnitus'], [/behind the eye/, 'carotid-cavernous fistula CCF'], [/fistulas of the spine/, 'spinal dAVF Foix-Alajouanine'],
  [/sagittal sinus|transverse|deep veins|cortical vein|cavernous sinus$/, 'CVT CVST cerebral venous sinus thrombosis'], [/toast/, 'classification etiologic'], [/pfo/, 'patent foramen ovale RoPE PASCAL closure'], [/atrial fibrillation|how much af/, 'AF afib'], [/four things that hang/, 'vegetation fibroelastoma Libman-Sacks NBTE Lambl'], [/duke/, 'endocarditis criteria'], [/an aneurysm far/, 'mycotic infectious aneurysm'], [/black dots/, 'microbleeds'], [/clots in the left ventricle/, 'LV thrombus'], [/atrial appendage/, 'LAA'],
  [/^antiplatelets/, 'aspirin clopidogrel ticagrelor DAPT dual antiplatelet'], [/anticoagulant timing/, 'when to start DOAC after stroke'], [/^carotid$/, 'endarterectomy stent CEA CAS revascularization'], [/eclampsia/, 'postpartum preeclampsia'], [/weak heart/, 'peripartum cardiomyopathy'], [/week by week/, 'pregnancy pregnant'],
  [/cadasil|notch3/, 'NOTCH3'], [/^hht/, 'hereditary hemorrhagic telangiectasia Osler-Weber-Rendu'], [/rvcl/, 'TREX1'], [/cavernoma/, 'CCM cavernous malformation'], [/fabry/, 'GLA'],
  [/rankin chart/, 'mRS modified Rankin scale shift number needed to treat NNT'], [/still acceptable/, 'noninferiority margin'], [/stopping rule|safety monitoring/, 'interim analysis DSMB'], [/when the cap tears|torn cap/, 'plaque rupture'], [/^carotid web/, 'intimal fibroplasia'], [/near-occlusion/, 'string sign'], [/small since birth/, 'hypoplasia'], [/two weeks on one page/, 'aSAH timeline nimodipine rebleeding vasospasm hydrocephalus'], [/bleeding inside (the|a) plaque|^bleeding inside$/, 'intraplaque hemorrhage IPH'],
  [/border-zone|low flow|too low/, 'hemodynamic watershed'], [/neglect/, 'inattention'], [/hoover/, 'functional weakness'], [/drooping lid|droopy lid/, 'Horner syndrome'], [/model gives for 6 months/, 'prediction prognosis'], [/owl eyes/, 'snake eye sign'], [/mobile stroke|call ahead/, 'prenotification EMS']
];
const more = t => ALSO.filter(([re]) => re.test(norm(t))).map(x => x[1]).join(' ');
const row = (t, m, words = more(t)) => m != null && String(m) !== t ? [t, words, String(m)] : words ? [t, words] : [t];

const P = read('tools/places.json').map(({ items, ...r }) => ({ ...r, items: items.map(t => row(t)) }));
P.push({ sim: 'vision-loss', kind: 'By deficit', how: 'hash', items: DEFICITS.map(d => row(d.name, d.id, [d.term, more(d.name)].filter(Boolean).join(' '))) });
const KIND = { 'stroke-syndromes': 'Syndrome', thrombolysis: 'Time window', penumbra: 'Experiment', thrombectomy: 'Practice' }, OPENLY = ['stroke-syndromes', 'thrombolysis'];
for (const s of D.simulators) {
  if (s.slug === 'code-stroke') { P.push({ sim: s.slug, kind: 'Practice case', how: 'open', items: CODES.map(c => row(c.topic, c.id, '')) }); continue; } // the page itself offers its cases by these topics
  const L = (C[s.slug]?.cases || []).filter(c => !/\d$/.test(c[1]) && !/^Case \d/.test(c[1]) || OPENLY.includes(s.slug)); // "Case 4" finds nothing useful
  if (L.length) P.push({ sim: s.slug, kind: KIND[s.slug] || 'Practice case', how: 'open', items: L.map(c => row(c[1], c[0], OPENLY.includes(s.slug) ? more(c[1]) : '')) });
}
P.push({ sim: 'clinical-trials', kind: 'Landmark trial', steps: ['#landmark'], how: 'fill', where: '#lq', items: LANDMARKS.map(t => t.name).filter((n, i, L) => L.findIndex(x => norm(x) === norm(n)) === i).map(n => [n]) }); // SWITCH and SWiTCH come up together

const out = {
  groups: [...D.groups.map(g => [g.id, g.title]), ...D.labs.map(l => [l.color, l.tab])],
  sims: [...D.simulators.map(s => ({ slug: s.slug, title: s.title, group: s.group, level: s.level, summary: s.summary, words: s.words || '', total: s.track.total, of: s.track.of })), ...D.labs.map(s => ({ slug: s.slug, title: s.title, group: s.color, summary: s.summary, words: s.words || '', total: s.track.total, of: s.track.of, url: s.url }))],
  places: P, same: SAME, ask: ASK, start: START
};
const seen = new Set(), all = places(structuredClone(out)); // the address of a place is made from its name, so two may not be the same
for (const p of all) { const k = p.sim?.slug + '/' + (p.how === 'open' ? 'open ' + p.match : p.id); if (!p.sim || seen.has(k)) throw new Error(`find.json: ${k} is there twice, or its simulator is gone`); seen.add(k); }
for (const k of [...ASK.flatMap(a => a[1]), ...START]) { const [sim, title] = k.split(/:(.*)/), p = title && all.find(p => p.sim.slug === sim && p.title === title); if (!out.sims.some(s => s.slug === sim) || title && !p) throw new Error(`words.mjs: ${k} is not there`); if (p?.kind === 'Practice case') throw new Error(`words.mjs: ${k} is a practice case, and pointing at it would give its answer away`); }
const lines = L => L.map(s => JSON.stringify(s)).join(',\n');
writeFileSync(new URL('assets/find.json', R), `{"groups":${JSON.stringify(out.groups)},\n"start":${JSON.stringify(START)},\n"sims":[\n${lines(out.sims)}\n],\n"same":[\n${lines(SAME)}\n],\n"ask":[\n${lines(ASK)}\n],\n"places":[\n${lines(P)}\n]}\n`);

// the words that a learner reads in each simulator and the list above does not have. Of the many simulators that mention diabetes, the six that do so most
const have = new Set(norm(JSON.stringify([out.sims, out.places])).match(/[a-z]+/g)), M = {};
out.sims.forEach((s, i) => {
  const dir = new URL(s.url || `simulators/${s.slug}/`, R), n = {}; let t = '';
  for (const f of readdirSync(dir).filter(f => /\.(js|html)$/.test(f) && !/three|orbit|\.min\./i.test(f))) {
    const x = readFileSync(new URL(f, dir), 'utf8'); // in scripts, only text in quotes that holds a space and a word
    t += ' ' + (f.endsWith('.js') ? (x.replace(/^\s*\/\/.*$/gm, '').match(/'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`|"(?:[^"\\\n]|\\.)*"/g) || []).filter(y => / [a-z]/.test(y)).join(' ') : x.replace(/<script[^]*?<\/script>|<style[^]*?<\/style>|<[^>]+>/g, ' '));
  }
  for (const w of norm(t).match(/(?<![a-z0-9$_.-])[a-z]{5,}(?![a-z0-9_(=])/g) || []) n[w] = (n[w] || 0) + 1;
  for (const w in n) if (!have.has(w)) (M[w] ||= []).push([i, n[w]]);
});
const keep = Object.entries(M).filter(x => x[1].length <= 20 && (x[1].length > 1 || x[1][0][1] > 1 || x[0].length > 7)).map(([w, L]) => [w, L.sort((a, b) => b[1] - a[1]).slice(0, 6).map(y => y[0])]).sort((a, b) => a[0] < b[0] ? -1 : 1);
writeFileSync(new URL('assets/find-more.json', R), `{\n${keep.map(([w, L]) => `"${w}":${JSON.stringify(L)}`).join(',\n')}\n}\n`);
console.log(all.length, 'places for the search, and', keep.length, 'more words');
