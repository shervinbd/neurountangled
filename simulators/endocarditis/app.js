import { CASES, VERDICTS } from './cases.js?v=20261227refs3';
import { LESSONS } from './lessons.js?v=20261227refs3';
import { CREDITS, REFS } from './sources.js?v=20261227refs3';
import { CLIPS, IMGS } from './media.js?v=20261227refs3';
import { DEBRIEFS } from './debriefs.js?v=20261227refs3';
import { drawHeart, loadHeart, HEART } from './heart.js?v=20261227refs3';
import { drawScope, drawBrain, drawAngio, drawWall, loadBrain, lesions, stage, BRAIN, ANGIO, WALL, COURSES } from './draw.js?v=20261227refs3';
import { MAX, FULL, total, testPoints, verdictPoints, lean, says, DUKE, duke, blocked } from './logic.js?v=20261227refs3';
const $ = i => document.getElementById(i), KEY = 'endocarditis-scores', SEEN = 'endocarditis-lessons', PER = 48;
const el = (t, p = {}, ...k) => { const e = document.createElement(t); for (const [a, v] of Object.entries(p)) a in e && a !== 'list' ? e[a] = v : e.setAttribute(a, v); e.append(...k.flat().filter(x => x != null)); return e; };
const btn = (t, f, cls = '') => el('button', { type: 'button', textContent: t, onclick: f, className: cls });
const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, phone = () => innerWidth < 900;
const link = (u, t) => el('a', { href: u, textContent: t, target: '_blank', rel: 'noopener' });
const owner = n => Object.values(CREDITS).find(c => c[5].includes(n));
let done = get(KEY, {}), seen = get(SEEN, {});
const S = { mode: 'learn', lesson: 0, view: 0, c: null, r: {}, art: true };

/* ---------- pictures and clips ---------- */
const credit = names => el('p', { className: 'credit' }, 'Source: ', [...new Set(names.map(owner))].flatMap((c, i) => [i ? ' ' : null, `${c[0]}${c[0].endsWith('.') ? '' : '.'} ${c[2]}. `, link(`https://doi.org/${c[3]}`, 'Article'), ', ', link(c[4][1], c[4][0]), '.']), ' Cropped and resized.');
const ALT = l => `Real picture: ${l}`;
function still(names, label) {
  return el('div', { className: 'stills n' + names.length, 'data-img': 'real', 'data-img-text': 'Real picture' }, names.map((n, i) => { const [w, h] = IMGS[n], b = el('button', { type: 'button', className: 'pic', 'aria-label': `Enlarge picture ${names.length > 1 ? i + 1 : ''}`.trim(), style: `aspect-ratio:${w}/${h};max-width:min(100%,calc(62vh*${(w / h).toFixed(3)}),${Math.round(w * 2.4)}px)` }, el('img', { src: `img/${n}.webp`, width: w, height: h, alt: ALT(label), decoding: 'async' })); b.onclick = () => zoom(n, label); return b; }));
}
function zoom(n, label) {
  const [w, h] = IMGS[n], d = el('dialog', { className: 'zoom', 'aria-label': label }, el('img', { src: `img/${n}.webp`, alt: ALT(label), style: `width:min(96vw,calc(88vh*${(w / h).toFixed(3)}))` }), btn('Close', () => d.close(), 'go'));
  d.onclick = e => { if (e.target === d) d.close(); }; d.onclose = () => d.remove(); document.body.append(d); d.showModal();
}
const sheets = {}, sheet = (n, i) => sheets[`${n}-${i}`] ||= fetch(`clips/${n}-${i}.webp`).then(r => { if (!r.ok) throw Error(r.status); return r.blob(); }).then(b => createImageBitmap(b)).catch(e => { delete sheets[`${n}-${i}`]; throw e; });
const pair = (real, art) => el('div', { className: 'pair' + (art ? '' : ' one') }, el('div', {}, real), art ? el('div', {}, art) : null);
function clip(name, { stack, art, label } = {}) {
  const [w, h, n, fps] = CLIPS[name], cv = el('canvas', { width: w, height: h, role: 'img', 'aria-label': `${stack ? 'Real MRI slices' : 'Real echo clip'}: ${label}` }), g = cv.getContext('2d');
  const wait = el('p', { className: 'wait', role: 'status', textContent: stack ? 'Loading the scan' : 'Loading the clip' }), box = el('div', { className: 'screen', 'data-img': 'real', 'data-img-text': stack ? 'Real scan' : 'Real clip', style: `max-width:min(100%,calc(62vh*${(w / h).toFixed(3)}))` }, cv, wait);
  let on = !calm && !stack, half = false, at = stack ? n >> 1 : 0, last = 0, im = [];
  const go = btn('', () => { on = !on; tell(); if (on) run(); }), tell = () => { go.textContent = on ? 'Pause' : 'Play'; }, pos = el('input', { type: 'range', min: 0, max: n - 1, value: at, 'aria-label': stack ? 'Slice, bottom to top' : 'Frame of the clip' }), pace = btn('Slow', () => { half = !half; pace.setAttribute('aria-pressed', half); }); pace.setAttribute('aria-pressed', false); tell();
  const show = () => { const i = at | 0, s = im[i / PER | 0], k = i % PER; if (s) g.drawImage(s, k % 6 * w, (k / 6 | 0) * h, w, h, 0, 0, w, h); pos.value = i; };
  const step = t => { if (!cv.isConnected || !on) return; at = (at + Math.min(t - last, 200) / 1000 * fps * (half ? .4 : 1)) % n; last = t; show(); requestAnimationFrame(step); }, run = () => { last = performance.now(); requestAnimationFrame(step); };
  pos.oninput = () => { on = false; tell(); at = +pos.value; show(); };
  if (stack) cv.addEventListener('wheel', e => { e.preventDefault(); at = Math.max(0, Math.min(n - 1, at - Math.sign(e.deltaY))); show(); }, { passive: false });
  Promise.all(Array.from({ length: Math.ceil(n / PER) }, (_, i) => sheet(name, i))).then(a => { im = a; wait.remove(); show(); if (on) run(); }).catch(() => { wait.textContent = 'This did not load. Check the connection and open the page again.'; });
  const kind = art && art.split('-')[1], pic = art && S.art ? moving(HEART, (c, t) => drawHeart(c, t, { kind, size: kind === 'infected' ? 15 : 9, damage: kind === 'infected' ? .8 : 0, emboli: shed(t, 3.4) }), `Drawing of a beating left heart with ${kind === 'infected' ? 'a shaggy infected mass on the mitral valve and a leak' : 'smooth sterile masses along the closing line of the mitral valve'}`) : null;
  return [pair(box, pic), el('div', { className: 'play' }, stack ? null : go, pos, stack ? null : pace, art ? btn(S.art ? 'Hide drawing' : 'Show drawing', () => { S.art = !S.art; viewer(); }) : null), pic ? el('p', { className: 'cap art' }, el('b', { textContent: 'Drawing: ' }), kind === 'infected' ? 'a loose, shaggy mass swings with the leaflet, and a hole lets blood leak back (blue). Pieces break off and leave through the aorta.' : 'smooth masses sit on both leaflets near the line where they close. The leaflets themselves are intact. Pieces still break off.') : null];
}
/* emboli at steady intervals, as [start, seed] */
const shed = (t, every, n = Infinity) => { const k = Math.floor(t / every), L = []; for (let i = Math.max(0, k - 1); i <= k; i++) if (i < n) L.push([i * every + .3, i * 13 + 3]); return L; };
/* one canvas that keeps drawing while it is on the page */
let clock = 0, prev = 0, paused = calm, ready = 0; loadHeart().then(() => { ready = 1; }).catch(() => { /* the valves and blood still show */ }); const live = new Set();
const tick = n => { requestAnimationFrame(tick); const dt = Math.min(100, n - prev) / 1000; prev = n; if (!paused) clock += dt; for (const f of live) f(); };
function moving([w, h], draw, label, text = 'Drawing') {
  const cv = el('canvas', { role: 'img', 'aria-label': label, style: `aspect-ratio:${w}/${h}` }); let was = false, stamp = '';
  const f = () => { if (!cv.isConnected) { if (was) live.delete(f); return; } was = true; const s = `${paused ? 0 : clock}|${cv.clientWidth}|${cv.dataset.v || ''}|${ready}`; if (s === stamp) return; stamp = s; draw(cv, clock); };
  live.add(f); document.fonts?.ready.then(() => { stamp = ''; }); return el('div', { className: 'screen', 'data-img': 'sim', 'data-img-text': text, style: `max-width:min(100%,calc(66vh*${(w / h).toFixed(3)}))` }, cv);
}
const pauseBtn = () => { const b = btn(paused ? 'Play' : 'Pause', () => { paused = !paused; b.textContent = paused ? 'Play' : 'Pause'; }); return b; };
const segs = (list, now, f, label) => { const s = el('div', { className: 'seg', role: 'group', 'aria-label': label }, list.map(([v, t]) => el('button', { type: 'button', textContent: t, 'aria-pressed': v === now, onclick: e => { for (const b of s.children) b.setAttribute('aria-pressed', b === e.target); f(v); } }))); return s; };

/* ---------- the models ---------- */
const M = { kind: 'infected', way: '', day: 0, scan: 'dwi', rx: true, run: false };
function lab() {
  const size = () => M.kind === 'infected' ? 15 : M.rx && M.way !== 'again' ? 9.5 - 6 * Math.max(0, M.day - 7) / 21 : 9.5, hurt = () => M.kind === 'infected' ? Math.min(1, M.day / 10) : 0, rate = () => M.rx ? 2.4 + M.day * (M.kind === 'infected' ? .7 : .35) : 2.6;
  let beatAt = 0, E = []; const heart = moving(HEART, (c, t) => { if (t - beatAt > rate() && (M.kind === 'infected' ? !M.rx || M.day < 14 : !M.rx || M.day < 24 || M.way === 'again')) { beatAt = t; E = [...E.slice(-2), [t, (t * 10) | 0]]; } drawHeart(c, t, { kind: M.kind, size: size(), damage: hurt(), emboli: E }); }, 'Drawing of a beating left heart with a growth on the mitral valve');
  const scope = el('canvas', { role: 'img', 'aria-label': 'What the growth is made of', style: 'aspect-ratio:1' }), scopeSay = el('span'), brainBox = el('div', { className: 'brain' }), say = el('p', { className: 'cap art', role: 'status' }), dayOut = el('b'), pos = el('input', { type: 'range', min: 0, max: 28, step: 1, 'aria-label': 'Day after the diagnosis' }), rx = el('input', { type: 'checkbox' }), rxSay = el('span');
  const run = btn('Play 4 weeks', () => { M.run = !M.run; if (M.run && M.day >= 28) M.day = 0; at = performance.now(); show(); if (M.run) requestAnimationFrame(go); }); let at = 0;
  const go = n => { if (!M.run || !run.isConnected) { M.run = false; return; } if (n - at > 520) { at = n; M.day++; if (M.day >= 28) { M.day = 28; M.run = false; } show(); } requestAnimationFrame(go); };
  let cv, shape = ''; const ways = el('select', { 'aria-label': 'Course' }), waySay = el('p', { className: 'cap art' }); ways.onchange = () => { M.way = ways.value; M.run = false; M.day = 0; show(); };
  const fill = () => { ways.replaceChildren(...COURSES[M.kind].map(([v, t]) => el('option', { value: v, textContent: t }))); ways.value = M.way; }; fill();
  const show = () => {
    run.textContent = M.run ? 'Stop' : 'Play 4 weeks'; pos.value = M.day; pos.setAttribute('aria-valuetext', `Day ${M.day}`); dayOut.textContent = `Day ${M.day}`; rx.checked = M.rx; rxSay.textContent = M.kind === 'infected' ? 'Antibiotics from day 0' : 'Cause treated, anticoagulant from day 0';
    waySay.textContent = COURSES[M.kind].find(w => w[0] === M.way)[2];
    if (shape !== M.scan) { shape = M.scan; const a = M.scan === 'angio'; brainBox.replaceChildren(moving(a ? ANGIO : BRAIN, (c, t) => a ? drawAngio(c, { ...M, t }) : drawBrain(c, M.scan, { ...M, t }), a ? 'Drawing of an angiogram' : 'Three slices of a healthy brain with drawn findings', a ? 'Drawing' : 'Real healthy brain, findings drawn')); }
    cv = brainBox.querySelector('canvas'); if (cv) cv.dataset.v = [M.kind, M.way, M.day, M.rx].join(); heart.querySelector('canvas').dataset.v = [M.kind, M.way, M.day, M.rx].join(); drawScope(scope, M.kind, 0);
    scopeSay.textContent = M.kind === 'infected' ? 'Bacteria (blue), white cells (purple) and fibrin' : 'Platelets, fibrin and a few red cells. No bacteria';
    const at = d => M.scan === 'angio' ? [] : lesions(M.kind, M.scan, d, M.rx, M.way), now = at(M.day), n = now.filter(l => !l[8]).length, new_ = now.length - at(0).length, inf = M.kind === 'infected', added = M.day && new_ ? `, ${new_} of them new since day 0` : '', blood = now.some(l => l[8]) ? 'A lobar bleed (dark), and ' : '';
    say.textContent = M.scan === 'dwi' ? `${blood}${n} infarct${n === 1 ? '' : 's'}${added}.` : M.scan === 'swi' ? `${blood}${n} microbleed${n === 1 ? '' : 's'}${added}.${inf ? '' : ' They have been studied little in NBTE.'}`
      : M.way === 'trunk' || M.way === 'one' ? 'The middle cerebral artery is blocked near its start. This picture looks the same in both diseases.' : !inf ? 'One branch is cut off by a clot. No aneurysm is seen.' : M.way === 'bleed' ? 'An aneurysm on a far branch, at the site of the bleed. A small one like this can be missed on CT or MR angiography.' : M.way === 'silent' ? 'No aneurysm is seen. A small one can be missed, above all on CT or MR angiography.' : M.day < 4 ? 'No aneurysm is seen so far. An early scan without one does not rule out a later aneurysm.' : 'A small aneurysm has formed on a far branch. Most people with infective endocarditis are not found to have one.';
  };
  pos.oninput = () => { M.run = false; M.day = +pos.value; show(); }; rx.onchange = () => { M.rx = rx.checked; show(); }; new ResizeObserver(() => scope.isConnected && drawScope(scope, M.kind, 0)).observe(scope);
  const box = el('div', { className: 'lab' }, segs([['infected', 'Infected'], ['sterile', 'Sterile']], M.kind, v => { M.kind = v; M.way = ''; M.run = false; M.day = 0; fill(); show(); }, 'Kind of growth'), el('label', { className: 'way' }, 'Course', ways), waySay,
    el('div', { className: 'labtop' }, el('div', {}, heart), el('div', { className: 'side' }, el('div', { className: 'scope' }, scope), el('p', { className: 'cap art' }, el('b', { textContent: 'Inside the growth: ' }), scopeSay), el('label', { className: 'tick' }, rx, rxSay), el('div', { className: 'play' }, pauseBtn()))),
    segs([['dwi', 'Diffusion'], ['swi', 'Blood-sensitive'], ['angio', 'Angiogram']], M.scan, v => { M.scan = v; show(); }, 'Kind of scan'), brainBox, say, el('div', { className: 'play' }, run, pos, dayOut),
    el('p', { className: 'cap', textContent: 'A teaching model. The brain is a real healthy MRI changed to look like these scans. The heart, arteries, findings and timing are drawn.' }));
  loadBrain().then(show).catch(() => { say.textContent = 'The brain did not load. Check the connection and open this page again.'; }); requestAnimationFrame(show); return box;
}
function brains(scan) {
  const mk = k => { const b = moving(BRAIN, (c, t) => drawBrain(c, scan, { kind: k, day: 12, rx: false, t: 0 }), `Three slices of a brain with drawn ${scan === 'dwi' ? 'infarcts' : 'microbleeds'}, ${k}`, k === 'infected' ? 'Infected. Real healthy brain, findings drawn' : 'Sterile. Real healthy brain, findings drawn'); loadBrain().then(() => { b.querySelector('canvas').dataset.v = 'ready'; }); return el('div', {}, b); };
  return [mk('infected'), mk('sterile')];
}
function wall() {
  let k = 0, on = !calm; const pos = el('input', { type: 'range', min: 0, max: 1000, value: 0, 'aria-label': 'Time after the piece lands' }), a = el('span'), b = el('span'), go = btn('', () => { on = !on; if (on && k >= 1) k = 0; tell(); }), tell = () => { go.textContent = on ? 'Pause' : 'Play'; }; let last = 0;
  const box = moving(WALL, (c, t) => { if (on) { k += Math.max(0, Math.min(.1, t - last)) / 15; if (k >= 1) { k = 1; on = false; tell(); } pos.value = k * 1000; } last = t; drawWall(c, k, t); const x = stage('infected', k), y = stage('sterile', k); if (a.textContent !== x) a.textContent = x; if (b.textContent !== y) b.textContent = y; }, 'Drawing of two small arteries: an infected piece weakens the wall and forms an aneurysm, a sterile piece only blocks flow');
  pos.oninput = () => { on = false; tell(); k = pos.value / 1000; box.querySelector('canvas').dataset.v = k; }; tell();
  return [box, el('div', { className: 'play' }, go, pos), el('p', { className: 'cap art' }, el('b', { textContent: 'Infected: ' }), a), el('p', { className: 'cap art' }, el('b', { textContent: 'Sterile: ' }), b)];
}

/* The Duke checklist. The example is the woman from the first lesson. */
const D = { on: new Set() };
function dukeList() {
  const out = el('p', { className: 'verdict', role: 'status' }), boxes = {}, tell = () => { for (const k of [...D.on]) if (blocked(k, [...D.on])) D.on.delete(k); const [a, b] = duke([...D.on]), no = a === 'Not met'; out.replaceChildren(...!D.on.size ? ['Tick what the person has.'] : [el('b', { textContent: no ? 'Does not currently meet the criteria for possible infective endocarditis' : `${a} infective endocarditis` }), no ? `: ${b}. The paper files this under “rejected”. It does not by itself exclude endocarditis that is early or not fully investigated.` : ` ${b}.`]); for (const [k, x] of Object.entries(boxes)) { x.checked = D.on.has(k); x.disabled = blocked(k, [...D.on]); } }, set = a => { D.on = new Set(a); tell(); };
  const group = (kind, t) => el('fieldset', {}, el('legend', { textContent: t }), DUKE.filter(d => d[1] === kind).map(([k, , a, b]) => { const x = boxes[k] = el('input', { type: 'checkbox', onchange: () => { x.checked ? D.on.add(k) : D.on.delete(k); tell(); } }); return el('label', { className: 'tick' }, x, el('span', {}, el('b', { textContent: a }), el('small', { textContent: b }))); }));
  const box = el('div', { className: 'duke' }, out, el('div', { className: 'play' }, btn('Example: NBTE', () => { set(['image', 'vessel']); why.textContent = 'The 20-year-old with lupus from the first lesson: masses on the valve (major) and infarcts from emboli (minor). Her cultures were negative and she had no fever. The report calls it NBTE.'; }), btn('Clear', () => { set([]); why.textContent = ''; })), el('p', { className: 'cap art' }), group('path', 'Proof in tissue'), group('major', 'Major criteria'), group('minor', 'Minor criteria'), group('else', 'Against'),
    el('p', { className: 'cap', textContent: 'Definite: proof in tissue, 2 major, 1 major with 3 minor, or 5 minor. Possible: 1 major with 1 minor, or 3 minor. A line turns gray when it cannot count beside another one that is ticked. The paper also files a case as rejected when it clears with less than 4 days of antibiotics, or when surgery or autopsy after less than 4 days shows no endocarditis. For learning only, and shortened from the paper.' })), why = box.querySelector('.cap.art'); tell(); return [box];
}
/* Each dot is one person in the trial. */
const TRIALS = [['EASE', 'Hospital death or an embolus within 6 weeks', [['Surgery within 48 hours', 1, 37], ['Usual care', 9, 39]], 'Hazard ratio 0.10 (95% interval 0.01 to 0.82). The gap came from emboli, 0 against 8. One person died in the hospital in each group.'], ['TRAPS', 'A clot during follow-up', [['Rivaroxaban', 7, 59], ['Warfarin', 0, 61]], 'Four of the seven clots were ischemic strokes and three were heart attacks. One more person had a clot in the leg veins after stopping rivaroxaban.'], ['ASTRO-APS', 'A stroke within 12 months', [['Apixaban', 6, 23], ['Warfarin', 0, 25]], 'All clots in this trial were strokes.']];
const trials = () => [el('div', { className: 'trials' }, TRIALS.map(([t, what, arms, more]) => el('section', {}, el('h3', { textContent: t }), el('p', { textContent: what }), arms.map(([a, x, n]) => el('div', { className: 'arm' }, el('p', {}, el('b', { textContent: a }), ` ${x} of ${n} (${Math.round(x / n * 100)}%)`), el('div', { className: 'dotsrow', 'aria-hidden': 'true' }, Array.from({ length: n }, (_, i) => el('i', { className: i < x ? 'hit' : '' }))))), el('p', { className: 'cap', textContent: more }))), el('p', { className: 'cap', textContent: 'Each dot is one person. A filled dot is a person with the event.' }))];

/* ---------- viewer ---------- */
const tabs = (list, i, f) => list.length > 1 ? el('div', { className: 'seg views', role: 'group', 'aria-label': 'Choose a view' }, list.map((t, k) => el('button', { type: 'button', textContent: t, 'aria-pressed': k === i, onclick: () => f(k) }))) : null;
const views = () => { const c = S.c, L = [...c.views]; for (const i of S.r.got || []) L.push(...c.tests[i].view || []); if (S.r.guide) L.push(...c.after || []); return L; };
function body([label, kind, names, , art]) {
  if (kind === 'lab') return [lab()]; if (kind === 'wall') return wall(); if (kind === 'duke') return dukeList(); if (kind === 'trials') return trials(); if (kind === 'brain') return brains(names);
  if (kind === 'img') return [still(names, label), credit(names)];
  return [...clip(names, { stack: kind === 'stack', art, label }), credit([names])];
}
function viewer() {
  const learn = S.mode === 'learn', L = learn ? LESSONS[S.lesson].view : views(); S.view = Math.min(S.view, L.length - 1); const v = L[S.view], note = learn ? v[3] : S.view < S.c.views.length ? S.c.note : null;
  $('view').replaceChildren(...[tabs(L.map(x => x[0]), S.view, i => { S.view = i; viewer(); }), ...body(v), note ? el('p', { className: 'note', textContent: note }) : null].filter(Boolean));
}

/* ---------- lessons ---------- */
const refs = r => r?.length ? el('p', { className: 'small' }, 'Sources: ', r.flatMap((i, k) => [k ? '; ' : null, link(`https://doi.org/${REFS[i][2]}`, REFS[i][0])]), '.') : null;
const grid = t => el('div', { className: 'wide' }, el('table', { className: 'c' + t[0].length }, el('thead', {}, el('tr', {}, t[0].map(x => el('th', { scope: 'col', textContent: x })))), el('tbody', {}, t.slice(1).map(r => el('tr', {}, r.map((x, i) => el(i ? 'td' : 'th', i ? { textContent: x, 'data-t': t[0][i] } : { textContent: x, scope: 'row' })))))));
function lesson(i) {
  const l = LESSONS[i]; M.run = false; Object.assign(S, { lesson: i, view: 0 }); seen[i] = 1; save(SEEN, seen);
  $('panel').replaceChildren(el('div', { className: 'lesson' }, ...[el('p', { className: 'small', style: 'margin:0', textContent: `Lesson ${i + 1} of ${LESSONS.length}` }), el('h2', { textContent: l.t }), ...l.p.map(t => el('p', { textContent: t })), l.list ? el('ul', { className: 'dots' }, l.list.map(t => el('li', { textContent: t }))) : null, l.table ? grid(l.table) : null, ...(l.end || []).map(t => el('p', { textContent: t })),
    l.tip ? el('p', { className: 'tip' }, el('b', { textContent: 'What to do. ' }), l.tip) : null, refs(l.ref),
    el('div', { className: 'btns' }, i ? btn('Back', () => jump(i - 1)) : null, i + 1 < LESSONS.length ? btn(`Next: ${LESSONS[i + 1].t}`, () => jump(i + 1), 'go') : btn('Start the cases', () => mode('cases'), 'go'))].filter(Boolean)),
    el('details', { className: 'toc', open: !phone() }, el('summary', {}, 'All lessons'), el('div', { className: 'list' }, LESSONS.map((x, k) => el('button', { type: 'button', 'aria-pressed': k === i, onclick: () => jump(k) }, x.t, seen[k] ? el('small', { textContent: 'Seen' }) : null)))));
  viewer();
}
const jump = i => { lesson(i); scrollTo({ top: 0 }); };

/* ---------- cases ---------- */
window.Neurountangled?.load?.(Object.entries(done).map(([k, v]) => [k, v / FULL]));
const picker = () => $('strip').replaceChildren(...(S.mode === 'cases' ? CASES.map((c, i) => el('button', { type: 'button', 'aria-pressed': c === S.c, 'aria-label': `Case ${i + 1}${done[c.id] != null ? `, ${done[c.id]} of ${FULL}` : ''}`, onclick: () => start(c) }, String(i + 1), done[c.id] != null ? el('small', { textContent: `${done[c.id]}/${FULL}` }) : null)) : []));
const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
function start(c) { M.run = false; Object.assign(S, { c, r: { got: [] }, view: 0, opts: mix(c.opts), tests: mix(c.tests.keys()), first: mix(c.first.o), guide: mix(c.guide.o) }); picker(); panel(); viewer(); }
const PROPER = /^(Bartonella|Q )/, low = t => PROPER.test(t) ? t : t.replace(/^[A-Z](?=[a-z])/, x => x.toLowerCase());
const name = v => VERDICTS.find(x => x[0] === v)[1];
const say = (pts, max, t) => el('p', { role: 'status' }, el('b', { className: pts === max ? 'ok' : pts ? '' : 'bad', textContent: pts === max ? 'Correct. ' : pts ? `${pts} of ${max}. ` : 'Not this one. ' }), t);
const down = () => { if (phone()) document.querySelector('.step.on')?.scrollIntoView({ block: 'start' }); };
function answer(k, v) { S.r[k] = v; if (k === 'guide') { const p = total(S.r); done[S.c.id] = p; save(KEY, done); window.Neurountangled?.done?.(S.c.id, p / FULL); picker(); viewer(); } panel(); down(); }
function order(i) {
  const c = S.c, before = views().length, got = S.r.got; got.push(i); if (got.length === 3) { S.r.picked = [...got]; S.r.tests = { pts: testPoints(c, got) }; }
  panel(true); if (c.tests[i].view) S.view = before; viewer(); if (got.length === 3) down();
}
/* A balance that tips with each result. It counts numbers that were set by hand. */
function balance(at) {
  const a = lean(S.c, at) * 13, was = lean(S.c, at.slice(0, -1)) * 13, ns = 'http://www.w3.org/2000/svg', n = (t, p, ...k) => { const e = document.createElementNS(ns, t); for (const [x, v] of Object.entries(p)) e.setAttribute(x, v); e.append(...k); return e; };
  const pan = (x, color, t) => { const g = n('g', { class: 'pan' }, n('path', { d: `M${x} 34L${x - 26} 78M${x} 34L${x + 26} 78`, stroke: 'currentColor', 'stroke-width': 1.5, fill: 'none', opacity: .5 }), n('path', { d: `M${x - 32} 78H${x + 32}A34 20 0 0 1 ${x - 32} 78Z`, fill: color })); g.style.transformOrigin = `${x}px 34px`; return g; };
  const L = pan(60, '#c2611f'), R = pan(260, '#1f8a7a'), beam = n('g', { class: 'beam' }, n('path', { d: 'M60 34H260', stroke: 'currentColor', 'stroke-width': 5, 'stroke-linecap': 'round' }), L, R), sv = n('svg', { viewBox: '0 -4 320 132', role: 'img', 'aria-label': `The balance ${Math.abs(a) < 1.5 ? 'is level' : a > 0 ? 'leans toward infected' : 'leans toward sterile'}` }, n('path', { d: 'M160 30V112M124 114H196', stroke: 'currentColor', 'stroke-width': 5, 'stroke-linecap': 'round' }), beam);
  const put = d => { beam.style.transform = `rotate(${-d}deg)`; L.style.transform = R.style.transform = `rotate(${d}deg)`; }; put(calm ? a : was); if (!calm) requestAnimationFrame(() => requestAnimationFrame(() => put(a)));
  return el('div', { className: 'balance' }, el('p', { className: 'warn' }, el('b', { textContent: 'Illustrative clinical reasoning exercise. ' }), 'Not a validated diagnostic or probability score. The findings are related to each other, so they do not simply add up.'), el('div', { className: 'bal' }, el('span', {}, 'Infected'), sv, el('span', {}, 'Sterile')));
}
const card = (i, fresh) => { const t = S.c.tests[i]; return el('div', { className: fresh ? 'new' : '' }, el('b', {}, t.k, el('small', { className: t.w === 'o' ? 'oth' : t.w > 0 ? 'inf' : t.w < 0 ? 'ste' : '', textContent: says(t.w) })), el('p', { textContent: t.r }), t.at ? el('p', { className: 'when', textContent: `Known: ${WHEN[t.at].toLowerCase()}.` }) : null); };
const STEPS = [['read', '1. Read the picture'], ['hunch', '2. Your first impression'], ['first', '3. The first hours'], ['tests', '4. Choose the three most informative results'], ['verdict', '5. The diagnosis'], ['guide', '6. After the diagnosis']], WHEN = ['First hours', 'Days later', 'Only after a procedure'];
const pick = (k, f) => el('div', { className: 'btns col' }, VERDICTS.map(([v, t]) => btn(t, () => answer(k, f(v)))));
function part(k, r, fresh) {
  const c = S.c;
  if (k === 'read') return r ? [say(r.pts, 2, r.pts ? '' : `The best answer: ${c.opts.find(o => o[1])[0].toLowerCase()}.`), el('p', { textContent: c.read })] : [el('p', { className: 'hint', textContent: c.ask }), el('div', { className: 'btns col' }, S.opts.map(([t, ok]) => btn(t, () => answer('read', { pts: ok ? 2 : 0, t }))))];
  if (k === 'hunch') return r ? [el('p', { role: 'status' }, el('b', { textContent: `You said: ${name(r.v).toLowerCase()}. ` }), c.early)] : [el('p', { className: 'hint', textContent: 'What do you think before any test? There are no points for this. You can compare it with the diagnosis later.' }), pick('hunch', v => ({ v }))];
  if (k === 'first') { const f = c.first; return r ? [say(r.pts, 2, r.pts ? '' : `The best answer: ${low(f.o[0])}.`), el('p', { textContent: f.a })] : [el('p', { className: 'hint', textContent: f.q }), el('div', { className: 'btns col' }, S.first.map(t => btn(t, () => answer('first', { t, pts: t === f.o[0] ? 2 : 0 }))))]; }
  if (k === 'tests') {
    const got = S.r.got, left = S.tests.filter(i => !got.includes(i)), rest = got.length < 3 ? [] : left, miss = rest.filter(i => c.tests[i].key);
    return [r ? say(r.pts, 3, r.pts === 3 ? 'You chose the three that matter most.' : `The ${miss.length > 1 ? 'ones' : 'one'} you left out: ${miss.map(i => low(c.tests[i].k)).join(', and ')}.`) : el('p', { className: 'hint', textContent: `Which results would help most to tell the two apart? ${got.length ? `${3 - got.length} left.` : 'You can choose three.'}` }),
      got.length ? balance(got) : null, el('div', { className: 'res' }, got.map((i, n) => card(i, fresh && n === got.length - 1))),
      r ? el('details', {}, el('summary', {}, 'The other three results'), el('div', { className: 'res' }, rest.map(i => card(i)))) : el('div', { className: 'btns col' }, left.map(i => { const b = btn(c.tests[i].k, () => order(i)); if (c.tests[i].at) b.append(el('small', { textContent: WHEN[c.tests[i].at] })); return b; }))];
  }
  if (k === 'verdict') return r ? [say(r.pts, 3, `${name(c.v)}.${r.pts === 3 ? '' : ` You said: ${name(r.v).toLowerCase()}.`} ${r.v === 'open' ? 'Caution is fair, but the results together support one answer better. ' : ''}${c.why}`), el('p', {}, el('b', { textContent: 'How sure? ' }), c.sure), el('p', { className: 'small', textContent: S.r.hunch.v === c.v ? 'Your first impression was the same.' : S.r.hunch.v === 'open' ? 'You began with both open, which was fair at that point.' : `Your first impression was: ${name(S.r.hunch.v).toLowerCase()}.` })] : [el('p', { className: 'hint', textContent: 'Which answer do all the results support best? Use the ones you did not choose too.' }), pick('verdict', v => ({ v, pts: verdictPoints(c, v) }))];
  const g = c.guide; return r ? [say(r.pts, 2, r.pts ? '' : `The best answer: ${low(g.o[0])}.`), el('p', { textContent: g.a })] : [el('p', { className: 'hint', textContent: g.q }), el('div', { className: 'btns col' }, S.guide.map(t => btn(t, () => answer('guide', { t, pts: t === g.o[0] ? 2 : 0 }))))];
}
function debrief(c) {
  const key = c.tests.map((t, i) => t.key ? i : -1).filter(i => i >= 0), list = L => [...L].sort((a, b) => a - b).map(i => c.tests[i].k).join(', ');
  return window.Neurountangled?.graded?.({ id: c.id, ...DEBRIEFS[c.id] }, [[c.ask, S.r.read.t, c.opts.find(o => o[1])[0]], [c.first.q, S.r.first.t, c.first.o[0]], ['Which three results tell you most?', list(S.r.picked), list(key)], ['What is the diagnosis?', name(S.r.verdict.v), name(c.v)], [c.guide.q, S.r.guide.t, c.guide.o[0]]], 'Nothing. You answered every part correctly.');
}
function panel(fresh) {
  const c = S.c, i = CASES.indexOf(c), at = STEPS.find(([k]) => !S.r[k])?.[0], all = CASES.every(x => done[x.id] != null), next = CASES.find(x => done[x.id] == null) || CASES[(i + 1) % CASES.length];
  $('panel').replaceChildren(...[el('h2', { textContent: `Case ${i + 1}${S.r.guide ? `: ${c.finding}` : ''}` }), el('p', { className: 'story', textContent: c.story }),
    ...STEPS.map(([k, t]) => { const r = S.r[k], open = at === k; return el('div', { className: 'step' + (r ? '' : open ? ' on' : ' shut') }, el('h3', {}, t, r && MAX[k] ? el('span', { textContent: `${r.pts} of ${MAX[k]}` }) : null), r || open ? part(k, r, fresh) : null); }),
    at ? null : el('div', { className: 'total' }, el('div', { className: 'score' }, String(total(S.r)), el('small', { textContent: ` of ${FULL}` })), el('p', {}, el('b', { textContent: 'Remember. ' }), c.learn), el('p', {}, el('b', { textContent: 'The real person. ' }), c.real), c.after ? el('p', { className: 'small', textContent: 'A new picture was added to the viewer.' }) : null, refs(c.ref), el('p', { className: 'small' }, 'Case report: ', link(`https://doi.org/${CREDITS[c.pmc][3]}`, CREDITS[c.pmc][2]), '.')),
    at ? null : debrief(c),
    at ? null : el('div', { className: 'btns' }, btn('Next case', () => { start(next); scrollTo({ top: 0 }); }, 'go'), btn('Try again', () => { start(c); scrollTo({ top: 0 }); })),
    !at && all ? el('div', { className: 'total' }, el('div', { className: 'score' }, String(CASES.reduce((a, x) => a + done[x.id], 0)), el('small', { textContent: ` of ${CASES.length * FULL} for all twelve cases` })), el('div', { className: 'btns' }, btn('Clear my scores', () => { done = {}; save(KEY, done); start(CASES[0]); scrollTo({ top: 0 }); }))) : null].filter(Boolean));
}

/* ---------- start ---------- */
function mode(m) { S.mode = m; for (const b of $('mode').children) b.setAttribute('aria-pressed', b.dataset.v === m); try { history.replaceState(null, '', '#' + m); } catch { /* not allowed in some frames */ } if (m === 'learn') { picker(); lesson(S.lesson); } else start(CASES.find(c => done[c.id] == null) || CASES[0]); scrollTo({ top: 0 }); }
$('mode').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.v !== S.mode) mode(b.dataset.v); };
$('clips').replaceChildren(...Object.values(CREDITS).map(c => el('li', {}, `${c[0]}${c[0].endsWith('.') ? '' : '.'} ${c[1]}${c[1].endsWith('?') ? '' : '.'} ${c[2]}. `, link(`https://doi.org/${c[3]}`, `doi:${c[3]}`), '. License: ', link(c[4][1], c[4][0]), '.')));
$('src').replaceChildren(...Object.values(REFS).map(r => el('li', {}, r[1] + ' ', link(`https://doi.org/${r[2]}`, 'doi:' + r[2]))));
S.lesson = Math.max(0, LESSONS.findIndex((_, i) => !seen[i])); requestAnimationFrame(tick); mode(location.hash === '#cases' ? 'cases' : 'learn');
