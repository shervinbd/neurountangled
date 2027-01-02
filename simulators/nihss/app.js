// Page logic: the examination, practice on one item, the rules quiz, and the voices.
{
const $ = i => document.getElementById(i), el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const save = (k, v) => { try { localStorage.setItem('nihss-' + k, JSON.stringify(v)); } catch { } }, read = (k, d) => { try { return JSON.parse(localStorage.getItem('nihss-' + k)) ?? d; } catch { return d; } };
const pick = a => a[Math.floor(Math.random() * a.length)], other = s => s === 'L' ? 'R' : 'L', SN = { L: 'left', R: 'right' };
const S = Stage($('gl'), () => { $('load').hidden = false; $('lt').textContent = 'The 3D view stopped. Reload the page to start it again.'; $('lp').hidden = true; });
let P = null, busy = 0, talkT = [];

/* ---------- voices ---------- */
const SND = window.Neurountangled?.sound; let muted = SND ? SND.off : read('muted', false), describe = read('desc', false); const au = new Audio(); au.muted = muted; let clip = null, clipT = 0;
S.mouth = () => { if (!clip || clip.startsWith('doc')) return 0; const e = VOICE[clip] || ''; const t = au.paused || muted ? (performance.now() - clipT) / 1000 : au.currentTime; return +(e[Math.floor(t * 20)] || 0); };
const len = k => (VOICE[k] || '').length / 20;
let bytes = null; const urls = {};
// Some storage adds a tag at the start of voice.mp3, which moves every clip by the same number of bytes.
const CLIP_BYTES = Object.values(VOICE_AT).reduce((n, r) => n + r[1], 0);
const clipUrl = k => { const r = VOICE_AT[k]; if (!bytes || !r) return ''; const add = bytes.length - CLIP_BYTES, a = r[0] ? r[0] + add : 0; return urls[k] = urls[k] || URL.createObjectURL(new Blob([bytes.subarray(a, r[0] + add + r[1])], { type: 'audio/mpeg' })); };
const voices = fetch('voice.mp3').then(r => { if (!r.ok) throw Error('voice ' + r.status); return r.arrayBuffer(); }).then(b => { bytes = new Uint8Array(b); }).catch(e => { console.error(e); $('mute').title = 'The voices could not be loaded'; });
function play(k) { clip = k; clipT = performance.now(); if (!VOICE[k]) return; SND?.hint(true); const u = clipUrl(k); if (!u) return; au.src = u; au.play().catch(() => { }); }
const later = (f, s) => talkT.push(setTimeout(f, s * 1000)); const hush = () => { talkT.forEach(clearTimeout); talkT = []; au.pause(); clip = null; $('talk').textContent = ''; };
const VOX = { severe: 'Heavily slurred, strained, wet and nasal. No word can be made out.', normal: 'Clear and normal.', umn: 'Slurred and slow, with blunted consonants. The words can be made out.', broca: 'Short, effortful, with long pauses and distorted sounds.', wernicke: 'Fluent and crisp, but with wrong and invented words.', ataxic: 'Uneven rhythm. Syllables jump in length and loudness. The words can be made out.', flaccid: 'Hoarse, breathy and nasal. The words can be made out.', labial: 'P, B and M are blurred. The words can be made out.' };
function bubble(c, t) { const p = document.createElement('p'); p.className = c; p.textContent = t; const b = $('talk'); if (c === 'd') b.textContent = ''; else b.querySelectorAll('p:not(.d)').forEach(x => x.remove()); b.append(p); }
const clean = t => t.replace(/\s*\[[\d.]+\]\s*/g, ' … ').replace(/^ … /, '… ').trim();
const vid = () => P.vid || P.id, line = k => (P.say && P.say[k]) || ((P.say && P.say.hi) ? OKSAY[k] : null);
const mute = () => !P.say || !P.say.hi;
// The examiner speaks, then the patient answers. o.at: answer at that second of the action instead.
const DOCT = { hi: 'Hello. Can you hear me?', loud: 'Hello! Open your eyes!', month: 'What month is it now?', age: 'How old are you?', eyes: 'Open and close your eyes.', grip: 'Squeeze my hand, and let go.', up: 'Look up at the ceiling.', follow: 'Follow my finger with your eyes.', fields: 'Look at my nose. Tell me where the fingers move.', teeth: 'Show me your teeth.', brows: 'Raise your eyebrows.', shut: 'Close your eyes tight.', arm: 'Hold your arm up. Do not let it drop.', leg: 'Hold your leg up. Do not let it drop.', move: 'Try to move it. Any way you can.', nose: 'Touch my finger, then your nose.', nose2: 'Stretch your arm out, then touch your nose.', heel: 'Put your heel on your knee, and slide it down your shin.', pin: 'Tell me what you feel.', touch: 'Close your eyes. Which side am I touching?', hand: 'Whose hand is this?', pic: 'Tell me what is happening in this picture.', names: 'What are these called?', sentences: 'Please read these.', words: 'Please read these words.' };
function ask(d, k, at, alt) {
  let t = 0; if (d) { play('doc-' + d); bubble('d', DOCT[d]); t = len('doc-' + d) + .25; } if (at !== undefined) t = Math.max(at, 0);
  if (k === null) return t; const txt = line(k), id = `${vid()}-${k}`;
  later(() => { if (alt) return bubble(alt[0], alt[1]); if (P.f.unclear && VOICE[id]) { play(id); bubble('n', '(he makes sounds, but you cannot make out a word)'); if (P.write[k]) later(() => bubble('w', 'He writes: ' + P.write[k]), len(id) + .3); return; } if (P.write && P.write[k]) return bubble('w', P.write[k]); if (!txt || mute()) return bubble('n', P.f.anarth ? EYE[k] || '(no sound)' : '(no answer)'); if (VOICE[id]) play(id); bubble('p', clean(txt)); if (P.tr && P.tr[k]) $('talk').lastChild.append(el(`<small class="tr">In English: ${P.tr[k]}</small>`)); if (describe) $('talk').append(el(`<p class="v">Voice: ${VOX[P.sp]}</p>`)); }, t);
  return t + Math.max(1.8, len(id)); }
const EYE = { hi: '(no sound, but his eyes turn to you)', month: '(no sound. With an eye code he picks the right month)', age: '(no sound. With an eye code he picks his age)', pic: '(no sound. With an eye code he answers every question about the picture correctly)', names: '(no sound. With an eye code he picks the right name each time)', sentences: '(no sound. With an eye code he shows he understood each sentence)', words: '(no sound at all)', sharp: '(signals with his eyes: sharp)', dull: '(signals with his eyes: dull)', left: '(signals with his eyes: left)', right: '(signals with his eyes: right)', both: '(signals with his eyes: both)', hand: '(signals with his eyes: mine)' };

/* ---------- what the examiner can do for each item ---------- */
const good = () => { const a = P.f.arm || {}; const n = v => v === 'UN' ? 9 : v || 0; return n(a.R) <= n(a.L) ? 'R' : 'L'; };
const A = (k, label, ...x) => ({ k, label, x, id: [k, ...x].join('-') });
const ACTS = [
  () => [A('hi', 'Say hello'), A('loud', 'Call loudly'), A('nail', 'Press on a nail bed')],
  () => [A('month', 'Ask the month'), A('age', 'Ask his age')],
  () => [A('eyes', 'Open and close the eyes'), A('grip', 'Grip and let go'), A('up', 'Another command: look up')],
  () => [A('follow', 'Follow my finger'), A('turn', 'Turn the head')],
  () => [A('field', 'Upper right', 'UR'), A('field', 'Upper left', 'UL'), A('field', 'Lower right', 'LR'), A('field', 'Lower left', 'LL'), A('field', 'Both sides together', 'B'), A('threat', 'Threat, right', 'R'), A('threat', 'Threat, left', 'L')],
  () => [A('teeth', 'Show teeth'), A('brows', 'Raise eyebrows'), A('shut', 'Close eyes tight'), A('grimace', 'Grimace to pain')],
  () => [A('arm', 'Hold the left arm, 10 s', 'L'), A('armtry', 'Ask for any movement', 'L')], () => [A('arm', 'Hold the right arm, 10 s', 'R'), A('armtry', 'Ask for any movement', 'R')],
  () => [A('leg', 'Hold the left leg, 5 s', 'L'), A('legtry', 'Ask for any movement', 'L')], () => [A('leg', 'Hold the right leg, 5 s', 'R'), A('legtry', 'Ask for any movement', 'R')],
  () => [A('nose', 'Right finger to nose', 'R'), A('nose', 'Left finger to nose', 'L'), A('heel', 'Right heel to shin', 'R'), A('heel', 'Left heel to shin', 'L')],
  () => ['f', 'a', 't', 'l'].flatMap(z => ['R', 'L'].map(s => A('pin', `${s === 'R' ? 'Right' : 'Left'} ${{ f: 'face', a: 'arm', t: 'trunk', l: 'leg' }[z]}`, s, z))),
  () => [A('pic', 'Describe the picture'), A('names', 'Name the objects'), A('sentences', 'Read the sentences')],
  () => [A('words', 'Read the word list')],
  () => [A('touch', 'Touch right', 'R'), A('touch', 'Touch left', 'L'), A('touch', 'Touch both together', 'B'), A('field', 'Fingers on both sides', 'B'), A('whose', 'Whose hand? Right', 'R'), A('whose', 'Whose hand? Left', 'L')]];
// The tests an examiner should not leave out. Each entry is a list of alternatives.
const NEED = [[['hi', 'loud', 'nail']], [['month'], ['age']], [['eyes'], ['grip', 'up']], [['follow', 'turn']], [['field-UR', 'threat-R'], ['field-UL', 'threat-L'], ['field-LR', 'threat-R'], ['field-LL', 'threat-L']], [['teeth', 'grimace'], ['brows', 'grimace', 'shut']], [['arm-L']], [['arm-R']], [['leg-L']], [['leg-R']], [['nose-R'], ['nose-L'], ['heel-R'], ['heel-L']], [['pin-R-f', 'pin-R-a', 'pin-R-l'], ['pin-L-f', 'pin-L-a', 'pin-L-l']], [['pic'], ['names'], ['sentences', 'names']], [['words']], [['touch-B'], ['field-B', 'touch-B']]];
const REQ_NAME = { hi: 'greeting', month: 'the month', age: 'his age', eyes: 'eye command', grip: 'grip', follow: 'following', 'field-UR': 'upper right field', 'field-UL': 'upper left field', 'field-LR': 'lower right field', 'field-LL': 'lower left field', teeth: 'showing teeth', brows: 'upper face', 'arm-L': 'the 10 second hold', 'arm-R': 'the 10 second hold', 'leg-L': 'the 5 second hold', 'leg-R': 'the 5 second hold', 'nose-R': 'right arm', 'nose-L': 'left arm', 'heel-R': 'right leg', 'heel-L': 'left leg', 'pin-R-f': 'right side', 'pin-L-f': 'left side', pic: 'picture', names: 'naming', sentences: 'reading', words: 'word list', 'touch-B': 'both sides touched together', 'field-B': 'both visual fields together' };
let told = {};
const once = k => { if (told[k]) return null; told[k] = 1; return k; };
function doAct(a) {
  hush(); $('card').hidden = true; $('count').hidden = true; const f = P.f, [x, y] = a.x; let r;
  const comp = !f.noComp && f.loc < 2;
  if (f.barrier && ['eyes', 'grip', 'up', 'teeth', 'brows', 'shut', 'arm', 'leg', 'nose', 'heel'].includes(a.k)) later(() => bubble('n', '(you show him what to do)'), .9);
  switch (a.k) {
    case 'hi': r = S.run('hi'); ask('hi', 'hi', undefined, f.loc && !f.anarth && !f.say ? ['n', '(no answer)'] : null); break;
    case 'loud': r = S.run('loud'); ask('loud', null); break;
    case 'nail': r = S.run('nail'); break;
    case 'month': case 'age': r = S.run('talk'); ask(a.k, a.k); break;
    case 'eyes': r = S.run('eyes'); ask('eyes', null); if (f.noComp && f.loc < 2) later(() => bubble('n', '(no response to words, so you demonstrate)'), 1.9); break;
    case 'grip': { const s = good(); r = S.run('grip', s); ask('grip', null); if (f.noComp && f.loc < 2) later(() => bubble('n', '(no response to words, so you demonstrate)'), 1.7); break; }
    case 'up': r = S.run('up'); ask('up', null); break;
    case 'follow': r = S.run('follow'); ask('follow', null); break;
    case 'turn': r = S.run('turn'); if (f.loc > 1 || f.loc === 1) bubble('d', 'You hold the lids open and turn the head.'); else bubble('d', 'You turn the head from side to side.'); break;
    case 'field': r = S.run('field', x); { const d = once('fields'); if (d) ask(d, null); if (comp && !f.noComp && !f.loc) { const n = r.ans; later(() => { if (n.length === 2) ask(null, 'both', 0); else if (n.length) ask(null, SN[n[0]], 0); else bubble('n', '(no answer)'); }, d ? Math.max(r.at + .5, len('doc-fields') + .2) : r.at + .4); } } break;
    case 'threat': r = S.run('threat', x); break;
    case 'teeth': case 'brows': case 'shut': r = S.run(a.k); ask(a.k, null); if (f.noComp && f.loc < 2) later(() => bubble('n', '(no response to words, so you demonstrate)'), 1.8); break;
    case 'grimace': r = S.run('grimace'); bubble('d', 'You press above the eye.'); break;
    case 'arm': case 'leg': { const un = ((f[a.k]) || {})[x] === 'UN'; r = S.run(a.k, x); if (un) bubble('n', '(the arm is missing)'); else { ask(a.k, null); counter(r); } break; }
    case 'armtry': case 'legtry': r = S.run(a.k, x); if (((f[a.k.slice(0, 3)]) || {})[x] === 'UN') bubble('n', '(the arm is missing)'); else ask('move', null); break;
    case 'nose': if (f.blind) { r = S.run('nose2', x); ask('nose2', null); } else { r = S.run('nose', x); ask(once('nose'), null); } if (((f.arm) || {})[x] === 'UN') bubble('n', '(the arm is missing)'); else if (!comp) later(() => bubble('n', '(does not understand the task)'), 2.4); break;
    case 'heel': r = S.run('heel', x); ask(once('heel'), null); if (!comp) later(() => bubble('n', '(does not understand the task)'), 2.4); break;
    case 'pin': { r = S.run('pin', x, y); const d = once('pin'), l = ((f.sens || {})[x] || {})[y] || 0; if (d && f.loc < 2) { ask(d, null); } if (f.loc < 2 && !(mute() && !f.anarth && !P.write)) { const k = ['sharp', 'dull', 'none'][l], w = P.write ? ['n', `(nods, and points to the word "${k === 'none' ? 'nothing' : k}")`] : null; later(() => { if (l === 2 && !P.write) bubble('n', '(no answer)'); else ask(null, k, 0, w); }, Math.max(r.at + .25, d ? len('doc-pin') + .1 : 0)); } break; }
    case 'touch': { r = S.run('touch', x); const d = once('touch'); if (d) ask(d, null); const n = r.ans, k = n.length === 2 ? 'both' : n.length ? SN[n[0]] : null; later(() => { if (!comp || f.loc) return bubble('n', '(does not understand the task)'); if (!k) bubble('n', '(no answer)'); else ask(null, k, 0, P.write ? ['n', `(points: ${k})`] : null); }, Math.max(r.at + .5, d ? len('doc-touch') + .1 : 0)); break; }
    case 'whose': { r = S.run('whose', x); if (((f.arm) || {})[x] === 'UN') { bubble('n', '(the arm is missing)'); break; } const deny = f.ext && f.ext.hand && x === 'L'; ask('hand', deny || !(f.ext && f.ext.hand) ? 'hand' : 'hand2', undefined, P.write ? ['n', '(points to himself)'] : f.noComp && mute() ? ['n', '(no answer)'] : null); break; }
    case 'pic': case 'names': case 'sentences': case 'words': r = S.run('talk'); card(a.k); ask(f.blind && a.k === 'names' ? null : a.k, a.k); if (f.blind && a.k === 'names') bubble('d', 'You put objects in his hand.'); break;
  }
  return r;
}
function counter(r) { const c = $('count'), t0 = S.clock; c.hidden = false; const n = r.count; let done = false; const tick = () => { if (S.act !== r) { c.hidden = done ? false : true; return; } const h = S.clock - r.t0 - r.rel; if (h < 0) c.innerHTML = '<small>You place it</small>'; else { const v = Math.min(r.fall, h); c.innerHTML = `${Math.floor(v)}<small>${h >= r.fall && r.fall < n ? 'on the bed' : 'seconds'}</small>`; if (h > r.fall) done = true; } requestAnimationFrame(tick); }; void t0; tick(); }
const lines = k => '<ul>' + P.say[k].split(/\s*\[[\d.]+\]\s*/).map(t => `<li>${t}</li>`).join('') + '</ul>';
function card(k) { const c = $('card'); c.hidden = false; c.innerHTML = P.f.barrier && (k === 'sentences' || k === 'words') ? lines(k) : k === 'pic' ? '<img src="cards/picture.webp" alt="Painting: boys run across a field in a line holding hands, one has fallen on the left, and a red schoolhouse stands behind them on the right">' : k === 'names' ? `<div class="g">${['chair', 'key', 'glove', 'watch', 'teapot', 'scissors'].map(n => `<img src="cards/${n}.webp" alt="${n}">`).join('')}</div>` : k === 'sentences' ? '<ul><li>You know how.</li><li>Down to earth.</li><li>I got home from work.</li></ul>' : '<ul><li>Mama</li><li>Tip-top</li><li>Fifty-fifty</li><li>Thanks</li><li>Huckleberry</li><li>Baseball player</li></ul>'; }
const HOME = ['whole', 'face', 'face', 'face', 'faceX', 'face', 'arm', 'arm', 'leg', 'leg', 'nose', 'pin', 'face', 'face', 'upper'];
const rest = i => { hush(); S.stop(); $('card').hidden = $('count').hidden = true; S.view(HOME[i], i === 6 || i === 8 ? 'L' : i === 7 || i === 9 ? 'R' : null); };

/* ---------- shared pieces ---------- */
const optsOf = i => [...ITEMS[i].s.map((t, v) => [v, t]), ...(ITEMS[i].un ? [['UN', ITEMS[i].un]] : [])];
function actBtns(i, did, cb) { const w = el('<div class="row act" role="group" aria-label="Tests"></div>'); for (const a of ACTS[i]()) { const b = el(`<button>${a.label}</button>`); if (did.has(a.id)) b.classList.add('did'); b.onclick = () => { w.querySelectorAll('.now').forEach(q => q.classList.remove('now')); b.classList.add('did', 'now'); did.add(a.id); const r = doAct(a); if (r) r.done = () => b.classList.remove('now'); cb && cb(); }; w.append(b); } if (i === 11) { w.className = 'grid2 act'; w.prepend(el('<p>His right</p>'), el('<p>His left</p>')); } return w; }
function optBtns(i, v, cb, key, okv, quiet) { const w = el('<div class="opts" role="group" aria-label="Score"></div>'); for (const [k, t] of optsOf(i)) { const b = el(`<button aria-pressed="${v === k}"><b>${k}</b><span>${t}</span></button>`); if (key !== undefined) { b.disabled = true; if (okv(k)) b.classList.add('good'); else if (v === k && !quiet) b.classList.add('bad'); } b.onclick = () => cb(k); w.append(b); } return w; }
const FORM = 'https://catalog.ninds.nih.gov/sites/default/files/publications/nih-stroke-scale.pdf';
const ruleBox = (i, open) => el(`<details${open ? ' open' : ''}><summary>Rules for this item</summary><ul>${ITEMS[i].rules.map(r => `<li>${r}</li>`).join('')}</ul><p class="mut">Shortened from the form. <a href="${FORM}">Read the official wording</a>.</p></details>`);
// UN needs a written reason. Some of the offered reasons are not valid ones.
const UNWHY = i => i === 13 ? ['Tube', 'Other physical barrier', 'Aphasia', 'Too drowsy'] : ['Amputation', 'Joint fusion', 'Pain', 'Too weak to test'], unTrue = (c, i) => i === 13 ? (c.f.tube ? 'Tube' : '') : [i === 10 ? 'L' : i % 2 ? 'R' : 'L', ...(i === 10 ? ['R'] : [])].some(s => ((i === 8 || i === 9 ? c.f.leg : c.f.arm) || {})[s] === 'UN') ? 'Amputation' : '';
// Right only if a UN also has the right reason.
const right = (c, i, m, why) => okFor(c, i, m) && (m !== 'UN' || why === unTrue(c, i));
const unWhy = (c, i, why) => { const y = unTrue(c, i); return y === why ? '' : y ? ` The reason for UN is ${y.toLowerCase()}, not ${why.toLowerCase()}.` : ` ${why} is not a reason for UN in this patient.`; };
function unBox(i, store, off, cb) { const w = el('<div class="row act" role="group" aria-label="Reason for UN"><p style="width:100%"><b>Reason for UN</b></p></div>'); for (const t of UNWHY(i)) { const b = el(`<button aria-pressed="${store[i] === t}" class="${store[i] === t ? 'now' : ''}">${t}</button>`); b.disabled = !!off; b.onclick = () => { store[i] = t; cb(); }; w.append(b); } return w; }
const soundNote = (p, i) => { if (muted && (i === 13 || i === 12)) p.append(el(`<p class="fb no">Sound is off. ${i === 13 ? 'Slurring cannot be judged from captions, so do not count this item as practice.' : 'Captions show the words, but not effort, rhythm or slurring.'}</p>`)); };
const whyOf = (c, i) => (c.why && c.why[i]) || (c.key[i] === 'UN' ? ITEMS[i].un : ITEMS[i].s[c.key[i]]) + '.';
const def = (i, v) => (v === 'UN' ? ITEMS[i].un : ITEMS[i].s[v]);
const explain = (c, i, m) => okFor(c, i, m) ? whyOf(c, i) : `You gave ${m}: "${def(i, m)}". What he shows fits ${c.key[i]}: "${def(i, c.key[i])}".${c.why && c.why[i] ? ' ' + c.why[i] : ''}`;

// Item 3 through the patient's eyes. Shown only once the answer is known, because it gives the score away.
const QN = { UL: 'upper left', UR: 'upper right', LL: 'lower left', LR: 'lower right' };
function lostText(c) {
  const f = c.f, v = f.vf || [], has = (...q) => q.every(k => v.includes(k)); if (f.loc === 3) return 'He is in a coma and is not aware of seeing anything.'; if (v.length > 3) return 'He sees nothing on either side.';
  const eyes = f.gaze && f.gaze.dev ? ` His eyes rest to his ${SN[f.gaze.dev]}, so his whole view is turned that way.` : '', s = has('UL', 'LL') ? 'left half' : has('UR', 'LR') ? 'right half' : '';
  if (!v.length) return (f.ext && f.ext.vis ? `No part of his field is missing. When both sides move together, he is not aware of the fingers on his ${SN[f.ext.vis]}.` : 'Nothing is missing.') + eyes;
  return (v.length === 2 && s ? `The ${s} is missing in each eye.` : has('UL', 'UR') && v.length === 2 ? 'Both upper quadrants are missing.' : has('LL', 'LR') && v.length === 2 ? 'Both lower quadrants are missing.' : v.length === 1 ? `The ${QN[v[0]]} quadrant is missing in each eye.` : `Missing: ${v.map(q => QN[q]).join(', ')}.`) + eyes; }
// The field of each eye as he sees it, to about 90 degrees outward, 60 inward, 60 up and 70 down. A loss behind the chiasm takes the same part of both.
function eyeFields(c) {
  const v = c.f.vf || [], one = e => { const k = e === 'R' ? 1 : -1, id = 'fld' + e, d = `M0 -60A${k > 0 ? 90 : 60} 60 0 0 1 ${k > 0 ? 90 : 60} 0A${k > 0 ? 90 : 60} 70 0 0 1 0 70A${k > 0 ? 60 : 90} 70 0 0 1 ${k > 0 ? -60 : -90} 0A${k > 0 ? 60 : 90} 60 0 0 1 0 -60Z`;
    return `<div><svg viewBox="-94 -64 188 138" role="img" aria-label="Field of the ${SN[e]} eye. ${v.length ? 'Missing: ' + v.map(q => QN[q]).join(', ') : 'Nothing is missing'}."><clipPath id="${id}"><path d="${d}"/></clipPath><path class="f" d="${d}"/><g clip-path="url(#${id})">${v.map(q => `<rect class="x" x="${q[1] === 'R' ? 0 : -95}" y="${q[0] === 'U' ? -65 : 0}" width="95" height="${q[0] === 'U' ? 65 : 75}"/>`).join('')}<path class="g" d="M-95 0H95M0 -65V75"/></g><path class="o" d="${d}"/></svg><p>${e === 'R' ? 'Right' : 'Left'} eye</p></div>`; };
  return `<h3>The visual field of each eye</h3><div class="flds">${one('L')}${one('R')}</div>`; }
function ownBox(c) { const t = lostText(c), w = el(`<figure class="own"><h3>What he sees, with both eyes open</h3><div><canvas width="800" height="500" role="img" aria-label="The examiner, seen by the patient. ${t}"></canvas><span>His left</span><span>His right</span></div><figcaption><b>${t}</b> Run a test to see the fingers from his side. His left is on the left here, the reverse of your view of him. Gray marks what is missing. A real patient may notice a blur, a gap or nothing at all.</figcaption>${c.f.loc === 3 ? '' : eyeFields(c)}</figure>`); S.own = w.querySelector('canvas'); return w; }

/* ---------- the full examination ---------- */
const GROUPS = [['', 'Any patient', 'Picked at random'], ['weak', 'Weak on one side', '6 patients'], ['speech', 'Trouble with words', '2 patients'], ['quiet', 'Silent or hard to wake', '5 patients'], ['subtle', 'Looks nearly normal', '6 patients'], ['pair', 'Both score 2, but not the same', '2 patients']];
GROUPS.forEach(g => { if (g[0]) g[2] = CASES.filter(c => c.group === g[0]).length + ' patients'; });
let ex = null, each = read('mode', 'learn') === 'learn';
function start(g) { const pool = CASES.filter(c => !g || c.group === g), seen = read('seen', []), fresh = pool.filter(c => !seen.includes(c.id)), c = pick(fresh.length ? fresh : pool); save('seen', [...(fresh.length ? seen : seen.filter(x => !pool.some(q => q.id === x))), c.id]); begin(c, g); }
function begin(c, g) { window.Neurountangled?.start?.(c.id); tr = null; P = c; told = {}; ex = { c, g, i: 0, mine: Array(15).fill(null), did: ITEMS.map(() => new Set()), shown: {}, un: {}, test: !each }; S.patient(c); drawExam(); rest(0); }
function drawExam() {
  const p = $('panel'); p.textContent = ''; if (tr) return drawTour(p); if (!ex) return lobby(p); if (ex.over) return results(p);
  const { c, i, mine } = ex, it = ITEMS[i], learn = !ex.test, locked = learn && ex.shown[i];
  p.append(el(`<div class="chart"><p><b>${c.date}</b> · Age <b>${c.age}</b></p><p class="mut">${c.intro}</p></div>`));
  const d = el('<div class="dots" role="group" aria-label="Items"></div>'); ITEMS.forEach((t, j) => { const b = el(`<button${j === i ? ' aria-current="step"' : ''} class="${!ex.test && ex.shown[j] ? (right(c, j, mine[j], ex.un[j]) ? 'good' : 'bad') : ''}" aria-label="Item ${t.n}, ${t.t}${mine[j] === null ? '' : ', scored ' + mine[j]}"><b>${mine[j] ?? ''}</b>${t.n}</button>`); b.onclick = () => go(j); d.append(b); }); p.append(d); { const cur = d.children[i]; if (d.scrollWidth > d.clientWidth) d.scrollLeft = cur.offsetLeft - 120; }
  p.append(el(`<div><h2>${it.n}. ${it.t}</h2><p class="mut">${it.tip}</p></div>`), actBtns(i, ex.did[i]));
  if (i === 4 && learn) p.append(locked ? ownBox(c) : el('<p class="mut">Score this item to see the test through his eyes.</p>'));
  p.append(optBtns(i, mine[i], v => { mine[i] = v; if (learn) ex.shown[i] = 1; keep(); drawExam(); }, locked ? 1 : undefined, k => okFor(c, i, k)));
  if (mine[i] === 'UN') p.append(unBox(i, ex.un, false, drawExam));
  soundNote(p, i);
  if (locked && (mine[i] !== 'UN' || ex.un[i])) { const ok = right(c, i, mine[i], ex.un[i]); p.append(el(`<div class="fb ${ok ? '' : 'no'}" role="status"><b>${ok ? 'Correct.' : okFor(c, i, mine[i]) ? 'Check the reason.' : `The answer is ${c.key[i]}.`}</b> ${mine[i] === 'UN' ? unWhy(c, i, ex.un[i]) : ''} ${explain(c, i, mine[i])}</div>`)); }
  const ready = mine[i] !== null && (mine[i] !== 'UN' || !!ex.un[i]), left = mine.filter((v, j) => v === null || v === 'UN' && !ex.un[j]).length, f = el(`<div class="foot"><p class="tot">Total <b>${sum(mine)}</b>${untested(mine).length ? ` <small>incomplete: ${untested(mine).map(j => `${ITEMS[j].n} UN${ex.un[j] ? ' (' + ex.un[j].toLowerCase() + ')' : ''}`).join(', ')}</small>` : ''}</p><div class="row"></div></div>`), r = f.lastChild;
  if (i) { const b = el('<button>Back</button>'); b.onclick = () => go(i - 1); r.append(b); } if (i < 14) { const b = el('<button class="go">Next item</button>'); b.disabled = !ready; b.onclick = () => go(i + 1); r.append(b); } if (i === 14 || !left) { const b = el(`<button class="go">${left ? left + ' not scored yet' : 'See the result'}</button>`); b.disabled = !!left; b.onclick = () => { ex.over = 1; keep(); rest(0); drawExam(); scrollTo(0, 0); }; r.append(b); }
  p.append(f); if (learn) p.append(ruleBox(i));
}
function go(j) { ex.i = j; keep(); rest(j); drawExam(); if (innerWidth < 900) scrollTo(0, 0); }
function lobby(p) {
  p.append(el('<div><h2>Examine a patient and score him</h2><p class="mut" style="margin-top:6px">Run the tests for all 11 items (15 scores), score each one, then compare with the answer. Turn the sound on: speech is part of the exam.</p></div>'));
  const s = el(`<div class="seg" role="group" aria-label="Mode"><button aria-pressed="${each}">Learn</button><button aria-pressed="${!each}">Test</button></div>`), set = v => { each = v; save('mode', v ? 'learn' : 'test'); drawExam(); }; s.children[0].onclick = () => set(true); s.children[1].onclick = () => set(false);
  p.append(s, el(`<p class="mut">${each ? 'You see the answer and the reason after each item. The rules are there to open.' : 'A random patient, no rules, and no answers until the end. You can go back and change a score until you open the result. With a real patient, the form says not to.'}</p>`));
  if (!each) { const b = el('<button class="go" style="justify-self:start">Start the test</button>'); b.onclick = () => start(''); p.append(b); } else {
  const w = el('<div class="pick"></div>'); GROUPS.forEach(([g, t, s], n) => { const b = el(`<button class="${n ? '' : 'go'}">${t}<small>${s}</small></button>`); b.onclick = () => start(g); w.append(b); }); p.append(w); }
  { const b = el('<button style="justify-self:start">Watch a normal exam first</button>'); b.onclick = () => tourStart(); if (each) s.before(b); }
  p.append(el(`<p class="mut">Here a patient does the same thing every time. Real patients tire, vary and need encouragement, and trained examiners can differ by a point.</p>`), el(`<p class="mut">For education only. Do not use it to care for a patient. It does not replace NIHSS certification. <a href="${COURSE}">Official training from the American Heart Association</a></p>`));
}
const COURSE = 'https://education.heart.org';
const LOW = 'The score measures how much is lost, not where or why. It does not show which vessel is blocked. A low score can still be disabling, such as aphasia, hemianopia or a hand that does not work. Gait, balance, fine finger movement, hearing, swallowing and vertigo are not scored at all. Even 0 does not rule out a stroke. A low score does not rule out a large vessel occlusion, and it does not decide treatment by itself.';
// The same total in two patients: is the deficit disabling for this one?
function disBox(c) {
  const d = el(`<section class="dis"><h2>He scores ${sum(c.key)}. Is it disabling?</h2><p>What you see away from the scale:</p><ul>${c.dis.facts.map(t => `<li>${t}</li>`).join('')}</ul></section>`), say = v => { ex.dis = v; const n = disBox(c); d.replaceWith(n); }, w = el('<div class="row act" role="group" aria-label="Is the deficit disabling?"></div>'), got = ex.dis;
  [[1, 'Yes, disabling'], [0, 'No, not disabling']].forEach(([v, t]) => { const b = el(`<button class="${got === v ? 'now' : ''}" aria-pressed="${got === v}">${t}</button>`); b.disabled = got !== undefined; b.onclick = () => say(v); w.append(b); }); d.append(w);
  if (got !== undefined) { const o = CASES.find(x => x.dis && x !== c); d.append(el(`<div class="fb ${got === c.dis.yes ? '' : 'no'}" role="status"><b>${got === c.dis.yes ? 'Correct.' : 'Not this one.'}</b> ${c.dis.why}</div>`), el(`<p>${c.dis.act} <a href="https://doi.org/10.1161/STR.0000000000000513">2026 AHA/ASA guideline</a>, <a href="https://doi.org/10.1161/STROKEAHA.125.053504">De Santis et al., 2026</a></p>`), el(`<table><caption>Same score, two patients</caption><tr><th></th><th>${c.dx}</th><th>${o.dx}</th></tr><tr><th>NIHSS</th><td>${sum(c.key)}</td><td>${sum(o.key)}</td></tr><tr><th>Points from</th>${[c, o].map(x => `<td>${x.key.flatMap((k, i) => k ? [ITEMS[i].t.toLowerCase() + ' ' + k] : []).join(', ')}</td>`).join('')}</tr><tr><th>Disabling</th>${[c, o].map(x => `<td>${x.dis.yes ? 'Yes' : 'No'}</td>`).join('')}</tr></table>`)); const b = el('<button>Examine the other patient</button>'); b.onclick = () => { begin(o, 'pair'); scrollTo(0, 0); }; d.append(b); }
  return d;
}
const full = (n, un) => un.length ? `${n} <small>and ${un.length} UN</small>` : n;
function results(p) {
  const { c, mine } = ex, r = compare(c, mine); r.rows.forEach(q => { q.ok = right(c, q.i, q.mine, ex.un[q.i]); }); r.right = r.rows.filter(q => q.ok).length; window.Neurountangled?.done(c.id, r.right / 15);
  const rng = r.alt !== null && r.alt !== r.high ? `${r.alt} or ${r.high}` : r.key, un = untested(mine), kun = untested(c.key);
  p.append(el(`<h2>${r.right === 15 ? 'Every item matches' : `${r.right} of 15 items match`}</h2>`), el(`<div class="big"><div>Your practice score<b>${full(r.mine, un)}</b></div><div>Answer<b>${full(rng, kun)}</b></div><div>Items right<b>${r.right}</b></div></div>`));
  if (kun.length) p.append(el(`<p class="fb no"><b>Incomplete score.</b> Item ${kun.map(i => ITEMS[i].n).join(' and ')} could not be tested. Report the total with the item and the reason. Do not compare it with a complete score out of 42.</p>`));
  const t = el('<div class="res"><div class="hd"><span>Item</span><span>You</span><span>Answer</span></div></div>');
  r.rows.forEach(({ i, mine: m, key, ok }) => { const open = c.alt && c.alt[i], alt = open ? c.alt[i].join('/') : key, miss = (c.f.loc === 3 && i > 9 ? [] : NEED[i]).filter(o => !o.some(q => ex.did[i].has(q) || q === 'field-B' && ex.did[4].has(q))).map(o => REQ_NAME[o[0]]).filter(Boolean); const d = el(`<div class="${ok ? '' : 'bad'}"><span><b>${ITEMS[i].n}</b> ${ITEMS[i].t}</span><b>${m}</b><b>${alt}</b></div>`); if (!ok || (c.why && c.why[i])) d.append(el(`<p>${explain(c, i, m)}</p>`)); if (open) d.append(el(`<p><b>Raters can differ here.</b> The form leaves this open, so ${alt.replace('/', ' and ')} are both accepted. The reason for each is above.</p>`));
    if (m === 'UN') { const w = unWhy(c, i, ex.un[i]); d.append(el(`<p class="${w ? 'ms' : ''}">Your reason for UN: ${ex.un[i].toLowerCase()}.${w}</p>`)); }
    if (miss.length) d.append(el(`<p class="ms">You scored this without testing: ${[...new Set(miss)].join(', ')}.</p>`)); if (!ok || i === 4) { const b = el(`<button>${ok ? 'See what he sees' : 'Look again'}</button>`); b.onclick = () => { rest(i); const w = d.querySelector('.act'); if (w) { w.remove(); d.querySelector('.own')?.remove(); return; } d.append(Object.assign(actBtns(i, new Set()), { style: 'grid-column:1/-1' })); if (i === 4) d.append(ownBox(c)); if (innerWidth < 900) d.scrollIntoView({ block: 'center' }); }; d.append(b); } t.append(d); }); p.append(t);
  p.append(el(`<div class="dx"><p>${c.dx}</p><p>${c.note}</p></div>`), c.dis ? disBox(c) : '', el(`<p class="mut">${LOW} <a href="https://doi.org/10.1161/STR.0000000000000513">2026 AHA/ASA guideline</a>, <a href="https://doi.org/10.1007/s00415-016-8180-6">Heldner et al., 2016</a></p>`));
  const b = el('<div class="row"></div>'), add = (t, f, k) => { const x = el(`<button class="${k || ''}">${t}</button>`); x.onclick = f; b.append(x); return x; };
  add('New patient', () => { start(ex.g); scrollTo(0, 0); }, 'go'); add('Same patient again', () => { begin(c, ex.g); scrollTo(0, 0); }); add('Back to start', () => { ex = null; keep(); idle(); drawExam(); scrollTo(0, 0); });
  const txt = ['NIHSS simulator: practice record. Not a certification and not a clinical score.', `${ex.test ? 'Test' : 'Learn'} mode. Invented patient: ${c.dx}.`, `Total ${r.mine}${un.length ? `, incomplete: ${un.map(i => `${ITEMS[i].n} UN (${ex.un[i]})`).join(', ')}` : ''}. Answer ${rng}${kun.length ? ', incomplete' : ''}. Items right ${r.right} of 15.`, ...r.rows.map(q => `${ITEMS[q.i].n} ${ITEMS[q.i].t}: ${q.mine} (answer ${c.alt && c.alt[q.i] ? c.alt[q.i].join(' or ') : q.key})`)].join('\n');
  const cp = add('Copy practice record', () => { navigator.clipboard.writeText(txt).then(() => { cp.textContent = 'Copied'; }, () => { if (!p.querySelector('textarea')) { const a = el('<textarea rows="8" readonly style="width:100%;font-size:16px" aria-label="Practice record"></textarea>'); a.value = txt; p.append(a); a.select(); } }); });
  // The downloaded file can print. A page inside claude.ai cannot.
  if (location.protocol === 'file:') add('Print score sheet', () => { const o = $('sheet') || document.body.appendChild(el('<pre id="sheet"></pre>')); o.textContent = txt + '\n\nName:                              Date:'; print(); });
  p.append(b);
}
const idle = () => { hush(); P = null; S.patient(null); S.stop(); $('card').hidden = $('count').hidden = true; S.view('whole'); };
const keep = () => { const h = window.claude && window.claude.hot; if (h && h.snapshot) h.snapshot(state); };
const state = () => ex ? { id: ex.c.id, g: ex.g || '', i: ex.i, mine: ex.mine, over: ex.over || 0, did: ex.did.map(d => [...d]), shown: Object.keys(ex.shown), un: ex.un, test: ex.test } : {};
function restore(d) { const c = d && CASES.find(c => c.id === d.id); if (!c) return; ex = { c, g: d.g, i: d.i, mine: d.mine, over: d.over, un: d.un || {}, test: !!d.test, did: d.did.map(x => new Set(x)), shown: Object.fromEntries((d.shown || []).map(k => [k, 1])) }; }

/* ---------- a normal examination to watch ---------- */
const TOUR = [['hi'], ['month', 'age'], ['eyes', 'grip'], ['follow'], ['field-UR', 'field-UL', 'field-LR', 'field-LL', 'field-B'], ['teeth', 'brows', 'shut'], ['arm-L'], ['arm-R'], ['leg-L'], ['leg-R'], ['nose-R', 'nose-L', 'heel-R', 'heel-L'], ['pin-R-f', 'pin-L-f', 'pin-R-a', 'pin-L-a', 'pin-R-l', 'pin-L-l'], ['pic', 'names', 'sentences'], ['words'], ['touch-R', 'touch-L', 'touch-B']];
const TIMING = ['Start with your voice. Touch him or cause pain only if he does not respond.', 'Only the first answer counts. No hints.', 'Only the first attempt counts. You may show him.', 'Move the finger slowly to each side.', 'One quadrant at a time, then both sides together.', 'You may show him.', 'Count 10 seconds from when you let go.', 'Count 10 seconds from when you let go.', 'Count 5 seconds. He lies flat.', 'Count 5 seconds. He lies flat.', 'Eyes open. Test all four limbs.', 'Compare the two sides, one area at a time.', 'Give him time. The picture, then the names, then the sentences.', 'Listen to how clear the sounds are.', 'Each side alone, then both together. Eyes closed.'];
const TSAY = { field: 'fields', pin: 'pin', touch: 'touch' };
let tr = null, trN = 0;
function tourStart() { tr = { i: 0, k: -1, play: true }; P = NORMAL; ex = null; S.patient(P); tourItem(0); }
function tourItem(i) { tr.i = i; tr.k = -1; told = {}; trN++; rest(i); drawExam(); if (tr.play) tourNext(); if (innerWidth < 900) scrollTo(0, 0); }
function tourNext() {
  const me = ++trN, mine = () => tr && trN === me && tab === 'exam'; tr.k++;
  if (tr.k >= TOUR[tr.i].length) { if (tr.i < 14) return tourItem(tr.i + 1); tr.k = TOUR[14].length; tr.play = false; return drawExam(); }
  drawExam(); const id = TOUR[tr.i][tr.k], a = ACTS[tr.i]().find(x => x.id === id), t0 = performance.now(), r = doAct(a), d = TSAY[a.k] || a.k, need = (VOICE['doc-' + d] ? len('doc-' + d) : 0) + (['hi', 'month', 'age', 'pic', 'names', 'sentences', 'words'].includes(a.k) ? len((a.k in P.say ? 'normal-' : vid() + '-') + a.k) + .5 : 0) + 1.1;
  const go2 = () => { const left = need - (performance.now() - t0) / 1000; setTimeout(() => { if (mine() && tr.play) tourNext(); }, Math.max(700, left * 1000)); };
  if (r) r.done = go2; else go2();
}
function tourEnd() { tr = null; trN++; idle(); drawExam(); scrollTo(0, 0); }
function drawTour(p) {
  const i = tr.i, it = ITEMS[i], end = i === 14 && tr.k >= TOUR[14].length;
  const d = el('<div class="dots" role="group" aria-label="Items"></div>'); ITEMS.forEach((t, j) => { const b = el(`<button${j === i ? ' aria-current="step"' : ''} aria-label="Item ${t.n}, ${t.t}">${t.n}</button>`); b.onclick = () => tourItem(j); d.append(b); });
  p.append(el(`<div><h2>A normal exam</h2><p class="mut">Part ${i + 1} of 15. This man has nothing wrong. Keep this order with every patient.</p></div>`), el(`<div class="chart"><p><b>${P.date}</b> · Age <b>${P.age}</b></p></div>`), d, el(`<h2>${it.n}. ${it.t}</h2>`));
  { const cur = d.children[i]; if (d.scrollWidth > d.clientWidth) d.scrollLeft = cur.offsetLeft - 120; }
  const ol = el('<ol class="tour"></ol>'); let said = ''; TOUR[i].forEach((id, k) => { const a = ACTS[i]().find(x => x.id === id), q = DOCT[TSAY[a.k] || a.k], show = q !== said; said = q; ol.append(el(`<li${k === tr.k ? ' aria-current="step"' : ''}><b>${a.label}</b>${show ? `<span>Say: "${q}"</span>` : ''}</li>`)); });
  p.append(ol, i === 4 ? ownBox(NORMAL) : '', el(`<p>${TIMING[i]}</p>`), el(`<div class="fb"><b>Score 0.</b> ${it.s[0]}.</div>`));
  const f = el('<div class="foot"><p class="tot">Total <b>0</b></p><div class="row"></div></div>'), r = f.lastChild, add = (t, fn, k, off) => { const b = el(`<button class="${k || ''}">${t}</button>`); b.disabled = !!off; b.onclick = fn; r.append(b); };
  add('Back', () => tourItem(i - 1), '', !i); add(tr.play ? 'Pause' : end ? 'Watch again' : 'Play', () => { if (end) { tr.play = true; return tourItem(0); } tr.play = !tr.play; if (tr.play) { tr.k = Math.max(-1, tr.k - 1); tourNext(); } else { trN++; drawExam(); } }); if (!end) add('Next', () => tourItem(i + 1), '', i === 14); add(end ? 'Examine a patient' : 'Leave this patient', tourEnd, end ? 'go' : ''); p.append(f);
}

/* ---------- one item at a time ---------- */
const PR = [[0], [1], [2], [3], [4], [5], [6, 7], [8, 9], [10], [11], [12], [13], [14]], PN = ['Consciousness', 'Questions', 'Commands', 'Gaze', 'Visual fields', 'Face', 'Arm', 'Leg', 'Ataxia', 'Sensory', 'Language', 'Dysarthria', 'Neglect'];
let pr = { g: 5, show: true, v: null, ans: null, n: 0, ok: 0, last: '' };
const VOICED = ['pca', 'parietal', 'thalamus', 'tia', 'aca'];
// Make a patient who scores v on item i and is otherwise well. Items that depend on speech or alertness use the written patients.
function make(i, v) {
  const s = pick(['L', 'R']), o = other(s), real = [0, 1, 2, 12, 13].includes(i) ? CASES.filter(c => c.key[i] === v && !(i === 13 && v !== 'UN' && c.f.loc > 1)) : []; if (real.length) return pick(real);
  const who = pick(VOICED), vd = CASES.find(c => c.id === who), b = { ...vd, id: 'syn', vid: vd.id, skin: pick([0, 1, 2, 3]), gown: pick([0, 1]), why: {}, alt: null }, f = { loc: 0, cmd: [1, 1], lang: 0, dys: 0 }, w = b.why;
  const pal = { side: SN[s], bed: { L: 'left', R: 'right' } };
  if (i === 3) { const k = v === 1 ? pick(['over', 'vi']) : v === 2 ? pick(['dev', 'total']) : ''; if (k === 'over') { f.gaze = { dev: s, over: 1 }; w[3] = `The eyes rest to his ${SN[s]} but can be brought across the midline.`; } if (k === 'vi') { f.gaze = { vi: s }; w[3] = `The ${SN[s]} eye does not move outward: an isolated sixth nerve palsy.`; } if (k === 'dev') { f.gaze = { dev: s, over: 0 }; w[3] = `The eyes stay to his ${SN[s]}, even when the head is turned.`; } if (k === 'total') { f.gaze = { total: 1 }; w[3] = 'The eyes do not move to either side, even when the head is turned.'; } if (!v && Math.random() < .4) { f.ny = s; w[3] = 'The eyes beat but reach both sides. Nystagmus is not scored.'; } }
  if (i === 4) { const q = pick(['U', 'L']); f.vf = v === 1 ? [q + s] : v === 2 ? ['U' + s, 'L' + s] : v === 3 ? ['UL', 'LL', 'UR', 'LR'] : []; w[4] = [`All four quadrants are seen, alone and together.`, `He misses the ${q === 'U' ? 'upper' : 'lower'} ${SN[s]} quadrant. It is missing in the field of each eye: a homonymous quadrantanopia.`, `He misses both ${SN[s]} quadrants. The ${SN[s]} half is missing in the field of each eye: a homonymous hemianopia.`, 'He sees nothing in any quadrant.'][v]; if (v === 3) f.blind = 1; }
  if (i === 5) { f.face = v ? { [s]: [v === 3 ? 1 : 0, [0, .42, .95, 1][v]] } : {}; w[5] = ['The two sides move equally.', `The ${SN[s]} side of the mouth lags slightly when he shows his teeth.`, `The ${SN[s]} lower face hardly moves. The forehead and eye closing are normal.`, `The ${SN[s]} forehead, eye closing and mouth all fail.`][v]; if (v === 3 && Math.random() < .35) { f.face = { L: [1, 1], R: [1, 1] }; w[5] = 'Nothing moves on either side. The face looks even, but complete paralysis of both sides is 3.'; } }
  if (i === 6 || i === 7) { const a = i === 6 ? 'L' : 'R'; f.arm = { [a]: v }; if (v === 'UN') w[i] = 'The arm is missing. Record UN and the reason.'; } if (i === 8 || i === 9) f.leg = { [i === 8 ? 'L' : 'R']: v };
  if (i === 10) { f.atx = v === 0 ? {} : v === 1 ? { ['a' + s]: 1 } : { ['a' + s]: 1, ['l' + s]: 1 }; if (v === 'UN') { f.arm = { [s]: 'UN' }; w[10] = `The ${SN[s]} arm is missing, so ataxia cannot be tested there. The form allows UN with the reason. Scoring the other limbs, here 0, is accepted too.`; f.atx = {}; } else if (v === 0 && Math.random() < .5) { f.arm = { [s]: 2 }; f.leg = { [s]: 2 }; w[10] = `The ${SN[s]} side is slow and falls short because it is weak. That is not ataxia.`; } else w[10] = ['Every limb is accurate.', `Only the ${SN[s]} arm misses its target.`, `The ${SN[s]} arm and the ${SN[s]} leg both miss.`][v]; }
  if (i === 11) { const n = v; f.sens = v ? { [s]: { f: n, a: n, t: n, l: n } } : {}; if (v === 1 && Math.random() < .4) f.sens = { [s]: { l: 1 } }; w[11] = ['Every pin is sharp.', `The pin is dull on his ${SN[s]}, but he feels it.`, `He does not feel the pin at all on his ${SN[s]} face, arm and leg.`][v]; }
  if (i === 14) { f.ext = v === 1 ? { [pick(['tact', 'vis'])]: 'L' } : v === 2 ? { tact: 'L', vis: 'L' } : null; w[14] = ['He reports both sides when both are touched or shown together.', `He misses his left with both sides together, but only to ${f.ext && f.ext.tact ? 'touch' : 'vision'}. One modality is 1.`, 'He misses his left with both sides together, to touch and to vision. Two modalities are 2.'][v]; }
  void o; void pal; b.f = f; b.key = scoreFrom(f); if (i === 10 && v === 'UN') { b.key[10] = 'UN'; b.alt = { 10: [0, 'UN'] }; } return b; }
const levels = i => optsOf(i).map(o => o[0]).filter(v => !(v === 'UN' && (i === 8 || i === 9)));
function setItem(v) { const it = pick(PR[pr.g]), l = levels(it), k = v === undefined ? pick(l.length > 2 ? l.filter(x => x !== pr.last) : l) : v; pr.i = it; pr.last = k; P = make(it, k); pr.v = k; pr.ans = null; pr.did = new Set(); told = {}; S.patient(P); rest(it); drawItems(); if (v !== undefined) { const a = ACTS[it]()[[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0][it]]; if (![1, 12, 13].includes(it)) doAct(a); } }
function drawItems() {
  const p = $('panel'), i = pr.i, it = ITEMS[i]; p.textContent = '';
  p.append(el('<div><h2>One item at a time</h2><p class="mut">See what each score looks like, then test yourself on new patients.</p></div>'));
  const c = el('<div class="chips" role="group" aria-label="Item"></div>'); PN.forEach((n, g) => { const b = el(`<button aria-pressed="${g === pr.g}"><b>${PR[g].length > 1 ? parseInt(ITEMS[PR[g][0]].n) : ITEMS[PR[g][0]].n}</b> ${n}</button>`); b.onclick = () => { pr.g = g; pr.n = pr.ok = 0; setItem(pr.show ? 0 : undefined); }; c.append(b); }); p.append(c);
  const s = el(`<div class="seg" role="group" aria-label="Mode"><button aria-pressed="${pr.show}">Show me each score</button><button aria-pressed="${!pr.show}">Test me</button></div>`); s.children[0].onclick = () => { pr.show = true; setItem(0); }; s.children[1].onclick = () => { pr.show = false; pr.n = pr.ok = 0; setItem(); }; p.append(s);
  p.append(el(`<div><h2>${it.n}. ${it.t}</h2><p class="mut">${pr.show ? 'Pick a score to bring in a patient who has it, then run the tests.' : it.tip}</p></div>`));
  if ([1].includes(i) || i === 0 && 0) p.append(el(`<div class="chart"><b>${P.date}</b> · Age <b>${P.age}</b></div>`));
  if (pr.show) { p.append(optBtns(i, pr.v, v => setItem(v)), actBtns(i, pr.did)); if (i === 4) p.append(ownBox(P)); if (whyOf(P, i)) p.append(el(`<div class="fb"><b>Score ${P.key[i]}.</b> ${whyOf(P, i)}</div>`)); }
  else { p.append(actBtns(i, pr.did), optBtns(i, pr.ans, v => { if (pr.ans !== null) return; pr.ans = v; pr.n++; if (okFor(P, i, v)) pr.ok++; drawItems(); }, pr.ans === null ? undefined : 1, k => okFor(P, i, k)));
    if (i === 4) { if (pr.ans !== null) p.querySelector('.act').after(ownBox(P)); else p.append(el('<p class="mut">Answer to see the test through his eyes.</p>')); }
    if (pr.ans !== null) { const ok = okFor(P, i, pr.ans); p.append(el(`<div class="fb ${ok ? '' : 'no'}" role="status"><b>${ok ? 'Correct.' : `The answer is ${P.key[i]}.`}</b> ${explain(P, i, pr.ans)}</div>`)); }
    const f = el(`<div class="foot"><p>${pr.n ? `<b>${pr.ok}</b> of <b>${pr.n}</b> right` : ''}</p></div>`), b = el(`<button class="${pr.ans === null ? '' : 'go'}">${pr.ans === null ? 'Skip' : 'Next case'}</button>`); b.onclick = () => setItem(); f.append(b); p.append(f); }
  soundNote(p, i); if (i === 12 || i === 13) p.append(compareVoices());
  p.append(ruleBox(i, pr.show));
}
// The same picture described by six patients, with the language and dysarthria score of each.
const SIX = [['pca', 'Normal speech', 0, 0], ['aca', 'Slow to start, but correct', 0, 0], ['capsule', 'Mild dysarthria', 0, 1], ['bulbar', 'Severe dysarthria', 0, 2], ['broca', 'Nonfluent aphasia with some slurring', 1, 1], ['wernicke', 'Fluent aphasia', 2, 0]];
function compareVoices() { const d = el('<details><summary>Compare six voices</summary><p class="mut">Each man describes the picture. Listen for the words, then for how clear the sounds are.</p></details>'); for (const [id, t, l, y] of SIX) { const r = el(`<div class="six"><button aria-label="Play: ${t}">Play</button><span>${t}<small>Language ${l}, dysarthria ${y}</small></span></div>`); r.firstChild.onclick = () => { hush(); $('card').hidden = true; if (muted) return bubble('n', '(turn the sound on)'); play(id + '-pic'); bubble('n', t); }; d.append(r); } return d; }

/* ---------- the rules quiz ---------- */
let qz = null; const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// Why a patient may not be able to take part, and what the form says about each reason.
const BARRIERS = [
  ['Coma (1a is 3)', 'The form fixes only two items: item 8 is 2 and item 9 is 3. Item 7 is 0, because he cannot do the task. Score the rest from what you find. Item 11 has no coma rule in the form. It is scored only if present, which gives 0, but many courses teach 2. Both are accepted here. Use the rule you were taught.'],
  ['Weakness from before', 'Score what he does today, even if it is old, and write that it is old. Do not subtract it.'],
  ['Aphasia', 'If he does not understand the questions, 1b is 2. Show him the commands. For the limbs, use an urgent voice and pantomime, never pain. It is not a reason for UN. Do not add points for dysarthria or ataxia because of it: item 10 is only about clear sounds, and item 7 is 0 if he cannot understand the task.'],
  ['Tube or other barrier to speech', '1b is 1 and item 10 is UN with the reason. Ask him to write for item 9.'],
  ['Severe dysarthria', '1b is 1 and item 10 is 2. Judge language by writing.'],
  ['Language barrier', '1b is 1 if that is why he cannot answer. The form gives no other rule. Get an interpreter.'],
  ['Blindness', 'Item 3 is 3. This includes blindness from before. Test gaze by reflex movement. For item 7 he touches his nose from an outstretched arm. For item 9 put objects in his hand and have him repeat.'],
  ['Amputation or fused joint', 'UN with the reason, for that limb, with or without a prosthesis. Pain, stiffness and weakness are not UN.'],
  ['Hearing loss', 'The form has no rule. Write the questions or use a sign language interpreter, and note how you asked.'],
  ['Sedation', 'The form has no rule and no UN for it. Score what you see, note the drug and dose, and repeat when it wears off.'],
  ['Effort that varies', 'Score what he does without coaching. For 1b and 1c, only the first attempt counts.']];
const barrierBox = () => el(`<section class="bar"><h2>When a patient cannot take part</h2><p class="mut">Find out why first. The reason changes the score.</p><dl>${BARRIERS.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><p class="mut"><a href="${FORM}">Official form</a></p></section>`);
function drawRules() { drawQuiz(); $('rulesp').append(barrierBox()); }
function drawQuiz() { const p = $('rulesp'); if (!qz) qz = { o: shuffle(RULES.filter(Boolean)), n: 0, ok: 0, a: null }; p.textContent = ''; if (qz.n >= qz.o.length) { p.append(el(`<h2>${qz.ok} of ${qz.o.length} right</h2>`)); const b = el('<button class="go" style="justify-self:start">Start again</button>'); b.onclick = () => { qz = null; drawRules(); }; p.append(b); return; }
  const [q, o, a, w] = qz.o[qz.n]; p.append(el(`<div><h2>Scoring rules</h2><p class="mut">Question ${qz.n + 1} of ${qz.o.length}${qz.n || qz.a !== null ? `, ${qz.ok} right so far` : ''}</p></div>`), el(`<p class="q">${q}</p>`)); const w2 = el('<div class="opts" role="group" aria-label="Answers"></div>'); o.forEach((t, k) => { const b = el(`<button>${t}</button>`); if (qz.a !== null) { b.disabled = true; if (k === a) b.classList.add('good'); else if (k === qz.a) b.classList.add('bad'); } b.onclick = () => { qz.a = k; if (k === a) qz.ok++; drawRules(); }; w2.append(b); }); p.append(w2);
  if (qz.a !== null) { p.append(el(`<div class="fb ${qz.a === a ? '' : 'no'}" role="status"><b>${qz.a === a ? 'Correct.' : 'Not this one.'}</b> ${w}</div>`)); const b = el('<button class="go" style="justify-self:start">Next question</button>'); b.onclick = () => { qz.n++; qz.a = null; drawRules(); }; p.append(b); b.focus({ preventScroll: true }); } }

/* ---------- sources ---------- */
const REF = [['National Institute of Neurological Disorders and Stroke. NIH Stroke Scale.', 'https://catalog.ninds.nih.gov/sites/default/files/publications/nih-stroke-scale.pdf'], ['Brott T, et al. Measurements of acute cerebral infarction: a clinical examination scale. Stroke. 1989;20:864-870.', 'https://doi.org/10.1161/01.str.20.7.864'], ['Lyden P, et al. Improved reliability of the NIH Stroke Scale using video training. Stroke. 1994;25:2220-2226.', 'https://doi.org/10.1161/01.str.25.11.2220'], ['Woo D, et al. Does the National Institutes of Health stroke Scale favor left hemisphere strokes? Stroke. 1999;30:2355-2359.', 'https://doi.org/10.1161/01.str.30.11.2355'], ['Josephson SA, et al. NIH Stroke Scale reliability in ratings from a large sample of clinicians. Cerebrovasc Dis. 2006;22:389-395.', 'https://doi.org/10.1159/000094857'], ['Sato S, et al. Baseline NIH Stroke Scale Score predicting outcome in anterior and posterior circulation strokes. Neurology. 2008;70:2371-2377.', 'https://doi.org/10.1212/01.wnl.0000304346.14354.0b'], ['Lyden P, et al. National Institutes of Health Stroke Scale certification is reliable across multiple venues. Stroke. 2009;40:2507-2511.', 'https://doi.org/10.1161/STROKEAHA.108.532069'], ['Lyden P. Using the National Institutes of Health Stroke Scale: a cautionary tale. Stroke. 2017;48:513-519.', 'https://doi.org/10.1161/STROKEAHA.116.015434'], ['Prabhakaran S, et al. 2026 guideline for the early management of patients with acute ischemic stroke: a guideline from the American Heart Association/American Stroke Association. Stroke. 2026;57:e316-e436.', 'https://doi.org/10.1161/STR.0000000000000513'], ['Heldner MR, et al. National Institutes of Health Stroke Scale score and vessel occlusion in 2152 patients with acute ischemic stroke. Stroke. 2013;44:1153-1157.', 'https://doi.org/10.1161/STROKEAHA.111.000604'], ['Heldner MR, et al. Clinical prediction of large vessel occlusion in anterior circulation stroke: mission impossible? J Neurol. 2016;263:1633-1640.', 'https://doi.org/10.1007/s00415-016-8180-6'], ['De Santis F, et al. Acute treatment of disabling and nondisabling minor ischemic stroke: expert guidance for clinicians. Stroke. 2026;57:549-559.', 'https://doi.org/10.1161/STROKEAHA.125.053504'], ['American Heart Association. NIH Stroke Scale eLearning course.', COURSE], ['WakeMed. NIHSS Scoring: Tips and Tricks (hospital teaching on scoring in coma).', 'https://wakemed.org/sites/default/files/pdf/Stroke%20Resource%20Center/NIHSS%20Scoring%20-%20Tips%20and%20Tricks.pdf'], ['Stryker. NIHSS with notes for comatose and intubated patients.', 'https://www.stryker.com/content/dam/stryker/education-and-training/focusrn/resources/stroke-care/NIHSS+-+with+notes+for+comatose+and+intubated+patients.pdf']];
$('refs').innerHTML = REF.map(([t, u]) => `<li>${t.replace(/\.$/, '')}. <a href="${u}">${u.startsWith('https://doi.org/') ? u.replace('https://doi.org/', 'doi:') : new URL(u).hostname.replace('www.', '')}</a></li>`).join('');
const met = (n, id) => `<a href="https://www.metmuseum.org/art/collection/search/${id}">${n}</a>`;
const CC0 = '<a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a>';
$('cred').innerHTML = [
  `NIH Stroke Scale: item definitions, reading sentences and word list. From the <a href="${FORM}">form of the National Institute of Neurological Disorders and Stroke</a>, a US government work in the public domain. Definitions shortened.`,
  'Patient\'s face, from <a href="https://github.com/ICT-VGL/ICT-FaceKit">ICT FaceKit</a>, © 2020 USC Institute for Creative Technologies. <a href="ict-facekit-license.txt">MIT license</a>. Adapted into an invented face, not a real person.',
  `Body and examiner's hands, from the <a href="https://github.com/makehumancommunity/makehuman">MakeHuman</a> base mesh. ${CC0}. Adapted: posed, dressed and animated.`,
  'Examiner in the patient\'s view: a computer drawing made from the same face model. Not a real person.',
  '3D patient and speech engine, from the <a href="https://github.com/shervinbd/stroke-syndrome-simulator">Stroke syndrome simulator</a> by Shervin Badihian. <a href="https://github.com/shervinbd/stroke-syndrome-simulator/blob/main/LICENSE">MIT license</a>. New movements and voices added.',
  'Picture card: Winslow Homer, Snap the Whip, 1872, from <a href="https://commons.wikimedia.org/wiki/Category:Snap_the_Whip_(Winslow_Homer)">Wikimedia Commons</a>. Public domain. Resized.',
  `Objects: ${met('chair', 1912)}, ${met('key', 462982)}, ${met('glove', 83452)}, ${met('watch', 194041)}, ${met('teapot', 8353)} and ${met('scissors', 200460)}, from The Metropolitan Museum of Art, Open Access. ${CC0}. Cropped.`,
  'Voices: computer made with <a href="https://huggingface.co/hexgrad/Kokoro-82M">Kokoro-82M</a>. <a href="https://www.apache.org/licenses/LICENSE-2.0">Apache 2.0 license</a>. Some altered to imitate speech disorders.',
  'Software: <a href="https://threejs.org">three.js</a>. <a href="https://github.com/mrdoob/three.js/blob/dev/LICENSE">MIT license</a>. Not changed.',
  'Typefaces: <a href="../../assets/fonts/figtree-LICENSE.txt">Figtree</a> and <a href="../../assets/fonts/rounded-LICENSE.txt">Rounded M+ 1c</a>, SIL Open Font License 1.1. Changed: Rounded M+ 1c keeps Latin letters only.'
].map(t => `<li>${t}</li>`).join('');

// The panel is drawn again after each choice. Keep keyboard focus on the same button, or move it to the next step.
function holdFocus(draw) { return (...x) => { const p = $('panel'), a = document.activeElement, on = p.contains(a) && a !== p, t = on && a.textContent; const r = draw(...x); if (on && !p.contains(document.activeElement)) { const b = [...p.querySelectorAll('button:not(:disabled)')], n = b.find(q => q.textContent === t) || p.querySelector('.foot .go:not(:disabled)') || b[0]; if (n) n.focus({ preventScroll: true }); } return r; }; }
drawExam = holdFocus(drawExam); drawItems = holdFocus(drawItems);

/* ---------- pages ---------- */
let tab = '';
function route() { const h = location.hash.slice(1), t = ['exam', 'items', 'rules', 'about'].includes(h) ? h : 'exam'; if (t === tab) return; tab = t; tr = null; trN++; document.querySelectorAll('#tabs a').forEach(a => a.hash === '#' + t ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); $('lab').hidden = t === 'rules' || t === 'about'; $('rulesp').hidden = t !== 'rules'; $('aboutp').hidden = t !== 'about'; hush(); if (!S.alive && !$('lab').hidden) { if (t === 'exam') drawExam(); return; } if (t === 'exam') { if (ex) { P = ex.c; S.patient(P); rest(ex.over ? 0 : ex.i); } else idle(); drawExam(); } if (t === 'items') setItem(pr.show ? 2 : undefined); if (t === 'rules') drawRules(); scrollTo(0, 0); }
addEventListener('hashchange', route);
const sndUI = () => { $('mute').textContent = muted ? 'Sound off' : 'Sound on'; $('mute').setAttribute('aria-pressed', muted); $('desc').setAttribute('aria-pressed', describe); }; sndUI();
const setMuted = v => { au.muted = muted = v; sndUI(); if (tab === 'exam') drawExam(); if (tab === 'items') drawItems(); }; SND?.on(setMuted); $('mute').onclick = () => { if (SND) SND.set(!muted); else { save('muted', !muted); setMuted(!muted); } }; $('desc').onclick = () => { describe = !describe; save('desc', describe); sndUI(); };
$('gl').addEventListener('keydown', e => { const k = { ArrowLeft: -40, ArrowRight: 40 }[e.key]; if (k) { const c = $('gl'), f = (t, x) => (t === 'pointerup' ? window : c).dispatchEvent(new PointerEvent(t, { clientX: 200 + x, clientY: 200, buttons: 1, bubbles: true })); f('pointerdown', 0); f('pointermove', -k); f('pointerup', 0); e.preventDefault(); } });
const pg = [0, 0]; let last = 0;
function loop(n) { const dt = Math.min(.1, (n - last) / 1000 || .016); last = n; if (!$('lab').hidden && !document.hidden && !window.STOP) S.frame(S.clock + dt, dt); requestAnimationFrame(loop); }
function boot(d) { restore(d); route(); S.load((i, v) => { pg[i] = v; $('lp').value = pg[0] * .75 + pg[1] * .2; }).then(() => voices).then(() => { $('load').hidden = true; tab = ''; route(); requestAnimationFrame(loop); }).catch(e => { console.error(e); $('lt').textContent = 'The 3D patient could not start in this browser. The scoring rules still work.'; $('lp').hidden = true; }); }
const hot = window.claude && window.claude.hot; if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
window.NIHSS = { S, start, begin, doAct, ACTS, get ex() { return ex; }, get tour() { return tr; }, tourStart, setItem, make, pr, levels };
}
