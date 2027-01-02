/* Writes teach/cases.json: every case that an instructor can assign, read from the simulators' own case files.
   Run after a case is added, removed or renamed: node tools/cases.mjs
   A simulator is one of three kinds:
     cases   each case can be assigned on its own. [id for the progress record, what the learner sees, what only the instructor sees]
     any     its patients come in a random or fixed order, so an assignment asks for a number of them
     whole   one long case that is assigned as a whole */
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
const R = new URL('../', import.meta.url), S = new URL('simulators/', R);
const load = f => import(new URL(f, S));
// the simulators with classic scripts: run the file on its own and read one name from it
const classic = (f, name, g = {}) => { const c = vm.createContext({ ...g }); c.window = c.root = c.self = c; return vm.runInContext(`${readFileSync(new URL(f, S), 'utf8')}\n;${name}`, c); };
const cut = (t, n = 110) => { t = String(t).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); if (t.length <= n) return t; const stop = t.slice(0, n).lastIndexOf('. '); return stop > 30 ? t.slice(0, stop + 1) : t.slice(0, t.lastIndexOf(' ', n)) + '…'; };
const list = (L, f) => L.map((c, i) => f(c, i).map(x => x == null ? '' : cut(x)));
const nth = w => i => `${w} ${i + 1}`, P = nth('Patient'), C = nth('Case');
const out = {};

{ const L = classic('coma-exam/logic.js', 'Coma'), x = classic('coma-exam/cases.js', 'root.Cases', { Coma: L });
  out['coma-exam'] = list(x.CASES, (c, i) => [c.id, P(i), c.tale]); }
{ const x = classic('stroke-syndromes/syndromes.js', 'ALL'); out['stroke-syndromes'] = list(x, s => [s.id, s.name || s.n || s.title, s.group]); }
{ const { CASES, KINDS } = await load('aphasia/scripts.js'), N = { tma: 'Transcortical motor', tsa: 'Transcortical sensory', mixed: 'Mixed transcortical' };
  out.aphasia = list(CASES, (c, i) => [c.id, P(i), `${c.who}. ${c.what || (N[c.type] || c.type[0].toUpperCase() + c.type.slice(1)) + ' aphasia'}`]); }
{ const { CASES } = await load('vision-loss/cases.js'), { byId, COND } = await load('vision-loss/conditions.js'), { DEFICITS } = await load('vision-loss/deficits.js');
  const nm = k => (typeof byId === 'function' ? byId(k) : byId?.[k] || COND.find(c => c.id === k)).name;
  out['vision-loss'] = DEFICITS.flatMap(d => d.cases.map((k, i) => { const c = CASES.find(x => x.id === k); return [k, `${d.name}, patient ${i + 1}`, cut(`${c.who}. ${nm(c.c)}`), `${d.id}-${i + 1}`]; })).filter((c, i, L) => L.findIndex(x => x[0] === c[0]) === i); } // three patients sit under two deficits
{ const { FIND, READ, SITES } = await load('aneurysm-avm/cases.js');
  out['aneurysm-avm'] = [...list(FIND, (c, i) => ['find-' + c.id, `Aneurysm case ${i + 1}`, c.look ? 'No aneurysm' : c.site ? `${SITES[c.site]?.name || SITES[c.site]?.[0] || SITES[c.site]}, ${c.mm} mm` : 'Several aneurysms']), ...list(READ, (c, i) => ['read-' + c.id, `AVM case ${i + 1}`, c.name])]; }
{ const { TASKS } = await load('intracranial-atherosclerosis/logic.js'), { CASES } = await load('intracranial-atherosclerosis/content.js');
  out['intracranial-atherosclerosis'] = [...list(TASKS, (t, i) => [t.id, `Place the plaque ${i + 1}`, t.title]), ...list(CASES, (c, i) => [c.id, `Read the scans ${i + 1}`, c.name])]; }
{ const { PLATES, CASES, DRILL } = await load('thrombectomy/cases.js');
  out.thrombectomy = [...list(PLATES, c => ['name-' + c.id, `Name the vessels: ${c.title.replace(/^./, x => x.toLowerCase())}`, '']), ...list(CASES, (c, i) => ['find-' + c.id, `Find the occlusion ${i + 1}`, c.name]), ...list(DRILL, (c, i) => ['grade-' + c.run, `Grade with TICI ${i + 1}`, `${c.block}, grade ${c.grade}`])]; }
{ const { CASES } = await load('stroke-ct/cases.js'); out['stroke-ct'] = list(CASES, (c, i) => [c.id, C(i), c.who]); }
{ const { CASES, CLUES, CAUSES, SITES } = await load('hemorrhage-ct/cases.js');
  out['hemorrhage-ct'] = [...list(CASES, (c, i) => [c.id, `Measure and read, case ${i + 1}`, `${c.who}. ${SITES[c.site]}`]), ...list(CLUES, (c, i) => [c.id, `Find the cause, case ${i + 1}`, `${CAUSES[c.right]}. ${c.who}`])]; }
{ const { CASES, READS } = await load('stroke-mri/cases.js'), r = Object.fromEntries(READS); out['stroke-mri'] = list(CASES, (c, i) => [c.id, C(i), `${c.who}. ${r[c.read]}`]); }
{ const { CASES, NAMES } = await load('small-vessel/data.js'), r = Object.fromEntries(NAMES); out['small-vessel'] = list(CASES, (c, i) => [c.id, C(i), `${c.who}. ${r[c.name]}`]); }
{ const { CASES } = await load('arterial-dissection/content.js'); out['arterial-dissection'] = list(CASES, (c, i) => [c.id, P(i), `${c.name}${c.name.endsWith("?") ? "" : "."} ${c.sim ? 'Simulated scans' : 'Published scans'}, ${c.visits.length} questions`]); }
{ const { REAL, CASES, DX } = await load('carotid-occlusion/content.js'), r = Object.fromEntries(DX.map(d => [d.id, d.n]));
  out['carotid-occlusion'] = [...list(REAL, (c, i) => [`scan-${i + 1}`, `Real scan ${i + 1}`, c.o[c.a]]), ...list(CASES, (c, i) => [`patient-${i + 1}`, P(i), `${c.st} ${c.o ? 'Harder patient' : r[c.k]}`])]; }
{ const { CASES } = await load('ct-perfusion/cases.js'), M = ['little or no slow tissue', 'slow tissue, core under half of it', 'slow tissue, core half of it or more'], { pattern } = await load('ct-perfusion/logic.js');
  out['ct-perfusion'] = list(CASES, (c, i) => [c.id, C(i), `${c.d.age}-year-old ${c.d.sex === 'M' ? 'man' : 'woman'}, NIHSS ${c.d.nihss}: ${M[pattern(c.d.vol)]}`]); }
{ const { CASES, ANS } = await load('dual-energy-ct/cases.js'); out['dual-energy-ct'] = list(CASES, (c, i) => [c.id, C(i), `${ANS[c.a]}. ${c.who}`]); }
{ const { CASES } = await load('code-stroke/cases.js'); out['code-stroke'] = list(CASES, (c, i) => [c.id, `Code ${i + 1}`, c.topic]); }
{ const { WINDOWS } = await load('thrombolysis/numbers.js'); out.thrombolysis = [...WINDOWS.map(w => [w.id, w.name, `Benefit and risk in 100 people${w.sub ? `, ${w.sub}` : ''}`]), ['checklist', 'The checklist', 'Absolute and relative contraindications']]; }
{ const { CASES } = await load('stroke-or-mimic/cases.js'), n = { aura: 'Migraine aura', stroke: 'Stroke', seizure: 'Seizure', both: 'Seizure and stroke', glucose: 'Low glucose', functional: 'Functional weakness' };
  out['stroke-or-mimic'] = list(CASES, c => [c.id, c.title, n[c.dx]]); }
{ const { CASES, DX } = classic('tia/cases.js', '({ CASES, DX })'); out.tia = list(CASES, c => [c.id, c.title, `${DX[[].concat(c.dx)[0]]}. ${c.intro}`]); }
{ const { CASES } = await load('ich-first-day/cases.js'); out['ich-first-day'] = list(CASES, c => [c.id, c.title || c.name, c.sub || c.dx || c.line || '']); }
{ const { CASES } = await load('subarachnoid-hemorrhage/cases.js'); out['subarachnoid-hemorrhage'] = list(CASES, c => [c.id, c.name, c.topic]); }
{ const x = classic('malignant-edema/cases.js', 'CASES'); out['malignant-edema'] = list(x, (c, i) => { const a = c.q[0].o[c.q[0].a]; return [c.id, nth('Scan')(i), a.length < 9 ? `${c.q[0].t} ${a}` : a]; }); }
{ const { CASES, CAUSES } = await load('stroke-cause/data.js'); out['stroke-cause'] = list(CASES, (c, i) => [c.id, P(i), `${c.who}. ${c.story}`]); }
{ const { CASES } = await load('beyond-stenosis/content.js'); out['beyond-stenosis'] = list(CASES, (c, i) => [c.id, C(i), c.t]); }
{ const { CASES } = await load('heart-brain/cases.js'); out['heart-brain'] = list(CASES, (c, i) => [c.id, `${C(i)}: ${c.topic.toLowerCase()}`, c.finding]); }
{ const { CASES } = await load('endocarditis/cases.js'); out.endocarditis = list(CASES, (c, i) => [c.id, `${C(i)}: ${c.hint.toLowerCase()}`, c.finding]); }
{ const { READS } = await load('venous-thrombosis/js/reads.js'), { CASES } = await load('venous-thrombosis/js/cases.js');
  out['venous-thrombosis'] = [...list(READS, (c, i) => ['scan-' + c.id, `Read scan ${i + 1}`, c.where ? c.where.replace(/^./, x => x.toUpperCase()) : 'No clot']), ...list(CASES, c => ['case-' + c.id, c.title, c.who])]; }
{ const { CASES, CATS } = await load('caa/logic.js'); out.caa = list(CASES, (c, i) => [i, C(i), `${CATS[c.a].short}. ${c.v}`]); }
{ const x = classic('genetics/data.js', 'CASES'); out.genetics = list(x, (c, i) => [i, c.title, c.hx]); }
{ const { CASES } = await load('young-and-pregnancy/data.js'); out['young-and-pregnancy'] = list(CASES, c => [c.id, c.title, c.who]); }
{ const { CASES } = await load('prevention-clinic/cases.js'); out['prevention-clinic'] = list(CASES, c => [c.id, c.topic, `${c.who}, ${c.when}`]); }
out.penumbra = [...readFileSync(new URL('penumbra/app.js', S), 'utf8').matchAll(/^ {6}t: '([^']+)'/gm)].map((m, i) => [String(i), m[1], '']);

{ const { CASES } = await load('clot-chase/cases.js'); out['clot-chase'] = list(CASES, (c, i) => [c.id, `Patient ${i + 1}: ${c.name.toLowerCase()}`, `${c.known || c.clotName}, from the ${c.entry}`]); }
{ const { CASES } = await load('spot-the-error/cases.js'); out['spot-the-error'] = list(CASES, (c, i) => [c.id, `${C(i)}: ${c.title.toLowerCase().replace(/^./, x => x.toUpperCase()).replace(/\bct\b/gi, 'CT').replace(/\bmri\b/gi, 'MRI')}`, `${c.topic}. ${c.who}`]); }
{ const { ASKS, GAPS, FIXES } = await load('stroke-disparities/content.js');
  out['stroke-disparities'] = [...list(ASKS, (c, i) => [c.id, `Prediction ${i + 1}`, c.name]), ...list(GAPS, c => [c.id, `The gaps: ${c.name.replace(/^./, x => x.toLowerCase())}`, `${c.charts.length} charts`]), ...list(FIXES, c => [c.id, `Judge a fix: ${c.name.replace(/^(?!DESERVE)./, x => x.toLowerCase())}`, c.gap])]; }

const ANY = ['nihss', 'eye-movements', 'spinal-cord', 'vascular-territories', 'doppler', 'vasculopathies', 'stroke-recovery', 'lesion-first'], WHOLE = ['one-patient'];
const all = JSON.parse(readFileSync(new URL('simulators.json', R))), res = {};
for (const s of all.simulators) {
  const cases = out[s.slug];
  if (cases && cases.length !== s.track.total) throw new Error(`${s.slug}: ${cases.length} cases here, ${s.track.total} in simulators.json`);
  if (cases && new Set(cases.map(c => String(c[0]))).size !== cases.length) throw new Error(`${s.slug}: two cases share an id`);
  if (cases?.some(c => !c[1] || /undefined|\[object/.test(c.join(' ')))) throw new Error(`${s.slug}: a case has no name: ${JSON.stringify(cases.find(c => !c[1] || /undefined|\[object/.test(c.join(' '))))}`);
  if (cases?.some(c => !/^[\w-]+$/.test(c[0]) || /_/.test(c[0]))) throw new Error(`${s.slug}: a case id may hold only letters, digits and hyphens`);
  // a new simulator is assigned by number until its cases are listed above
  res[s.slug] = { kind: cases ? 'cases' : WHOLE.includes(s.slug) ? 'whole' : 'any', ...(cases && { cases: cases.map(c => [String(c[0]), ...c.slice(1)]) }) };
  if (!cases && !WHOLE.includes(s.slug) && !ANY.includes(s.slug)) console.log(`${s.slug} is new here: it can be assigned by number only`);
}
writeFileSync(new URL('teach/cases.json', R), '{\n' + Object.entries(res).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n') + '\n}\n');
console.log(Object.values(res).reduce((n, v) => n + (v.cases?.length || 0), 0), 'cases in', Object.values(res).filter(v => v.cases).length, 'simulators');
