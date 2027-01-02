import { build, flow, at, about, ARCHES } from './map.js?v=20261229clot4';
import * as G from './logic.js?v=20261229clot4';
import { CASES, REFS } from './cases.js?v=20261229clot4';
import { screen, chips, mini } from './draw.js?v=20261229clot4';

const $ = q => document.querySelector(q), el = (t, a = {}, ...c) => { const e = document.createElement(t); for (const [k, v] of Object.entries(a)) k.startsWith('on') ? e.addEventListener(k.slice(2), v) : v === true ? e.setAttribute(k, '') : v === false || v == null || e.setAttribute(k, v); e.append(...c.flat().filter(x => x != null && x !== false)); return e; };
const get = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } };
const STARS = 'clot-chase-stars', doi = i => el('a', { href: `https://doi.org/${REFS[i][1]}` }, REFS[i][0].replace(/^(\S+) .*?(?:et al)?\. .*\. (\d{4});.*$/, '$1, $2'));
const json = await (await fetch(new URL('arteries.json', import.meta.url))).json(), maps = {}, mapOf = (arch, thin = []) => maps[arch + thin] ||= build(json, arch, thin);
const front = $('#front'), side = $('#side'), panel = $('#panel'), say = $('#say'), pick = $('#pick');
let mode = 'learn', arch = 'usual', entry = 'groin', c = null, s, A, B, M, plan = null, run = null, film = null, found = false, live = false, auto = 0, hold = 0, C = [], shown = '', named = '', goals = new Set();

const tell = (t, k = '') => { say.textContent = t; say.className = k; };
const clean = w => { const N = []; for (const { e } of w) { const n = about(e)[0]; if (N.at(-1) !== n) N.push(n); } return N; };

/* ---------- a new trip ---------- */
function set(o) {
  c = o.c || null; const map = mapOf(o.arch, o.thin); s = G.start(map, o.entry, c && { ...c.clot }); A = screen(front, 'front', map); B = screen(side, 'side', map); M = mini($('#mini'), map);
  run = film = null; found = false; auto = hold = 0; plan = null; shown = named = ''; C = []; A.look(G.tip(s), 330); B.look(G.tip(s), 330); draw();
}
function begin() {
  live = true; $('#work').classList.remove('brief'); $('#go').hidden = false; tell('Tap Advance to run to the next fork, or hold it to push by hand.'); if (c) drive(); tick.last = 0; loop(); $('#fwd').focus({ preventScroll: true }); if (innerWidth < 1000) $('.viewer').scrollIntoView({ block: 'start' });
}
function learn() {
  mode = 'learn'; live = false; window.Neurountangled?.at?.(null); set({ arch, entry }); $('#work').classList.remove('brief');
  strip(Object.entries(ARCHES).map(([k, [n]]) => el('button', { type: 'button', 'aria-pressed': String(k === arch), onclick: () => { arch = k; learn(); } }, n)), 'Choose an arch'); study(); begin();
}
function study() {
  panel.replaceChildren(el('h2', {}, ARCHES[arch][0]), el('p', {}, ARCHES[arch][1]),
    el('div', { class: 'seg', role: 'group', 'aria-label': 'Where the wire goes in' }, ...[['groin', 'From the groin'], ['wrist', 'From the right wrist']].map(([k, t]) => el('button', { type: 'button', 'aria-pressed': String(k === entry), onclick: () => { entry = k; learn(); } }, t))),
    el('h3', {}, 'Find your way to'), el('ul', { class: 'goals' }, ...[['lm1', 'the left middle cerebral artery'], ['rm1', 'the right middle cerebral artery'], ['ba', 'the basilar artery']].map(([k, t]) => { const ok = goals.has(`${arch} ${entry} ${k}`); return el('li', { class: ok ? 'ok' : null }, el('span', { 'aria-hidden': 'true' }, ok ? '✓' : '○'), t, ok && el('span', { class: 'sr' }, ', reached')); })),
    el('p', { class: 'dim' }, 'There is no clock and no clot here. Every fork names its openings. Pull back and try each one.'), route());
}
function open(i) {
  mode = 'cases'; live = false; const k = CASES[i]; window.Neurountangled?.at?.(k.id); set({ ...k, c: k }); $('#go').hidden = true; $('#work').classList.add('brief'); tell(''); list();
  const ready = () => el('button', { type: 'button', class: 'main', onclick: begin }, k.entry === 'groin' ? 'Go in at the right groin' : 'Go in at the right wrist');
  const box = el('div', { class: 'ask' });
  if (k.plan) {
    const order = k.plan.o.map((o, n) => [o, n]).sort((p, q) => (i % 2 ? 1 : -1) * p[0].localeCompare(q[0]));
    box.append(el('h3', {}, k.plan.q), el('div', { class: 'opts' }, ...order.map(([o, n]) => el('button', { type: 'button', onclick: e => { plan = n === k.plan.a; for (const b of box.querySelectorAll('.opts button')) { b.disabled = true; } e.currentTarget.classList.add(plan ? 'yes' : 'no'); box.append(el('p', { role: 'status' }, el('b', { class: plan ? 'ok' : 'bad' }, plan ? 'Yes. ' : `Not quite. ${k.plan.o[k.plan.a]}. `), k.plan.e), ready()); } }, o))));
  } else box.append(el('p', {}, el('b', {}, 'The clot: '), k.known + '.'), ready());
  panel.replaceChildren(el('h2', {}, k.name), el('p', { class: 'who' }, k.who), el('p', {}, k.exam), box);
}
function drive() {
  const again = el('button', { type: 'button', class: 'ghost', onclick: () => open(CASES.indexOf(c)) }, 'Start over');
  panel.replaceChildren(el('h2', {}, c.name), el('p', {}, el('b', {}, 'Find: '), c.known || c.plan.o[c.plan.a], '.'), el('p', { class: 'dim' }, `Contrast shows where the blood stops, and costs ${G.COST.contrast} minute.`), route(), el('div', { class: 'btns' }, again));
}
const route = () => el('div', { id: 'route' }, el('h3', {}, 'Your wire runs through'), el('ol', {}, ...clean(s.path).map((n, i, L) => el('li', { 'aria-current': i === L.length - 1 ? 'true' : null }, n))));
const list = () => { const S = get(STARS); strip(CASES.map((k, i) => el('button', { type: 'button', 'aria-pressed': String(c === k), 'aria-label': `Case ${i + 1}${S[k.id] ? `, ${S[k.id]} of 3 stars` : ''}`, onclick: () => open(i) }, String(i + 1), el('small', { 'aria-hidden': 'true' }, '★'.repeat(S[k.id] || 0) + '☆'.repeat(3 - (S[k.id] || 0))))), 'Choose a patient'); };
function strip(b, label) { const e = $('#strip'); e.setAttribute('aria-label', label); e.className = mode; e.replaceChildren(...b); for (const x of document.querySelectorAll('#mode button')) x.setAttribute('aria-pressed', String(x.dataset.v === mode)); $('#clock').hidden = mode === 'learn'; }

/* ---------- the end ---------- */
function finish() {
  live = false; const r = G.result(s, plan), i = CASES.indexOf(c), S = get(STARS), n = CASES[i + 1], was = S[c.id] || 0;
  if (r.stars > was) put(STARS, { ...S, [c.id]: r.stars });
  window.Neurountangled?.done?.(c.id, r.score); $('#go').hidden = true; list(); tell('Contrast fills the branches again. The artery is open.', 'good');
  const star = (ok, t) => el('li', { class: ok ? 'got' : null }, el('span', { 'aria-hidden': 'true' }, ok ? '★' : '☆'), el('span', {}, t, el('span', { class: 'sr' }, ok ? ', earned' : ', not earned')));
  panel.replaceChildren(...[el('h2', { tabindex: '-1' }, 'The artery is open'), el('ul', { class: 'stars' }, star(true, 'The clot is out'), star(r.clean, r.clean ? 'No wrong turn' : [plan === false && 'The first guess was wrong', r.wrong && `${r.wrong} wrong turn${r.wrong > 1 ? 's' : ''}: ${s.wrong.map(e => about(e)[0].toLowerCase()).join(', ')}`].filter(Boolean).join('. ')), star(r.fast, `${r.minutes} minutes, goal ${G.PAR}`)),
    c.clotName && el('p', {}, el('b', {}, 'The clot was here: '), c.clotName + '.'), el('h3', {}, 'What to remember'), el('p', {}, c.cite ? c.after.replace(/\.$/, '') : c.after, ...(c.cite || []).flatMap((x, j) => [j ? ', ' : ' (', doi(x)]), c.cite && ').'),
    el('h3', {}, 'The way in'), el('ol', { class: 'way' }, ...film.way.map(n => el('li', {}, n))),
    !/^(ba|lm2i)$/.test(c.clot.e) && el('p', { class: 'dim' }, 'In a typical stroke from a blocked large artery of the hemispheres, about 1.9 million neurons are lost each minute without treatment (', doi(0), ').'), // the estimate leaves out the brainstem
    el('div', { class: 'btns' }, n && el('button', { type: 'button', class: 'main', onclick: () => { open(i + 1); if (innerWidth < 1000) panel.scrollIntoView({ block: 'start' }); } }, 'Next case'), el('button', { type: 'button', class: n ? 'ghost' : 'main', onclick: () => open(i) }, 'Try again'))].filter(Boolean));
  if (innerWidth >= 1000) panel.firstChild.focus({ preventScroll: true });
}

/* ---------- what happens at the table ---------- */
function event(e) {
  if (!e) return; const x = G.edge(s), pass = /^(arch|bct)/.test(x.id) && clean(s.path.slice(-2)).length === 1;
  if (e === 'fork') { auto = 0; tell(s.aim ? '' : 'A fork. Choose an opening.'); }
  if (e === 'enter') tell(pass ? `Still in the ${x.name.toLowerCase()}, past the opening.` : `${x.name}. ${x.feeds}`);
  if (e === 'wrong') { auto = hold = 0; tell(pass ? 'You passed the opening that you need. Pull back.' : `${x.name}. ${x.feeds} The clot is not this way. Pull back.`, 'warn'); }
  if (e === 'thin') { auto = hold = 0; tell(`${x.name}. It is too thin for the catheter. Pull back and find another way.`, 'warn'); }
  if (e === 'end') { auto = hold = 0; tell(`The end of the ${x.name.toLowerCase()} on this map. Pull back.`, 'warn'); }
  if (e === 'start') { auto = hold = 0; tell('This is where the wire goes in.'); }
  if (e === 'clot') { auto = hold = 0; found = true; tell('The wire meets the clot. Open the stent inside it.', 'good'); }
  if (mode === 'learn' && ['lm1', 'rm1', 'ba'].includes(x.id)) { goals.add(`${arch} ${entry} ${x.id}`); }
}
function contrast(free) { if (run && run.ink > .6 && !free) return; if (!free) G.inject(s); const x = G.edge(s); run = { f: flow(s.map, x.id, G.along(s), s.phase === 'done' ? null : s.clot), front: 0, ink: 1 }; loop(); }
function choose(e, go) { if (!e) return; G.aim(s, e); if (go && G.atFork(s)) auto = 1; loop(); }
function stent() {
  if (s.phase === 'clot') { G.open(s); film = { t: 0, what: 'open' }; tell('The stent opens and presses into the clot.'); }
  else if (s.phase === 'open' && film.what === 'ready') { film = { t: 0, what: 'pull', way: clean(s.path), clot: at(G.edge(s), G.along(s)) }; G.pull(s); tell('The clot comes out with the stent.'); }
  loop();
}

/* ---------- each frame ---------- */
function frame(dt) {
  const push = hold || auto; if (live && s.phase === 'drive') { for (let n = Math.ceil(dt / .02); n > 0; n--) { const e = G.step(s, dt / Math.ceil(dt / .02), hold || auto); event(e); if (e && e !== 'enter') { if (e === 'fork' && hold && !s.aim) hold = 0; break; } } }
  if (run) { run.front += dt * A.cam.h * (film?.what === 'show' ? .8 : 1.1); const a = s.clot && run.f.stop && run.f.A.get(s.clot.e); if (a !== undefined && a !== null && a !== false && run.front > a + s.clot.d && !found) { found = true; tell('The contrast stops here. This is the clot.', 'good'); } if (run.front > A.cam.h * 2.2 && film?.what !== 'show') { run.ink -= dt / 3; if (run.ink <= 0) run = null; } }
  if (film) {
    film.t += dt; if (film.what === 'open' && film.t > 1.4) { film = { t: 0, what: 'ready' }; tell('The clot sits in the mesh. Pull it out.', 'good'); }
    if (film.what === 'pull') { G.back(s, dt * 46); if (film.t > 1.7) { film.what = 'show'; film.t = 0; contrast(true); } }
    if (film.what === 'show' && film.t > 2.6 && !film.over) { film.over = true; finish(); }
  }
  const end = film?.what === 'show', x = G.edge(s), p = end ? [c.clot.e[0] === 'r' ? 32 : c.clot.e[0] === 'l' ? -32 : 0, c.clot.e === 'ba' ? -40 : 0, 12] : G.tip(s), h = end ? 175 : x.view, t = 1 - Math.exp(-dt * (end ? 2 : 6)), z = 1 - Math.exp(-dt * 2.2);
  A.look(p, A.cam.h, t); B.look(p, B.cam.h, t); A.look(p, h, 0); A.cam.h *= (h / A.cam.h) ** z; B.cam.h *= (h / B.cam.h) ** z; draw(); return push;
}
function draw() {
  C = live ? chips(s, A) : []; const clot = s.phase === 'done' ? (film?.what === 'pull' ? G.tip(s) : null) : found && s.clot ? at(s.map.edges[s.clot.e], s.clot.d) : null, o = { ...(run && { f: run.f, front: run.front, ink: run.ink }), clot, held: s.phase === 'open' || film?.what === 'pull' };
  A.draw(s, { ...o, chips: C }); B.draw(s, o); M(s); hud();
}
function hud() {
  $('#where').textContent = G.edge(s).name; $('#clock').textContent = `${Math.floor(s.t)} min`; $('#clock').classList.toggle('late', s.t > G.PAR);
  const at = `${s.path.map(w => w.e)}`; if (at !== named) { named = at; const r = $('#route'); if (r) mode === 'learn' ? study() : r.replaceWith(route()); }
  const key = s.phase === 'drive' ? C.map(k => k.e + k.n + k.on).join() : s.phase + film?.what; if (key === shown) return; shown = key; $('#go').classList.toggle('clot', s.phase !== 'drive');
  if (s.phase === 'clot' || s.phase === 'open') { const b = el('button', { type: 'button', class: 'main', disabled: film?.what === 'open', onclick: stent }, s.phase === 'clot' ? 'Open the stent' : 'Pull the clot out'); pick.replaceChildren(b); if (film?.what !== 'open') b.focus({ preventScroll: true }); return; }
  const inside = pick.contains(document.activeElement); pick.replaceChildren(...C.map(k => el('button', { type: 'button', 'aria-pressed': String(k.on), 'aria-label': mode === 'learn' ? null : `Opening ${k.n}, ${way(k)}`, onclick: () => choose(k.e, true) }, el('b', {}, String(k.n)), mode === 'learn' ? el('span', {}, label(k)) : el('i', { style: `transform:rotate(${k.a}rad)`, 'aria-hidden': 'true' }, '➜')))); if (inside) (pick.querySelector('[aria-pressed=true]') || pick.firstChild || $('#fwd')).focus({ preventScroll: true });
}
const label = k => { const n = about(k.e)[0], same = n === G.edge(s).name; return same ? `On along the ${n.toLowerCase()}` : n; };
const way = k => { const a = ((k.a * 180 / Math.PI) % 360 + 360) % 360; return ['right', 'down right', 'down', 'down left', 'left', 'up left', 'up', 'up right'][Math.round(a / 45) % 8] + ' on the screen'; };
let going = false;
function tick(now) { const dt = tick.last ? Math.min(.05, (now - tick.last) / 1000) : .016; tick.last = now; frame(dt); if (live || run || film && !film.over) requestAnimationFrame(tick); else { going = false; } }
const loop = () => { if (!going) { going = true; tick.last = 0; requestAnimationFrame(tick); } };

/* ---------- the controls ---------- */
for (const [id, dir] of [['#fwd', 1], ['#rev', -1]]) {
  const b = $(id); let down = 0, was = 0;
  b.addEventListener('pointerdown', e => { if (e.button) return; down = performance.now(); was = auto; auto = 0; hold = dir; b.setPointerCapture(e.pointerId); loop(); });
  const up = e => { if (!down) return; const short = performance.now() - down < 260; down = 0; hold = 0; if (short && e.type === 'pointerup' && was !== dir && s.phase === 'drive' && !(dir > 0 && G.atFork(s) && !s.aim)) auto = dir; };
  b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('contextmenu', e => e.preventDefault());
  b.addEventListener('click', e => { if (!e.detail && !e.pointerType) { auto = auto === dir ? 0 : dir; loop(); } }); // the keyboard, a switch or a screen reader
}
$('#ink').onclick = () => contrast();
front.addEventListener('pointerdown', e => { const r = front.getBoundingClientRect(), k = C.map(k => [Math.hypot(k.x - e.clientX + r.left, k.y - e.clientY + r.top), k]).sort((a, b) => a[0] - b[0])[0]; if (live && k && k[0] < 34) choose(k[1].e, true); });
$('.viewer').addEventListener('keydown', e => {
  if (!live || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key, n = C.findIndex(x => x.on);
  if (k === 'ArrowUp' || k === 'ArrowDown') { if (!e.repeat) { auto = 0; hold = k === 'ArrowUp' ? 1 : -1; } } else if (/^[1-4]$/.test(k)) choose(C[k - 1]?.e, true); else if ((k === 'ArrowLeft' || k === 'ArrowRight') && C.length) choose(C[(n < 0 ? (k === 'ArrowRight' ? 0 : C.length - 1) : n + (k === 'ArrowRight' ? 1 : C.length - 1)) % C.length].e); else if (k === 'c' || k === 'C') contrast(); else return; e.preventDefault(); loop();
});
addEventListener('keyup', e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') hold = 0; }); addEventListener('blur', () => { hold = 0; });
new ResizeObserver(() => { if (s) draw(); }).observe(front);
for (const b of document.querySelectorAll('#mode button')) b.onclick = () => b.dataset.v === 'learn' ? learn() : open(Math.max(0, CASES.findIndex(k => !get(STARS)[k.id])));
$('#refs').replaceChildren(...REFS.map(([t, d]) => el('li', {}, t + ' ', el('a', { href: `https://doi.org/${d}` }, `doi:${d}`))));
learn();
if (location.hostname === 'localhost') window.game = { get s() { return s; }, get C() { return C; }, G, choose, stent, get film() { return film; } }; // for tests in a browser
