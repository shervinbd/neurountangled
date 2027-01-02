import { Viewer } from './viewer.js?v=20261231side'; import { Veins, VIEW } from './veins3d.js?v=20261231side'; import { volume } from './volume.js?v=20261231side'; import { SITES, STAGES } from './sites.js?v=20261231side'; import { CASES } from './cases.js?v=20261231side'; import { READS, grade, SAID } from './reads.js?v=20261231side'; import { SRC, REFS } from './refs.js?v=20261231side';
const $ = i => document.getElementById(i), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, lis = (u, a) => u.replaceChildren(...a.map(t => el('li', '', t)));
const btn = (t, c, f) => { const b = el('button', c, t); b.type = 'button'; b.onclick = f; return b; };
const link = (t, u) => { const a = el('a', '', t); a.href = u; a.target = '_blank'; a.rel = 'noopener'; return a; };
function figure([f, cap, src], into = el('figure', 'fig')) { const i = el('img'), c = el('figcaption', '', cap + ' '), s = SRC[src]; i.src = `img/${f}.webp`; i.alt = cap; i.loading = 'lazy'; i.dataset.img = 'real'; const z = btn('', 'zoom', () => { $('bigi').src = i.src; $('bigi').alt = cap; $('big').showModal(); }); z.setAttribute('aria-label', 'Enlarge: ' + cap); z.append(i); const k = el('span', 'src'); k.append(link(s[0], 'https://doi.org/' + s[1]), `, CC BY ${s[2]}`); c.append(k); into.replaceChildren(z, c); return into; }
const dlg = el('dialog'); dlg.id = 'big'; const bi = el('img'); bi.id = 'bigi'; dlg.append(btn('Close', 'btn small', () => dlg.close()), bi); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }); document.body.append(dlg);

/* Explore */
const E = { site: SITES[0], stage: 0 }; let xv, v3, xon = false;
function sites() { $('sites').replaceChildren(...SITES.map(s => { const b = btn(s.name, 'site', () => choose(s.id)); b.setAttribute('aria-pressed', s === E.site); return b; })); }
function stages() { $('stages').replaceChildren(...STAGES.map(([t], i) => { const b = btn(t, '', () => { E.stage = i; show(); }); b.setAttribute('aria-pressed', i === E.stage); b.disabled = !!E.site.only && i > 1; return b; })); $('stext').textContent = E.site.only && E.stage ? 'Blood backs up into the eye and the nerves beside the sinus are squeezed. It rarely causes a venous infarct.' : STAGES[E.stage][1]; }
function choose(id) { E.site = SITES.find(s => s.id === id); E.stage = Math.max(1, E.site.only ? 1 : E.stage); show(true); }
function show(turn) {
  const s = E.site; sites(); stages(); v3.set({ site: s.id, stage: E.stage, view: turn ? VIEW[s.view] : undefined }); xv.wrap.dataset.img = s.only || !E.stage ? 'real' : 'added';
  if (turn) { $('sname').textContent = s.name; $('drains').textContent = s.drains; lis($('bed'), s.bed); lis($('scan'), s.scan); $('trap').textContent = s.trap; $('figs').replaceChildren(...s.fig.map(f => figure(f))); $('xmark').disabled = $('jumpb').disabled = !!s.only; $('jumpb').hidden = !!s.only; $('jumpc').textContent = s.only ? 'Go to the cavernous sinus' : 'Go to the clot'; xload(); }
  else xv.set({ stage: s.only ? 0 : E.stage });
  $('ctnote').textContent = s.only ? 'This scan was not changed for the cavernous sinus. Use it to find the anatomy: the bright dots are the carotid arteries inside the sinus.' : 'A real contrast CT. The clot, swelling and bleeding you choose above are added by computer. Scroll with the wheel, the arrow keys or the slider, and press on a picture to move the crosshair. The stages show one possible course. Real patients can stop at any stage or skip one.';
}
function xload() { if (!xon) return; const s = E.site; xv.show(() => volume('012', s.only ? null : s.id), { at: s.at, site: s.only ? null : s.id, stage: s.only ? 0 : E.stage, mode: s.only ? 'contrast' : xv.mode, mark: $('xmark').checked }).then(() => { if (xv.v) xv.set({ stage: E.site.only ? 0 : E.stage, mark: $('xmark').checked }); }); }
function explore() {
  v3 = new Veins($('veins')); v3.onpick = choose; xv = new Viewer($('xview')); $('lbl').onclick = () => { const o = $('lbl').getAttribute('aria-pressed') !== 'true'; $('lbl').setAttribute('aria-pressed', o); v3.set({ labels: o }); };
  $('xmark').onchange = e => xv.set({ mark: e.target.checked }); $('jumpc').onclick = () => { if (xv.v) xv.set({ at: (E.site.only ? E.site.at : xv.v.info.sites[E.site.id].at).slice() }); }; $('jumpb').onclick = () => { if (xv.v) xv.set({ at: E.site.at.slice() }); };
  E.stage = 0; show(true); const io = new IntersectionObserver(a => { if (a.some(e => e.isIntersecting)) { io.disconnect(); xon = true; xload(); } }, { rootMargin: '600px' }); io.observe($('xview'));
}

/* Read scans */
const R = { i: 0, done: {} }; let rv;
const rlabel = () => { const r = READS[R.i]; rv.wrap.dataset.img = $('rres').hidden ? 'quiz' : (r.site || r.layer) && $('rtog').getAttribute('aria-pressed') !== 'true' ? 'added' : 'real'; }; // the same words for every scan until it is answered
function rlist() { $('rlist').replaceChildren(...READS.map((r, i) => { const d = R.done[i], b = btn(`Scan ${i + 1}`, 'num' + (d ? d === 'right' ? ' ok' : ' no' : ''), () => ropen(i)); b.setAttribute('aria-pressed', i === R.i); if (d) b.append(el('small', '', d === 'right' ? 'correct' : 'missed')); return b; })); }
function ropen(i) { R.i = i; const r = READS[i]; rlist(); $('rres').hidden = true; $('rans').hidden = false; rlabel(); for (const b of $('rans').querySelectorAll('button')) b.disabled = true; rv.show(() => volume(r.id, r.site || r.layer), { site: r.site || r.layer, stage: 3, mode: 'plain' }).then(ok => { if (ok) for (const b of $('rans').querySelectorAll('button')) b.disabled = false; }); }
function ranswer(pick) {
  const r = READS[R.i], g = grade(r, pick, r.site && pick === 'here' ? rv.v.near(r.site, rv.at) : Infinity); R.done[R.i] ||= g; window.Neurountangled?.done('scan-' + r.id, g === 'right' ? 1 : 0); rlist(); $('rans').hidden = true; $('rres').hidden = false; $('rhead').textContent = SAID[g]; $('rwhere').textContent = r.site ? `The clot is in the ${r.where}. It was added by computer to a real scan (TopBrain ${r.id}).` : r.layer ? `The bleed was added by computer to a real scan (TopBrain ${r.id}). The veins were not changed.` : r.answer === 'none' ? `This is a real scan with nothing added (TopBrain ${r.id}).` : `Poor venous filling. This is a real scan with nothing added (TopBrain ${r.id}).`; lis($('rwhy'), r.why);
  $('rtog').hidden = !r.site && !r.layer; $('rtog').textContent = r.layer ? 'Scan without the bleed' : 'Scan without the clot'; $('rtog').setAttribute('aria-pressed', 'false'); $('rgo').textContent = r.site ? 'Show me the clot' : r.layer ? 'Show me the bleed' : 'Show me the place to check'; $('rnext').textContent = R.i < READS.length - 1 ? 'Next scan' : 'Back to scan 1'; rlabel(); $('rhead').focus({ preventScroll: true }); $('rres').scrollIntoView({ block: 'nearest' });
}
function read() {
  rv = new Viewer($('rview')); for (const b of $('rans').querySelectorAll('button')) b.onclick = () => ranswer(b.dataset.a);
  $('rgo').onclick = () => { const r = READS[R.i]; rv.set({ at: (r.site ? rv.v.info.sites[r.site].at : r.look).slice(), mark: !!r.site, stage: 3, mode: r.site || r.layer ? 'plain' : 'contrast' }); $('rtog').setAttribute('aria-pressed', 'false'); rlabel(); $('rview').scrollIntoView({ block: 'start' }); };
  $('rtog').onclick = () => { const o = $('rtog').getAttribute('aria-pressed') !== 'true'; $('rtog').setAttribute('aria-pressed', o); rv.set({ stage: o ? 0 : 3, mark: false }); rlabel(); }; $('rnext').onclick = () => { ropen((R.i + 1) % READS.length); $('p-read').scrollIntoView(); }; ropen(0);
}

/* Cases */
const order = (n, s) => { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor(s / 233280 * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function clist() { $('chead').hidden = $('clist').hidden = false; $('cbox').hidden = true; $('clist').replaceChildren(...CASES.map(c => { const b = btn('', 'case', () => copen(c)), f = c.steps.find(s => s.fig).fig[0][0], i = el('img'), t = el('span', 'ct'); i.src = `img/${f}.webp`; i.alt = ''; i.loading = 'lazy'; t.append(el('b', '', c.title), el('span', '', c.who)); b.append(i, t); return b; })); }
function copen(c) {
  $('chead').hidden = $('clist').hidden = true; const box = $('cbox'); box.hidden = false; let right = 0; const h = el('h2', 't1', c.title); h.tabIndex = -1; box.replaceChildren(btn('All cases', 'btn small', () => { clist(); scrollTo(0, 0); }), h, el('p', 'lead', c.who)); const run = el('div', 'steps2'); box.append(run); h.focus({ preventScroll: true }); scrollTo(0, 0);
  const step = n => {
    const s = c.steps[n], d = el('div', 'step'), l = el('div', 'st'), q = el('div', 'sq'); l.append(el('p', '', s.say)); if (s.fig) for (const f of s.fig) l.append(figure([...f, c.src])); q.append(el('h2', '', s.ask)); const o = el('div', 'opts'), fb = el('div', 'fb'); fb.setAttribute('aria-live', 'polite'); q.append(o, fb); d.append(l, q); let first = true;
    for (const i of order(s.opts.length, n * 7 + c.id.length * 31 + c.id.charCodeAt(0))) { const [t, f, ok] = s.opts[i], b = btn(t, 'opt', () => { if (first && ok) right++; first = false; b.classList.add(ok ? 'ok' : 'no'); b.disabled = true; const p = el('p', ok ? 'ok' : 'no'); p.append(el('b', '', ok ? '' : `“${t}” `), f); fb.append(p); if (!ok) return; for (const x of o.children) x.disabled = true; if (n + 1 < c.steps.length) fb.append(btn('Next', 'btn main', e => { e.target.remove(); step(n + 1); })); else end(); }); o.append(b); }
    run.append(d); if (n) { d.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); const a = q.querySelector('h2'); a.tabIndex = -1; a.focus({ preventScroll: true }); }
  };
  const end = () => { window.Neurountangled?.done('case-' + c.id, right / c.steps.length); const d = el('div', 'step fin'), l = el('div', 'st'), q = el('div', 'sq'); l.append(el('h2', '', 'What happened'), el('p', '', c.end)); if (c.endfig) for (const f of c.endfig) l.append(figure([...f, c.src])); q.append(el('h2', '', 'Take away'), el('p', 'lead', c.point), el('p', '', `${right} of ${c.steps.length} right on the first try.`)); const p = el('p', '', 'Case report: '); p.append(link(SRC[c.src][0], 'https://doi.org/' + SRC[c.src][1])); const k = CASES[(CASES.indexOf(c) + 1) % CASES.length]; q.append(p, btn('Next case', 'btn main', () => copen(k))); d.append(l, q); run.append(d); };
  step(0);
}

/* Learn */
function learn() { const F = Object.fromEntries(SITES.flatMap(s => s.fig.map(f => [f[0], f]))); F.dsa = ['dsa', 'Normal veins on a catheter angiogram, front at right. Green: vein of Trolard. Blue: vein of Labbé. Red: superficial middle cerebral vein.', 'life']; for (const f of document.querySelectorAll('[data-fig]')) figure(F[f.dataset.fig], f); }
$('refs').append(...REFS.map(([t, d], i) => { const l = el('li', '', t + ' '); l.id = 'r' + (i + 1); l.append(link('doi:' + d, 'https://doi.org/' + d)); return l; }));

const T = { explore, read, cases: clist, learn }, on = {};
function go() {
  const h = location.hash.slice(1), k = T[h] ? h : /^r\d+$/.test(h) ? 'learn' : 'explore'; for (const t in T) $('p-' + t).hidden = t !== k; for (const a of document.querySelectorAll('nav a')) a.getAttribute('href') === '#' + k ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  if (!on[k]) { on[k] = 1; T[k](); } else if (k === 'read') rv.draw(); else if (k === 'explore') { v3.size(); xv.draw(); } if (T[h]) scrollTo(0, 0); else if (h && k === 'learn') $(h)?.scrollIntoView();
}
addEventListener('hashchange', go); go(); window.__sim = { E, R, get xv() { return xv; }, get rv() { return rv; }, get v3() { return v3; }, READS, CASES, SITES };
