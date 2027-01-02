/* The key clinical facts of the site, each with its source, and a check that every page agrees with them: node tools/facts.mjs
   tools/build.py runs it, and stops when a page says something else.
   When a guideline changes: change `ok` here first. The check then lists every place that still has the old value.
     id, fact   what is true, in words          src   where it comes from
     say        patterns that find the statement in the source files. What the brackets catch, joined by "/", must be one of `ok`
     on         the pages that state it. When one stops, the check says so, because a changed number may no longer fit the pattern
     need       [file, a pattern, what must stand within the next `within` letters (400)]: advice that must not be left out
   A page may quote another number on purpose, such as a wrong answer or a trial arm. Then add the words around it, as they stand in the file, to `quotes`, with the reason.
   This finds only what the patterns describe. It does not prove that a page is right. */
import { readFileSync, readdirSync } from 'node:fs'; import { pathToFileURL } from 'node:url';
const AIS = '2026 AHA/ASA guideline, acute ischemic stroke, 10.1161/STR.0000000000000513', ICH = '2026 AHA/ASA guideline, intracerebral hemorrhage, 10.1161/STR.0000000000000541', PREV = '2021 AHA/ASA guideline, prevention after stroke, 10.1161/STR.0000000000000375', SAH = '2023 AHA/ASA guideline, aneurysmal subarachnoid hemorrhage, 10.1161/STR.0000000000000436';
const PAIR = '(\\d{3}\\/\\d{2,3})';

export const FACTS = [
  { id: 'pressure-limits', fact: 'Pressure limits: below 185/110 before thrombolysis, below 180/105 for 24 hours after it, below 220/120 left alone without treatment, below 130/80 in the long term', src: `${AIS}; ${PREV}`,
    say: [new RegExp(`(?:below|under|over|above|up to|limit(?: is| of)?|ceiling is|before puncture(?: is|,)?|the drug is|a thrombolytic is) ${PAIR}`, 'gi')], ok: ['185/110', '180/105', '220/120', '130/80'],
    on: ['code-stroke', 'one-patient', 'penumbra', 'thrombolysis', 'young-and-pregnancy', 'prevention-clinic', 'lecture'] },
  { id: 'pressure-before', fact: 'Before thrombolysis the pressure is below 185/110', src: AIS,
    say: [new RegExp(`(?:limit before (?:a thrombolytic|the drug) is|waits for a pressure below|has to be below|aim below|Is the pressure below|pressure is over|Before intravenous thrombolysis Below|'Blood pressure','Below) ${PAIR}`, 'g')], ok: ['185/110'], on: ['code-stroke', 'one-patient', 'penumbra', 'thrombolysis', 'young-and-pregnancy', 'lecture'] },
  { id: 'pressure-after', fact: 'After thrombolysis or thrombectomy the pressure stays below 180/105 for 24 hours', src: AIS,
    say: [new RegExp(`(?:[Aa]fter (?:the dose, keep it|a thrombolytic it should stay|thrombolysis)|Keep the pressure|keep the pressure at or|Kept the blood pressure|Keep it at or) [Bb]elow ${PAIR}|thrombectomy the ceiling is ${PAIR}`, 'g')], ok: ['180/105'], on: ['code-stroke', 'one-patient', 'penumbra', 'thrombolysis'] },
  { id: 'pressure-untreated', fact: 'Without thrombolysis or thrombectomy, a pressure below 220/120 is usually left alone', src: AIS,
    say: [new RegExp(`(?:thrombectomy, (?:a )?pressure below|Neither treatment,(?: below)?|lowering a pressure under|patient alone below|higher limit of) ${PAIR}`, 'g')], ok: ['220/120'], on: ['code-stroke', 'one-patient', 'penumbra', 'young-and-pregnancy'] },
  { id: 'lysis-window', fact: 'The standard window for thrombolysis is 4.5 hours', src: AIS,
    say: [/(?:standard window (?:is|ends at)|either one within|disabling deficits within|[Dd]isabling deficits within|guideline supports it to|guide: 'Within|either tenecteplase or alteplase within|and past|[Uu]se up to|tenecteplase within) (\d(?:\.\d)?) hours/g], ok: ['4.5'], on: ['code-stroke', 'nihss', 'one-patient', 'stroke-disparities', 'thrombolysis', 'young-and-pregnancy'] },
  { id: 'tenecteplase-dose', fact: 'Tenecteplase 0.25 mg/kg, up to 25 mg', src: AIS, say: [/Tenecteplase (?:is )?(?:accepted here at the exact dose of )?(\d?\.\d+) mg\/kg/g, /tnk: \['Tenecteplase', 0?(\.\d+), 25\]/g], ok: ['0.25', '.25'], on: ['code-stroke', 'one-patient'] },
  { id: 'alteplase-dose', fact: 'Alteplase 0.9 mg/kg, up to 90 mg', src: AIS, say: [/[Aa]lteplase (?:is )?(\d?\.\d+) mg\/kg/g, /alt: \['Alteplase[^']*', 0?(\.\d+), 90\]/g], ok: ['0.9', '.9'], on: ['code-stroke', 'one-patient'] },
  { id: 'doac-hours', fact: 'A direct oral anticoagulant within 48 hours is a relative contraindication to thrombolysis', src: AIS, say: [/[Dd]irect oral anticoagulant (?:in the last|within) (\d+) hours/g], ok: ['48'], on: ['code-stroke', 'thrombolysis'] },
  { id: 'clotting-limits', fact: 'No thrombolysis with platelets under 100,000 or an INR above 1.7', src: `${AIS}, page e365 as the thrombolysis checklist cites it`, say: [/platelets under (\d[\d,]*)/g, /INR (?:above|over) (\d\.\d)/g, /come back under (\d[\d,]*) or/g, /come back under [\d,]+ or over (\d\.\d)/g], ok: ['100,000', '1.7'], on: ['code-stroke', 'thrombolysis'] },
  { id: 'low-glucose', fact: 'Treat a glucose under 60 mg/dL at once', src: AIS, say: [/glucose under (\d+) mg\/dL/g, /Below (\d+) mg\/dL is a low/g], ok: ['60'], on: ['code-stroke', 'thrombolysis'] },
  { id: 'microbleeds', fact: 'Up to 10 known microbleeds: thrombolysis is reasonable. More than 10: uncertain', src: AIS, say: [/(?:1 to|More than) (\d+) microbleeds/g], ok: ['10'], on: ['thrombolysis'] },
  { id: 'late-thrombectomy', fact: 'The later window for thrombectomy is 6 to 24 hours', src: AIS, say: [/criteria for (\d+ to \d+) hours/g, /the (\d+ to \d+) hour recommendation/g, /From (\d+ to \d+) hours, the US guideline/g], ok: ['6 to 24'], on: ['code-stroke', 'stroke-disparities'] },
  { id: 'two-antiplatelets', fact: 'Two antiplatelets for 21 days after a minor stroke or high-risk TIA, up to 90 days for a brain artery narrowed by 70 to 99%', src: `${AIS}; ${PREV}`, say: [/on the cause and the evidence: (\d+ days for most, and up to \d+ days when a large brain artery is narrowed by \d+ to \d+%)/g, /stop one after (\d+) days/g, /Two antiplatelets for (?:about )?(\d+) days/g, /guideline advises (\d+) for a minor stroke/g, /[Uu]p to (\d+) days is for a large brain artery/g, /'Two antiplatelets for up to (\d+) days/g, /clopidogrel is added for up to (\d+) days/g],
    ok: ['21', '90', '21 days for most, and up to 90 days when a large brain artery is narrowed by 70 to 99%'], on: ['code-stroke', 'nihss', 'prevention-clinic', 'intracranial-atherosclerosis'] },
  { id: 'craniectomy', fact: 'Swelling after a large MCA infarct: decompressive craniectomy at 60 or younger, when worse within 48 hours', src: AIS, say: [/Age (\d+) or younger, MCA infarct on one side, worse within (\d+) hours/g], ok: ['60/48'], on: ['malignant-edema'] },
  { id: 'ich-pressure', fact: 'Intracerebral hemorrhage with a systolic of 140 to 220: aim for 130 to 140, within 30 to 60 minutes of starting', src: ICH, say: [/(?:Keep the systolic between|Aimed for a systolic of|guideline aims for|guideline recommends|A goal of|systolic brought to|slower approach to|band of|Pressure to|to a systolic of) (\d{3} (?:to|and) \d{3})/g, /'135': '(\d+ to \d+)'/g], ok: ['130 to 140', '130 and 140'], on: ['code-stroke', 'ich-first-day'] },
  { id: 'ich-pressure-range', fact: 'That target is for a systolic of 140 to 220', src: ICH, say: [/(?:For a systolic of|arrive at|arrives at|A systolic of|a systolic between) (\d{3} (?:to|and) \d{3})/g], ok: ['140 to 220', '140 and 220'], on: ['code-stroke', 'ich-first-day'] },
  { id: 'ich-very-high', fact: 'Above 220: go down more slowly, or a first fall of less than 30 percent', src: ICH, say: [/first fall of less than (\d+) percent/g], ok: ['30'], on: ['ich-first-day'] },
  { id: 'warfarin-reversal', fact: 'Hemorrhage on warfarin with an INR of 2.0 or more: four-factor PCC, started within 60 minutes of arrival', src: ICH, say: [/warfarin with an INR of (\d\.\d) or more/g, /INR of (\d\.\d) or more with a hemorrhage/g, /four-factor PCC within (\d+) minutes/g, /start within (\d+) minutes of arrival and not to wait for the INR/g], ok: ['2.0', '60'], on: ['code-stroke', 'ich-first-day'] },
  { id: 'cerebellar-hemorrhage', fact: 'Cerebellar hemorrhage of 15 mL or more, or with brainstem compression, hydrocephalus or worsening: urgent surgery', src: ICH, say: [/cerebellar volume of (\d+) mL/g, /hydrocephalus, or reaches (\d+) mL/g, /Volume of (\d+) mL or more/g, /reduce mortality at (\d+) mL/g], ok: ['15'], on: ['hemorrhage-ct', 'ich-first-day'] },
  { id: 'lobar-evacuation', fact: 'Minimally invasive removal of a lobar hemorrhage: 30 to 80 mL, coma scale 5 to 14, under 80 years', src: ICH, say: [/lobar (?:hemorrhages?|clot) of (\d+ to \d+) mL/g, /coma scale of (\d+ to \d+)/g], ok: ['30 to 80', '5 to 14'], on: ['code-stroke', 'ich-first-day'] },
  { id: 'nimodipine', fact: 'Nimodipine 60 mg every 4 hours for 21 days after an aneurysm bleeds', src: `${SAH}, and the US label for the dose`, say: [/Nimodipine (\d+) mg by mouth or tube every (\d+) hours/g, /q4: '(\d+) mg every (\d+) h'/g, /Nimodipine from day one, for (\d+) days/g, /'Day 1 to (\d+)', 'Nimodipine/g], ok: ['60/4', '21'], on: ['subarachnoid-hemorrhage'] },
  { id: 'aneurysm-closure', fact: 'Close a ruptured aneurysm early, preferably within 24 hours', src: SAH, say: [/Close the aneurysm within (\d+) hours/g, /preferably within (\d+) hours of the bleed/g], ok: ['24'], on: ['subarachnoid-hemorrhage'] },
  { id: 'ldl', fact: 'Stroke with atherosclerosis: LDL below 70 mg/dL', src: PREV, say: [/LDL(?: cholesterol)?(?: to)? below (\d+)/g], ok: ['70'], on: ['heart-brain', 'intracranial-atherosclerosis', 'one-patient', 'prevention-clinic'] },
  { id: 'long-term-pressure', fact: 'Long-term pressure after a stroke: below 130/80', src: PREV, say: [new RegExp(`(?:target for most people is|support a goal|goal after a stroke is|long-term goal is|guideline goal is|bp\\('Below|130: 'Below) (?:below )?${PAIR}`, 'g')], ok: ['130/80'], on: ['one-patient', 'prevention-clinic'] },
  { id: 'carotid-timing', fact: 'Carotid narrowing that caused a stroke or TIA: operate within 2 weeks', src: PREV, say: [/(?:revascularization within|carotid surgery within about|ideally within) (\w+ weeks)/g], ok: ['two weeks', '2 weeks'], on: ['doppler', 'prevention-clinic', 'stroke-cause'] },
  { id: 'pfo-age', fact: 'Closing a PFO is for people aged 18 to 60', src: PREV, say: [/(?:closure reasonable from|Closure is reasonable from|lacune, and in patients aged|for selected patients aged) (\d+ to \d+)/g], ok: ['18 to 60'], on: ['prevention-clinic', 'stroke-cause', 'young-and-pregnancy'] },
  { id: 'maternal-pressure', fact: 'In pregnancy and after birth, 160 systolic or 110 diastolic is an emergency', src: 'ACOG committee opinion 767, and the 2026 AHA statement on maternal stroke, 10.1161/STR.0000000000000514', say: [/(\d{3}) systolic or (\d{3}) diastolic/g, /systolic (\d{3}) or more, or diastolic (\d{3}) or more/g], ok: ['160/110'], on: ['vasculopathies', 'young-and-pregnancy'] },
  { id: 'spasm', fact: 'Spasm on Doppler: a Lindegaard ratio of 3 or more. Severe: a mean above 200 with a ratio above 6', src: 'The sources listed in the Doppler simulator', say: [/(?:Severe is(?: a mean)?|Mean) above (\d+) with a ratio above (\d)/g, /(?:Lindegaard ratio(?: is)?|the ratio stays|so a ratio|The ratio is) below (\d)/g, /Lindegaard ratio of (\d) or more/g], ok: ['200/6', '3'], on: ['doppler'] },
  { id: 'arteritis-steroids', fact: 'Giant cell arteritis with visual loss: high-dose steroids at once, before any test result', src: '2021 ACR guideline, giant cell arteritis, 10.1002/art.41774',
    need: [['simulators/vision-loss/conditions.js', /emergency on suspicion alone/g, /Start high-dose steroids at once/], ['simulators/vision-loss/deficits.js', /Giant cell arteritis suspected/g, /start high-dose steroids at once/], ['simulators/vision-loss/cases.js', /Call ophthalmology and rheumatology now/g, /start high-dose steroids at once/]] },
  { id: 'apoplexy-steroids', fact: 'Pituitary apoplexy with low pressure, drowsiness, reduced acuity or severe field loss: intravenous hydrocortisone at once, after taking blood', src: 'UK guideline, pituitary apoplexy, 10.1111/j.1365-2265.2010.03913.x',
    need: [['simulators/vision-loss/conditions.js', /is apoplexy, an emergency/g, /drowsy[^.]*hydrocortisone at once/], ['simulators/vision-loss/deficits.js', /get an urgent MRI of the pituitary/g, /drowsiness[^.]*hydrocortisone without waiting/], ['simulators/vision-loss/cases.js', /point to adrenal crisis/g, /hydrocortisone at once/]] },
  { id: 'beyond-guideline', fact: 'Where the site follows Takeaways past the guideline, it says so: two antiplatelets at NIHSS 4 to 5, late tenecteplase, thrombectomy at a basilar NIHSS of 6 to 9 and in a dominant M2 after 6 hours', src: 'trials/takeaways.js, rows marked practice or beyond',
    need: [['simulators/prevention-clinic/logic.js', /At NIHSS 4 or 5, when/g, /further than the guideline/, 900], ['simulators/code-stroke/cases.js', /The benefit at 6 to 9/g, /Class 2b.*Many experts offer it/], ['simulators/thrombolysis/app.js', /tenecteplase can be considered up to 24 hours/g, /further than the guideline/], ['assets/lecture/lead-a-code-stroke.js', /At NIHSS 4 or 5 many experts/g, /guideline supports that only/], ['assets/lecture/lead-a-code-stroke.js', /From 6 to 24 hours the guideline says nothing/g, /many experts offer it/]] },
];
// [fact, the words as they stand in the file, why the number differs]
export const QUOTES = [
  ['tenecteplase-dose', 'Tenecteplase 0.4 mg/kg instead of 0.25', 'a mistake on purpose in Spot the error'],
  ['tenecteplase-dose', 'In a trial, 0.4 mg/kg led to more bleeding', 'the dose of a trial in Spot the error'],
  ['tenecteplase-dose', 'Tenecteplase 0.4 mg/kg is not a stroke dose', 'the wrong dose, named as wrong in the Code stroke review'],
  ['pressure-limits', "t: 'Blood pressure goal at home: below 150/90, because of her age.'", 'a mistake on purpose in Spot the error'],
  ['pressure-limits', "'Blood pressure goal at home: below 110/70.'", 'a wrong answer in Spot the error'],
  ['pressure-limits', 'The blood pressure goal, below 140/90 mmHg, is for the long term', 'the 2021 guideline has its own goal for a narrowed brain artery'],
  ['pressure-limits', 'His pressure had been allowed up to 212/108', 'the story of a patient'],
  ['pressure-limits', "140: 'Below 140/90'", 'the goals to choose from'],
  ['pressure-limits', 'Adults with hypertension whose blood pressure is below 140/90', 'how a survey defined control'],
  ['pressure-limits', 'Above 175/110 is a warning', 'the US labels, quoted beside the guideline'],
  ['pressure-limits', 'The goal for chronic high pressure is below 140/90', 'pregnancy'],
];

const ROOT = new URL('../', import.meta.url), plain = s => s.replace(/<\/?[a-z][a-z0-9]*(?:\s+[\w-]+(?:=(?:"[^"]*"|'[^']*'))?)*\s*\/?>/gi, ' ').replace(/&nbsp;/g, ' ').replace(/[ \t\r\n]+/g, ' ');
export function pages() { // the source files that hold words for readers
  const out = {}, walk = d => { for (const x of readdirSync(new URL(d, ROOT), { withFileTypes: true })) if (x.isDirectory()) { if (!/^(tests|data|mri|lib|build|node_modules|real|img|figs)$/.test(x.name)) walk(`${d}${x.name}/`); } else if (/\.(js|html)$/.test(x.name) && !/\.min\./.test(x.name)) out[d + x.name] = plain(readFileSync(new URL(d + x.name, ROOT), 'utf8')); };
  ['simulators/', 'assets/lecture/', 'lecture/'].forEach(d => { try { walk(d); } catch (e) { if (e.code !== 'ENOENT') throw e; } }); return out;
}
const page = f => f.startsWith('simulators/') ? f.split('/')[1] : 'lecture';
export function check(P = pages(), facts = FACTS, quotes = QUOTES) {
  const bad = [], used = new Set(); let places = 0;
  for (const F of facts) {
    const seen = new Set();
    for (const [f, t] of Object.entries(P)) for (const rx of F.say || []) for (const m of t.matchAll(rx)) {
      const v = m.slice(1).filter(x => x != null).join('/'), at = t.slice(Math.max(0, m.index - 80), m.index + m[0].length + 80), q = quotes.find(([id, words]) => id === F.id && at.includes(words));
      if (q) { used.add(q); continue; } places++;
      if (F.ok.includes(v)) seen.add(page(f)); else bad.push(`${F.id}: ${f} says ${v}, not ${F.ok.join(' or ')}\n    …${at.trim()}…`);
    }
    for (const p of F.on || []) if (!seen.has(p)) bad.push(`${F.id}: ${p} no longer states it in words that the check knows. Read the page. If it is right, change \`say\` or \`on\``);
    for (const [f, start, must, within = 400] of F.need || []) { const L = [...(P[f] || '').matchAll(start)]; if (!L.length) bad.push(`${F.id}: ${f} no longer has ${start}. Read the page, then change \`need\``); for (const m of L) { places++; if (!must.test(P[f].slice(m.index, m.index + m[0].length + within))) bad.push(`${F.id}: ${f} leaves out ${must}\n    …${P[f].slice(m.index, m.index + 200)}…`); } }
  }
  for (const q of quotes) if (!used.has(q)) bad.push(`${q[0]}: the quote "${q[1]}" is gone, so take it off QUOTES`);
  return { bad, places };
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { bad, places } = check();
  if (bad.length) { console.error(`Key facts: ${bad.length} to look at. The facts and how to allow a quote are in tools/facts.mjs\n- ${bad.join('\n- ')}`); process.exit(1); }
  console.log(`key facts: ${FACTS.length} facts agree in ${places} places`);
}
