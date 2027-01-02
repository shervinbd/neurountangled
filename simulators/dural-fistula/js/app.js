import { Model, VIEW } from './model.js?v=20261229use';
import { PLACES, LEVELS, fresh, tell } from './story.js?v=20261229use';
import { PIPES, SITES } from './flow.js?v=20261229use';
import { CASES, TYPES } from './cases.js?v=20261229use';
import { SRC, REFS } from './refs.js?v=20261229use';

const $ = i => document.getElementById(i);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const html = (t, c, x) => { const e = el(t, c); e.innerHTML = x; return e; };
const btn = (t, c, f) => { const b = el('button', c, t); b.type = 'button'; b.onclick = f; return b; };
const link = (t, u) => { const a = el('a', '', t); a.href = u; a.target = '_blank'; a.rel = 'noopener'; return a; };
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

/* Pictures */
const dlg = el('dialog'), big = el('img'); dlg.append(btn('Close', 'btn', () => dlg.close()), big); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }); document.body.append(dlg);
function figure([f, cap], src, into = el('figure', 'fig')) {
  const i = el('img'), c = el('figcaption', '', cap + ' '), s = SRC[src], z = btn('', 'zoom', () => { big.src = i.src; big.alt = cap; dlg.showModal(); }); i.src = `img/${f}.webp`; i.alt = cap; i.loading = 'lazy'; i.dataset.img = 'real';
  z.setAttribute('aria-label', 'Enlarge: ' + cap); z.append(i); const k = el('span', 'src'); k.append(link(s[0], 'https://doi.org/' + s[1]), `, CC BY ${s[2]}`); c.append(k); into.replaceChildren(z, c); return into;
}
// A 3D stage with its buttons
function stage(host, opt) {
  const box = el('div'); box.dataset.img = 'sim'; const bar = el('div', 'tools'), m = new Model(box, opt); let home = VIEW[''];
  const lb = btn('Labels', '', () => { m.labels = !m.labels; lb.setAttribute('aria-pressed', m.labels); m.draw(); }); lb.setAttribute('aria-pressed', m.labels);
  const named = (t, a, f) => { const b = btn(t, '', f); b.setAttribute('aria-label', a); return b; };
  bar.append(lb, named('+', 'Zoom in', () => m.zoom(.85)), named('−', 'Zoom out', () => m.zoom(1.18)), btn('Reset view', '', () => m.go(home))); host.append(box, bar);
  return { m, show: (x, st, turn) => { home = VIEW[st.site] || VIEW['']; m.show(x.r, x.t, x.s, { site: st.site, balloon: st.balloon, view: turn ? home : undefined }); } };
}

/* Drainage lab */
let st = fresh('ts', PLACES[0].steps[0][1]), S;
const same = (a, b) => ['size', 'a', 'b', 'hole', 'balloon'].every(k => a[k] === b[k]);
const place = () => PLACES.find(p => p.id === st.site);
function seg(host, name, opts, value, set) { const g = el('div', 'seg'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', name); for (const [v, t] of opts) { const b = btn(t, '', () => { set(v); render(); [...host.querySelectorAll('button')].find(x => x.textContent === t && x.closest('.seg').getAttribute('aria-label') === name)?.focus({ preventScroll: true }); }); b.setAttribute('aria-pressed', v === value); g.append(b); } host.append(el('span', '', name), g); }
function render(turn) {
  const p = place(), no = SITES[st.site].noClose || [], x0 = tell(st); if (!x0.t.cvd) st.balloon = false; const x = tell(st);
  $('places').replaceChildren(...PLACES.map(q => { const b = btn(q.name, '', () => { st = fresh(q.id, q.steps[0][1]); render(true); $('places').children[PLACES.indexOf(q)].focus({ preventScroll: true }); }); b.setAttribute('aria-pressed', q === p); b.title = q.full; return b; }));
  $('full').textContent = p.full;
  $('steps').replaceChildren(...p.steps.map(([t, o], i) => { const f = fresh(st.site, o), b = btn(t, '', () => { st = fresh(st.site, o); render(); $('steps').children[i].focus({ preventScroll: true }); }); b.setAttribute('aria-pressed', same(f, st)); return b; }));
  const c = $('set'); c.replaceChildren(); const inVein = st.hole === 'vein';
  if (p.hole) seg(c, 'Where the hole opens', [['sinus', 'Into the sinus'], ['vein', 'Into a brain vein']], st.hole, v => { st = { ...st, hole: v, a: 'open', b: 'open' }; });
  seg(c, 'Size of the hole', [['small', 'Small'], ['large', 'Large']], st.size, v => { st.size = v; });
  for (const k of ['a', 'b']) if (p[k] && !inVein) seg(c, p[k], LEVELS.filter(l => !(l[0] === 'closed' && no.includes(k))), st[k], v => { st[k] = v; });
  const chk = $('bal'); chk.checked = st.balloon; chk.disabled = !x.t.cvd; chk.parentNode.classList.toggle('off', !x.t.cvd); $('balt').textContent = x.t.cvd ? 'The vein has ballooned' : 'The vein has ballooned (needs backward flow in a brain vein)';
  $('borden').textContent = x.t.borden; $('cognard').textContent = x.t.trapped && x.t.cvd ? 'No clear fit' : x.t.cognard; for (const [k, v] of [['fv', x.t.cvd], ['fb', st.balloon], ['fc', x.t.spinal]]) $(k).textContent = v ? 'Yes' : 'No'; $('head').textContent = x.head; $('what').innerHTML = x.what;
  $('bed').replaceChildren(...x.bed.flatMap(([k, v]) => [el('dt', '', k), html('dd', '', v)])); $('rate').textContent = x.rate[0]; $('rtext').innerHTML = x.rate[1]; $('note').hidden = !x.note; $('note').innerHTML = x.note || '';
  S.show(x, st, turn);
}
function lab() { S = stage($('stage')); $('bal').onchange = e => { st.balloon = e.target.checked; render(); }; }

/* Learn */
const HEAD = (x, y, a, c) => `<path d="M-5-5 6 0-5 5z" transform="translate(${x} ${y}) rotate(${a})" fill="${c}"/>`;
const B = '#6aa9f5', R = '#ff4d2e', W = '#fff', Y = '#ffd21f';
function sketch(k) { // sinus: the thick bar. Brain vein: the thin line that joins it from above.
  const sinus = (a, b) => `<path d="M12 84H92" stroke="${a}" stroke-width="15"/><path d="M92 84H188" stroke="${b}" stroke-width="15"/>`, vein = c => `<path d="M30 18C60 22 58 48 74 84" stroke="${c}" stroke-width="7"/>`, hole = (x, y) => `<circle cx="${x}" cy="${y}" r="8" fill="#fff2c9" stroke="${R}" stroke-width="4"/>`;
  const S1 = (v, a, b, h) => vein(v) + sinus(a, b) + h, dn = c => HEAD(56, 42, 62, c), up = HEAD(55, 38, 242, Y);
  const D = {
    I: S1(B, B, R, hole(108, 84)) + dn(W) + HEAD(38, 84, 0, W) + HEAD(150, 84, 0, W),
    IIa: S1(B, R, R, hole(108, 84)) + dn(W) + HEAD(38, 84, 180, Y) + HEAD(150, 84, 0, W),
    IIb: S1(R, B, R, hole(108, 84)) + up + HEAD(38, 84, 0, W) + HEAD(150, 84, 0, W),
    'IIa+b': S1(R, R, R, hole(108, 84)) + up + HEAD(38, 84, 180, Y) + HEAD(150, 84, 0, W),
    III: `<path d="M30 18C60 22 58 48 72 66" stroke="${R}" stroke-width="7"/>` + sinus(B, B) + hole(74, 70) + up + HEAD(38, 84, 0, W) + HEAD(150, 84, 0, W),
    IV: `<path d="M30 18C60 22 58 48 72 66" stroke="${R}" stroke-width="7"/><circle cx="48" cy="27" r="13" fill="${R}"/>` + sinus(B, B) + hole(74, 70) + HEAD(61, 50, 242, Y) + HEAD(38, 84, 0, W) + HEAD(150, 84, 0, W),
    V: `<path d="M150 8C148 50 154 90 152 122" stroke="#e8e2d0" stroke-opacity=".35" stroke-width="24"/><path d="M74 62C96 34 130 40 138 66S134 104 140 122" stroke="${R}" stroke-width="7"/>` + `<path d="M12 84H112" stroke="${B}" stroke-width="15"/>` + hole(74, 70) + HEAD(112, 42, 8, Y) + HEAD(138, 96, 96, Y) + HEAD(38, 84, 0, W),
  };
  return `<svg viewBox="0 0 200 124" fill="none" role="img" aria-label="Drawing of Cognard type ${k}">${D[k]}</svg>`;
}
const KIND = [['I', 'I', 'Into a sinus. Flow runs forward.'], ['IIa', 'I', 'Into a sinus. Flow turns back in the sinus, but not in brain veins.'], ['IIb', 'II', 'Into a sinus. Flow turns back into brain veins.'], ['IIa+b', 'II', 'Both: backward in the sinus and in brain veins.'], ['III', 'III', 'Straight into a brain vein.'], ['IV', 'III', 'Straight into a brain vein that has ballooned.'], ['V', 'III', 'Into the veins of the spinal cord.']];
const FIG = { pial: [['pial-a', 'Pial AVM, not a pial fistula. Brain arteries feed it, and a tangle (nidus) lies between artery and vein. A pial fistula has no tangle.'], 'avm'], dural: [['inc-ap', 'Dural: a branch of the middle meningeal artery (1) opens through a hole (2) into a brain vein (3, 4). There is no tangle.'], 'inc'], void: [['cog-mri', 'T2 MRI. The dark winding lines in the grooves of the right occipital lobe are large veins with fast flow.'], 'cog'], spine: [['spi-mri', 'A spinal dural fistula. Red arrows: bright, swollen cord. White arrows: large veins behind it.'], 'spi'] };
function learn() { for (const f of document.querySelectorAll('[data-fig]')) figure(...FIG[f.dataset.fig], f); $('types').replaceChildren(...KIND.map(([c, b, t]) => html('li', '', `${sketch(c)}<b>Cognard ${c}, Borden ${b}</b><span>${t}</span>`))); }

/* Practice */
const score = {}; let N;
const mix = (n, s) => { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor(s / 233280 * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const done = (id, v) => { score[id] ??= v; window.Neurountangled?.done(id, v); };
const said = v => v == null ? '' : v === 1 ? 'All right' : v ? 'Part right' : 'Missed';
function list() {
  $('phead').hidden = false; $('pbox').hidden = true;
  $('tlist').replaceChildren(...TYPES.map((t, i) => { const b = btn(`Model ${i + 1}`, 'num', () => { location.hash = 'practice/' + t.id; }); b.append(el('small', '', said(score[t.id]) || 'Not done')); return b; }));
  $('clist').replaceChildren(...CASES.map(c => { const b = btn('', 'case', () => { location.hash = 'practice/case-' + c.id; }), i = el('img'), t = el('span', 'ct'), v = said(score['case-' + c.id]); i.src = `img/${c.cover}.webp`; i.alt = ''; i.loading = 'lazy'; t.append(el('b', '', c.title), el('span', '', c.who + (v ? '. ' + v : ''))); b.append(i, t); return b; }));
}
function open(title, lead) { $('phead').hidden = true; const box = $('pbox'); box.hidden = false; box.replaceChildren(btn('All practice', 'btn', () => { location.hash = 'practice'; })); const h = el('h2', 't1', title); h.tabIndex = -1; box.append(h); if (lead) box.append(el('p', 'lead', lead)); h.focus({ preventScroll: true }); scrollTo(0, 0); return box; }

const BO = ['I', 'II', 'III'], CO = ['I', 'IIa', 'IIb', 'IIa+b', 'III', 'IV', 'V'];
function name(i) {
  window.Neurountangled?.start?.(TYPES[i].id); const q = TYPES[i], cur = fresh(q.set.site, q.set), x = tell(cur), box = open(`Name the type: model ${i + 1} of ${TYPES.length}`), g = el('div', 'name'), left = el('div'), right = el('div'); g.append(left, right); box.append(g);
  if (!N) { const host = el('div', 'stage'); N = stage(host); N.host = host; } N.m.still = false; left.append(N.host, $('key').cloneNode(true)); left.lastChild.removeAttribute('id'); N.show(x, cur, true);
  right.append(el('p', '', 'The bright dot is the hole. Turn the model, follow the arrows, then name the type.')); let got = 0;
  const ask = (t, opts, want, next) => { right.append(el('h2', '', t)); const o = el('div', 'opts tight' + (opts.length > 3 ? ' t7' : '')); for (const v of opts) o.append(btn(v, 'opt', e => { for (const b of o.children) { b.disabled = true; if (b.textContent === want) b.classList.add('ok'); } if (v === want) got += .5; else e.target.classList.add('no'); next(); })); right.append(o); };
  ask('Borden type', BO, x.t.borden, () => ask('Cognard type', CO, x.t.cognard, () => {
    done(q.id, got); const r = el('div'); r.setAttribute('aria-live', 'polite'); r.append(el('h2', '', got === 1 ? 'Both right' : got ? 'One of two right' : 'Not this time'), el('h3', '', x.head), html('p', '', x.what)); if (x.note) r.append(html('p', 'sub', x.note));
    const row = el('div', 'row'); row.append(btn(i + 1 < TYPES.length ? 'Next model' : 'Go to the patients', 'btn main', () => { location.hash = i + 1 < TYPES.length ? 'practice/' + TYPES[i + 1].id : 'practice/case-' + CASES[0].id; }), btn('Change it in the lab', 'btn', () => { st = cur; location.hash = 'lab'; })); r.append(row); right.append(r); r.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
  }));
}
function patient(c) {
  window.Neurountangled?.start?.('case-' + c.id);
  const box = open(c.title, c.who); let right = 0;
  const step = n => {
    const s = c.steps[n], d = el('div', 'step'), l = el('div'), q = el('div'), h = el('h2', '', s.ask), o = el('div', 'opts'), fb = el('div'); fb.setAttribute('aria-live', 'polite'); h.tabIndex = -1; l.append(el('p', '', s.text)); for (const f of s.fig || []) l.append(figure(f, c.src)); q.append(h, o, fb); d.append(l, q); let first = true;
    for (const i of mix(3, n * 7 + c.id.charCodeAt(0) * 3 + c.id.charCodeAt(1))) { const [t, f, ok] = s.opts[i], b = btn(t, 'opt', () => { if (first && ok) right++; first = false; b.classList.add(ok ? 'ok' : 'no'); b.disabled = true; const p = el('p'); if (!ok) p.append(el('b', '', `“${t}” `)); p.append(html('span', '', f)); fb.append(p); if (!ok) return; for (const x of o.children) x.disabled = true; if (n + 1 < c.steps.length) fb.append(btn('Next', 'btn main', e => { e.target.remove(); step(n + 1); })); else end(); }); o.append(b); }
    box.append(d); if (n) { d.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }); h.focus({ preventScroll: true }); }
  };
  const end = () => { done('case-' + c.id, right / c.steps.length); const d = el('div', 'step'), l = el('div'), q = el('div'), u = el('ul'); l.append(el('h2', '', 'What happened'), el('p', '', c.end)); for (const t of c.teach) u.append(html('li', '', t)); const p = el('p', '', 'Case report: '); p.append(link(SRC[c.src][0], 'https://doi.org/' + SRC[c.src][1])); l.append(p); q.append(el('h2', '', 'Take away'), u, el('p', '', `${right} of ${c.steps.length} right on the first try.`)); const k = CASES[(CASES.indexOf(c) + 1) % CASES.length], row = el('div', 'row'); row.append(btn('Next case', 'btn main', () => { location.hash = 'practice/case-' + k.id; }), btn('Try again', 'btn', () => patient(c))); q.append(row); d.append(l, q); box.append(d); };
  step(0);
}

/* Pages. #lab/ts/2 opens a step in the lab, #practice/case-tin opens a patient. */
$('refs').append(...REFS.map(([t, d], i) => { const l = el('li', '', t + ' '); l.id = 'r' + (i + 1); l.append(link('doi:' + d, 'https://doi.org/' + d)); return l; }));
const TAB = ['learn', 'lab', 'practice'], on = {}; let now = 'learn';
function go() {
  const [h, a, b] = location.hash.slice(1).split('/'), k = TAB.includes(h) ? h : document.getElementById(h) ? (h[0] === 'l' ? 'learn' : now) : 'learn'; now = k;
  for (const t of TAB) $('p-' + t).hidden = t !== k; for (const n of document.querySelectorAll('nav a')) n.getAttribute('href') === '#' + k ? n.setAttribute('aria-current', 'page') : n.removeAttribute('aria-current');
  if (N && k !== 'practice') N.m.still = true; else if (N) N.m.still = false;
  if (!on[k]) { on[k] = true; if (k === 'learn') learn(); if (k === 'lab') lab(); }
  if (k === 'lab' && (h === k || !S.up)) { S.up = true; const p = PLACES.find(q => q.id === a); if (p) st = fresh(p.id, (p.steps[+b || 0] || p.steps[0])[1]); render(true); }
  if (k === 'practice' && h === k) { const t = TYPES.findIndex(q => q.id === a), c = CASES.find(q => 'case-' + q.id === a); if (t >= 0) name(t); else if (c) patient(c); else list(); }
  if (TAB.includes(h)) scrollTo(0, 0); else if (h) $(h)?.scrollIntoView();
}
addEventListener('hashchange', go); go();
window.__sim = { get model() { return S?.m; }, get quiz() { return N?.m; }, TYPES, CASES, PLACES, PIPES };
