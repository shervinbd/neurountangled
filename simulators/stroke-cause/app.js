import { PATTERNS, GROUPS, CAUSES, TESTS, CASES, RECORDED, SUBJECT, SOURCES } from './data.js?v=20261230basis3';
import { SCANS, ODDS } from './scans.js?v=20261230basis3';
import { PARTS, LESSONS } from './lessons.js?v=20261230basis3';
import { drawing, note, CLIPS } from './draw.js?v=20261230basis3';
import { MAX, FULL, gradePattern, gradeTests, gradeCause, gradeGroup, unsafe, total, rope, pascal } from './logic.js?v=20261230basis3';
import { DEBRIEFS } from './debriefs.js?v=20261230basis3';
const $ = i => document.getElementById(i), W = 416, H = 516, COL = 6;
const el = (t, p = {}, ...k) => { const e = document.createElement(t); for (const [a, v] of Object.entries(p)) a in e && a !== 'list' ? e[a] = v : e.setAttribute(a, v); e.append(...k.flat().filter(x => x != null)); return e; };
const btn = (t, f, cls = '', dis = false) => el('button', { type: 'button', textContent: t, onclick: f, className: cls, disabled: dis });
const press = (box, v) => { for (const b of box.children) b.setAttribute('aria-pressed', b.dataset.v === v); };
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
const KEY = 'stroke-cause-scores-2', SEEN = 'stroke-cause-lessons-3', phone = () => innerWidth < 700, name = (l, id) => l.find(x => x[0] === id)[1];
let done = load(KEY, {}), seen = load(SEEN, {});
const S = { mode: 'learn', key: 'Llacune', z: 12, ser: null, gain: 1, line: false, lesson: 0, c: null, got: [], r: {}, sw: 0, odds: 'small' };

/* ---------- scans: DWI, ADC and the outline are stored at 0.9 mm and FLAIR at 0.45 mm, one tile per slice ---------- */
const SEQ = { dwi: ['DWI', 'd', 63.75, 2.8], adc: ['ADC', 'a', .1, 1900], flair: ['FLAIR', 'f', 79.7, 2.4] }, files = {};
const get = n => files[n] ||= fetch(`scans/${n}.webp`).then(r => { if (!r.ok) throw Error(r.status); return r.blob(); }).then(b => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })).catch(e => { delete files[n]; throw e; });
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
async function tile(n, z, w, h) { const im = await get(n), g = cv(w, h).getContext('2d', { willReadFrequently: true }); g.drawImage(im, z % COL * w, (z / COL | 0) * h, w, h, 0, 0, w, h); return g.getImageData(0, 0, w, h); }
const ctx = $('scan').getContext('2d'), series = () => S.ser || (phone() ? 'dwi' : 'all'), open = () => S.mode === 'learn' || !!S.r.pat;
const wait = t => { $('wait').hidden = !t; $('wait').textContent = t; };
let job = 0;
async function draw() {
  const me = ++job, k = S.key, z = S.z, list = series() === 'all' ? ['dwi', 'adc', 'flair'] : [series()], late = setTimeout(() => { if (me === job) wait('Loading the scan'); }, 160), cw = W * list.length;
  $('screen').style.maxWidth = `calc(${phone() ? 56 : 68}vh * ${(cw / H).toFixed(3)})`;
  try {
    const got = await Promise.all(list.map(s => s === 'flair' ? tile(k + '-f', z, W, H) : tile(`${k}-${SEQ[s][1]}`, z, 208, 258))), mask = S.line && open() ? await tile(k + '-m', z, 208, 258) : null;
    if (me !== job) return; clearTimeout(late); wait('');
    if ($('scan').width !== cw * 2) { $('scan').width = cw * 2; $('scan').height = H * 2; }
    ctx.setTransform(2, 0, 0, 2, 0, 0); ctx.imageSmoothingQuality = 'high'; const px = 15 * Math.max(1, cw / Math.max(300, $('scan').clientWidth || 700));
    ctx.font = `600 ${px}px "Figtree",sans-serif`;
    list.forEach((s, i) => {
      const im = got[i], o = im.data, m = 255 / SEQ[s][2] / SEQ[s][3] * S.gain; for (let j = 0; j < o.length; j += 4) o[j] = o[j + 1] = o[j + 2] = o[j] * m;
      const t = cv(im.width, im.height); t.getContext('2d').putImageData(im, 0, 0); ctx.drawImage(t, i * W, 0, W, H); if (mask) ctx.drawImage(edge(mask), i * W, 0, W, H);
      ctx.fillStyle = '#fff'; ctx.fillText(SEQ[s][0], i * W + 8, px + 3); ctx.fillText('R', i * W + 5, H / 2); ctx.fillText('L', (i + 1) * W - 5 - ctx.measureText('L').width, H / 2);
    });
  } catch (e) { console.error(e); clearTimeout(late); if (me === job) wait('The scan could not be loaded. Check the connection and try again.'); }
}
function edge(m) {
  const im = new ImageData(208, 258), o = im.data, d = m.data, on = i => d[i] > 60;
  for (let y = 1; y < 257; y++) for (let x = 1; x < 207; x++) { const i = (y * 208 + x) * 4; if (on(i) && !(on(i - 4) && on(i + 4) && on(i - 832) && on(i + 832))) { const old = d[i] > 180; o[i] = old ? 120 : 255; o[i + 1] = old ? 200 : 170; o[i + 2] = old ? 255 : 40; o[i + 3] = 235; } }
  const t = cv(208, 258); t.getContext('2d').putImageData(im, 0, 0); return t;
}

/* ---------- viewer ---------- */
const art = d => { const e = el('div', { className: 'art' }); e.innerHTML = drawing(d); e.dataset.img = d[0] === 'echo' ? 'real' : 'sim'; if (d[0] === 'echo') play(e.firstChild); return e; };
/* plays a heart ultrasound clip from a sheet of frames, six in a row. It stops by itself when the picture leaves the page. */
async function play(box) {
  const [file, w, h, n, fps] = CLIPS[box.dataset.clip], g = box.querySelector('canvas').getContext('2d'), b = box.querySelector('button'), s = box.querySelector('input');
  let on = !matchMedia('(prefers-reduced-motion: reduce)').matches, at = 0, last = 0, im;
  const show = () => { const i = at | 0; if (im) g.drawImage(im, i % 6 * w, (i / 6 | 0) * h, w, h, 0, 0, w, h); s.value = i; }, name = () => { b.textContent = on ? 'Pause' : 'Play'; };
  const step = t => { if (!box.isConnected || !on) return; at = (at + Math.min(t - last, 200) / 1000 * fps) % n; last = t; show(); requestAnimationFrame(step); };
  const go = () => { last = performance.now(); requestAnimationFrame(step); };
  b.onclick = () => { on = !on; name(); if (on) go(); }; s.oninput = () => { on = false; name(); at = +s.value; show(); }; name();
  try { im = await get(`echo-${file}`); } catch { box.replaceChildren('The clip did not load. Check the connection and open this page again.'); return; }
  show(); if (on) go();
}
function sync() {
  const l = S.mode === 'learn' ? LESSONS[S.lesson] : null, fig = !!(l && (l.draw || l.chart)), n = SCANS[S.key].n; press($('mode'), S.mode);
  $('screen').hidden = $('ctl').hidden = $('ser').hidden = fig; $('fig').hidden = !fig;
  if (l?.chart) return bars(); if (fig) return figure(l);
  $('ser').replaceChildren(...[['all', phone() ? 'All' : 'Side by side'], ['dwi', 'DWI'], ['adc', 'ADC'], ['flair', 'FLAIR']].map(([v, t]) => el('button', { type: 'button', textContent: t, 'aria-pressed': series() === v, onclick: () => { S.ser = v; sync(); } })));
  $('z').max = n - 1; $('z').value = S.z; $('zt').textContent = `Slice ${S.z + 1} of ${n}`; $('gain').value = S.gain; $('line').hidden = $('best').hidden = !open(); $('line').setAttribute('aria-pressed', S.line);
  $('scan').setAttribute('aria-label', `Brain MRI, slice ${S.z + 1} of ${n}. Arrow keys change the slice.`); draw();
}
function figure(l) {
  const [, d] = l.draw[S.sw] || l.draw[0];
  $('fig').replaceChildren(...(l.draw.length > 1 ? [el('div', { className: 'seg', role: 'group', 'aria-label': 'Choose a picture' }, l.draw.map(([t], i) => el('button', { type: 'button', textContent: t, 'aria-pressed': i === S.sw, onclick: () => { S.sw = i; figure(l); } })))] : []), art(d), el('p', { className: 'small', textContent: note(d) }));
}
/* one series at a time, so one color and a number on every bar */
const SORTS = [['small', 'One small infarct, up to 2 cm'], ['large', 'One larger infarct'], ['several', 'Several, on one side'], ['both', 'Both sides']];
function bars() {
  const v = ODDS[S.odds], n = v.reduce((a, b) => a + b), top = 60;
  $('fig').replaceChildren(el('div', { className: 'bars' }, el('div', { className: 'pick', role: 'group', 'aria-label': 'Infarct pattern' }, SORTS.map(([k, t]) => el('button', { type: 'button', textContent: t, 'aria-pressed': S.odds === k, onclick: () => { S.odds = k; bars(); } }))),
    el('h3', { textContent: `Recorded cause in ${n} patients` }), el('dl', {}, GROUPS.map(([, t], i) => el('div', { title: `${t}: ${v[i]} of ${n}` }, el('dt', {}, t, el('span', { textContent: `${Math.round(v[i] / n * 100)}%, ${v[i]} patients` })), el('dd', {}, el('i', { style: `width:${v[i] / n * 100 / top * 100}%` })))))));
}
const setZ = v => { v = Math.max(0, Math.min(SCANS[S.key].n - 1, v)); if (v !== S.z) { S.z = v; sync(); } }, step = d => setZ(S.z + d);
$('z').oninput = e => setZ(+e.target.value); $('gain').oninput = e => { S.gain = +e.target.value; draw(); };
$('dn').onclick = e => { e.preventDefault(); step(-1); }; $('upb').onclick = e => { e.preventDefault(); step(1); };
$('line').onclick = () => { S.line = !S.line; sync(); }; $('best').onclick = () => { S.z = SCANS[S.key].z; sync(); };
$('scan').onkeydown = e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); step(d); } };
let roll = 0; $('scan').addEventListener('wheel', e => { if (e.ctrlKey) return; e.preventDefault(); roll += e.deltaY; if (Math.abs(roll) > 30) { step(roll < 0 ? 1 : -1); roll = 0; } }, { passive: false });
let was = phone(); addEventListener('resize', () => { if (phone() !== was) { was = phone(); sync(); } });
const refs = r => r ? el('p', { className: 'small' }, 'Sources: ', r.flatMap((i, k) => [k ? '; ' : null, el('a', { href: SOURCES[i][2], textContent: SOURCES[i][0], target: '_blank', rel: 'noopener' })]), '.') : null;

/* ---------- lessons ---------- */
function lesson(i) {
  const l = LESSONS[i]; Object.assign(S, { lesson: i, sw: 0, line: false }); if (l.scan) Object.assign(S, { key: l.scan, z: SCANS[l.scan].z });
  seen[i] = 1; save(SEEN, seen); const at = PARTS.findIndex(p => p.l.includes(l)); let n = 0;
  $('panel').replaceChildren(el('div', { className: 'lesson' }, el('p', { className: 'small', style: 'margin:0', textContent: `${PARTS[at].t}, lesson ${PARTS[at].l.indexOf(l) + 1} of ${PARTS[at].l.length}` }), el('h2', { textContent: l.t }), l.p.map(t => el('p', { textContent: t })),
    l.list ? el('ol', {}, l.list.map(t => el('li', { textContent: t }))) : null,
    l.table ? el('table', {}, el('thead', {}, el('tr', {}, l.table[0].map(t => el('th', { scope: 'col', textContent: t })))), el('tbody', {}, l.table.slice(1).map(r => el('tr', {}, r.map((t, k) => k ? el('td', { textContent: t }) : el('th', { scope: 'row', textContent: t })))))) : null,
    l.pairs ? pairs(l) : null, (l.end || []).map(t => el('p', { textContent: t })), l.tip ? el('p', { className: 'tip' }, el('b', { textContent: 'What to do. ' }), l.tip) : null, l.calc ? calc() : null, refs(l.ref),
    el('div', { className: 'btns' }, i ? btn('Back', () => jump(i - 1)) : null, i + 1 < LESSONS.length ? btn(`Next: ${LESSONS[i + 1].t}`, () => jump(i + 1), 'go') : btn('Start the cases', () => mode('cases'), 'go'))),
    el('div', { className: 'toc' }, PARTS.map((p, k) => { const from = n; n += p.l.length; return el('details', { open: k === at }, el('summary', {}, p.t, el('small', { textContent: `${p.l.filter((_, j) => seen[from + j]).length} of ${p.l.length}` })), el('div', { className: 'list' }, p.l.map((x, j) => el('button', { type: 'button', 'aria-pressed': from + j === i, onclick: () => jump(from + j) }, x.t, seen[from + j] ? el('small', { textContent: 'Seen' }) : null)))); })));
  sync();
}
/* the recorded cause stays hidden until the reader asks for it */
function pairs(l) {
  const box = el('div'), show = known => box.replaceChildren(...l.pairs.map(([h, o]) => { const cur = o.find(x => x[1] === S.key); return el('div', { className: 'group' }, el('h4', { textContent: h }), el('div', { className: 'btns' }, o.map(([t, k]) => el('button', { type: 'button', textContent: t, 'aria-pressed': k === S.key, onclick: () => { Object.assign(S, { key: k, z: SCANS[k].z, line: false }); show(); sync(); if (phone()) $('screen').scrollIntoView({ block: 'start' }); } })), cur && !known ? btn('Show the recorded cause', () => show(true), 'go') : null), cur && known ? el('p', { role: 'status' }, el('b', { textContent: `${cur[0]}: ` }), cur[2]) : null); }));
  show(); return box;
}
const jump = i => { lesson(i); scrollTo({ top: 0 }); };
function calc() {
  const age = el('select', { id: 'age' }, [['25', '18 to 29'], ['35', '30 to 39'], ['45', '40 to 49'], ['55', '50 to 59'], ['65', '60 to 69'], ['75', '70 or older']].map(([v, t]) => el('option', { value: v, textContent: t }))), out = el('div', { className: 'total', role: 'status' });
  const box = (id, t, on) => { const i = el('input', { type: 'checkbox', id, checked: on, onchange: () => show() }); return [i, el('label', { for: id }, i, t)]; };
  const facts = [box('ht', 'High blood pressure'), box('dm', 'Diabetes'), box('ps', 'Past stroke or TIA'), box('sm', 'Smoker'), box('cx', 'Infarct reaches the cortex', true)], anat = [box('sh', 'Large shunt, over 20 bubbles', true), box('as', 'Atrial septal aneurysm')];
  const show = () => { const s = rope(+age.value, facts.map(([i], k) => k === 4 ? i.checked : !i.checked)), [t, hr, ci, risk, af] = pascal(s, anat.some(([i]) => i.checked)), old = +age.value > 60; out.replaceChildren(el('b', { textContent: `RoPE ${s} of 10. PFO as the cause: ${t.toLowerCase()}.` }), el('p', { textContent: `In this group, the hazard ratio for another stroke with closure was ${hr.toFixed(2)} (95% interval ${ci}). Over two years, that meant ${risk}. Atrial fibrillation after the procedure: ${af}.` }), el('p', { textContent: `Source: six trials, 3740 patients aged 18 to 60 with a PFO-associated stroke, followed for about five years. The intervals are wide, and these are results for groups, not a forecast for one person. The score is not meant for lacunes or when another cause is present.${old ? ' It does not apply over age 60.' : ''}` })); };
  age.value = '35'; age.onchange = show; show();
  return el('div', { className: 'calc' }, el('h3', { textContent: 'RoPE and PASCAL calculator' }), el('label', { for: 'age' }, 'Age', age), facts.map(x => x[1]), anat.map(x => x[1]), out);
}

/* ---------- cases ---------- */
const TITLES = [['pat', '1. Read the infarct pattern'], ['tests', '2. Choose the workup'], ['cause', '3. Name the mechanism'], ['group', '4. Give the TOAST group'], ['prev', '5. Prevent the next one']];
function start(c) { Object.assign(S, { c, key: c.id, z: SCANS[c.id].z, line: false, got: [], r: {}, mixed: null, gain: 1 }); strip(); panel(); sync(); }
const record = () => window.Neurountangled?.load(Object.entries(done).filter(([k]) => k[0] !== '!').map(([k, v]) => [k, v / FULL])); record();
const strip = () => $('strip').replaceChildren(...(S.mode === 'cases' ? CASES.map((c, i) => el('button', { type: 'button', 'aria-pressed': c === S.c, 'aria-label': `Case ${i + 1}${done[c.id] != null ? `, ${done[c.id]} of ${FULL}${done['!' + c.id] ? ', safety check not passed' : ''}` : ''}`, onclick: () => start(c) }, String(i + 1), done[c.id] != null ? el('small', { textContent: `${done[c.id]}/${FULL}${done['!' + c.id] ? ' !' : ''}` }) : null)) : []));
const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const say = (pts, max, t) => el('p', { role: 'status' }, el('b', { className: pts === max ? 'ok' : pts ? '' : 'bad', textContent: pts === max ? 'Correct. ' : pts ? 'Partly right. ' : 'Not this one. ' }), t);
/* while tests are being ordered, only the newest result shows its drawing, so the list stays short */
const result = (t, last, bare) => { const r = S.c.res[t], d = r?.d || (r ? null : TESTS[t].d); return el('div', { className: last ? 'new' : '' }, el('b', {}, TESTS[t].t, el('small', { textContent: `Result ${TESTS[t].w === 'same day' ? 'the' : 'in'} ${TESTS[t].w}` })), el('p', { textContent: r?.t || r || TESTS[t].n }), ...(d && !bare ? [art(d), el('p', { className: 'small', textContent: note(d) })] : [])); };
const list = () => el('div', { className: 'res', id: 'res' }, [...S.got].reverse().map((t, i) => result(t, !i && !S.r.tests, i && !S.r.tests)));
const answer = (k, v) => { S.r[k] = v; if (k === 'pat') S.line = true; if (k === 'cause') S.r.tests = gradeTests(S.c, S.got); if (k === 'prev') { window.Neurountangled?.tried?.(S.c.id, unsafe(S.r).length ? 0 : total(S.r) / FULL); done[S.c.id] = total(S.r); done['!' + S.c.id] = unsafe(S.r).length ? 1 : 0; record(); save(KEY, done); strip(); } panel(); sync(); const s = document.querySelector('.step.on'); if (s && phone()) s.scrollIntoView({ block: 'start' }); };
const DO = {
  pat: () => [el('p', { className: 'hint', textContent: 'Go through every slice. The infarct is bright on DWI and dark on ADC. How many are there, and which arteries feed them?' }), el('div', { className: 'btns col' }, PATTERNS.map(([id, t]) => btn(t, () => answer('pat', { id, pts: gradePattern(S.c, id) }))))],
  tests: () => [el('p', { className: 'hint', textContent: 'Order one test at a time and read the result. Stop when you can name the cause. A missed test costs one point, or two if the case turns on it. Tests that this patient did not need cost points too. You get the feedback after you name the cause.' }), list(),
    ...[...new Set(Object.values(TESTS).map(t => t.g))].map(g => { const l = Object.entries(TESTS).filter(([k, t]) => t.g === g && !S.got.includes(k)); return l.length ? el('div', { className: 'group' }, el('h4', { textContent: g }), el('div', { className: 'btns' }, l.map(([k, t]) => btn(t.t, () => { S.got.push(k); panel(); $('res').firstChild.scrollIntoView({ block: 'nearest' }); })))) : null; }).filter(Boolean),
    el('div', { className: 'btns' }, btn('I can name the cause', () => answer('tests', { open: true }), 'go', !S.got.length))],
  cause: () => [el('p', { className: 'hint', textContent: 'Which one best explains this infarct, on this side, in this patient? If you are not sure yet, go back and order more tests.' }), el('div', { className: 'btns col' }, CAUSES.map(([id, t]) => btn(t, () => answer('cause', gradeCause(S.c, id, S.got)))))],
  group: () => [el('div', { className: 'btns col' }, GROUPS.map(([id, t]) => btn(t, () => answer('group', { id, pts: gradeGroup(S.c, id) }))))],
  prev: () => [el('p', { textContent: S.c.ask }), el('div', { className: 'btns col' }, (S.mixed ||= mix(S.c.opts)).map(o => btn(o[0], () => answer('prev', { t: o[0], pts: o[1] }))))],
};

const DONE = {
  pat: r => [say(r.pts, 2, r.pts === 2 ? `${name(PATTERNS, S.c.pat)}.` : `The best reading is: ${name(PATTERNS, S.c.pat).toLowerCase()}.`), el('p', { textContent: S.c.patWhy }), el('p', { className: 'small', textContent: 'The outline on the scan now shows the infarct.' })],
  tests: r => { if (r.open) return [el('details', { open: !phone() }, el('summary', { textContent: `Your results (${S.got.length})` }), list()), el('div', { className: 'btns' }, btn('Go back and order more tests', () => { delete S.r.tests; panel(); }))]; return [el('p', { role: 'status' }, el('b', { className: r.pts === 4 ? 'ok' : '', textContent: r.pts === 4 ? 'A complete and focused workup.' : r.missed.length ? 'Key tests were missing.' : 'Complete, but with more than was needed.' })),
    el('ul', { className: 'why' }, r.missed.map(t => el('li', {}, el('b', { className: 'bad', textContent: `Missed${r.key.some(s => s.split('|').includes(t)) ? ', and this case turns on it' : ''}: ${TESTS[t].t}. ` }), TESTS[t].why)), r.low.map(t => el('li', {}, el('b', { textContent: `Not needed: ${TESTS[t].t}. ` }), TESTS[t].low || TESTS[t].why))),
    el('details', {}, el('summary', { textContent: `Your results (${S.got.length})` }), list()), r.missed.length ? el('details', { open: true }, el('summary', { textContent: 'Results you did not see' }), el('div', { className: 'res' }, r.missed.map(t => result(t)))) : null].filter(Boolean); },
  cause: r => [r.short.length ? el('p', { role: 'status' }, el('b', { textContent: 'Right, but provisional. ' }), `${name(CAUSES, S.c.cause)} is correct, but you named it without the evidence. It rests on: ${r.short.map(s => TESTS[s.split('|')[0]].t).join('; ')}.`) : say(r.pts, 2, r.pts === 2 ? `${name(CAUSES, S.c.cause)}.` : `The best answer is: ${name(CAUSES, S.c.cause).toLowerCase()}.`), el('p', { textContent: S.c.why }), el('p', {}, el('b', { textContent: 'How sure? ' }), S.c.sure), el('details', { open: true }, el('summary', { textContent: S.c.cause === 'two' ? 'The two causes, side by side' : 'Other causes, most likely first' }), el('ul', { className: 'why' }, S.c.rivals.map(([t, a, b]) => el('li', {}, el('b', { textContent: `${t}. ` }), 'For: ', a, el('br'), 'Against: ', b)))), el('p', {}, el('b', { textContent: 'The trap. ' }), S.c.trap)],
  group: r => { const g = S.c.group.map(x => name(GROUPS, x)).join(' or '); return [say(r.pts, 1, r.pts ? `${name(GROUPS, r.id)}.` : `TOAST: ${g.toLowerCase()}.`)]; },
  prev: r => [say(r.pts, 1, r.pts ? '' : `The best answer is: ${S.c.opts.find(o => o[1])[0]}.`), el('p', { textContent: S.c.prev }), S.c.weigh ? el('table', {}, el('thead', {}, el('tr', {}, S.c.weigh[0].map(t => el('th', { scope: 'col', textContent: t })))), el('tbody', {}, S.c.weigh.slice(1).map(x => el('tr', {}, x.map(t => el('td', { textContent: t })))))) : null].filter(Boolean),
};
const FAILS = { tests: r => `You did not order ${r.tests.key.map(s => TESTS[s.split('|')[0]].t).join(', ')}. The plan depends on it.`, cause: () => 'The cause you named would send treatment in the wrong direction.', prev: () => 'The prevention you chose could leave this patient unprotected, or harm them.' };
function safety() { const f = unsafe(S.r); return el('div', {}, el('p', {}, el('b', { className: f.length ? 'bad' : 'ok', textContent: f.length ? 'Safety check: not passed.' : 'Safety check: passed.' }), f.length ? ' This is separate from the score.' : ' You saw every test that the case turns on, and chose safe prevention.'), f.length ? el('ul', { className: 'why' }, f.map(k => el('li', { textContent: FAILS[k](S.r) }))) : null); }
// Where this try first left the track. Each step builds on the one before, so only the first slip is named.
function debrief() {
  const c = S.c, r = S.r, d = DEBRIEFS[c.id], low = t => t[0].toLowerCase() + t.slice(1), first = l => TESTS[l[0].split('|')[0]].t, right = r.cause.pts === 2 || r.cause.short.length > 0;
  const missed = r.pat.pts < 2 ? `It began with the scan. You read “${low(name(PATTERNS, r.pat.id))}”, and the better reading is “${low(name(PATTERNS, c.pat))}”. The pattern decides where to look next.`
    : r.tests.key.length ? `One test decides this case, and you did not see it: ${first(r.tests.key)}.`
    : !right ? `The evidence was in your hands. The scan and the tests you ordered fit “${low(name(CAUSES, c.cause))}” better than “${low(name(CAUSES, r.cause.id))}”.`
    : !r.prev.pts ? 'The last step. You found the cause, but the prevention you chose does not follow from it.'
    : r.tests.missed.length ? `Nothing that changes the answer, but the workup is not complete without this: ${first(r.tests.missed)}.`
    : r.tests.low.length ? `Nothing. You could have stopped earlier, because this could not change the answer: ${first(r.tests.low)}.` : 'Nothing. You went straight to the cause.';
  return window.Neurountangled?.debrief?.({ id: c.id, most: d.most, missed, other: d.other, skills: { pattern: r.pat.pts === 2, workup: !r.tests.key.length, cause: right, prevent: !!r.prev.pts }, to: d.to });
}
function panel() {
  const c = S.c, i = CASES.indexOf(c), at = TITLES.find(([k]) => !S.r[k])?.[0], fin = !at, all = CASES.every(x => done[x.id] != null), next = CASES.find(x => done[x.id] == null) || CASES[(i + 1) % CASES.length], rec = RECORDED[c.id];
  $('panel').replaceChildren(el('h2', { textContent: `Case ${i + 1}: ${c.who}` }), el('div', { className: 'story' }, el('p', { textContent: c.story }), el('p', {}, el('b', { textContent: 'Exam. ' }), c.exam)),
    ...TITLES.map(([k, t]) => { const r = S.r[k]; return el('div', { className: 'step' + (r ? '' : at === k ? ' on' : ' shut') }, el('h3', {}, t, r && !r.open ? el('span', { textContent: `${r.pts} of ${MAX[k]}` }) : null), r ? DONE[k](r) : at === k ? DO[k]() : null); }),
    ...(fin ? [el('div', { className: 'total' }, el('div', { className: 'score' }, String(total(S.r)), el('small', { textContent: ` of ${FULL}` })), safety(), debrief(), el('p', {}, el('b', { textContent: 'In real life. ' }), `The team that treated the person in this scan recorded: ${name(GROUPS, rec).toLowerCase()}. ${c.group.includes(rec) ? 'That matches the group in this case. ' : 'That differs from this case, which was written to teach another mechanism. '}The story and test results are made up. The scan is participant ${SUBJECT[c.id]} in OpenNeuro ds004889.`), refs([...new Set([...c.ref, ...c.pref])]),
      el('div', { className: 'btns' }, btn('Next case', () => { start(next); scrollTo({ top: 0 }); }, 'go'), btn('Try again', () => { start(c); scrollTo({ top: 0 }); })))] : []),
    ...(fin && all ? [el('div', { className: 'total' }, el('div', { className: 'score' }, String(CASES.reduce((a, x) => a + done[x.id], 0)), el('small', { textContent: ` of ${CASES.length * FULL} for all twelve cases` })), el('p', { textContent: `Safety check passed in ${CASES.filter(x => !done['!' + x.id]).length} of ${CASES.length} cases.` }), el('div', { className: 'btns' }, btn('Clear my scores', () => { done = {}; save(KEY, done); start(CASES[0]); scrollTo({ top: 0 }); })))] : []));
}

/* ---------- start ---------- */
function mode(m) { S.mode = m; S.gain = 1; try { history.replaceState(null, '', '#' + m); } catch { /* not allowed in some frames */ } if (m === 'learn') { strip(); lesson(S.lesson); } else start(CASES.find(c => done[c.id] == null) || CASES[0]); scrollTo({ top: 0 }); }
$('mode').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.v !== S.mode) mode(b.dataset.v); };
$('src').replaceChildren(...SOURCES.map(([, t, u]) => el('li', {}, t + '. ', el('a', { href: u, textContent: u.replace('https://doi.org/', 'doi:') }))));
S.lesson = Math.max(0, LESSONS.findIndex((_, i) => !seen[i])); mode(location.hash === '#cases' ? 'cases' : 'learn');
