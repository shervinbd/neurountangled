import { classify, inflammation, visible, CATS, PRES, OTHER, BLANK, PRESETS, CASES } from './logic.js?v=20261230rev14';
import { DEBRIEFS } from './debriefs.js?v=20261230rev14';
import { Mri, SEQ, SHOWS, PLANES, UP } from './mri.js?v=20261230rev14';
const $ = i => document.getElementById(i);
const COL = { ich: '#ff3347', cmb: '#ff3347', cbl: '#b9a3a6', cbd: '#b9a3a6', dich: '#c58bff', dcmb: '#c58bff', css: '#ff9a4d', cssn: '#c9a27e', csah: '#ff5f8f', pvs: '#6fd3ff', wmh: '#e9d46a', edema: '#8ff0c8', ri: '#8ff0c8', cav: '#e8e0e2', cal: '#e8e0e2', vein: '#e8e0e2', own: '#c8c2c4' };
const NAME = { ich: 'Lobar hemorrhage', cmb: 'Lobar microbleed', cbl: 'Superficial cerebellar microbleed', cbd: 'Deep cerebellar microbleed', dich: 'Deep hemorrhage', dcmb: 'Deep microbleed', css: 'Superficial siderosis', cssn: 'Siderosis beside the hematoma', csah: 'Convexity subarachnoid blood', pvs: 'Perivascular spaces', wmh: 'White matter spots', edema: 'Edema around the hematoma', ri: 'Inflammatory edema', cav: 'Look-alike: cavernoma', cal: 'Look-alike: calcification', vein: 'Look-alike: vein seen end-on' };
// short names for the labels on the scan: one, several
const TAG = { ich: ['Hematoma', 'Hematomas'], dich: ['Deep\nhematoma', 'Deep\nhematomas'], cmb: ['Microbleed', 'Microbleeds'], dcmb: ['Deep\nmicrobleed', 'Deep\nmicrobleeds'], cbl: ['Cerebellar\nmicrobleed', 'Cerebellar\nmicrobleeds'], cbd: ['Deep cerebellar\nmicrobleed', 'Deep cerebellar\nmicrobleeds'], css: ['Siderosis', 'Siderosis'], cssn: ['Siderosis from\nthis hematoma', ''], csah: ['Fresh blood\nin sulcus', 'Fresh blood\nin sulci'], pvs: ['Perivascular\nspaces', 'Perivascular\nspaces'], wmh: ['White matter\nspot', 'White matter\nspots'], edema: ['Edema', 'Edema'], ri: ['Inflammatory\nedema', 'Inflammatory\nedema'], cav: ['Cavernoma', ''], cal: ['Calcification', 'Calcification'], vein: ['Vein', 'Veins'], own: ['Volunteer’s\nown spot', 'Volunteer’s\nown spots'] };
// small age-related FLAIR spots that belong to the volunteer, not to the simulated case: [x, y, z, radius] mm
const OWN = [[-26, -54.5, 19, 5], [-20, -3.5, 39, 2.5], [20, 3, 39, 2], [29, 4, 17.5, 2], [32, -50, 29, 5]];
const LOOK = {
  cmb: ['SWI', 'A small, round, black dot at or near the cortex, usually 2 to 5 mm and up to 10 mm. Scroll and switch plane to check it: a vein usually carries on as a line, while a microbleed stays round and ends after a few slices. Some dots stay uncertain.'],
  dcmb: ['SWI', 'The same black dot, but in the thalamus, basal ganglia or brainstem. With even one, the scan does not meet the criteria for probable or possible CAA. Amyloid angiopathy can still be there as well.'],
  cbl: ['SWI', 'A black dot in the cerebellar cortex or vermis. It does not count for the category. This pattern is seen more often with CAA.'],
  cbd: ['SWI', 'A black dot in the deep nuclei or white matter of the cerebellum. It does not count for the category, and it points away from CAA as the only disease.'],
  edema: ['FLAIR', 'A bright halo around the hematoma that spreads along the white matter and spares the cortex. SWI barely shows it.'],
  css: ['SWI', 'A thin black line that traces the cortex. Where it coats both sides of a sulcus you see two parallel tracks. FLAIR and T1 miss it.'],
  cssn: ['SWI', 'Black lines in the sulci that touch the hematoma. They come from the same bleed, so they are not a second lesion.'],
  pvs: ['T2', 'Fine bright lines fanning out through the white matter above the ventricles. They look like dots when cut across.'],
  wmh: ['FLAIR', 'Small, round, bright spots just under the cortex on both sides. The pattern needs more than 10.'],
  ri: ['FLAIR', 'A bright patch of swollen white matter that reaches right up to the cortex. Uneven sides are what make it suspicious. Look for microbleeds inside it on SWI.'],
  cav: ['T2', 'A rounded lesion with bright pockets of different ages of blood and a complete dark rim. On SWI it can pass for a single bleed.'],
  cal: ['SWI', 'Even dark areas in both globi pallidi. Calcium is black on SWI, just like blood. CT or the SWI phase images tell them apart.'],
  vein: ['SWI', 'A dark dot that is a real vein of the volunteer, cut across. Move a few slices or switch plane and it turns into a line.'],
};
const AGES = ['First day', 'Days 1 to 3', 'Days 3 to 7', 'Weeks 1 to 4', 'After a month'];
const AGE = ['Under a day old: bright inside with a thin dark rim on SWI, bright on T2, and close to gray matter on T1.', 'One to three days old: black on SWI and T2, and still close to gray matter on T1.', 'Three to seven days old: black on SWI and T2. T1 turns bright from the edge inward.', 'One to four weeks old: bright on T1 and T2, and bright inside with a dark rim on SWI.', 'Over a month old: a shrunken cavity with an iron rim. T2 is bright inside, T1 is usually dark.'];
const SAGES = ['First hours', 'Days', 'Months'];
const SAH = [['FLAIR', 'Blood only hours old. FLAIR shows a bright sulcus, while SWI can still look normal.'], ['FLAIR', 'Blood filling a sulcus over the top of the brain. Bright on FLAIR, where normal sulci are dark. Black on SWI.'], ['SWI', 'Months later the blood has cleared from FLAIR and has left black lines on SWI. It is now siderosis.']];
const BLK = ['SWI', 'SWI mIP', 'T2*'];
const VIS = { cmb: BLK, dcmb: BLK, cbl: BLK, cbd: BLK, css: BLK, cssn: BLK, pvs: ['T2'], wmh: ['FLAIR', 'T2'], ich: SEQ, dich: SEQ, edema: ['FLAIR', 'T2'], ri: ['FLAIR', 'T2'], cav: SEQ, cal: BLK, vein: ['SWI', 'T2*'] };
const SAHV = [['FLAIR'], ['FLAIR', ...BLK], BLK];
const seen = f => f.type === 'csah' ? SAHV[S.sage] : VIS[f.type];
const look = t => t === 'csah' ? SAH[S.sage] : /ich/.test(t) ? [S.hage === 0 || S.hage === 4 ? 'T2' : S.hage === 1 ? 'SWI' : 'T1', (t === 'ich' ? 'Reaches toward the cortex. ' : 'Centered on the basal ganglia, away from the cortex. ') + AGE[S.hage]] : t === 'edema' && S.hage === 4 ? ['FLAIR', 'A thin bright scar around the old cavity. The swelling is gone.'] : LOOK[t];
const title = t => t === 'csah' && S.sage === 2 ? 'Siderosis left by convexity blood' : t === 'edema' && S.hage === 4 ? 'Scar around the cavity' : NAME[t];
const tag = (t, n) => t === 'vein' ? (plane === 'axial' ? 'Vein\nseen end-on' : 'The same vein,\nas a line') : t === 'csah' && S.sage === 2 ? 'Siderosis' : t === 'edema' && S.hage === 4 ? 'Scar' : /ich/.test(t) && S.hage === 4 ? (t === 'ich' ? 'Old hematoma' : 'Old deep\nhematoma') : TAG[t][n > 1 ? 1 : 0];
const STEPS = [['cmb', 'Lobar microbleeds', 26], ['ich', 'Lobar hemorrhages', 3], ['css', 'Siderosis foci', 4], ['csah', 'Convexity blood foci', 3], ['dcmb', 'Deep microbleeds', 6], ['dich', 'Deep hemorrhage', 1], ['cbl', 'Cerebellar cortex or vermis', 4], ['cbd', 'Deep cerebellum', 3]];
const SEL = { pres: PRES, other: OTHER, path: { none: 'None examined', biopsy: 'Biopsy or hematoma: some CAA', autopsy: 'Autopsy: severe CAA with vasculopathy' }, pvs: ['None', 'Present, 20 or fewer per side', 'More than 20 in one hemisphere'], wmh: ['None', '6 spots', 'More than 10 spots'], ri: ['None', 'One side', 'Both sides'] };
const REFS = [
  ['Charidimou A, et al. The Boston criteria version 2.0 for cerebral amyloid angiopathy: a multicentre, retrospective, MRI-neuropathology diagnostic accuracy study. Lancet Neurol. 2022;21:714-725. Source of the categories, definitions and accuracy figures.', '10.1016/S1474-4422(22)00208-3'],
  ['Charidimou A, et al. Cerebral amyloid angiopathy diagnosis in patients with mixed hemorrhage locations: Boston criteria v2.0, mixed with CAA features. Neurology. 2027;108:e218556.', '10.1212/WNL.0000000000218556'],
  ['Downes MH, et al. Validation of the Boston Criteria version 2.0 for cerebral amyloid angiopathy in patients presenting with intracerebral hemorrhage. Neurology. 2025;104:e213460.', '10.1212/WNL.0000000000213460'],
  ['Switzer AR, et al. Boston criteria v2.0 for cerebral amyloid angiopathy without hemorrhage: an MRI-neuropathologic validation study. Neurology. 2024;102:e209386.', '10.1212/WNL.0000000000209386'],
  ['Fandler-Höfler S, et al. Comparison of Boston criteria v2.0/v1.5 for cerebral amyloid angiopathy to predict recurrent intracerebral hemorrhage. Stroke. 2023;54:1901-1905.', '10.1161/STROKEAHA.122.042407'],
  ['Linn J, et al. Prevalence of superficial siderosis in patients with cerebral amyloid angiopathy. Neurology. 2010;74:1346-1350. Origin of version 1.5.', '10.1212/WNL.0b013e3181dad605'],
  ['Pasi M, et al. Cerebellar microbleed distribution patterns and cerebral amyloid angiopathy. Stroke. 2019;50:1727-1733.', '10.1161/STROKEAHA.119.024843'],
  ['Weerink LBM, et al. Susceptibility-weighted imaging in intracranial hemorrhage: not all bleeds are black. Br J Radiol. 2023;96:20220304. Source for the ages of a hematoma and for calcification.', '10.1259/bjr.20220304'],
  ['Ly JV, et al. Convexity subarachnoid haemorrhage: a practical guide. Pract Neurol. 2023;23:368-375.', '10.1136/pn-2022-003572'],
  ['Wardlaw JM, et al. Neuroimaging standards for research into small vessel disease and its contribution to ageing and neurodegeneration (STRIVE). Lancet Neurol. 2013;12:822-838. Microbleed size and mimics.', '10.1016/S1474-4422(13)70124-8'],
  ['Koemans EA, et al. Progression of cerebral amyloid angiopathy: a pathophysiological framework. Lancet Neurol. 2023;22:632-642. The four-stage timeline.', '10.1016/S1474-4422(23)00114-X'],
  ['van Veluw SJ, et al. Different microvascular alterations underlie microbleeds and microinfarcts. Ann Neurol. 2019;86:279-292. What the wall looks like at the point of bleeding.', '10.1002/ana.25512'],
  ['Greenberg SM, et al. Cerebral amyloid angiopathy and Alzheimer disease: one peptide, two pathways. Nat Rev Neurol. 2020;16:30-42.', '10.1038/s41582-019-0281-2'],
  ['Rosand J, et al. Spatial clustering of hemorrhages in probable cerebral amyloid angiopathy. Ann Neurol. 2005;58:459-462. Basis for the occipital and temporal weighting of the drawn lesions.', '10.1002/ana.20596'],
  ['Auriel E, et al. Validation of clinicoradiological criteria for the diagnosis of CAA-related inflammation. JAMA Neurol. 2016;73:197-202.', '10.1001/jamaneurol.2015.4078'],
  ['Seifert RM, et al. Diagnosis, pathomechanisms and therapy of cerebral amyloid angiopathy-related inflammation (CAA-ri). Neurol Res Pract. 2025;7:26. Reprints the Auriel criteria in full. Patient images, CC BY 4.0.', '10.1186/s42466-025-00382-3'],
  ['Rodrigues MA, et al. The Edinburgh CT and genetic diagnostic criteria for lobar intracerebral haemorrhage associated with cerebral amyloid angiopathy: model development and diagnostic test accuracy study. Lancet Neurol. 2018;17:232-240. Patient images, CC BY 4.0.', '10.1016/S1474-4422(18)30006-1'],
  ['Mespreuve M, et al. Familial multiple cavernous malformation syndrome: MR features in this uncommon but silent threat. J Belg Soc Radiol. 2016;100:51. Patient images, CC BY 4.0.', '10.5334/jbr-btr.938'],
  ['Babayan A, et al. A mind-brain-body dataset of MRI, EEG, cognition, emotion, and peripheral physiology in young and old adults. Sci Data. 2019;6:180308. Describes the study behind the volunteer scan. Data on OpenNeuro, ds000221, CC0.', '10.1038/sdata.2018.308'],
  ['Weidauer S, Hattingen E. Cerebral amyloid angiopathy: clinical presentation, sequelae and neuroimaging features. Biomedicines. 2025;13:603. Patient images, CC BY 4.0.', '10.3390/biomedicines13030603'],
  ['van der Zwet RGJ, et al. Sensitivity of the Boston criteria version 2.0 in Dutch-type hereditary cerebral amyloid angiopathy. Int J Stroke. 2024;19:942-946. Patient images, CC BY 4.0.', '10.1177/17474930241239801'],
  ['Fang C, et al. Arteriolar neuropathology in cerebral microvascular disease. Neuropathol Appl Neurobiol. 2023;49:e12875. Histology image, CC BY 4.0.', '10.1111/nan.12875'],
];
const W = 'Weidauer & Hattingen 2025', WD = '10.3390/biomedicines13030603';
const SCANS = [ // file, title, caption, credit, DOI, place on the page
  ['biomedicines-13-00603-g002.jpg', 'Probable: hemorrhages and microbleeds', 'A 74-year-old man with three lobar hemorrhages over two years. FLAIR on top, SWI below. Arrowheads mark extra microbleeds, mostly temporal.', W, WD],
  ['biomedicines-13-00603-g004.jpg', 'Probable: siderosis and acute convexity blood', 'Fresh blood in the central sulcus on CT (a) and FLAIR (b), black on SWI (c). Arrowheads show the double track line of old siderosis in other sulci.', W, WD],
  ['biomedicines-13-00603-g005.jpg', 'White matter features with bleeding', 'Perivascular spaces radiate through the centrum semiovale on T2 (a to c) and spare the basal ganglia. Multispot lesions on FLAIR (f, g). Microbleeds and siderosis on SWI (d, h).', W, WD],
  ['possible-caa.jpg', 'Presymptomatic hereditary CAA: markers without bleeding', 'More than 20 perivascular spaces on T2 (a), multispot lesions on FLAIR (b) and no bleeding on SWI (c). This woman carries the Dutch-type variant and had no symptoms. The criteria were used here for research. They are not validated in people without symptoms, so this is not a clinical diagnosis of possible CAA.', 'van der Zwet et al., 2024', '10.1177/17474930241239801'],
  ['biomedicines-13-00603-g008.jpg', 'Under the microscope: amyloid in the wall', 'Amyloid stains brown (a) and turns apple green with Congo red in polarized light (b). This biopsy also shows vessel inflammation (c, d), which ordinary CAA lacks.', W + ', courtesy L. Schweizer', WD, 'wallpics'],
  ['caa-histology.jpg', 'Under the microscope: leaking arterioles', 'Amyloid-laden arterioles at the parieto-occipital cortex. The arrow marks cells filled with iron from old bleeding. That iron is what makes SWI go black.', 'Fang et al., 2023', '10.1111/nan.12875', 'wallpics'],
  ['biomedicines-13-00603-g006.jpg', 'CAA-related inflammation over time', 'Asymmetric white matter edema with microbleeds at relapse (day 462). By day 668 the edema has largely cleared.', W, WD, 'ripics'],
  ['inflammation-compare.jpg', 'CAA-related inflammation next to its look-alikes', 'Rows: CAA-related inflammation (A), vasculitis (B), glioblastoma (C), ordinary CAA (D), reversible vasoconstriction (E). Columns: FLAIR, diffusion, SWI and T1 after contrast.', 'Seifert et al., 2025', '10.1186/s42466-025-00382-3', 'ripics'],
  ['cavernomas-swi.jpg', 'Multiple cavernomas on SWI', 'Familial cavernomas. Dark spots of very different sizes, some of them deep. At first glance they pass for microbleeds.', 'Mespreuve et al., 2016', '10.5334/jbr-btr.938', 'mimpics'],
  ['axonal-injury.jpg', 'Diffuse axonal injury after trauma', 'Small bleeds at the border of cortex and white matter: dense on CT (A), dark on T2* (B, C). The same place as CAA microbleeds, so the history decides.', 'Mespreuve et al., 2016', '10.5334/jbr-btr.938', 'mimpics'],
  ['edinburgh-ct.jpg', 'Edinburgh criteria on CT', 'Low, medium and high probability of moderate or severe CAA, with an example CT for each combination.', 'Rodrigues et al., 2018', '10.1016/S1474-4422(18)30006-1', 'ctpic'],
];
const WALL = [ // stage, what happens, what it means on MRI
  ['Healthy arteriole', 'Rings of smooth muscle wrap a thin inner lining. The vessel can tighten and relax, and that movement is thought to help fluid and waste drain out along the wall.', 'Nothing to see.'],
  ['Amyloid around the muscle', 'Amyloid-β (green), mostly the Aβ40 form, settles between the muscle cells. Most of the muscle survives, but drainage along the wall is thought to slow, which lets more amyloid collect.', 'Usually nothing yet. Wide perivascular spaces may reflect poor drainage.'],
  ['Muscle replaced', 'Amyloid has taken over the wall and the muscle is gone. The vessel can no longer adjust blood flow. Tiny infarcts form around vessels like this.', 'White matter spots. Most of the tiny infarcts are too small to see.'],
  ['Wall splits', 'The brittle wall separates into two layers, a vessel inside a vessel.', 'White matter changes, with bleeding to come.'],
  ['Wall breaks down', 'The vessel widens. At the breaking point fibrin (dark red) has filled the wall and most of the amyloid there is gone. Red cells escape.', 'A small leak is a microbleed. At the surface it becomes convexity blood and then siderosis. A large one is a lobar hemorrhage.'],
];
// ---- fixed page content
$('stg').innerHTML = WALL.map(([t], i) => `<button data-v="${i}" aria-pressed="false">${t}</button>`).join('');
for (const [k, c] of Object.entries(CATS)) $(c.formal ? 'cats' : 'cats2').insertAdjacentHTML('beforeend', `<button data-v="${k}" aria-pressed="false">${c.short}</button>`);
$('seq').innerHTML = SEQ.map(s => `<button data-v="${s}" aria-pressed="false">${s}</button>`).join('');
for (const [id, o] of Object.entries(SEL)) $(id).innerHTML = Object.entries(o).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
for (const [id, a] of [['hage', AGES], ['sage', SAGES]]) $(id).innerHTML = a.map((n, i) => `<button data-v="${i}" aria-pressed="false">${n}</button>`).join('');
$('steps').innerHTML = STEPS.map(([k, n]) => `<div class="st"><span><i style="background:${COL[k]}"></i>${n}</span><div><button type="button" data-k="${k}" data-d="-1" aria-label="Fewer: ${n}">−</button><output id="o-${k}">0</output><button type="button" data-k="${k}" data-d="1" aria-label="More: ${n}">+</button></div></div>`).join('');
SCANS.forEach(([f, t, c, a, d, at], i) => $(at || 'cards').insertAdjacentHTML('beforeend', `<figure><button data-i="${i}" aria-label="Enlarge: ${t}"><img src="scans/${f}" data-img="real" data-img-text="${at === 'wallpics' ? 'Real tissue' : ''}" alt="${t}" loading="lazy"></button><figcaption><b>${t}</b>${c}<small>${a}, <a href="https://doi.org/${d}">source</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></small></figcaption></figure>`));
$('reflist').innerHTML = REFS.map(([t, d]) => { const [, cite, note = ''] = t.match(/^(.*?\d{4}(?:;[^ ]+)?\.)( .+)?$/) || [, t]; return `<li>${cite} <a href="https://doi.org/${d}">doi:${d}</a>${note && '.' + note}</li>`; }).join('');
const TAB = [ // group, detail, then [value, 95% interval] for: probable sensitivity, specificity; probable or possible sensitivity, specificity
  ['Autopsy, all', '150 people, original study 2022', [74.5, '65–82'], [95, '83–99'], [88.2, '81–94'], [70, '54–83']],
  ['Autopsy, with a hemorrhage', '75 of those 150', [90.2, '80–96'], [92.9, '66–100']],
  ['Autopsy, no hemorrhage', '75 of those 150', [55.1, '40–69'], [96.2, '80–100']],
  ['Surgery for hemorrhage', '186 people, half with deep bleeds, Mount Sinai 2025', [75, '60–87'], [96, '91–98'], [82, '67–92'], [84, '77–89']],
  ['Community and memory clinic', '54 people, Mayo Clinic 2024', [28.6, '13–49'], [65.3, '44–83'], [75, '55–89'], [38.5, '20–59']],
];
$('acc').innerHTML = TAB.map(([n, d, ...v]) => `<tr><th scope="row">${n}<small>${d}</small></th>${[0, 1, 2, 3].map(i => v[i] ? `<td><b>${v[i][0]}%</b><i style="--w:${v[i][0]}%"></i><small>${v[i][1] || ''}</small></td>` : '<td class="none">not reported here</td>').join('')}</tr>`).join('');
const press = (id, v) => { for (const b of $(id).querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.v === String(v)); };
for (const id of ['cards', 'wallpics', 'ripics', 'mimpics', 'ctpic']) $(id).onclick = e => { const b = e.target.closest('button'); if (!b) return; const s = SCANS[b.dataset.i]; $('di').src = 'scans/' + s[0]; $('di').alt = s[1]; $('di').dataset.imgText = s[5] === 'wallpics' ? 'Real tissue' : ''; $('dc').textContent = s[2]; $('dlg').showModal(); };
$('dx').onclick = () => $('dlg').close(); $('dlg').onclick = e => { if (e.target === $('dlg')) $('dlg').close(); };

// ---- state
const hot = window.claude?.hot, boot = d => start(d && d.S ? d : {});
let S = { ...BLANK }, mode = 'explore', ci = 0, log = {}, varI = null, wst = 2, wall, seq = 'SWI', plane = 'axial', pos = { axial: 14, coronal: -76, sagittal: 28 }, marks = true, tint = false, zoom = false, sel = null, finds = [], b3, mri, D;
const save = () => hot?.snapshot?.(() => ({ S, mode, ci, log, seq, plane, pos, varI, wst }));
const answered = () => mode === 'practice' && log[ci] !== undefined ? log[ci] : null; // the first answer to a case is the one that counts
const score = () => { const a = Object.entries(log); return `${a.filter(([i, k]) => CASES[i].a === k).length} of ${a.length} correct`; };
const lost = q => S.noswi && BLK.includes(q) ? 'SWI and T2*' : S.not2 && ['T2', 'FLAIR'].includes(q) ? 'T2 and FLAIR' : '';

function build(state) { // state -> list of drawn findings shared by both views
  const s = visible(state), F = [], P = D.place, at = (k, i, q, more) => F.push({ type: k, id: k + i, p: q.slice(0, 3), r: q[3], where: q[4], ...more });
  const g = s.hage === 2 ? '' : '@' + s.hage, h = s.sage === 1 ? '' : '@' + s.sage;
  for (const k of ['ich', 'dich']) for (let i = 0; i < s[k]; i++) { at(k, i, P[k][i], { id: k + i + g, mesh: k + i, scale: s.hage === 4 ? .45 : 1 }); at('edema', i, P[k][i], { id: k + i + 'e' + g }); }
  for (const k of ['css', 'dcmb', 'cbl', 'cbd', 'vein']) for (let i = 0; i < (k === 'vein' ? s.vein && P.vein.length : s[k]); i++) at(k, i, P[k][i]);
  for (let i = 0; i < s.csah; i++) at('csah', i, P.csah[i], { id: 'csah' + i + h });
  for (let i = 0; i < s.ri; i++) at('ri', i, P.ri[i]);
  if (s.cssn && s.ich) at('cssn', 0, P.cssn[0]);
  if (s.cav) at('cav', 0, P.cav[0]);
  if (s.cal) at('cal', 0, P.cal[0], { spots: P.cal });
  const big = F.filter(f => /^(ich|dich|cav|cssn)$/.test(f.type)), clear = (p, m) => big.every(f => Math.hypot(p[0] - f.p[0], p[1] - f.p[1], p[2] - f.p[2]) > f.r * 1.3 + m);
  for (const [p, i] of D.cmb.map((p, i) => [p, i]).filter(([p]) => clear(p, 3)).slice(0, s.cmb)) at('cmb', i, p);
  if (s.pvs) { const n = { l: 0, r: 0 }, all = D.pvs.filter(p => s.pvs > 1 || n[p[0] < 0 ? 'l' : 'r']++ < 16), items = all.filter(p => clear(p, 0) && clear(p.slice(3), 0)); F.push({ type: 'pvs', id: s.pvs > 1 ? 'pvs' : 'pvl', items, where: 'both centra semiovalia', count: items.length === all.length ? D.pvn[s.pvs > 1 ? 'pvs' : 'pvl'] : null }); }
  if (s.wmh) F.push({ type: 'wmh', id: s.wmh > 1 ? 'wmh' : 'wml', items: (s.wmh > 1 ? D.ms : D.ms.slice(0, 6)).filter(p => clear(p, 0)), where: 'both hemispheres' });
  return F;
}
const patches = F => F.filter(f => f.type !== 'vein').map(f => f.id); // the veins are the volunteer's own
const hidden = () => mode === 'practice' && answered() === null;
function centre(f) { if (f.p) return f.p; if (f.type === 'pvs') return [26, -8, D.pvn[f.id][1][1]]; return f.items.map(p => [p, f.items.filter(q => Math.abs(q[2] - p[2]) < 1.5).length]).sort((a, b) => b[1] - a[1])[0][0]; }
function jump(f, keep) { const c = centre(f); pos = { axial: Math.round(c[2]), coronal: Math.round(c[1]), sagittal: Math.round(c[0]) }; if (!keep && !(seen(f).includes(seq) && /ich|cmb|cbl|cbd|css/.test(f.type) && !lost(seq))) { const b = look(f.type)[0]; seq = !lost(b) ? /ich/.test(f.type) && !lost('SWI') ? 'SWI' : b : seen(f).find(q => !lost(q)) || seq; } sel = f; foc = null; b3?.mark(f); slices(); }

let briefed = null; // the case whose debrief is on the page, so that moving around the scan does not count as another try
function brief(ans) {
  if (ans === null) { briefed = null; return $('brief').replaceChildren(); } if (briefed === ci) return; briefed = ci;
  const { a } = CASES[ci], name = k => CATS[k].short; $('brief').replaceChildren(window.Neurountangled?.debrief?.({ id: String(ci), ...DEBRIEFS[ci], skills: { boston: ans === a }, missed: ans === a ? 'Nothing. You chose the right category.' : `The category. You chose “${name(ans)}”, and the better answer is “${name(a)}”.` }) || '');
}
function update() {
  const r = classify(S), hid = hidden(), ans = answered(); finds = D ? build(S) : []; mri?.set(patches(finds)); if (lost(seq)) seq = SEQ.find(q => !lost(q));
  for (const b of document.querySelectorAll('#cats button,#cats2 button')) { const k = b.dataset.v; b.className = ''; b.setAttribute('aria-pressed', mode === 'explore' ? k === r.cat : ans === k); if (ans !== null) { if (k === r.cat) b.className = 'right'; else if (k === ans) b.className = 'wrong'; } }
  if (mode === 'explore') { $('ask').hidden = true; $('why').textContent = r.why; const v = PRESETS[r.cat]; $('vars').innerHTML = v.length > 1 ? v.map((p, i) => `<button data-i="${i}" aria-pressed="${varI === i}">${p.n}</button>`).join('') : ''; }
  else { const c = CASES[ci], done = Object.keys(log).length === CASES.length; $('ask').hidden = false; $('ask').textContent = `Case ${ci + 1} of ${CASES.length}. Age ${c.s.age}. ${c.v} Read the scan, then choose.`;
    $('vars').innerHTML = `<button data-n="-1">Previous</button><button data-n="1">${ci === CASES.length - 1 ? 'First case' : ans !== null ? 'Next case' : 'Skip'}</button>${Object.keys(log).length ? '<button data-n="0">Clear my answers</button>' : ''}`;
    $('why').textContent = ans === null ? (Object.keys(log).length ? `So far: ${score()}.` : 'Check every sequence. Bleeds show on SWI, white matter features on T2 and FLAIR.') : `${ans === r.cat ? 'Correct.' : `You chose ${CATS[ans].short.toLowerCase()}. It is ${r.cat === 'outside' ? 'not met: the criteria do not give a category here' : CATS[r.cat].name}.`} ${c.t} ${done ? 'All cases done' : 'So far'}: ${score()}.`; }
  brief(ans); $('criteria').hidden = hid;
  $('vt').textContent = r.cat === 'mixed' && r.detail !== 'plain' ? `Mixed with CAA features: ${r.detail === 'lobar' ? 'mostly lobar microbleeds' : 'siderosis'} (provisional)` : CATS[r.cat].name;
  $('vsub').textContent = CATS[r.cat].formal ? 'What this category asks for, checked against this case' : r.cat === 'mixed' ? 'Checked against possible CAA. Mixed is not a Boston category.' : 'Checked against possible CAA, the least demanding category';
  const ic = { ok: ['✓', 'Met'], no: ['✕', 'Not met'], q: ['?', 'Cannot tell'], na: ['–', 'Not required'] }, list = a => a.map(q => `<li class="${q.st}"><b role="img" aria-label="${ic[q.st][1]}">${ic[q.st][0]}</b>${q.text}<span>${q.got}</span></li>`).join('');
  $('rules').innerHTML = list(r.rules);
  const N = [...r.notes]; if (/definite|support/.test(r.cat)) N.push('Tissue decides this category. The MRI above illustrates what such a patient could show.');
  if (S.noswi && (S.cmb || S.css || S.dcmb)) N.push('The bleeds you set are hidden, because SWI and T2* are missing.');
  if (r.old !== r.cat && !['mixed', 'unknown'].includes(r.cat)) N.push(`Under the older version 1.5 this case would be: ${r.old === 'outside' ? 'criteria not met' : CATS[r.old].short.toLowerCase()}.`); $('notes').innerHTML = N.map(n => `<p>${n}</p>`).join('');
  const inf = S.ri || S.pres === 'sub'; $('inf').hidden = !inf; if (inf) { const q = inflammation(S); $('inft').textContent = q.name; $('infr').innerHTML = list(q.rules); }
  for (const [k] of STEPS) $('o-' + k).textContent = S[k]; for (const b of $('flags').querySelectorAll('[data-k]')) b.setAttribute('aria-pressed', !!S[b.dataset.k]);
  if (document.activeElement !== $('age')) $('age').value = S.age; for (const k in SEL) $(k).value = S[k];
  $('ages').hidden = hid || !(S.ich || S.dich || S.csah); $('ha').hidden = !(S.ich || S.dich); $('sa').hidden = !S.csah; press('hage', S.hage); press('sage', S.sage);
  for (const b of $('seq').children) b.disabled = !!lost(b.dataset.v);
  const g = {}; for (const f of finds) (g[f.type] ||= []).push(f);
  $('jump').innerHTML = hid ? '' : Object.entries(g).map(([k, a]) => { const [q, t] = look(k), c = a[0].count, n = k === 'wmh' ? a[0].items.length : a.length; return `<button data-k="${k}"><b><i style="background:${COL[k]}"></i>${title(k)}${n > 1 ? ` (${n})` : ''}</b><span>${t}${k === 'pvs' ? c ? ` Fullest slice here: ${c[0][0]} on the left, ${c[1][0]} on the right. Severe means more than 20 in one hemisphere.` : ' Severe means more than 20 in one hemisphere.' : ''}</span><small>${lost(q) ? `${lost(q)} missing in this case` : `Best on ${q}`}</small></button>`; }).join('');
  if (sel) { sel = finds.find(f => f.type === sel.type && f.where === sel.where) || null; b3?.mark(sel); }
  b3?.finds(hid ? [] : finds); slices(); save();
}
const smooth = () => matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth';
const cyc = {};
$('jump').onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k, a = finds.filter(f => f.type === k), q = look(k)[0]; cyc[k] = ((cyc[k] ?? -1) + 1) % a.length; jump(a[cyc[k]]); if (/ich|edema/.test(k) && !lost(q)) { seq = q; slices(); } $('v2').scrollIntoView({ block: 'nearest', behavior: smooth() }); };
const showFirst = k => { const f = finds.find(f => f.type === k); if (f) jump(f); else { sel = null; b3?.mark(null); } };
function preset(k, i = 0) { const p = PRESETS[k][i]; varI = i; S = { ...BLANK, ...p.s }; sel = null; update(); showFirst(p.m); }
function loadCase(i) { ci = (i + CASES.length) % CASES.length; sel = null; foc = null; zoom = false; b3?.mark(null); S = { ...BLANK, ...CASES[ci].s }; seq = 'SWI'; pos = { axial: 20, coronal: -20, sagittal: 20 }; update(); }
for (const id of ['cats', 'cats2']) $(id).onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.v; if (mode === 'explore') return preset(k); if (answered() !== null) return; log[ci] = k; window.Neurountangled?.done(ci, CASES[ci].a === k ? 1 : 0); update(); showFirst(CASES[ci].m); };
$('vars').onclick = e => { const b = e.target.closest('button'); if (!b) return; const n = b.dataset.n; if (n === '0') { log = {}; loadCase(0); } else if (n) loadCase(ci + +n); else preset(classify(S).cat, +b.dataset.i); };
$('mode').onclick = e => { const v = e.target.dataset.v; if (!v || v === mode) return; mode = v; press('mode', v); if (v === 'practice') loadCase(ci); else preset('probable'); };
const custom = () => { varI = null; if (mode === 'practice') { mode = 'explore'; press('mode', mode); } };
document.querySelectorAll('[data-show]').forEach(b => b.onclick = () => { custom(); const [k, n] = b.dataset.show.split(':'); if (n) preset(k, +n); else { S = { ...BLANK, cmb: 4, ...(k === 'dich' ? { pres: 'ich', cmb: 0, dcmb: 3 } : {}), ...(k === 'csah' ? { pres: 'tfne', cmb: 0 } : {}), [k]: 1 }; sel = null; update(); showFirst(k); } $('v2').scrollIntoView({ block: 'center', behavior: smooth() }); });
$('steps').onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k, mx = STEPS.find(s => s[0] === k)[2]; custom(); S[k] = Math.max(0, Math.min(mx, S[k] + +b.dataset.d)); if (!S.ich) S.cssn = 0; update(); const a = finds.filter(f => f.type === k); if (b.dataset.d === '1' && a.length) jump(a[a.length - 1]); };
$('flags').onclick = e => { const b = e.target.closest('button'); if (!b) return; custom(); const k = b.dataset.k; if (b.id === 'clear') S = { ...BLANK, age: S.age, pres: S.pres }; else { S[k] = S[k] ? 0 : 1; if (k === 'cssn' && S.cssn && !S.ich) S.ich = 1; } update(); if (k && S[k] && !/no/.test(k)) showFirst(k); };
$('build').onsubmit = e => e.preventDefault();
$('age').oninput = e => { const v = +e.target.value; if (v >= 1 && v <= 120) { custom(); S.age = v; update(); } };
for (const k in SEL) $(k).onchange = e => { custom(); const n = Array.isArray(SEL[k]); S[k] = n ? +e.target.value : e.target.value; update(); if (n && S[k]) showFirst(k); };
for (const k of ['hage', 'sage']) $(k).onclick = e => { const v = e.target.dataset.v; if (v === undefined) return; S[k] = +v; update(); const t = k === 'sage' ? ['csah'] : ['ich', 'dich'], f = finds.find(f => t.includes(f.type)); if (f && !(sel && (t.includes(sel.type) || sel.type === 'edema'))) jump(f); if (k === 'sage' && f && !seen(f).includes(seq)) { seq = look('csah')[0]; slices(); } };

// ---- MRI pane
let tq = 0; const cv = $('mri'), cx = cv.getContext('2d'), tc = document.createElement('canvas'), tx = tc.getContext('2d');
function slices() { if (tq || !mri) return; tq = requestAnimationFrame(() => { tq = 0; draw2(); }); }
function draw2() {
  const [W, H] = mri.size(plane), [lo, hi] = mri.range(plane), w = pos[plane] = Math.max(lo, Math.min(hi, pos[plane])), P = PLANES[plane];
  press('seq', seq); const ok = mri.has(seq); $('wait').hidden = ok; if (!ok) { const q = seq; $('wait').textContent = `Loading ${q}…`; (mri.want.every(i => mri.P[i]) ? mri.load(q) : stages()).then(slices, () => { $('wait').textContent = 'This image did not load. Choose the sequence again to retry.'; }); return; }
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; tc.width = mri.d[P.u]; tc.height = mri.d[P.v]; if (b3) b3.tex.dispose(); }
  mri.render(plane, w, seq, cx, b3 && tx);
  press('plane', plane); $('mz').setAttribute('aria-pressed', zoom); const s = $('sl'); s.min = lo; s.max = hi; s.value = w; $('hint').textContent = SHOWS[seq] + (lost('SWI') ? ' SWI and T2* are missing in this case.' : lost('T2') ? ' T2 and FLAIR are missing in this case.' : '');
  $('ml').textContent = plane === 'sagittal' ? 'A' : 'R'; $('mr').textContent = plane === 'sagittal' ? 'P' : 'L';
  $('ms').textContent = plane === 'sagittal' ? `${Math.abs(w)} mm ${w < 0 ? 'left' : 'right'}` : plane === 'axial' ? `${Math.abs(w)} mm ${w < 0 ? 'below' : 'above'} AC line` : `${Math.abs(w)} mm ${w < 0 ? 'behind' : 'in front of'} AC`;
  const show = marks && !hidden(), k = PLANES[plane].w; $('rail').innerHTML = show ? finds.flatMap(f => (f.spots || (f.p ? [f.p] : f.items)).map(p => `<i style="left:${(p[k] - lo) / (hi - lo) * 100}%;background:${COL[f.type]}"></i>`)).join('') : '';
  b3?.slice(tc, plane, w, mri);
  over(show);
}
function fit() { const b = $('v2').getBoundingClientRect(), [W, H] = mri.size(plane), s = Math.min(b.width / W, b.height / H) * (zoom ? 2.4 : 1); let x = (b.width - W * s) / 2, y = (b.height - H * s) / 2; if (zoom) { const q = mri.toPx(plane, focus()), c = (v, a, l) => l > a ? Math.max(a - l, Math.min(0, a / 2 - v)) : (a - l) / 2; x = c(q[0] * s, b.width, W * s); y = c(q[1] * s, b.height, H * s); } return { b, s, x, y }; }
let foc = null; const focus = () => foc || [pos.sagittal, pos.coronal, pos.axial];
let hits = [];
// the clearest point of a lesion on this slice: strongest signal change, favoring the middle c of the lesion
function dense(a, c) { const C = {}; let best = null; for (const p of a) { const k = (p[0] >> 3) + ',' + (p[1] >> 3), q = C[k] ||= { n: 0, a: [] }; q.a.push(p); q.n += p[2] ** 2 * (c ? 1 / (1 + (Math.hypot(p[0] - c[0], p[1] - c[1]) / 24) ** 2) : 1); if (!best || q.n > best.n) best = q; } return best.a.reduce((t, p) => p[2] > t[2] ? p : t); }
const mean = a => [0, 1].map(i => a.reduce((t, p) => t + p[i], 0) / a.length);
function over(show) {
  const o = $('ov'), L = $('labs'), { b, s, x, y } = fit(); Object.assign(cv.style, { left: x + 'px', top: y + 'px', width: cv.width * s + 'px', height: cv.height * s + 'px' }); const dp = Math.min(2, devicePixelRatio), g = o.getContext('2d'); o.width = b.width * dp; o.height = b.height * dp; g.scale(dp, dp); hits = []; $('tip').hidden = true; L.innerHTML = '';
  if (hidden() || !(show || tint)) return;
  const k = PLANES[plane].w, w = pos[plane], X = mri.extent(plane, w, seq), at = p => [x + p[0] * s, y + p[1] * s], pts = []; // pts: { t type, f finding, c [x, y] on screen, r ring }
  const near = (q, c) => { let bd = 1e9, bq; for (const p of q) { const d = Math.hypot(p[0] - c[0], p[1] - c[1]); if (d < bd) { bd = d; bq = p; } } return bd < 6 ? c : bq; }; // the middle of a lesion, or its nearest changed pixel
  for (const f of finds) { const e = X[f.id], t = f.type; if (!seen(f).includes(seq)) continue;
    if (t === 'vein') { if (Math.abs(f.p[k] - w) <= 1.5) pts.push({ t, f, c: at(mri.toPx(plane, f.p)), r: Math.max(8, f.r * 2 * mri.K * s) }); continue; }
    if (!e) continue; const all = [...e.dark, ...e.bright];
    if (tint) { g.fillStyle = COL[t]; g.globalAlpha = .6; const z = UP * s; for (const p of all) { const [a, d] = at(p); g.fillRect(a - z / 2, d - z / 2, z + .3, z + .3); } g.globalAlpha = 1; }
    if (/^(cmb|dcmb|cbl|cbd)$/.test(t)) { if (e.dark.length > 2) pts.push({ t, f, c: at(mean(e.dark)), r: Math.max(8, f.r * 2 * mri.K * s) }); continue; }
    if (t === 'ich' || t === 'dich' || t === 'cav') { if (all.length > 20) pts.push({ t, f, c: at(near(all, mean(all))) }); continue; }
    if (t === 'cal') { for (const q of f.spots) { const c = mri.toPx(plane, q), a = e.dark.filter(p => Math.hypot(p[0] - c[0], p[1] - c[1]) < 26); if (a.length > 14) pts.push({ t, f, c: at(near(a, mean(a))) }); } continue; }
    if (t === 'edema' || t === 'ri') { if (e.bright.length > 25) pts.push({ t, f, c: at(dense(e.bright, t === 'ri' ? mri.toPx(plane, f.p) : 0)) }); continue; }
    if (/^cs/.test(t)) { const q = seq === 'FLAIR' ? e.bright : e.dark; if (q.length > 14) pts.push({ t, f, c: at(dense(q, mri.toPx(plane, f.p))) }); continue; }
    for (const p of f.items) { const m = t === 'pvs' ? [0, 1, 2].map(i => (p[i] + p[i + 3]) / 2) : p.slice(0, 3), n = mri.toPx(plane, m); let bd = 9, bq; for (const q of e.bright) { const d = Math.hypot(q[0] - n[0], q[1] - n[1]); if (d < bd) { bd = d; bq = q; } }
      if (bq && (t === 'pvs' ? bd < 3.5 : Math.abs(p[k] - w) < p[3])) pts.push({ t, f, c: at(t === 'pvs' ? bq : n), r: t === 'wmh' ? Math.max(8, p[3] * mri.K * s * 1.6) : 0 }); } }
  if (seq === 'FLAIR') for (const p of OWN) if (Math.abs(p[k] - w) < p[3] * .5 && !finds.some(f => /ich|ri/.test(f.type) && Math.hypot(p[0] - f.p[0], p[1] - f.p[1], p[2] - f.p[2]) < f.r * 1.8)) pts.push({ t: 'own', f: null, c: at(mri.toPx(plane, p)), r: Math.max(8, p[3] * mri.K * s * 1.3) });
  const V = pts.filter(p => p.c[0] > 4 && p.c[0] < b.width - 4 && p.c[1] > 4 && p.c[1] < b.height - 4);
  for (const p of V) if (p.f) hits.push([...p.c, p.r || 12, p.f]);
  if (!show) return;
  const G = {}; for (const p of V) { const side = p.c[0] < b.width / 2 ? 'l' : 'r'; (G[p.t + side] ||= { t: p.t, side, a: [] }).a.push(p); }
  const wide = b.width > 480, box = Object.values(G).map(q => { const e = document.createElement('div'), n = q.a.length, one = /pvs|^cs|cal|edema|ri/.test(q.t) ? 0 : n; e.className = 'lab ' + q.side; e.style.setProperty('--c', COL[q.t]); if (q.a.some(p => p.f && p.f === sel)) e.classList.add('on'); e.textContent = tag(q.t, n) + (one > 1 ? ` (${n})` : '');
    if (wide && n === 1 && q.a[0].f?.p && !/edema|ri|cal|cssn/.test(q.t)) { const m = document.createElement('small'); m.textContent = q.a[0].f.where; e.append(m); } L.append(e); return { ...q, e, h: e.offsetHeight, y: mean(q.a.map(p => p.c))[1] }; });
  for (const side of ['l', 'r']) { const c = box.filter(q => q.side === side).sort((a, d) => a.y - d.y); let top = 34; for (const q of c) { q.y = Math.max(top, q.y - q.h / 2); top = q.y + q.h + 6; } let bot = b.height - 34; for (const q of c.reverse()) { q.y = Math.min(q.y, bot - q.h); bot = q.y - 6; } }
  const line = (a, d, c) => { for (const [col, lw] of [['#000b', 4.5], [c, 1.75]]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(...a); g.lineTo(...d); g.stroke(); } };
  for (const p of V) if (p.r) { g.strokeStyle = COL[p.t]; g.lineWidth = p.f && p.f === sel ? 3 : 1.75; g.beginPath(); g.arc(...p.c, p.r, 0, 7); g.stroke(); }
  for (const q of box) { q.e.style.top = q.y + 'px'; const ew = q.e.offsetWidth, A = [q.side === 'l' ? 6 + ew : b.width - 6 - ew, q.y + q.h / 2], c = COL[q.t]; let T = q.a;
    if (T.length > 3 && (q.t === 'pvs' || q.t === 'wmh' || q.t === 'cmb')) { T = [...T].sort((a, d) => a.c[1] - d.c[1]); if (q.t !== 'cmb') T = [T[1], T[T.length >> 1], T[T.length - 2]]; } // a few pointers are enough for a cluster
    for (const p of T) { const dx = p.c[0] - A[0], dy = p.c[1] - A[1], n = Math.hypot(dx, dy) || 1, off = p.r ? p.r + 1 : 3; if (n <= off + 4) continue; const E = [p.c[0] - dx / n * off, p.c[1] - dy / n * off]; line(A, E, c);
      if (!p.r) { const an = Math.atan2(dy, dx); g.fillStyle = c; g.strokeStyle = '#000b'; g.lineWidth = 1; g.beginPath(); g.moveTo(...E); for (const z of [.45, -.45]) g.lineTo(E[0] - 9 * Math.cos(an + z), E[1] - 9 * Math.sin(an + z)); g.closePath(); g.stroke(); g.fill(); } } }
  if (sel && !V.some(p => p.f === sel) && (!sel.p || Math.abs(sel.p[k] - w) <= Math.max(1, sel.r * .5)) && !seen(sel).includes(seq)) { const t = $('tip'); t.textContent = `${title(sel.type)}: hard to see on ${seq}. Best on ${look(sel.type)[0]}.`; t.hidden = false; }
}
cv.onclick = e => { cv.focus({ preventScroll: true }); if (hidden()) { const f = fit(); foc = mri.toMm(plane, (e.clientX - f.b.left - f.x) / f.s, (e.clientY - f.b.top - f.y) / f.s, pos[plane]); slices(); return; } const { b } = fit(), X = e.clientX - b.left, Y = e.clientY - b.top, h = hits.filter(h => Math.hypot(h[0] - X, h[1] - Y) < Math.max(h[2], 16)).sort((a, b) => a[2] - b[2])[0]; sel = h ? h[3] : null; if (!h) { const f = fit(); foc = mri.toMm(plane, (X - f.x) / f.s, (Y - f.y) / f.s, pos[plane]); } b3?.mark(sel); slices(); };
$('mz').onclick = e => { zoom = !zoom; slices(); };
const step = d => { pos[plane] += d; slices(); };
cv.onkeydown = e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 }[e.key]; if (d) { e.preventDefault(); step(d); } };
cv.addEventListener('wheel', e => { if (document.activeElement !== cv) return; e.preventDefault(); step(Math.sign(e.deltaY)); }, { passive: false });
$('sl').oninput = e => { pos[plane] = +e.target.value; slices(); save(); };
$('seq').onclick = e => { if (e.target.dataset.v) { seq = e.target.dataset.v; slices(); save(); } }; $('plane').onclick = e => { if (e.target.dataset.v) { plane = e.target.dataset.v; slices(); save(); } };
$('mt').onclick = e => { tint = !tint; e.currentTarget.setAttribute('aria-pressed', tint); slices(); };
$('mk').onclick = e => { marks = !marks; e.currentTarget.setAttribute('aria-pressed', marks); slices(); }; new ResizeObserver(() => slices()).observe($('v2'));

// ---- 3D pane
$('bmode').onclick = e => { const v = e.target.dataset.v; if (v && b3) { press('bmode', v); b3.set('mode', v); if (v === 'cut' && plane === 'axial' && b3.orb.ph > 1.1) b3.orb.go(b3.orb.th, .8); } };
$('layers').onclick = e => { const b = e.target.closest('button'); if (!b || !b3) return; const v = !b3.S[b.dataset.k]; b.setAttribute('aria-pressed', v); b3.set(b.dataset.k, v); };
$('cam').onclick = e => { if (e.target.dataset.v) b3?.view(e.target.dataset.v); }; $('zin').onclick = () => b3?.orb.zoom(.85); $('zout').onclick = () => b3?.orb.zoom(1.18);

// ---- vessel wall
function stage(n) { wst = n; press('stg', n); $('wr').value = n; $('stt').textContent = WALL[n][1]; $('stm').textContent = WALL[n][2]; wall?.stage(n); save(); }
$('stg').onclick = e => { if (e.target.dataset.v) stage(+e.target.dataset.v); }; $('wr').oninput = e => stage(+e.target.value);

const BYTES = 5471527; // size of brain-data.json
const inflate = async (b, T) => { const u = Uint8Array.from(atob(b), c => c.charCodeAt(0)), r = await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); return new T(r); };
async function load() {
  const r = await fetch('brain-data.json'); if (!r.ok) throw Error(r.status); const rd = r.body.getReader(), ch = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; ch.push(value); n += value.length; $('pc').textContent = Math.min(99, Math.round(n / BYTES * 100)) + '%'; }
  const o = {}; for (const q of JSON.parse(await new Blob(ch).text())) if (q.k) o[q.k] = q.d; const M = async m => { m.p = await inflate(m.p, Int16Array); m.i = await inflate(m.i, Uint32Array); if (m.d) m.d = await inflate(m.d, Uint8Array); };
await Promise.all([M(o.brain), ...Object.values(o.nuc).map(M), ...Object.values(o.ichm).map(M), (async () => { o.vol.mask = await inflate(o.vol.mask, Uint8Array); })()]); return o;
}
let staged; // hematomas and convexity blood of other ages, fetched when first needed
const stages = () => staged ||= fetch('stages.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(a => mri.add(a.filter(p => p.id))).catch(e => { staged = null; throw e; });
async function start(d) {
  if (d.S) { ({ mode, ci, log = {}, seq, plane, pos, varI = null, wst = 2 } = d); S = { ...BLANK, ...d.S }; for (const k of ['pvs', 'wmh']) if (S[k] === true) S[k] = 2; else S[k] = +S[k]; if (typeof S.other !== 'string') S.other = S.other ? 'trauma' : ''; } else { S = { ...BLANK, ...PRESETS.probable[0].s }; varI = 0; } press('mode', mode); update();
  try { D = await load(); } catch (e) { $('load').textContent = 'The brain data did not load. Reload the page to try again.'; return; }
  mri = new Mri(D.vol, D.patch, inflate); mri.set(patches(build(S)));
  try { const m = await import('./scene.js?v=20261230rev14'); b3 = new m.Brain3D($('v3'), D, f => { jump(f, false); }); $('load').remove(); wall = new m.Wall3D($('v4')); } catch (e) { console.error(e); $('load').textContent = 'This browser could not start 3D graphics. The MRI view still works.'; }
  stage(wst); update(); if (!d.S) { const f = finds.find(f => f.type === 'cmb'); jump(f); } for (const q of ['T2', 'FLAIR', 'T2*', 'T1']) mri.load(q).catch(() => {}); window.__app = { b3, mri, get finds() { return finds; } };
}
hot?.ready ? hot.ready(boot) : boot(hot?.data);
