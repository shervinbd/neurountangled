import { PRESETS, HEALTHY, Y0, flow, sources, canShed, tests, thickness, narrowing } from './model.js?v=20261227refs3';
import { draw, dye } from './imaging.js?v=20261227refs3';
import { FILMS, levelOf, brainMap } from './films.js?v=20261227refs3';
import { makeWall } from './wall3d.js?v=20261227refs3';
import { makeReal } from './real3d.js?v=20261227refs3';
import { REFS, LESSONS, SIDES, GRADES, EVIDENCE, FOREST, YEARLY, REAL, CASES } from './content.js?v=20261227refs3';
import { DEBRIEFS } from './debriefs.js?v=20261227refs3';
const $ = i => document.getElementById(i);
const el = (t, p = {}, ...k) => { const e = document.createElement(t); for (const [a, v] of Object.entries(p)) a in e && a !== 'list' ? e[a] = v : e.setAttribute(a, v); e.append(...k.flat().filter(x => x != null)); return e; };
const btn = (t, f, cls = '') => el('button', { type: 'button', textContent: t, onclick: f, className: cls });
const seg = (name, list, now, f) => { const b = el('div', { className: 'seg', role: 'group', 'aria-label': name }, list.map(([v, t]) => el('button', { type: 'button', textContent: t, 'aria-pressed': v === now, onclick: () => { for (const x of b.children) x.setAttribute('aria-pressed', x.textContent === t); f(v); } }))); return b; };
const fill = (box, ...k) => box.replaceChildren(...k.flat().filter(x => x != null));
const refs = r => r?.length ? el('p', { className: 'small', style: 'margin-top:12px' }, 'Sources: ', r.flatMap((i, k) => [k ? '; ' : null, el('a', { href: 'https://doi.org/' + REFS[i][2], textContent: REFS[i][0], target: '_blank', rel: 'noopener' })]), '.') : null;
const CREDIT = { snap: 'Lee CR, et al. Diagnostics 2022', petrous: 'Zedde M, et al. J Clin Med 2024', micro: 'Truong M, et al. PLoS One 2022', webpic: 'Liang S, et al. Front Neurosci 2023', fftpic: 'Müller MD, et al. Front Neurol 2022' };
const KEY = 'beyond-stenosis-scores'; let done = {}; try { done = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* private window */ }
const pic = f => `real/${f}.webp`, small = () => innerWidth < 900;

/* ---------- brain scans: one tile per slice, six in a row ---------- */
const DWI = { Lscatter: [19, 17], Lborder: [19, 13], Lmulti: [21, 14], Llacune: [23, 12] }, sheets = {};
const sheet = k => sheets[k] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete sheets[k]; no(Error(k)); }; i.src = `scans/${k}.webp`; });
function brain(k, title, note) {
  const [n, best] = DWI[k], c = el('canvas', { width: 416, height: 516, tabIndex: 0, role: 'img' }), r = el('input', { type: 'range', min: 0, max: n - 1, value: best }), t = el('span'); let roll = 0;
  const show = async () => {
    const z = +r.value; t.textContent = `Slice ${z + 1} of ${n}`; c.setAttribute('aria-label', `${title}. Brain MRI, slice ${z + 1} of ${n}. Arrow keys change the slice.`); const g = c.getContext('2d');
    try { const im = await sheet(k + '-d'); if (z !== +r.value) return; g.drawImage(im, z % 6 * 208, (z / 6 | 0) * 258, 208, 258, 0, 0, 416, 516); const p = g.getImageData(0, 0, 416, 516), d = p.data; for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = d[i] * 1.43; g.putImageData(p, 0, 0); g.fillStyle = '#fff'; g.font = '600 20px "Figtree",sans-serif'; g.fillText('R', 8, 262); g.fillText('L', 396, 262); }
    catch { g.fillStyle = '#fff'; g.font = '600 20px sans-serif'; g.fillText('The scan did not load.', 90, 250); }
  }, go = d => { r.value = +r.value + d; show(); };
  r.oninput = show; c.onkeydown = e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); go(d); } };
  c.addEventListener('wheel', e => { if (e.ctrlKey) return; e.preventDefault(); roll += e.deltaY; if (Math.abs(roll) > 30) { go(roll < 0 ? 1 : -1); roll = 0; } }, { passive: false }); show();
  return el('div', { className: 'dwi' }, title ? el('b', { textContent: title }) : null, el('div', { 'data-img': 'real' }, c), el('label', {}, t, r), note ? el('p', { className: 'small', style: 'color:#b9b9be', textContent: note }) : null);
}

/* ---------- the artery, shared by the lessons, the lab and the cases ---------- */
const stage = el('div', { className: 'stage', 'data-img': 'sim' }, el('canvas', { id: 'wall', tabIndex: 0, role: 'img', 'aria-label': 'Carotid fork cut open. Drag to turn it.' }));
let wall = null; const ready = () => { try { wall ||= makeWall(stage.querySelector('canvas')); } catch (e) { console.error(e); stage.replaceChildren(el('p', { style: 'padding:20px', textContent: 'This browser cannot show 3D. The drawn tests and the text still work.' })); wall = { set() {}, level() {}, run() {}, whole() {}, view() {}, play() {}, bit() {}, shed(f) { f?.(); }, busy: () => false }; } return wall; };
const KEYS = [['Wall', '#cd8076'], ['Scar tissue', '#ecdab8'], ['Fatty core', '#f2c83e'], ['Bleeding', '#be1622'], ['Calcium', '#fff'], ['Clot', '#a55abd']];
const key = () => el('div', { className: 'key' }, KEYS.map(([t, c]) => el('span', {}, el('i', { style: `--c:${c}` }), t)));
function shots(s, y, quiz) {
  const w = tests(s), row = el('div', { className: 'shots', 'data-img': 'sim' }, [['angio', 'Angiogram', w.angio], ['ct', 'CT angiogram', w.ct], ['mri', 'T1 MRI, black blood', w.mri]].map(([k, t, d]) => { const c = el('canvas', { role: 'img', 'aria-label': quiz ? t : `${t}. ${d}` }); draw(c, s, k, y); return el('figure', {}, c, el('figcaption', {}, el('b', { textContent: t }), quiz ? null : d)); }));
  return row;
}
const levelFor = s => s.kind === 'web' ? 7.4 : s.clot === 2 ? 20 : Y0;

/* ---------- animations: the 3D artery, the drawn tests beside it and one time slider ---------- */
let stopFilm = () => {};
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
function film(id) {
  const f = FILMS[id], NAME = { angio: 'Angiogram', ct: 'CT angiogram', mri: 'T1 MRI, black blood', web: 'Angiogram: web', healthy: 'Angiogram: healthy' };
  stopFilm(); let t = 0, on = false, last = 0, busy = 0, next = 0, turn = 0, line = -1, dead = false; const w = ready(), map = f.brain ? brainMap(f.brain, sheet) : null;
  const tests = f.side.map(k => { const c = el('canvas', { role: 'img', 'aria-label': `${NAME[k]}, drawn by the model` }); return { k, c, key: '', dye: f.dye ? dye(c, k === 'web' ? f.state(0) : HEALTHY) : null }; });
  const play = btn('Play', () => run(!on), 'go'), bar = el('input', { type: 'range', min: 0, max: 1000, value: 0, 'aria-label': `Time in the animation: ${f.name}`, oninput: () => { run(false); t = bar.value / 1000; show(true); } }), text = el('p', { className: 'say', role: 'status' }), nums = el('div', { className: 'nums' });
  const test = (q, s, y) => { if (q.dye) return q.dye(t); const key = JSON.stringify([s, q.k === 'angio' ? 0 : y.toFixed(1)].map(v => q.k === 'angio' && v.kind ? { ...v, core: 0, leak: 0, vasa: 0, bleed: 0, cap: +(v.cap === 2) } : v)); if (key === q.key) return; q.key = key; draw(q.c, s, q.k, y); };
  function show(all) {
    const s = f.state(t), y = f.level ? f.level(t) : Y0, a = performance.now(); w.play(s); w.bit(f.bit ? f.bit(t) : null); w.level(f.level ? y : null); map?.at(t, s);
    if (all) tests.forEach(q => test(q, s, y)); else if (tests.length) test(tests[turn++ % tests.length], s, y);
    let i = f.say.findLastIndex(x => t >= x[0]); if (i !== line) { line = i; text.textContent = f.say[i][1]; }
    if (f.read) nums.replaceChildren(...f.read(s, t).map(([n, v]) => el('span', {}, n + ' ', el('b', { textContent: v })))); bar.value = t * 1000; bar.setAttribute('aria-valuetext', `${Math.round(t * f.dur)} of ${f.dur} seconds`); busy = performance.now() - a;
  }
  function run(v) { on = v && !dead; if (on && t >= 1) t = 0; play.textContent = on ? 'Pause' : t >= 1 ? 'Play again' : 'Play'; if (on) { last = performance.now(); requestAnimationFrame(tick); } }
  function tick(now) { if (!on || dead) return; if (!box.isConnected) return run(false); t = Math.min(1, t + Math.min(.12, Math.max(0, now - last) / 1000) / f.dur); last = now; if (now >= next || t >= 1) { show(t >= 1); next = performance.now() + Math.max(f.dye || f.side.length < 1 ? 30 : 70, busy * 1.5); } if (t >= 1) run(false); else requestAnimationFrame(tick); }
  const box = el('div', { className: 'film', role: 'group', 'aria-label': `Animation: ${f.name}` }, el('h3', { textContent: f.name }), el('div', { 'data-img': 'sim', 'data-img-text': map ? 'Real brain CT, infarcts added. Simulated artery' : 'Simulated animation', className: `duo n${tests.length || 'b'}` }, el('div', { id: 'filmstage' }, stage), map ? map.box : tests.map(q => el('figure', {}, q.c, el('figcaption', { textContent: NAME[q.k] })))), text, nums, el('div', { className: 'bar' }, play, bar));
  delete stage.dataset.img; stopFilm = () => { dead = true; on = false; stage.dataset.img = 'sim'; w.bit(null); stopFilm = () => {}; };
  w.view('front'); w.run(true); setTimeout(() => { if (dead) return; show(true); if (!calm) run(true); }, 60); return box;
}
const FILMNOTE = 'The animation is a drawing made by our model. It is not a recording, and time is not to scale.', CTNOTE = 'The artery is a drawing made by our model. The brain is a real CT of someone else, and we added the infarcts and the colors. A plain CT does not show flow, and a new infarct takes hours to turn dark. Here time is sped up.';
const films = list => { const hold = el('div', {}), put = id => hold.replaceChildren(film(id)); put(list[0]); return el('div', { className: 'films' }, list.length > 1 ? seg('Choose an animation', list.map(id => [id, FILMS[id].name]), list[0], put) : null, hold, key(), el('p', { className: 'small', style: 'color:#b9b9be;padding:0 4px;margin:0', textContent: FILMS[list[0]].brain ? CTNOTE : FILMNOTE })); };

/* ---------- learn ---------- */
let L = 0;
function lesson(i) {
  L = i; const l = LESSONS[i], f = l.fig, V = $('lview'); V.replaceChildren(); stopFilm(); ready().run(false); if (f.film) V.append(films(f.film));
  if (f.wall != null) { const cap = el('p', { className: 'small', style: 'color:#d8d8dc;padding:0 4px' }), put = k => { const s = PRESETS[k].s; wall.set(s); wall.level(null); cap.textContent = `Narrowing ${narrowing(s)}%. Plaque thickness ${thickness(s).toFixed(1)} mm. ${PRESETS[k].note}`; }; V.append(seg('Choose an artery', f.alt, f.wall, put), stage, key(), cap); put(f.wall); wall.view('front'); wall.run(true); }
  if (f.film) V.append(el('h3', { className: 'part', textContent: f.pics ? 'Real pictures' : 'Real scans' }));
  if (f.pics) V.append(el('div', { className: 'pics' + (f.pics.length < 2 ? ' wide' : ''), 'data-img': 'real' }, f.pics.map(p => el('figure', {}, el('img', { src: pic(p.file), alt: p.cap }), el('figcaption', { textContent: p.cap })))), el('p', { className: 'small', style: 'color:#b9b9be;padding:0 4px', textContent: `Published pictures of real patients: ${[...new Set(f.pics.map(p => CREDIT[p.src]))].join('; ')}. Full credit is at the bottom of the page.` }));
  if (f.dwi) V.append(el('div', { className: 'dwis' }, f.dwi.map(([k, t]) => brain(k, t))));
  if (f.bars) V.append(draws(), sides());
  fill($('lpanel'), el('div', { className: 'lesson' }, el('p', { className: 'small', style: 'margin:0', textContent: `Lesson ${i + 1} of ${LESSONS.length}` }), el('h2', { textContent: l.t }), l.p.map(t => el('p', { textContent: t })), l.do ? el('p', { className: 'tip' }, el('b', { textContent: 'Try it. ' }), l.do) : null, refs(l.ref),
    el('div', { className: 'btns' }, i ? btn('Back', () => jump(i - 1)) : null, i + 1 < LESSONS.length ? btn(`Next: ${LESSONS[i + 1].t}`, () => jump(i + 1), 'go') : btn('Open the lab', () => mode('lab'), 'go'))),
    el('div', { className: 'toc' }, el('h3', { textContent: 'All lessons', style: 'font-size:18px;margin-bottom:8px' }), el('div', { className: 'list' }, LESSONS.map((x, k) => el('button', { type: 'button', textContent: x.t, 'aria-pressed': k === i, onclick: () => jump(k) })))));
}
const jump = i => { lesson(i); scrollTo({ top: 0 }); };
/* 100 made-up people drawn by chance from the pooled rates, to show how much a single group can vary */
function draws() {
  const [name, a, c] = SIDES[0], R = 100, cell = i => `<circle cx="${12 + i % 20 * 14.6}" cy="${12 + (i / 20 | 0) * 14.6}" r="5.2"/>`; let runs = 0, timer = 0;
  const make = (t, on) => { const box = el('div', {}, el('b', { textContent: t })), n = el('span'); box.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 302 84" role="img" aria-label="100 people as dots. The filled dots have a high-risk plaque: ${t.toLowerCase()}." style="--on:${on}">${Array.from({ length: R }, (_, i) => cell(i)).join('')}</svg>`); box.append(n); return { box, n, dots: [...box.querySelectorAll('circle')] }; };
  const A = make('Side of the stroke', '#5fd6a6'), B = make('Other side', '#b9b9be'), out = el('p', { className: 'say', role: 'status', textContent: 'Each dot is one made-up person with a stroke and no clear source.' });
  const go = el('button', { type: 'button', className: 'go', textContent: 'Draw 100 people', onclick: () => {
    cancelAnimationFrame(timer); const x = A.dots.map(() => Math.random() * 100 < a), y = B.dots.map(() => Math.random() * 100 < c), start = performance.now(); runs++; [...A.dots, ...B.dots].forEach(d => d.classList.remove('hit'));
    const step = now => { const k = calm ? R : Math.min(R, Math.max(0, now - start) / 14 | 0); let p = 0, q = 0; for (let i = 0; i < k; i++) { if (x[i]) { p++; A.dots[i].classList.add('hit'); } if (y[i]) { q++; B.dots[i].classList.add('hit'); } } A.n.textContent = `${p} of ${k}`; B.n.textContent = `${q} of ${k}`; if (k < R) { timer = requestAnimationFrame(step); return; } out.textContent = `Group ${runs}: ${p} against ${q}. In the pooled studies it was ${a}% against ${c}%. The gap changes with each group, and the dots cannot tell you which plaques caused a stroke.`; go.textContent = 'Draw another 100'; }; timer = requestAnimationFrame(step); } });
  return el('div', { className: 'film' }, el('h3', { textContent: 'How much can chance change the picture?' }), el('div', { className: 'dots', 'data-img': 'sim' }, A.box, B.box), out, el('div', {}, go));
}
const S = (w, h, body, label) => { const d = el('div', { style: 'padding:6px' }); d.innerHTML = `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg>`; return d; };
function sides() {
  let b = '', y = 58; const X = v => 20 + v / 40 * 520;
  for (const [t, a, c] of SIDES) { b += `<text x="20" y="${y}" fill="#f0f0f1" font-size="17" font-weight="600">${t}</text><rect x="20" y="${y + 10}" width="${X(a) - 20}" height="24" rx="3" fill="#5fd6a6"/><text x="${X(a) + 8}" y="${y + 28}" fill="#f0f0f1" font-size="17">${a}%</text><rect x="20" y="${y + 38}" width="${X(c) - 20}" height="24" rx="3" fill="#8b8b92"/><text x="${X(c) + 8}" y="${y + 56}" fill="#f0f0f1" font-size="17">${c}%</text>`; y += 98; }
  return el('div', {}, el('h3', { textContent: 'High-risk plaque without tight stenosis, in stroke with no clear source' }), el('div', { className: 'key', style: 'padding-top:8px;font-size:15px' }, el('span', {}, el('i', { style: '--c:#5fd6a6' }), 'Side of the stroke'), el('span', {}, el('i', { style: '--c:#8b8b92' }), 'Other side')), S(600, 330, `<g transform="translate(0,-28)">${b}</g>`, SIDES.map(([t, a, c]) => `${t}: ${a}% on the stroke side, ${c}% on the other side`).join('. ')));
}

/* ---------- lab ---------- */
let s = { ...PRESETS[2].s }, preset = 2, level = Y0, brainKind = null, later;
const OPT = { kind: [['none', 'Healthy'], ['plaque', 'Plaque'], ['web', 'Web']], core: [[0, 'None'], [1, 'Small'], [2, 'Large']], cap: [[0, 'Thick'], [1, 'Thin'], [2, 'Torn']], bleed: [[false, 'No'], [true, 'Yes']], ulcer: [[false, 'No'], [true, 'Yes']], calc: [[0, 'None'], [1, 'Spots'], [2, 'Outer rim']], clot: [[0, 'None'], [1, 'On the wall'], [2, 'Floating']], backup: [[true, 'Good'], [false, 'Poor']], bp: [[95, 'Normal'], [65, 'Low']] };
const NAMES = { kind: 'Wall', core: 'Fatty core', cap: 'Cap over the core', bleed: 'Bleeding inside', ulcer: 'Ulcer', calc: 'Calcium', clot: 'Clot', backup: 'Help from other arteries', bp: 'Blood pressure' };
function labControls() {
  const off = s.kind !== 'plaque', set = (k, v) => { const top = k === 'kind'; if (k !== 'cap' && !(k === 'core' ? v || s.bleed : k === 'bleed' ? v || s.core : true)) s = { ...s, cap: 0 }; s = { ...(top ? { ...HEALTHY, backup: s.backup, bp: s.bp, narrow: v === 'plaque' ? 30 : 0, clot: v === 'none' ? 0 : s.clot } : s), [k]: v }; preset = -1; brainKind = null; if (top || k === 'clot') level = levelFor(s); labShow(); };
  const pick = (k, dis) => el('fieldset', { className: 'ctl', disabled: !!dis }, el('legend', { textContent: NAMES[k] }), seg(NAMES[k], OPT[k], s[k], v => set(k, v)));
  const slide = (k, name, max, step, unit) => { const o = el('output', { textContent: s[k] + unit }), i = el('input', { type: 'range', min: 0, max, step, value: s[k], 'aria-label': name, oninput: () => { s = { ...s, [k]: +i.value }; o.textContent = i.value + unit; preset = -1; brainKind = null; cancelAnimationFrame(later); later = requestAnimationFrame(() => labShow(true)); } }); return el('fieldset', { className: 'ctl', disabled: off }, el('legend', {}, name, o), i); };
  $('ctls').replaceChildren(pick('kind'), pick('clot', s.kind === 'none'), slide('narrow', 'Narrowing of the channel', 90, 5, '%'), slide('out', 'Outward growth', 4, .5, ' mm'), pick('bleed', off), pick('core', off), pick('cap', off || !s.core && !s.bleed), pick('ulcer', off), pick('calc', off), pick('backup'), pick('bp'));
}
let shotTimer; const labShots = () => $('shots').replaceChildren(shots(s, level));
function labShow(drag) {
  wall.set(s, drag); wall.level(level); $('level').value = level; clearTimeout(shotTimer); drag ? shotTimer = setTimeout(labShots, 120) : labShots(); if (!drag) labControls();
  [...$('presets').children].forEach((b, i) => b.setAttribute('aria-pressed', i === preset)); $('pnote').textContent = preset < 0 ? `Your own artery: narrowing ${narrowing(s)}%, plaque thickness ${thickness(s).toFixed(1)} mm.` : `${PRESETS[preset].note} Plaque thickness: ${thickness(s).toFixed(1)} mm.`; if (s.clot && s.kind === 'plaque') $('pnote').textContent += ' The clot is not counted in the narrowing.';
  routes();
}
function routes() {
  const src = sources(s), shed = canShed(s), f = flow(s), W = ['Enough', 'Reserve in use', 'Too low'][f.state];
  const a = el('div', { className: 'route' }, el('h3', {}, 'Route 1: a clot leaves the wall', el('span', { className: shed ? 'hot' : src.length ? '' : 'cool', textContent: shed ? 'Open' : src.length ? 'At risk' : 'No source seen' })), src.length ? el('ul', {}, src.map(x => el('li', { textContent: x[1] }))) : el('p', { textContent: s.kind === 'plaque' ? 'The surface is whole and there is no soft core or bleeding. That lowers the risk, but not to zero.' : 'The wall is healthy.' }), el('div', { className: 'btns' }, el('button', { type: 'button', textContent: 'Let a piece break off', disabled: !shed, onclick: e => { if (wall.busy()) return; e.target.disabled = true; if (small()) stage.scrollIntoView({ block: 'start' }); wall.shed(() => { brainKind = 'Lscatter'; routes(); }); } })), brainKind ? el('div', { className: 'viewer', style: 'margin-top:12px;position:static' }, brain('Lscatter', 'Where clots can land', 'Real DWI of another person with scattered infarcts. The state of that person’s carotid is not known.')) : null);
  const b = s.kind === 'web' || s.clot === 2 ? el('div', { className: 'route' }, el('h3', {}, 'Route 2: too little flow', el('span', { textContent: 'Not worked out' })), el('p', { textContent: `The model works out flow for a plaque only. It cannot do it for a ${s.kind === 'web' ? 'web' : 'floating clot'}.` })) : el('div', { className: 'route' }, el('h3', {}, 'Route 2: too little flow', el('span', { className: ['cool', '', 'hot'][f.state], textContent: W })), el('p', { textContent: `In this model, the pressure past the narrowing is ${f.pressure} mmHg and the brain gets ${f.brain}% of the flow it wants.${s.clot ? ' The clot is not counted.' : ''} These are teaching numbers, not measurements.` }), el('div', { className: 'gauge', role: 'img', 'aria-label': `${f.pressure} of 100 mmHg. The limit is near 50.` }, el('i', { style: `width:${f.pressure}%` }), el('u', { style: 'left:50%' })), el('p', { className: 'small', textContent: f.state === 2 ? 'The brain arteries are as wide as they can get. The border zones suffer first.' : f.state === 1 ? 'The brain arteries have widened to keep flow up. A further drop in pressure could tip it over.' : 'The brain arteries can still adjust. The line marks the limit, near 50 mmHg.' }), f.state === 2 ? el('div', { className: 'viewer', style: 'margin-top:12px;position:static' }, brain('Lborder', 'Border-zone pattern', 'Real DWI of another person. The state of that person’s carotid is not known.')) : null);
  $('routes').replaceChildren(...(f.state === 2 && s.kind === 'plaque' && s.clot !== 2 ? [b, a] : [a, b]));
}
function lab() { ready(); wall.bit(null); $('wallbox').prepend(stage); wall.view('front'); wall.run(true); labShow(); }

/* ---------- real plaques ---------- */
let real = null, pair = ['w_021_right', 'w_025_right'], show = { plaque: false, heat: false, flow: false };
const R = id => REAL.find(r => r.id === id);
function plot() {
  const X = v => 84 + v / 80 * 478, Y = v => 262 - v / 900 * 232; let b = '';
  for (const v of [0, 300, 600, 900]) b += `<line x1="62" x2="566" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="54" y="${Y(v) + 5}" text-anchor="end" font-size="15" fill="var(--dim)">${v}</text>`;
  for (const v of [0, 20, 40, 60, 80]) b += `<text x="${X(v)}" y="284" text-anchor="middle" font-size="15" fill="var(--dim)">${v}%</text>`;
  for (const r of REAL) { const on = pair.includes(r.id); b += `<g data-id="${r.id}" style="cursor:pointer"><circle cx="${X(r.narrow)}" cy="${Y(r.vol)}" r="24" fill="transparent"/><circle cx="${X(r.narrow)}" cy="${Y(r.vol)}" r="15" fill="${on ? 'var(--act)' : 'var(--soft)'}" stroke="var(--act)" stroke-width="2"/><text x="${X(r.narrow)}" y="${Y(r.vol) + 6}" text-anchor="middle" font-size="17" font-weight="700" fill="${on ? 'var(--on)' : 'var(--ink)'}">${r.n}</text></g>`; }
  const d = S(580, 322, b + `<text x="314" y="312" text-anchor="middle" font-size="16" fill="var(--ink)">Narrowing of the channel</text><text x="4" y="14" font-size="16" fill="var(--ink)">Plaque volume, mm³</text>`, 'Plaque volume against narrowing. ' + REAL.map(r => `${r.n}: ${r.narrow}% and ${r.vol} mm³`).join(', '));
  d.onclick = e => { const id = e.target.closest?.('[data-id]')?.dataset.id; if (id && !pair.includes(id)) { pair = [pair[1], id]; realShow(); } }; return d;
}
async function realShow() {
  try { real ||= makeReal($('two')); await real.show(pair, show); $('rwait').hidden = true; $('two').parentElement.dataset.imgText = show.flow ? 'Real arteries, simulated blood flow' : 'Traced from real CT angiograms'; if (M !== 'real') real.run(false); } catch (e) { console.error(e); $('rwait').hidden = false; $('rwait').textContent = 'The models did not load. Check the connection and open this page again.'; }
  const card = (id, side) => { const r = R(id); return el('fieldset', { className: 'ctl' }, el('legend', { textContent: side }), seg(side, REAL.map(q => [q.id, q.n]), id, v => { const i = side === 'On the left' ? 0 : 1; if (pair[1 - i] === v) pair.reverse(); else pair[i] = v; realShow(); }), el('p', {}, `Narrowing ${r.narrow}%. `, show.plaque ? `Plaque ${r.vol} mm³.` : 'Plaque: hidden.')); };
  const [a, b] = pair.map(R), more = a.vol > b.vol ? a : b, tight = a.narrow > b.narrow ? a : b;
  fill($('rpanel'), el('h2', { textContent: 'The channel and the plaque are two different things' }), el('p', { className: 'lead', textContent: 'These are the carotids of real patients, traced from CT angiograms. Look at the channels first. Which artery has more plaque around it?' }),
    el('div', { className: 'btns' }, btn(show.plaque ? 'Hide the plaque' : 'Show the plaque', () => { show.plaque = !show.plaque; realShow(); }, 'go'), el('button', { type: 'button', textContent: 'Color by wall stress', 'aria-pressed': show.heat, onclick: () => { show.heat = !show.heat; realShow(); } }), el('button', { type: 'button', textContent: 'Blood flow', 'aria-pressed': show.flow, onclick: () => { show.flow = !show.flow; realShow(); } })),
    show.flow ? el('div', { className: 'note' }, el('p', {}, el('b', { textContent: 'Simulated blood flow. ' }), 'The arteries are real. The moving blood is our own animation. It speeds up where the channel is narrow, as the same amount of blood has to pass. It is not the authors’ flow study and shows no measured speed.')) : null,
    show.plaque ? el('p', { className: 'tip' }, more === tight ? `${more.n} is narrower and also has more plaque: ${more.vol} against ${(more === a ? b : a).vol} mm³. The two can go together, but they do not have to.` : `${tight.n} is much narrower, yet ${more.n} has ${(more.vol / tight.vol).toFixed(1)} times as much plaque. An angiogram would send you to ${tight.n}.`) : null,
    show.heat ? el('div', { className: 'note' }, el('p', {}, el('b', { textContent: 'Wall stress. ' }), 'This is how hard the blood rubs on the wall as the heart pumps. The dataset’s authors worked it out by computer. Red is high and blue is low, and gray was not simulated. It is highest in a tight channel. Plaque tends to start where it is low.')) : null,
    el('div', { className: 'ctls two2' }, card(pair[0], 'On the left'), card(pair[1], 'On the right')), el('h3', { textContent: 'All six', style: 'font-size:19px;margin:18px 0 4px' }), plot(), el('p', { className: 'small', textContent: 'Press a letter to bring that artery in. We measured the narrowing from the models: the widest ball that fits through the tightest point, against the artery above it. This follows the idea of the NASCET method, but NASCET was measured on angiograms, so the numbers can differ. The symptoms of these patients are not in the dataset. Plaque on CT does not say what is inside it.' }));
}

/* ---------- evidence ---------- */
let forest = 'stroke';
function forestChart() {
  const f = FOREST[forest], thin = innerWidth < 600, H = thin ? 50 : 34, top = thin ? 26 : 34, w = thin ? 380 : 760, X = v => (thin ? 4 : 300) + (Math.log(Math.max(.33, Math.min(50, v))) - Math.log(.33)) / (Math.log(50) - Math.log(.33)) * (thin ? 330 : 400), h = top + f.rows.length * H + 44; let b = '';
  for (const v of [.5, 1, 2, 5, 10, 20, 50]) b += `<line x1="${X(v)}" x2="${X(v)}" y1="${top - 8}" y2="${h - 38}" stroke="${v === 1 ? 'var(--ink)' : 'var(--line)'}" ${v === 1 ? 'stroke-width="1.5"' : ''}/><text x="${X(v)}" y="${h - 20}" text-anchor="middle" font-size="15" fill="var(--dim)">${v}</text>`;
  f.rows.forEach(([t, st, m, lo, hi], i) => { const y = top + i * H + (thin ? 20 : 12), sure = lo > 1 || hi < 1, c = sure ? 'var(--act)' : 'var(--dim)'; b += (thin ? `<text x="0" y="${y - 15}" stroke="var(--bg)" stroke-width="5" paint-order="stroke" font-size="15" font-weight="600" fill="var(--ink)">${t} <tspan font-size="13" font-weight="400" fill="var(--dim)">${st}</tspan></text>` : `<text x="0" y="${y + 1}" font-size="16" font-weight="600" fill="var(--ink)">${t}</text><text x="0" y="${y + 16}" font-size="13" fill="var(--dim)">${st}</text>`) + `<line x1="${X(lo)}" x2="${X(hi)}" y1="${y}" y2="${y}" stroke="${c}" stroke-width="3"/><circle cx="${X(m)}" cy="${y}" r="7" fill="${sure ? c : 'var(--bg)'}" stroke="${c}" stroke-width="2.5"/><text x="${w}" y="${y + 5}" text-anchor="end" font-size="15" fill="var(--ink)">${m < 10 ? (+m.toFixed(1)) : m}</text>`; });
  return S(w, h, b, f.rows.map(r => `${r[0]}, ${r[1]}: ${r[2]}, 95% interval ${r[3]} to ${r[4]}`).join('. '));
}
function yearly() {
  const X = v => v / 32 * 330; let b = '', y = 22;
  for (const [t, a, c] of YEARLY) { b += `<text x="0" y="${y}" font-size="17" font-weight="600" fill="var(--ink)">${t}</text><rect x="0" y="${y + 9}" width="${X(a)}" height="22" rx="3" fill="light-dark(#b3202c,#ff949b)"/><text x="${X(a) + 8}" y="${y + 26}" font-size="16" fill="var(--ink)">${a.toFixed(1)}%</text><rect x="0" y="${y + 35}" width="${X(c)}" height="22" rx="3" fill="var(--dim)"/><text x="${X(c) + 8}" y="${y + 52}" font-size="16" fill="var(--ink)">${c.toFixed(1)}%</text>`; y += 92; }
  return S(400, 280, b, YEARLY.map(r => `${r[0]} stenosis: ${r[1]}% a year with bleeding, ${r[2]}% without`).join('. '));
}
const tag = g => el('span', { className: 'tag' + (g ? '' : ' d') }, el('i', { 'aria-hidden': true }, [1, 2, 3].map(k => el('u', { className: k <= g ? 'y' : '' }))), GRADES[g]);
function evidence() {
  const chart = el('div'), txt = el('p', { className: 'small' }), go = v => { forest = v; chart.replaceChildren(forestChart()); txt.textContent = `${FOREST[v].x}. The bar is the 95% interval. A hollow dot means that chance alone could explain the result.` + (v !== 'once' ? ` ${FOREST[v].more} Studies differ in who took part, so compare the rows with care. Gupta and Schindler pooled four of the same studies, so they do not count as separate proof.` : ` ${FOREST[v].more} These studies cannot tell which came first.`); }; go(forest);
  $('evbox').replaceChildren(el('div', { className: 'evtop' }, el('section', {}, el('h2', { textContent: 'How strongly each feature is linked to stroke' }), seg('Kind of study', [['stroke', 'Later stroke'], ['tia', 'Stroke or TIA'], ['once', 'One look']], forest, go), el('div', { style: 'margin-top:10px' }, chart), txt),
    el('section', {}, el('h2', { textContent: 'Bleeding matters at every degree of stenosis' }), el('p', { textContent: 'Stroke on the same side per year, in people who already had symptoms.' }), el('div', { className: 'key', style: 'color:inherit;padding:8px 0;font-size:15px' }, el('span', {}, el('i', { style: '--c:light-dark(#b3202c,#ff949b)' }), 'Bleeding in the plaque'), el('span', {}, el('i', { style: '--c:var(--dim)' }), 'No bleeding')), yearly(), el('p', { textContent: 'In this pooled study, people with under 50% stenosis and bleeding did worse than people with 70 to 99% stenosis and no bleeding. Two of the groups without bleeding, under 50% and 70 to 99%, had only one stroke each, so their rates are rough. PARISK later found a smaller effect.' }), refs(['schindler', 'parisk']))),
    el('h2', { textContent: 'How strong is the evidence?', style: 'margin-top:36px' }), el('p', { className: 'lead', textContent: 'The grades are our own reading. They describe how well a link with stroke is supported. They do not say how dangerous a feature is, and the links come from watching people, not from testing a treatment.' }), el('div', { className: 'tip' }, el('p', {}, el('b', { textContent: 'What these features do not show. ' }), 'In a plaque with under 50% stenosis, a high-risk feature is not in itself a reason for surgery or a stent. The 2021 US stroke prevention guideline advises against both below 50% after a recent stroke or TIA. It also says more research is needed on how best to treat such plaques when they have high-risk features. When three trials of surgery in people with symptoms were pooled, surgery raised the risk of stroke below 30% stenosis and made no clear difference from 30 to 49%. The trials grouped people by stenosis and not by what was in the plaque. A web and a floating clot are separate questions.'), refs(['aha21', 'cetc', 'nascet98'])),
    el('div', { className: 'ev' }, EVIDENCE.map(e => el('article', {}, el('div', {}, el('h3', { textContent: e.t }), el('div', { style: 'margin-top:6px' }, tag(e.g))), el('div', {}, el('p', { textContent: e.a }), el('p', { style: 'margin-top:6px' }, el('b', { textContent: 'But: ' }), e.b), refs(e.ref))))));
}

/* ---------- practice ---------- */
let C = 0, ans = [];
function strip() { $('strip').replaceChildren(...CASES.map((c, i) => el('button', { type: 'button', 'aria-pressed': i === C, 'aria-label': `Case ${i + 1}${done[c.id] != null ? `, best score ${done[c.id]} of ${c.qs.length}` : ''}`, onclick: () => open(i) }, String(i + 1), done[c.id] != null ? el('small', { textContent: `${done[c.id]}/${c.qs.length}` }) : null))); }
function open(i, stay) {
  C = i; ans = []; const c = CASES[i]; stopFilm(); ready().run(false); strip();
  $('pview').replaceChildren(...(c.pics ? [el('div', { className: 'pics' + (c.pics.length < 2 ? ' wide' : ''), 'data-img': 'real' }, c.pics.map((p, k) => el('figure', {}, el('img', { src: pic(p), alt: `Picture ${k + 1} of this case`, onload: e => e.target.closest('figure').classList.toggle('strip', e.target.naturalWidth > 2.5 * e.target.naturalHeight) }), c.pics.length > 1 ? el('figcaption', { textContent: `Picture ${k + 1}` }) : null)))] : [el('div', { className: 'pair' }, el('div', {}, shots(c.wall, levelFor(c.wall), true)), brain(c.dwi, 'Brain MRI (DWI)')), el('div', { id: 'cut' })]));
  ask(); if (!stay) scrollTo({ top: 0 });
}
function ask() {
  const c = CASES[C], n = c.qs.length, end = ans.length === n, score = ans.filter(Boolean).length;
  fill($('ppanel'), el('div', { className: 'story' }, el('p', { className: 'small', textContent: `Case ${C + 1} of ${CASES.length}. ${c.pics ? 'Published pictures of a real patient.' : 'The person and the artery are invented. The brain scan is real and comes from someone else.'}` }), el('h2', { textContent: c.t }), el('p', { textContent: c.s })), ...c.qs.slice(0, ans.length + 1).map((q, k) => quest(q, k)),
    end ? el('div', { className: 'total', id: 'total', role: 'status' }, el('p', { className: 'score' }, `${score} of ${n}`), window.Neurountangled?.graded?.({ id: c.id, ...DEBRIEFS[c.id] }, c.qs.map((q, k) => [q.q, q.o[picked[k]][0], q.o.find(o => o[1])[0]]), 'Nothing. You answered every question correctly.'), refs(c.ref), c.pics ? el('p', { className: 'small', textContent: `Picture: ${CREDIT[c.src]}. Full credit is at the bottom of the page.` }) : null, el('div', { className: 'btns' }, C + 1 < CASES.length ? btn('Next case', () => open(C + 1), 'go') : btn('Back to the first case', () => open(0), 'go'), btn('Try again', () => open(C)), c.wall ? btn('Open this artery in the lab', () => { s = { ...c.wall }; preset = -1; brainKind = null; level = levelFor(s); mode('lab'); }) : null)) : null);
}
const picked = {};
function quest(q, k) {
  const box = el('div', { className: 'col' }), old = k < ans.length; if (!old) delete picked[k];
  box.append(...q.o.map(([t, ok], i) => { const b = el('button', { type: 'button', onclick: () => { picked[k] = i; ans.push(ok); if (ans.length === CASES[C].qs.length) finish(); ask(); const next = $('ppanel').querySelectorAll('.q')[k]; next?.querySelector('.why2')?.focus({ preventScroll: true }); } }, t); if (old) { b.disabled = true; if (ok) { b.className = 'right'; b.append(el('small', { textContent: 'Correct' })); } else if (picked[k] === i) { b.className = 'wrong'; b.append(el('small', { textContent: 'Your answer' })); } } return b; }));
  return el('div', { className: 'q' }, el('h3', { textContent: q.q }), box, old ? el('p', { className: 'why2', tabIndex: -1, textContent: q.why }) : null);
}
function finish() {
  const c = CASES[C], n = ans.filter(Boolean).length; done[c.id] = Math.max(done[c.id] ?? 0, n); try { localStorage.setItem(KEY, JSON.stringify(done)); } catch { /* private window */ } window.Neurountangled?.done(c.id, n / c.qs.length); strip();
  if (c.wall) { $('cut').replaceChildren(el('h3', { textContent: 'The artery, cut open', style: 'margin-bottom:6px' }), stage, key()); wall.set(c.wall); wall.level(null); wall.view('front'); wall.run(true); }
  if (c.film) $('pview').append(films([c.film]));
}

/* ---------- tabs ---------- */
const MODES = ['learn', 'lab', 'real', 'evidence', 'cases']; let M = null;
function mode(m, stay) {
  if (!MODES.includes(m)) m = 'learn'; M = m; stopFilm(); wall?.run(false); real?.run(false); if (m !== 'lab' && $('whole').getAttribute('aria-pressed') === 'true') $('whole').click(); for (const b of $('mode').children) b.setAttribute('aria-pressed', b.dataset.v === m); for (const v of MODES) $('v-' + v).classList.toggle('on', v === m);
  ({ learn: () => lesson(L), lab, real: realShow, evidence, cases: () => open(C, true) })[m](); if (!stay) { try { history.replaceState(null, '', m === 'learn' ? location.pathname + location.search : '#' + m); } catch { /* opened from a file */ } scrollTo({ top: 0 }); }
}
$('mode').onclick = e => { const v = e.target.dataset.v; if (v) mode(v); };
$('presets').append(...PRESETS.map((p, i) => el('button', { type: 'button', textContent: p.name, onclick: () => { preset = i; s = { ...p.s }; level = levelFor(s); brainKind = null; labShow(); } })));
$('level').oninput = e => { level = +e.target.value; wall.level(level); clearTimeout(shotTimer); shotTimer = setTimeout(labShots, 60); };
$('whole').onclick = e => { const v = e.target.getAttribute('aria-pressed') !== 'true'; e.target.setAttribute('aria-pressed', v); e.target.textContent = v ? 'Cut it open' : 'Close the wall'; wall.whole(v); };
$('front').onclick = () => wall.view('front'); addEventListener('resize', () => { if (M === 'real') real?.render(); });
$('src').append(...Object.values(REFS).map(r => el('li', {}, r[1] + '. ', el('a', { href: 'https://doi.org/' + r[2], textContent: 'doi:' + r[2] }))));
mode(location.hash.slice(1), true);
window.beyondStenosis = { set: v => { s = { ...s, ...v }; preset = -1; labShow(); }, wall: () => wall, real: () => real, mode, open };
