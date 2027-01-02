/* The page: the clock, the buttons, the monitor and the review. The rules live in engine.js. */
import * as E from './engine.js?v=20270101gia';
import { CASES, SOURCES, byId } from './cases.js?v=20270101gia';
import * as V from './viewer.js?v=20270101gia';
import * as voice from './voice.js?v=20270101gia';

const $ = i => document.getElementById(i);
const el = (t, p = {}, kids = []) => { const e = Object.assign(document.createElement(t), p); for (const k of [].concat(kids)) if (k != null) e.append(k); return e; };
const put = (n, kids) => { n.replaceChildren(...[].concat(kids).filter(Boolean)); return n; };
const btn = (t, f, p = {}) => { const b = el('button', { type: 'button', ...p }); b.append(...[].concat(t).filter(x => x != null)); b.onclick = f; return b; };
const KEY = 'ich-first-day-done';

const GROUPS = [
  ['ask', 'Ask'], ['exam', 'Bedside'], ['scan', 'Pictures'], ['rev', 'Stop the bleeding'],
  ['bp', 'Pressure'], ['care', 'Keep them alive'], ['surg', 'Surgery'], ['send', 'Where next'],
];

let s = null, tab = 'ask', timer = null, speed = 0, pending = null, asking = null, last = 0;

/* ---------- progress ---------- */
const done = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const record = () => window.Neurountangled?.load(Object.keys(done()).map(k => [k, null])); record();
const mark = id => { window.Neurountangled?.done(id); try { const d = done(); d[id] = 1; localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* private mode */ } };

/* ---------- start ---------- */
function start() {
  window.Neurountangled?.at?.(null);
  document.body.className = '';
  $('quit').hidden = true; $('viewer').hidden = true; $('acts').hidden = true; $('ask').hidden = true;
  $('busy').hidden = true; $('logbox').hidden = true; $('speed').hidden = true; $('voice').hidden = true;
  stopClock();
  const d = done();
  put($('panel'), [
    el('h2', {}, 'Seven patients, and the first day after the bleed'),
    el('p', { className: 'big' }, 'You are the doctor who takes the call. The clock starts when the patient arrives. Reverse what is thinning the blood, bring the pressure down to the band and hold it there, decide whether this clot comes out, and get the patient into the right bed. The team will tell you when they think you are wrong.'),
    el('p', {}, 'Each patient teaches something different. Start anywhere.'),
    put(el('div', { className: 'topics' }), CASES.map(c => btn(
      [el('b', {}, c.title), el('small', {}, c.sub), el('small', {}, d[c.id] ? 'Done' : c.teach)],
      () => open(c), { className: d[c.id] ? 'was' : '' },
    ))),
  ]);
  put($('log'), []);
  face(null);
}

function open(c) {
  window.Neurountangled?.at?.(c.id);
  s = E.create(c);
  V.reset(c); V.warm(c);
  tab = 'ask'; pending = null; asking = null; last = 0; speed = 0;
  document.body.className = 'playing';
  $('quit').hidden = false; $('speed').hidden = false;
  $('voice').hidden = !voice.available();
  voice.ready();
  put($('panel'), [
    el('h2', {}, c.who),
    el('p', { className: 'big' }, c.door),
    el('p', {}, [el('b', {}, 'Handoff from the nurse. '), c.hand]),
    el('div', { className: 'btns', id: 'begin' }, btn('Start the clock', () => { speed = 4; $('begin').remove(); render(); runClock(); }, { className: 'go' })),
  ]);
  $('acts').hidden = false; $('logbox').hidden = false;
  render();
}

/* ---------- the clock ---------- */
const SPEEDS = { 0: 0, 8: 2000, 4: 700, 2: 220, 1: 60 };
function runClock() { stopClock(); if (!speed || s.over) return; timer = setInterval(() => { E.tick(s, 0.5); render(); if (s.over) { stopClock(); finish(); } }, SPEEDS[speed] / 2); }
function stopClock() { if (timer) clearInterval(timer); timer = null; }

/* ---------- the monitor ---------- */
let beat = 0, raf = 0;
function ecg() {
  const cn = $('ecg'), x = cn.getContext('2d'), w = cn.width = cn.clientWidth * 2, h = cn.height = 240;
  x.clearRect(0, 0, w, h);
  if (!s || s.over) return;
  const hr = Math.max(30, s.v.hr), per = 60 / hr, px = w / 5;
  x.strokeStyle = '#4be08a'; x.lineWidth = 3; x.beginPath();
  for (let i = 0; i < w; i++) {
    const t = (i / px) - beat, p = ((t % per) + per) % per, u = p / per;
    let y = 0;
    if (u < 0.08) y = Math.sin(u / 0.08 * Math.PI) * 0.12;
    else if (u > 0.14 && u < 0.17) y = -0.12;
    else if (u >= 0.17 && u < 0.21) y = 1;
    else if (u >= 0.21 && u < 0.25) y = -0.28;
    else if (u > 0.36 && u < 0.5) y = Math.sin((u - 0.36) / 0.14 * Math.PI) * 0.22;
    const Y = h / 2 - y * h * 0.36;
    i ? x.lineTo(i, Y) : x.moveTo(i, Y);
  }
  x.stroke();
}
function animate() { beat += 0.016 * (speed ? 1 : 0.0001); ecg(); raf = requestAnimationFrame(animate); }

/* ---------- drawing the page ---------- */
function face(st) {
  if (!st) { $('ck').textContent = '0 min'; $('tod').textContent = ''; for (const k of ['hr', 'bp', 'ox', 'rr', 'tmp']) $(k).textContent = '–'; $('now').hidden = true; return; }
  $('ck').textContent = E.span(st.t);
  $('tod').textContent = `GCS ${st.gcs} · NIHSS ${st.nihss}`;
  $('door').textContent = `${Math.round(st.vol)} mL`;
  $('hr').textContent = Math.round(st.v.hr);
  $('bp').textContent = E.bp(st);
  $('ox').textContent = Math.round(st.v.spo2) + '%';
  $('rr').textContent = Math.round(st.v.rr);
  $('tmp').textContent = st.v.temp.toFixed(1);
}

function render() {
  if (!s) return;
  face(s);
  for (const b of $('speed').querySelectorAll('[data-v]')) b.setAttribute('aria-pressed', +b.dataset.v === speed);
  $('skip').disabled = !!pending || !!asking || s.over;
  if (E.has(s, 'ct') || s.st.ct != null && s.t >= s.st.ct) V.show();
  /* new log lines get spoken */
  for (const l of s.log) if (l.n >= last) {
    last = l.n + 1;
    if (l.who) voice.speak(l.title + (l.text ? '. ' + l.text : ''), l.who, l.k === 'bad');
    if (l.k === 'bad') { voice.alarm(); $('mon').classList.add('alarm'); setTimeout(() => $('mon').classList.remove('alarm'), 4000); }
    $('now').hidden = false; $('now').className = 'k-' + l.k;
    put($('now'), [el('b', {}, l.title), l.text ? ' ' + l.text : '']);
  }
  drawLog();
  drawBusy();
  drawActs();
}

function drawLog() {
  put($('log'), [...s.log].reverse().map(l => el('li', { className: 'k-' + l.k }, [
    el('time', {}, E.span(l.t)),
    el('div', {}, [el('b', {}, (l.who ? E.VOICES[l.who] + ': ' : '') + l.title), l.text ? el('p', {}, l.text) : null]),
  ])));
}
function drawBusy() {
  const r = [...s.run, ...s.queue.map(q => ({ ...q, from: q.t, to: null }))];
  $('busy').hidden = !r.length;
  put($('busy'), [el('h2', {}, 'Running now'), ...r.map(j => {
    const a = E.ACTIONS[j.id], w = j.to ? Math.min(100, (s.t - j.from) / (j.to - j.from) * 100) : 0;
    const d = el('div', { className: 'job' }, [el('b', {}, a.t), el('span', {}, j.to ? `${E.WHO[a.who]} · ${Math.max(0, Math.ceil(j.to - s.t))} min left` : 'waiting'), el('i', {})]);
    d.querySelector('i').style.setProperty('--w', w + '%');
    return d;
  })]);
}

function drawActs() {
  if (pending) return drawStop();
  if (asking) return drawAsk();
  $('ask').hidden = true;
  const tabs = el('div', { className: 'tabs' });
  for (const [g, t] of GROUPS) tabs.append(btn(t, () => { tab = g; drawActs(); }, { 'aria-pressed': String(g === tab) }));
  const grid = el('div', { className: 'acts' });
  for (const [id, a] of Object.entries(E.ACTIONS)) {
    if (a.g !== tab) continue;
    const why = E.block(s, id);
    const b = btn([el('b', {}, a.t), el('small', {}, why || `${E.WHO[a.who]} · ${a.d} min`)], () => order(id));
    b.disabled = !!why;
    grid.append(b);
  }
  put($('acts'), [tabs, grid]);
  $('acts').hidden = false;
}

function order(id, opt) {
  const a = E.ACTIONS[id];
  if (a.ask && !opt) { asking = { id, kind: a.ask }; drawActs(); return; }
  const r = E.act(s, id, opt);
  asking = null;
  if (r === false) return render();
  if (r === true) { render(); return; }
  pending = { id, opt, P: r };
  render();
}

function drawAsk() {
  const { id, kind } = asking;
  let box;
  if (kind === 'pcc') {
    let dose = s.c.ac === 'xa' ? 'c' : s.c.inr >= 4 ? 'b' : s.c.inr >= 2 ? 'a' : 'low';
    const btns = el('div', { className: 'btns' });
    const paint = () => put(btns, Object.entries(E.PCC).map(([k, v]) => btn(v[0], () => { dose = k; paint(); }, { 'aria-pressed': String(k === dose) })));
    paint();
    box = el('div', { className: 'box' }, [
      el('h3', {}, 'How much four-factor PCC?'),
      el('p', {}, `Weight ${s.c.kg} kg, and the label caps the weight used at 100 kg. The dose follows the INR, or 50 units/kg for a factor Xa inhibitor.`),
      btns,
      el('div', { className: 'btns' }, [btn('Give it', () => { asking = null; order(id, { dose }); }, { className: 'go' }), btn('Cancel', () => { asking = null; drawActs(); })]),
    ]);
  } else {
    let goal = '135';
    const btns = el('div', { className: 'btns' });
    const paint = () => put(btns, Object.entries(E.GOALS).map(([k, v]) => btn(v, () => { goal = k; paint(); }, { 'aria-pressed': String(k === goal) })));
    paint();
    box = el('div', { className: 'box' }, [
      el('h3', {}, 'What systolic are you aiming for?'),
      el('p', {}, `It is ${E.bp(s)} now. Start at 5 mg/h and go up by 2.5 mg/h every five minutes, to a maximum of 15.`),
      btns,
      el('div', { className: 'btns' }, [btn('Start the drip', () => { asking = null; order(id, { goal }); }, { className: 'go' }), btn('Cancel', () => { asking = null; drawActs(); })]),
    ]);
  }
  put($('ask'), box); $('ask').hidden = false; $('acts').hidden = true;
}

function drawStop() {
  const { id, opt, P } = pending;
  const box = el('div', { className: 'box stop' }, [
    el('h3', {}, 'The team speaks up'),
    put(el('ul'), P.map(p => el('li', {}, [el('b', {}, E.VOICES[p.who] + ': '), p.text]))),
    el('div', { className: 'btns' }, [
      btn('Change the order', () => { if (!pending) return; pending = null; E.cancel(s, id, P); render(); }),
      btn(`Go ahead: ${E.low1(E.ACTIONS[id].t)}`, () => { if (!pending) return; pending = null; E.act(s, id, opt, true); render(); }, { className: 'go' }),
    ]),
  ]);
  for (const p of P) voice.speak(p.text, p.who, true);
  put($('ask'), box); $('ask').hidden = false; $('acts').hidden = true;
}

/* ---------- the review ---------- */
function finish() {
  stopClock(); voice.hush();
  mark(s.c.id);
  document.body.className = 'after';
  $('acts').hidden = true; $('ask').hidden = true; $('busy').hidden = true; $('speed').hidden = true;
  const R = E.review(s), M = E.metrics(s);
  const kept = R.filter(r => r.ok).length;
  const bars = el('div', { className: 'bars' });
  for (const m of M) {
    const from = m.k === 'bptarget' ? (M.find(x => x.k === 'bpstart')?.at ?? 0) : 0;
    const v = m.at == null ? null : m.at - from;
    const t = el('div', { className: 'track' + (v == null || v > m.goal ? ' over' : '') });
    const i = el('i'); i.style.width = Math.min(100, (v == null ? 100 : v / (m.goal * 2)) * 100) + '%';
    const u = el('u'); u.style.left = '50%';
    t.append(i, u);
    bars.append(el('div', { className: 'bar' }, [
      el('p', {}, [m.t, el('span', {}, v == null ? 'never' : `${Math.round(v)} min · goal ${m.goal}`)]), t,
    ]));
  }
  put($('panel'), [
    el('h2', {}, s.harm.length ? 'The first day is over, and it went badly in places' : 'The first day is over'),
    el('p', { className: 'big' }, `${kept} of ${R.length} decisions matched the guideline. The ${clot(s.c)} went from ${Math.round(s.c.vol)} to ${Math.round(s.vol)} mL, and the coma scale from ${s.c.gcs} to ${s.gcs}.`),
    el('h3', { className: 'sub' }, 'The Code ICH clock'),
    el('p', {}, 'The guideline sets these times as reasonable targets for a hospital that treats brain hemorrhage. The mark is the target.'),
    bars,
    el('h3', { className: 'sub' }, 'Decision by decision'),
    put(el('ol', { className: 'rev' }), R.map(r => el('li', { className: r.key ? 'key' : '' }, [
      el('b', { className: r.ok ? 'ok' : 'bad' }, r.ok ? 'Right' : 'Missed'),
      el('div', {}, [el('h3', {}, r.title), el('p', {}, r.text), refs(r.src)]),
    ]))),
    ...(s.harm.length ? [
      el('div', { className: 'part harm' }, [
        el('h3', { className: 'sub' }, 'What harmed the patient'),
        put(el('ul'), s.harm.map(h => el('li', {}, [el('time', {}, E.span(h.t)), el('div', {}, [el('b', {}, h.title), el('p', {}, h.why)])]))),
      ])] : []),
    ...(s.waste.length ? [
      el('div', { className: 'part' }, [
        el('h3', { className: 'sub' }, 'Time spent on nothing'),
        put(el('ul'), s.waste.map(w => el('li', {}, [el('time', {}, E.span(w.t)), el('div', {}, [el('b', {}, E.ACTIONS[w.id].t), el('p', {}, w.text)])]))),
      ])] : []),
    ...(s.stops.length ? [
      el('div', { className: 'part' }, [
        el('h3', { className: 'sub' }, 'When the team spoke up'),
        put(el('ul'), s.stops.map(x => el('li', {}, [el('time', {}, E.span(x.t)), el('div', {}, [el('b', {}, (x.forced ? 'You went ahead: ' : 'You changed the order: ') + E.low1(E.ACTIONS[x.id].t)), el('p', {}, x.text)])]))),
      ])] : []),
    el('div', { className: 'btns' }, [
      btn('Try again', () => open(s.c), { className: 'go' }),
      btn('Next case', start, { className: 'ghost' }),
    ]),
  ]);
  $('quit').hidden = true;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
const refs = ix => ix.length ? el('p', {}, ['Source: ', ...ix.flatMap((n, j) => [j ? ', ' : '', el('a', { href: SOURCES[n - 1].u, target: '_blank', rel: 'noopener' }, String(n))])]) : null;

/* ---------- wiring ---------- */
for (const b of $('speed').querySelectorAll('[data-v]')) b.onclick = () => { speed = +b.dataset.v; render(); runClock(); };
$('skip').onclick = () => { if (!s || s.over) return; E.skip(s); render(); if (s.over) finish(); };
$('quit').onclick = () => { if (s && !s.over) { stopClock(); voice.hush(); finish(); } };
$('voice').onclick = () => voice.toggle();
const vface = () => { $('voice').setAttribute('aria-pressed', String(voice.isOn())); $('voice').textContent = voice.isOn() ? 'Voice on' : 'Voice off'; };
voice.onChange(vface); vface();
put($('src'), SOURCES.map(x => el('li', {}, [x.t.replace(/\.$/, '') + '. ', el('a', { href: x.u, target: '_blank', rel: 'noopener' }, x.u.startsWith('https://doi.org/') ? x.u.replace('https://doi.org/', 'doi:') : new URL(x.u).hostname.replace('www.', ''))])));
window.addEventListener('resize', ecg);
animate();
start();
