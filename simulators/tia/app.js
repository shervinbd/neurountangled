// Page logic: the patients, the replay of a spell, the voices, the sources and the tabs.
{
const $ = i => document.getElementById(i), el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const save = (k, v) => { try { localStorage.setItem('tia-' + k, JSON.stringify(v)); } catch { } }, read = (k, d) => { try { return JSON.parse(localStorage.getItem('tia-' + k)) ?? d; } catch { return d; } };
const S = Stage($('gl'), () => { $('load').hidden = false; $('lt').textContent = 'The 3D view stopped. Reload the page to start it again.'; $('lp').hidden = true; });
const HE = { m: { He: 'He', he: 'he', His: 'His', who: 'Man' }, f: { He: 'She', he: 'she', His: 'Her', who: 'Woman' } }, he = c => HE[c.sex];
const shortCite = t => { const a = t.split('. ')[0].replace(/ \p{Lu}{1,3}(?=,|$)/gu, '').replace(/, et al$/, ' et al.').replace(', ', ' and '); return `${a}, ${(t.match(/\. ((?:19|20)\d\d)(?=[;:.]|$)/) || [])[1]}`; };
const DOI = k => 'https://doi.org/' + REFS[k][1], short = k => shortCite(REFS[k][0]);
const link = k => `<a href="${DOI(k)}">${short(k)}</a>`, links = a => a && a.length ? ' ' + a.map(link).join('; ') : '';

/* ---------- voices ---------- */
const SND = window.Neurountangled?.sound; let muted = SND ? SND.off : read('muted', false); const au = new Audio(); au.muted = muted; let clip = null, clipT = 0, talkT = [];
// The lips move only for the patient's own lines, not for the examiner (doc) or a witness (w).
S.mouth = () => { if (!clip || clip.startsWith('doc') || clip.includes('-w-')) return 0; const e = VOICE[clip] || '', t = au.paused || muted ? (performance.now() - clipT) / 1000 : au.currentTime; return +(e[Math.floor(t * 20)] || 0); };
const len = k => (VOICE[k] || '').length / 20; let bytes = null; const urls = {};
// Some storage adds a tag at the start of voice.mp3, which moves every clip by the same number of bytes.
const CLIP_BYTES = Object.values(VOICE_AT).reduce((n, r) => n + r[1], 0);
const clipUrl = k => { const r = VOICE_AT[k]; if (!bytes || !r) return ''; const add = bytes.length - CLIP_BYTES, a = r[0] ? r[0] + add : 0; return urls[k] = urls[k] || URL.createObjectURL(new Blob([bytes.subarray(a, r[0] + add + r[1])], { type: 'audio/mpeg' })); };
const voices = fetch('voice.mp3?v=261226r').then(r => { if (!r.ok) throw Error('voice ' + r.status); return r.arrayBuffer(); }).then(b => { bytes = new Uint8Array(b); }).catch(e => { console.error(e); $('mute').title = 'The voices could not be loaded'; });
function play(k) { clip = k; clipT = performance.now(); if (!VOICE[k]) return; SND?.hint(true); const u = clipUrl(k); if (!u) return; au.src = u; au.play().catch(() => { }); }
const later = (f, s) => talkT.push(setTimeout(f, s * 1000)), hush = () => { talkT.forEach(clearTimeout); talkT = []; au.pause(); clip = null; $('talk').textContent = ''; $('who').hidden = true; };
function bubble(c, t) { const p = document.createElement('p'); p.className = c; p.textContent = t; const b = $('talk'); if (c === 'd') b.textContent = ''; else b.querySelectorAll('p:not(.d)').forEach(x => x.remove()); b.append(p); }
const clean = t => t.replace(/\s*\[[\d.]+\]\s*/g, ' ').trim();
// The examiner asks, then the patient or the witness answers.
function speak(ask, id, line, who) { hush(); play('doc-' + ask); bubble('d', ASK[ask]); if (line) later(() => { if (who) { $('who').textContent = who; $('who').hidden = false; } play(id); bubble('p', clean(line)); }, len('doc-' + ask) + .3); }

/* ---------- the patient's room ---------- */
let P = null, over = null, pl = null; const ov = $('ov');
const show3d = c => { P = { ...c, f: state(c, c.to).f }; over = null; ov.hidden = true; $('sr').textContent = he(c).His + ' right'; $('sl').textContent = he(c).His + ' left'; S.patient(P); };
const sideTags = on => { $('sr').hidden = $('sl').hidden = !on; };
const mount = home => { if ($('room').parentNode !== home) home.prepend($('room')); };
const box = k => { home.classList.toggle('reading', !!k); $('scanbox').hidden = k !== 'scan'; $('pic').hidden = k !== 'pic'; $('snd').hidden = !!k; sideTags(!k && !over); };

/* ---------- replay of a spell ---------- */
const CHECK = { talk: 'Talk to ', teeth: 'Look at the face', follow: 'Check the eyes', gaze: 'Look at the eyes', nose: 'Finger to nose' };
function Player(c, home, o = {}) {
  hush(); if (pl) pl.stop(); const w = el('<div class="player"></div>'); if (o.quiet) { mount(home); home.append(w); } else home.append(w);
  let m = c.from, on = false, eyes = c.view !== 'bed', f = {}; P = { ...c, f }; S.patient(P); box(''); $('sr').textContent = he(c).His + ' right'; $('sl').textContent = he(c).His + ' left';
  const run = el(`<div class="ctl"><button class="go">Play</button><input type="range" min="${c.from}" max="${c.to}" step="${(c.to - c.from) / 400}" aria-label="Time"><output></output></div>`), st = Strip(c, v => { on = false; set(v); }), bt = run.querySelector('button'), sl = run.querySelector('input'), out = run.querySelector('output');
  w.append(run, st.el); const now = el('<p class="nowis" role="status"></p>'); w.append(now);
  const acts = el('<div class="row act"></div>');
  if (c.view === 'bed') { for (const k of c.checks || []) { const b = el(`<button>${k === 'talk' ? 'Talk to ' + (c.sex === 'm' ? 'him' : 'her') : CHECK[k]}</button>`); b.onclick = () => check(k); acts.append(b); } if (c.sight) { const b = el(`<button aria-pressed="false">See through ${he(c).His.toLowerCase()} eyes</button>`); b.onclick = () => { eyes = !eyes; b.setAttribute('aria-pressed', eyes); view(); }; acts.append(b); } w.append(el(`<p class="mut">Stop at any moment and examine ${c.sex === 'm' ? 'him' : 'her'}.${c.note ? ' ' + c.note : ''}</p>`), acts); }
  else w.append(el(`<p class="mut">${c.view === 'sight' ? (o.sep === 0 ? 'What the person sees.' : `What ${he(c).he} sees with each eye.`) : 'Where it is felt. The figure faces you, so its left is on your right.'}</p>`));
  function view() { over = eyes ? (c.view === 'figure' ? 'figure' : 'sight') : null; ov.hidden = !over; $('snd').hidden = !!over; sideTags(!over); if (!eyes) S.run('hold'); set(m); }
  let W = { on: [] };
  function set(v) { m = Math.max(c.from, Math.min(c.to, v)); const s = state(c, m); for (const k in f) delete f[k]; Object.assign(f, s.f); W = s.w; if (W.zig) W.zigp = Math.max(.02, Math.min(1, m / 24)); sl.value = m; out.textContent = say(c, m); st.set(m); now.innerHTML = W.on.length ? `<b>Now:</b> ${W.on.map(t => t[0].toLowerCase() + t.slice(1)).join(', ')}` : m < 0 ? '<b>Now:</b> well' : '<b>Now:</b> no symptoms'; if (over) paint(performance.now()); bt.textContent = on ? 'Pause' : m >= c.to - 1e-6 ? 'Play again' : 'Play'; }
  const paint = t => { const r = ov.getBoundingClientRect(); if (!r.width) return; const d = Math.min(2, devicePixelRatio || 1), a = Math.round(r.width * d), b = Math.round(r.height * d); if (ov.width !== a || ov.height !== b) { ov.width = a; ov.height = b; } if (over === 'figure') drawFigure(ov, W, t); else drawSight(ov, W, t, o.sep ?? (c.view === 'sight' ? 1 : 0)); ov.setAttribute('aria-label', W.on.join(', ') || 'No symptoms'); };
  function check(k) { on = false; if (eyes) { eyes = false; acts.querySelectorAll('[aria-pressed]').forEach(b => b.setAttribute('aria-pressed', false)); view(); } if (k === 'talk') { S.run('talk'); const inn = inSpell(W); S.act.dur = len('doc-talk') + len(`${c.id}-t-${inn ? 'in' : 'ok'}`) + 1.2; speak('talk', `${c.id}-t-${inn ? 'in' : 'ok'}`, c.talk[inn ? 'in' : 'ok']); } else { hush(); play('doc-' + k); bubble('d', ASK[k]); const s = c.tr.some(t => t.fx[1] === 'L') ? 'L' : 'R'; S.run(k, ...(k === 'nose' ? [s] : [])); } set(m); }
  bt.onclick = () => { on = !on; if (on && m >= c.to - 1e-6) m = c.from; if (on) { hush(); if (!eyes) S.run('hold'); } set(m); }; sl.oninput = () => { on = false; set(+sl.value); };
  const me = { el: w, set, view, play() { if (!on) bt.onclick(); }, stop() { on = false; }, tick(t, dt) { if (on) { m += dt * (c.to - c.from) / 16; if (m >= c.to) { m = c.to; on = false; } set(m); } else if (over && (W.spin || W.tingle || W.zig)) paint(t); if (!over && !S.act) S.run('hold'); }, check, get m() { return m; }, get w() { return W; }, resize() { set(m); } };
  pl = me; view(); return me;
}
addEventListener('resize', () => pl && pl.resize());

/* ---------- patients ---------- */
let ex = null, done = read('done', {}); const twin = c => CASES.find(x => x.pair === c.pair && x !== c);
window.Neurountangled?.load(Object.entries(done));
const up = () => { if (innerWidth < 900) scrollTo(0, 0); else $('panel').scrollTop = 0; }, home = $('lab');
const pct = v => v > .99 ? 'all three right' : `${Math.round(v * 3)} of 3 right`;
let V = null;
function begin(c) { if (V) V.case = null; ex = { c, step: 'story', asked: {}, cur: null }; if (pl) { pl.stop(); pl = null; } hush(); mount(home); box(''); show3d(c); sideTags(1); S.view('whole'); draw(); up(); }
function leave() { ex = null; if (pl) { pl.stop(); pl = null; } hush(); idle(); draw(); up(); }
function idle() { box(''); show3d(CASES[0]); S.view('whole'); }
function lobby(p) {
  p.append(el(`<div><h2>Was it a TIA?</h2><p class="mut" style="margin-top:6px">Twelve people had a spell. Take the story, watch the spell again, make a first call, then read the scan and name it. They come in pairs that look alike.</p></div>`), el('<p class="note">In real life, sudden signs are an emergency, even if they have gone. Signs that last must not wait for an MRI.</p>'));
  for (const k in PAIRS) { const w = el(`<section class="pair"><h3>${PAIRS[k].t}</h3><p class="mut">${PAIRS[k].s}</p><div class="pick"></div></section>`), o = CASES.filter(c => c.pair === k); if ('BDF'.includes(k)) o.reverse();
    for (const c of o) { const b = el(`<button>${c.title}<small>${he(c).who}, ${c.age}${done[c.id] !== undefined ? ` · <b>${pct(done[c.id])}</b>` : ''}</small></button>`); b.onclick = () => begin(c); w.lastChild.append(b); } p.append(w); }
}
const STEPS = [['story', 'Story'], ['scan', 'Scan'], ['name', 'Name'], ['end', 'Answer']];
function draw() {
  const p = $('panel'); p.textContent = ''; if (!ex) return lobby(p); const { c, step } = ex;
  const b = el('<button class="back">Leave this patient</button>'); b.onclick = leave; p.append(b, el(`<ol class="steps">${STEPS.map(([k, t]) => `<li${k === step ? ' aria-current="step"' : ''}>${t}</li>`).join('')}</ol>`), el(`<div class="chart"><p><b>${he(c).who}, ${c.age}</b> · ${c.title}</p><p class="mut">${c.intro}</p></div>`));
  ({ story, scan, name, end })[step](p, c);
}
function story(p, c) {
  const { asked, cur } = ex, w = el(`<div><h3>Ask ${c.wit ? (c.sex === 'f' ? 'her and her husband' : 'him and his wife') : c.sex === 'm' ? 'him' : 'her'}</h3><div class="row act"></div></div>`);
  c.q.forEach((q, i) => { const b = el(`<button class="${cur === i ? 'now' : asked[i] ? 'did' : ''}">${q.t}${q.need && !asked[i] ? '<small>needed</small>' : ''}</button>`); b.onclick = () => { asked[i] = 1; ex.cur = i; if (pl) { pl.stop(); pl = null; } box(''); show3d(c); sideTags(1); S.run(q.wsay ? 'gaze' : 'talk'); const id = `${c.id}-${q.wsay ? 'w-' : ''}${q.ask}`; if (!q.wsay) S.act.dur = len('doc-' + q.ask) + len(id) + 1.5; speak(q.ask, id, q.say || q.wsay, q.wsay ? c.witn : ''); draw(); const k = p.querySelector('.act .now'); if (k) k.focus({ preventScroll: true }); }; w.lastChild.append(b); }); p.append(w);
  const l = c.q.map((q, i) => [q, i]).filter(([, i]) => asked[i]); if (l.length) p.append(el(`<ul class="notes">${l.map(([q, i]) => `<li${i === cur ? ' class="new"' : ''}>${q.see}</li>`).join('')}</ul>`));
  const need = lacking(c, asked), r = el(`<section class="ask"><h3>Watch the spell again</h3></section>`); p.append(r);
  if (need.length) r.append(el('<p class="mut">First ask the questions marked needed.</p>')); else { const b = el('<button class="go">Open the replay</button>'); b.onclick = () => { b.remove(); Player(c, r); if (innerWidth < 900) r.scrollIntoView({ block: 'center', behavior: 'smooth' }); }; r.append(b); }
  const ok = ready(c, asked), k = el(`<section class="ask"><h2>First call: was it low blood flow in one artery?</h2><p class="mut">${ok ? 'Decide before you see the scan.' : 'Ask the needed questions and at least one more.'}</p><div class="row act three"></div></section>`);
  for (const v in CALL) { const b = el(`<button>${CALL[v]}</button>`); b.disabled = !ok; b.onclick = () => { ex.call = v; ex.step = 'scan'; if (pl) { pl.stop(); pl = null; } hush(); draw(); up(); }; k.lastChild.append(b); } p.append(k);
}
function bpChart(r) {
  const X = i => 110 + i * 180, Y = v => 330 - (v - 40) / 100 * 280, line = (k, c) => `<polyline points="${r.data.map((d, i) => `${X(i)},${Y(d[k])}`).join(' ')}" fill="none" stroke="${c}" stroke-width="3"/>` + r.data.map((d, i) => `<circle cx="${X(i)}" cy="${Y(d[k])}" r="6" fill="${c}"/><text x="${X(i)}" y="${Y(d[k]) + (d[k] >= d[3 - k] ? -14 : 28)}" text-anchor="middle">${k === 1 ? d[1] + '/' + d[4] : d[k]}</text>`).join('');
  return `<svg viewBox="0 0 600 400" role="img" aria-label="${r.data.map(d => `${d[3]}: ${d[1]} over ${d[4]} mmHg, pulse ${d[2]} a minute`).join('. ')}">${[60, 100, 140].map(v => `<path d="M60 ${Y(v)}H540" stroke="#4a4a4e"/><text x="50" y="${Y(v) + 5}" text-anchor="end" fill="#b9b9be">${v}</text>`).join('')}${line(1, '#ff9aa8')}${line(2, '#e0b04a')}${r.data.map((d, i) => `<text x="${X(i)}" y="372" text-anchor="middle">${d[3]}</text>`).join('')}<text x="300" y="24" text-anchor="middle"><tspan fill="#ff9aa8">●</tspan> Systolic pressure (label: with diastolic), mmHg   <tspan fill="#e0b04a">●</tspan> Pulse per minute</text><text x="300" y="396" text-anchor="middle" style="font-size:13px;fill:#c9c9ce">Invented values. For education only.</text></svg>`;
}
const srcOf = u => typeof PICTURES !== 'undefined' ? PICTURES[u] : u;
const REAL = 'Real MRI from another person. The patient is invented. Selected pictures, not a full study. For education only.';
const figs = r => `<figure><img data-img="real" src="${srcOf(r.src)}" alt="${r.alt}"><figcaption>${r.cap}</figcaption></figure>` + (ex.read && r.src2 ? `<figure><img data-img="real" src="${srcOf(r.src2)}" alt="${r.alt2}"><figcaption>${r.cap2}</figcaption></figure>` : '') + `<p class="vnote">${REAL}</p>`;
function openRead(c) {
  const r = c.read; if (r.kind === 'scan') { box('scan'); V = V || Viewer($('scanbox'), a => { if (ex && ex.step === 'scan' && !ex.read) { if (a.q !== 'dwi') { ex.adc = 1; draw(); return; } ex.adc = 0; ex.mine = a; V.mine(a); draw(); } }, '. The patient is invented'); if (V.id !== r.id || V.case !== c) { V.case = c; V.open(r.id, r.at, ex.read ? 0 : ['dwi', 'adc']); } if (ex.read) { V.all(); V.mark(r.spots); } }
  else { box('pic'); $('pic').classList.toggle('duo', !!(ex.read && r.src2)); $('pic').innerHTML = r.kind === 'bp' ? bpChart(r) : figs(r); }
}
function scan(p, c) {
  const r = c.read; openRead(c); const s = el('<section class="ask"></section>'); p.append(s);
  if (!ex.read) {
    if (r.kind === 'scan') { s.append(el(`<h2>Is there a new infarct?</h2>`), el('<p>Go through the slices. On the diffusion scan, tap the bright spot that you think is new, and check it on the ADC map. Then choose.</p>')); const w = el('<div class="row"></div>'), a = el('<button class="go">This spot looks new</button>'), b = el('<button>No definite new spot</button>'), u = el('<button>Not certain</button>'); a.disabled = !ex.mine; a.onclick = () => answer(ex.mine); b.onclick = () => answer({ none: true }); u.onclick = () => answer({ unsure: true }); w.append(a, b, u); if (ex.adc) s.append(el('<div class="fb no" role="status"><b>Mark it on the diffusion scan.</b> The ADC map is for checking it.</div>')); s.append(w, el('<p class="mut">Drag up or down on the scan, use the wheel, or move the slider to change the slice. With a keyboard, the arrows move a cross and Enter marks the spot.</p>')); }
    else { s.append(el(`<h2>${r.q}</h2>`)); const w = el('<div class="opts plain"></div>'); r.opts.forEach((t, i) => { const b = el(`<button>${t}</button>`); b.onclick = () => answer({ i }); w.append(b); }); s.append(w); }
    return; }
  readBack(s, c); s.append(el(`<div><h3>Other tests</h3><table class="cmp">${c.tests.map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join('')}</table></div>`)); const g = el('<button class="go">Name the spell</button>'); g.onclick = () => { ex.step = 'name'; draw(); up(); }; s.append(g);
}
function readBack(s, c) { const r = c.read, ok = readRight(r, ex.read), you = r.kind === 'scan' ? (r.none ? (ex.read.unsure ? 'There is no spot here that stands out as new.' : 'That spot does not look like a new infarct.') : ex.read.none || ex.read.unsure ? 'There is a spot that looks new, inside the ring.' : 'The spot that looks new is in another place, inside the ring.') : `You said: ${r.opts[ex.read.i]}.`; s.append(el(`<div class="fb ${ok ? '' : 'no'}" role="status"><b>${ok ? (ex.read.unsure ? 'That is a fair reading.' : 'Yes.') : r.kind === 'scan' ? you : r.opts[r.right] + '.'}</b> ${r.after}${links(r.ref)}</div>`)); if (!ok && r.kind !== 'scan') s.append(el(`<p class="mut">${you}</p>`)); if (r.kind !== 'bp') s.append(el(`<p class="mut">${CREDIT[r.kind === 'scan' ? 'soop' : r.src]} The picture comes from another person and stands in for this patient’s scan.</p>`)); }
const CREDIT = { soop: 'Scan: <a href="https://doi.org/10.18112/openneuro.ds004889.v1.1.2">SOOP, OpenNeuro ds004889</a>, CC0.', 'real/csah.webp': 'Insights Imaging 2018;9:815-831, <a href="https://doi.org/10.1007/s13244-018-0637-y">Figure 14</a>, CC BY 4.0.', 'real/dneg-first.webp': 'Cases J 2008;1:65, <a href="https://doi.org/10.1186/1757-1626-1-65">Figure 1</a>, CC BY 2.0, cropped.', 'real/tga.webp': 'PLoS One 2013;8:e67447, <a href="https://doi.org/10.1371/journal.pone.0067447">Figure 1</a>, CC BY 4.0, cropped.' };
function answer(a) { ex.read = a; draw(); const r = ex.c.read; if (r.spots) V.go(r.spots[0][0]); up(); }
function name(p, c) {
  openRead(c); const s = el('<section class="ask"><h2>What was the spell?</h2><p class="mut">Use the story, the scan and the tests together.</p><div class="opts plain"></div></section>'); for (const k in DX) { const b = el(`<button>${DX[k]}</button>`); b.onclick = () => { ex.dx = k; ex.step = 'end'; const v = score(c, ex); done[c.id] = Math.max(done[c.id] || 0, v); save('done', done); window.Neurountangled?.done(c.id, v); draw(); up(); }; s.lastChild.append(b); }
  p.append(el(`<ul class="notes">${[...c.q.filter((q, i) => ex.asked[i]).map(q => q.see), ...c.tests.map(t => `${t[0]}: ${t[1]}`)].map(t => `<li>${t}</li>`).join('')}</ul>`), s);
}
// When the final name and the reading of the scan do not go together, say so.
function clash(c) {
  const r = c.read, a = ex.read; if (r.kind !== 'scan' || a.i !== undefined) return ''; const spot = !a.none && !a.unsure;
  const t = ex.dx === 'tia' && spot ? 'You marked a spot as new, and then named it a TIA. Both fit together only if the spot is not a definite new infarct, or has nothing to do with the spell. A new infarct in a place that fits makes it a stroke.' : ex.dx === 'stroke' && a.none ? 'You saw no definite new spot, and then named it a stroke. That can be right when signs last, or lasted for a day or more. When a short spell has cleared completely, a new infarct in a place that fits is what supports the name stroke.' : '';
  return t ? el(`<div class="open"><p><b>Your scan reading and your name</b></p><p>${t}</p></div>`) : '';
}
function end(p, c) {
  openRead(c); const ok = fairName(c, ex.dx), fc = fairCall(c, ex.call), rr = readRight(c.read, ex.read), o = twin(c), L = { '1': 'Toward one artery', '0': 'Neither', '-1': 'Toward something else' };
  p.append(el(`<h2>${ok ? 'Yes: ' : 'Best name: '}${c.nm ? c.nm[0].toLowerCase() + c.nm.slice(1) : c.dx === 'tia' ? DX.tia : DX[c.dx].toLowerCase()}</h2>`), clash(c), el(`<div class="dx"><p>What the results settled</p><p>${c.settled}</p></div>`), el(`<div class="open"><p><b>What stays open</b></p><p>${c.open}${links(c.oref)}</p></div>`), el(`<section class="plan"><h3>What happens next</h3><dl>${NEXT[c.id].map(([h, t, r]) => `<dt>${h}</dt><dd>${t}${links(r)}</dd>`).join('')}</dl><p class="mut">One sound plan, mostly from US guidelines. It is not scored. Whether to admit is left to your local pathway. The person in front of you can change the rest.</p></section>`), el('<p class="note">Sudden signs are an emergency, even if they have gone.</p>'));
  p.append(el(`<table class="cmp mine"><caption>Your answers: ${Math.round(score(c, ex) * 3)} of 3</caption><tr><th></th><th>You</th><th>Best answer</th></tr><tr class="${fc ? '' : 'no'}"><th>First call</th><td>${CALL[ex.call]}</td><td>${CALL[c.call]}${(c.callOk || []).length ? ' (' + c.callOk.map(k => CALL[k].toLowerCase()).join(', ') + ' is fair too)' : ''}</td></tr><tr class="${rr ? '' : 'no'}"><th>${c.read.kind === 'bp' ? 'Blood pressure' : 'Scan'}</th><td>${rr ? 'Right' : 'Not right'}</td><td>${c.read.kind === 'scan' ? (c.read.none ? 'No definite new spot' : c.read.unsure ? 'Spots that look new, or not certain' : 'A spot that looks new') : c.read.opts[c.read.right]}</td></tr><tr class="${ok ? '' : 'no'}"><th>Name</th><td>${DX[ex.dx]}</td><td>${DX[c.dx]}${(c.dxOk || []).length ? ' (' + c.dxOk.map(k => DX[k]).join(', ') + ' is fair too)' : ''}</td></tr></table>`));
  p.append(el(`<section><h3>Why this first call</h3><p>${c.callWhy}${links(c.callRef)}</p></section>`), el(`<section><h3>What each answer told you</h3><div class="tells">${c.q.map((q, i) => `<details${ex.asked[i] ? '' : ' class="miss"'}><summary>${q.see}<small>${L[q.lean]}${ex.asked[i] ? '' : ' · not asked'}</small></summary><p>${q.why}${links(q.ref)}</p></details>`).join('')}</div></section>`));
  if (done[o.id] !== undefined) { const [a, b] = CASES.filter(x => x.pair === c.pair); p.append(el(`<div class="tb"><table class="cmp"><caption>The two patients side by side</caption><tr><th></th><th>${a.title}</th><th>${b.title}</th></tr>${PAIRS[c.pair].rows.map(r => `<tr><th>${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</table></div>`)); }
  const next = done[o.id] === undefined ? o : CASES.find(x => done[x.id] === undefined), f = el('<div class="row"></div>'), add = (t, g, k) => { const b = el(`<button class="${k || ''}">${t}</button>`); b.onclick = g; f.append(b); }; if (next) add(next === o ? 'Next case: the look-alike' : 'Next case', () => begin(next), 'go'); add('Try again', () => begin(c)); add('All patients', leave); p.append(f);
}

/* ---------- sources ---------- */
$('refs').innerHTML = Object.entries(REFS).map(([k, [t, d]]) => `<li>${t.replace(/\.$/, '')}. <a href="${DOI(k)}">doi:${d}</a></li>`).join('');
const CC0 = '<a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a>', BY4 = '<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>';
$('cred').innerHTML = [
  `Brain scans in the viewer, from the Stroke Outcome Optimization Project (SOOP), Rorden C, Absher J, Newman-Norlund R, <a href="https://doi.org/10.18112/openneuro.ds004889.v1.1.2">OpenNeuro ds004889</a>. ${CC0}. Straightened, brightness scaled and saved as images. The rings are our own reading. The pictures are shown whole, not cropped.`,
  `Surface bleeding: Adam G, Ferrier M, Patsoura S, et al. “MRI of arterial stroke mimics: a pictorial review”, Insights Imaging 2018;9:815-831, <a href="https://doi.org/10.1007/s13244-018-0637-y">Figure 14</a>. ${BY4}. Converted, not changed.`,
  `Stroke in the medulla: Rathakrishnan R, Sharma VK, Chan BP. Cases J 2008;1:65, <a href="https://doi.org/10.1186/1757-1626-1-65">Figure 1</a>. <a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a>. Cropped into two parts and enlarged.`,
  `Transient global amnesia: Park YH, Jang JW, Yang Y, et al. “Reflections of two parallel pathways between the hippocampus and neocortex in transient global amnesia”, PLoS One 2013;8(6):e67447, <a href="https://doi.org/10.1371/journal.pone.0067447">Figure 1</a>. ${BY4}. One of three parts shown.`,
  'Patient’s face, from <a href="https://github.com/ICT-VGL/ICT-FaceKit">ICT FaceKit</a>, © 2020 USC Institute for Creative Technologies. <a href="ict-facekit-license.txt">MIT license</a>. Adapted into an invented face, not a real person.',
  `Body and examiner’s hands, from the <a href="https://github.com/makehumancommunity/makehuman">MakeHuman</a> base mesh. ${CC0}. Adapted: posed, dressed and animated.`,
  '3D patient and speech engine, from the <a href="https://github.com/shervinbd/stroke-syndrome-simulator">Stroke syndrome simulator</a> by Shervin Badihian. <a href="https://github.com/shervinbd/stroke-syndrome-simulator/blob/main/LICENSE">MIT license</a>. New movements and voices added.',
  'Voices: computer made with <a href="https://huggingface.co/hexgrad/Kokoro-82M">Kokoro-82M</a>. <a href="https://www.apache.org/licenses/LICENSE-2.0">Apache 2.0 license</a>. Some altered to imitate slurred speech.',
  'Software: <a href="https://threejs.org">three.js</a>. <a href="https://github.com/mrdoob/three.js/blob/dev/LICENSE">MIT license</a>. Not changed.',
  'Typefaces: <a href="../../assets/fonts/figtree-LICENSE.txt">Figtree</a> and <a href="../../assets/fonts/rounded-LICENSE.txt">Rounded M+ 1c</a>, SIL Open Font License 1.1. Changed: Rounded M+ 1c keeps Latin letters only.'
].map(t => `<li>${t}</li>`).join('');

/* ---------- pages ---------- */
let tab = ''; const TABS = ['what', 'spells', 'scan', 'practice', 'about'], learn = Learn({ what: $('whatp'), spells: $('spellsp'), scan: $('scanp') }, el, link, Player);
function route() {
  const h = location.hash.slice(1), t = TABS.includes(h) ? h : 'what'; if (t === tab) return; tab = t; document.querySelectorAll('#tabs a').forEach(a => a.hash === '#' + t ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); { const n = $('tabs'), a = n.querySelector('[aria-current]'); n.scrollLeft = a.offsetLeft - n.offsetLeft - 12; }
  hush(); if (pl) { pl.stop(); pl = null; } for (const k of TABS) (k === 'practice' ? home : $(k + 'p')).hidden = k !== t;
  if (t === 'practice') { mount(home); over = null; ov.hidden = true; if (ex) { box(''); show3d(ex.c); S.view('whole'); } else idle(); draw(); } else if (t !== 'about') learn.show(t); scrollTo(0, 0);
}
addEventListener('hashchange', route);
const sndUI = () => { $('mute').textContent = muted ? 'Sound off' : 'Sound on'; $('mute').setAttribute('aria-pressed', muted); }; sndUI();
const setMuted = v => { au.muted = muted = v; sndUI(); }; SND?.on(setMuted); $('mute').onclick = () => { if (SND) SND.set(!muted); else { save('muted', !muted); setMuted(!muted); } };
$('gl').addEventListener('keydown', e => { const k = { ArrowLeft: -40, ArrowRight: 40 }[e.key]; if (k) { const c = $('gl'), f = (t, x) => (t === 'pointerup' ? window : c).dispatchEvent(new PointerEvent(t, { clientX: 200 + x, clientY: 200, buttons: 1, bubbles: true })); f('pointerdown', 0); f('pointermove', -k); f('pointerup', 0); e.preventDefault(); } });
const pg = [0, 0]; let last = 0; const seen3d = () => (tab === 'practice' && $('scanbox').hidden && $('pic').hidden || tab === 'spells') && !over;
function step(n, dt) { if (pl && (tab === 'practice' || tab === 'spells')) pl.tick(n, dt); if (S.alive && seen3d()) S.frame(S.clock + dt, dt); }
function loop(n) { const dt = Math.min(.1, (n - last) / 1000 || .016); last = n; if (!document.hidden && !window.STOP) step(n, dt); requestAnimationFrame(loop); }
route(); requestAnimationFrame(loop);
S.load((i, v) => { pg[i] = v; $('lp').value = pg[0] * .75 + pg[1] * .2; }).then(() => voices).then(() => { $('load').hidden = true; if (P) S.patient(P); if (pl) pl.view(); }).catch(e => { console.error(e); $('lt').textContent = 'The 3D patient could not start in this browser. Everything else still works.'; $('lp').hidden = true; });
window.TIA = { S, begin, Player, learn, draw, step, answer, get ex() { return ex; }, get pl() { return pl; }, get V() { return V; } };
}
