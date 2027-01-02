import { loadTree, patient } from './model.js?v=20261231side';
import { loadScan, Ct } from './ct.js?v=20261231side';
import { Angio, loadBones } from './angio.js?v=20261231side';
import { Echo } from './echo.js?v=20261231side';
import { Tair } from './tair.js?v=20261231side';
import { labNarrow, labClimb, percents } from './labs.js?v=20261231side';
import { DX, TESTS, CHIP, SIGNS, REAL, CASES, KEY, HINT, HINTS, nameOf } from './content.js?v=20261231side';
import { DEBRIEFS } from './debriefs.js?v=20261231side';
import { $, el, put, btn, press } from './dom.js?v=20261231side';
const tell = (id, ok) => window.Neurountangled?.done(id, ok ? 1 : 0); /* the site's progress page */
const url = u => window.packed?.(u) || u;
/* The three tests in one viewer. */
class Viewer {
  constructor(box, o = {}) {
    this.test = 'ct'; this.used = new Set(); const used = u => { this.used.add(u); }; this.chip = el('p', { className: 'chip' }); this.tabs = el('div', { className: 'tabs', role: 'group', ariaLabel: 'Test' }, TESTS.map(([id, n]) => btn(n, () => { this.pick(id); o.on?.(); }, '', { value: id }))); this.b = { ct: el('div'), an: el('div'), us: el('div') };
    put(box, el('div', { className: 'top' }, this.tabs, this.chip), this.b.ct, this.b.an, this.b.us); this.v = { ct: new Ct(this.b.ct, { ...o, used }), an: new Angio(this.b.an, { ...o, used }), us: new Echo(this.b.us, { ...o, used }) };
  }
  load(p, keep) { this.p = p; this.used.clear(); for (const b of this.tabs.children) b.disabled = !!p.missing?.includes(b.value); this.stale = { ct: 1, an: 1, us: 1 }; this.keep = keep; this.pick(this.test); }
  pick(t) { this.test = t; for (const k in this.b) this.b[k].hidden = k !== t; for (const b of this.tabs.children) press(b, b.value === t); this.chip.textContent = CHIP[t]; if (this.stale[t]) { this.stale[t] = 0; this.v[t].load(this.p, this.keep); } else if (t === 'ct') this.v.ct.draw(); }
  show(go, x) { const [a, b] = go(x); this.v[this.test].show(a, b); }
  tick(now) { if (this.test !== 'ct') this.v[this.test].tick(now); }
}
let cmp, prc, tair, lab2, page, cur = 'near', side = 'L', real = 0, kase = 0; const done = { real: {}, kase: {} };
const pages = { compare: 'Learn', why: 'Why it happens', real: 'Real scans', practice: 'Practice' };
function go(p) { page = p; for (const k in pages) $('p-' + k).hidden = k !== p; for (const b of $('modes').children) press(b, b.value === p); scrollTo(0, 0); if (p === 'compare') compare(); if (p === 'why') why(); if (p === 'real') showReal(); if (p === 'practice') practice(); }
/* Compare */
function compare() {
  if (!cmp) { cmp = new Viewer($('v-cmp'), { on: words }); cmp.keepOnce = false; put($('pick'), DX.map(d => btn(d.b || d.n, () => { cur = d.id; change(); }, '', { value: d.id }))); for (const s of ['R', 'L']) $('side').append(btn(s === 'R' ? 'Right side' : 'Left side', () => { side = s; change(); }, '', { value: s })); cmp.load(patient(cur, side)); }
  words();
}
function change() { cmp.load(patient(cur, side), true); for (const v of Object.values(cmp.v)) v.look = side; if (cmp.test === 'ct') { cmp.v.ct.flat(); cmp.v.ct.draw(); } words(); }
function words() {
  const d = DX.find(q => q.id === cur), t = cmp.test; for (const b of $('pick').children) press(b, b.value === cur); for (const b of $('side').children) press(b, b.value === side); $('side').hidden = false;
  put($('w-cmp'), el('h2', { textContent: d.n }), el('p', { className: 'lead', textContent: d.sum }), el('h3', { textContent: `What to look for: ${TESTS.find(q => q[0] === t)[1]}` }), el('div', { className: 'signs' }, d[t].map(s => { const b = el('button', { type: 'button', onclick: () => { for (const q of b.parentNode.children) press(q, q === b); cmp.show(s.go, side); if (innerWidth < 1000) $('v-cmp').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); } }, el('b', { textContent: s.t }), el('span', { textContent: s.d })); press(b, false); return b; })), el('h3', { textContent: 'Why it looks this way' }), el('p', { textContent: d.why }),
    d.mim.length ? [el('h3', { textContent: 'Mistaken for' }), el('div', { className: 'mims' }, d.mim.map(([id, x]) => el('div', {}, btn(`Switch to ${nameOf(id).toLowerCase()}`, () => { cur = id; change(); }, 'ghost'), el('p', { textContent: x }))))] : null);
}
/* Why */
function why() { if (lab2) return; labNarrow($('l-narrow')); lab2 = labClimb($('l-climb')); }
/* One question, any number of choices */
function ask(box, q, o, right, was, then) { const list = el('div', { className: 'opts' }, o.map(([v, n]) => { const b = btn(n, () => then(v), '', { value: v }); if (was != null) { b.disabled = true; if (v === right) b.classList.add('yes'); else if (v === was) b.classList.add('no'); } return b; })); put(box, el('h3', { textContent: q }), list); }
const nums = (box, n, i, d, f, w, first = 0) => put(box, Array.from({ length: n }, (_, j) => { const k = first + j; const b = btn(k + 1, () => f(k), d[k] == null ? '' : 'done', { ariaLabel: `${w} ${k + 1}${d[k] == null ? '' : ', answered'}` }); press(b, k === i); return b; }));
/* Real scans */
function showReal() {
  const r = REAL[real], was = done.real[real]; const whole = REAL.filter(q => q.tair).length, open = k => { real = k; showReal(); }; nums($('n-real'), whole, real, done.real, open, 'Scan'); nums($('n-still'), REAL.length - whole, real, done.real, open, 'Picture', whole); $('c-real').textContent = r.tair ? 'Real scan' : 'Published picture, does not scroll'; const img = (f, a) => el('img', { src: url(`real/${f}.webp`), alt: a });
  $('i-real').hidden = !!r.tair; $('v-tair').hidden = !r.tair;
  if (r.tair) { tair ??= new Tair($('v-tair'), url); if (tair.id !== r.tair) tair.load(r.tair); } else put($('i-real'), img(r.f, 'Published scan'), was != null && r.more ? img(r.more, 'Second picture from the same patient') : null); $('t-real').textContent = r.tip || ''; $('t-real').hidden = !r.tip;
  ask($('q-real'), r.q, r.o.map((n, i) => [i, n]), r.a, was, v => { done.real[real] = v; tell(`scan-${real + 1}`, v === r.a); showReal(); }); const A = $('a-real'); A.hidden = was == null; if (was != null) put(A, el('p', { className: was === r.a ? 'v ok' : 'v bad', textContent: was === r.a ? 'Correct' : `The answer is ${r.o[r.a].length > 1 ? r.o[r.a].toLowerCase() : r.o[r.a]}` }), el('p', { textContent: r.why }), el('dl', { className: 'src' }, [['Side', r.side], ['Scan', r.scan], ...(r.from ? [['Answer', r.from]] : []), ['Source', el('a', { href: r.tair ? r.src[1] : 'https://doi.org/' + r.src[1], textContent: r.src[0] })], ['License', el('a', { href: r.lic, textContent: 'CC BY 4.0' })]].map(([a, b]) => el('div', {}, el('dt', { textContent: a }), el('dd', {}, b)))), el('div', { className: 'btns' }, r.spots?.map((p, i) => btn(i ? 'Show the left side' : 'Show the right side', () => { tair.show(p); if (innerWidth < 1000) $('v-tair').scrollIntoView({ block: 'start' }); }, 'ghost')), btn('Try again', () => { delete done.real[real]; showReal(); }, 'ghost'), real < REAL.length - 1 ? btn('Next case', () => { real++; showReal(); }, 'go') : null), real < REAL.length - 1 ? null : el('p', { className: 'v', textContent: `${REAL.filter((q, i) => done.real[i] === q.a).length} of ${REAL.length} correct` }));
}
/* Practice */
const right = c => c.o ? c.a : c.k; /* harder patients bring their own answers */
function practice() { if (!prc) { prc = new Viewer($('v-prc'), { blind: true }); openCase(0); } else showCase(); }
function openCase(k) { kase = k; const c = CASES[k]; prc.test = 'ct'; prc.load({ ...patient(c.k, c.s, c.v, c.far), missing: c.no }); showCase(); }
function debrief(k, v, R) {
  const c = CASES[k], id = `patient-${k + 1}`, name = x => c.o ? c.o[x] : nameOf(x);
  return window.Neurountangled?.debrief?.({ id, ...DEBRIEFS[id], skills: { neck: v === R }, missed: v === R ? 'Nothing. You found what is wrong.' : `The diagnosis. You chose “${name(v)}”, and the better answer is “${name(R)}”.` });
}
function showCase() {
  const c = CASES[kase], was = done.kase[kase]; nums($('n-prc'), CASES.length, kase, done.kase, openCase, 'Patient'); const R = right(c), hard = !!c.o; put($('s-prc'), hard ? el('b', { textContent: 'Harder patient. ' }) : null, c.st);
  ask($('q-prc'), hard ? 'What do these tests show?' : 'One internal carotid is not normal. What is wrong with it?', hard ? c.o.map((n, i) => [i, n]) : DX.slice(1).map(d => [d.id, d.n]), R, was?.v, v => { done.kase[kase] = { v, used: [...prc.used] }; tell(`patient-${kase + 1}`, v === R); showCase(); }); const A = $('a-prc'); A.hidden = !was; if (!was) return; const ok = was.v === R, miss = ok || hard ? null : HINT[c.k].find(h => !was.used.includes(h)), S = c.s === 'R' ? 'right' : 'left';
  put(A, el('p', { className: ok ? 'v ok' : 'v bad', textContent: hard ? ok ? 'Correct' : `The answer is: ${c.o[R]}` : ok ? `Correct. It is on the ${S}.` : `The ${S} side shows ${nameOf(c.k).toLowerCase()}.` }), el('p', { textContent: hard ? c.why : KEY[c.k] }), miss ? el('p', { textContent: `You did not use ${HINTS[miss]}, and it helps here.` }) : null, debrief(kase, was.v, R), el('div', { className: 'btns' }, btn('Show me on the scan', () => { prc.pick('ct'); prc.v.ct.look = c.s; prc.show(c.go || DX.find(d => d.id === c.k).ct[0].go, c.s); }, 'ghost'), btn('Try again', () => { delete done.kase[kase]; openCase(kase); }, 'ghost'), kase < CASES.length - 1 ? btn('Next case', () => openCase(kase + 1), 'go') : null), Object.keys(done.kase).length === CASES.length ? el('p', { className: 'v', textContent: `${CASES.filter((q, i) => done.kase[i].v === right(q)).length} of ${CASES.length} correct` }) : null);
}
/* Numbers under the Compare page */
put($('nums'), SIGNS.map(s => el('div', {}, el('h3', { textContent: s.h }), el('div', { className: 'tw' }, el('table', {}, el('thead', {}, el('tr', {}, ['Sign', 'Result', 'Studied in'].map(t => el('th', { scope: 'col', textContent: t })))), el('tbody', {}, s.rows.map(([a, b, c, w]) => el('tr', {}, el('th', { scope: 'row', textContent: a }), el('td', { textContent: b }), el('td', {}, el('a', { href: 'https://doi.org/' + c.doi, textContent: c.t }), el('span', { textContent: w }))))))))));
percents($('pct'));
put($('modes'), Object.entries(pages).map(([k, n]) => btn(n, () => go(k), '', { value: k })));
const start = async () => { const j = window.packedTree || await (await fetch(url('scans/tree.json'))).json(); loadTree(j); await Promise.all([loadScan(url), loadBones(url)]); $('load').hidden = true; go('compare'); const tick = t => { const s = t / 1000; if (page === 'compare') cmp.tick(s); if (page === 'practice') prc.tick(s); lab2?.tick(s); requestAnimationFrame(tick); }; requestAnimationFrame(tick); };
start().catch(e => { $('load').textContent = 'The scan did not load. Reload the page to try again.'; console.error(e); });
