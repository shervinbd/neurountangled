// Page logic: the patients and their clues, the sign comparisons, the voices and the sources.
{
const $ = i => document.getElementById(i), el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const save = (k, v) => { try { localStorage.setItem('mimic-' + k, JSON.stringify(v)); } catch { } }, read = (k, d) => { try { return JSON.parse(localStorage.getItem('mimic-' + k)) ?? d; } catch { return d; } };
const S = Stage($('gl'), () => { $('load').hidden = false; $('lt').textContent = 'The 3D view stopped. Reload the page to start it again.'; $('lp').hidden = true; });
let P = null, talkT = [];
const HE = { m: { He: 'He', His: 'His', who: 'Man' }, f: { He: 'She', His: 'Her', who: 'Woman' } }, he = c => HE[(c && c.sex) || 'm'];
const sides = c => { $('sr').textContent = he(c).His + ' right'; $('sl').textContent = he(c).His + ' left'; };

/* ---------- voices ---------- */
const SND = window.Neurountangled?.sound; let muted = SND ? SND.off : read('muted', false); const au = new Audio(); au.muted = muted; let clip = null, clipT = 0;
// The lips move only for the patient's own lines, not for the examiner (doc) or a witness (wit).
S.mouth = () => { if (!clip || clip.startsWith('doc') || clip.includes('-w-')) return 0; const e = VOICE[clip] || '', t = au.paused || muted ? (performance.now() - clipT) / 1000 : au.currentTime; return +(e[Math.floor(t * 20)] || 0); };
const len = k => (VOICE[k] || '').length / 20;
let bytes = null; const urls = {};
// Some storage adds a tag at the start of voice.mp3, which moves every clip by the same number of bytes.
const CLIP_BYTES = Object.values(VOICE_AT).reduce((n, r) => n + r[1], 0);
const clipUrl = k => { const r = VOICE_AT[k]; if (!bytes || !r) return ''; const add = bytes.length - CLIP_BYTES, a = r[0] ? r[0] + add : 0; return urls[k] = urls[k] || URL.createObjectURL(new Blob([bytes.subarray(a, r[0] + add + r[1])], { type: 'audio/mpeg' })); };
const voices = fetch('voice.mp3?v=261226k').then(r => { if (!r.ok) throw Error('voice ' + r.status); return r.arrayBuffer(); }).then(b => { bytes = new Uint8Array(b); }).catch(e => { console.error(e); $('mute').title = 'The voices could not be loaded'; });
function play(k) { clip = k; clipT = performance.now(); if (!VOICE[k]) return; SND?.hint(true); const u = clipUrl(k); if (!u) return; au.src = u; au.play().catch(() => { }); }
const later = (f, s) => talkT.push(setTimeout(f, s * 1000)), hush = () => { talkT.forEach(clearTimeout); talkT = []; au.pause(); clip = null; $('talk').textContent = ''; };
function bubble(c, t) { const p = document.createElement('p'); p.className = c; p.textContent = t; const b = $('talk'); if (c === 'd') b.textContent = ''; else b.querySelectorAll('p:not(.d)').forEach(x => x.remove()); b.append(p); }
const clean = t => t.replace(/\s*\[[\d.]+\]\s*/g, ' ').trim();

/* ---------- opening a clue ---------- */
function counter(r) { const c = $('count'), n = r.count; c.hidden = false; let done = false; const tick = () => { if (S.act !== r) { c.hidden = !done; return; } const h = S.clock - r.t0 - r.rel; if (h < 0) c.innerHTML = '<small>You place it</small>'; else { const v = Math.min(r.fall, h); c.innerHTML = `${Math.floor(v)}<small>${h >= r.fall && r.fall < n ? 'on the bed' : 'seconds'}</small>`; if (h > r.fall) done = true; } requestAnimationFrame(tick); }; tick(); }
// How hard the heel pushes into the examiner's hand.
function gauge(r) { const c = $('press'); c.hidden = false; const tick = () => { if (S.act !== r) return; const T = S.clock - r.t0, v = Math.max(0, r.press(T)); c.querySelector('i').style.width = Math.min(100, v * 100) + '%'; c.querySelector('p').textContent = T < r.lift - .4 ? he(P).He + ' tries to push this heel down' : he(P).He + ' lifts the other leg'; requestAnimationFrame(tick); }; tick(); }
const clear = () => { hush(); $('count').hidden = $('press').hidden = true; $('who').hidden = true; $('when').hidden = true; };
// Findings that change carry the time at which they were found, so that a later clue does not seem to undo an earlier one.
const when = (c, q) => q.g === 'story' ? '' : q.at || c.now || '';
function showClue(c, i) {
  const q = c.clues[i]; clear(); S.patient(q.set ? { ...c, f: { ...c.f, ...q.set } } : c); let r = null;
  if (q.do) { r = S.run(...q.do); if (r.count) counter(r); if (r.press) gauge(r); } else { r = S.run(q.wsay || !q.ask ? 'gaze' : 'talk'); if (!q.ask) S.view('whole'); }
  let t = 0; if (q.ask) { play('doc-' + q.ask); bubble('d', ASK[q.ask]); t = len('doc-' + q.ask) + .3; }
  if (q.ask === 'hoover') later(() => { play('doc-hoover2'); bubble('d', ASK.hoover2); }, r.lift - 1.9);
  if (q.do && ['touch', 'field', 'pin'].includes(q.do[0])) t = Math.max(t, (r.at || 1) + .5); if (q.do && q.do[0] === 'whose') t = Math.max(t, 2);
  if (q.say || q.wsay) { const id = `${c.id}-${q.wsay ? 'w-' : ''}${q.ask}`; later(() => { if (q.wsay) { $('who').textContent = c.witn; $('who').hidden = false; } if (VOICE[id]) play(id); bubble('p', clean(q.say || q.wsay)); }, t); }
  else if (q.ask === 'hi') later(() => bubble('n', '(no answer)'), t + .6);
  if (when(c, q)) { $('when').textContent = when(c, q); $('when').hidden = false; }
  if (q.g === 'tests') bubble('p', q.t + ': ' + q.see);
}

/* ---------- patients ---------- */
const GR = { story: 'Ask', exam: 'Examine', tests: 'Tests' };
let ex = null, done = read('done', {});
window.Neurountangled?.load(Object.entries(done).map(([id, v]) => [id, v === 1 ? 1 : 0]));
const shortCite = t => { const a = t.split('. ')[0].replace(/ \p{Lu}{1,3}(?=,|$)/gu, '').replace(/, et al$/, ' et al.').replace(', ', ' and '); return `${a}, ${(t.match(/\. ((?:19|20)\d\d)(?=[;:.]|$)/) || [])[1]}`; };
const DOI = k => { const u = REFS[k][1]; return u.startsWith('http') ? u : 'https://doi.org/' + u; }, short = k => shortCite(REFS[k][0]);
const link = k => `<a href="${DOI(k)}">${short(k)}</a>`, links = a => a ? ' ' + a.map(link).join('; ') : '';
const twin = c => CASES.find(x => x.pair === c.pair && x !== c);
function begin(c) { ex = { c, marks: {}, cur: null, ans: null }; P = c; clear(); sides(c); S.patient(c); S.view('whole'); draw(); up(); }
const up = () => { if (innerWidth < 900) scrollTo(0, 0); else $('panel').scrollTop = 0; };
function lobby(p) {
  p.append(el(`<div><h2>Stroke or mimic?</h2><p class="mut" style="margin-top:6px">Ten patients, all sent in as a possible stroke. Open the clues, decide which way each one points, then say what explains the whole picture. They come in pairs that look alike.</p></div>`), el('<p class="note">These patients are already being assessed as possible strokes. Working out a mimic must not delay that.</p>'));
  for (const k in PAIRS) { const w = el(`<section class="pair"><h3>${PAIRS[k].t}</h3><p class="mut">${PAIRS[k].s}</p><div class="pick"></div></section>`), order = CASES.filter(c => c.pair === k); if (k === 'B' || k === 'E') order.reverse();
    for (const c of order) { const b = el(`<button>${c.title}<small>Age ${c.age}${done[c.id] ? ` · <b>${done[c.id] === 1 ? 'explained' : 'seen'}</b>` : ''}</small></button>`); b.onclick = () => begin(c); w.lastChild.append(b); } p.append(w); }
  p.append(el(`<p class="mut">About one in four people sent in with a suspected stroke turns out to have something else. ${link('jonesm')} This simulator is about recognition. It does not cover treatment, and it cannot tell you that a real patient has no stroke.</p>`), el('<p class="mut">All five strokes here are ischemic. Bleeding in the brain can look the same, so in a real patient imaging has to exclude it. A TIA can clear on its own, so recovery does not settle the question.</p>'), el('<p class="mut">For education only. Do not use it to care for a patient.</p>'));
}
function markRow(q, i) {
  const got = ex.marks[i], w = el('<div class="mark" role="group" aria-label="Which way does this clue point?"></div>');
  for (const v of [-1, 0, 1]) { const b = el(`<button aria-pressed="${got === v}">${LEAN[v]}</button>`); if (got !== undefined) { b.disabled = true; if (v === q.lean) b.classList.add('good'); else if (got === v) b.classList.add(fair(q, v) ? 'good' : 'bad'); } b.onclick = () => { ex.marks[i] = v; draw(); }; w.append(b); }
  return w;
}
function clueCard(q, i, quiet) {
  const got = ex.marks[i], d = el(`<section class="clue"><h3>${q.t}</h3>${when(ex.c, q) ? `<p class="when">${when(ex.c, q)}</p>` : ''}<p class="see">${q.see}</p></section>`); if (quiet) { d.append(el(`<p><b>${LEAN[q.lean]}.</b> ${q.why}${links(q.ref)}</p>`)); return d; }
  if (got === undefined) d.append(el('<p class="mut">On its own, which way does this point?</p>'));
  d.append(markRow(q, i)); if (got !== undefined) { const ok = fair(q, got), same = got === q.lean; d.append(el(`<div class="fb ${ok ? '' : 'no'}" role="status"><b>${same ? 'Yes.' : ok ? `That is a fair reading. Most would say: ${LEAN[q.lean].toLowerCase()}.` : LEAN[q.lean] + '.'}</b> ${q.why}${links(q.ref)}</div>`)); }
  return d;
}
function board() {
  const { c, marks } = ex, w = el('<div class="board" aria-label="Clues so far, with corrections"></div>'); for (const v of [-1, 0, 1]) { const l = c.clues.map((q, i) => [q, i]).filter(([q, i]) => marks[i] !== undefined && place(q, marks[i]) === v); w.append(el(`<div class="c${v}"><p>${LEAN[v]} <b>${l.length}</b></p>${l.map(([q, i]) => `<span>${q.t}${fair(q, marks[i]) ? '' : `<em>You said: ${LEAN[marks[i]].toLowerCase()}</em>`}</span>`).join('')}</div>`)); }
  const b = el('<section><h3>Your clues so far, corrected</h3></section>'); b.append(w); return b;
}
// The learner's own answers beside the corrected ones.
function own() {
  const { c, marks, ans } = ex, l = c.clues.map((q, i) => [q, marks[i]]).filter(([, v]) => v !== undefined), n = l.filter(([q, v]) => fair(q, v)).length;
  return el(`<section><h3>Your answers</h3><p class="mut">${n} of ${l.length} clues sorted in a fair way.</p><table class="cmp mine"><tr><th></th><th>You</th><th>Most would say</th></tr><tr class="${right(c, ans) ? '' : 'no'}"><th>Best explanation</th><td>${DX[ans]}</td><td>${DX[c.dx]}</td></tr>${l.map(([q, v]) => `<tr class="${fair(q, v) ? '' : 'no'}"><th>${q.t}</th><td>${LEAN[v]}${v !== q.lean && fair(q, v) ? ' (also fair)' : ''}</td><td>${LEAN[q.lean]}</td></tr>`).join('')}</table></section>`);
}
function draw() {
  const p = $('panel'), keep = document.activeElement && p.contains(document.activeElement); p.textContent = ''; if (tab === 'signs') return signs(p); if (!ex) return lobby(p);
  const { c, marks, cur, ans } = ex, n = Object.keys(marks).length;
  { const h = el(`<div class="chart"><p><b>${he(c).who}, ${c.age}</b> · ${c.title}</p><p class="mut">${c.intro}</p></div>`), b = el('<button class="back">All patients</button>'); b.onclick = () => { ex = null; idle(); draw(); up(); }; p.append(b, h); }
  if (ans) return reveal(p);
  for (const g in GR) { const l = c.clues.map((q, i) => [q, i]).filter(([q]) => q.g === g); if (!l.length) continue; const w = el(`<div><h3>${GR[g]}</h3><div class="row act"></div></div>`); for (const [q, i] of l) { const b = el(`<button class="${cur === i ? 'now' : marks[i] !== undefined ? 'did' : ''}">${q.t}${q.need && marks[i] === undefined ? '<small>needed</small>' : ''}</button>`); b.onclick = () => { ex.cur = i; showClue(c, i); draw(); const k = p.querySelector('.clue'); if (k) k.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }; w.lastChild.append(b); } p.append(w); }
  if (cur !== null) p.append(clueCard(c.clues[cur], cur)); if (n) p.append(board());
  const left = lacking(c, marks), more = Math.max(0, NEED_CLUES - n), ready = !left.length && !more;
  const w = el(`<section class="ask"><h2>What explains this best?</h2><p class="mut">${ready ? (n < c.clues.length ? `${c.clues.length - n} ${c.clues.length - n === 1 ? 'clue is' : 'clues are'} still closed. You can open ${c.clues.length - n === 1 ? 'it' : 'them'} first.` : 'You have opened everything.') : `Before you answer, ${left.length ? `sort the clues marked needed: ${left.map(q => q.t.replace('?', '')).join('; ')}.` : ''}${more ? `${left.length ? ' In all, s' : ' s'}ort at least ${NEED_CLUES} clues. ${n} done.` : ''}`}</p><div class="row act"></div></section>`);
  for (const k in DX) { const b = el(`<button>${DX[k]}</button>`); b.disabled = !ready; b.onclick = () => { ex.ans = k; done[c.id] = right(c, k) ? 1 : done[c.id] || 2; save('done', done); window.Neurountangled?.done(c.id, right(c, k) ? 1 : 0); clear(); S.stop(); S.patient(c); S.view('whole'); draw(); up(); }; w.lastChild.append(b); } p.append(w);
  if (keep && cur !== null) { const b = p.querySelector(marks[cur] === undefined ? '.mark button' : '.act .now'); if (b) b.focus({ preventScroll: true }); }
}
function reveal(p) {
  const { c, marks, ans } = ex, same = ans === c.dx, ok = right(c, ans), o = twin(c), miss = c.clues.filter((q, i) => marks[i] === undefined), traps = c.clues.filter(q => q.trap), key = c.clues.filter(q => !q.trap && (isStroke(c.dx) ? q.lean < 0 : q.lean > 0));
  p.append(el(`<h2>${same ? `${DX[c.dx]} fits best` : ok ? `${DX[ans]} is right, and the seizure belongs to it` : `${DX[ans]} is not the best fit`}</h2>`), el(`<div class="dx"><p>${DX[c.dx]}</p><p>${c.written}</p></div>`));
  p.append(own());
  p.append(el(`<section><h3>What pointed there</h3><ul class="pts">${key.map(q => `<li><b>${q.t.replace('?', '')}:</b> ${q.see}</li>`).join('')}</ul></section>`));
  if (traps.length) p.append(el(`<section><h3>What could mislead</h3><ul class="pts">${traps.map(q => `<li><b>${q.t.replace('?', '')}:</b> ${q.see}</li>`).join('')}</ul></section>`));
  p.append(el(`<div class="open"><p><b>What stays open</b></p><p>${c.open}${links(c.oref)}</p></div>`));
  if (miss.length) { const d = el(`<details><summary>Clues you did not open (${miss.length})</summary></details>`); miss.forEach(q => d.append(clueCard(q, 0, 1))); p.append(d); }
  if (done[o.id]) { const [a, b] = CASES.filter(x => x.pair === c.pair); p.append(el(`<table class="cmp"><caption>The two patients side by side</caption><tr><th></th><th>${DX[a.dx]}</th><th>${DX[b.dx]}</th></tr>${PAIRS[c.pair].rows.map(r => `<tr><th>${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</table>`)); }
  const f = el('<div class="row"></div>'), b1 = el(`<button class="go">${done[o.id] ? 'See' : 'Now see'} the look-alike</button>`), b2 = el('<button>All patients</button>'); b1.onclick = () => begin(o); b2.onclick = () => { ex = null; idle(); draw(); up(); }; f.append(b1, b2); p.append(f);
}

/* ---------- signs side by side ---------- */
const BASE = { skin: 1, hair: 0, gown: 0 }, FF = { loc: 0, cmd: [1, 1], lang: 0, dys: 0 };
const SIGNS = [
  { t: 'Eyes and the weak side', look: 'Find the side of the body that is wrong. Then see whether the eyes look at it or away from it.', ab: [
    ['Stroke in the right brain', { gaze: { dev: 'R', over: 1 }, face: { L: [0, .9] }, arm: { L: 4 } }, ['gaze'], 'The left face is weak. The eyes look to his right, away from it, toward the damaged side of the brain.'],
    ['Seizure in the right brain', { gaze: { dev: 'L', over: 0 }, jerk: { s: 'L' }, mute: 1, noComp: 1, cmd: [0, 0] }, ['gaze'], 'The left face jerks. Eyes and head are pushed to his left, toward the jerks.'],
    ['Seizure: the arm', { gaze: { dev: 'L', over: 0 }, jerk: { s: 'L' }, mute: 1, noComp: 1, cmd: [0, 0] }, ['watch'], 'Rhythmic jerks of the left arm. In stroke the weak arm lies still.']],
    facts: [`Forced turning of eyes and head went away from the seizure side of the brain in all 61 seizures where it was seen. Mild, wandering turning went either way. At the end of a generalized seizure the forced turning can reverse. ${link('wyllie')}, ${link('wyllie2')}`, 'Exceptions: after a seizure the eyes can drift the other way, and some brainstem strokes make the eyes look toward the weak side.'] },
  { t: 'Arm drift', look: 'Watch the palm, not only the height of the arm.', ab: [
    ['Drift with the palm turning in', { arm: { L: 1 } }, ['arm', 'L'], 'The arm sinks and the palm turns in. This is the usual pattern of weakness from the brain.', 'arm'],
    ['Drift with the palm staying up', { arm: { L: 1 }, nopro: 1 }, ['arm', 'L'], 'The arm sinks and the palm stays up. This points toward functional weakness.', 'arm']],
    facts: [`Drift without turning was found in all 26 people with functional arm weakness, and in 2 of 28 with a neurological disease. One small study. ${link('daum')}`, 'The test only works if both arms start with the palms fully up.'] },
  { t: 'Hoover sign', look: 'Your hand is under his left heel. Compare the push when he tries, and when he lifts the other leg.', ab: [
    ['Weak both times', { leg: { L: 2 } }, ['hoover', 'L'], 'Little push when he tries. Little push when the right leg lifts. The sign is absent, as expected when a brain lesion causes the weakness.', 'hoover'],
    ['Positive Hoover sign', { leg: { L: 2 }, hoover: 'L' }, ['hoover', 'L'], 'Little push when he tries. A strong push when the right leg lifts. The sign is positive.', 'hoover'],
    ['A normal leg', {}, ['hoover', 'L'], 'A strong push both times.', 'hoover']],
    facts: [`In 124 people with a weak leg and suspected stroke, a positive sign was found only in functional weakness. Just 8 people had that diagnosis, and 3 of them did not show the sign, so a missing sign does not speak against functional weakness. ${link('mcwhirter')}`, `It can be falsely positive with neglect, with pain, or when he has not understood the task. ${link('stone13')}`, `A positive sign does not remove the possibility of stroke. A person can have both. ${link('stone02')}`] }];
let sg = { i: 0, v: null };
function runSign(v) { const s = SIGNS[sg.i], [, f, a, , d] = s.ab[v]; sg.v = v; clear(); P = { ...BASE, f: { ...FF, ...f } }; sides(P); S.patient(P); const r = S.run(...a); if (r.count) counter(r); if (r.press) { gauge(r); later(() => { play('doc-hoover2'); bubble('d', ASK.hoover2); }, r.lift - 1.9); } if (d) { play('doc-' + d); bubble('d', ASK[d]); } draw(); }
function signs(p) {
  const s = SIGNS[sg.i]; p.append(el('<div><h2>Signs side by side</h2><p class="mut">Three signs that help to separate stroke from a mimic, and what each one gets wrong.</p></div>'));
  const c = el('<div class="chips" role="group" aria-label="Sign"></div>'); SIGNS.forEach((q, i) => { const b = el(`<button aria-pressed="${i === sg.i}">${q.t}</button>`); b.onclick = () => { sg = { i, v: null }; runSign(0); }; c.append(b); }); p.append(c, el(`<p>${s.look}</p>`));
  const o = el('<div class="opts plain" role="group" aria-label="Compare"></div>'); s.ab.forEach((q, v) => { const b = el(`<button aria-pressed="${sg.v === v}">${q[0]}</button>`); b.onclick = () => runSign(v); o.append(b); }); p.append(o);
  if (sg.v !== null) p.append(el(`<div class="fb" role="status">${s.ab[sg.v][3]}</div>`)); p.append(el(`<section><h3>How far to trust it</h3><ul class="pts">${s.facts.map(t => `<li>${t}</li>`).join('')}</ul></section>`));
}

/* ---------- sources ---------- */
$('refs').innerHTML = Object.entries(REFS).map(([k, [t, d]]) => `<li>${t.replace(/\.$/, '')}. <a href="${DOI(k)}">${d.startsWith('http') ? d.includes('pubmed') ? 'PubMed ' + d.match(/\d+/)[0] : new URL(d).hostname.replace('www.', '') : 'doi:' + d}</a></li>`).join('');
const CC0 = '<a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a>';
$('cred').innerHTML = [
  'Patient\'s face, from <a href="https://github.com/ICT-VGL/ICT-FaceKit">ICT FaceKit</a>, © 2020 USC Institute for Creative Technologies. <a href="ict-facekit-license.txt">MIT license</a>. Adapted into an invented face, not a real person.',
  `Body and examiner's hands, from the <a href="https://github.com/makehumancommunity/makehuman">MakeHuman</a> base mesh. ${CC0}. Adapted: posed, dressed and animated.`,
  '3D patient and speech engine, from the <a href="https://github.com/shervinbd/stroke-syndrome-simulator">Stroke syndrome simulator</a> by Shervin Badihian. <a href="https://github.com/shervinbd/stroke-syndrome-simulator/blob/main/LICENSE">MIT license</a>. New movements and voices added.',
  'Voices: computer made with <a href="https://huggingface.co/hexgrad/Kokoro-82M">Kokoro-82M</a>. <a href="https://www.apache.org/licenses/LICENSE-2.0">Apache 2.0 license</a>. Some altered to imitate slurred speech.',
  'Software: <a href="https://threejs.org">three.js</a>. <a href="https://github.com/mrdoob/three.js/blob/dev/LICENSE">MIT license</a>. Not changed.',
  'Typefaces: <a href="../../assets/fonts/figtree-LICENSE.txt">Figtree</a> and <a href="../../assets/fonts/rounded-LICENSE.txt">Rounded M+ 1c</a>, SIL Open Font License 1.1. Changed: Rounded M+ 1c keeps Latin letters only.'
].map(t => `<li>${t}</li>`).join('');

/* ---------- pages ---------- */
let tab = ''; const onset = Onset($('startp'), el, link);
const idle = () => { P = { ...BASE, f: FF }; sides(P); S.patient(P); S.view('whole'); };
function route() {
  const h = location.hash.slice(1), t = ['patients', 'start', 'signs', 'about'].includes(h) ? h : 'start'; if (t === tab) return; tab = t; document.querySelectorAll('#tabs a').forEach(a => a.hash === '#' + t ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $('lab').hidden = t === 'start' || t === 'about'; $('startp').hidden = t !== 'start'; $('aboutp').hidden = t !== 'about'; clear(); t === 'start' ? onset.show() : onset.hide();
  if (S.alive && t === 'patients') { if (ex) { P = ex.c; sides(P); S.patient(P); S.view('whole'); } else idle(); } if (S.alive && t === 'signs') { sg.v = null; idle(); } if (!$('lab').hidden) draw(); scrollTo(0, 0);
}
addEventListener('hashchange', route);
const sndUI = () => { $('mute').textContent = muted ? 'Sound off' : 'Sound on'; $('mute').setAttribute('aria-pressed', muted); }; sndUI();
const setMuted = v => { au.muted = muted = v; sndUI(); }; SND?.on(setMuted); $('mute').onclick = () => { if (SND) SND.set(!muted); else { save('muted', !muted); setMuted(!muted); } };
$('gl').addEventListener('keydown', e => { const k = { ArrowLeft: -40, ArrowRight: 40 }[e.key]; if (k) { const c = $('gl'), f = (t, x) => (t === 'pointerup' ? window : c).dispatchEvent(new PointerEvent(t, { clientX: 200 + x, clientY: 200, buttons: 1, bubbles: true })); f('pointerdown', 0); f('pointermove', -k); f('pointerup', 0); e.preventDefault(); } });
const pg = [0, 0]; let last = 0;
function loop(n) { const dt = Math.min(.1, (n - last) / 1000 || .016); last = n; if (!$('lab').hidden && !document.hidden && !window.STOP) S.frame(S.clock + dt, dt); requestAnimationFrame(loop); }
route();
S.load((i, v) => { pg[i] = v; $('lp').value = pg[0] * .75 + pg[1] * .2; }).then(() => voices).then(() => { $('load').hidden = true; tab = ''; route(); requestAnimationFrame(loop); }).catch(e => { console.error(e); $('lt').textContent = 'The 3D patient could not start in this browser. The clues can still be read.'; $('lp').hidden = true; });
window.MIMIC = { S, begin, showClue, runSign, onset, draw, get ex() { return ex; }, get sg() { return sg; } };
}
