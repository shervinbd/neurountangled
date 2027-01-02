{
const $ = id => document.getElementById(id), el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const doi = k => /^http/.test(REFS[k][2]) ? REFS[k][2] : 'https://doi.org/' + encodeURIComponent(REFS[k][2]).replace(/%2F/g, '/');
const cite = ks => (ks || []).map(k => ` <a class="cite" href="${doi(k)}" target="_blank" rel="noopener">${REFS[k][0]}</a>`).join(';');
const byId = id => DISEASES.find(d => d.id === id);
const SEQS = ['FLAIR', 'T2', 'T1', 'T1C', 'SWI', 'DWI', 'ADC', 'ANGIO'], sName = s => s === 'ANGIO' ? 'Angiogram' : Scan.SEQ[s].name, sTag = s => s === 'ANGIO' ? 'Angiogram, drawn by code' : s === 'T1C' ? 'T1 + simulated contrast' : sName(s);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('cvgl-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('cvgl-' + k, JSON.stringify(v)); } catch { } } };
const S = { view: 'explore', d: 'cadasil', step: 4, seq: 'FLAIR', s: 9, labels: true, normal: false, bypass: false, open: null, seek: null, miss: 0, c: 0, cs: null, ans: {} };
// saved answers: keep only what still fits the questions
for (const [i, a] of Object.entries(store.get('ans-' + CASE_KEY, {}) || {})) if (CASES[i] && Array.isArray(a) && a.length === CASES[i].q.length && a.every((x, q) => Array.isArray(x) && x.every(o => Number.isInteger(o) && o >= 0 && o < CASES[i].q[q][1].length))) S.ans[i] = a;

/* ---------- drawing a scan ---------- */
// draws now if the sequence is loaded; otherwise shows a note, loads it and calls again()
function paint(cv, note, dis, step, s, seq, normal, bypass, again) {
  const x = cv.getContext('2d'); note.hidden = true;
  if (seq === 'ANGIO') Scan.renderAngio(x, dis, step, normal, bypass);
  else if (!Scan.renderMRI(x, dis, step, s, seq, normal)) {
    note.hidden = false; note.textContent = `Loading ${sName(seq)} slices`;
    Scan.need(seq).then(() => { again(); warm(); }, () => { note.textContent = 'The slices did not load. Tap the sequence to try again.'; });
  }
}
let warmed = false; // fetch the other sequences once the first is showing, one at a time
async function warm() { if (warmed) return; warmed = true; for (const q of SEQS) if (q !== 'ANGIO') try { await Scan.need(q); } catch { } }
/* scroll a stack: drag up or down, mouse wheel, arrow keys. Down moves toward the feet. */
function scroller(cv, get, set, off, tap) {
  let id = null, y0, x0, s0, moved, acc = 0;
  const go = v => { v = Math.max(0, Math.min(Scan.N - 1, v)); if (v !== get()) set(v); };
  cv.addEventListener('pointerdown', e => { if (e.button) return; id = e.pointerId; y0 = e.clientY; x0 = e.clientX; s0 = get(); moved = false; if (!off()) cv.setPointerCapture(id); });
  cv.addEventListener('pointermove', e => { if (e.pointerId !== id || off()) return; const dy = e.clientY - y0; if (Math.abs(dy) > 6) moved = true; if (moved) go(s0 - Math.round(dy / Math.max(7, cv.clientHeight / 55))); });
  cv.addEventListener('pointerup', e => { if (e.pointerId !== id) return; id = null; if (!moved && Math.hypot(e.clientX - x0, e.clientY - y0) < 8) tap?.(e); });
  cv.addEventListener('pointercancel', () => id = null);
  cv.addEventListener('wheel', e => { if (off() || e.ctrlKey) return; e.preventDefault(); acc += e.deltaMode ? e.deltaY * 30 : e.deltaY; const n = Math.trunc(acc / 30); if (n) { acc -= n * 30; go(get() - Math.max(-3, Math.min(3, n))); } }, { passive: false });
  cv.addEventListener('keydown', e => { if (off()) return; const k = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5, Home: -99, End: 99 }[e.key]; if (k) { e.preventDefault(); go(get() + k); } });
}
let queued = false; const soon = f => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; f(); }); };
const regionOf = s => Scan.REGIONS.reduce((b, r, i) => Math.abs(r[1] - s) < Math.abs(Scan.REGIONS[b][1] - s) ? i : b, 0);
const segs = (host, items, cur, on, off) => { host.innerHTML = items.map(([v, n]) => `<button type="button" data-v="${v}" aria-pressed="${v == cur}" ${off ? 'disabled' : ''}>${n}</button>`).join(''); host.onclick = e => { const b = e.target.closest('button'); if (b) { const v = b.dataset.v; on(v); host.querySelector(`[data-v="${v}"]`)?.focus({ preventScroll: true }); } }; };

/* ---------- diseases ---------- */
$('picker').innerHTML = DISEASES.map(d => `<button type="button" data-d="${d.id}">${d.name}</button>`).join('');
$('picker').onclick = e => { const b = e.target.closest('button'); if (b) location.hash = b.dataset.d; };

function pickDisease(id) {
  const d = byId(id); S.d = id; S.step = d.start; S.seq = d.view || d.finds[0].seq; S.s = d.finds[0].s ?? 18;
  if (d.view && S.step < 0) S.step = 0;
  S.open = null; S.normal = S.bypass = false; stopSeek(); drawInfo(); drawScan();
}
const ctx = () => byId(S.d);
const visible = f => Scan.onAt(f, S.step);

function drawInfo() {
  const d = ctx();
  document.querySelectorAll('#picker button').forEach(b => { const on = b.dataset.d === S.d; b.setAttribute('aria-pressed', on); if (on) { const p = $('picker'); p.scrollLeft = Math.max(0, b.offsetLeft - p.offsetLeft - 40); } });
  $('dName').textContent = d.name; $('dFull').textContent = d.full; $('dHook').textContent = d.hook;
  $('stLab').textContent = d.stepLabel; $('stage').max = d.steps.length - 1;
  $('gene').innerHTML = `<dt>Gene</dt><dd>${d.gene}</dd><dt>Location</dt><dd>${d.loc}</dd><dt>Inheritance</dt><dd>${d.inh}</dd>`;
  $('mech').innerHTML = d.mech + cite(d.mr);
  $('course').innerHTML = d.course.map(([n, a, b, t]) => `<div class="cr"><b>${n}</b><div class="tr0" role="img" aria-label="Illustrative ages ${a} to ${b}"><i style="left:${a / .8}%;width:${(b - a) / .8}%"></i></div><p>${t}</p></div>`).join('') + '<div class="ax" aria-hidden="true"><div><span>0</span><span>20</span><span>40</span><span>60</span><span>80 years</span></div></div>' + `<p class="fine">The bands are illustrative, simplified for teaching. They are not measured ranges. Compiled from${cite(d.cr)}</p>`;
  $('nums').innerHTML = d.nums.map(([v, l, r]) => `<p><b>${v}</b>${l}${cite(r)}</p>`).join('');
  const li = a => a.map(t => `<li>${t}</li>`).join('');
  $('beyond').innerHTML = li(d.beyond); $('dx').innerHTML = li(d.dx) + `<li class="src">Based on${cite(d.xr)}</li>`;
  $('pit').innerHTML = d.pit + cite(d.pr);
  const B = d.bars; $('bars').innerHTML = B ? `<h3>${B.title}</h3>` + B.rows.map(([n, v]) => `<div class="br"><span>${n}</span><div><i style="width:${v / (B.max || 40) * 80}%"></i><b>${v}${B.unit ?? '%'}</b></div></div>`).join('') + `<p class="fine">${B.note || ''}${cite(B.r)}</p>` : '';
  $('bypass').hidden = S.d !== 'moyamoya';
}

function drawScan() {
  const d = ctx(), an = S.seq === 'ANGIO';
  paint($('scan'), $('load'), d, S.step, S.s, S.seq, S.normal, S.bypass, drawScan);
  $('refN').textContent = an ? 'Drawn entirely by code.' : 'Simulated lesions on one adult reference MRI.'; $('frame').classList.toggle('flat', an); $('frame').dataset.img = an ? 'sim' : S.normal ? 'real' : 'added'; $('bar').classList.toggle('off', an); $('slice').disabled = $('up').disabled = $('down').disabled = an; $('slice').value = S.s; $('slice').setAttribute('aria-valuetext', `Slice ${S.s + 1} of ${Scan.N}, ${Scan.where(S.s)}`);
  $('scan').setAttribute('aria-label', `${sName(S.seq)}${an ? '' : `, slice ${S.s + 1} of ${Scan.N}, ` + Scan.where(S.s)}, ${S.normal ? 'normal brain' : d.name + ', ' + d.steps[S.step][0]}`);
  $('tagSeq').textContent = sTag(S.seq) + (S.normal ? ', normal' : ''); $('tagLv').textContent = an ? 'Frontal view' : `${Scan.where(S.s)} ${S.s + 1}/${Scan.N}`;
  $('seqUse').textContent = an && S.bypass && !S.normal ? 'A concept sketch of a direct graft on both sides. It does not show real caliber, flow or outcome.' : an ? (d.angioNote || d.angioText || 'Composite frontal view of the carotid and vertebral injections.') : `${Scan.SEQ[S.seq].use}. Drag up or down on the scan, or use the wheel, to scroll.${S.seek === null ? '' : ' By keyboard: arrows scroll, Shift and arrows move a cross, Enter picks.'}`;
  segs($('seqs'), SEQS.map(s => [s, sName(s)]), S.seq, v => { S.seq = v; S.open = null; stopSeek(); drawScan(); });
  segs($('levels'), Scan.REGIONS.map((r, i) => [i, r[0]]), an ? -1 : regionOf(S.s), v => setSlice(Scan.REGIONS[v][1]), an);
  $('stage').value = S.step; $('stage').setAttribute('aria-valuetext', d.steps[S.step][0]); $('stName').textContent = d.steps[S.step][0]; $('stNote').textContent = d.steps[S.step][1];
  for (const k of ['labels', 'normal', 'bypass']) $(k).setAttribute('aria-pressed', S[k]);
  $('normal').textContent = S.normal ? 'Back to disease' : 'Compare with normal'; $('labels').textContent = S.labels ? 'Hide labels' : 'Show labels';
  $('find').textContent = S.seek === null ? 'Find the lesion' : 'Show me';
  // markers
  const here = f => f.seq === S.seq && visible(f) && (an || Math.abs(f.s - S.s) <= 1 && seen(f, f.x, f.y, 12));
  $('ticks').innerHTML = an || S.normal || S.seek !== null || !S.labels ? '' : d.finds.filter(f => f.seq === S.seq && f.s !== undefined && visible(f)).map(f => `<i style="left:calc(8px + (100% - 16px) * ${f.s / (Scan.N - 1)})"></i>`).join('');
  $('marks').innerHTML = S.normal || S.seek !== null ? '' : d.finds.map((f, i) => here(f) && (S.labels || S.open === i) ? `<button type="button" class="mk ${S.open === i ? 'on' : ''}" data-i="${i}" aria-label="${f.n}" style="left:${(f.x + Scan.CX) / Scan.W * 100}%;top:${(f.y + Scan.CY) / Scan.H * 100}%"><span>${i + 1}</span></button>` : '').join('');
  $('finds').innerHTML = d.finds.map((f, i) => `<button type="button" class="fd" data-i="${i}" aria-pressed="${S.open === i}" aria-expanded="${S.open === i}">${i + 1}. ${f.n}<small>${sName(f.seq)}${f.seq === 'ANGIO' ? '' : `, slice ${f.s + 1}`}${visible(f) ? '' : `. Appears at ${d.steps[f.from][0]}`}</small></button>${S.open === i ? `<p class="fdt">${f.d}${cite(f.r)}</p>` : ''}`).join('');
  drawWall();
}
function drawWall() {
  const d = ctx(), n = d.steps.length - 1, av = d.wall === 'av', w = Wall.draw(d.wall, av ? S.step : S.step / n), t = Array.isArray(d.wallText) ? d.wallText[S.step] : d.wallText;
  $('wallN').innerHTML = Wall.draw(av ? 'av' : 'none', 0).svg; $('wallNC').textContent = av ? 'Healthy capillary bed' : 'Healthy artery';
  $('wallD').innerHTML = w.svg; $('wallD').setAttribute('aria-label', `${d.name} vessel. ${t}`); $('wallCap').textContent = `${d.name}: ${d.steps[S.step][0]}`;
  $('wallText').innerHTML = t + cite(d.wallCite);
}
function openFind(i) {
  const f = ctx().finds[i];
  if (S.open === i) { S.open = null; drawScan(); return; }
  S.open = i; S.normal = false; S.seq = f.seq; if (f.seq !== 'ANGIO') S.s = f.s; else S.bypass = false;
  if (S.step < f.from) S.step = f.from; if (f.to !== undefined && S.step > f.to) S.step = f.to;
  stopSeek(); drawScan();
}
$('finds').onclick = e => { const b = e.target.closest('.fd'); if (b) { const i = +b.dataset.i; openFind(i); $('finds').querySelectorAll('.fd')[i].focus({ preventScroll: true }); if (S.open !== null && innerWidth <= 760) $('frame').scrollIntoView({ block: 'start', behavior: 'smooth' }); } };
$('marks').onclick = e => { const b = e.target.closest('.mk'); if (b) openFind(+b.dataset.i); };
$('stage').oninput = e => { S.step = +e.target.value; if (S.open !== null && !visible(ctx().finds[S.open])) S.open = null; stopSeek(); drawScan(); };
function setSlice(v) { S.s = v; const f = S.open !== null && ctx().finds[S.open]; if (f && Math.abs(f.s - v) > 1) S.open = null; if (S.seek === null) $('toast').textContent = ''; soon(drawScan); }
// keyboard aim for find-the-lesion: Shift + arrows move a cross, Enter picks
const aim = { x: 50, y: 50 };
$('scan').addEventListener('keydown', e => {
  if (S.seek === null) return; const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (e.shiftKey && m) { for (const [k, i] of [['x', 0], ['y', 1]]) aim[k] = Math.max(2, Math.min(98, aim[k] + m[i] * 2)); $('xh').style.left = aim.x + '%'; $('xh').style.top = aim.y + '%'; $('xh').hidden = false; }
  else if (e.key === 'Enter' && !$('xh').hidden) { const r = $('scan').getBoundingClientRect(); tapScan({ clientX: r.left + r.width * aim.x / 100, clientY: r.top + r.height * aim.y / 100 }); }
  else return;
  e.preventDefault(); e.stopImmediatePropagation();
});
scroller($('scan'), () => S.s, setSlice, () => S.seq === 'ANGIO', e => tapScan(e));
$('slice').oninput = e => setSlice(+e.target.value);
$('up').onclick = () => setSlice(Math.min(Scan.N - 1, S.s + 1)); $('down').onclick = () => setSlice(Math.max(0, S.s - 1));
$('labels').onclick = () => { S.labels = !S.labels; drawScan(); };
$('normal').onclick = () => { S.normal = !S.normal; stopSeek(); drawScan(); };
$('bypass').onclick = () => { S.bypass = !S.bypass; if (S.bypass) { S.seq = 'ANGIO'; S.open = null; if (!S.step) S.step = 3; } stopSeek(); drawScan(); };

/* find-the-lesion practice */
let lastFind = -1;
function stopSeek() { S.seek = null; $('xh').hidden = true; aim.x = aim.y = 50; S.miss = 0; $('frame').classList.remove('seek'); $('toast').textContent = ''; }
$('find').onclick = () => {
  if (S.seek !== null) { reveal('Here it is.'); return; }
  const F = ctx().finds; let i; do i = Math.random() * F.length | 0; while (F.length > 1 && i === lastFind); lastFind = i;
  const f = F[i]; S.normal = false; S.bypass = false; S.open = null; S.seq = f.seq; if (f.seq !== 'ANGIO') S.s = Math.max(2, Math.min(34, f.s + (Math.random() < .5 ? -1 : 1) * (4 + Math.random() * 4 | 0))); S.step = Math.max(f.from, Math.min(f.to ?? 99, S.step));
  S.seek = i; S.miss = 0; $('frame').classList.add('seek'); $('toast').textContent = f.seq === 'ANGIO' ? `Tap on: ${f.n.toLowerCase()}` : `Scroll to it and tap: ${f.n.toLowerCase()}`; drawScan();
  if (innerWidth <= 760) $('frame').scrollIntoView({ block: 'start', behavior: 'smooth' });
};
function reveal(msg) { const i = S.seek, t = `${msg} ${ctx().finds[i].n}.`; stopSeek(); S.open = i; const f = ctx().finds[i]; if (f.s !== undefined && (msg !== 'Correct.' || !seen(f, f.x, f.y, 12))) S.s = f.s; drawScan(); $('toast').textContent = t; }
/* Where can a finding be seen? Draw the slice with and without its lesions and keep the pixels that differ. */
const off = document.createElement('canvas'); off.width = Scan.W; off.height = Scan.H;
const ox = off.getContext('2d', { willReadFrequently: true }), masks = new Map();
// every lesion of the same kind as the finding, on either side; a finding can name the kinds itself
function kin(f) {
  if (f.kin) return ctx().lesions.filter(l => visible(l) && f.kin.includes(l.t));
  let a = null, m = 1e9; const L = ctx().lesions.filter(l => visible(l) && l.t !== 'pv');
  for (const l of L) { let p = l; if (l.t === 'tube') { const q = Scan.pathAt(l, f.s); if (!q) continue; p = { x: q[0], y: q[1], s: f.s }; } const q = Math.hypot(p.x - f.x, p.y - f.y, (p.s - f.s) * Scan.GAP); if (q < m) { m = q; a = l; } }
  return a ? L.filter(l => l.t === a.t && (l.t !== 'wmh' || Math.abs(l.y - a.y) < 6 && Math.abs(l.s - a.s) < 3 && Math.abs(Math.abs(l.x) - Math.abs(a.x)) < 6)) : [];
}
function maskOf(f) {
  const d = ctx(), key = [S.d, d.finds.indexOf(f), S.step, S.s].join();
  if (masks.has(key)) return masks.get(key);
  const K = new Set(kin(f)), px = dis => Scan.renderMRI(ox, dis, S.step, S.s, f.seq, false) && ox.getImageData(0, 0, Scan.W, Scan.H).data;
  const a = px(d), b = a && px({ ...d, lesions: d.lesions.filter(l => !K.has(l)) }); if (!b) return null;
  const m = new Uint8Array(Scan.W * Scan.H); for (let q = 0; q < m.length; q++) m[q] = Math.abs(a[q * 4] - b[q * 4]) > 28;
  if (masks.size > 60) masks.clear(); masks.set(key, m); return m;
}
// is the finding visible within R pixels of this point on the slice being shown?
function seen(f, x, y, R) {
  const m = maskOf(f); if (!m) return false; let n = 0;
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const X = Math.round(x + Scan.CX + i), Y = Math.round(y + Scan.CY + j); if (i * i + j * j <= R * R && X >= 0 && Y >= 0 && X < Scan.W && Y < Scan.H) n += m[Y * Scan.W + X]; }
  return n >= 3;
}
function isHit(f, x, y) {
  if (f.seq === 'ANGIO') { const ok = X => Math.hypot(x - X, y - f.y) < 26; return ok(f.x) || (!['hht', 'col4'].includes(S.d) && ok(-f.x)); }
  if (f.rim && kin(f).some(l => Math.hypot(x - l.x, y - l.y, (S.s - l.s) * Scan.GAP) < l.r)) return false;   // edema, not the mass itself
  return seen(f, x, y, 6);
}
function tapScan(e) {
  if (S.seek === null) return;
  const r = $('scan').getBoundingClientRect(), x = (e.clientX - r.left) / r.width * Scan.W - Scan.CX, y = (e.clientY - r.top) / r.height * Scan.H - Scan.CY;
  if (isHit(ctx().finds[S.seek], x, y)) reveal('Correct.');
  else if (++S.miss >= 3) reveal('Not quite. The ring marks it:');
  else $('toast').textContent = `Not there. Keep looking for: ${ctx().finds[S.seek].n.toLowerCase()}`;
}

/* ---------- inheritance ---------- */
const GT = { AD: { fa: [['NN', 'No variant'], ['VN', 'One copy of the variant'], ['VV', 'Two copies']], mo: null }, AR: { fa: [['NN', 'No variant'], ['VN', 'Carrier, one copy'], ['VV', 'Affected, two copies']] }, XL: { fa: [['N', 'No variant'], ['V', 'Variant on his X']], mo: [['NN', 'No variant'], ['VN', 'Variant on one X'], ['VV', 'Variant on both']] }, SUS: { fa: [['NN', 'No variant'], ['VN', 'One p.Arg4810Lys copy'], ['VV', 'Two copies']] } };
$('iDis').innerHTML = DISEASES.map(d => `<option value="${d.id}">${d.name} (${d.gene})</option>`).join('');
const PH = [['u', 'Health not recorded'], ['a', 'Affected'], ['30', 'Unaffected at 30'], ['70', 'Unaffected at 70']];
$('iFaP').innerHTML = $('iMoP').innerHTML = PH.map(([v, n]) => `<option value="${v}">${n}</option>`).join('');
let kids = [], total = null;
const mode = () => byId($('iDis').value).mode, hyp = () => $('iHyp').checked && mode() !== 'SUS';
function setParents() {
  const m = mode(), g = GT[m], o = a => a.map(([v, n]) => `<option value="${v}">${n}</option>`).join('');
  $('iFa').innerHTML = o(g.fa); $('iMo').innerHTML = o(g.mo || g.fa);
  $('iFa').value = m === 'AR' ? 'VN' : m === 'XL' ? 'N' : 'NN'; $('iMo').value = 'VN'; $('iFaP').value = $('iMoP').value = 'u';
}
const gametes = (g, m, sex) => m === 'XL' && sex === 'M' ? [g, 'Y'] : [g[0], g[1]];
const copies = g => (g.match(/V/g) || []).length, atRisk = g => copies(g) >= (mode() === 'AR' ? 2 : 1);   // genotype that can cause the disease
const norm = (a, b) => [a, b].sort((p, q) => (p === 'Y') - (q === 'Y') || (p === 'N') - (q === 'N')).join('');
function child() {
  const m = mode(), f = gametes($('iFa').value, m, 'M'), o = gametes($('iMo').value, m, 'F'), a = f[Math.random() * 2 | 0], b = o[Math.random() * 2 | 0];
  return { sex: m === 'XL' ? (a === 'Y' ? 'M' : 'F') : Math.random() < .5 ? 'M' : 'F', g: norm(a, b), u: Math.random() * 100 };   // u: this child's fixed draw for the hypothetical exercise
}
const ill = k => hyp() && atRisk(k.g) && k.u < +$('iPen').value;
function expected() { const m = mode(); let v = 0, r = 0; for (const x of gametes($('iFa').value, m, 'M')) for (const y of gametes($('iMo').value, m, 'F')) { const g = norm(x, y); v += (copies(g) > 0) / 4; r += atRisk(g) / 4; } return [v, r]; }
const lab = g => g.replace(/N/g, '+').split('').join(' ');
function person(x, y, p, r = 21) {
  const fill = p.aff ? '#c8102e' : '#fff', ink = p.aff ? '#fff' : '#331a52', dot = copies(p.g) ? `<circle cx="${x}" cy="${y}" r="5.5" fill="${ink}"/>` : '', q = p.unk ? `<text x="${x + r + 8}" y="${y - r + 12}" font-size="17" font-weight="800" fill="#5b4568">?</text>` : '';
  return (p.sex === 'M' ? `<rect x="${x - r + 2}" y="${y - r + 2}" width="${2 * r - 4}" height="${2 * r - 4}"` : `<circle cx="${x}" cy="${y}" r="${r}"`) + ` fill="${fill}" stroke="#331a52" stroke-width="3"/>${dot}${q}<text x="${x}" y="${y + r + 20}" text-anchor="middle" font-size="16" font-weight="700" fill="#26143a">${lab(p.g)}</text>`;
}
const PNOTE = {   // what a parent's recorded health does and does not tell you
  a0: 'is affected without the variant, so there is another cause, or this is not the family’s variant.', a1: 'is affected and carries the variant.',
  300: 'is well at 30 and does not carry the variant.', 301: 'is well at 30 but carries the variant. Being well at 30 says little about a disease that can start later.',
  700: 'is well at 70 and does not carry the variant.', 701: 'is well at 70 and carries the variant. That is possible with incomplete penetrance or very mild disease. Children can still inherit it.'
};
function drawFam() {
  const m = mode(), sus = m === 'SUS', h = hyp(), p = $('iPen').value; $('iPenV').textContent = p + '%'; $('iKidsV').textContent = $('iKids').value;
  $('iHypRow').hidden = sus; $('iPenBox').hidden = !h;
  const mk = (sex, g, ph) => ({ sex, g, aff: ph === 'a', unk: ph === 'u' }), fa = mk('M', m === 'XL' ? $('iFa').value + 'Y' : $('iFa').value, $('iFaP').value), mo = mk('F', $('iMo').value, $('iMoP').value);
  const n = kids.length, w = Math.min(92, 600 / n), x0 = 320 - (n - 1) * w / 2;
  $('ped').innerHTML = `<g stroke="#331a52" stroke-width="3" fill="none"><path d="M251 60H389M320 60V150"/>${n > 1 ? `<path d="M${x0} 150H${x0 + (n - 1) * w}"/>` : ''}${kids.map((k, i) => `<path d="M${x0 + i * w} 150V210"/>`).join('')}</g>` + person(230, 60, fa, 26) + person(410, 60, mo, 26) + kids.map((k, i) => person(x0 + i * w, 230, { ...k, aff: ill(k) })).join('');
  $('ped').setAttribute('aria-label', `Pedigree. Father ${lab(fa.g)}, mother ${lab(mo.g)}. Children: ${kids.map(k => `${k.sex === 'M' ? 'son' : 'daughter'} ${lab(k.g)}${ill(k) ? ', affected in the exercise' : ''}`).join('; ')}`);
  $('pedKey').textContent = `Square: male. Circle: female. Dot: carries the variant. V: variant copy, +: usual copy. A question mark means health not recorded. ${h ? 'Filled children are affected in this hypothetical exercise only.' : 'Children show genotype only, not health.'} A filled parent is one you recorded as affected.`;
  const f = gametes($('iFa').value, m, 'M'), o = gametes($('iMo').value, m, 'F'), t = c => c === 'N' ? '+' : c;
  $('punnett').innerHTML = `<table class="pun" aria-label="Punnett square"><tr><th scope="col">Father ↓ Mother →</th>${o.map(c => `<th scope="col">${t(c)}</th>`).join('')}</tr>${f.map(a => `<tr><th scope="row">${t(a)}</th>${o.map(b => { const g = norm(a, b); return `<td class="${atRisk(g) ? 'hit' : ''}">${lab(g)}</td>`; }).join('')}</tr>`).join('')}</table>`;
  const [ev, er] = expected(), c = v => Math.round(v * 100) + '%', ar = m === 'AR', what = ar ? 'inherit two copies' : 'inherit the variant', N = total || { n, v: kids.filter(k => copies(k.g)).length, r: kids.filter(k => atRisk(k.g)).length, a: kids.filter(ill).length };
  const note = { AD: 'Each child has the same chance, whatever happened to earlier siblings. Inheriting the variant is not the same as becoming ill.', AR: `${c(ev - er)} are expected to carry one copy. Some people with one HTRA1 variant develop a milder disease later; choose “HTRA1, one variant” above to follow that.`, XL: 'A father with the variant passes it to every daughter and no son. Daughters with one copy range from no symptoms to severe disease, so they need assessment too.', SUS: 'This shows only how p.Arg4810Lys is passed on. It is a susceptibility allele, not a dominant disease gene: most carriers never develop moyamoya, two copies are linked to earlier and more severe disease, and some patients carry no copy. A second trigger is a hypothesis.' }[m];
  const extra = $('iDis').value === 'htra1' ? ' Two altered copies cause CARASIL, which starts earlier. Whether one copy matters depends on the variant.' : h && m === 'XL' ? ' The slider treats sons and daughters alike, which real Fabry disease does not.' : '';
  const ph = (who, sel, g) => sel === 'u' ? '' : ` The ${who} ${PNOTE[sel + (copies(g) ? 1 : 0)]}`;
  $('iText').innerHTML = `${total ? '1,000 children' : 'This family'}: ${N.r.toLocaleString('en')} of ${N.n.toLocaleString('en')} ${what}. Expected ${c(er)}. ${h ? `In the exercise ${N.a.toLocaleString('en')} are affected; expected ${c(er * p / 100)}. ` : ''}${note}${extra}${ph('father', $('iFaP').value, fa.g)}${ph('mother', $('iMoP').value, mo.g)}${sus ? cite(['kimmm', 'jiang']) : ar ? cite(['uemura']) : m === 'XL' ? cite(['ortiz']) : ''}`;
}
const newFam = () => { total = null; kids = Array.from({ length: +$('iKids').value }, child); drawFam(); };
$('iDis').onchange = () => { setParents(); newFam(); };
for (const k of ['iFa', 'iMo', 'iGo', 'iKids']) $(k)[k === 'iGo' ? 'onclick' : 'oninput'] = newFam;
for (const k of ['iFaP', 'iMoP', 'iHyp', 'iPen']) $(k).oninput = () => { total = null; drawFam(); };   // same children, so a phenotype never changes a genotype
$('i1000').onclick = () => { const a = Array.from({ length: 1000 }, child); total = { n: 1000, v: a.filter(k => copies(k.g)).length, r: a.filter(k => atRisk(k.g)).length, a: a.filter(ill).length }; drawFam(); };
setParents(); newFam();

/* ---------- NOTCH3 ---------- */
const E = { r: 3, m: 'gain', v: 'p.Arg141Cys' };
const risk = r => EGFR.high.includes(r) ? 'h' : EGFR.med.includes(r) ? 'm' : EGFR.low.includes(r) ? 'l' : 'u', RN = { h: 'high-risk', m: 'medium-risk', l: 'low-risk', u: 'unclassified' };
$('beads').innerHTML = Array.from({ length: 34 }, (_, i) => `<button type="button" class="${risk(i + 1)}" data-r="${i + 1}" aria-label="Repeat ${i + 1}, ${RN[risk(i + 1)]}">${i + 1}</button>`).join('');
$('beads').onclick = e => { const b = e.target.closest('button'); if (b) { E.r = +b.dataset.r; E.v = ''; drawE(); } };
const EX = [['p.Arg141Cys', 3, 'gain'], ['p.Cys183Arg', 4, 'lost'], ['p.Cys1015Arg', 26, 'lost'], ['p.Arg1231Cys', 31, 'gain'], ['p.Arg75Pro', 1, 'spare']];
$('egfEx').innerHTML = EX.map(([n], i) => `<button type="button" data-i="${i}">${n}</button>`).join('');
$('egfEx').onclick = e => { const b = e.target.closest('button'); if (b) { [E.v, E.r, E.m] = EX[b.dataset.i]; drawE(); } };
function drawE() {
  document.querySelectorAll('#beads button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.r === E.r));
  document.querySelectorAll('#egfEx button').forEach((b, i) => b.setAttribute('aria-pressed', EX[i][0] === E.v));
  segs($('muts'), [['wt', 'Normal'], ['lost', 'Cysteine lost'], ['gain', 'Cysteine gained'], ['spare', 'No cysteine change']], E.m, v => { E.m = v; E.v = ''; drawE(); });
  const X = [50, 130, 210, 290, 390, 470], Y = 150, bonds = [[0, 2, -86], [1, 3, 86], [4, 5, -66]], lost = E.m === 'lost', gain = E.m === 'gain';
  let h = `<path d="M10 ${Y}H510" stroke="var(--vio)" stroke-width="9" stroke-linecap="round"/>`;
  for (const [a, b, d] of bonds) { const broken = lost && b === 2; h += `<path d="M${X[a]} ${Y}C${X[a]} ${Y + d},${X[b]} ${Y + d},${X[b]} ${Y}" fill="none" stroke="${broken ? 'var(--red)' : 'var(--ink)'}" stroke-width="4" ${broken ? 'stroke-dasharray="5 9"' : ''}/>`; }
  const C = (x, t, bad) => `<circle cx="${x}" cy="${Y}" r="19" fill="${bad ? 'var(--red)' : 'var(--ink)'}"/><text x="${x}" y="${Y + 6}" text-anchor="middle" font-size="17" font-weight="800" fill="var(--bg)">${t}</text>`;
  X.forEach((x, i) => h += lost && i === 2 ? `<circle cx="${x}" cy="${Y}" r="19" fill="var(--bg)" stroke="var(--red)" stroke-width="3" stroke-dasharray="5 5"/>` : C(x, 'C' + (i + 1), lost && i === 0));
  if (gain) h += C(340, 'C+', true); if (E.m === 'spare') h += `<rect x="327" y="${Y - 13}" width="26" height="26" rx="5" fill="var(--soft)"/>`;
  if (gain) h += `<path d="M340 90V126" stroke="var(--red)" stroke-width="2.5"/>`;
  if (lost || gain) h += `<text x="${lost ? 34 : 340}" y="${gain ? 80 : Y + 46}" text-anchor="${lost ? 'start' : 'middle'}" font-size="16" font-weight="700" fill="var(--red)">Unpaired, sticky</text>`;
  $('egf').innerHTML = h; $('egf').setAttribute('aria-label', `Six cysteines in repeat ${E.r}: ${lost ? 'one lost, its partner unpaired' : gain ? 'one extra, unpaired' : 'all paired'}`);
  const k = risk(E.r), n = lost ? 5 : gain ? 7 : 6;
  $('egfV').textContent = `Repeat ${E.r}: ${n} cysteines, ${n % 2 ? 'one left unpaired' : 'all paired'}`;
  const odds = { h: 'In people carrying these variants in the general population, high-risk repeats had about 11 times the odds of stroke of low-risk repeats.', m: 'Medium-risk repeats fall between: more white matter damage than low-risk ones, with stroke odds of 1.8 (95% CI 0.8 to 3.9, so not clearly raised).', l: 'Low-risk is a comparison between repeats, not a promise. Many carriers stay well and disease tends to be late and mild, but strokes still occur.', u: 'Too few variants have been seen here to assign a risk group. That is not the same as low risk.' }[k];
  $('egfT').innerHTML = E.m === 'wt' ? 'Three disulfide bridges hold the repeat in shape: C1 to C3, C2 to C4 and C5 to C6. A normal count does not prove that a variant is harmless.' : E.m === 'spare' ? 'The repeat risk groups do not apply here, because they were built from cysteine-altering variants. Variants that spare cysteine are usually not the cause of CADASIL. A few are well documented exceptions, among them p.Arg61Trp, p.Arg75Pro, p.Asp80Gly and p.Arg213Lys, so check the evidence for the exact variant and consider a skin biopsy.' + cite(['muino']) : `Typical CADASIL mechanism in a ${RN[k]} repeat. ${odds}` + cite(['hack']) + (E.v === 'p.Arg1231Cys' ? ' This exact variant is common in South Asia and was linked to stroke in Pakistan (odds ratio 2.30, 95% CI 1.77 to 3.01), so a low-risk repeat can still matter.' + cite(['rflores']) : '') + ' A new variant still needs its own evidence. One of uncertain significance leaves the diagnosis open.' + cite(['acmg']);
}
drawE();

/* ---------- radius and flow ---------- */
const drawPhys = () => { const r = +$('phR').value, q = (r / 100) ** 4 * 100; $('phRV').textContent = r + '%'; $('phC').setAttribute('r', 90 * r / 100); $('phB').style.width = Math.max(.5, q) + '%'; $('phQ').textContent = `${q < 1 ? 'Under 1' : q < 10 ? q.toFixed(1) : Math.round(q)}% of the original flow`; };
$('phR').oninput = drawPhys; drawPhys();

/* ---------- two-hit model ---------- */
const HW = 40, HH = 24; let ta, tb, timer = null;
const seedHits = () => { const e = () => Float32Array.from({ length: HW * HH }, () => -Math.log(1 - Math.random())); ta = e(); tb = e(); };
function drawHits() {
  const age = +$('hitAge').value, r = +$('hitRate').value, k = age * r * 1.1e-4; $('hitAgeV').textContent = age + ' years'; $('hitRateV').textContent = r + '×';
  let nf = 0, ns = 0; const dark = matchMedia('(prefers-color-scheme:dark)').matches && document.documentElement.dataset.theme !== 'light' || document.documentElement.dataset.theme === 'dark';
  const col = dark ? ['#5b3a63', '#a45f86', '#ff4d6d'] : ['#fff1f4', '#f09fb5', '#9b0b26'];
  for (const [id, fam] of [['hitF', 1], ['hitS', 0]]) { const c = $(id).getContext('2d'), s = 10; c.clearRect(0, 0, 400, 240);
    for (let i = 0; i < HW * HH; i++) { const n = (ta[i] < k) + (fam ? 1 : tb[i] < k); if (n === 2) fam ? nf++ : ns++; c.fillStyle = col[n]; c.fillRect(i % HW * s, (i / HW | 0) * s, s - 1, s - 1); if (n === 2) { c.fillStyle = col[2]; c.fillRect(i % HW * s - 2, (i / HW | 0) * s - 2, s + 3, s + 3); } } }
  $('nF').textContent = nf; $('nS').textContent = ns;
}
const stopHits = () => { clearInterval(timer); timer = null; $('hitGo').textContent = 'Play'; };
$('hitGo').onclick = () => { if (timer) return stopHits(); if (+$('hitAge').value >= 80) $('hitAge').value = 0; $('hitGo').textContent = 'Pause'; timer = setInterval(() => { $('hitAge').value = +$('hitAge').value + 1; drawHits(); if (+$('hitAge').value >= 80) stopHits(); }, 90); };
$('hitNew').onclick = () => { seedHits(); drawHits(); };
$('hitAge').oninput = () => { stopHits(); drawHits(); }; $('hitRate').oninput = drawHits;
seedHits(); $('hitAge').value = 45; drawHits();

/* ---------- compare ---------- */
$('feats').innerHTML = FEATURES.map(([g, fs]) => `<fieldset><legend>${g}</legend><div class="cks">${fs.map(([k, n]) => `<label class="ck" for="f-${k}"><input type="checkbox" id="f-${k}" data-k="${k}">${n}</label>`).join('')}</div></fieldset>`).join('');
const ALL = FEATURES.flatMap(g => g[1]);
const FINDS2 = new Set(FEATURES.slice(0, 2).flatMap(g => g[1].map(f => f[0])));   // imaging and history, not family pattern
function drawRank() {
  const on = ALL.filter(([k]) => $('f-' + k).checked), ks = on.map(f => f[0]), out = $('rank');
  if (!on.length) { out.innerHTML = '<p class="hook">Tick a finding to start.</p>'; return; }
  const w = (f, d) => f[2][d.id] || 0, low = a => a.map(f => f[1]).join('; ');
  const R = DISEASES.map(d => ({ d, s: on.reduce((t, f) => t + w(f, d), 0), yes: on.filter(f => w(f, d) > 0), no: on.filter(f => w(f, d) < 0), nil: on.filter(f => !w(f, d)) })).filter(r => r.yes.length).sort((a, b) => b.s - a.s || a.d.name.localeCompare(b.d.name));
  const [a, b] = R, key = r => r.yes.some(f => w(f, r.d) === 3 && FINDS2.has(f[0])), clear = a && a.yes.length > 1 && key(a) && a.s - (b ? Math.max(0, b.s) : 0) >= 2;
  const why = !a ? 'None of the inherited diseases here explains this. Look at the other causes and the neighbors below.' : clear ? `The ticked findings point to <a href="#${a.d.id}">${a.d.name}</a> over the other inherited diseases here. That is a lead to test, not a diagnosis.` : a.yes.length < 2 ? 'One matching clue is not enough. Add another finding.' : !key(a) ? 'No characteristic imaging or clinical finding is ticked yet.' : 'Two or more diseases explain these findings about equally well.';
  const mim = MIMICS.filter(m => m[1].some(k => ks.includes(k)));
  const card = r => `<div class="rk"><a href="#${r.d.id}">${r.d.name}</a><p>Supports: ${low(r.yes)}</p>${r.no.length ? `<p class="no">Against: ${low(r.no)}</p>` : ''}${r.nil.length ? `<p class="nil">Not scored for this disease: ${low(r.nil)}</p>` : ''}</div>`;
  out.innerHTML = `<p class="hook">${clear ? 'One disease leads' : 'Insufficient information to discriminate'}</p><p>${why}</p>${mim.length ? `<p class="mim"><b>${ks.includes('htn') ? 'Think of common causes first:' : 'Also consider causes outside this list:'}</b> ${mim.map(m => m[0]).join('; ')}.</p>` : ''}${R.map(card).join('')}`;
}
$('feats').onchange = drawRank;
const setF = ks => { ALL.forEach(([k]) => $('f-' + k).checked = ks.includes(k)); drawRank(); };
$('mClear').onclick = () => setF([]);
const EXF = [['term', 'strt', 'pup'], ['tpole', 'lac', 'mig', 'dom'], ['tpole', 'confl', 'alo', 'con'], ['mass', 'ret', 'liv', 'dom'], ['deepich', 'kid', 'cat', 'dom'], ['pop', 'sz', 'dom'], ['doli', 'pain', 'kid', 'mm'], ['term', 'haze', 'hyp']]; let exi = 0;
$('mRand').onclick = () => setF(EXF[++exi % EXF.length]); setF(EXF[1]); exi = 1;
$('tbl').tBodies[0].innerHTML = DISEASES.map(d => `<tr><td data-l="Disease"><a href="#${d.id}">${d.name}</a></td><td data-l="Gene">${d.gene}</td><td data-l="Inheritance">${d.inh}</td><td data-l="First clue">${d.course[0][0]}</td><td data-l="Imaging">${d.finds.slice(0, 2).map(f => f.n).join('; ')}</td></tr>`).join('');
$('near').innerHTML = NEIGHBOURS.map(([n, g, t, r]) => `<div class="near"><b>${n}</b><span>${g}</span><p>${t}${cite(r)}</p></div>`).join('');

/* ---------- cases ---------- */
// a case is done when every question has its right answer, and the score counts first answers
const record = () => window.Neurountangled?.load(Object.entries(S.ans).filter(([, a]) => a.every(x => x.includes(0))).map(([i, a]) => [i, a.filter(x => x[0] === 0).length / a.length])); record();
$('caseList').innerHTML = CASES.map((c, i) => `<button type="button" data-i="${i}">${c.title}</button>`).join('');
$('caseList').onclick = e => { const b = e.target.closest('button'); if (b) location.hash = 'case-' + (+b.dataset.i + 1); };
const order = (c, q, n) => { const r = Scan.rng(c * 97 + q * 13 + 3), a = [...Array(n).keys()]; for (let i = 0; i < 5; i++) r(); for (let i = n - 1; i; i--) { const j = r() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
function drawCaseScan() {
  const c = CASES[S.c], an = S.cs.seq === 'ANGIO'; paint($('cscan'), $('cload'), c.dis, 0, S.cs.s, S.cs.seq, false, false, drawCaseScan);
  $('crefN').textContent = an ? 'Drawn entirely by code.' : 'Simulated lesions on one adult reference MRI.'; $('cframe').classList.toggle('flat', an); $('cframe').dataset.img = an ? 'sim' : 'added'; $('cbar').classList.toggle('off', an); $('cslice').disabled = $('cup').disabled = $('cdown').disabled = an; $('cslice').value = S.cs.s;
  $('ctag').textContent = sTag(S.cs.seq); $('cscan').setAttribute('aria-label', `Scan for this case, ${sTag(S.cs.seq)}${an ? '' : `, slice ${S.cs.s + 1} of ${Scan.N}, ${Scan.where(S.cs.s)}`}`); $('ctagLv').textContent = an ? 'Frontal view' : `${Scan.where(S.cs.s)} ${S.cs.s + 1}/${Scan.N}`;
  segs($('cseq'), SEQS.map(s => [s, sName(s)]), S.cs.seq, v => { S.cs.seq = v; drawCaseScan(); });
  segs($('clev'), Scan.REGIONS.map((r, i) => [i, r[0]]), an ? -1 : regionOf(S.cs.s), v => cSlice(Scan.REGIONS[v][1]), an);
}
const cSlice = v => { S.cs.s = Math.max(0, Math.min(Scan.N - 1, v)); soon(drawCaseScan); };
scroller($('cscan'), () => S.cs.s, cSlice, () => S.cs.seq === 'ANGIO');
$('cslice').oninput = e => cSlice(+e.target.value); $('cup').onclick = () => cSlice(S.cs.s + 1); $('cdown').onclick = () => cSlice(S.cs.s - 1);
function drawQ() {
  const c = CASES[S.c], A = S.ans[S.c] ||= c.q.map(() => []); let h = '', open = true;
  c.q.forEach(([q, ops, why, wrong, refs], i) => {
    if (!open) return; const done = A[i].includes(0), last = A[i][A[i].length - 1];
    h += `<div class="q"><b>${q}</b>${order(S.c, i, ops.length).map(o => `<button type="button" class="op ${A[i].includes(o) ? (o ? 'bad' : 'ok') : ''}" data-q="${i}" data-o="${o}" ${done || A[i].includes(o) ? 'disabled' : ''}>${ops[o]}</button>`).join('')}<p class="why" role="status">${done ? why + cite(refs) : A[i].length ? `Not this one. ${wrong[last - 1]}` : ''}</p></div>`;
    open = done;
  });
  const d = byId(c.d);
  if (open) { h += `<div class="q"><b>${c.name || d.name}</b><p>${c.end || d.pit}${c.end ? '' : cite(d.pr)}</p><p>${c.note}${cite(c.nr)}</p><div class="row"><button type="button" class="pri" id="cNext">Next case</button>${d ? `<button type="button" id="cOpen">Open ${d.name}</button>` : ''}</div></div>`; }
  $('cQ').innerHTML = h;
  if (open) { $('cNext').onclick = () => { location.hash = 'case-' + ((S.c + 1) % CASES.length + 1); scrollTo(0, 0); }; if (d) $('cOpen').onclick = () => location.hash = c.d; }
  $('scD').textContent = CASES.reduce((n, c) => n + c.q.length, 0); $('scN').textContent = Object.values(S.ans).flat().filter(a => a[0] === 0).length;
}
$('cQ').onclick = e => { const b = e.target.closest('.op'); if (!b) return; S.ans[S.c][+b.dataset.q].push(+b.dataset.o); record(); store.set('ans-' + CASE_KEY, S.ans); drawQ(); };
$('scR').onclick = () => { S.ans = {}; store.set('ans-' + CASE_KEY, S.ans); drawQ(); };
function openCase(i) { S.c = i; const c = CASES[i]; S.cs = { seq: c.seq, s: c.s }; $('cT').textContent = c.title; $('cH').textContent = c.hx; $('cAdult').hidden = !c.child; document.querySelectorAll('#caseList button').forEach((b, k) => { b.setAttribute('aria-pressed', k === i); if (k === i) { const p = $('caseList'); p.scrollLeft = Math.max(0, b.offsetLeft - p.offsetLeft - 40); } }); drawCaseScan(); drawQ(); }

/* ---------- sources, routing, state ---------- */
$('refs').innerHTML = Object.keys(REFS).sort((a, b) => REFS[a][0].localeCompare(REFS[b][0])).map(k => `<li>${/^http/.test(REFS[k][2]) ? REFS[k][0] + '. ' : ''}${REFS[k][1].replace(/\.$/, '')}. <a href="${doi(k).replace(/&/g, '&amp;')}" target="_blank" rel="noopener">${/^http/.test(REFS[k][2]) ? new URL(REFS[k][2]).hostname.replace('www.', '') : 'doi:' + REFS[k][2]}</a></li>`).join('');
let cur = null;
function route() {
  const h = location.hash.slice(1), m = /^case-(\d+)$/.exec(h), dis = byId(h);
  const v = dis || !h ? 'explore' : m ? 'cases' : ['explore', 'genetics', 'compare', 'cases', 'sources'].includes(h) ? h : 'explore';
  const moved = v !== cur; cur = S.view = v;
  document.querySelectorAll('.view').forEach(s => s.hidden = s.id !== 'v-' + v);
  document.querySelectorAll('nav a').forEach(a => a.getAttribute('href') === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (v !== 'genetics') stopHits();
  if (dis && dis.id !== S.d) { pickDisease(dis.id); }
  else if (v === 'explore') { drawInfo(); drawScan(); }
  if (v === 'cases') openCase(m ? Math.min(CASES.length, Math.max(1, +m[1])) - 1 : S.c);
  if (moved || dis) scrollTo(0, 0);
}
function start(d) {
  if (d && byId(d.d)) { for (const k of ['d', 'step', 'seq', 's', 'labels', 'c']) if (d[k] !== undefined) S[k] = d[k]; S.step = Math.min(S.step, byId(S.d).steps.length - 1); }
  addEventListener('hashchange', route); route();
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ d: S.d, step: S.step, seq: S.seq, s: S.s, labels: S.labels, c: S.c }));
hot?.ready ? hot.ready(start) : start(hot?.data);
new MutationObserver(drawHits).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}
