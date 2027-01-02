/* The lessons, syndromes and tools inside the simulators, for the search. It opens each simulator in a real browser and reads the names from the page.
   Start a local server first (python3 -m http.server 8000), then:
     node tools/places.mjs [simulator ...]           reads the names again and writes tools/places.json. Then run tools/build.py
     node tools/places.mjs --check [simulator ...]   opens every place the way a visitor of the search would, and says which ones fail
   Run both after a simulator's lessons or tabs change. Needs Playwright.
   Never list anything here that gives away the answer of a practice case. */
import { readFileSync, writeFileSync } from 'node:fs'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const R = new URL('../', import.meta.url), OUT = new URL('tools/places.json', R), args = process.argv.slice(2), only = args.filter(a => a[0] !== '-');

/* [what it is called in the results, the steps to its page (#address or the name of a tab), what to do, where the names are, which names to keep or leave out]
   do: click a button, see a heading, pick from a menu */
const GO = /^(Next|Start|Show|Play|Open this|Run |Check|Compare with)/; // buttons that are not lessons
const SPEC = {
  nihss: [['NIHSS item', ['#items'], 'click', '#panel button', { keep: /^(Consciousness|Questions|Commands|Gaze|Visual fields|Face|Arm|Leg|Ataxia|Sensory|Language|Dysarthria|Neglect)$/ }], ['Scoring rule', ['#rules'], 'see', '#rulesp h2', { keep: /cannot take part/ }]],
  aphasia: [['Aphasia type', ['#types'], 'click', '#chips button'], ['Look-alike', ['#look-alikes'], 'see', '#v-look-alikes h3,#v-look-alikes h2', { drop: /^Is it/ }], ['Artery', ['#localize'], 'click', '#arts button']],
  'vision-loss': [['Disease', ['#disease'], 'click', '#list button']],
  'coma-exam': [['Level', ['#levels'], 'click', '#panel button', { keep: /^(Early dien|Late dien|Midbrain|Lower pons|Medulla|Central, |Uncal, )/ }], ['Reference', ['#reference'], 'see', '#refp h2']],
  'spinal-cord': [['Example', ['#block'], 'click', '#presets button'], ['Lesson', ['#recognize'], 'see', '#recog h2,#recog h3']],
  'eye-movements': [['Lesion', ['Learn'], 'click', '#list button'], ['Exam', ['HINTS exam'], 'see', '#hintbox h2']],
  'vascular-territories': [['Artery to block', ['#block'], 'pick', '#art', { drop: /^Choose/ }], ['Example', ['#block'], 'click', '#presets button'], ['Territory', ['#territories'], 'click', '#terr button', { drop: /^All/ }]],
  'lesion-first': [['Infarct', ['#explore'], 'pick', '#place', { drop: /^Your tap/ }], ['Pattern', ['#pattern'], 'click', '#pats [data-p]'], ['Tool', ['#mark'], 'see', '#mcard h2']],
  penumbra: [['Lesson', [], 'see', 'main h2,main h3,h2', { keep: /^(Two different cores|Why pressure matters|How fast|What the trials say|Reading collaterals|Collaterals|Blood pressure)/ }]],
  doppler: [['Lesson', ['#basics'], 'click', '#blist button'], ['Diagnosis', ['#diagnosis'], 'click', '#dlist button'], ['Comparison', ['#compare'], 'click', '#cpairs button'], ['Numbers', [], 'see', 'h3', { keep: /^(Internal carotid stenosis|Vasospasm|Other cutoffs)/ }], ['Tool', ['#emboli'], 'click', '#ekind button'], ['Tool', ['#flow'], 'click', '#lkind button']],
  'beyond-stenosis': [['Lesson', ['Learn'], 'click', '#lpanel button', { drop: GO }], ['Plaque', ['Lab'], 'click', '#presets button'], ['Evidence', ['Evidence'], 'see', '#evbox h3,#evbox h2']],
  'carotid-occlusion': [['Pattern', ['Learn'], 'click', '#pick button'], ['Lesson', ['Learn'], 'see', '#p-compare h2,#nums h3'], ['Lab', ['Why it happens'], 'see', '#p-why h2']],
  'intracranial-atherosclerosis': [['Lesson', ['Lessons'], 'click', '#panel button', { drop: GO }]],
  'arterial-dissection': [['Course', ['#learn'], 'click', '#course button'], ['Lesson', ['#learn'], 'see', '#p-learn h2,#p-learn h3', { drop: /^(A |What each test shows today)/ }], ['Wall', ['#wall'], 'click', '#wl-set button'], ['Evidence', ['#strokes'], 'see', '#proof h3'], ['Look-alike', ['#mimics'], 'click', '#mlist button']],
  vasculopathies: [['Disease', ['#disease'], 'click', '#main button', { keep: /^(RCVS|CNS vasculitis|Moyamoya|Neck dissection|Intracranial dissection|Intracranial atherosclerosis|Aneurysm vasospasm|VZV|Infectious art|Giant cell|Fibromuscular|Radiation|Sickle|Childhood)/ }], ['Presentation', ['#presentation'], 'click', '#main button', { keep: /^(Thunderclap|Headache with|Neck pain|Repeated TIAs|Child with|Blood over|New headache|String of)/ }], ['Score', ['#score'], 'see', '#main h2']],
  'stroke-ct': [['Lesson', ['Learn'], 'click', '#panel button', { drop: GO }]],
  'hemorrhage-ct': [['Lesson', ['Learn'], 'click', '#panel button', { drop: GO }]],
  'stroke-mri': [['Lesson', ['#learn'], 'click', '#panel button', { drop: GO }], ['Tool', ['Find the age'], 'see', '#panel h2,#panel h3', { drop: /^Test/ }]],
  'small-vessel': [['Lesson', ['Learn'], 'click', '#strip button'], ['Look-alike', ['Look-alikes'], 'click', '#strip button'], ['Lesson', ['Over the years'], 'click', '#strip button'], ['Lesson', ['What it means'], 'click', '#strip button']],
  'ct-perfusion': [['Lesson', ['Learn'], 'click', '#panel button', { drop: GO }]],
  thrombectomy: [['Reference', [], 'see', 'h2,h3', { drop: /^(About|Front view|Press on|Copyright|Material|References|Where|Which)/ }]],
  'dual-energy-ct': [['Lesson', ['Learn'], 'click', '#panel button', { drop: /^(80|140) kVp|^Next/ }], ['Lab', ['Mix it yourself'], 'see', '#panel h2']],
  'stroke-or-mimic': [['How it starts', ['#start'], 'click', '#startp button', { drop: GO }], ['Sign', ['#signs'], 'click', '#panel button', { drop: GO }]],
  tia: [['Spell', ['#spells'], 'click', '#spellsp button', { drop: /^(Play|Talk to|Look at|Sound)/ }], ['Lesson', ['#what'], 'see', '#whatp h2,#whatp h3'], ['Lesson', ['#scan'], 'see', '#scanp h3,#scanp summary']],
  thrombolysis: [['Checklist', ['#checklist'], 'see', '#items h3'], ['Lesson', ['#picture'], 'see', '#talk h2,#talk summary']],
  'malignant-edema': [['Lesson', ['#learn'], 'see', '#learn h2,#exp h3', { drop: /^(Infarct|Brain|Speed)$/ }], ['Lesson', ['#why'], 'see', '#why h2,#why h3'], ['Lesson', ['#who'], 'see', '#who h2,#who h3'], ['Treatment', ['#treatment'], 'see', '#treatment h2,#treatment h3', { keep: /^(Treating|Decompressive|The trials|What the guide|Living|The first days|Medicines|Does time)/ }]],
  'subarachnoid-hemorrhage': [['Reference', [], 'see', '#panel summary']],
  'aneurysm-avm': [['Tool', ['Aneurysm lab'], 'see', 'h2,h3', { keep: /PHASES|ELAPSS|scores on one page|goes with a higher|^Two large|What looks like an aneurysm|cannot settle/ }], ['Tool', ['AVM lab'], 'see', '#panel h2,#res h3', { drop: /^What/ }]],
  caa: [['Example', ['Learn'], 'click', '#vars button'], ['Category', ['Learn'], 'click', '#cats button,#cats2 button'], ['Lesson', ['Learn'], 'see', 'h2', { drop: /^(About|Copyright|References|Probable|Definite|Possible)/ }], ['Lesson', ['Learn'], 'see', '#numbers h3,#wall h3']],
  'venous-thrombosis': [['Vein', ['#explore'], 'click', '#sites button'], ['Lesson', ['#learn'], 'see', '#p-learn h2,#p-learn h3', { drop: /^What to know/ }]],
  'dural-fistula': [['Lesson', ['#learn'], 'see', '#p-learn h2,#p-learn h3', { drop: /^A hole/ }], ['Place', ['#lab'], 'click', '#places button'], ['Step', ['#lab'], 'click', '#steps button']],
  'stroke-cause': [['Lesson', ['Learn'], 'click', '#panel button', { drop: GO }]],
  'heart-brain': [['Lesson', ['Learn'], 'click', '#panel button', { drop: GO }]],
  endocarditis: [['Lesson', ['Learn'], 'click', '#panel button', { drop: GO }]],
  'young-and-pregnancy': [['Lesson', ['#young'], 'click', '#main a', { keep: /^(PFO|Carotid web|Endocarditis|Other causes)$/ }], ['Lesson', ['#pregnancy'], 'click', '#main a', { keep: /^(Week by week|Eclampsia|Weak heart|RCVS)/ }], ['Lesson', ['#pregnancy'], 'see', '#body h3']],
  genetics: [['Disease', ['#explore'], 'click', '#picker button'], ['Genetics', ['#genetics'], 'see', '#v-genetics h2'], ['Tool', ['#compare'], 'see', '#v-compare h2']],
  'prevention-clinic': [['Decision tool', ['Decision tools'], 'click', 'main button,#main button', { keep: /^(Antiplatelets|Anticoagulant timing|Carotid|PFO)$/ }]],
  'stroke-recovery': [['Comparison', ['#place'], 'click', '#pairs button'], ['Lesson', ['#time'], 'see', '#p-time h2'], ['Lesson', ['#known'], 'see', '#p-known h2', { drop: /^Your/ }]],
  'stroke-disparities': [['Example', ['One patient'], 'click', 'main button', { keep: /^(Move to|Go by|Call ahead|Ask for help|Change the|Take away)/ }], ['Data', ['The gaps'], 'click', 'main button', { keep: /^(Before the|Getting to|Treatment|After the|Around the)/ }]],
  'clinical-trials': [['Trials lab', ['#run'], 'see', '#p-run h2', { drop: /^(What|Try)/ }], ['Trials lab', ['#read'], 'see', '#p-read h2', { drop: /^(What to|Number needed to treat:)/ }], ['Trials lab', ['#margin'], 'see', '#p-margin h2'], ['Trials lab', ['#stop'], 'see', '#p-stop h2', { drop: /^\d/ }]]
};

const D = JSON.parse(readFileSync(new URL('simulators.json', R))), URLS = Object.fromEntries([...D.simulators.map(s => [s.slug, `simulators/${s.slug}/`]), ...D.labs.map(s => [s.slug, s.url])]);
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] }), HERE = process.env.SITE || 'http://localhost:8000/', open = async size => { const x = await b.newContext({ viewport: size || { width: 1280, height: 850 } }); return x.newPage(); };
const pool = async (jobs, n, f) => Promise.all(Array.from({ length: n }, async () => { for (let j; (j = jobs.shift());) await f(j); }));

if (args.includes('--check')) {
  const { places, placeUrl } = await import(new URL('assets/find.js', R)), F = JSON.parse(readFileSync(new URL('assets/find.json', R)));
  let L = places(F).filter(p => p.how !== 'open' && (!only.length || only.includes(p.sim.slug))); const T = L.filter(p => p.how === 'fill'); if (!args.includes('--all')) L = L.filter(p => p.how !== 'fill' || T.indexOf(p) % 60 === 0); // the trials all open the same way
  const part = +(args.find(a => a.startsWith('--part='))?.slice(7) || 0), of = +(args.find(a => a.startsWith('--of='))?.slice(5) || 1); L = L.filter((_, i) => i % of === part);
  let bad = 0; const n = L.length;
  await pool(L, +process.env.JOBS || 4, async p => {
    const g = await open(); let why = ''; const errors = []; g.on('pageerror', e => errors.push(e.message));
    try {
      await g.goto(HERE + placeUrl(p), { waitUntil: 'domcontentloaded' }); await g.waitForFunction(() => document.documentElement.dataset.opened, null, { timeout: 40000 }); await g.waitForTimeout(250);
      why = await g.evaluate(async ({ p, F }) => { const { own } = await import(F), all = [...document.querySelectorAll(p.where)].filter(e => !e.closest('[hidden]')); if (document.documentElement.dataset.opened !== p.id) return 'not found on the page';
        if (p.how === 'see') { const h = document.activeElement; return own(h) === p.match && h.getBoundingClientRect().top < innerHeight ? '' : 'the heading is not in view'; }
        if (p.how === 'hash') return location.hash === '#' + p.match ? '' : 'wrong address';
        if (p.how === 'pick') return own(all[0].selectedOptions[0]) === p.match ? '' : 'not selected';
        if (p.how === 'fill') return document.querySelector('#llist summary b')?.textContent === p.match ? '' : 'another trial comes first';
        const e = all.find(e => own(e) === p.match), on = e?.matches('[aria-pressed=true],[aria-current]:not([aria-current=false]),[aria-selected=true],.on,.sel,.active'), T = t => t.replace(/\s+/g, ' ').trim(), named = [...document.querySelectorAll('h1,h2,h3')].some(h => h.offsetParent && T(h.textContent).includes(p.match)); return on || named ? '' : 'unclear: no pressed button or heading with this name'; }, { p: { how: p.how, where: p.where, match: p.match, id: p.id }, F: new URL('assets/find.js', HERE).href });
    } catch (e) { why = e.message.split('\n')[0]; }
    if (errors.length) why += ` page error: ${errors[0]}`;
    if (why) { bad++; console.log(p.sim.slug, '|', p.kind, '|', p.title, '|', why); } await g.context().close();
  });
  console.log(`${n - bad} of ${n} places opened`); await b.close(); process.exit(bad ? 1 : 0);
}

let old = []; try { old = JSON.parse(readFileSync(OUT)); } catch { /* the first run */ }
const got = {}, gone = [];
await pool(Object.keys(SPEC).filter(s => !only.length || only.includes(s)), +process.env.JOBS || 4, async sim => {
  const g = await open(); await g.goto(HERE + URLS[sim], { waitUntil: 'load' }); await g.waitForFunction(() => { const l = document.getElementById('load'); return !l || l.matches('[hidden],.flat') || !l.offsetParent; }, null, { timeout: 60000 }); await g.waitForTimeout(600); got[sim] = [];
  for (const [kind, steps, how, where, { keep, drop } = {}] of SPEC[sim]) {
    for (const x of steps) await g.evaluate(async ({ x, F }) => { const { own } = await import(F); if (x[0] === '#') location.hash = x; else [...document.querySelectorAll('nav button,nav a,[role=tab],#modes button,#mode button,header button')].find(b => own(b) === x).click(); }, { x, F: new URL('assets/find.js', HERE).href });
    await g.waitForTimeout(500);
    let T = await g.evaluate(async ({ how, where, F }) => { const { own } = await import(F); return [...document.querySelectorAll(where)].filter(e => !e.closest('[hidden]') && (e.offsetParent || e.closest('details'))).flatMap(e => how === 'pick' ? [...e.options].map(own) : own(e)); }, { how, where, F: new URL('assets/find.js', HERE).href });
    T = [...new Set(T)].filter(t => t && (!keep || keep.test(t)) && (!drop || !drop.test(t)));
    if (!T.length) gone.push(`${sim}: nothing found for "${kind}" in ${where}`);
    got[sim].push({ sim, kind, steps, how, where, items: T });
  }
  await g.context().close();
});
await b.close();
const res = Object.keys(SPEC).flatMap(s => got[s] || old.filter(o => o.sim === s));
writeFileSync(OUT, '[\n' + res.map(r => JSON.stringify(r)).join(',\n') + '\n]\n');
console.log(res.reduce((n, r) => n + r.items.length, 0), 'places in', new Set(res.map(r => r.sim)).size, 'simulators'); if (gone.length) { console.error(gone.join('\n')); process.exit(1); }
