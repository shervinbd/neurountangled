/* The debrief at the end of a case, and "Practice this next". Load it right after bar.js.
   Neurountangled.debrief({ id, most, missed, other, skills, to }) returns the element to put on the page.
     id: the case. most: what mattered most. missed: what this visitor overlooked. other: what else it could have been. Text, or nodes.
     skills: what the case tested and whether it went well, such as { back: true, danger: false }. The names are in SKILLS.
     to: where to practice after a miss in this case, best first, as 'simulator' or 'simulator/case id'. One list, or one for each skill: { cause: [...] }.
   Neurountangled.graded({ id, most, other, s, to }, answers, fine) is the same for a case that is a list of questions.
     answers: [question, chosen, right answer] for each one, in order. s: the skill each one tests, or null. fine: what to say when all are right.
   Neurountangled.next() returns the skill missed most often, for the progress page, or nothing.
   tools/check-next.mjs, which tools/build.py runs, checks that every place named here and in the simulators exists. */
(() => {
  const KEY = 'neurountangled-progress', base = new URL('../', document.currentScript.src).pathname, NU = window.Neurountangled ||= {};
  // what was missed, to complete "You missed ... in 2 of 3 cases", and where to practice it
  const SKILLS = {
    front: ['the artery in strokes of the front circulation', ['aphasia', 'nihss', 'stroke-syndromes']],
    back: ['the artery in strokes of the back circulation', ['eye-movements', 'stroke-syndromes', 'coma-exam']],
    small: ['the artery in small deep strokes', ['intracranial-atherosclerosis', 'stroke-syndromes']],
    site: ['the site of the bleed', ['caa', 'ich-first-day']],
    danger: ['a danger sign on the scan', ['malignant-edema', 'coma-exam']],
    grow: ['the signs that a bleed may grow', ['ich-first-day']],
    bleed: ['the cause of the bleed', ['aneurysm-avm', 'venous-thrombosis', 'dural-fistula', 'caa']],
    pattern: ['the infarct pattern', ['stroke-mri', 'small-vessel', 'intracranial-atherosclerosis']],
    workup: ['a test that decides the case', ['heart-brain', 'endocarditis', 'carotid-occlusion']],
    cause: ['the cause of the stroke', ['heart-brain', 'endocarditis', 'beyond-stenosis', 'arterial-dissection']],
    prevent: ['the right prevention', ['prevention-clinic']],
    find: ['the lesion on the scan', ['stroke-mri', 'small-vessel', 'stroke-ct']],
    signal: ['a signal on MRI', ['small-vessel', 'stroke-mri']],
    age: ['the age of an infarct', ['small-vessel', 'stroke-mri', 'stroke-ct']],
    mimic: ['a stroke mimic', ['stroke-or-mimic', 'stroke-mri']],
    early: ['an infarct on plain CT', ['stroke-ct', 'ct-perfusion', 'stroke-mri']],
    artery: ['the blocked artery', ['thrombectomy', 'vascular-territories']],
    perfusion: ['the reading of the perfusion maps', ['ct-perfusion', 'stroke-ct', 'penumbra']],
    marker: ['the name of a small finding', ['stroke-mri', 'caa']],
    bright: ['what makes an area bright on CT', ['hemorrhage-ct', 'ich-first-day']],
    neck: ['what happened to the carotid', ['beyond-stenosis', 'arterial-dissection']],
    language: ['the type of aphasia', ['nihss', 'stroke-syndromes']],
    boston: ['what the bleeds on MRI add up to', ['small-vessel', 'ich-first-day']],
    wall: ['a finding in the artery wall', ['arterial-dissection', 'beyond-stenosis', 'vasculopathies']]
  };
  const SIMS = {
    aphasia: ['Aphasia', 'Hear patients speak and name the type of aphasia.'],
    nihss: ['NIHSS simulator', 'Examine a 3D patient from head to toe and score each finding.'],
    'stroke-syndromes': ['Stroke syndromes', 'See the infarct, the artery and the signs together on one patient.'],
    'eye-movements': ['Eye movement lesion lab', 'Test the eyes and trace what you see to the brainstem, a nerve or the inner ear.'],
    'coma-exam': ['Coma and herniation exam', 'Examine unconscious patients and find the level that failed.'],
    'intracranial-atherosclerosis': ['Intracranial atherosclerosis and branch disease', 'See how small deep branches close and where the infarct appears.'],
    caa: ['Cerebral amyloid angiopathy', 'Tell lobar from deep bleeding, slice by slice.'],
    'ich-first-day': ['The first day after a brain hemorrhage', 'Look after a bleed for 24 hours, when growth matters most.'],
    'malignant-edema': ['Malignant infarction and cerebral edema', 'Watch the ventricles and the midline move as pressure builds.'],
    'aneurysm-avm': ['Unruptured aneurysms and AVMs', 'Find aneurysms and AVMs on real angiograms.'],
    'venous-thrombosis': ['Cerebral venous thrombosis', 'Find the clotted vein and link it to the bleeding.'],
    'dural-fistula': ['Dural arteriovenous fistula', 'Learn when a bleed comes from a fistula and which test shows it.'],
    'stroke-mri': ['Stroke MRI reader', 'Find infarcts on real MRI and work out what they are.'],
    'small-vessel': ['Silent infarcts and small vessel disease', 'Tell small deep infarcts from their look-alikes.'],
    endocarditis: ['Endocarditis and stroke', 'Tell an infected valve from a sterile one with real scans, echo clips and tests.'],
    'heart-brain': ['Heart–brain laboratory', 'Read echo clips and rhythm strips, and judge whether they explain the stroke.'],
    'carotid-occlusion': ['Carotid occlusion and near-occlusion', 'Combine CT, angiogram and ultrasound to settle the carotid.'],
    'beyond-stenosis': ['Carotid plaque beyond stenosis', 'Decide whether a carotid plaque caused the stroke.'],
    'arterial-dissection': ['Artery dissection', 'Find the torn artery and work out how it caused the stroke.'],
    vasculopathies: ['CNS vasculopathies', 'Tell inflamed, tangled and tightening arteries apart.'],
    'prevention-clinic': ['Secondary prevention clinic', 'Plan the drugs, the timing and the procedures after a stroke.'],
    thrombectomy: ['Thrombectomy angiogram', 'Find the blocked artery on real angiograms.'],
    'stroke-or-mimic': ['Stroke or mimic?', 'Sort the clues in patients who look alike, and decide what explains them.'],
    'hemorrhage-ct': ['Hemorrhage CT reader', 'Measure a bleed on CT, find its site and work out its cause.'],
    'stroke-ct': ['Ischemic stroke CT reader', 'Score the CT, find the blocked artery and read the perfusion maps.'],
    'ct-perfusion': ['CT perfusion reader', 'Check the raw scan, read the maps and compare them with the CT.'],
    penumbra: ['Penumbra and collaterals', 'See how blood flow and time decide which tissue survives.'],
    'vascular-territories': ['Vascular territories in 3D', 'Place the clot that explains the signs.']
  };
  NU.practice = { SKILLS, SIMS };
  const read = () => { try { const P = JSON.parse(localStorage.getItem(KEY)); return P && P.sims ? P : { sims: {} }; } catch { return { sims: {} }; } };
  const el = (t, p = {}, ...k) => { const e = document.createElement(t); for (const [a, v] of Object.entries(p)) e.setAttribute(a, v); e.append(...k.flat().filter(x => x != null && x !== '')); return e; };

  // P.skills = { skill: { 'simulator/case': [1 or 0, time, places to practice] } }. Only the last try at a case counts, so a miss that was put right is forgotten.
  function keep(sim, id, skills, to = []) {
    const P = read(), now = Date.now(); P.skills ||= {};
    for (const [k, ok] of Object.entries(skills)) (P.skills[k] ||= {})[`${sim}/${id}`] = ok ? [1, now] : [0, now, Array.isArray(to) ? to : to[k] || []];
    try { localStorage.setItem(KEY, JSON.stringify(P)); } catch { /* private window */ } return P;
  }
  // A skill counts as weak after two misses, if they are at least four in ten of its cases.
  function weak(P, k, here) {
    const L = Object.values(P.skills?.[k] || {}), bad = L.filter(x => !x[0]).sort((a, b) => b[1] - a[1]); if (!SKILLS[k] || bad.length < 2 || bad.length / L.length < .4) return;
    const all = [...bad.flatMap(x => x[2] || []), ...SKILLS[k][1]].map(t => t.split('/')).filter(([s]) => s !== here && SIMS[s]);
    const seen = ([s, c]) => c ? P.sims[s]?.items?.[c] : P.sims[s], go = all.find(t => !seen(t)) || all[0]; if (!go) return;
    return { rate: bad.length / L.length, n: bad.length, why: `You missed ${SKILLS[k][0]} in ${bad.length} of ${L.length} cases`, sim: go[0], href: `${base}simulators/${go[0]}/${go[1] ? `?open=${encodeURIComponent(go[1])}` : ''}`, title: SIMS[go[0]][0], line: SIMS[go[0]][1] };
  }
  const worst = (P, keys, here) => keys.map(k => weak(P, k, here)).filter(Boolean).sort((a, b) => b.rate - a.rate || b.n - a.n)[0];
  NU.next = () => { const P = read(); return worst(P, Object.keys(P.skills || {})); };

  const css = `.nu-debrief{border-top:3px solid currentColor;margin:22px 0 8px;padding-top:14px;max-width:68ch}.nu-debrief h3{margin:0 0 10px;font-size:21px}.nu-debrief dl{margin:0;padding:0;border:0;display:grid;grid-template-columns:minmax(0,1fr);gap:12px}.nu-debrief dt{font-weight:700;margin:0;padding:0;border:0;color:inherit}.nu-debrief dd{margin:2px 0 0;padding:0;border:0;font-weight:400}
    .nu-next{display:grid;grid-template-columns:132px minmax(0,1fr);gap:4px 16px;align-items:center;margin:18px 0 20px;border-radius:12px;overflow:hidden;background:#ffb81f;color:#1f0922;text-decoration:none}.nu-next img{width:100%;height:100%;min-height:112px;object-fit:cover;display:block}.nu-next div{padding:12px 16px 12px 0}.nu-next small{display:block;font-size:15px;line-height:1.35}.nu-next b{display:block;font-size:18px;line-height:1.25;margin:4px 0}.nu-next span{display:block;line-height:1.4}.nu-next:hover b{text-decoration:underline;text-underline-offset:3px}.nu-next:focus-visible{outline:3px solid currentColor;outline-offset:3px}
    @media(max-width:480px){.nu-next{grid-template-columns:92px minmax(0,1fr);gap:4px 12px}}@media print{.nu-next{display:none}}`;
  NU.graded = ({ s = [], ...d }, L, fine) => {
    const bad = L.filter(([, a, b]) => a !== b), [q, a, b] = (bad[0] || []).map(t => t.replace(/\.$/, '')), n = bad.length - 1, skills = {};
    L.forEach(([, x, y], i) => { if (s[i]) skills[s[i]] = (skills[s[i]] ?? true) && x === y; });
    return NU.debrief({ ...d, skills, missed: q ? `${q} You chose “${a}”, and the better answer is “${b}”.${n ? ` ${n === 1 ? 'One other answer was' : `${n} other answers were`} also wrong.` : ''}` : fine });
  };
  NU.debrief = ({ id, most, missed, other, skills = {}, to }) => {
    if (!document.getElementById('nu-debrief-css')) { const s = el('style', { id: 'nu-debrief-css' }, css); document.head.append(s); }
    const { sim } = NU, P = keep(sim, id, skills, to), n = worst(P, Object.keys(skills).filter(k => !skills[k]), sim); // only what was just missed, so a good case is not followed by a reminder
    return el('section', { class: 'nu-debrief', 'aria-label': 'Debrief' }, el('h3', {}, 'Debrief'),
      el('dl', {}, [['What mattered most', most], ['What you overlooked', missed], ['What else it could have been', other]].filter(([, v]) => v).map(([t, v]) => el('div', {}, el('dt', {}, t), el('dd', {}, v)))),
      n ? el('a', { class: 'nu-next', href: n.href }, el('img', { src: `${base}assets/shots/${n.sim}.webp`, alt: '', width: 800, height: 500 }), el('div', {}, el('small', {}, `Practice this next. ${n.why}.`), el('b', {}, n.title), el('span', {}, n.line))) : null);
  };
})();
