import { RUNS, ORIGINAL, ENDS_EARLY, BACKWARD, DIAS, SEG, SEG_BACK, GRADES, GRADE_TEXT, CASES, DRILL, PLATES } from './cases.js?v=20261231side';
import { frameAt, hitVessel, hitSpot, answerScore, crosses, oneView, byShare, middle, mix } from './logic.js?v=20261231side';
const $ = id => document.getElementById(id), NS = 'http://www.w3.org/2000/svg', KEY = 'thrombectomy-sim-1', still = matchMedia('(prefers-reduced-motion: reduce)');
const el = (t, p = {}, ...k) => { const e = document.createElement(t); for (const [a, b] of Object.entries(p)) a in e && a !== 'style' ? e[a] = b : e.setAttribute(a, b); e.append(...k.filter(x => x != null)); return e; };
const svg = (t, p) => { const e = document.createElementNS(NS, t); for (const [a, b] of Object.entries(p)) e.setAttribute(a, b); return e; };
let S = { name: {}, find: {}, grade: {} }; try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { }
const record = () => window.Neurountangled?.load([...PLATES.filter(p => S.name[p.id] != null).map(p => ['name-' + p.id, S.name[p.id] / p.v.length]), ...CASES.filter(c => S.find[c.id] != null).map(c => ['find-' + c.id, S.find[c.id] / (c.after ? 4 : 3)]), ...DRILL.filter(d => S.grade[d.run] != null).map(d => ['grade-' + d.run, S.grade[d.run] === 'unsure' ? 0 : S.grade[d.run]])]); record();
const save = () => { record(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } };
const press = (box, attr, v) => box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset[attr] === String(v)));

/* ---------- viewer ---------- */
const COLS = 4, CAP = { C: 'Front view.', S: 'Side view. The face is on the left.' }, RIGHT = [231, 232, 223, 225, 114, 243, 244]; // these side views face right
const ANGLED = ['b1', 'b1a'];
const view = { want: innerWidth < 700 ? 'C' : 'both', t: 0, max: 1, timer: 0, onAim: null, token: 0, shots: {} };
for (const v of ['C', 'S']) {
  const img = el('img', { alt: '', draggable: false }), ov = svg('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true' }), load = el('div', { className: 'load', textContent: 'Loading' }), cap = el('figcaption');
  const box = el('div', { className: 'shot' }, img, ov, load), fig = el('figure', {}, box, cap); $('screens').append(fig);
  const s = view.shots[v] = { v, img, ov, load, box, fig, cap, n: 1, cross: null };
  box.addEventListener('click', e => { if (!view.onAim || !load.hidden) return; const r = box.getBoundingClientRect(); aim(v, [(e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100]); });
  box.addEventListener('keydown', e => {
    if (!view.onAim) return; const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key];
    if (d) { e.preventDefault(); s.cross = (s.cross || [50, 50]).map((x, i) => Math.min(99, Math.max(1, x + d[i]))); ov.querySelector('.cross')?.remove(); const [x, y] = s.cross; ov.append(svg('path', { class: 'cross', d: `M${x - 4} ${y}h8M${x} ${y - 4}v8` })); }
    else if ((e.key === 'Enter' || e.key === ' ') && s.cross) { e.preventDefault(); aim(v, s.cross); }
  });
}
const aim = (v, p) => view.onAim?.(v, p);
function draw() {
  for (const s of Object.values(view.shots)) { const k = frameAt(view.t, s.n), f = s.back ? s.n - 1 - k : k; s.img.style.transform = `translate(${-(f % COLS) * 100 / COLS}%,${-Math.floor(f / COLS) * 100 / Math.ceil(s.n / COLS)}%)`; }
  const f = Math.round(view.t * view.max); $('fr').value = f; $('fn').textContent = `Frame ${f + 1} of ${view.max + 1}`; $('fr').setAttribute('aria-valuetext', $('fn').textContent);
}
function layout() {
  const one = view.single || view.want !== 'both', w = view.single || view.want; $('screens').classList.toggle('two', !one); for (const s of Object.values(view.shots)) s.fig.hidden = one && s.v !== w; press($('views'), 'v', w);
}
function stop() { clearInterval(view.timer); view.timer = 0; $('pp').textContent = 'Play'; }
function play(rest) {
  stop(); if (Math.round(view.t * view.max) >= view.max) view.t = 0; draw(); $('pp').textContent = 'Pause';
  view.timer = setInterval(() => { const f = Math.round(view.t * view.max); if (f >= view.max) { stop(); if (rest != null) { view.t = rest; draw(); } return; } view.t = (f + 1) / view.max; draw(); }, 380);
}
async function fetchImg(s, src, alt) { s.load.hidden = false; s.load.textContent = 'Loading'; s.img.alt = alt; s.img.src = window.packed?.(src) ?? src; try { await s.img.decode(); return true; } catch { return false; } }
const erased = new Set(CASES.filter(c => c.sim).flatMap(c => [c.before, c.after]));
const about = run => {
  $('screens').dataset.imgText = erased.has(run) ? 'Real scan, vessels erased' : '';
  const n = RUNS[run], o = ORIGINAL[run], one = !n[0] || !n[1] || n[0] === n[1] && (!o || o[0] === o[1]), part = i => o?.[i] > n[i] ? `${n[i]} of ${o[i]} frames` : `${n[i]} frames`;
  $('meta').hidden = false; $('meta').textContent = `${DIAS[run] ? `DIAS, sequence${DIAS[run].length > 1 ? 's' : ''} ${DIAS[run].join(' and ')}` : `AmTICIS, run ${run}`}. ${one ? part(n[0] ? 0 : 1) : `Front ${part(0)}, side ${part(1)}`}${o ? ' shown, first to last' : typeof run === 'number' ? ', all that the dataset has' : ''}. Time between frames not known.${ENDS_EARLY.includes(run) ? ' Stops before the late frames.' : ''}`;
};
async function show(run, rest, label, auto = true) {
  stop(); marks(); about(run); const tok = ++view.token; const n = RUNS[run]; view.single = n[0] ? false : 'S'; const on = Object.values(view.shots).filter((s, i) => n[i]), dir = typeof run === 'number' ? 'runs' : 'dias'; view.max = Math.max(...n) - 1; $('fr').max = view.max; $('play').hidden = false; $('views').hidden = !!view.single; $('screens').parentElement.parentElement.classList.toggle('one', !!view.single);
  on.forEach(s => { const m = s.n = n[s.v === 'C' ? 0 : 1]; s.back = BACKWARD.includes(run + s.v); s.cap.textContent = s.v === 'S' && RIGHT.includes(run) ? 'Side view. The face is on the right.' : s.v === 'C' && ANGLED.includes(run) ? 'Angled view. The face is on the right.' : CAP[s.v]; s.img.style.width = '400%'; s.img.style.height = Math.ceil(m / COLS) * 100 + '%'; }); view.t = rest; layout(); draw();
  const ok = await Promise.all(on.map(s => fetchImg(s, `${dir}/${run}${s.v}.webp`, `${label}, ${s.v === 'C' ? 'front' : 'side'} view`)));
  if (tok !== view.token) return; on.forEach((s, i) => { s.load.hidden = ok[i]; if (!ok[i]) s.load.textContent = 'This picture did not load. Reload the page to try again.'; });
  if (auto && !still.matches) { view.t = 0; play(rest); }
}
async function plate(p) {
  stop(); marks(); const tok = ++view.token, s = view.shots.C; view.single = 'C'; s.n = 1; s.back = false; $('screens').dataset.imgText = ''; s.cap.textContent = p.id === 's41' ? CAP.C : CAP.S; s.img.style.width = s.img.style.height = '100%'; s.img.style.transform = ''; view.t = 0; $('play').hidden = $('views').hidden = $('runs').hidden = $('meta').hidden = true; $('screens').parentElement.parentElement.classList.add('one'); layout();
  const ok = await fetchImg(s, `plates/${p.id}.webp`, p.title); if (tok === view.token) { s.load.hidden = ok; if (!ok) s.load.textContent = 'This picture did not load. Reload the page to try again.'; }
}
function marks() { for (const s of Object.values(view.shots)) { s.ov.replaceChildren(); s.cross = null; s.box.querySelectorAll('.tag').forEach(t => t.remove()); } }
const ring = (v, p, c = '') => view.shots[v].ov.append(svg('circle', { class: 'ring back', cx: p[0], cy: p[1], r: 4 }), svg('circle', { class: 'ring ' + c, cx: p[0], cy: p[1], r: 4 }));
const path = l => view.shots.C.ov.append(...l.map(q => svg('polyline', { class: 'path', points: q.map(p => p.join()).join(' ') })));
const tag = (n, p, on) => view.shots.C.box.append(el('span', { className: 'tag' + (on ? ' on' : ''), textContent: n, style: `left:${p[0]}%;top:${p[1]}%` }));
function aiming(fn) { view.onAim = fn; for (const s of Object.values(view.shots)) { s.box.classList.toggle('aim', !!fn); if (fn) { s.box.tabIndex = 0; s.box.setAttribute('role', 'application'); s.box.setAttribute('aria-label', 'Angiogram. Move the cross with the arrow keys and press Enter to choose a spot.'); } else for (const a of ['tabindex', 'role', 'aria-label']) s.box.removeAttribute(a); } }
$('pp').onclick = () => view.timer ? stop() : play(); $('fr').oninput = e => { stop(); view.t = e.target.value / view.max; draw(); };
$('views').onclick = e => { const v = e.target.dataset.v; if (v) { view.want = v; layout(); } };

/* ---------- shared pieces ---------- */
const go = (t, f, c = 'go') => el('button', { type: 'button', className: c, textContent: t, onclick: f });
const verdict = (k, words = ['Missed', 'Close', 'Right']) => k === 'unsure' ? el('span', { className: 'v near', textContent: 'Unsure' }) : el('span', { className: 'v ' + ['bad', 'near', 'ok'][k * 2], textContent: words[k * 2] });
const LABEL = ['Differs from the label.', 'One step from the label.', 'Same as the label.'], OPEN = ['Not the best answer.', 'Not settled by this run.', 'Right, this run cannot settle it.'], words = (d, g) => d.open ? OPEN : d.sim ? undefined : LABEL;
const picker = (n, cur, done, f, label, from = 0) => el('div', { className: 'pick', role: 'group', 'aria-label': label }, ...Array.from({ length: n - from }, (_, k) => k + from).map(i => el('button', { type: 'button', textContent: i + 1, className: done(i) ? 'done' : '', 'aria-pressed': String(i === cur), 'aria-label': `${label} ${i + 1}${done(i) ? ', done' : ''}`, onclick: () => f(i) })));
const panel = (...k) => $('panel').replaceChildren(...k.filter(Boolean));
const gradeAsk = f => el('div', { className: 'opts' }, ...GRADES.map(g => el('button', { type: 'button', className: 'g', onclick: () => f(g) }, el('b', { textContent: g }), el('span', { textContent: GRADE_TEXT[g] }))), el('button', { type: 'button', className: 'g', onclick: () => f('?') }, el('b', { textContent: '?' }), el('span', { textContent: 'Cannot tell from this run' })));
const gaveText = (g, k, d) => [
  d.open ? `${d.open} “Cannot tell” is the best answer.` : '',
  g === '?' ? (d.open ? '' : oneView(d) ? 'That is right too: in a real patient, one view would not be enough.' : d.sim ? 'This case was built with a known grade.' : 'This run shows enough to grade.') : d.open && g === d.grade ? `Your ${g} is the dataset label, but this run cannot prove it.` : d.also?.includes(g) ? `Your ${g} can be defended.` : g === d.grade ? '' : `You gave ${g}.`,
  !d.open && crosses(g, d.grade) ? 'This step matters: 2b is the usual line for technical success.' : '',
  d.block ? d.why : d.gradeWhy,
  g !== '?' && oneView(d) ? 'In a real patient, one view would not be enough to grade.' : '',
].filter(Boolean).join(' ');
const focusAsk = () => { const h = $('panel').querySelector('.ask h3'); if (h) { h.tabIndex = -1; h.style.outline = 'none'; h.focus({ preventScroll: true }); } };
const nearest = () => { const a = $('panel').querySelector('.ask'); if (!a) return; const r = a.getBoundingClientRect(); if (r.top < 0 || r.top > innerHeight - 160) a.scrollIntoView({ block: 'center', behavior: still.matches ? 'auto' : 'smooth' }); };

/* ---------- name the vessels ---------- */
function nameMode(i = 0) {
  const p = PLATES[i]; let k = 0, right = 0, tries = 0, all = false, note = null; plate(p);
  const pick = el('div', { className: 'pick wide', role: 'group', 'aria-label': 'Picture' }, ...PLATES.map((q, j) => el('button', { type: 'button', textContent: q.title, className: S.name[q.id] != null ? 'done' : '', 'aria-pressed': String(i === j), onclick: () => nameMode(j) })));
  const list = () => { let on = -1; const ol = el('ol', { className: 'names' }); const paint = () => { marks(); if (on >= 0) path(p.v[on][1]); p.v.forEach((v, j) => tag(j + 1, middle(v[1]), j === on)); ol.replaceChildren(...p.v.map((v, j) => el('li', {}, el('button', { type: 'button', 'aria-pressed': String(j === on), onclick: () => { on = j === on ? -1 : j; paint(); ol.children[j].firstChild.focus({ preventScroll: true }); } }, el('span', { textContent: j + 1 }), v[0], el('p', { textContent: v[2] }))))); }; paint(); return ol; };
  const render = () => {
    if (all || k >= p.v.length) { aiming(null); const end = !all; panel(pick, el('h2', { textContent: end ? `${right} of ${p.v.length} found on the first try` : p.title }), el('p', { textContent: 'Press a name to trace the vessel on the picture.' }), list(), el('div', { className: 'btns', style: 'margin-top:16px' }, end && i < PLATES.length - 1 ? go('Next picture', () => { nameMode(i + 1); scrollTo({ top: 0 }); }) : null, end && i === PLATES.length - 1 ? go('Find the occlusion', () => mode('find')) : null, go(end ? 'Try again' : 'Hide the names and start', () => { nameMode(i); scrollTo({ top: 0 }); }, end ? 'ghost' : 'go'))); return; }
    const v = p.v[k];
    panel(pick, el('h2', { textContent: p.title }), el('p', { textContent: p.intro }), el('div', { className: 'ask', 'aria-live': 'polite' }, note, el('p', { style: 'color:var(--dim)', textContent: `Vessel ${k + 1} of ${p.v.length}` }), el('h3', { textContent: `Press on: ${v[0]}` })), el('div', { className: 'btns', style: 'margin-top:12px' }, go('Show all names', () => { all = true; render(); }, 'ghost')));
    aiming((_, pt) => {
      const h = hitVessel(pt, p.v, k); marks();
      if (h === k) { if (!tries) right++; path(v[1]); note = el('p', {}, el('span', { className: 'v ok', textContent: 'Right. ' }), `${v[0]}. ${v[2]}`); }
      else if (!tries++) { ring('C', pt, 'no'); note = el('p', {}, el('span', { className: 'v bad', textContent: 'Not there. ' }), h >= 0 ? `That is: ${p.v[h][0]}. Try once more.` : 'No named vessel is at that spot. Try once more.'); render(); return; }
      else { ring('C', pt, 'no'); path(v[1]); note = el('p', {}, el('span', { className: 'v bad', textContent: 'It is the yellow line. ' }), `${v[0]}. ${v[2]}`); }
      tries = 0; k++; if (k >= p.v.length) { window.Neurountangled?.tried?.('name-' + p.id, right / p.v.length); S.name[p.id] = right; save(); const last = note; aiming(null); panel(pick, el('h2', { textContent: p.title }), el('div', { className: 'ask' }, last, go('See all the names', () => render()))); nearest(); } else render();
    });
  };
  render();
}

/* ---------- find the occlusion ---------- */
function findMode(i = 0) {
  const c = CASES[i], R = [], real = CASES.filter(x => !x.sim).length, segs = c.post ? SEG_BACK : SEG, views = c.spot[0] ? 'on both views' : 'on the picture', all = c.after ? 4 : 3;
  const full = `The ${c.name.replace(/^./, x => x.toLowerCase())}${c.name.includes(',') ? ',' : ''}`, seen = j => S.find[CASES[j].id] != null, jump = j => { findMode(j); scrollTo({ top: 0 }); }; let step = 0, tries = 0, hint = null, which = 'before';
  const paintSpot = () => { marks(); if (which === 'before' && step > 0) { c.spot.forEach((p, i) => p && ring('CS'[i], p)); } };
  const setRun = (w, auto) => { which = w; press($('runs'), 'r', w); const p = show(c[w], w === 'before' ? c.t : c.sim ? .8 : .4, w === 'before' ? 'Before treatment' : 'After treatment', auto); paintSpot(); return p; };
  $('runs').hidden = true; $('runs').onclick = e => { const r = e.target.dataset.r; if (r) setRun(r, true); }; setRun('before', true);
  const done = (k, head, text, w) => { R.push([k, head, text, w]); step++; hint = null; render(); nearest(); };
  const render = () => {
    const rows = R.length ? el('ol', { className: 'ans' }, ...R.map(([k, h, t, w]) => el('li', {}, el('h3', {}, verdict(k, w), ' ', h), el('p', { textContent: t })))) : null;
    const top = [el('div', { className: 'picks' }, el('p', { textContent: 'Real patients' }), picker(real, i, seen, jump, 'Patient'), el('p', { textContent: 'Simulated cases' }), picker(CASES.length, i, seen, jump, 'Simulated case', real)), el('h2', { textContent: step >= all ? c.name : `${c.sim ? 'Simulated case' : 'Patient'} ${i + 1}` })];
    if (c.sim) top.push(el('p', { className: 'sim', textContent: 'Simulated: a real angiogram with vessels erased by computer.' }));
    let ask;
    aiming(null);
    if (step === 0) {
      top.push(el('p', { textContent: c.inj || `Injection into the ${c.side} carotid, before treatment.` }));
      ask = el('div', { className: 'ask', 'aria-live': 'polite' }, el('h3', { textContent: 'Where does the contrast stop?' }), el('p', { textContent: hint || c.spot[0] ? 'Play the run, then press the spot on either view.' : 'Play the run, then press the spot.' }));
      aiming((v, p) => {
        stop(); const ok = hitSpot(p, c.spot[v === 'C' ? 0 : 1]);
        if (ok || tries) { step = 1; paintSpot(); step = 0; if (!ok) ring(v, p, 'no'); view.t = c.t; draw(); done(ok ? (tries ? .5 : 1) : 0, 'Where the contrast stops', ok ? `The yellow ring marks the block ${views}.` : 'The yellow ring marks the block. Compare it with your red ring.'); }
        else { tries = 1; marks(); ring(v, p, 'no'); hint = `Not there. Follow the ${c.post ? 'vertebral artery' : 'carotid'} up from the neck and look for the first main artery that ends too early. You have one more try.`; render(); }
      });
    } else if (step === 1) ask = el('div', { className: 'ask' }, el('h3', { textContent: 'Which artery is blocked?' }), el('div', { className: 'opts' }, ...Object.entries(segs).map(([k, t]) => el('button', { type: 'button', textContent: t, onclick: () => done(c.seg.includes(k) ? 1 : 0, c.name, c.segWhy) }))));
    else if (step === 2) ask = el('div', { className: 'ask' }, el('h3', { textContent: c.q }), el('div', { className: 'opts' }, ...mix(c.opt, c.id + c.q).map(o => el('button', { type: 'button', textContent: o, onclick: () => { $('runs').hidden = !c.after; if (!c.after) { S.find[c.id] = R.reduce((a, r) => a + r[0], o === c.opt[0] ? 1 : 0); window.Neurountangled?.tried?.('find-' + c.id, S.find[c.id] / 3); save(); } done(o === c.opt[0] ? 1 : 0, c.opt[0], c.why); if (c.after) setRun('after', true); } }))));
    else if (step === 3 && c.after) { ask = el('div', { className: 'ask' }, el('h3', { textContent: 'This is the run after thrombectomy. Which TICI grade?' }), el('p', { textContent: `${full} was blocked. Grade ${c.area}, and watch to the last frame. If the run does not show enough, say so.` }), gradeAsk(g => { const k = answerScore(g, c); S.find[c.id] = R.reduce((a, r) => a + r[0], k === 'unsure' ? 0 : k); window.Neurountangled?.tried?.('find-' + c.id, S.find[c.id] / 4); save(); done(k, c.sim ? `This run is a ${c.grade}` : `Dataset label: ${c.grade}`, gaveText(g, k, c), words(c)); })); }
    else { const n = R.filter(r => r[0] === 1).length, asked = R.filter(r => r[0] !== 'unsure').length, nx = CASES.findIndex((x, j) => j > i && S.find[x.id] == null), nxt = nx >= 0 ? nx : CASES.findIndex(x => S.find[x.id] == null); ask = el('div', { className: 'ask' }, el('h3', { textContent: `${n} of ${asked} right` }), el('p', { textContent: nxt < 0 ? `You have done all ${CASES.length} cases.` : !c.after ? 'There is no run after treatment for this patient.' : 'Switch between Before and After above the pictures to compare.' }), el('div', { className: 'btns' }, nxt >= 0 ? go('Next case', () => { findMode(nxt); scrollTo({ top: 0 }); }) : go('Grade with TICI', () => mode('grade')), go('Try again', () => { findMode(i); scrollTo({ top: 0 }); }, 'ghost'))); }
    panel(...top, ask, rows); if (step) focusAsk();
  };
  render();
}

/* ---------- grade ---------- */
function gradeMode(i = 0) {
  const d = DRILL[i]; $('runs').hidden = true; aiming(null); show(d.run, .4, 'Angiogram');
  const render = g => {
    const seen = Object.values(S.grade), tally = seen.length ? el('p', { style: 'margin-top:16px;color:var(--dim)', textContent: `Runs done: ${seen.length}. Same as the label, or rightly left open: ${seen.filter(x => x === 1).length}. Close: ${seen.filter(x => x === .5).length}. Unsure: ${seen.filter(x => x === 'unsure').length}.` }) : null;
    const top = [picker(DRILL.length, i, j => S.grade[DRILL[j].run] != null, j => { gradeMode(j); scrollTo({ top: 0 }); }, 'Run'), el('h2', { textContent: d.block }), el('p', { textContent: `This artery was blocked. Grade ${d.area}. If the run does not show enough, say so.` })];
    if (!g) return panel(...top, el('div', { className: 'ask' }, el('h3', { textContent: 'Which TICI grade?' }), gradeAsk(x => { S.grade[d.run] = answerScore(x, d); window.Neurountangled?.tried?.('grade-' + d.run, S.grade[d.run] === 'unsure' ? 0 : S.grade[d.run]); save(); render(x); focusAsk(); nearest(); })), tally);
    const k = answerScore(g, d), j = DRILL.findIndex((x, n) => n > i && S.grade[x.run] == null), nx = j >= 0 ? j : DRILL.findIndex(x => S.grade[x.run] == null);
    panel(...top, el('div', { className: 'ask' }, el('h3', {}, verdict(k, words(d)), ` Dataset label: ${d.grade}`), el('p', { textContent: gaveText(g, k, d) }), el('div', { className: 'btns' }, nx >= 0 ? go('Next run', () => { gradeMode(nx); scrollTo({ top: 0 }); }) : go('Start over', () => { S.grade = {}; save(); gradeMode(0); scrollTo({ top: 0 }); }), go('Try again', () => { render(); }, 'ghost'))), tally);
  };
  render();
}

/* ---------- scale and start ---------- */
const SCALE = [['0', 0, 0, 'No flow past the clot.', '0%'], ['1', 0, 1, 'Contrast gets past the clot, but the brain beyond it does not fill.', 'almost none'], ['2a', 1, 49, 'Less than half of the territory fills.', '1 to 49%'], ['2b', 50, 99, 'More than half fills, but not all.', 'over 50%, under 100%'], ['3', 0, 100, 'The whole territory fills at a normal speed, with no branch missing.', '100%']];
$('bars').replaceChildren(...SCALE.map(([g, a, b, t, r]) => el('div', { className: 'g1' }, el('b', { textContent: g }), el('div', {}, el('p', {}, t + ' ', el('span', { textContent: r })), el('div', { className: 'tr' }, b ? el('i', { style: `left:0;width:${b}%;${a > 1 ? `background:linear-gradient(90deg,var(--act) ${a / b * 100}%,light-dark(#b5b5ba,#8a6a24) 0)` : ''}` }) : null)))), el('p', { style: 'color:var(--dim);font-size:15px;max-width:60ch', textContent: 'The light part of a bar is the range within that grade. These five steps are the labels of the dataset.' }));
const share = () => { const p = +$('sh').value, [a, b] = byShare(p); $('shp').textContent = `${p}%`; $('sha').textContent = a; $('she').textContent = b; $('sh').setAttribute('aria-valuetext', `${p}%, mTICI ${a}, eTICI ${b}`); };
$('sh').oninput = share; share();
const M = { name: nameMode, find: findMode, grade: gradeMode };
function mode(m) { press($('modes'), 'm', m); S.mode = m; save(); const first = { name: PLATES.findIndex(p => S.name[p.id] == null), find: CASES.findIndex(c => S.find[c.id] == null), grade: DRILL.findIndex(d => S.grade[d.run] == null) }[m]; $('runs').hidden = true; M[m](Math.max(0, first)); scrollTo({ top: 0 }); }
$('modes').onclick = e => { const b = e.target.closest('button'); if (b) mode(b.dataset.m); };
mode(M[S.mode] ? S.mode : 'name');
if (['127.0.0.1', 'localhost'].includes(location.hostname)) window.sim = { view, CASES, PLATES, DRILL, mode, findMode, nameMode, gradeMode, stop };
