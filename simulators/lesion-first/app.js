import { model } from '../vascular-territories/logic.js?v=20261230b';
import { TERR, KEY, REAL, full } from '../vascular-territories/facts.js?v=20261230b';
import { ODDS } from '../stroke-cause/scans.js?v=20261230b';
import { LesionBrain, LesionVolume, VIEWS } from './brain.js?v=20261230b';
import { Atlas } from './locate.js?v=20261230b';
import { SHAPES, voxels } from './shapes.js?v=20261230b';
import { LEVEL, CAUSES, PLACES, PATS, PCAUSE, FINDS, CASES, REFS, KANG, BACK, rank } from './content.js?v=20261230b';
import { grade } from './grade.js?v=20261230b';

const VT = '../vascular-territories/', $ = s => document.querySelector(s), all = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), press = (r, a, v) => all(`[data-${a}]`, r).forEach(b => b.setAttribute('aria-pressed', b.dataset[a] === String(v)));
const place = id => PLACES.find(p => p.id === id), sideWord = s => s === 'L' ? 'left' : 'right', cap = s => s[0].toUpperCase() + s.slice(1);
const vol = new LesionVolume(), brain = new LesionBrain($('#brain'));
const S = { page: '', id: 'mcs', side: 'L', at: [0, 0, 20], seq: 'DWI', zoom: false, focus: [0, 0, 0], mag: 1.6, tap: null, tool: 'mark', r: 11.5, marks: [], mset: new Set(), seqs: { mark: 'T1' }, tside: 'L', pat: 'lacune', finds: [], was: null, move: '' };
const Q = { order: [], i: 0, step: 0, signs: [], art: '', cause: '', opts: null, sum: 0, n: 0, res: null };
let T, atlas, sets = {}, ready = false;

// --- the lesion on the scan and on the brain
const set = (id, side) => sets[id + side] ||= voxels(vol, T, id, side);
const arteries = (ids, side, both) => new Set(T.B.filter(b => ids.split(' ').includes(b.id) && (both || b.side === side || b.side === 'M')).map(b => b.i));
/** o: { id, side, art, see, zoom, both } Draws a lesion and points every view at it. */
function draw(o, turn = true) {
  S.focus = vol.fill(set(o.id, o.side)); const w = vol.worst(); S.at = [...(o.at || w)]; S.mag = o.zoom || 1.6; S.zoom = !!o.zoom; brain.lit = o.art ? arteries(o.art, o.side, o.both) : null;
  if (turn) { brain.mode = o.see === 'glass' || o.see === 'below' && o.zoom ? 'glass' : 'surface'; aim(o.see, o.side); }
  brain.hide = false; brain.show({ tint: null, clotsAt: [] }); brain.pinAt(S.tap); press($('#modes'), 'm', brain.mode); $('#kart').hidden = !brain.lit; slices();
}
function aim(see, side) {
  if (!brain.ok) return; const v = see === 'side' || see === 'glass' ? side === 'L' ? 'left' : 'right' : see; const m = brain.mode;
  if (m === 'glass') { brain.view = ''; brain.inner = ''; brain.r = 312; brain.wear(); if (see === 'below') brain.go(Math.PI + (side === 'L' ? .5 : -.5), 1.75); else brain.go((side === 'L' ? -1 : 1) * (Math.PI / 2 + .45), 1.4); } else if (see === 'top') { brain.look(side === 'L' ? 'left' : 'right', side); brain.view = ''; brain.go((side === 'L' ? -1 : 1) * (Math.PI / 2 + .25), .75); brain.r = 290; } else { brain.look(v, side); brain.r = 300; brain.draw(); }
  press($('#views'), 'v', brain.view);
}
const PANES = [['a', 2, 0, 1, 'Axial'], ['b', 1, 0, 2, 'Coronal'], ['c', 0, 1, 2, 'Sagittal']];
$('#mri').innerHTML = PANES.map(([k, d, , , t]) => `<div class="pane ${k}"><canvas data-d="${d}" role="img" aria-label="${t} slice, simulated"></canvas>${d ? '<b class="l">R</b><b class="r">L</b>' : '<b class="l">F</b><b class="r">B</b>'}<span>${t}</span></div>`).join('');
const span = d => vol.m.dim[d] * vol.m.sp, frac = (d, mm) => (mm - vol.m.org[d] + vol.m.sp / 2) / span(d);
async function slices() {
  if (!vol.m) return; press($('#seq'), 'q', S.seq); const q = S.seq === 'DWI' ? 'flair' : 't1'; if (!vol.scan[q]) await vol.read(q).catch(() => { $('#mri').dataset.fail = 1; }); if (!vol.scan[q]) return;
  for (const [k, d, u, v] of PANES) {
    const cv = $(`#mri [data-d="${d}"]`); vol.slice(cv, d, S.at[d], S.seq, null);
    // slices are drawn mirrored left to right, as radiologists see them
    const x = 1 - frac(u, S.focus[u]), y = 1 - frac(v, S.focus[v]), z = S.zoom ? S.mag : 1, clip = (c, m) => Math.min(0, Math.max(1 - m, .5 - c * m)); cv.style.transformOrigin = '0 0'; cv.style.transform = z > 1 ? `translate(${clip(x, z) * 100}%,${clip(y, z) * 100}%) scale(${z})` : '';
  }
  $('#z').value = S.at[2]; $('#zoom').setAttribute('aria-pressed', S.zoom); press($('#seq'), 'q', S.seq);
}
function tapScan(e) {
  const cv = e.target.closest('canvas'); if (!cv || !ready) return; const d = +cv.dataset.d, [, , u, v] = PANES.find(p => p[1] === d), r = cv.getBoundingClientRect(), mm = [...S.at];
  mm[u] = vol.m.org[u] - vol.m.sp / 2 + (1 - (e.clientX - r.left) / r.width) * span(u); mm[v] = vol.m.org[v] - vol.m.sp / 2 + (1 - (e.clientY - r.top) / r.height) * span(v); tapped(mm);
}

// --- what lies at a point
const near = mm => { let best = -1, m = 7 ** 2; for (let z = -4; z <= 4; z++) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const q = [mm[0] + x * 1.5, mm[1] + y * 1.5, mm[2] + z * 1.5], i = vol.at(...q), d = 2.25 * (x * x + y * y + z * z); if (i >= 0 && vol.tis[i] && vol.node[i] && d < m) { m = d; best = i; } } return best; };
/** The smallest worked example that holds the point, or null. */
function example(i) { let r = null; for (const p of PLACES) for (const s of p.both ? ['L'] : ['L', 'R']) { const v = set(p.id, s); if ((!r || v.length < r.n) && v.includes(i)) r = { id: p.id, side: s, n: v.length }; } return r; }
function closest(mm, key, side) { let r = null; for (const p of PLACES) { const v = set(p.id, p.both ? 'L' : side); let m = 1e9; for (let k = 0; k < v.length; k += 3) { const i = v[k], q = [i % vol.nx, (i / vol.nx | 0) % vol.ny, i / vol.nx / vol.ny | 0]; m = Math.min(m, Math.hypot(...q.map((c, d) => vol.o[d] + c * vol.sp - mm[d]))); } if (p.t !== key) m += 25; if (!r || m < r.m) r = { p, m }; } return r.p; }
function tapped(mm, from) {
  if (S.page === 'mark') return mark(mm, from);
  if (S.page !== 'explore') { if (S.page === 'pattern' || S.page === 'practice') { S.at = mm; slices(); } return; }
  const i = near(mm); if (i < 0) return; S.tap = mm; const e = example(i);
  if (e) { S.id = e.id; if (!place(e.id).both) S.side = e.side; explore(false); S.at = mm; slices(); hint(place(e.id).n); return; }
  const b = T.B[T.own[vol.node[i] - 1]], k = KEY[b.id], t = TERR[k], side = b.side === 'M' ? mm[0] < 0 ? 'L' : 'R' : b.side, p = closest(mm, k, side);
  vol.fill([]); S.at = mm; S.zoom = false; brain.lit = arteries(t.ids, side); $('#kart').hidden = false; brain.show({ tint: null, clotsAt: [] }); brain.pinAt(mm); $('#place').value = ''; press($('#side'), 's', side); S.side = side; slices(); hint(t.n);
  $('#card').innerHTML = `<div class="head"><h2>${cap(sideWord(side))} side, at your tap</h2><p class="art">${esc(t.n)}</p></div><p>This point is fed by the ${esc(full(b))}. ${esc(t.f)}</p><div><h3>Signs of a stroke in this territory</h3><p>${esc(t.d)}</p></div><div class="turn"><h3>Watch for</h3><p>${esc(t.m)}</p></div><p>Likely causes depend on the size and shape of the infarct, not on one point.</p><div class="acts"><button type="button" class="btn go" data-open="${p.id}">See a worked example: ${esc(p.n)}</button></div>`;
}

/** On a narrow screen the answer sits below the brain, so a tap also names the place right under it. */
function hint(t) { $('#hit').hidden = false; $('#hit').textContent = `${t}: see the signs and causes`; }

// --- Explore
$('#place').innerHTML = '<option value="" hidden>Your tap</option>' + [...new Set(PLACES.map(p => p.g))].map(g => `<optgroup label="${g}">${PLACES.filter(p => p.g === g).map(p => `<option value="${p.id}">${esc(p.n)}</option>`).join('')}</optgroup>`).join('');
const ctx = side => ({ o: side === 'L' ? 'right' : 'left', s: side === 'L' ? 'left' : 'right', dom: side === 'L' });
const cite = r => r?.length ? `<p class="small">Sources: ${r.map(k => { const [t, d, u] = REFS[k]; return `<a href="${esc(d ? 'https://doi.org/' + d : u)}">${esc(t.split(/[ ,]/)[0] === 'de' ? 'de la Cruz-Cosme' : t.split(/[ ,]/)[0])} ${t.match(/(19|20)\d\d(?=[;.,)]|$)/)?.[0] || ''}</a>`; }).join(', ')}.</p>` : '';
const bar = (l, body, extra = '') => `<li class="l${l}" ${extra}><div class="lv"><i></i>${LEVEL[l]}</div><div>${body}</div></li>`;
function explore(turn = true) { if (!ready) return;
  const p = place(S.id), c = ctx(S.side), r = REAL.find(x => x.id === p.real), sd = p.both ? 'Both sides' : `${cap(c.s)} side`; draw({ ...p, side: S.side }, turn); $('#place').value = p.id; press($('#side'), 's', S.side); $('#side').hidden = !!p.both;
  $('#card').innerHTML = `<div class="head"><h2>${esc(p.n)}</h2><p class="art">${esc(p.artery)}</p><p>${sd}. ${esc(p.what)}</p></div>
    <div><h3>Signs to expect</h3><ul class="signs">${p.signs(c).map(s => `<li>${esc(s)}</li>`).join('')}${p.maybe(c).map(s => `<li class="may">Sometimes: ${esc(s[0].toLowerCase() + s.slice(1))}</li>`).join('')}</ul><p style="margin-top:8px"><b>Does not fit:</b> ${esc(p.not[0].toLowerCase() + p.not.slice(1))}</p></div>
    <div><h3>Likely causes, in order</h3><ul class="causes">${p.causes.map(([k, l, why, test]) => bar(l, `<b>${CAUSES[k][0]}</b>${esc(why)}<details><summary>How to confirm it</summary>${esc(test || CAUSES[k][1])}</details>`)).join('')}</ul></div>
    <div class="turn"><h3>What would change your mind</h3><dl>${p.turn.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></div>
    ${r ? `<div class="real" data-img="real"><h3>A real infarct like this one</h3><div class="rl"><img src="${window.PACKED?.[`${VT}real/${r.id}.webp`] || `${VT}real/${r.id}.webp`}" alt="Three DWI slices. ${esc(r.o)}"><b>R</b><b>L</b></div><p>${esc(r.o)}</p><p class="small">${esc(r.who)}. Hospital DWI, three neighboring slices.${p.both || r.s === S.side ? '' : ` This one is on the ${sideWord(r.s)}.`}</p></div>` : ''}${cite(p.refs)}`;
  $('#card .real img')?.addEventListener('error', e => { e.target.closest('.real').hidden = true; });
}

// --- Mark an infarct on the healthy scan
const NEAR = 'That spot is not brain tissue. Tap the brain itself.';
function mark(mm, from) {
  if (S.tool === 'look' && from !== 'brain') { S.at = mm; S.focus = mm; slices(); return; }
  const i = near(mm); if (i < 0) { $('#mcard').dataset.miss = 1; markCard(NEAR); return; }
  if (S.tool === 'erase') { const o = []; atlas.ball(mm, S.r || 11.5, j => o.push(j)); S.marks.push({ del: o }); } else S.marks.push({ add: S.r ? atlas.blob(i, S.r) : atlas.branch(i) });
  S.at = mm; S.tap = null; marked(from === 'brain' ? 0 : 1);
}
function marked(turn) { if (!ready) return;
  S.mset = new Set(); for (const m of S.marks) { if (m.add) for (const i of m.add) S.mset.add(i); else for (const i of m.del) S.mset.delete(i); }
  vol.fill([...S.mset]); S.focus = S.at; S.mag = 1.8; $('#undo').disabled = $('#clear').disabled = !S.marks.length; const r = S.res = S.mset.size ? atlas.read(S.mset) : null;
  brain.lit = r ? new Set(r.foci.flatMap(f => f.hits.flatMap(t => t.br.map(id => T.B.findIndex(b => b.id === id && (b.side === t.side || b.side === 'M')))))) : null; $('#kart').hidden = !r; brain.hide = false;
  if (r && turn) { const f = r.foci[0], k = f.top.key, inside = f.deep > .5 || r.foci.length > 1 || !['aca', 'pca'].includes(k) && !brain.shows(); brain.mode = inside || ['pon', 'med', 'aic', 'pic', 'sca'].includes(k) ? 'glass' : 'surface'; aim(brain.mode === 'glass' ? ['pon', 'med', 'aic'].includes(k) ? 'below' : 'glass' : k === 'aca' || k === 'pca' ? 'inner' : 'side', f.top.side); } else if (!r && turn) { brain.mode = 'surface'; aim('side', 'L'); }
  brain.show({ tint: null, clotsAt: [] }); brain.pinAt(null); press($('#modes'), 'm', brain.mode); slices(); markCard();
}
const near1 = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1), num = v => v < 10 ? Math.max(.1, v).toFixed(1) : Math.round(v), size = f => f.len < 100 ? `${Math.round(f.len / 5) * 5 || 5} mm across, ${num(f.ml)} ml` : `${num(f.ml)} ml`;
const top3 = f => near1(f.parts.filter((p, i) => !i || p.share > .12).slice(0, 3).map(p => p.n)), low = t => /^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t, terrName = t => `${sideWord(t.side)} ${low(TERR[t.key].n)}`;
const MANY = `A stroke is not always one spot, and it does not always stay in one territory. In 172 patients scanned early, 14% had scattered infarcts in one territory and 26% had infarcts in more than one.`;
function markCard(msg) {
  const r = S.res; hintMark(r); if (!r) { $('#mcard').innerHTML = `${msg ? `<div class="turn"><p>${msg}</p></div>` : ''}<div class="head"><h2>Where is the infarct?</h2><p>This scan is healthy. Tap any slice, or the 3D brain, to put an infarct there. Choose the size first. <b>Whole branch</b> fills everything that one artery branch feeds.</p></div><div class="turn"><h3>Mark more than one</h3><p>${MANY} Add as many as you like, on either side.</p></div>${cite(['kang'])}`; return; }
  const n = r.foci.length, f = r.foci[0], one = n === 1, sides = new Set(r.foci.map(x => x.top.side)), P = r.kind === 'place' ? place(r.id) : null, pat = r.kind === 'pattern' ? PATS.find(p => p.id === r.id) : null, src = r.kind === 'back' ? BACK : P || pat, c = ctx(f.top.side);
  const causes = pat ? rank(pat.id).filter((x, i) => i < 5).map(x => bar(x.l, `<b>${PCAUSE[x.k]}</b>`)) : src.causes.map(([k, l, why, test]) => bar(l, `<b>${CAUSES[k][0]}</b>${esc(why)}<details><summary>How to confirm it</summary>${esc(test || CAUSES[k][1])}</details>`));
  const K = KANG[r.kang], cross = one && f.hits.length > 1 && new Set(f.hits.map(t => ({ mcs: 'm', mci: 'm', lsa: 'm', heu: 'aca' })[t.key] || t.key)).size > 1, bz = f.bz > .5 && one, ear = r.terr.find(t => t.key === 'aic'), big = r.terr[0];
  const signs = r.signs.map(x => `<li>${esc(x.t)}<small>${esc(x.w)}</small></li>`).join('');
  $('#mcard').innerHTML = `${msg ? `<div class="turn"><p>${msg}</p></div>` : ''}<div class="head"><h2>${one ? esc(cap(`${sideWord(f.top.side)} ${top3(f)}`)) : `${n} separate infarcts${sides.size > 1 ? ', on both sides' : ''}`}</h2><p class="art">${esc(cap(near1(r.terr.slice(0, 4).map(terrName))))}${r.terr.length > 4 ? ', and more' : ''}</p>${one ? `<p>${size(f)}.</p>` : ''}</div>
    ${one ? '' : `<div><h3>Where they are</h3><ul class="foc">${r.foci.slice(0, 8).map(x => `<li><b>${esc(cap(`${sideWord(x.top.side)} ${top3(x)}`))}</b>${esc(cap(near1(x.hits.map(t => low(TERR[t.key].n)))))}. ${size(x)}.</li>`).join('')}${n > 8 ? `<li>And ${n - 8} more.</li>` : ''}</ul></div>`}
    <div><h3>${one ? 'The artery' : 'What they have in common'}</h3>${one ? `<p>Most of it is fed by the ${esc(full(T.B.find(b => b.id === f.top.br[0] && (b.side === f.top.side || b.side === 'M')) || T.B.find(b => b.id === f.top.br[0])).replace(/^(Left|Right)/, x => x.toLowerCase()))}. ${f.top.key === 'med' ? '' : 'The whole territory: ' + esc(low(TERR[f.top.key].f))}</p>` : `<p><b>${esc(r.shared.one ? cap(r.shared.s) + ' ' + r.shared.t : r.shared.t)}</b>. ${esc(r.shared.why || 'All of them lie in this one territory. Look for a plaque or a clot upstream of it.')}</p>`}${bz ? '<p>Much of it lies in a border zone, where two arteries meet. Low flow or washed-up small clots can both do this.</p>' : ''}${cross ? '<p><b>It crosses from one territory into another.</b> One closed artery rarely does that. Think of an infarct at the border zone, or of two infarcts side by side. If the shape really ignores the arteries, think of a venous infarct or something that is not a stroke.</p>' : ''}</div>
    <div><h3>Signs to expect</h3>${signs ? `<ul class="signs">${signs}</ul>` : `<p>The model finds no clear sign for this mark. A patient may have none, or something subtle.</p>`}${ear ? `<p>Sudden deafness in the ${sideWord(ear.side)} ear can come with it. The same artery usually feeds the inner ear, which lies outside this map.</p>` : ''}${signs && (r.signs.length > 2 || !one) ? '' : `<p style="margin-top:6px"><b>${one ? 'With a larger infarct in this territory' : 'With a larger infarct in the first territory'}:</b> ${esc(TERR[big.key].d.replace('Little or no weakness.', 'Weakness is not the main sign.'))}</p>`}</div>
    <div><h3>Likely causes, in order</h3>${pat || r.kind === 'back' ? `<p class="small">Based on the pattern: ${esc(src.n[0].toLowerCase() + src.n.slice(1))}.</p>` : `<p class="small">Based on the place: ${esc(P.n[0].toLowerCase() + P.n.slice(1))}.</p>`}<ul class="causes">${causes.join('')}</ul>${K ? `<p style="margin-top:8px">Among 172 patients scanned early, ${K[0]} had ${K[5]}. The cause was the heart in ${K[2]}, plaque in a large artery in ${K[1]}${K[3] ? `, small vessel disease in ${K[3]}` : ''}, and not found in ${K[4]}.</p>` : ''}</div>
    <div class="turn"><h3>${pat ? 'Why the pattern matters' : P ? 'What would change your mind' : 'What to do next'}</h3>${pat ? `<p>${esc(pat.why)}</p>` : P ? `<dl>${P.turn.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>` : '<p>Image the arteries from the aortic arch to the top of the basilar, and monitor the heart. Both can be involved.</p>'}</div>
    ${one ? `<div class="turn"><h3>Is it the only one?</h3><p>${MANY} Look through every slice before you settle on a cause. Add a second infarct here and watch the answer change.</p></div>` : ''}
    <div class="acts">${P ? `<button type="button" class="btn" data-open="${P.id}" data-side="${f.top.side}">See the typical example: ${esc(P.n)}</button>` : pat ? `<button type="button" class="btn" data-pat="${pat.id}">Add findings to this pattern</button>` : ''}</div>${cite([...new Set([...src.refs, 'kang'])])}`;
}
function hintMark(r) { $('#hit').hidden = !r; if (r) $('#hit').textContent = `${r.foci.length > 1 ? r.foci.length + ' infarcts' : cap(sideWord(r.foci[0].top.side)) + ' ' + r.foci[0].parts[0].n}: see the answer`; }

// --- Change the pattern
const GROUPS = ['Large artery', 'Heart', 'Small vessel', 'Other', 'Undetermined'], REALN = { small: 'one infarct, up to 2 cm, anywhere in the brain', large: 'one infarct over 2 cm, anywhere in the brain', several: 'several infarcts on one side', both: 'infarcts on both sides' };
function pattern(turn = true) { if (!ready) return;
  const p = PATS.find(x => x.id === S.pat), now = rank(S.pat, S.finds), was = S.was, old = Object.fromEntries(all('#pcard .causes li').map(e => [e.dataset.k, e.getBoundingClientRect().top]));
  if (turn) { S.tap = null; draw({ id: p.id, side: 'L', art: ['pons', 'ponsdeep'].includes(p.id) ? 'ba pp1 pp2 pp3 pp4 pp5' : p.id === 'shower' ? '' : 'ica m1 sup inf lsa1 lsa2 lsa3', see: p.see, zoom: p.zoom, at: p.at }); }
  $('#pats').innerHTML = `<h3>1. Choose a pattern</h3>${[...new Set(PATS.map(x => x.g))].map(g => `<div class="grp"><span>${g}</span><div class="chips">${PATS.filter(x => x.g === g).map(x => `<button type="button" class="chip" data-p="${x.id}" aria-pressed="${x.id === S.pat}">${esc(x.n)}</button>`).join('')}</div></div>`).join('')}<h3 style="margin-top:12px">2. Add a finding</h3><div class="chips two" style="margin-top:6px">${FINDS.map(f => `<button type="button" class="chip" data-f="${f.id}" aria-pressed="${S.finds.includes(f.id)}">${esc(f.n)}</button>`).join('')}</div>`;
  const v = ODDS[p.real], n = v.reduce((a, b) => a + b), says = FINDS.filter(f => S.finds.includes(f.id));
  $('#pcard').innerHTML = `<div class="head"><h2>${esc(p.n)}</h2><p>${esc(p.t)}</p></div>
    <div><h3>How the causes line up now</h3><ul class="causes">${now.map(x => { const o = was?.find(y => y.k === x.k), m = !was ? '' : x.v - o.v >= .5 ? '<span class="mv up">▲ up</span>' : o.v - x.v >= .5 ? '<span class="mv dn">▼ down</span>' : ''; return bar(x.l, `<b>${PCAUSE[x.k]}${m}</b>`, `data-k="${x.k}"`); }).join('')}</ul><p class="small" style="margin-top:6px">A teaching order, not a probability. Arrows compare with your last choice.</p>${says.length ? `<div class="say">${says.map(f => `<p><b>${esc(f.n)}.</b> ${esc(f.say(S.pat))}</p>`).join('')}</div>` : ''}</div>
    <div class="turn"><h3>Why the pattern matters</h3><p>${esc(p.why)}</p></div>
    <div><h3>What doctors recorded in ${n} real patients</h3><p class="small">${cap(REALN[p.real])}. This group is broader than the pattern above. A computer sorted the scans, and not everyone had the same tests.</p><dl class="bars">${GROUPS.map((g, i) => `<div><dt><span>${g}</span><span>${Math.round(v[i] / n * 100)}%, ${v[i]}</span></dt><dd><i style="width:${v[i] / n * 100}%"></i></dd></div>`).join('')}</dl></div>${cite([...p.refs, 'soop'])}`;
  if (was && !matchMedia('(prefers-reduced-motion:reduce)').matches) for (const e of all('#pcard .causes li')) { const d = old[e.dataset.k] - e.getBoundingClientRect().top; if (!d) continue; e.style.transition = 'none'; e.style.transform = `translateY(${d}px)`; e.getBoundingClientRect(); e.style.transition = ''; e.style.transform = ''; }
}
function repat(f) { S.was = rank(S.pat, S.finds); f(); }

// --- Practice
const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const cause = k => CAUSES[k][0];
function newCase() { const c = CASES[Q.order[Q.i]]; window.Neurountangled?.start?.(c.id); Object.assign(Q, { step: 0, signs: [], art: '', cause: '', res: null, opts: { signs: mix([...c.right, ...c.wrong]), art: mix(c.art), cause: mix(c.cause) } }); S.tap = null; draw(caseView(c, '')); practice(); }
const caseView = (c, art) => { const p = place(c.p), q = c.shape && PATS.find(x => x.id === c.shape); return q ? { id: q.id, side: c.side, see: 'glass', at: q.at, art: art && c.lit || '', both: 0 } : { id: c.p, side: c.side, see: p.see, zoom: p.zoom, both: p.both, art: art && p.art }; };
function practice() {
  const c = CASES[Q.order[Q.i]], p = c.shape ? { ...PATS.find(x => x.id === c.shape), both: c.shape === 'shower', what: c.what } : place(c.p), st = Q.step, r = Q.res;
  const mark = (on, ok) => ok ? ['yes', on ? 'Right' : 'Missed'] : on ? ['wrong', 'Does not fit'] : ['', ''];
  const group = (name, type, list, chosen, right, done, label = x => x) => `<div class="opts ${done ? 'done' : ''}">${list.map((x, i) => { const on = chosen.includes(x), [k, t] = done ? mark(on, right.includes(x)) : ['', '']; return `<label class="opt ${k}" for="${name}${i}"><input type="${type}" id="${name}${i}" name="${name}" value="${esc(x)}" ${on ? 'checked' : ''} ${done ? 'disabled' : ''}><span>${esc(label(x))}</span><small>${t}</small></label>`; }).join('')}</div>`;
  $('#quiz').innerHTML = `<div class="head"><p class="small">Case ${Q.i + 1} of ${CASES.length}</p><h2>${c.shape ? 'Several infarcts appear' : 'An infarct appears'} on the scan</h2><p>Turn the brain and move through the slices. ${st ? '' : 'Then commit to an answer.'}</p></div>
    <fieldset><legend>1. Which signs do you expect? Choose all that fit.</legend>${group('sg', 'checkbox', Q.opts.signs, Q.signs, c.right, st > 0)}</fieldset>
    <fieldset><legend>2. ${c.shape ? 'What is the last artery they all share?' : 'Which artery feeds this place?'}</legend>${group('ar', 'radio', Q.opts.art, [Q.art], [c.art[0]], st > 0)}</fieldset>
    ${st === 0 ? '<div class="acts"><button type="button" class="btn go" id="ck1" disabled>Check</button></div>' : `<div class="news"><h3>${esc(p.n)}${p.both ? '' : ', ' + sideWord(c.side)}</h3><p>${esc(p.what)}</p></div><div class="news"><h3>You now learn</h3><p>${esc(c.then)}</p></div><fieldset><legend>3. Which cause do you look for first?</legend>${group('ca', 'radio', Q.opts.cause, [Q.cause], [c.cause[0]], st > 1, cause)}</fieldset>`}
    ${st === 1 ? '<div class="acts"><button type="button" class="btn go" id="ck2" disabled>Check</button></div>' : ''}
    ${st > 1 ? `<div><p class="score">${r.points} of 3 points</p><p>${esc(c.why)}</p></div><div class="turn"><h3>How to confirm it</h3><p>${esc(CAUSES[c.cause[0]][1])}</p></div>${cite(p.refs)}<div class="acts"><button type="button" class="btn go" id="next">${Q.i + 1 < CASES.length ? 'Next case' : 'See your result'}</button><button type="button" class="btn" ${c.shape ? `data-pat="${c.shape}">Open this pattern` : `data-open="${c.p}" data-side="${c.side}">Open the example`}</button></div>` : ''}`;
  arm();
}
const arm = () => { const a = $('#ck1'), b = $('#ck2'); if (a) a.disabled = !(Q.signs.length && Q.art); if (b) b.disabled = !Q.cause; };
function finish() { $('#quiz').innerHTML = `<div class="head"><h2>All ${CASES.length} cases done</h2><p class="score">${Math.round(Q.sum * 10) / 10} of ${Q.n * 3} points</p><p>One point each for the signs, the artery and the cause.</p></div><div class="acts"><button type="button" class="btn go" id="again">Try again</button></div>`; }
$('#quiz').addEventListener('change', () => { Q.signs = all('[name=sg]:checked').map(e => e.value); Q.art = $('[name=ar]:checked')?.value || ''; Q.cause = $('[name=ca]:checked')?.value || ''; arm(); });
$('#quiz').addEventListener('click', e => {
  const id = e.target.closest('button')?.id, c = CASES[Q.order[Q.i]];
  if (id === 'ck1') { Q.step = 1; { const o = caseView(c, 1); brain.lit = o.art ? arteries(o.art, o.side, o.both) : null; } brain.paint(); brain.draw(); $('#kart').hidden = false; practice(); $('#quiz .news').scrollIntoView({ block: 'start' }); }
  if (id === 'ck2') { Q.step = 2; Q.res = grade(c, Q); Q.sum += Q.res.points; Q.n++; practice(); window.Neurountangled?.done?.(c.id, Q.res.points / 3); $('#quiz .score').scrollIntoView({ block: 'center' }); }
  if (id === 'next') { if (++Q.i < CASES.length) newCase(); else finish(); $('.work').scrollIntoView(); }
  if (id === 'again') { start(); $('.work').scrollIntoView(); }
});
function start() { Object.assign(Q, { order: mix(CASES.map((_, i) => i)), i: 0, sum: 0, n: 0 }); newCase(); }

// --- page
const INTRO = { mark: 'Tap the healthy MRI to place an infarct. The page works out where it is, which artery feeds it, the signs and the likely causes.', explore: 'Tap the brain or a slice, or choose a place. See the signs, the artery and the likely causes.', pattern: 'Location tells you the artery. The size and shape of the infarct tell you more about the cause. Change them and watch the causes move.', practice: 'An infarct appears. Say what the patient has, which artery is closed and where you would look first.' };
function route() {
  const h = location.hash.slice(1), p = INTRO[h] ? h : 'mark'; S.page = p; S.seq = S.seqs[p] || 'DWI'; $('#tools').hidden = p !== 'mark'; $('#mri').classList.toggle('free', p === 'mark'); all('nav a').forEach(a => a.hash === '#' + p ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); $('#intro').textContent = INTRO[p]; for (const k in INTRO) $('#p-' + k).hidden = k !== p; $('#ktap').hidden = p !== 'explore';
  if (!ready) return; S.tap = null; S.was = null; $('#hit').hidden = true; if (p === 'mark') { S.at = S.marks.length ? S.at : [-24, -18, 14]; S.zoom = false; marked(1); } else if (p === 'explore') explore(); else if (p === 'pattern') pattern(); else if (Q.opts && Q.i < CASES.length) { draw(caseView(CASES[Q.order[Q.i]], Q.step)); practice(); } else start();
}
addEventListener('hashchange', route);
$('#views').innerHTML = Object.entries(VIEWS).map(([k, v]) => `<button type="button" data-v="${k}" aria-pressed="false">${v[0]}</button>`).join('');
$('#views').onclick = e => { const v = e.target.dataset.v; if (!v) return; brain.mode = 'surface'; press($('#modes'), 'm', 'surface'); brain.look(v, S.side); brain.show({}); press($('#views'), 'v', v); };
$('#modes').onclick = e => { const m = e.target.dataset.m; if (!m) return; if (m === 'glass') { brain.inner = ''; brain.view = ''; press($('#views'), 'v', ''); } brain.setMode(m); brain.skin(); brain.draw(); press($('#modes'), 'm', m); };
$('#zin').onclick = () => brain.zoom(.85); $('#zout').onclick = () => brain.zoom(1.18);
for (const t of ['click', 'input']) $('.look').addEventListener(t, e => { if (!ready) e.stopPropagation(); }, true); // nothing to show until the brain is there
$('#place').onchange = e => { S.id = e.target.value; S.tap = null; explore(); }; $('#side').onclick = e => { const s = e.target.dataset.s; if (!s) return; S.side = s; S.tap = null; explore(); };
document.addEventListener('click', e => { const q = e.target.closest('[data-pat]'); if (q) { S.pat = q.dataset.pat; location.hash = 'pattern'; $('.work').scrollIntoView(); return; } const b = e.target.closest('[data-open]'); if (!b) return; S.id = b.dataset.open; if (b.dataset.side) S.side = b.dataset.side; S.tap = null; if (S.page === 'explore') explore(); else location.hash = 'explore'; $('.work').scrollIntoView(); });
$('#pats').onclick = e => { const p = e.target.dataset.p, f = e.target.dataset.f; if (p && p !== S.pat) repat(() => { S.pat = p; pattern(); }); if (f) repat(() => { const F = FINDS.find(x => x.id === f); S.finds = S.finds.includes(f) ? S.finds.filter(x => x !== f) : [...S.finds.filter(x => x !== F.not), f]; pattern(false); }); if (p || f) $(`#pats [data-${p ? 'p' : 'f'}="${p || f}"]`)?.focus({ preventScroll: true }); };
$('#mri').addEventListener('click', tapScan); $('#z').oninput = e => { S.at[2] = +e.target.value; slices(); }; const step = d => { S.at[2] += d * 1.5; slices(); }; $('#dn').onclick = () => step(-1); $('#up').onclick = () => step(1);
$('#seq').onclick = e => { const q = e.target.dataset.q; if (q) { S.seq = S.seqs[S.page] = q; slices(); } }; $('#zoom').onclick = () => { S.zoom = !S.zoom; slices(); };
$('#refs').innerHTML = Object.values(REFS).map(([t, d, u]) => `<li>${esc(t)} ${d ? `<a href="https://doi.org/${esc(d)}">doi:${esc(d)}</a>` : `<a href="${esc(u)}">PubMed</a>`}</li>`).join('');
$('#hit').onclick = () => $(S.page === 'mark' ? '#mcard' : '#card').scrollIntoView({ block: 'start' }); brain.ontap = mm => tapped(mm, 'brain');
$('#typ').innerHTML = '<option value="">Choose a place</option>' + $('#place').innerHTML.replace(/<option value="" hidden>.*?<\/option>/, '');
$('#typ').onchange = e => { const id = e.target.value; if (!id || !ready) return; const v = set(id, S.tside); S.marks.push({ add: [...v] }); vol.fill(v); S.at = vol.worst(); e.target.value = ''; marked(1); };
$('#tside').onclick = e => { const s = e.target.dataset.s; if (s) { S.tside = s; press($('#tside'), 's', s); } };
$('#tool').onclick = e => { const t = e.target.dataset.t; if (t) { S.tool = t; press($('#tool'), 't', t); } }; $('#size').onclick = e => { const r = e.target.dataset.r; if (r) { S.r = +r; press($('#size'), 'r', r); if (S.tool === 'look') { S.tool = 'mark'; press($('#tool'), 't', 'mark'); } } };
$('#undo').onclick = () => { S.marks.pop(); marked(1); }; $('#clear').onclick = () => { S.marks = []; marked(1); }; new ResizeObserver(([e]) => e.target.style.setProperty('--h', e.contentRect.height + 'px')).observe($('.look'));
(async () => {
  const wait = $('#wait'), get = async u => { const r = await fetch(u); if (!r.ok) throw Error(u + ' ' + r.status); return r.json(); }; route();
  try {
    const [a, b, m] = await Promise.all([get(VT + 'mri/tree.json'), get(VT + 'mri/brain.json'), get('map.json')]), R = Object.fromEntries(a.map(r => [r.k, r.d])); T = model(R.tree); await vol.load(R.vol); atlas = await new Atlas().load(m, vol, T); $('#z').min = vol.m.org[2]; $('#z').max = vol.m.org[2] + (vol.m.dim[2] - 1) * vol.m.sp;
    try { await brain.load(b[0], vol, T); wait.remove(); } catch (e) { console.warn(e); wait.textContent = 'This browser cannot show the 3D brain. The slices and the list still work.'; all('#brain .bar').forEach(x => { x.hidden = true; }); }
    ready = true; route(); window.sim = { S, Q, T, atlas, mark, marked, vol, brain, tapped, example, near };
  } catch (e) { console.error(e); wait.textContent = 'The brain could not load. Reload the page to try again.'; }
})();
