import { CASES, SOURCES, ITEMS, OCC, ASP, FIXED, TALK, cor, PARTS, part as partOf } from './cases.js?v=20261230rev14';
import { ACTIONS, WHO, TEAM, GOALS, DRUGS, create, act, cancel, block, tick, skip, read, review, failures, timeout, bp, hm, has, door, onset, span, low1, volume } from './engine.js?v=20261230rev14';
import { delay, people, range } from './delay.js?v=20261230rev14';
import { PLANS, guide, run, pick, answer, go as goOn, paused, times as goals } from './guided.js?v=20261230rev14';
import * as view from './viewer.js?v=20261230rev14';
const $ = i => document.getElementById(i), KEY = 'code-stroke-1';
const el = (t, p = {}, ...k) => { const e = document.createElement(t); for (const [a, v] of Object.entries(p)) a in e ? e[a] = v : e.setAttribute(a, v); e.append(...k.filter(x => x != null)); return e; };
const put = (box, ...k) => box.replaceChildren(...k.filter(x => x != null));
const btn = (t, f, cls = '') => el('button', { type: 'button', textContent: t, onclick: f, className: cls });
let done = {}; try { done = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* private mode */ }
const record = () => window.Neurountangled?.load(Object.entries(done).map(([k, v]) => { const m = v.match(/^(\d+) of (\d+)/); return [k, m ? m[1] / m[2] : 0]; })); record(); // an unsafe run scores 0
const save = () => { record(); try { localStorage.setItem(KEY, JSON.stringify(done)); } catch { /* private mode */ } };
const GROUPS = { ask: 'Ask', exam: 'Check', scan: 'Scan', treat: 'Treat', emerg: 'Emergency', send: 'Send to' };
let quiet = false; try { quiet = localStorage.getItem(KEY + '-quiet') === '1'; } catch { /* private mode */ }
let gd = null, last1 = ''; // a guided run, when there is one
let s = null, c = null, live = false, speed = 4, tab = 'ask', ask = null, last = 0, sig = '', nlog = 0;
const cap = t => t[0].toUpperCase() + t.slice(1);

/* ---------- choosing a code ---------- */
function pickNext() { const left = CASES.filter(x => !done[x.id]), pool = left.length ? left : CASES.filter(x => x !== c); return pool.length === CASES.length ? CASES[0] : pool[Math.random() * pool.length | 0]; }
function lobby(x) {
  window.Neurountangled?.at?.(x.id); gd = null; document.body.classList.remove('guided'); c = x; s = create(c, quiet); live = false; ask = null; document.body.classList.remove('playing'); view.reset(c); view.warm(c);
  document.body.classList.remove('after'); for (const i of ['acts', 'busy', 'logbox', 'ask', 'speed', 'quit', 'now']) $(i).hidden = true;
  const n = Object.keys(done).length;
  $('panel').hidden = false; put($('panel'), 
    el('h2', { textContent: 'Code stroke, emergency department' }), el('p', { className: 'big', textContent: c.alert }),
    el('p', { textContent: 'You lead the stroke team. The code is already active and the emergency team is with the patient. The clock starts when you reach the bedside.' }),
    el('div', { className: 'pick two', role: 'group', 'aria-label': 'How to run this code' }, el('button', { type: 'button', onclick: startGuided }, 'Guided', el('small', { textContent: 'The team does the routine work. The clock stops at each key decision, and you learn why at once. About 3 minutes.' })), el('button', { type: 'button', onclick: start }, 'Lead it yourself', el('small', { textContent: 'You give every order against the clock. The review comes at the end. About 5 minutes.' }))),
    el('p', { textContent: 'The nurse, the scanner and the phone can work while you do something else, so start tasks side by side. The team will speak up when time passes or an order looks wrong. You can overrule them, and the patient will show the result.' }),
    el('div', { className: 'pick', role: 'group', 'aria-label': 'Reminders' }, ...[['With reminders', false], ['Without reminders', true]].map(([t, q]) => el('button', { type: 'button', textContent: t, 'aria-pressed': quiet === q, onclick: () => { quiet = q; try { localStorage.setItem(KEY + '-quiet', q ? '1' : '0'); } catch { /* private mode */ } lobby(c); } }))),
    el('p', { className: 'fine', textContent: 'Without reminders, the team still questions unsafe orders and tells you when the patient changes.' }),
    el('div', { className: 'btns' }, btn('Next case', () => { let k; do k = CASES[Math.random() * CASES.length | 0]; while (k === c); lobby(k); }, 'ghost')),
    el('details', {}, el('summary', { textContent: 'Practice one topic' }), el('p', { textContent: 'The topic gives part of the answer away.' }), el('div', { className: 'topics' }, ...CASES.map(k => { const b = btn(k.topic, () => lobby(k)); if (done[k.id]) b.append(el('small', { textContent: done[k.id] === 'unsafe' ? 'Safety failure last time' : `Done, ${done[k.id]} steps` })); return b; }))),
    n ? el('p', { textContent: `You have finished ${n} of ${CASES.length} codes.` }) : el('p', { textContent: `There are ${CASES.length} codes. Each takes about five minutes.` }));
  monitor();
}
function start() { live = true; last = performance.now(); tab = 'ask'; sig = ''; nlog = 0; $('log').replaceChildren(); document.body.classList.add('playing'); $('panel').hidden = true; for (const i of ['acts', 'logbox', 'speed', 'quit', 'now']) $(i).hidden = !!gd && i === 'acts'; $('now').textContent = ''; setSpeed(4); refresh(); scrollTo({ top: 0 }); requestAnimationFrame(loop); }
/* ---------- a guided run ---------- */
function startGuided() { quietly(); start(); }
function quietly() { s = create(c, true); gd = guide(s); last1 = ''; document.body.classList.add('guided'); }
/* The decision, what came of it, or the team's question, in one place. */
function coach() {
  const { ask: q, note, stop } = gd, key = q ? 'q' + q.k : stop ? 's' + stop.id + gd.i : note ? 'n' + gd.picks.length : ''; if (key === last1) return; last1 = key; $('ask').hidden = false; const box = $('ask'), then = f => () => { f(); last = performance.now(); refresh(); };
  if (!key) { put(box, el('p', { className: 'wait1', textContent: 'The team is working. The clock stops at the next decision.' })); return; }
  const order = q ? q.o.map((o, i) => [o, i]) : []; if (q && !q.fixed) order.sort(() => Math.random() - .5);
  put(box, q ? el('div', { className: 'box ask1' }, el('small', { textContent: q.k === s.event ? 'Complication' : `Decision ${gd.i + 1} of ${gd.P.D.length}. The clock is stopped.` }), el('h3', { textContent: q.t }), q.look ? el('p', { textContent: 'Look through the slices in the viewer first.' }) : null, el('div', { className: 'opts' }, ...order.map(([o, i]) => btn(o.t, then(() => pick(gd, i))))))
    : stop ? el('div', { className: 'box stop', role: 'group', 'aria-label': 'The team questions this order' }, el('h3', { textContent: `Wait: ${low1(ACTIONS[stop.id].t)}?` }), el('ul', {}, ...stop.P.map(x => el('li', {}, el('b', { textContent: TEAM[x.who] + ': ' }), x.text))), el('div', { className: 'btns' }, btn('Hold the order', then(() => answer(gd, false)), 'go'), btn('Go ahead anyway', then(() => answer(gd, true)))))
      : el('div', { className: 'box ' + (note.ok ? 'right1' : 'wrong1') }, el('small', { textContent: note.ok ? 'Good decision' : 'There is a better choice' }), el('h3', { textContent: note.title }), el('p', { textContent: note.text }), el('div', { className: 'btns' }, btn('Continue', then(() => goOn(gd)), 'go'))));
  const h = box.querySelector('h3'); h.tabIndex = -1; h.focus({ preventScroll: true });
  if (innerWidth < 900) { const top = (q?.look ? $('viewer') : box).getBoundingClientRect().top - $('ck').closest('.mon').offsetHeight - 10; scrollBy({ top }); }
}
function endGuided() {
  live = false; ask = null; const { P: plan, picks: P } = gd, fail = failures(s), good = P.filter(p => p.ok).length; document.body.classList.replace('playing', 'after'); for (const i of ['acts', 'busy', 'ask', 'speed', 'quit', 'now']) $(i).hidden = true; view.reveal();
  const T = goals(s), max = Math.max(...T.map(t => Math.max(t[2], t[1] ?? 0))) * 1.08, row = (p, i) => el('li', {}, el('b', { className: p.ok ? 'ok' : 'bad', textContent: p.ok ? 'Good' : p.held ? 'Held' : 'Better' }), el('div', {}, el('h3', { textContent: p.q }), el('p', {}, `You chose: ${p.t}.` + (p.held ? ' The team questioned it and you held it.' : '') + (p.ok ? '' : ` Better: ${p.best}.`)), el('p', { textContent: p.why })));
  $('panel').hidden = false; put($('panel'), el('h2', { textContent: 'Guided code: what you decided' }), el('p', { className: 'big', textContent: `${good} of ${P.length} decisions were the best choice.` }), el('p', { textContent: c.sum }),
    fail.length ? el('section', { className: 'part harm' }, el('h3', { className: 'sub', textContent: 'Safety' }), el('ul', { className: 'plain' }, ...fail.map(t => el('li', { textContent: t })))) : null,
    s.harm.length ? el('section', { className: 'part harm' }, el('h3', { className: 'sub', textContent: 'What went wrong, and why' }), el('ul', { className: 'plain' }, ...s.harm.map(h => el('li', {}, el('b', { textContent: h.title + '. ' }), h.why))), el('p', { textContent: 'In real life these mistakes raise the risk. They do not always cause harm.' })) : null,
    el('ul', { className: 'rev' }, ...P.map(row)),
    el('h3', { className: 'sub', textContent: plan.bed ? 'Your times, counted from when you reached the bedside' : 'Your times, counted from hospital arrival' }), el('div', { className: 'bars' }, ...T.map(([t, v, goal]) => el('div', { className: 'bar' }, el('p', {}, t, el('span', { textContent: v != null ? `${v} min, goal ${goal}` : `Not done, goal ${goal}` })), el('div', { className: 'track' + (v > goal ? ' over' : '') }, v != null ? el('i', { style: `width:${v / max * 100}%` }) : null, el('u', { style: `left:${goal / max * 100}%` }))))),
    el('p', { textContent: `The team did the rest without being asked: ${plan.rest || (plan.glu ? 'weight, blood tests, history and the NIHSS' : 'IV access, glucose, weight, blood tests, history and the NIHSS')}. When you lead the code yourself, you order all of that too.` }),
    el('p', { className: 'fine' }, 'Sources: ', ...plan.src.flatMap((i, n) => [n ? ', ' : '', el('a', { href: href(i), textContent: SHORT[i] })]), '. The review of the full code explains each step.'),
    el('div', { className: 'btns' }, btn('Lead this code yourself', () => { lobby(c); start(); }, 'go'), btn('Try the guided code again', () => { lobby(c); startGuided(); }, 'ghost'), btn('Choose another code', () => { lobby(pickNext()); scrollTo({ top: 0 }); }, 'ghost')));
  scrollTo({ top: 0 });
}
function setSpeed(v) { speed = v; for (const b of $('speed').querySelectorAll('[data-v]')) b.setAttribute('aria-pressed', +b.dataset.v === v); }
function loop(now) { if (!live) return; const dt = Math.min(.5, (now - last) / 1000); last = now; if (speed && !document.hidden && !ask?.no && !(gd && paused(gd))) { step(dt / speed); refresh(); } if (live) requestAnimationFrame(loop); }
/* A guided run moves in quarter minutes, so that the clock stops when a decision is due. It runs faster while nobody is working. */
const step = dt => { if (!gd) { tick(s, dt); return; } for (let t = dt * (s.run.length ? 2.5 : 10); t > 1e-9 && !s.over; t -= .25) { run(gd); if (paused(gd)) return; tick(s, Math.min(.25, t)); } run(gd); };
const jump = () => { if (gd) { for (let i = 0; i < 400 && !paused(gd) && !s.over; i++) step(.1); refresh(); } else if (!ask?.no) { skip(s); refresh(); } };

/* ---------- the screen while the code runs ---------- */
function refresh() {
  monitor(); view.update(s); if (gd && live) { if (!s.over) coach(); } else if (s.recheck && live) { const { id, opt, P } = s.recheck; s.recheck = null; raise(id, opt, P, true); return; } ask?.update?.();
  if (s.log.length !== nlog) {
    const fresh = s.log.slice(nlog); nlog = s.log.length; 
    for (const l of fresh) { $('log').prepend(entry(l)); if (l.k === 'bad') { if (s.event || s.told.airway) tab = 'emerg'; } }
    /* The newest line, and above it what the team said in the last minute and a half, so that a result never hides a warning. */
    const l = s.log.at(-1), said = s.log.slice(0, -1).filter(x => x.who && s.t - x.t < 1.5 && x.t > 0).slice(-1);
    $('now').replaceChildren(...[...said, l].map(x => el('div', { className: 'k-' + x.k }, el('b', { textContent: x.who ? `${TEAM[x.who]}: ` : x.title + ' ' }), x.who ? (x.k === 'bad' || !x.text ? `${x.title}. ` : '') + x.text : x.text)));
  }
  const k = [tab, JSON.stringify(ask && [ask.id, !!ask.no]), ...Object.keys(ACTIONS).map(i => block(s, i)), Object.keys(s.reads), s.at.ct, s.at.cta, s.at.ctrep, s.at.ctarep].join('|');
  if (!gd && k !== sig) { sig = k; actions(); questions(); }
  jobs(); if (s.over) gd ? endGuided() : end();
}
const clock = t => `${Math.floor(t + 1e-6)}`;
function entry(l) {
  const r = el('li', { className: 'k-' + l.k }, el('time', { textContent: clock(l.t) }), el('div', {}, el('b', { textContent: l.title }), l.text ? el('p', {}, l.who ? el('i', { textContent: TEAM[l.who] + ': ' }) : null, l.text) : null));
  if (/^NIH Stroke Scale/.test(l.title) && l.text === c.exam) r.lastChild.append(el('p', { textContent: c.nihss.map((v, i) => v ? `${ITEMS[i]} ${v}` : '').filter(Boolean).join(', ') + '.' }));
  return r;
}
function monitor() {
  const t = s.t, v = s.v, last = s.log.findLast(l => l.k === 'bad'); $('ck').textContent = Math.floor(t + 1e-6) + ' min'; $('tod').textContent = hm(c.arr + c.since + t + 1e-6); $('door').textContent = `${Math.floor(door(s) + 1e-6)} min since arrival`;
  $('well').textContent = has(s, 'lkw') ? `${span(onset(s))} since last well` : 'Last well: not known yet';
  $('hr').textContent = Math.round(v.hr + Math.sin(t * 2.1) * 2); $('bp').textContent = bp(s); $('ox').textContent = Math.round(v.spo2); $('rr').textContent = Math.round(v.rr);
  document.querySelector('.mon').classList.toggle('alarm', live && !!last && t - last.t < 4); $('skip').disabled = !!ask?.no || !!gd && paused(gd);
}
function actions() {
  const list = Object.entries(ACTIONS).filter(([, a]) => a.g === tab);
  put($('acts'), el('div', { className: 'tabs', role: 'group', 'aria-label': 'Kind of action' }, ...Object.entries(GROUPS).map(([k, t]) => el('button', { type: 'button', textContent: t, 'aria-pressed': k === tab, onclick: () => { tab = k; ask = null; refresh(); } }))),
    ask ? ask.no ? objection() : form() : null, el('div', { className: 'acts' }, ...list.map(([id, a]) => { const why = block(s, id); return el('button', { type: 'button', id: 'a-' + id, disabled: !!why, onclick: () => choose(id) }, a.t, el('small', { textContent: why || `${WHO[a.who]}, ${a.d} min` })); })));
}
function choose(id) { const a = ACTIONS[id]; if (a.ask) { ask = { id, drug: 'tnk' }; refresh(); $('acts').querySelector('.box button, .box input')?.focus(); return; } order(id); }
/* Places an order. When the team questions it, the clock waits for an answer. */
function order(id, opt) {
  const no = act(s, id, opt); if (Array.isArray(no)) raise(id, opt, no); else { ask = null; sig = ''; refresh(); }
}
function raise(id, opt, no, final) {
  ask = { id, opt, no, final }; tab = ACTIONS[id].g; sig = ''; refresh(); if (!ask) return;
  const box = $('acts').querySelector('.box'); box.scrollIntoView({ block: 'nearest' }); box.querySelector('button').focus({ preventScroll: true });
}
function objection() {
  const { id, opt, no, final } = ask, go = () => { act(s, id, opt, true); close(); }, close = () => { ask = null; sig = ''; last = performance.now(); refresh(); };
  return el('div', { className: 'box stop', role: 'alertdialog', 'aria-label': 'The team questions this order' }, el('h3', { textContent: final ? `Final check, not given yet: ${low1(ACTIONS[id].t)}` : `Wait: ${low1(ACTIONS[id].t)}?` }), el('ul', {}, ...no.map(x => el('li', {}, el('b', { textContent: TEAM[x.who] + ': ' }), x.text))),
    el('div', { className: 'btns' }, btn('Hold the order', () => { cancel(s, id, no); close(); }, 'go'), btn('Go ahead anyway', go)));
}
function form() {
  const close = () => { ask = null; sig = ''; refresh(); };
  if (ask.id === 'nic') return el('div', { className: 'box' }, el('h3', { textContent: 'Which systolic goal?' }), el('div', { className: 'btns' }, ...Object.entries(GOALS).map(([g, t]) => btn(t, () => order('nic', { goal: g }))), btn('Cancel', close)));
  const b = el('div', { className: 'box' }), mg = el('input', { type: 'number', id: 'mg', min: 0, max: 200, step: .5, inputMode: 'decimal', value: ask.mg ?? '', oninput: e => { if (ask) ask.mg = e.target.value; draw(); } }), own = s.reads.blood && !has(s, 'ctrep') && s.reads.blood.v !== 'Hemorrhage';
  const seg = el('div', { className: 'btns' }, ...Object.entries(DRUGS).map(([k, d]) => el('button', { type: 'button', textContent: d[0], 'aria-pressed': k === ask.drug, onclick: e => { ask.drug = k; draw(); for (const x of seg.children) x.setAttribute('aria-pressed', x === e.target); } })));
  const vol = el('p', { ariaLive: 'polite' }), draw = () => { const v = parseFloat(mg.value); vol.textContent = v > 0 ? volume(ask.drug, v) + ' The pharmacist checks the dose on their own.' : 'The pharmacist checks the dose on their own.'; }; draw();
  const give = () => { const v = parseFloat(mg.value); if (!(v > 0)) { mg.focus(); return; } const drug = ask.drug; order('lytic', { drug, mg: v, ...(own ? { own: true } : {}) }); };
  mg.onkeydown = e => { if (e.key === 'Enter') give(); };
  const list = el('dl', { className: 'check' }); ask.update = () => put(list, ...timeout(s).flatMap(([a, v]) => [el('dt', { textContent: a }), el('dd', { textContent: v })])); ask.update();
  put(b, el('h3', { textContent: 'Read back before the dose' }), list, el('h3', { textContent: 'Which drug and what dose?' }), seg, el('label', { htmlFor: 'mg' }, 'Dose in mg', mg), vol, own ? el('p', { textContent: 'Radiology has not confirmed your reading of the CT. If you give the drug now, it rests on your own reading.' }) : null, el('div', { className: 'btns' }, ...[btn(own ? 'I see no hemorrhage, give it' : 'Give it', give, 'go'), own && !block(s, 'rad') ? btn('Ask the radiologist first', () => order('rad')) : null, btn('Cancel', close)].filter(Boolean)));
  return b;
}
/* What do you see? Answers are not marked until the review. */
function questions() {
  const Q = []; if (has(s, 'ct') && !has(s, 'ctrep') && !s.reads.blood) Q.push(['blood', 'Is there blood on the CT?', ['No hemorrhage', 'Hemorrhage']]);
  if (has(s, 'ct') && !c.noasp && !has(s, 'ctrep') && s.reads.blood && !s.reads.asp) Q.push(['asp', 'ASPECTS on this CT?', ASP]);
  if (has(s, 'cta') && !c.noocc && !has(s, 'ctarep') && !s.reads.occ) Q.push(['occ', 'Which artery is blocked?', OCC]);
  $('ask').hidden = !Q.length; $('ask').replaceChildren(...Q.map(([k, t, o]) => el('div', { className: 'box' }, el('h3', { textContent: t }), el('div', { className: 'btns' }, ...o.map(v => btn(v, () => { read(s, k, v); refresh(); }))))));
}
function jobs() {
  const J = [...s.run.map(r => [ACTIONS[r.id].t, `${Math.max(1, Math.ceil(r.to - s.t))} min left`, (s.t - r.from) / (r.to - r.from || 1)]), ...s.queue.map(q => [ACTIONS[q.id].t, 'Waiting', 0]),
    ...(s.at.angio != null && s.at.punct == null && s.t < s.at.angio + 25 && s.sent !== 'go' ? [['Thrombectomy team coming in', `${Math.ceil(s.at.angio + 25 - s.t)} min left`, (s.t - s.at.angio) / 25]] : [])];
  $('busy').hidden = !J.length; const box = $('busy'); if (box.childElementCount !== J.length + 1) box.replaceChildren(el('h2', { textContent: 'In progress' }), ...J.map(() => el('div', { className: 'job' }, el('b'), el('span'), el('i'))));
  J.forEach(([t, r, f], i) => { const e = box.children[i + 1]; e.children[0].textContent = t; e.children[1].textContent = r; e.children[2].style.setProperty('--w', Math.min(100, f * 100) + '%'); });
}

/* ---------- the review ---------- */
const href = i => SOURCES[i][1].startsWith('http') ? SOURCES[i][1] : 'https://doi.org/' + SOURCES[i][1];
const SHORT = ['Ischemic stroke guideline, 2026', 'Correction, 2026', 'Hemorrhage guideline, 2026', 'Albers, 2026', 'Target: Stroke', 'Saver, 2006', 'PRISMS, 2018', 'POINT, 2018', 'AcT, 2022', 'SELECT2, 2023', 'ESCAPE-MeVO, 2025', 'DISTAL, 2025', 'DAWN, 2018', 'Schmitz, 2026', 'Yaghi, 2017', 'Pitts, 2024', 'INTERACT3, 2023', 'ATTENTION, 2022', 'BAOCHE, 2022', 'EXTEND, 2019', 'WAKE-UP, 2018', 'TNKase label, 2025', 'Saver, 2016', 'Emberson, 2014', 'Kaesmacher, 2024', 'OPTION, 2026', 'INSPIRES, 2023', 'Prevention guideline, 2021', 'INTERACT4, 2024', 'ORIENTAL-MeVO, 2026', 'Asundexian label, 2026', 'Kcentra label'];
function end() {
  live = false; ask = null; const R = review(s), good = R.filter(r => r.ok).length, miss = R.filter(r => r.key && !r.ok); const fail = failures(s); window.Neurountangled?.tried?.(c.id, fail.length ? 0 : good / R.length); done[c.id] = fail.length ? 'unsafe' : `${good} of ${R.length}`; save();
  document.body.classList.replace('playing', 'after'); for (const i of ['acts', 'busy', 'ask', 'speed', 'quit', 'now']) $(i).hidden = true; view.reveal();
  const T = [['CT started', s.st.ct, 25]]; if (c.steps.some(x => x[0] === 'Gave the thrombolytic')) T.push(['Thrombolytic given', s.lytic?.t, 60]); if (c.evt) T.push(['Groin puncture', s.at.punct, 90]);
  if (c.blood) T.push(['Blood pressure drug', Math.min(s.at.nic ?? 1e9, s.at.lab ?? 1e9), 60], ['Warfarin reversal', s.at.pcc, 60]); if (c.glu < 60) T.push(['Glucose checked', s.at.glu, 5 + c.since], ['Dextrose given', s.at.d50, 10 + c.since]);
  for (const x of T) x[1] = x[1] != null && x[1] < 1e8 ? door(s, x[1]) : null;
  const max = Math.max(...T.map(t => Math.max(t[2], t[1] ?? 0))) * 1.08, pc = v => v / max * 100 + '%';
  const bars = T.map(([t, v, goal]) => el('div', { className: 'bar' }, el('p', {}, t, el('span', { textContent: v != null ? `${Math.round(v)} min, goal ${goal}` : `Not done, goal ${goal}` })), el('div', { className: 'track' + (v > goal ? ' over' : '') }, v != null ? el('i', { style: `width:${pc(v)}` }) : null, v != null ? el('s', { style: `width:${pc(Math.min(v, c.since))}` }) : null, el('u', { style: `left:${pc(goal)}` }))));
  const part = (cls, h, lead, items) => items.length ? el('section', { className: 'part ' + cls }, el('h3', { className: 'sub', textContent: h }), lead ? el('p', { textContent: lead }) : null, el('ul', {}, ...items)) : null, row = (t, head, text) => el('li', {}, el('time', { textContent: `${clock(t)} min` }), el('div', {}, el('b', { textContent: head }), el('p', { textContent: text })));
  const harms = part('harm', 'What went wrong, and why', 'In real life these mistakes raise the risk. They do not always cause harm. Here they always do, so that you can see it.', s.harm.map(h => row(h.t, h.title, h.why)));
  const Q = s.stops.filter(x => x.id !== 'go'), asked = part('', 'Orders the team questioned', '', Q.map(x => row(x.t, `${ACTIONS[x.id].t}: ${x.forced ? 'you went ahead' : 'you held the order'}`, x.text)));
  const spare = s.waste.reduce((n, w) => n + w.d, 0), waste = part('', 'Tests and treatments you could have skipped', `Together they took ${spare} ${spare === 1 ? 'minute' : 'minutes'} of somebody's time.`, s.waste.map(w => row(w.t, ACTIONS[w.id].t, w.text + (w.id === 'ctp' && c.scan !== 'bleed' && !/hemorrhage/.test(w.text) ? ' Some centers run it on every patient. It should never delay treatment.' : ''))));
  $('panel').hidden = false; put($('panel'), el('h2', { textContent: c.topic }), el('p', { className: 'big', textContent: fail.length ? 'This code failed on safety, whatever else was done well.' : miss.length ? `${miss.length === 1 ? 'One key step was' : miss.length + ' key steps were'} missed. ${good} of ${R.length} steps done.` : `Every key step was done. ${good} of ${R.length} steps in all.` }), fail.length ? el('section', { className: 'part harm' }, el('h3', { className: 'sub', textContent: fail.length === 1 ? 'One safety failure' : `${fail.length} safety failures` }), el('p', { textContent: `These count before any time or step below. ${good} of ${R.length} steps were done.` }), el('ul', { className: 'plain' }, ...fail.map(t => el('li', { textContent: t })))) : null, el('p', { textContent: c.sum }), FIXED[c.id] ? el('p', { className: 'note' }, el('b', { textContent: 'Corrected in August 2026. ' }), FIXED[c.id] + ' (', el('a', { href: href(1), textContent: SHORT[1] }), ')') : null, harms,
    el('h3', { className: 'sub', textContent: 'Your times, counted from hospital arrival' }), el('p', { textContent: `The pale part is the ${c.since} minutes before you reached the bedside.` }), el('div', { className: 'bars' }, ...bars), c.evt && s.at.punct ? el('p', {}, 'In a typical large stroke, about 1.9 million neurons are lost each minute before the artery is opened (', el('a', { href: href(5), textContent: 'Saver, 2006', style: 'color:var(--link)' }), ').') : null, hundredPatients(),
    waste || el('p', { textContent: 'You ordered no unnecessary tests.' }), asked,
    el('div', { className: 'btns' }, btn('Take the next code', () => { lobby(pickNext()); scrollTo({ top: 0 }); }, 'go'), btn(delay(s).off > 0 ? `Try again and beat ${delay(s).min} minutes` : 'Try again', () => { lobby(c); scrollTo({ top: 0 }); }, 'ghost')),
    el('section', { className: 'part' }, el('h3', { className: 'sub', textContent: 'What comes next' }), el('ul', { className: 'plain' }, ...nextCare().map(t => el('li', { textContent: t })))),
    el('section', { className: 'part' }, el('h3', { className: 'sub', textContent: 'To discuss' }), el('p', { textContent: TALK[c.id][0] }), el('details', {}, el('summary', { textContent: 'Show an answer' }), el('p', { textContent: TALK[c.id][1] }))),
    el('details', { className: 'part' }, el('summary', { textContent: 'Every order, and when it was done' }), el('ul', {}, ...s.orders.map(o => el('li', {}, el('time', { textContent: `${clock(o.t)} min` }), el('div', {}, el('b', { textContent: ACTIONS[o.id].t }), el('p', { textContent: o.done != null ? `Done at ${clock(o.done)} min` : o.stopped != null ? `Stopped at ${clock(o.stopped)} min, not given` : 'Not completed' })))))),
    el('h3', { className: 'sub', textContent: 'Step by step' }),
    el('p', { textContent: 'Class and level come from the 2026 guidelines. Class 1 is the strongest advice for doing something, 2a and 2b are weaker, and 3 is advice against it.' }),
    ...PARTS.flatMap((h, n) => { const Q = R.filter(r => partOf(r.t) === n); return Q.length ? [el('h4', { textContent: `${h}: ${Q.filter(r => r.ok).length} of ${Q.length}` }), el('ul', { className: 'rev' }, ...Q.map(r => el('li', { className: r.key ? 'key' : '' }, el('b', { className: r.ok ? 'ok' : 'bad', textContent: r.ok ? 'Done' : 'Missed' }), el('div', {}, el('h3', { textContent: r.t }), el('p', {}, r.why, cor(c.id, r.t) ? ` Class ${cor(c.id, r.t)}.` : null, ...r.src.flatMap((i, n) => [n ? ', ' : ' ', el('a', { href: href(i), textContent: SHORT[i] })]))))))] : []; }));
  scrollTo({ top: 0 });
}

/* ---------- what the time means for 100 patients ---------- */
let times = {}; try { times = JSON.parse(localStorage.getItem(KEY + '-times')) || {}; } catch { /* private mode */ }
const link = i => el('a', { href: href(i), textContent: SHORT[i] });
const MAN = '<svg viewBox="0 0 10 20" aria-hidden="true"><circle cx="5" cy="3.4" r="2.6"/><path d="M1.6 8.6Q1.6 7 3.2 7h3.6q1.6 0 1.6 1.6V13H7v6H3v-6H1.6z"/></svg>';
function hundred(n) {
  const a = Math.round(n[0]), b = Math.max(a, Math.round(n[2])), g = el('div', { className: 'hundred', role: 'img', ariaLabel: `100 figures. ${a} filled for the best estimate, ${b - a} outlined for how high it could be.` });
  g.innerHTML = Array.from({ length: 100 }, (_, i) => `<i class="${i < a ? 'on' : i < b ? 'may' : ''}">${MAN}</i>`).join(''); return g;
}
function hundredPatients() {
  const d = delay(s, times[c.id]), She = /^Woman/.test(c.alert) ? 'her' : 'him', box = (...k) => el('section', { className: 'part time' }, el('h3', { className: 'sub', textContent: 'What the time means for 100 patients' }), ...k), P = (...k) => el('p', {}, ...k);
  if (d.no) return box(P(el('b', { textContent: 'No estimate for this patient. ' }), d.no));
  if (d.wait) return box(P(d.wait));
  times[c.id] = d.min; try { localStorage.setItem(KEY + '-times', JSON.stringify(times)); } catch { /* private mode */ }
  const evt = d.m === 'evt', what = evt ? 'The groin puncture came' : 'The thrombolytic went in', good = evt ? 'independent at 90 days' : 'recovering with little or no disability by 3 to 6 months', off = Math.abs(d.off), late = d.off > 0, r = range(d.n);
  const small = d.n[0] < .5, sum = `${what} ${d.min} minutes after arrival, ${off ? `${off} ${off === 1 ? 'minute' : 'minutes'} ${late ? 'after' : 'before'} the ${d.goal}-minute goal` : `right at the ${d.goal}-minute goal`}.`;
  return box(P(sum),
    small ? P(`That close to the goal, the difference is less than 1 patient in 100.`) : el('p', { className: 'big' }, `Treat 100 patients like ${She} ${off} minutes ${late ? 'later' : 'sooner'}, and about `, el('b', { textContent: `${people(d.n[0])} ${late ? 'fewer' : 'more'}` }), ` would ${evt ? 'be ' + good : 'recover with little or no disability by 3 to 6 months'}.`),
    small ? null : hundred(d.n), small ? null : el('p', { className: 'keys' }, el('span', { className: 'on' }, 'Best estimate'), Math.round(d.n[2]) > Math.round(d.n[0]) ? el('span', { className: 'may' }, 'Could be this many') : null, el('span', {}, 'No difference')),
    small || !r ? null : P(`The trials leave room for ${r}. This is an average for a group. It cannot say what will happen to ${She}.`),
    evt && !small ? P('This is the cautious estimate. When the same trials counted time from hospital arrival, the effect was about twice as large.') : null,
    d.before == null || d.before < d.min ? null : el('p', { className: 'note' }, el('b', { textContent: `Last run ${d.before} minutes, this run ${d.min}. ` }), `You were ${d.before - d.min} minutes faster. ` + (d.gain[0] < .5 ? 'For 100 patients that is a small gain, less than 1 person.' : `For 100 patients, that is worth about ${people(d.gain[0])} more ${good}.`)),
    d.gap ? P(el('b', { textContent: 'Where to look next time. ' }), `The longest wait you could shorten was about ${d.gap.n} minutes, ${d.gap.where}. ${d.gap.tip}`) : P(el('b', { textContent: 'Little left to gain. ' }), 'No long wait stood out in this run.'),
    el('details', {}, el('summary', { textContent: 'How sure is this?' }),
      P(el('b', { textContent: `${d.fit} with the trials. ` }), d.why),
      evt ? P('Five randomized trials of thrombectomy were pooled. In the 390 patients whose artery was reopened, 5.2 fewer of 100 were independent for each added hour from onset to reopening (95% confidence interval 2.1 to 8.3). The estimate assumes that a later puncture delays the opening by the same time (', link(22), ').')
        : P('Nine randomized trials of alteplase, with 6,756 patients, were pooled. The gain from the drug shrank with each hour. The estimate follows the line fitted in that paper, for patients of whom 23 in 100 would do this well without the drug (', link(23), ').', d.tnk ? ' You gave tenecteplase. The estimate assumes that it loses its effect with time as alteplase does.' : ''),
      evt ? P('Among patients who came straight to the treating hospital, each 15 minutes saved between arrival and reopening went with 2.5 more of 100 independent, or about 10 for an hour. The arrival time is recorded more exactly than the onset, which may be one reason for the gap. The smaller number is used here so that the cost of a delay is not overstated.') : null,
      d.both ? P('The thrombolytic before thrombectomy also works better early. When it was given 1 hour after onset, 9 more of 100 were independent, at 2 hours 5 more, and at 3 hours 1 more (', link(24), '). Do not add this to the number above, because the two overlap.') : null,
      P('That earlier treatment works better is well established. The exact size is not. Nobody was assigned to be treated late, so part of the difference may come from other differences between early and late patients.')));
}

/* Care after the code, by what was found and given. */
function nextCare() {
  const o = [], swallow = 'Nothing by mouth, pills included, until a swallow screen is passed.';
  if (s.lytic && !c.blood) o.push('After a thrombolytic, check the pressure and the exam every 15 minutes for 2 hours, every 30 minutes for 6 hours, then hourly to 24 hours. Keep the pressure below 180/105.', 'Repeat the CT or do an MRI at 24 hours, before any antiplatelet drug or anticoagulant.');
  if (c.evt) o.push('After the artery is opened, keep the pressure at or below 180/105 but do not push the systolic under 140, which did harm in trials. Treat a low pressure too.');
  if (c.blood) return ['Keep the systolic between 130 and 140, and treat it if it falls below that.', 'Repeat the CT after any change, and within the first 24 hours to look for growth. Check the INR again after PCC.', 'Treat fever and high glucose. Both belong to the same bundle of care.', swallow, 'Ask why he bled. Decide later, with the specialists, if and when he needs a blood thinner again.', 'Hand over the time of the bleed, the last INR, what was given and when, and the pressure goal.'];
  if (c.glu < 60 && !c.stay) return ['Repeat the glucose at short intervals, because long-acting drugs can lower it again.', 'Feed him once he can swallow safely.', 'Find out why it happened and change his diabetes drugs.', 'If you still suspect a TIA or stroke, do an MRI and image the arteries. Call the stroke team again if the weakness comes back with a normal glucose.'];
  if (c.stay) o.push('Repeat the glucose at short intervals, because his diabetes drug can lower it again.');
  return [...o, swallow, 'Look for the cause with heart rhythm monitoring, artery imaging and an echocardiogram, then choose drugs to prevent the next stroke.', 'Hand over the time last well, the last exam, what was given and when, and the pressure limit.'];
}

/* ---------- ECG ---------- */
const still = matchMedia('(prefers-reduced-motion: reduce)'); let px = 0, beat = 0, gap = 1, py = 0, t0 = performance.now();
const wave = p => { const g = (m, w, a) => a * Math.exp(-(((p - m) / w) ** 2)); return (c.af ? Math.sin(p * 41) * .03 + Math.sin(p * 67) * .025 : g(.12, .025, .12)) + g(.255, .008, -.12) + g(.275, .009, 1) + g(.297, .009, -.28) + g(.5, .045, .26); };
function trace(now) {
  const e = $('ecg'), w = e.clientWidth, dt = Math.min(.1, (now - t0) / 1000); t0 = now; requestAnimationFrame(trace); if (!w || document.hidden) return;
  if (e.width !== w * 2) { e.width = w * 2; e.height = 152; px = 0; } const x = e.getContext('2d'), on = !!s, step = (steps, d) => { for (let i = 0; i < steps; i++) { beat += d; if (beat > gap) { beat = 0; gap = 60 / s.v.hr * (c.af ? .7 + Math.random() * .65 : 1); } const y = 112 - (on ? wave(beat) : 0) * 86, nx = px + d * 160; x.fillStyle = '#161617'; x.fillRect(px + 1, 0, 26, 152); x.beginPath(); x.moveTo(px, py || y); x.lineTo(nx, y); x.stroke(); px = nx; py = y; if (px > e.width) { px = 0; py = y; } } };
  x.strokeStyle = '#4be08a'; x.lineWidth = 3; x.lineJoin = 'round';
  if (still.matches) { const k = `${c.id}${on}${w}`; if (e.dataset.k === k) return; e.dataset.k = k; x.clearRect(0, 0, e.width, 152); px = 0; step(Math.floor(e.width / .8), .005); return; }
  if (live && !speed) return; step(6, dt / 6);
}
$('speed').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'skip') jump(); else setSpeed(+b.dataset.v); };
$('quit').onclick = () => { live = false; ask = null; $('logbox').hidden = true; lobby(c); };
$('src').replaceChildren(...SOURCES.map((x, i) => el('li', {}, x[0] + '. ', el('a', { href: href(i), textContent: x[1].startsWith('http') ? new URL(x[1]).hostname.replace('www.', '') : 'doi:' + x[1] }))));
lobby(pickNext()); requestAnimationFrame(trace);
if (location.hostname === '127.0.0.1') window.sim = { CASES, lobby, start, setSpeed, jump, refresh, act: (...a) => { const r = act(s, ...a); refresh(); return r; }, get s() { return s; }, tick: n => { tick(s, n); refresh(); } };
