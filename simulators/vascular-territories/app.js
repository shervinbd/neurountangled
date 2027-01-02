import { WILLIS, MIDLINE, model, flow, exam, grade, ownSide } from './logic.js?v=20261229use'; import { Volume } from './volume.js?v=20261229use'; import { Brain, VIEWS } from './brain3d.js?v=20261229use'; import { patient, ring, RING } from './figure.js?v=20261229use';
import * as stem from './stem.js?v=20261229use';
import { REAL, TERR, KEY, SHARED, NAME, GROUPS, PRESETS, CASES, LABELS, REFS, full, spot } from './facts.js?v=20261229use';
import { DEBRIEFS } from './debriefs.js?v=20261229use';
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), press = (root, attr, v) => root.querySelectorAll(`[data-${attr}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset[attr] === String(v)));
const ml = v => v < .05 ? '0' : v < 10 ? v.toFixed(1) : String(Math.round(v)), low1 = s => s[0].toLowerCase() + s.slice(1);
let T, FN, SIZE; const vol = new Volume(), brain = new Brain($('#brain'));
const S = { page: 'block', clots: [], sel: 0, add: false, willis: { ...WILLIS }, low: false, perch: false, lang: 'L', preset: -1, auto: true, seq: 'DWI', at: [-30, -10, 24], plane: 2, terr: '', F: null };
const Q = { i: 0, order: [], guess: null, done: false, dwi: false, hint: false, right: 0, seen: 0, F: null };

// --- computing
const run = (clots, o) => flow(T, { clots, willis: o.willis, percheron: o.perch });
const mk = (id, side, f, long) => { const b = T.find(id, side) || T.find(id); return { b: b.i, k: Math.round(f * (b.len - 1)), long: !!long }; };
const frac = c => c.k / (T.B[c.b].len - 1), say = c => { const b = T.B[c.b]; return `${full(b)}, ${spot(b, frac(c))}`; }, short = c => full(T.B[c.b]);
let NC = []; const tint = q => { const c = NC[q]; return !c || c.id === 'ica' || (S.page === 'territories' && S.terr && c.k !== S.terr) ? null : c.c; };

function update({ anim = false, aim = false } = {}) {
  if (S.page === 'quiz') return quiz();
  const c = S.clots; S.F = run(c, S); const F = S.F, size = vol.infarct(F, S.low), X = exam(T, FN, F, S.low, S.lang);
  if (S.auto && S.page === 'block') { let n = 0; for (let i = 0; i < brain.vn.length; i += 3) { const q = brain.vn[i]; if (q && (F.dead[q - 1] || (S.low && brain.vb[i] && F.col[q - 1]))) n++; } brain.mode = size > .05 && n < 260 ? 'glass' : 'surface'; brain.inner = brain.mode === 'glass' ? '' : brain.inner; press($('#modes'), 'm', brain.mode); $('#cutbar').hidden = true; }
  if (aim && c.length) face(T.B[c[S.sel]?.b ?? c[0].b]);
  if (S.page === 'block' && size > .05) { const w = vol.worst(); S.at = w; }
  brain.show({ F, low: S.low, willis: S.willis, tint: S.page === 'territories' || S.seq === 'T1' ? tint : null, hide: S.page === 'territories', clotsAt: S.page === 'territories' ? [] : c.map(x => ({ ...x, t: short(x) })), anim }); brain.mark(-1);
  if (S.page === 'block') { report(size, X); inside('#stem', F); real(c.length ? T.B[c[S.sel]?.b ?? c[0].b].id : ''); } picker(); links(); slices();
}
function face(b) { const k = KEY[b.id], s = b.side === 'M' ? 'L' : b.side; if (brain.mode === 'cut') return; if (brain.mode === 'glass') { brain.view = ''; brain.inner = ''; brain.r = 312; brain.wear(); brain.go((s === 'L' ? -1 : 1) * (Math.PI / 2 + .45), 1.4); } else brain.look(k === 'aca' || k === 'pca' ? 'inner' : ['sca', 'aic', 'pic', 'pon', 'med'].includes(k) ? 'below' : s === 'L' ? 'left' : 'right', s); views(); }
const views = () => press($('#views'), 'v', brain.view);

// --- brainstem sections, and a real scan to compare with
function inside(q, F) { const el = $(q); if (F && !stem.html(F)) { el.innerHTML = ''; if (!el.wait) el.wait = stem.load(T, FN).then(() => { if (el.F) el.innerHTML = stem.html(el.F); }, () => {}); } else el.innerHTML = F ? stem.html(F) : ''; el.F = F; }
function real(id, k) {
  const r = REAL.find(r => k ? r.k === k : id && r.ids.split(' ').includes(id)), el = $('#real'); el.hidden = !r; if (!r) return; const F = run(r.a.split(' ').map(a => ({ b: T.find(a, r.s).i, k: 0 })), { willis: WILLIS }); let n = 0; for (let i = 0; i < T.n; i++) if (F.dead[i] && (!r.of || T.B[T.own[i]].g === r.of)) n += SIZE[i]; const src = `real/${r.id}.webp`;
  if (el.dataset.id !== String(r.id)) { el.dataset.id = r.id; $('#rimg').removeAttribute('src'); fetch(src).then(x => x.ok ? x.blob() : Promise.reject()).then(x => { const f = new FileReader(); f.onload = () => { if (el.dataset.id === String(r.id)) $('#rimg').src = f.result; }; f.readAsDataURL(x); }).catch(() => { el.hidden = true; }); }
  $('#rimg').alt = `Real diffusion MRI, three slices. ${r.o}`; $('#rtxt').innerHTML = `<dl class="four"><dt>Observed</dt><dd>${esc(r.o)}</dd><dt>Likely vascular territory</dt><dd>${esc(r.t)}</dd><dt>Possible occlusion site</dt><dd>${esc(r.p)}</dd><dt>Angiographic confirmation</dt><dd>Not available</dd></dl><p>The infarct is <b>${ml(r.ml)} ml</b>. The whole territory in the model (${esc(r.v)}) is about <b>${ml(n * vol.sp ** 3 / 1000)} ml</b>. This difference does not mean that the model is wrong. Collaterals, an artery that reopens, treatment and each person's vessels all change how much brain is lost.</p><p class="small">${esc(r.who[0].toUpperCase() + r.who.slice(1))}, NIHSS ${r.nih}. DWI shows the injured tissue, not the blocked artery. The territory is judged from the place and shape of the infarct, and the occlusion site is a hypothesis.</p>`;
}

// --- result panel
function report(size, X) {
  const c = S.clots, F = S.F, P = PRESETS[S.preset]; $('#clots').innerHTML = c.length > 1 ? c.map((x, i) => `<button type="button" data-x="${i}" aria-label="Remove the clot in the ${esc(low1(short(x)))}">${esc(short(x))} ×</button>`).join('') : '';
  const none = c.length && size < .05; let h = !c.length ? '<h2>Nothing is blocked</h2><p>Tap an artery on the brain, or choose one above.</p>' : `<h2>${esc(c.length > 1 ? `${c.length} clots` : say(c[0]))}</h2><p class="ml">${ml(size)} <small>ml of brain at risk</small></p>${none ? '' : '<p class="small">An estimate from the atlas: the whole territory without flow. The real infarct can be smaller, or absent.</p>'}`;
  if (none) { const b = T.B[c[0].b]; h += `<p>${F.col.some(x => x) ? 'In this model, blood still reaches the territory through the circle of Willis.' : b.id === 'va' ? 'In this model, the other vertebral artery fills the basilar.' : b.id === 'aco' || b.id === 'pco' ? 'This link was not carrying useful flow.' : 'No territory loses its flow at this point.'}${b.id === 'ica' ? ' A real patient can still have a stroke, because clots travel onward or the crossing flow is too weak.' : ''}</p>`; }
  if (P?.s) h += `<p class="lesson">${esc(P.s)}</p>`; $('#res').innerHTML = h; patient($('#fig'), X.body);
  $('#signs').innerHTML = X.list.length ? `<h3>Signs to expect, and why</h3><p class="small">If the whole territory is lost. A real patient may have only some of them.</p><ul class="signs">${X.list.map(x => `<li><button type="button" data-n="${x.n}" aria-pressed="false"><b>${esc(x.t)}</b><span>${esc(x.w)}${x.n >= 0 ? '. Fed by the ' + esc(low1(full(T.B[T.own[x.n]]))) : ''}</span></button></li>`).join('')}</ul><p class="small" style="margin-top:8px">Tap a sign to see the place on the brain.</p>` : size > .05 ? '<h3>No sign at the bedside in this model</h3><p>A small infarct here can pass unnoticed. Any sudden deficit still needs urgent assessment.</p>' : ''; $('#clear').disabled = !c.length;
}
$('#signs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const on = b.getAttribute('aria-pressed') === 'true'; document.querySelectorAll('#signs button').forEach(x => x.setAttribute('aria-pressed', x === b && !on)); brain.mark(on ? -1 : +b.dataset.n); if (!on && b.dataset.n >= 0) { const p = brain.pin.position; S.at = [p.x, -p.z, p.y]; slices(); } });
$('#clots').addEventListener('click', e => { const i = e.target.closest('button')?.dataset.x; if (i == null) return; S.clots.splice(+i, 1); S.sel = 0; S.preset = -1; marks(); update(); });

// --- choosing an artery
const cur = () => S.page === 'quiz' ? Q.guess : S.clots[S.sel];
function picker() { const c = cur(), sel = $('#art'), sd = $('#side'); if (!c) { sel.value = ''; $('#pos').disabled = true; $('#posw').textContent = ''; return; } const b = T.B[c.b]; sel.value = b.id; $('#pos').disabled = false; if (document.activeElement !== $('#pos')) $('#pos').value = frac(c) * 100; $('#posw').textContent = spot(b, frac(c)); $('#pos').setAttribute('aria-valuetext', spot(b, frac(c))); press(sd, 's', b.side); sd.hidden = b.side === 'M'; S.side = b.side === 'M' ? S.side : b.side; }
function place(b, k, o = {}) {
  const c = { b: b.i, k, long: $('#long').checked }; if (S.page === 'quiz') { if (Q.done) return; Q.guess = c; return quiz(); } if (S.page === 'territories') { S.trunk = SHARED[b.id] ? b.id : ''; S.terr = S.trunk ? '' : KEY[b.id]; return terr(); }
  if (S.add) { S.clots.push(c); S.sel = S.clots.length - 1; S.add = false; $('#add').setAttribute('aria-pressed', false); $('#add').textContent = 'Add another clot'; } else { S.clots[S.clots.length ? S.sel : 0] = c; if (!o.keep && S.clots.length > 1) { S.clots = [c]; S.sel = 0; } } S.preset = -1; marks(); update({ anim: !o.live, aim: o.aim });
}
$('#art').addEventListener('change', e => { const b = T.find(e.target.value, S.side || 'L') || T.find(e.target.value); if (b) place(b, 0, { aim: true, keep: true }); });
$('#side').addEventListener('click', e => { const s = e.target.dataset.s; if (!s) return; S.side = s; const c = cur(); if (c) { const b = T.find(T.B[c.b].id, s); if (b) place(b, Math.round(frac(c) * (b.len - 1)), { aim: true, keep: true }); } else press($('#side'), 's', s); });
$('#pos').addEventListener('input', e => { const c = cur(); if (!c) return; const b = T.B[c.b]; place(b, Math.round(e.target.value / 100 * (b.len - 1)), { live: true, keep: true }); });
$('#add').addEventListener('click', () => { S.add = !S.add; $('#add').setAttribute('aria-pressed', S.add); $('#add').textContent = S.add ? 'Now tap or choose the next artery' : 'Add a second clot'; });
$('#clear').addEventListener('click', () => { S.clots = []; S.sel = 0; S.preset = -1; S.add = false; $('#add').setAttribute('aria-pressed', false); $('#add').textContent = 'Add a second clot'; marks(); update(); });

// --- circle of Willis and other settings
const OPTS = k => k.startsWith('pco') ? [[0, 'Too small'], [1, 'Wide']] : [[0, 'Missing'], [1, 'Open']];
function links() { const d = {}, F = S.F, st = (id, s, f = .5) => { const b = T.find(id, s); return F.dead[T.at(b, Math.round(f * (b.len - 1)))]; }; for (const s of ['L', 'R']) for (const [k, id, f] of [['ica', 'ica', .97], ['m1', 'm1', 1], ['a2', 'a2', .6], ['p2', 'p2', .6], ['a1', 'a1', .5], ['p1', 'p1', .5], ['pco', 'pco', .5], ['va', 'va', .9]]) d[k + s] = st(id, s, f); d.ba = st('ba', 'M', .5); d.aco = st('aco', 'M'); $('#ring').innerHTML = ring(S.willis, d); for (const [k] of RING) press($(`#lk-${k}`), 'v', S.willis[k]); $('#low').checked = S.low; $('#perch').checked = S.perch; }
$('#links').innerHTML = RING.map(([k, n]) => `<div class="lk"><span id="ln-${k}">${n}</span><div class="seg" role="group" aria-labelledby="ln-${k}" id="lk-${k}">${OPTS(k).map(([v, t]) => `<button type="button" data-k="${k}" data-v="${v}">${t}</button>`).join('')}</div></div>`).join('');
const setW = (k, v) => { S.willis[k] = v; if (k.startsWith('p1') && !v) S.willis['pco' + k[2]] = 1; if (k.startsWith('pco') && !v && !S.willis['p1' + k[3]]) S.willis['p1' + k[3]] = 1; if (k === 'aco' && !v) { S.willis.a1L = S.willis.a1R = 1; } if (k === 'a1L' && !v) S.willis.aco = S.willis.a1R = 1; if (k === 'a1R' && !v) S.willis.aco = S.willis.a1L = 1; S.preset = -1; marks(); update({ anim: true }); }; // nobody can live without either source
$('#links').addEventListener('click', e => { const d = e.target.dataset; if (d.k) setW(d.k, +d.v); }); $('#ring').addEventListener('click', e => { const k = e.target.closest('[data-w]')?.dataset.w; if (k) setW(k, S.willis[k] ? 0 : 1); });
$('#long').addEventListener('change', e => { S.clots.forEach(c => c.long = e.target.checked); S.preset = -1; marks(); update({ anim: true }); }); $('#low').addEventListener('change', e => { S.low = e.target.checked; S.preset = -1; marks(); update({ anim: true }); }); $('#perch').addEventListener('change', e => { S.perch = e.target.checked; S.preset = -1; marks(); update({ anim: true }); });
$('#lang').addEventListener('change', e => { S.lang = e.target.checked ? 'R' : 'L'; update(); });
$('#presets').innerHTML = PRESETS.map((p, i) => `<button type="button" data-i="${i}" aria-pressed="false"><b>${esc(p.t)}</b></button>`).join(''); const marks = () => press($('#presets'), 'i', S.preset);
function preset(i, jump) { const p = PRESETS[i]; S.clots = p.c.map(a => mk(...a)); S.sel = 0; S.willis = { ...WILLIS, ...p.w }; S.low = !!p.low; S.perch = !!p.perch; S.lang = 'L'; $('#lang').checked = false; $('#long').checked = !!p.c[0][3]; S.preset = i; S.add = false; S.auto = true; marks(); update({ anim: true, aim: true }); if (jump && $('#brain').getBoundingClientRect().bottom < 200) $('#brain').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
$('#presets').addEventListener('click', e => { const i = e.target.closest('button')?.dataset.i; if (i != null) preset(+i, true); });

// --- 3D controls
$('#views').innerHTML = Object.entries(VIEWS).map(([k, v]) => `<button type="button" data-v="${k}" aria-pressed="false">${v[0]}</button>`).join('');
$('#views').addEventListener('click', e => { const k = e.target.dataset.v; if (!k) return; const s = brain.view === 'inner' && k === 'inner' ? (brain.inner === 'L' ? 'R' : 'L') : S.side === 'R' ? 'R' : 'L'; brain.look(k, s); views(); press($('#modes'), 'm', brain.mode); $('#cutbar').hidden = brain.mode !== 'cut'; });
$('#modes').addEventListener('click', e => { const m = e.target.dataset.m; if (!m) return; S.auto = false; if (m === 'cut') { brain.cut = { d: S.plane, mm: S.at[S.plane] }; } brain.setMode(m); press($('#modes'), 'm', m); $('#cutbar').hidden = m !== 'cut'; if (m === 'cut') slices(); views(); });
$('#zin').addEventListener('click', () => brain.zoom(.82)); $('#zout').addEventListener('click', () => brain.zoom(1.22)); $('#reset').addEventListener('click', () => { brain.look(S.page === 'quiz' ? 'front' : S.side === 'R' ? 'right' : 'left', S.side || 'L'); S.auto = false; press($('#modes'), 'm', brain.mode); $('#cutbar').hidden = brain.mode !== 'cut'; views(); });
const contrast = on => { brain.hc = on; $('#hc').setAttribute('aria-pressed', on); if (brain.ok) { brain.paintBase(); brain.paint(); brain.draw(); } }; $('#hc').addEventListener('click', () => contrast(!brain.hc)); contrast(matchMedia('(prefers-contrast:more)').matches);
$('#names').addEventListener('click', e => { brain.names = !brain.names; e.target.setAttribute('aria-pressed', brain.names); brain.draw(); });
$('#planes').addEventListener('click', e => { const d = e.target.dataset.d; if (d == null) return; S.plane = +d; slices(); }); $('#depth').addEventListener('input', e => { S.at[S.plane] = +e.target.value; slices(); });
brain.onpick = (b, k) => place(b, k, { keep: S.add }); brain.onname = full; brain.onsheet = (cv, d, mm) => vol.slice(cv, d, mm, S.seq, sheetTint(), true);
const sheetTint = () => S.page === 'quiz' ? null : tint;

// --- MRI
const PL = [[2, 'Axial', 'R', 'L'], [1, 'Coronal', 'R', 'L'], [0, 'Sagittal', 'Front', 'Back']];
$('#mri').innerHTML = PL.map(([d, n, a, b]) => `<figure><div class="scr" data-img="sim" data-d="${d}"><canvas id="cv${d}" width="${d ? 232 : 274}" height="${d === 2 ? 274 : 194}" role="img" aria-label="${n} MRI slice"></canvas><b>${a}</b><b>${b}</b><em>Simulated DWI</em><i class="h"></i><i class="v"></i></div><label for="sl${d}">${n}<input type="range" id="sl${d}" data-d="${d}" step="0.75"></label></figure>`).join('');
let sf = 0; function slices() { if (sf) return; sf = requestAnimationFrame(() => { sf = 0; paintSlices(); }); }
function paintSlices() {
  const M = vol.m; if (!M) return; const need = S.seq === 'DWI' ? 'flair' : 't1'; if (!vol.scan[need]) { vol.read(need).then(slices, () => { $('#here').textContent = 'The MRI could not be loaded. The 3D brain still works.'; }); return; }
  $('#mri').classList.toggle('t1', S.seq !== 'DWI'); $('#cutsim').hidden = S.seq !== 'DWI' || (S.page === 'quiz' && !Q.dwi && !Q.done);
  for (const d of [0, 1, 2]) { const s = $('#sl' + d); s.min = M.org[d] + 8; s.max = M.org[d] + (M.dim[d] - 8) * M.sp; if (document.activeElement !== s) s.value = S.at[d]; if (!$('#mri-sec').hidden) vol.slice($('#cv' + d), d, S.at[d], S.seq, sheetTint()); const b = $('#cv' + d).parentElement, [u, v] = [[1, 2], [0, 2], [0, 1]][d], f = i => 1 - (S.at[i] - M.org[i]) / (M.dim[i] * M.sp); b.querySelector('.v').style.left = f(u) * 100 + '%'; b.querySelector('.h').style.top = f(v) * 100 + '%'; }
  if (brain.mode === 'cut') { const s = $('#depth'), d = S.plane; s.min = $('#sl' + d).min; s.max = $('#sl' + d).max; if (document.activeElement !== s) s.value = S.at[d]; press($('#planes'), 'd', d); brain.setCut(d, S.at[d]); }
}
$('#mri').addEventListener('input', e => { const d = e.target.dataset.d; if (d == null) return; S.at[d] = +e.target.value; S.plane = +d; slices(); });
$('#mri').addEventListener('click', e => { const s = e.target.closest('.scr'); if (!s) return; const d = +s.dataset.d, M = vol.m, r = s.getBoundingClientRect(), [u, v] = [[1, 2], [0, 2], [0, 1]][d], g = (i, f) => M.org[i] + (1 - f) * M.dim[i] * M.sp; S.at[u] = g(u, (e.clientX - r.left) / r.width); S.at[v] = g(v, (e.clientY - r.top) / r.height); slices(); if (S.page === 'quiz') return; const i = vol.at(...S.at), q = i >= 0 && vol.tis[i] ? vol.node[i] : 0; $('#here').innerHTML = q ? `<span>This point is fed by the <b>${esc(low1(full(T.B[T.own[q - 1]])))}</b>${SHARED[T.B[T.own[q - 1]].id] ? '' : ` (${esc(TERR[KEY[T.B[T.own[q - 1]].id]].n)})`}.</span><button type="button" class="btn" data-q="${q - 1}">Block it</button>` : 'No brain tissue at this point.'; });
$('#here').addEventListener('click', e => { const q = e.target.dataset.q; if (q == null) return; const b = T.B[T.own[q]]; if (S.page !== 'block') { location.hash = 'block'; route(); } place(b, 0, { aim: true, keep: true }); });
$('#seq').addEventListener('click', e => { const q = e.target.dataset.q; if (!q) return; S.seq = q; press($('#seq'), 'q', q); if (S.page === 'quiz') return slices(); brain.tint = S.page === 'territories' || q === 'T1' ? tint : null; brain.paintBase(); brain.paint(); brain.draw(); slices(); });

// --- territories
let TV = {}; function terr() {
  $('#terr').innerHTML = `<button type="button" data-t="" aria-pressed="${!S.terr}"><i style="--c:linear-gradient(90deg,#3aa068,#e8a430,#4286cc)"></i>All territories</button>` + Object.entries(TERR).map(([k, t]) => `<button type="button" data-t="${k}" aria-pressed="${S.terr === k}"><i style="--c:rgb(${t.c})"></i>${esc(t.n)}</button>`).join('');
  const t = TERR[S.terr]; $('#tcard').innerHTML = t ? `<h2>${esc(t.n)}</h2><p>About ${ml(TV[S.terr])} ml on each side in this brain, estimated from the atlas.</p><p><b>Feeds</b>${esc(t.f)}</p><p><b>When blocked</b>${esc(t.d)}</p><p><b>Easy to miss</b>${esc(t.m)}</p><div class="acts"><button type="button" class="btn main" id="tblock">Block it on the left</button></div>` : S.trunk ? `<h2>${esc(full({ id: S.trunk, side: 'M' }))}</h2><p>${esc(SHARED[S.trunk])}</p>` : '<p>Choose a color to see one territory alone, on the brain and on MRI. Tap an artery to find its territory.</p>';
  if (t) { const k = S.terr, deep = ['heu', 'lsa', 'ach', 'tha', 'pon', 'med'].includes(k); if (S.auto) { brain.mode = 'surface'; press($('#modes'), 'm', 'surface'); } let c = 0, P = [0, 0, 0]; for (let i = 0; i < vol.n; i++) { const q = vol.node[i]; if (q && vol.tis[i] && NC[q - 1].k === k && NC[q - 1].s <= 0) { c++; P[0] += i % vol.nx; P[1] += (i / vol.nx | 0) % vol.ny; P[2] += i / vol.nx / vol.ny | 0; } } S.at = P.map((s, i) => vol.o[i] + s / c * vol.sp); if (deep && S.auto) { S.plane = 2; brain.cut = { d: 2, mm: S.at[2] }; brain.setMode('cut'); press($('#modes'), 'm', 'cut'); $('#cutbar').hidden = false; views(); } else if (S.auto) { $('#cutbar').hidden = true; face({ id: t.ids.split(' ')[0], side: 'L' }); } }
  update(); real('', S.terr);
}
$('#terr').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.trunk = ''; S.terr = b.dataset.t; S.auto = true; terr(); }); $('#tcard').addEventListener('click', e => { if (e.target.id !== 'tblock') return; const id = TERR[S.terr].ids.split(' ')[0], at = { aca: 'a2', mcs: 'sup', tha: 'prf', pon: 'pp3', med: 'lme1', pca: 'p2' }[S.terr] || id; location.hash = 'block'; route(); S.auto = true; place(T.find(at, 'L'), at === 'p2' ? 8 : 1, { aim: true, keep: true }); });

// --- quiz
const caseOf = () => CASES[Q.order[Q.i]], optsOf = c => ({ willis: { ...WILLIS, ...c.w }, perch: !!c.perch });
function next(first) { if (!first) Q.i = (Q.i + 1) % CASES.length; window.Neurountangled?.start?.(Q.order[Q.i]); Object.assign(Q, { guess: null, done: false, dwi: false, hint: false }); S.auto = true; brain.mode = 'surface'; brain.inner = ''; press($('#modes'), 'm', 'surface'); $('#cutbar').hidden = true; brain.look('front'); views(); quiz(); }
// The one thing to take away from this try: a sign the clot would not cause, a sign it would add, or help that was used
function debrief(c, r, signs, ml) {
  const i = Q.order[Q.i], d = DEBRIEFS[i], q = t => `“${t.split(':')[0]}”`, main = d.key == null ? null : signs[d.key].t, lost = r.missed.includes(main) ? main : r.missed[0];
  const missed = r.right ? Q.hint || Q.dwi ? `Nothing, but you used ${Q.hint && Q.dwi ? 'the hint and the scan' : Q.hint ? 'the hint' : 'the scan'}. Try the next patient from the signs alone.` : 'Nothing. Your clot explains every sign.'
    : r.side === false ? 'The side. Check first which side of the body is affected, and whether the signs cross.'
    : ml < .05 ? 'The other arteries. In this person they still feed the brain beyond your clot, so it would cause no signs.'
    : lost ? `${lost === main ? 'The sign that matters most here' : 'One sign on the list'}: ${q(lost)}. Your clot would not cause it.`
    : `A sign that is absent. Your clot would also cause ${q(r.extra[0])}, and this patient does not have it.`;
  return window.Neurountangled?.debrief?.({ id: String(i), most: d.most, missed, other: c.x, skills: { [d.skill]: r.right }, to: d.to });
}
function quiz() {
  const c = caseOf(), o = optsOf(c), t = mk(...c.c), F = Q.F = run([t], o), size = vol.infarct(F, false), X = exam(T, FN, F, false); if (Q.dwi || Q.done) { if (!Q.shown) { S.at = vol.worst(); Q.shown = true; } } else Q.shown = false;
  $('#qtop').innerHTML = `<h2>Patient ${Q.i + 1} of ${CASES.length}</h2><p>${c.c[3] ? `The clot is long, about 2 cm. ${c.w ? 'This person has wide posterior communicating arteries on both sides. ' : ''}` : c.perch ? 'In this person one trunk feeds both inner thalami. ' : c.w ? 'This person has wide posterior communicating arteries on both sides. ' : ''}Tap the artery that explains all the signs, at the right point. More than one artery can be right if the signs are the same.</p>${Q.seen ? `<p class="small">${Q.right} of ${Q.seen} found so far</p>` : ''}`;
  patient($('#qfig'), X.body); $('#qsigns').innerHTML = `<ul class="signs plain">${X.list.map(x => `<li>${esc(x.t)}</li>`).join('')}</ul>`;
  $('#qact').innerHTML = Q.done ? '' : `<div class="acts"><button type="button" class="btn main" data-a="check" ${Q.guess ? '' : 'disabled'}>Check my clot</button><button type="button" class="btn" data-a="dwi" ${Q.dwi ? 'disabled' : ''}>Show the simulated DWI</button><button type="button" class="btn" data-a="hint" ${Q.hint ? 'disabled' : ''}>Hint</button></div>${Q.hint ? `<p class="lesson">${esc(c.h)}</p>` : ''}<p>${Q.guess ? 'Your clot: ' + esc(low1(say(Q.guess))) : 'No clot placed yet.'}</p>`;
  let out = ''; if (Q.done) {
    const mine = { ...Q.guess, long: t.long }, G = run([mine], o), gs = vol.infarct(G, false), Y = exam(T, FN, G, false), r = grade(T, { c: t, F, signs: X.list.map(x => x.t) }, { c: mine, F: G, signs: Y.list.map(x => x.t) }, SIZE); vol.infarct(F, false); if (!Q.counted) { Q.counted = true; Q.seen++; if (r.right) Q.right++; window.Neurountangled?.done(Q.order[Q.i], r.right ? 1 : 0); }
    const near = !r.right && r.side !== false && r.missed.length < X.list.length, ul = (h, a) => a.length ? `<div><b>${h}</b><ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '', ok = v => v ? '<span class="yes">Same</span>' : '<span class="no">Different</span>';
    out = `<p class="${r.right ? 'yes' : 'no'}">${r.right ? r.overlap > .5 ? 'Yes, that explains every sign.' : 'Yes, that clot gives the same signs. Only the scan tells them apart.' : r.artery && r.side !== false ? 'Right artery, wrong point.' : r.side === false ? 'Wrong side of the brain.' : near ? 'Close, but it does not fit all the signs.' : 'No, that clot does something else.'}</p><p>The clot in this case was in the <b>${esc(low1(say(t)))}</b>, with about ${ml(size)} ml at risk in the atlas.</p>
      <dl class="cmp"><dt>Side</dt><dd>${r.side == null ? 'Midline artery' : ok(r.side)}</dd><dt>Artery</dt><dd>${ok(r.artery)}</dd>${r.artery ? `<dt>Place on the artery</dt><dd>${ok(spot(T.B[t.b], frac(t)) === spot(T.B[mine.b], frac(mine)))}</dd>` : ''}<dt>Signs</dt><dd>${ok(r.right)} <span class="small">This decides the score</span></dd><dt>Overlap of the two territories</dt><dd>${Math.round(r.overlap * 100)}% <span class="small">Not used for the score</span></dd></dl>
      ${r.right ? '' : `<div class="diff">${gs < .05 ? '<p>Your clot leaves no territory without flow in this person.</p>' : ul('Your clot would not explain', r.missed) + ul('Your clot would add', r.extra)}</div>`}
      <div id="qdeb"><p class="lesson"><b>Look-alike.</b> ${esc(c.x)}</p></div><ul class="signs">${X.list.map(x => `<li><button type="button" data-n="${x.n}" aria-pressed="false"><b>${esc(x.t)}</b><span>${esc(x.w)}</span></button></li>`).join('')}</ul><div class="acts"><button type="button" class="btn main" data-a="next">Next case</button></div>`; $('#qsigns').innerHTML = ''; Q.deb = debrief(c, r, X.list, gs); }
  $('#qout').innerHTML = out; if (Q.done && Q.deb) $('#qdeb').replaceChildren(Q.deb); inside('#qstem', Q.done ? F : null); real(Q.done ? T.B[t.b].id : ''); $('#mri-sec').hidden = !(Q.dwi || Q.done); $('#here').hidden = true; const cl = []; if (Q.guess) cl.push({ ...Q.guess, guess: 1, t: Q.done ? 'Your clot' : short(Q.guess) }); if (Q.done) cl.push({ ...t, t: short(t) });
  if (Q.done && S.auto && !Q.aimed) { Q.aimed = true; let n = 0; for (let i = 0; i < brain.vn.length; i += 3) if (brain.vn[i] && F.dead[brain.vn[i] - 1]) n++; brain.mode = n < 260 ? 'glass' : 'surface'; press($('#modes'), 'm', brain.mode); face(T.B[t.b]); } if (!Q.done) Q.aimed = Q.counted = false;
  brain.show({ F, low: false, willis: o.willis, tint: null, hide: !Q.done, clotsAt: cl, anim: Q.done && Q.fresh }); Q.fresh = false; brain.mark(-1); picker(); slices();
}
$('#p-quiz').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.n != null) { document.querySelectorAll('#qout [data-n]').forEach(x => x.setAttribute('aria-pressed', x === b)); return brain.mark(+b.dataset.n); } const a = b.dataset.a; if (a === 'check') { Q.done = Q.fresh = true; quiz(); } else if (a === 'dwi') { Q.dwi = true; S.seq = 'DWI'; press($('#seq'), 'q', 'DWI'); quiz(); } else if (a === 'hint') { Q.hint = true; quiz(); } else if (a === 'next') { next(); $('#brain').scrollIntoView({ block: 'nearest' }); } });

// --- without 3D: the menu, the signs and the MRI slices still work
function flat(wait) {
  wait.textContent = 'This browser cannot show the brain in 3D. Choose an artery from the menu. The signs and the MRI slices still work.'; $('#brain').classList.add('no3d'); $('#key3d').hidden = true; $('#brain canvas')?.remove(); document.body.classList.add('no3d');
  for (const k of ['show', 'wear', 'go', 'zoom', 'draw', 'paint', 'paintBase', 'setMode', 'setCut', 'look', 'setNames', 'label', 'size']) brain[k] = () => {};
  Object.assign(brain, { vol, T, vn: [], vb: [], pin: { position: { x: 0, y: 0, z: 0 } }, mark(n) { const p = n >= 0 && brain.spot(n); if (p) brain.pin.position = p; } });
}

// --- pages
const INTRO = { block: 'Tap any artery to block it. The brain that loses its flow turns violet, and the signs to expect appear beside it.', territories: 'Thirteen territories, each with the arteries that feed it. The approximate limits come from an atlas of 1,298 patients with stroke.', quiz: 'Read the signs, then place the clot that causes them.' };
function route() {
  const p = { territories: 'territories', quiz: 'quiz' }[location.hash.slice(1)] || 'block'; S.page = p; document.querySelectorAll('nav a').forEach(a => { if (a.hash === '#' + p) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); $('#intro').textContent = INTRO[p]; for (const k of ['block', 'territories', 'quiz']) $('#p-' + k).hidden = k !== p; $('#pick').hidden = p === 'territories'; if (p === 'quiz') $('#qact').before($('#pick')); else $('#p-block').before($('#pick')); $('#more').hidden = p !== 'block'; $('#mri-sec').hidden = false; $('#here').hidden = false; $('#key3d').hidden = p === 'territories'; $('#here').textContent = 'Tap a slice to see which artery feeds that point.'; $('#seq').hidden = p !== 'block'; if (!T) return;
  S.auto = true; S.seq = p === 'territories' ? 'T1' : 'DWI'; press($('#seq'), 'q', S.seq); brain.inner = ''; if (p !== 'quiz') brain.mode = 'surface'; $('#cutbar').hidden = true; press($('#modes'), 'm', 'surface'); if (p === 'territories') { S.at = [-26, -12, 22]; brain.look('left'); views(); terr(); } else if (p === 'quiz') next(true); else update({ aim: true });
}
addEventListener('hashchange', route);
$('#refs').innerHTML = REFS.map(([t, d, n, u]) => `<li>${esc(t)} <a href="https://doi.org/${encodeURI(d)}">doi:${esc(d)}</a>${n ? `. Used for ${n.startsWith('the terr') ? '' : 'the default circle of Willis: '}${esc(n)}.` : u ? `. Used for ${esc(u)}.` : ''}</li>`).join('');
(async () => {
  const wait = $('#wait'), get = async (u, f) => { const r = await fetch(u); if (!r.ok) throw Error(u + ' ' + r.status); const n = +r.headers.get('content-length') || 0; if (!r.body || !n) return r.json(); const rd = r.body.getReader(), P = []; let c = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; P.push(value); c += value.length; f(Math.min(1, c / n)); } return JSON.parse(await new Blob(P).text()); };
  try {
    const pr = [0, 0], tell = i => v => { pr[i] = v; wait.textContent = `Loading the brain and its arteries, ${Math.round(pr[0] * 20 + pr[1] * 80)}%`; }, [a, b] = await Promise.all([get('mri/tree.json', tell(0)), get('mri/brain.json', tell(1))]), R = Object.fromEntries(a.map(r => [r.k, r.d])); T = model(R.tree); FN = R.fn; await vol.load(R.vol);
    MIDLINE.forEach(k => ownSide(T, FN[k]));
    NC = Array.from(T.own, i => { const b = T.B[i], k = KEY[b.id]; return { k, id: b.id, c: TERR[k].c, s: b.s }; }); SIZE = new Float64Array(T.n); for (let i = 0; i < vol.n; i++) if (vol.tis[i] && vol.node[i]) { SIZE[vol.node[i] - 1]++; const k = NC[vol.node[i] - 1].k; TV[k] = (TV[k] || 0) + vol.sp ** 3 / 2000; }
    $('#art').innerHTML = '<option value="" disabled>Choose an artery</option>' + GROUPS.map(([g, ids]) => `<optgroup label="${g}">${ids.split(' ').map(i => `<option value="${i}">${esc(NAME[i][0].toUpperCase() + NAME[i].slice(1))}</option>`).join('')}</optgroup>`).join('');
    Q.order = CASES.map((_, i) => i); let s = (window.roundsSeed ?? Date.now()) % 9973; for (let i = Q.order.length - 1; i > 0; i--) { s = (s * 7919 + 13) % 104729; const j = s % (i + 1); [Q.order[i], Q.order[j]] = [Q.order[j], Q.order[i]]; }
    try { await brain.load(b[0], vol, T); brain.setNames(LABELS.flatMap(([id, f, t, far]) => T.B.filter(x => x.id === id).map(x => ({ b: x, f, t, far })))); wait.remove(); } catch (e) { console.warn(e); flat(wait); } window.sim = { patient: () => patient, S, Q, T, FN, vol, brain, preset, place, update, route };
    if (location.hash.length < 2 || location.hash === '#block') { route(); S.side = 'L'; preset(1); } else route();
  } catch (e) { console.error(e); wait.textContent = 'The 3D brain could not start in this browser. Try a recent version of Chrome, Safari, Edge or Firefox.'; }
})();
