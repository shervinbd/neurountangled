// Published results. Patient counts per Rankin score were worked back from the published percentages and group
// sizes; tests/logic.test.mjs checks that they add up to the published totals.
export const REFS = {
  defuse: ['Albers GW, et al. Thrombectomy for stroke at 6 to 16 hours with selection by perfusion imaging (DEFUSE 3). N Engl J Med. 2018;378:708-718.', '10.1056/NEJMoa1713973'],
  ims: ['Broderick JP, et al. Endovascular therapy after intravenous t-PA versus t-PA alone for stroke. N Engl J Med. 2013;368:893-903.', '10.1056/NEJMoa1214300'],
  atach: ['Qureshi AI, et al. Intensive blood-pressure lowering in patients with acute cerebral hemorrhage. N Engl J Med. 2016;375:1033-1043.', '10.1056/NEJMoa1603460'],
  point: ['Johnston SC, et al. Clopidogrel and aspirin in acute ischemic stroke and high-risk TIA (POINT). N Engl J Med. 2018;379:215-225.', '10.1056/NEJMoa1800410'],
  sammpris: ['Chimowitz MI, et al. Stenting versus aggressive medical therapy for intracranial arterial stenosis (SAMMPRIS). N Engl J Med. 2011;365:993-1003.', '10.1056/NEJMoa1105335'],
  devt: ['Zi W, et al. Effect of endovascular treatment alone vs intravenous alteplase plus endovascular treatment on functional independence in patients with acute ischemic stroke: the DEVT randomized clinical trial. JAMA. 2021;325:234-243.', '10.1001/jama.2020.23523'],
  skip: ['Suzuki K, et al. Effect of mechanical thrombectomy without vs with intravenous thrombolysis on functional outcome among patients with acute ischemic stroke: the SKIP randomized clinical trial. JAMA. 2021;325:244-253.', '10.1001/jama.2020.23522'],
  consort: ['Moher D, et al. CONSORT 2010 explanation and elaboration: updated guidelines for reporting parallel group randomised trials. BMJ. 2010;340:c869.', '10.1136/bmj.c869'],
  obf: ['O’Brien PC, Fleming TR. A multiple testing procedure for clinical trials. Biometrics. 1979;35:549-556.', '10.2307/2530245'],
  angel: ['Huo X, et al. Trial of endovascular therapy for acute ischemic stroke with large infarct. N Engl J Med. 2023;388:1272-1283.', '10.1056/NEJMoa2213379'],
  taste: ['Parsons MW, et al. Tenecteplase versus alteplase for thrombolysis in patients selected by use of perfusion imaging within 4·5 h of onset of ischaemic stroke (TASTE). Lancet Neurol. 2024;23:775-786.', '10.1016/S1474-4422(24)00206-0'],
  consort25: ['Hopewell S, et al. CONSORT 2025 statement: updated guideline for reporting randomised trials. BMJ. 2025;389:e081123.', '10.1136/bmj-2024-081123'],
  extend: ['Ma H, et al. Thrombolysis guided by perfusion imaging up to 9 hours after onset of stroke (EXTEND). N Engl J Med. 2019;380:1795-1803.', '10.1056/NEJMoa1813046'],
  tesla: ['Yoo AJ, et al. Thrombectomy for stroke with large infarct on noncontrast CT: the TESLA randomized clinical trial. JAMA. 2024;332:1355-1366.', '10.1001/jama.2024.13933'],
  annexa: ['Connolly SJ, et al. Andexanet for factor Xa inhibitor-associated acute intracerebral hemorrhage. N Engl J Med. 2024;390:1745-1755.', '10.1056/NEJMoa2313040'],
  crest2: ['Brott TG, et al. Medical management and revascularization for asymptomatic carotid stenosis. N Engl J Med. 2026;394:219-231.', '10.1056/NEJMoa2508800'],
  acas: ['ACAS Executive Committee. Endarterectomy for asymptomatic carotid artery stenosis. JAMA. 1995;273:1421-1428.', '10.1001/jama.273.18.1421'],
  bassler: ['Bassler D. Stopping randomized trials early for benefit and estimation of treatment effects: systematic review and meta-regression analysis. JAMA. 2010;303:1180-1187.', '10.1001/jama.2010.310'],
};
export const cite = k => `<sup><a href="#r-${k}">${Object.keys(REFS).indexOf(k) + 1}</a></sup>`;

export const RANKIN = ['No symptoms', 'Symptoms, but no significant disability: does all usual duties and activities', 'Slight disability: cannot do everything as before, but looks after own affairs', 'Moderate disability: needs some help, but walks without assistance', 'Moderately severe disability: cannot walk or meet bodily needs without help', 'Severe disability: bedridden, needs constant care', 'Died'];

export const CHARTS = {
  defuse: { name: 'DEFUSE 3', year: 2018, asked: 'Thrombectomy 6 to 16 hours after stroke, in people with salvageable tissue on perfusion imaging', a: 'Thrombectomy', b: 'Medical therapy', A: [9, 15, 17, 14, 17, 7, 13], B: [7, 4, 4, 14, 24, 14, 23],
    paper: 'an odds ratio of 2.77 for a shift toward a better score (P < 0.001), and 45% against 17% with scores 0 to 2',
    see: 'The bars separate at almost every score, so the finding does not hang on one cut-off. At the far left they nearly meet: 10% and 8% had no symptoms at all.' },
  ims: { name: 'IMS III', year: 2013, asked: 'Endovascular treatment added to intravenous alteplase, compared with alteplase alone', a: 'Endovascular + alteplase', b: 'Alteplase alone', A: [53, 69, 55, 71, 64, 20, 83], B: [19, 39, 28, 35, 30, 15, 48],
    paper: 'an adjusted difference of 1.5 points for scores 0 to 2 (95% CI −6.1 to 9.1)',
    see: 'The bars nearly line up. This chart leaves out 27 people with no usable 90-day score. The primary analysis counted them as poor outcomes, which is why the paper reports 40.8% and 38.7% for scores 0 to 2 and this chart gives 42.7% and 40.2%.' },
  atach: { name: 'ATACH-2', year: 2016, asked: 'Intensive or standard blood pressure lowering after intracerebral hemorrhage', a: 'Intensive', b: 'Standard', A: [24, 95, 92, 84, 125, 28, 33], B: [34, 94, 83, 88, 127, 20, 34],
    paper: 'an adjusted risk ratio of 1.04 for scores 4 to 6 (95% CI 0.85 to 1.27)',
    see: 'The chart leaves out 39 of the 1,000 people, who had no 90-day score. The bars cross back and forth. When that happens, one cut-off can lean one way and the next cut-off the other way. The trial chose its cut-off, 0 to 3 against 4 to 6, before it began.' },
  angel: { name: 'ANGEL-ASPECT', year: 2023, asked: 'Endovascular treatment added to medical management, compared with medical management alone, for a large infarct', a: 'Endovascular + medical', b: 'Medical management', A: [9, 19, 41, 39, 45, 27, 50], B: [0, 8, 18, 49, 60, 45, 45],
    paper: 'a generalized odds ratio of 1.37 for a shift toward a better score (95% CI 1.11 to 1.69)',
    see: 'The gap is wide at the favorable end and closes toward the right. At the far right the line leans the other way: 21.7% and 20.0% died. So more people were independent, but the trial did not show fewer deaths. One of the 456 people withdrew and is not in the chart.' },
};

// Ischemic events and major bleeding within 90 days in POINT
export const POINT = { n: 2432, m: 2449, ischemic: [121, 160], bleed: [23, 10] };

export const NI = {
  devt: { name: 'DEVT', a: [63, 116], b: [55, 118], lo: -.051, margin: -.10, says: 'margin −10 points' },
  skip: { name: 'SKIP', a: [60, 101], b: [59, 103], lo: -.114, or: .74, says: 'margin odds ratio 0.74' },
};

// The page uses scientific terms. These everyday words are added to the search only, so that both ways of asking work.
export const EVERYDAY = [
  [/tenecteplase|\bTNK\b/i, 'tnk tnkase metalyse'],
  [/alteplase/i, 'tpa t-pa rtpa rt-pa'],
  [/dabigatran|rivaroxaban|apixaban|edoxaban|ximelagatran|direct oral anticoagulant|\b(TIMING|ELAN|OPTIMAS|SINGLE-AF|ALONE-AF|FRAIL-AF)\b/i, 'doac noac doacs noacs direct oral anticoagulant'],
  [/\baf\b|atrial fibrillation/i, 'af afib a-fib atrial fibrillation'],
  [/transient|\bTIA\b/i, 'tia mini-stroke transient ischemic attack'],
  [/thromboly|alteplase|tenecteplase|reteplase|prourokinase/i, 'thrombolytics ivt thrombolysis clot-dissolving clot dissolving drug clot buster tpa t-pa lysis'],
  [/thrombectomy|endovascular|embolectomy|stent retriever|intra-arterial/i, 'clot removal clot retrieval evt mt'],
  [/occlusion|thrombectomy|embolectomy/i, 'blocked artery blockage'],
  [/ha?emorrhag/i, 'bleeding bleed brain bleed hemorrhage haemorrhage'],
  [/intracerebral|hematoma|\bich\b/i, 'intracerebral hemorrhage brain bleeding brain bleed ich'],
  [/aneurysm|subarachnoid|nimodipine|clazosentan/i, 'subarachnoid hemorrhage sah brain bleeding burst'],
  [/vein|venous|thrombo[st]/i, 'blood clot clots dvt'],
  [/myocardial/i, 'heart attack'],
  [/antiplatelet|aspirin|clopidogrel|ticagrelor|dipyridamole|cilostazol/i, 'blood thinner'],
  [/anticoag|warfarin|heparin|apixaban|rivaroxaban|dabigatran|edoxaban|danaparoid/i, 'blood thinner'],
  [/dissection/i, 'torn neck artery tear'],
  [/intracranial arterial stenosis/i, 'narrowed artery in the head narrowing icad'],
  [/carotid/i, 'neck artery narrowing cea cas'],
  [/craniectomy|decompressive/i, 'skull surgery removal swelling hemicraniectomy'],
  [/glucose|hyperglycemia/i, 'blood sugar'],
  [/dysphagia/i, 'swallowing'],
  [/mobilization/i, 'getting out of bed'],
  [/glyceryl/i, 'nitrate patch nitroglycerin gtn ambulance'],
  [/prehospital|transport/i, 'ambulance'],
  [/antihypertensive|blood pressure|systolic/i, 'high blood pressure drugs hypertension'],
  [/PFO|patent foramen/i, 'pfo hole in the heart patent foramen ovale'],
  [/cerebral venous/i, 'cvst cvt sinus vein thrombosis blood clot'],
  [/salt/i, 'sodium diet'],
  [/diabetes|liraglutide/i, 'high blood sugar'],
  [/PCSK9|evolocumab|ezetimibe|LDL/i, 'cholesterol lipids'],
  [/left atrial appendage/i, 'watchman device'],
  [/anesthesia|sedation/i, 'asleep put to sleep breathing tube'],
  [/screening|monitor|recorder|ECG/, 'heart monitor looking for atrial fibrillation'],
  [/aphasia|speech/i, 'language talking'],
  [/walking|robot|physiotherapy/i, 'rehab exercise'],
  [/atrial/i, 'irregular heartbeat afib af'],
  [/ischemic conditioning/i, 'cuff squeezing arms'],
  [/sphenopalatine/i, 'nerve cluster behind the nose'],
  [/posterior circulation|basilar/i, 'back circulation'],
  [/TIA\b/, 'mini-stroke mini stroke transient ischemic attack'],
  [/cholesterol|statin/i, 'lipids'],
  [/dual antiplatelet|(plus|added to|or without|with) (aspirin|dipyridamole|clopidogrel)/i, 'two drugs dapt dual antiplatelet therapy'],
  [/penumbra|perfusion|mismatch/i, 'brain to save scan'],
  [/wake-up|unknown onset/i, 'waking wake up'],
  [/treadmill/i, 'walking'],
  [/arteriovenous/i, 'avm'],
];
export const everyday = t => EVERYDAY.filter(([r]) => r.test([t.name, t.tested, t.outcome, t.area, (t.bars || []).map(b => b[0]).join(' '), /direct oral anticoag/i.test(t.ref) ? 'direct oral anticoagulant' : ''].join(' '))).map(([, w]) => w).join(' ');

// Search text: lower case, one kind of hyphen, and American spelling
export const plain = s => s.toLowerCase().replace(/[‐-–]/g, '-').replace(/(h|sch|n)aem/g, '$1em').replace(/oedem/g, 'edem').replace(/anaesth/g, 'anesth');
// A short word such as AF or ICH has to stand alone, or it would match inside “after” and “which”. If it stands alone nowhere, it is the start of a longer word that is still being typed.
export function matcher(word, texts) {
  if (word.length > 3) return s => s.includes(word);
  const at = `(?<![a-z0-9])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, whole = new RegExp(at + '(?![a-z0-9])'), start = new RegExp(at);
  return texts.some(s => whole.test(s)) ? s => whole.test(s) : s => start.test(s);
}

// "ELAN trial" means ELAN: most cards do not use the word trial, so it must not hide them
export const asked = q => { const w = plain(q).split(/\s+/).filter(Boolean), own = w.filter(x => !/^(trials?|study|studies|the)$/.test(x)); return own.length ? own : w; };
// Names without spaces and hyphens, so that MRCLEAN, DEFUSE-3 and CREST2 work. A name also goes by the part before a comma or a bracket.
export const squash = s => plain(s).replace(/[^a-z0-9]/g, '');
const own = name => [...new Set([name, name.split(/,| \(/)[0]].flatMap(n => [squash(n), squash(asked(n).join(' '))]))];
export const named = (q, name) => own(name).includes(squash(asked(q).join(' ')));
// How many letters are wrong, missing, extra or swapped
export function slips(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); }
  return d[a.length][b.length];
}
// The trials whose names come closest to a misspelled one, such as ELON for ELAN: one slip, or two in a name of seven letters or more
export function closest(q, trials) {
  const w = squash(asked(q).join(' ')), max = w.length < 4 ? 0 : w.length < 7 ? 1 : 2; if (!max) return [];
  const far = trials.map(t => Math.min(...own(t.name).map(n => Math.abs(n.length - w.length) > max ? 99 : slips(w, n)))), best = Math.min(...far);
  return best > max ? [] : trials.filter((_, i) => far[i] === best);
}

// A percentage of people is drawn on a bar that stands for all 100%. A yearly rate is not a share of people, so it stays a number with its own unit.
export const isRate = t => /per (year|1,?00)/.test(t.outcome || '');
export const unit = t => /per 1,?00/.test(t.outcome || '') ? '' : '%';

// What the papers concluded. These never change with the slider.
export const VERDICTS = [
  { k: 'devt', name: 'DEVT', got: 'Noninferior', ok: 1, text: 'It accepted up to 10 fewer favorable outcomes per 100. It found 7.7 more, and the interval reaches down to 5.1 fewer. That stays clear of the margin.' },
  { k: 'skip', name: 'SKIP', got: 'Not shown', text: 'Its margin was an odds ratio of 0.74. It found 1.09, but the interval reaches down to 0.63, past the margin. So the question stays open. This does not show that thrombectomy alone is worse.' },
  { k: 'taste', name: 'TASTE', got: 'Met in one analysis of two', text: 'It accepted up to 3 fewer per 100. Counting everyone as assigned, the interval reaches 3.3 fewer, just past the margin. Counting only those treated as planned, it reaches 2 fewer and stays clear.' },
];

export const STOPPED = [
  { k: 'defuse', name: 'DEFUSE 3', n: 182, of: 476, why: 'Benefit', text: 'Another trial of late thrombectomy, DAWN, reported a benefit first. Enrollment paused, an unplanned interim analysis was requested, and the result had crossed the boundary set for benefit (P below 0.0025).' },
  { k: 'devt', name: 'DEVT', n: 234, of: 970, why: 'Noninferiority shown', text: 'The first planned analysis, of five, came after 194 people. The result was only just strong enough to stop (a z statistic of 2.40, with the boundary at 2.36). The authors note that stopping early can overstate an effect.' },
  { k: 'ims', name: 'IMS III', n: 656, of: 900, why: 'Futility', text: 'The rule was to stop if the chance of success at the end (conditional power) fell below 20%, even assuming that the planned effect was real. It did.' },
  { k: 'atach', name: 'ATACH-2', n: 1000, of: 1280, why: 'Futility', text: 'The trial was built to find a difference of 10 points. At the second interim analysis the groups were about 1 point apart.' },
  { k: 'sammpris', name: 'SAMMPRIS', n: 451, of: 764, why: 'Harm and futility', text: 'Within 30 days, 14.7% of the stenting group had a stroke or died, against 5.8% with medical management. There was no prespecified stopping rule for safety. The board acted on the strokes and deaths within 30 days and on almost no chance of a later benefit.' },
  { k: 'point', name: 'POINT', n: 4881, of: 5840, why: 'Harm and benefit together', text: 'Major bleeding crossed its safety boundary first. A planned analysis then showed that the reduction in ischemic events had crossed the boundary for benefit. Both findings were real parts of the same result.' },
  { k: 'angel', name: 'ANGEL-ASPECT', n: 456, of: 502, why: 'Benefit', text: 'The second planned interim analysis, with 336 people followed for 90 days, crossed the boundary for benefit. By then 120 more had entered, and they were followed too.' },
];
