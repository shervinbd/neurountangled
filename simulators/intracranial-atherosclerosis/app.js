import { SITES, START, TASKS, check, growth, nameOf, outcome, sidesOf, turn, wallOf } from './logic.js?v=20261231side';
import { CASES, LESSONS, REFS, SOURCES } from './content.js?v=20261231side';
import { DEBRIEFS } from './debriefs.js?v=20261231side';
import { SLICES, WALLC, bestSlice, drawCut, drawDwi, drawMra, drawWall, lesions } from './flat.js?v=20261231side';
import { Scene3d } from './scene3d.js?v=20261231side';
const shortCite = t => { const a = t.split('. ')[0].replace(/ \p{Lu}{1,3}(?=,|$)/gu, '').replace(/, et al$/, ' et al.').replace(', ', ' and '); return `${a}, ${(t.match(/\. ((?:19|20)\d\d)(?=[;:.]|$)/) || [])[1]}`; };
const $ = q => document.querySelector(q), panel = $('#panel'), stage = $('#stage'), esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const el = (t, h, c) => { const e = document.createElement(t); if (h != null) e.innerHTML = h; if (c) e.className = c; return e; };
const btn = (t, f, c = 'go') => { const b = el('button', t, c); b.type = 'button'; b.onclick = f; return b; };
const say = t => { $('#live').textContent = ''; setTimeout(() => { $('#live').textContent = t; }, 60); };
const file = f => window.simFiles?.[f] || f, cap = s => s[0].toUpperCase() + s.slice(1), and = L => L.length < 2 ? L[0] || '' : L.slice(0, -1).join(', ') + ' and ' + L.at(-1);
const N = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], many = (n, w) => `${N[n] || n} ${w}${n === 1 ? '' : w.endsWith('ch') ? 'es' : 's'}`;

let mode = 'lab'; const at = { lessons: 0, place: 0, scans: 0 }, LISTS = { place: TASKS, scans: CASES };
const done = Object.fromEntries(Object.entries(LISTS).map(([m, l]) => [m, new Set(l.flatMap((c, i) => window.Neurountangled?.has(c.id) ? [i] : []))]));
const finish = (m, score) => { done[m].add(at[m]); window.Neurountangled?.done(LISTS[m][at[m]].id, score); };

/* ---------- the pictures of the lab ---------- */
const box = el('div', `<div class="glass" id="glass"><div class="top3"><div class="seg" role="group" aria-label="View"><button type="button" data-v="home">Start view</button><button type="button" data-v="front">From the front</button><button type="button" data-v="left">From the left</button></div></div></div><p class="tipline" id="hint">Drag the artery to turn and slide the plaque. Drag next to it to turn the view.</p>
<div class="trio"><figure><canvas id="cut" tabindex="0" role="slider" aria-label="Cut through the artery. Turn the plaque." aria-valuemin="-180" aria-valuemax="180"></canvas><div class="slices" role="group" aria-label="Show the cut as">${[[0, 'Drawing'], [1, 'Wall MRI']].map(([v, t]) => `<button type="button" data-scan="${v}" aria-pressed="${!v}">${t}</button>`).join('')}</div><figcaption><b id="cutt">Cut through the artery</b> <span id="cutcap"></span></figcaption></figure>
<figure><canvas id="mra" role="img"></canvas><figcaption><b>Angiogram</b> <span id="mracap"></span></figcaption></figure>
<figure id="dwifig"><canvas id="dwi" role="img"></canvas><figcaption><b id="dwit">DWI</b> <span id="dwicap"></span></figcaption><div class="slices" role="group" aria-label="Slice"></div></figure></div>`, 'labbox');
box.dataset.img = 'sim';
let view, q = { ...START }, o = outcome(q), slice = 0, slicePick = false, hide = null, scan = false;
const showScan = v => { scan = v; box.querySelectorAll('[data-scan]').forEach(b => b.setAttribute('aria-pressed', !!+b.dataset.scan === v)); render(true); };
const blank = out => ({ ...out, st: Object.fromEntries(out.list.map(b => [b.id, 'open'])), shut: [], risk: [], deep: [], emboli: false, low: false, ways: [] });
function render(keepSlice) {
  o = outcome(q); const seen = hide ? blank(o) : o; if (view) view.set(q, seen); scan ? drawWall($('#cut'), q) : drawCut($('#cut'), q, seen); drawMra($('#mra'), q);
  const goal = hide ? { ...START, site: hide.site, ...hide.start, ...hide.show } : q, L = lesions(goal, hide ? outcome(goal) : o); if (!keepSlice && !slicePick) slice = bestSlice(goal, L);
  drawDwi($('#dwi'), goal, L, slice).catch(() => {});
  const S = SLICES[q.site], bar = $('#dwifig .slices'); if (bar.dataset.site !== q.site) { bar.dataset.site = q.site; bar.replaceChildren(...S.map((s, i) => { const b = btn(i + 1, () => { slice = i; slicePick = true; render(true); }, ''); b.setAttribute('aria-label', s[2]); return b; })); }
  [...bar.children].forEach((b, i) => b.setAttribute('aria-pressed', i === slice)); $('#dwicap').textContent = S[slice][2] + (hide ? '. This is the infarct to explain.' : L.length ? '' : '. No infarct.'); $('#dwit').textContent = hide ? 'DWI of the patient' : 'DWI';
  const wall = wallOf(q.site, q.angle); $('#cutcap').textContent = q.where !== 'parent' ? 'The wall is clean.' : q.arc === 'round' ? 'Plaque all the way round.' : `Plaque on the ${wall} wall.`; $('#cutt').textContent = scan ? 'Simulated wall MRI, T1' : 'Cut through the artery'; if (scan) $('#cutcap').textContent = q.where !== 'parent' ? 'The wall looks normal. The branches are too fine to see here.' : $('#cutcap').textContent + ' ' + grown(); const c = $('#cut'); c.setAttribute('aria-valuenow', q.angle); c.setAttribute('aria-valuetext', wall + ' wall');
  $('#mracap').textContent = { normal: 'No stenosis.', mild: `Mild stenosis, ${q.narrow}%.`, moderate: `Moderate stenosis, ${q.narrow}%.`, severe: `Severe stenosis, ${q.narrow}%.` }[o.angiogram]; $('#mra').setAttribute('aria-label', 'Simulated MR angiogram. ' + $('#mracap').textContent); $('#dwi').setAttribute('aria-label', 'Simulated DWI. ' + $('#dwicap').textContent);
  if (view) view.cv.setAttribute('aria-label', `3D ${SITES[q.site].name}. ${$('#cutcap').textContent} Left and right arrow keys turn the plaque, up and down slide it.`);
}
const grown = () => { const { whole, channel } = growth(q), n = Math.round(channel * 100); return `The whole artery has ${whole.toFixed(1)} times its healthy area (dashed ring). ${n > 97 ? 'The channel is as wide as in health.' : `The channel has ${n}% of its healthy area.`}`; };
const change = (d, redo) => { if ('site' in d && d.site !== q.site) { const L0 = SITES[q.site].length, L1 = SITES[d.site].length; d = { pos: Math.round(q.pos / L0 * L1 * 2) / 2, vary: 0, ...d }; slicePick = false; } if (!('torn' in d || 'weak' in d) || Object.keys(d).length > 1) slicePick = false; q = { ...q, ...d }; render(); mode === 'lab' ? labPanel(redo) : placeSync(redo); };
const drag = (angle, pos) => change({ angle, pos: Math.round(pos * 2) / 2 });
{ const c = box.querySelector('#cut'); let on = false; const f = e => { const r = c.getBoundingClientRect(), x = e.clientX - r.left - r.width * (scan ? WALLC / 300 : .5), y = e.clientY - r.top - r.height / 2; change({ angle: turn(Math.round(Math.atan2(x, q.site === 'basilar' ? y : -y) * 180 / Math.PI)) }); };
  c.onpointerdown = e => { on = true; c.setPointerCapture(e.pointerId); f(e); }; c.onpointermove = e => { if (on) f(e); }; c.onpointerup = c.onpointercancel = () => { on = false; };
  c.onkeydown = e => { const k = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }[e.key]; if (k) { e.preventDefault(); change({ angle: turn(q.angle + k) }); } }; }
box.querySelectorAll('[data-scan]').forEach(b => { b.onclick = () => showScan(!!+b.dataset.scan); });
box.querySelectorAll('[data-v]').forEach(b => { b.onclick = () => { if (!view) return; const v = b.dataset.v; v === 'home' ? view.home() : v === 'front' ? view.view(0, 1.5) : view.view(1.57, 1.5); }; });
function showLab() { stage.replaceChildren(box); if (!view) { try { view = new Scene3d($('#glass'), { onDrag: drag }); window.simView = view; } catch { $('#glass').innerHTML = '<p class="no3d">This browser cannot show the 3D view. The cut below still works: drag it to turn the plaque.</p>'; } } }

/* ---------- controls, shared by the lab and the first practice ---------- */
const seg = (name, list, key) => `<fieldset><legend>${name}</legend><div class="segs">${list.map(([v, t]) => `<button type="button" data-k="${key}" data-val="${v}" aria-pressed="${q[key] === v}">${t}</button>`).join('')}</div></fieldset>`;
const range = (name, key, a, b, s, out) => `<label>${name} <output id="o-${key}">${out}</output><input type="range" data-k="${key}" min="${a}" max="${b}" step="${s}" value="${q[key]}"></label>`;
const along = () => { const [a, b] = SITES[q.site].ends, L = SITES[q.site].length; return q.pos < L * .34 ? `near the ${a.toLowerCase()}` : q.pos > L * .66 ? `near the ${b.toLowerCase()}` : 'middle'; };
const outs = () => ({ angle: q.arc === 'round' && q.where === 'parent' ? 'all round' : wallOf(q.site, q.angle), pos: along(), len: q.len + ' mm', narrow: q.narrow + '%' });
function controls(site) {
  const f = el('div', '', 'lab'), u = outs(), par = q.where === 'parent';
  f.innerHTML = (site ? seg('Artery', [['basilar', 'Basilar'], ['mca', 'Middle cerebral (M1)']], 'site') : '') + seg('Where is the disease?', [['parent', 'Parent artery'], ['mouth', 'Branch mouth'], ['deep', 'Deep in the branch']], 'where')
    + range(par ? 'Turn the plaque' : 'Which wall', 'angle', -180, 180, 1, u.angle) + range('Slide along the artery', 'pos', 0, SITES[q.site].length, .5, u.pos)
    + (par ? range('Narrowing', 'narrow', 0, 90, 5, u.narrow) + seg('Width', [['narrow', 'Narrow'], ['side', 'Wide'], ['round', 'All round']], 'arc') + range('Length', 'len', 4, 20, 1, u.len) + `<label class="chk"><input type="checkbox" data-k="torn" ${q.torn ? 'checked' : ''}> The surface is torn</label><label class="chk"><input type="checkbox" data-k="weak" ${q.weak ? 'checked' : ''}> Collaterals are weak</label>` : '<p class="fine">The marker chooses the nearest branch.</p>');
  f.addEventListener('input', e => { const i = e.target, k = i.dataset.k; if (!k) return; change({ [k]: i.type === 'checkbox' ? i.checked : +i.value }); });
  f.addEventListener('click', e => { const b = e.target.closest('button[data-k]'); if (!b) return; change({ [b.dataset.k]: b.dataset.val }, b.dataset.k); }); return f;
}
function sync(f) { const u = outs(); for (const k in u) { const i = f.querySelector(`[data-k="${k}"]`), t = f.querySelector('#o-' + k); if (i && document.activeElement !== i) i.value = q[k]; if (i) i.setAttribute('aria-valuetext', u[k]); if (t) t.textContent = u[k]; } for (const b of f.querySelectorAll('button[data-k]')) b.setAttribute('aria-pressed', q[b.dataset.k] === b.dataset.val); for (const i of f.querySelectorAll('[type=checkbox]')) i.checked = q[i.dataset.k]; }

/* ---------- 1. the lab ---------- */
const LIMITS = '<p class="fine">A drawing with simple rules. The limits for closing a branch, for low flow and for a normal angiogram were chosen for teaching. So was the amount of outward growth.</p>';
function tell() {
  const R = [], b = o.shut, S = q.site === 'basilar', side = s => and(sidesOf(s)), n = b.length;
  R.push(['Branches', n || o.deep.length ? n ? `${cap(many(n, 'branch'))} closed${o.risk.length ? `, ${many(o.risk.length, 'more branch')} partly covered` : ''}.` : `${cap(nameOf(o.deep[0]))}: closed deep in the brain. Its mouth is open.` : o.risk.length ? `${cap(many(o.risk.length, 'branch'))} partly covered but open.` : 'All open.', n ? 'bad' : o.risk.length || o.deep.length ? 'near' : 'ok']);
  const inf = []; if (n) { const para = b.filter(x => x.kind === 'paramedian'), lat = b.filter(x => x.kind !== 'paramedian'); if (S) { if (para.length) inf.push(`${side(para)} pons, next to the midline and up to the front surface`); if (lat.length) inf.push(`${side(lat)} side of the pons`); } else inf.push(`left ${b.some(x => x.kind === 'lateral') ? 'putamen and the white matter above it' : 'deep basal ganglia'}, tall, over several slices`); }
  if (o.deep.length) inf.push(`small and deep in the ${S ? o.deep[0].side + ' pons' : 'left basal ganglia'}, away from the surface`); if (o.emboli) inf.push(`scattered in ${SITES[q.site].far}`); if (o.low) inf.push(S ? 'border zones of the cerebellum and the far end of the basilar territory' : 'a row in the border zone');
  R.push(['Infarct', inf.length ? cap(inf.join('. Also ')) + '.' : 'None in this model.', inf.length ? 'bad' : 'ok']);
  const why = { ostial: 'The plaque covers the mouth of a branch.', mouth: 'Branch atheromatous disease: a small plaque in the first part of the branch.', deep: 'Small vessel disease.', emboli: 'Artery-to-artery embolism.', low: 'Low flow beyond a severe stenosis.' };
  R.push(['Mechanism', o.ways.length ? o.ways.map(w => why[w]).join(' ') : 'A silent plaque.', '']);
  R.push(['Angiogram', o.angiogram === 'normal' ? o.ways.length ? 'Looks normal. An angiogram would miss this.' : q.where === 'parent' ? 'Looks normal. The plaque grows outward.' : 'Looks normal.' : `${cap(o.angiogram)} stenosis. It does not show which wall the plaque is on, or the mouths of the branches.`, '']);
  return R;
}
const TRY = [['Plaque over a mouth', { site: 'basilar', where: 'parent', angle: -28, pos: 20.5, len: 7, arc: 'narrow', narrow: 5, torn: false, weak: false }], ['Emboli', { site: 'mca', where: 'parent', angle: 200, pos: 10, len: 9, arc: 'narrow', narrow: 50, torn: true, weak: false }], ['Low flow', { site: 'mca', where: 'parent', angle: 200, pos: 10, len: 8, arc: 'narrow', narrow: 80, torn: false, weak: true }], ['Small vessel disease', { site: 'mca', where: 'deep', angle: 30, pos: 11 }]];
let labF, labKey;
function labPanel(redo) {
  const key = q.site + q.where; if (redo || key !== labKey || !labF?.isConnected) {
    labKey = key; const had = redo && document.activeElement?.dataset?.val; panel.replaceChildren(el('h2', 'Turn the plaque'), el('p', 'The same plaque can be silent on one wall and cause a stroke on another. Turn it and watch the branches.'));
    const t = el('div', '<span>Examples</span>', 'try'); TRY.forEach(([n, s]) => t.append(btn(n, () => change({ vary: 0, ...s }, 'x'), ''))); labF = controls(true); panel.append(el('div', '', 'res'), labF, t);
    panel.append(btn(q.vary ? 'Next person' : 'Another person’s branches', () => { q.vary = q.vary % 9 + 1; change({ vary: q.vary }, 'x'); say('The branches moved.'); }, 'ghost'), el('p', q.vary ? 'The mouths have moved a little, as they do from one person to another.' : 'The mouths lie a little differently in every person.', 'fine'));
    if (had) labF.querySelector(`[data-val="${had}"]`)?.focus({ preventScroll: true }); }
  sync(labF); panel.querySelector('.res').innerHTML = '<dl>' + tell().map(([a, b, c]) => `<dt>${a}</dt><dd class="${c}">${b}</dd>`).join('') + '</dl>' + LIMITS;
}

/* ---------- 2. lessons ---------- */
const pics = (list, quiz) => { const d = el('div', '', 'pics' + (list.length > 1 ? ' two' : '')); for (const [f, t, s] of list) { const wide = /^(far|near)-dwi$/.test(f), g = el('figure', `<div class="im"><img src="${file(`real/${f}.webp`)}" alt="${esc(t)}" decoding="async"></div><figcaption>${esc(t)}</figcaption>`, wide ? 'wide' : ''); d.append(g); } return d; };
const credit = list => el('p', 'Source: ' + [...new Set(list.map(p => p[2]))].map(k => `<a href="${SOURCES[k][1]}">${SOURCES[k][0]}</a>, ${SOURCES[k][2]}`).join('; ') + '. Cropped.', 'cred');
const real = (...n) => { const d = el('div', '', 'realbox'); d.dataset.img = 'real'; d.append(...n); stage.replaceChildren(d); };
function lessonPanel() {
  const i = at.lessons, l = LESSONS[i], pick = el('div', '', 'pick wide'); LESSONS.forEach((x, j) => { const b = btn(x.t, () => { at.lessons = j; lessonPanel(); }, ''); b.setAttribute('aria-pressed', i === j); pick.append(b); });
  real(pics(l.pics), credit(l.pics));
  const refs = el('p', 'Based on: ' + l.ref.map(r => `<a href="https://doi.org/${REFS[r][1]}">${shortCite(REFS[r][0])}</a>`).join('; '), 'fine');
  panel.replaceChildren(pick, el('h2', l.t), ...l.p.map(t => el('p', t)), el('p', l.tip, 'tip'), btn('Show it in the lab', () => { set('lab'); change({ ...START, ...l.lab }, 'x'); showScan(!!l.scan); say(l.go); $('.viewer').scrollIntoView({ block: 'nearest' }); }), el('p', l.go + '.', 'fine'), refs);
}

/* ---------- 3. place the plaque ---------- */
let P;
const chips = m => { const d = el('div', '', 'pick'); d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'Cases'); LISTS[m].forEach((c, i) => { const b = btn(i + 1, () => { at[m] = i; m === 'place' ? placeStart() : scanStart(); }, done[m].has(i) ? 'done' : ''); b.setAttribute('aria-label', `Case ${i + 1}${done[m].has(i) ? ', done' : ''}`); b.setAttribute('aria-pressed', i === at[m]); d.append(b); }); return d; };
function placeStart() { const t = TASKS[at.place]; P = { t, tries: 0 }; hide = t; slicePick = false; q = { ...START, site: t.site, ...t.start }; render(); placePanel(); }
const MISS = { where: 'The disease is in a different place. Look at the size and depth of the infarct.', branch: 'The branch that feeds this infarct is still open.', extra: 'Branches close that feed tissue without an infarct.', angiogram: 'The artery is too narrow. The angiogram was normal.', low: 'The flow is still high enough. Low flow needs a severe stenosis and weak collaterals.', emboli: 'Nothing sends clot downstream yet.', 'no-emboli': 'This plaque also sends emboli downstream.', 'no-low': 'This also causes low flow in the border zone.' };
function placePanel(redo) {
  const t = P.t, ask = el('div', `<h3>${t.ask}</h3>`, 'ask'); panel.replaceChildren(chips('place'), el('h2', t.title), ask);
  if (!P.over) { labF = controls(false); if (P.miss) { const m = el('ul', P.miss.map(x => `<li>${MISS[x]}</li>`).join(''), 'miss'); m.setAttribute('role', 'status'); ask.append(el('p', 'Not yet.', 'v bad'), m); }
    ask.append(labF, el('div', '', 'btns')); ask.lastChild.append(btn('Check', placeCheck)); if (P.tries > 1) ask.lastChild.append(btn('Show the answer', () => placeEnd(0), 'ghost')); if (redo) labF.querySelector(`[data-val="${q[redo]}"]`)?.focus({ preventScroll: true }); sync(labF); }
  else { ask.append(el('p', P.score === 1 ? 'Right, on the first try.' : P.score ? 'Right.' : 'The answer is in the picture.', 'v ' + (P.score ? 'ok' : 'near')), el('p', t.why)); const r = el('div', '<dl>' + tell().map(([a, b, c]) => `<dt>${a}</dt><dd class="${c}">${b}</dd>`).join('') + '</dl>' + LIMITS, 'res'); ask.append(r, nextRow('place', placeStart)); }
}
const placeSync = redo => { if (P.over) return placePanel(); if (redo) placePanel(redo); else sync(labF); };
function placeCheck() { const r = check(P.t, q); P.tries++; if (r.ok) return placeEnd(P.tries === 1 ? 1 : P.tries === 2 ? .7 : .4); P.miss = [...new Set(r.miss)]; placePanel(); say('Not yet. ' + P.miss.map(x => MISS[x]).join(' ')); panel.querySelector('.miss').scrollIntoView({ block: 'nearest' }); }
function placeEnd(s) { P.over = true; P.score = s; finish('place', s); hide = null; if (!s) q = { ...START, site: P.t.site, ...P.t.start, ...P.t.show }; slicePick = false; render(); placePanel(); say((s ? 'Right. ' : '') + P.t.why); }
function nextRow(m, start) { const d = el('div', '', 'btns'), L = LISTS[m]; if (at[m] < L.length - 1) d.append(btn('Next case', () => { at[m]++; start(); $('.viewer').scrollIntoView({ block: 'nearest' }); })); else d.append(el('p', m === 'place' ? 'That was the last one. The real scans are in the next tab.' : 'That was the last case.', 'end')); d.append(btn('Try again', start, 'ghost')); return d; }

/* ---------- 4. read the scans ---------- */
let C;
// a fixed shuffle, with "both" and the like last
const order = (s, seed) => { let x = seed * 7919 + 13; const r = () => (x = x * 16807 % 2147483647) / 2147483647, k = s.o.map((t, i) => [/^(Both|Either|Every|It does|Infarcts in both|Nothing|Yes|No$)/.test(t) ? 1 + i : r() * .9, i]); return (s.o.length < 3 || /^(Person|Ventral)/.test(s.o[0]) ? k.map((_, i) => i) : k.sort((a, b) => a[0] - b[0]).map(a => a[1])); };
function scanStart() { C = { c: CASES[at.scans], i: 0, log: [], marks: [], picks: [], more: false }; scanDraw(); }
function scanDraw() {
  const { c } = C, step = c.steps[C.i]; if (step?.more) C.more = true; const list = [...(C.more ? c.more || [] : []), ...c.pics]; if (C.shown !== C.more) { C.shown = C.more; real(pics(list), credit(list)); }
  panel.replaceChildren(chips('scans'), el('h2', `Case ${at.scans + 1}`), el('p', c.who));
  if (C.log.length) panel.append(el('ul', C.log.join(''), 'ans'));
  if (step) { const a = el('div', `<h3>${step.q}</h3>`, 'ask'), d = el('div', '', 'opts'); for (const k of order(step, at.scans * 5 + C.i + 1)) d.append(btn(esc(step.o[k]), () => answer(k), '')); a.append(d); panel.append(a); }
  else { const n = C.marks.filter(Boolean).length, e = el('div', `<h3>${c.name}</h3><p>${n} of ${C.marks.length} right.</p>`, 'ask'); e.append(C.brief ||= window.Neurountangled?.graded?.({ id: c.id, ...DEBRIEFS[c.id] }, c.steps.map((s, i) => [s.q, s.o[C.picks[i]], s.o[s.a]]), 'Nothing. You answered every question correctly.') || '', nextRow('scans', scanStart)); panel.append(e); }
}
function answer(k) {
  const s = C.c.steps[C.i], ok = k === s.a; C.marks.push(ok); C.picks.push(k); C.log.push(`<li><h3>${s.q}</h3><p class="v ${ok ? 'ok' : 'bad'}">${ok ? 'Right' : 'Not quite'}: ${esc(s.o[s.a])}</p>${ok ? '' : `<p>You chose: ${esc(s.o[k])}</p>`}<p>${s.e}</p></li>`); C.i++; const m = C.more;
  if (C.i >= C.c.steps.length) { if (C.c.more) C.more = true; finish('scans', C.marks.filter(Boolean).length / C.marks.length); } scanDraw(); say(`${ok ? 'Right' : 'Not quite'}. ${s.e}`);
  const h = panel.querySelector('.ask h3'); h.tabIndex = -1; h.focus({ preventScroll: true }); (C.more && !m && innerWidth < 1000 ? $('.viewer') : panel.querySelector('.ans li:last-child')).scrollIntoView({ block: 'start', behavior: 'smooth' });
}

/* ---------- tabs ---------- */
function set(m, push = true) {
  mode = m; document.querySelectorAll('#modes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m)); $('.work').classList.toggle('labwork', m === 'lab' || m === 'place'); if (push) history.replaceState(null, '', '#' + m);
  if (m === 'lab') { hide = null; slicePick = false; showLab(); render(); labPanel('x'); } if (m === 'place') { showLab(); placeStart(); } if (m === 'lessons') lessonPanel(); if (m === 'scans') scanStart();
}
document.querySelectorAll('#modes button').forEach(b => { b.onclick = () => set(b.dataset.m); });
const h = location.hash.slice(1); set(['lab', 'lessons', 'place', 'scans'].includes(h) ? h : 'lab', false);
document.fonts?.ready.then(() => { if (box.isConnected) render(true); });
