import { CASES, LESSONS, REGIONS, NAME, PERF, SEGS, SOURCES } from './cases.js?v=20261227open';
import { aspects, gradeAspects, gradeArtery, gradeName, slice, sliceA, toAxial, PLANES, mismatch, full, total } from './logic.js?v=20261227open';
import { DEBRIEFS } from './debriefs.js?v=20261227open';
const $ = i => document.getElementById(i), W = 416, H = 516, COL = 7;
const el = (t, p = {}, ...k) => { const e = document.createElement(t); for (const [a, v] of Object.entries(p)) a in e && a !== 'list' ? e[a] = v : e.setAttribute(a, v); e.append(...k.filter(x => x != null)); return e; };
const press = (box, v) => { for (const b of box.children) b.setAttribute('aria-pressed', b.dataset.v === v); };
let done = {}; try { done = JSON.parse(localStorage.getItem('stroke-ct-scores-4')) || {}; } catch { /* private mode */ }
const S = { mode: 'learn', c: CASES[0], ser: 'ct', z: 11, k: 13, pl: 'ax', cor: 38, sag: 27, win: { ct: [40, 36], cta: [600, 200] }, one: 'all', map: false, side: 'L', picks: [], tap: null, step: 0, res: [], lesson: 0, marks: [], at: null };
const MAPS = { cbf: ['Blood flow (CBF)', 'mL/100 g/min', 60, 80, 0, 0], cbv: ['Blood volume (CBV)', 'mL/100 g', 8, 12, 0, 1], mtt: ['Transit time (MTT)', 'seconds', 25, 25, 1, 0], tmax: ['Delay (Tmax)', 'seconds', 12, 20, 0, 2], mask: ['Core and slow tissue'] };

/* ---------- scans ---------- */
const files = {}, tiles = new Map();
/* full sheets are large once decoded, so only the open case's are kept */
const get = n => { for (const k in files) if (k[0] !== n[0]) { files[k].then(b => b.close(), () => {}); delete files[k]; } return files[n] ||= fetch(`cases/${n}.webp`).then(r => { if (!r.ok) throw Error(r.status); return r.blob(); }).then(b => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })).catch(e => { delete files[n]; throw e; }); };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
async function tile(n, z, w, h, row = 0) {
  const k = `${n}/${z}/${row}`; if (tiles.has(k)) return tiles.get(k);
  const im = await get(n), g = cv(w, h).getContext('2d', { willReadFrequently: true }); g.drawImage(im, z % COL * w, ((z / COL | 0) + row) * h, w, h, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data; if (tiles.size > 60) tiles.clear(); tiles.set(k, d); return d;
}
const RAMP = [[0, 0, 0], [28, 20, 120], [0, 110, 220], [0, 190, 150], [120, 215, 40], [250, 225, 30], [250, 130, 20], [220, 20, 30]];
const color = v => { const t = Math.min(.9999, Math.max(0, v)) * (RAMP.length - 1), i = t | 0, f = t - i; return RAMP[i].map((a, j) => a + (RAMP[i + 1][j] - a) * f); };
const LUT = Array.from({ length: 256 }, (_, i) => color((i - 1) / 254));
const ctx = $('scan').getContext('2d'); let job = 0;
const label = (x, y, t, c = '#fff', big = 1) => { ctx.font = `600 ${15 * big}px "Figtree",sans-serif`; const w = ctx.measureText(t).width + 12; x = Math.min(W - w - 2, Math.max(2, x)); ctx.fillStyle = '#161617e0'; ctx.fillRect(x, y - 15, w, 22); ctx.fillStyle = c; ctx.fillText(t, x + 6, y + 1); };
const ring = (x, y, t, c) => { ctx.strokeStyle = c; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, 14, 0, 7); ctx.stroke(); if (t) label(x + 20 > W - 130 ? x - 24 - t.length * 8 : x + 20, y - 14, t, c); };
const show = c => ({ hit: '#58d98c', pick: '#ffb938', miss: '#ff9a3d', extra: '#ff6673', show: '#ffb938' })[c];
let three, busy = 0;
async function draw() {
  const me = ++job, { ser } = S, id = S.c.id, P = ser === 'cta' && S.pl !== 'ax' ? PLANES[S.pl] : null, tw = P ? P.w : W, th = P ? 150 : H, late = setTimeout(() => { if (me === job) wait(ser === '3d' ? 'Loading the 3D model' : 'Loading the scan'); }, 120);
  $('gl').hidden = ser !== '3d'; document.querySelector('.screen').dataset.img = ser === '3d' ? 'sim' : 'real'; document.querySelectorAll('.screen b').forEach(b => { b.hidden = ser === '3d'; }); $('scan').hidden = ser === '3d';
  try {
    if (ser === '3d') { three ||= import('./vessels.js?v=20261227open').then(m => m.create($('gl'), p => { if (S.mode === 'cases' && S.step === 1 && !S.res[1]) { S.tap = { view: '3d', p }; panel(); marks3(); } })); const v = await three; await v.show(id); if (me !== job) return; clearTimeout(late); wait(''); marks3(); $('lvl').textContent = 'Drag to turn'; return; }
    let data, reg, pb;
    if (ser === 'ctp') [data, pb] = await Promise.all([tile(id + '-pa', S.z, 208, 258), tile(id + '-pb', S.z, 208, 258)]); else data = ser === 'ct' ? await tile(id + '-ct', S.z, W, H) : P ? await tile(`${id}-${P.file}`, S[S.pl], tw, th) : await tile(`${id}-cta${S.k > 27 ? 1 : 0}`, S.k % 28, W, H);
    if (ser === 'ct') reg = await tile(id + '-reg', S.z, 208, 258);
    if (me !== job) return; clearTimeout(late); wait('');
    ctx.setTransform(2, 0, 0, 2, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.imageSmoothingQuality = 'high';
    if (ser === 'ctp') maps([data, pb]); else {
      const im = new ImageData(tw, th), D = im.data, [ww, wl] = S.win[ser], lo = wl - ww / 2;
      for (let i = 0; i < D.length; i += 4) { D[i] = D[i + 1] = D[i + 2] = (data[i] + data[i + 1] * 256 - 100 - lo) / ww * 255; D[i + 3] = 255; }
      const c = cv(tw, th); c.getContext('2d').putImageData(im, 0, 0); if (P) ctx.drawImage(c, P.crop[0], 0, P.crop[1], 150, ...P.box); else ctx.drawImage(c, 0, 0);
      if (ser === 'cta') lines();
    }
    if (reg) regions(reg); marks(); const lev = reg && levels(reg);
    $('lvl').textContent = ser === 'cta' ? `Slice ${plane() + 1} of ${PLANES[S.pl].n}, 6 mm MIP` : ser === 'ctp' ? '' : `Slice ${S.z + 1} of 28, 5 mm` + (lev ? `, ${lev} ASPECTS level` : '');
  } catch (e) { clearTimeout(late); if (me === job) wait(ser === '3d' ? 'The 3D model could not be shown. Check the connection. This device may also not support 3D graphics.' : 'The scan could not be loaded. Check the connection and try again.'); }
}
const plane = () => S.pl === 'ax' ? S.k : S[S.pl], setPlane = (pl, v) => { v = Math.max(0, Math.min(PLANES[pl].n - 1, v)); if (pl === 'ax') { S.k = v; S.z = v >> 1; } else S[pl] = v; }, linkTo = p => { for (const pl in PLANES) setPlane(pl, PLANES[pl].at(p)); };
/* short edge ticks show where the other two planes cut this one */
function lines() {
  const o = [PLANES.sag.mid(S.sag), PLANES.cor.mid(S.cor), PLANES.ax.mid(S.k)], [x, y] = PLANES[S.pl].to(o); ctx.strokeStyle = '#7fa6ff'; ctx.lineWidth = 2; ctx.beginPath();
  const [t, b] = S.pl === 'ax' ? [24, H - 6] : [PLANES[S.pl].box[1] - 4, PLANES[S.pl].box[1] + PLANES[S.pl].box[3] + 4]; ctx.moveTo(x, t); ctx.lineTo(x, t + 14); ctx.moveTo(x, b); ctx.lineTo(x, b - 14); ctx.moveTo(18, y); ctx.lineTo(32, y); ctx.moveTo(W - 32, y); ctx.lineTo(W - 18, y); ctx.stroke();
}
const wait = t => { $('wait').hidden = !t; $('wait').textContent = t; };
const levels = r => { let a = 0, b = 0; for (let i = 0; i < r.length; i += 16) { const v = Math.round(r[i] / 20); if (v > 7) b++; else if (v) a++; } return a + b < 150 ? '' : a > b ? 'lower' : 'upper'; };
const marks3 = async () => { const v = await three, c = S.c; if (S.ser !== '3d') return; const on = S.point === 'occ' && c.occ; v.marks({ occ: on ? c.occ : null, tap: S.mode === 'cases' && S.tap?.p ? S.tap.p : null }); $('toocc').hidden = !on; if (on && S.fly) { S.fly = false; v.toOcclusion(c.occ.at(-1)); } };
const val = (D, n, i) => { const m = MAPS[n], v = D[m[4]][i + m[5]]; return v ? (v - 1) / 254 * m[3] : null; };
function maps(D) {
  const G = 208, put = (n, x, y, w) => {
    const h = w * 258 / 208, im = new ImageData(G, 258), o = im.data, m = MAPS[n];
    for (let i = 0; i < o.length; i += 4) { let c; const v = val(D, n === 'mask' ? 'cbf' : n, i); if (v == null) c = [0, 0, 0]; else if (n === 'mask') { const k = D[1][i + 1], g = Math.min(255, v * 3 + 24); c = k > 150 ? ((i / 4 % G + (i / 4 / G | 0)) % 6 < 2 ? [255, 205, 232] : [235, 60, 150]) : k > 50 ? [60, 190, 110] : [g, g, g]; } else c = color(v / m[2]); o[i] = c[0]; o[i + 1] = c[1]; o[i + 2] = c[2]; o[i + 3] = 255; }
    const c = cv(G, 258); c.getContext('2d').putImageData(im, 0, 0); ctx.drawImage(c, x, y, w, h);
  };
  const bar = (n, x, y, w) => { const m = MAPS[n], g = ctx.createLinearGradient(x, 0, x + w, 0); RAMP.forEach((c, i) => g.addColorStop(i / 7, `rgb(${c})`)); ctx.fillStyle = g; ctx.fillRect(x, y, w, 6); ctx.font = '500 12px "Figtree",sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText('0', x, y + 18); const t = `${m[2]}+ ${m[1]}`; ctx.fillText(t, x + w - ctx.measureText(t).width, y + 18); };
  if (S.one === 'all') ['cbf', 'cbv', 'mtt', 'tmax'].forEach((n, i) => { const x = i % 2 * 208, y = (i >> 1) * 258; put(n, x + 23, y + 20, 162); label(x + 4, y + 17, MAPS[n][0]); bar(n, x + 34, y + 226, 140); });
  else { put(S.one, 26, 22, 364); label(50, 40, MAPS[S.one][0]); if (S.one !== 'mask') bar(S.one, 108, 484, 200); else { ctx.fillStyle = '#eb3c96'; ctx.fillRect(82, 490, 14, 14); ctx.strokeStyle = '#ffcde8'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(82, 498); ctx.lineTo(90, 490); ctx.moveTo(86, 504); ctx.lineTo(96, 494); ctx.stroke(); ctx.fillStyle = '#3cbe6e'; ctx.fillRect(212, 490, 14, 14); ctx.fillStyle = '#fff'; ctx.font = '500 14px "Figtree",sans-serif'; ctx.fillText('CBF under 30%', 102, 502); ctx.fillText('Tmax over 6 seconds', 232, 502); } }
  spot(D);
}
/* the four numbers at a point, and at the same point on the other side */
const frames = () => S.one === 'all' ? [0, 1, 2, 3].map(i => [i % 2 * 208 + 23, (i >> 1) * 258 + 20, 162]) : [[26, 22, 364]];
function spot(D) {
  const t = $('pt'), p = S.at; if (!p) { t.replaceChildren(el('p', { textContent: 'Tap a point on a map to read its approximate numbers. Black means no data. These maps are for learning, not for treatment decisions.' })); return; }
  const read = (x, n) => { let s = 0, k = 0, top = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const v = val(D, n, ((p[1] + b) * 208 + x + a) * 4); if (v != null) { s += v; k++; if (v >= MAPS[n][3]) top = 1; } } return k > 4 ? (top ? 'over ' : '') + (s / k).toFixed(1) : '–'; }, R = p[0] < 104;
  for (const [x, y, w] of frames()) for (const [q, c] of [[p[0], '#fff'], [207 - p[0], '#ffffff90']]) { ctx.strokeStyle = c; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x + q / 208 * w, y + p[1] / 208 * w, 5, 0, 7); ctx.stroke(); }
  const N = ['cbf', 'cbv', 'mtt', 'tmax']; t.replaceChildren(table(['About', 'CBF\nmL/100 g/min', 'CBV\nmL/100 g', 'MTT\nseconds', 'Tmax\nseconds'], [[`This point, ${R ? 'right' : 'left'}`, ...N.map(n => read(p[0], n))], [`Mirror point, ${R ? 'left' : 'right'}`, ...N.map(n => read(207 - p[0], n))]]));
}
const table = (h, rows) => el('table', {}, el('thead', {}, el('tr', {}, ...h.map(x => el('th', { scope: 'col', textContent: x })))), el('tbody', {}, ...rows.map(r => el('tr', {}, el('th', { scope: 'row', textContent: r[0] }), ...r.slice(1).map(x => el('td', { textContent: x }))))));
const scoring = () => S.mode === 'cases' && S.step === 0 && !S.res[0];
function regions(r) {
  const on = {}; for (const [k, list] of S.marks) for (const n of list) on[n] = k; if (S.mode === 'cases' && S.step === 0 && !S.res[0]) for (const p of S.picks) on[p] = 'pick';
  const all = scoring() ? !S.hide : S.map, side = S.marks.side || S.side; if (!all && !Object.keys(on).length) return;
  const im = new ImageData(208, 258), D = im.data, sum = {};
  for (let y = 1; y < 257; y++) for (let x = 1; x < 207; x++) { const i = (y * 208 + x) * 4, v = r[i]; if (!v) continue; const n = REGIONS[Math.round(v / 20)], L = r[i + 1] > 127 ? 'L' : 'R', k = L === side && on[n], e = r[i + 4] !== v || r[i - 4] !== v || r[i + 832] !== v || r[i - 832] !== v; if (!k && !all) continue;
    const c = k ? show(k) : '#8fb1ff', q = [1, 3, 5].map(a => parseInt(c.slice(a, a + 2), 16)); D[i] = q[0]; D[i + 1] = q[1]; D[i + 2] = q[2]; D[i + 3] = e ? (k ? 235 : 120) : k === 'pick' ? 70 : 0; if (k || S.map) { const s = sum[L + n] ||= [0, 0, 0, k ? c : '#cfdcff', n, k]; s[0] += x; s[1] += y; s[2]++; } }
  const c = cv(208, 258); c.getContext('2d').putImageData(im, 0, 0); ctx.drawImage(c, 0, 0, W, H);
  for (const s of Object.values(sum)) if (s[2] > 14) label(s[0] / s[2] * 2 - 14, s[1] / s[2] * 2 + 5, s[4] + (s[5] === 'miss' ? ' missed' : s[5] === 'extra' ? ' normal' : ''), s[3], .87);
}
function marks() {
  const c = S.c, { ser } = S;
  const L = PLANES[S.pl], near = p => Math.abs(L.at(p) - plane()) < 2;
  if (S.tap?.p && S.mode === 'cases' && ser === 'cta' && near(S.tap.p)) ring(...L.to(S.tap.p), S.step === 1 ? 'Your mark' : '', '#ffb938');
  if (S.point === 'occ' && c.occ) for (const p of c.occ) if (ser === 'cta' ? near(p) : ser === 'ct' && Math.abs(slice(p[2]) - S.z) < 1) ring(...(ser === 'cta' ? L : PLANES.ax).to(p), ser === 'ct' ? 'Dense artery' : 'Blocked here', '#ff6673');
}
/* ---------- viewer controls ---------- */
const PRE = { ct: [['Brain', 80, 40], ['Stroke', 40, 36], ['Bone', 1400, 600]], cta: [['Vessels', 600, 200], ['Brain', 120, 50]] };
function sync() {
  const { ser } = S; if (ser === 'cta') S.z = S.k >> 1; else if (ser !== '3d' && S.k >> 1 !== S.z) S.k = S.z * 2;
  const vol = ser === '3d', w = S.win[ser]; press($('ser'), ser); press($('mode'), S.mode); $('z').max = ser === 'cta' ? PLANES[S.pl].n - 1 : 27; $('z').value = ser === 'cta' ? plane() : S.z; $('plane').hidden = ser !== 'cta'; press($('plane'), S.pl);
  { const s = ser === 'cta' && S.pl === 'sag', [a, b] = document.querySelectorAll('.screen b'); a.textContent = s ? 'A' : 'R'; b.textContent = s ? 'P' : 'L'; $('scan').setAttribute('aria-label', `${ser === 'cta' ? { ax: 'Axial', cor: 'Coronal', sag: 'Sagittal' }[S.pl] + ' CTA' : 'Scan'} slice. Arrow keys change the slice.${markable() ? ' Shift and arrow keys move a cross, and Enter marks that point.' : ''}`); }
  $('zrow').hidden = vol; $('zt').textContent = ser === 'ctp' ? `Slice ${S.z + 1}` : 'Slice'; $('win').hidden = !w; $('view').hidden = !vol; $('pick').hidden = $('pt').hidden = ser !== 'ctp';
  if (w) { $('pre').replaceChildren(...PRE[ser].map(([t, a, b]) => el('button', { type: 'button', textContent: t, 'aria-pressed': a === w[0] && b === w[1], onclick: () => { S.win[ser] = [a, b]; sync(); } }))); const [a, b, c, d, e, f] = ser === 'cta' ? [80, 700, 10, 0, 400, 10] : w[0] > 150 ? [500, 2000, 50, 300, 900, 20] : [10, 150, 2, 10, 70, 1]; Object.assign($('ww'), { min: a, max: b, step: c }); Object.assign($('wl'), { min: d, max: e, step: f }); $('ww').value = w[0]; $('wl').value = w[1]; $('wwo').textContent = w[0]; $('wlo').textContent = w[1]; }
  press($('pick'), S.one); $('map').setAttribute('aria-pressed', scoring() ? !S.hide : S.map); $('map').textContent = scoring() ? 'Region outlines' : 'ASPECTS map'; $('map').hidden = ser !== 'ct'; for (const [i, b] of [...$('ser').children].entries()) b.disabled = i > 0 && S.mode === 'cases' && !S.res[0]; draw();
}
const go = o => { Object.assign(S, o); sync(); };
const setZ = v => { if (S.ser === 'cta') { setPlane(S.pl, v); sync(); } else go({ z: Math.max(0, Math.min(27, v)) }); }, step = d => { if (S.ser !== '3d') setZ((S.ser === 'cta' ? plane() : S.z) + d); };
$('ser').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const v = b.dataset.v; if (v === '3d') S.fly = S.point === 'occ'; go({ ser: v }); };
$('plane').onclick = e => { const b = e.target.closest('button'); if (b) go({ pl: b.dataset.v }); };
$('pick').onclick = e => { const b = e.target.closest('button'); if (b) go({ one: b.dataset.v }); };
$('z').oninput = e => setZ(+e.target.value); $('ww').oninput = e => { S.win[S.ser][0] = +e.target.value; sync(); }; $('wl').oninput = e => { S.win[S.ser][1] = +e.target.value; sync(); };
$('dn').onclick = e => { e.preventDefault(); step(-1); }; $('upb').onclick = e => { e.preventDefault(); step(1); };
$('map').onclick = () => go(scoring() ? { hide: !S.hide } : { map: !S.map });
$('view').onclick = async e => { const b = e.target.closest('button'); if (!b) return; const v = await three, k = b.dataset.v; if (k === 'in') v.zoom(.8); else if (k === 'out') v.zoom(1.25); else if (k === 'occ') v.toOcclusion(S.c.occ.at(-1)); else v.view(k); };
$('gl').onkeydown = async e => { const d = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.15], ArrowDown: [0, .15] }[e.key]; if (d && three) { e.preventDefault(); (await three).turn(...d); } };
$('scan').onkeydown = e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (d && !(e.shiftKey && markable())) { e.preventDefault(); step(d); } };
let roll = 0; $('scan').addEventListener('wheel', e => { if (e.ctrlKey) return; e.preventDefault(); roll += e.deltaY; if (Math.abs(roll) > 30) { step(roll < 0 ? 1 : -1); roll = 0; } }, { passive: false });
/* Marking from the keyboard. The arrow keys (with Shift where they alone change the slice) move a cross, and Enter marks that point just as a click would.
   Nothing shows until someone gets here with the keyboard. */
function keyMark(el, ready, shift = true) {
  let at = null; const cross = document.createElement('i'), tip = document.createElement('span'); cross.className = 'kcross'; tip.className = 'ktip'; cross.hidden = tip.hidden = true;
  tip.textContent = shift ? 'Shift and arrow keys: move the cross. Enter: mark.' : 'Arrow keys: move the cross. Enter: mark.'; el.parentElement.append(cross, tip);
  const hide = () => { at = null; cross.hidden = tip.hidden = true; }, help = () => { tip.hidden = !ready() || !el.matches(':focus-visible'); };
  el.addEventListener('focus', help); el.addEventListener('blur', hide); el.addEventListener('pointerdown', hide);
  el.addEventListener('keydown', e => {
    if (!ready()) return hide(); help();
    const d = e.shiftKey === shift && { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (d) { e.preventDefault(); at = at ? at.map((v, i) => Math.min(.99, Math.max(.01, v + d[i] * .015))) : [.5, .5]; cross.hidden = false; cross.style.left = el.offsetLeft + at[0] * el.offsetWidth + 'px'; cross.style.top = el.offsetTop + at[1] * el.offsetHeight + 'px'; }
    else if (e.key === 'Enter' && at) { e.preventDefault(); const r = el.getBoundingClientRect(); el.dispatchEvent(new MouseEvent('click', { clientX: r.left + at[0] * r.width, clientY: r.top + at[1] * r.height })); if (!ready()) hide(); }
  });
  return hide;
}
const markable = () => S.ser === 'cta' || S.ser === 'ctp' || S.ser === 'ct' && scoring();
keyMark($('scan'), markable);
$('scan').onclick = async e => {
  const b = $('scan').getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W, y = (e.clientY - b.top) / b.height * H;
  if (S.ser === 'ctp') { const f = frames().find(([a, c, w]) => x >= a && x < a + w && y >= c && y < c + w * 258 / 208); if (f) { S.at = [Math.max(1, Math.min(206, (x - f[0]) / f[2] * 208 | 0)), Math.max(1, Math.min(256, (y - f[1]) / f[2] * 208 | 0))]; draw(); } return; }
  if (S.ser === 'cta') { const p = PLANES[S.pl].from(x, y, plane()), pl = S.pl, k = plane(); linkTo(p); setPlane(pl, k); if (S.mode === 'cases' && S.step === 1 && !S.res[1]) { S.tap = { view: pl === 'ax' ? 'cta' : pl, x, y, k, p }; panel(); } draw(); return; }
  if (S.mode !== 'cases') return;
  if (S.step === 0 && !S.res[0] && S.ser === 'ct') { const r = await tile(S.c.id + '-reg', S.z, 208, 258), i = ((y / 2 | 0) * 208 + (x / 2 | 0)) * 4; if (r[i]) pick(REGIONS[Math.round(r[i] / 20)], r[i + 1] > 127 ? 'L' : 'R'); }
};
function pick(n, side = S.side) { if (side !== S.side) { S.side = side; S.picks = []; } S.picks = S.picks.includes(n) ? S.picks.filter(p => p !== n) : [...S.picks, n]; panel(); draw(); }

/* ---------- cases ---------- */
const open = c => { Object.assign(S, { c, step: 0, res: [], picks: [], side: 'L', tap: null, seg: '', fly: false, marks: [], point: '', map: false, hide: false, ser: 'ct', z: 11, k: 13, pl: 'ax', cor: 38, sag: 27, one: 'all', at: null, win: { ct: [40, 36], cta: [600, 200] } }); strip(); panel(); sync(); };
const strip = () => $('strip').replaceChildren(...(S.mode === 'cases' ? CASES.map((c, i) => el('button', { type: 'button', 'aria-pressed': c === S.c, onclick: () => open(c) }, `Case ${i + 1}`, done[c.id] ? el('small', {}, done[c.id]) : null)) : []));
const btn = (t, f, cls = '', dis = false) => el('button', { type: 'button', textContent: t, onclick: f, className: cls, disabled: dis });
const TITLES = ['Score early ischemic change', 'Look for a blocked artery', 'Read the perfusion maps'];
function grade(i, r) { S.res[i] = r; if (i === 2) finish(); panel(); sync(); }
const record = () => window.Neurountangled?.load(Object.entries(done).map(([k, v]) => [k, v.split('/')[0] / v.split('/')[1]])); record();
function finish() { window.Neurountangled?.tried?.(S.c.id, total(S.res) / full); done[S.c.id] = `${total(S.res)}/${full}`; record(); try { localStorage.setItem('stroke-ct-scores-4', JSON.stringify(done)); } catch { /* private mode */ } strip(); }
const next = i => { S.step = i; S.marks = []; S.point = ''; if (i === 1) Object.assign(S, { ser: 'cta', k: 13 }); if (i === 2) Object.assign(S, { ser: 'ctp', z: S.c.z, one: 'all', at: null }); panel(); sync(); };
const say = (ok, t) => el('p', {}, el('b', { className: ok ? 'ok' : 'bad', textContent: ok ? 'Correct. ' : 'Not quite. ' }), t);
const DO = [
  () => [el('p', { className: 'hint', textContent: 'Tap each region that is newly dark or has lost the difference between gray and white matter. You can also use the buttons. Do not count old infarcts or chronic white matter change. Check both levels. If you see no change, leave the score at 10. The other scans open after you score the CT.' }),
    el('div', { className: 'sc' }, el('div', { className: 'score' }, String(aspects(S.picks)), el('small', {}, ' of 10')), el('div', { className: 'seg', role: 'group', 'aria-label': 'Side of the brain' }, ...['R', 'L'].map(v => el('button', { type: 'button', 'aria-pressed': S.side === v, textContent: v === 'L' ? 'Left brain' : 'Right brain', onclick: () => { S.side = v; S.picks = []; panel(); draw(); } })))),
    el('div', { className: 'chips' }, ...REGIONS.slice(1).map((n, i) => el('button', { type: 'button', textContent: n, title: NAME[n], 'aria-label': NAME[n], 'aria-pressed': S.picks.includes(n), onclick: () => { S.z = i < 7 ? (S.z > 9 && S.z < 13 ? S.z : 11) : S.z > 14 && S.z < 18 ? S.z : 16; S.ser = 'ct'; pick(n); sync(); } }))),
    el('div', { className: 'btns' }, btn('Check my score', () => { const g = gradeAspects(S.c, S.side, S.picks); S.marks = [['hit', g.hit], ['miss', g.miss], ...(g.wrongSide ? [] : [['extra', g.extra]])]; S.marks.side = S.c.side || S.side; const f = g.miss[0] || g.hit[0]; if (f) S.z = REGIONS.indexOf(f) > 7 ? 16 : 11; S.ser = 'ct'; grade(0, { ...g, ok: g.pts === 2 }); }, 'go'))],
  () => [el('p', { className: 'hint', textContent: 'Tap the point where the artery stops, in any CTA plane or on the reconstruction. Compare the two sides. A tap also moves the other planes to that point, and the blue ticks at the edges show where they cut. Then name the artery that is blocked there.' }), el('div', { className: 'chips segs', role: 'group', 'aria-label': 'Blocked artery' }, ...Object.entries(SEGS).map(([k, t]) => el('button', { type: 'button', textContent: t, 'aria-pressed': S.seg === k, onclick: () => { S.seg = k; panel(); } }))), el('div', { className: 'btns' }, btn(!S.tap ? 'Tap the scan to mark it' : S.seg ? 'Check my mark' : 'Name the artery', () => artery(S.tap), 'go', !S.tap || !S.seg), btn('No occlusion seen on this CTA', () => artery('none')))],
  () => [el('p', { className: 'hint', textContent: 'Compare the two sides on all four maps, then open the Core map. Pink stripes mark the estimated core and green the rest of the slow tissue. Go through the slices. How does the core compare with the whole slow area? The halfway line in the answers is this page\'s own, for describing the maps. It is not a cutoff from a trial or a guideline.' }), el('div', { className: 'btns' }, ...PERF.map((t, i) => btn(t, () => { const ok = i === mismatch([S.c.vol.core, S.c.vol.t6]); grade(2, { ok, pick: i, pts: ok ? 1 : 0 }); })))],
];
function artery(t) { S.tap = t; const g = gradeArtery(S.c, t); S.point = 'occ'; if (S.c.occ) { if (S.ser !== '3d') S.ser = 'cta'; linkTo(S.c.occ.at(-1)); S.fly = true; } const none = t === 'none', near = g.ok, named = !none && gradeName(S.c, S.seg, g.wrongSide), pts = none ? (near ? 2 : 0) : near + named; grade(1, { ...g, near, named, none, pts, ok: pts === 2 }); }
/* the case's measurements */
function numbers() {
  const { vol: v, val: m } = S.c, n = Math.round, names = { core: 'Core', slow: 'Slow tissue', other: v.t6 ? 'Same area, other side' : 'Brain tissue' };
  return el('div', { className: 'nums' }, table(['Estimated volume', 'mL'], [['Core (CBF under 30% of normal)', n(v.core)], ['CBF under 38% of normal', n(v.cbf38)], ['Tmax over 4 seconds', n(v.t4)], ['Tmax over 6 seconds', n(v.t6)], ['Tmax over 8 seconds', n(v.t8)], ['Tmax over 10 seconds', n(v.t10)], ['Mismatch (Tmax over 6, minus core)', n(v.t6) - n(v.core)]]),
    v.t6 ? el('p', {}, `Mismatch ratio ${v.core >= 2 ? (v.t6 / v.core).toFixed(1) : 'not reliable, because the core is under 2 mL'}. Hypoperfusion intensity ratio ${(v.t10 / v.t6).toFixed(2)} (Tmax over 10 divided by Tmax over 6). A higher value suggests poorer collaterals, but only indirectly.`) : el('p', { textContent: 'The ratios are not defined, because no tissue has a Tmax over 6 seconds.' }),
    table(['Average', 'CBF\nmL/100 g/min', 'CBV\nmL/100 g', 'MTT\nseconds', 'Tmax\nseconds'], Object.keys(names).filter(k => m[k]).map(k => [names[k], ...m[k].map(x => x.toFixed(1))])), el('p', { className: 'small', textContent: `Research estimates, measured in advance from the full maps for this page on a 0.9 × 0.9 × 1 mm grid and shown to the nearest mL. ${S.c.range ? `Normal is the average flow on the other side, ${S.c.ref} mL/100 g/min. If that were 10% lower or higher, the core would be ${n(S.c.range[0])} to ${n(S.c.range[1])} mL. ` : ''}That range covers only one source of error. Movement, a scan that stops too early, slow or spread-out arrival of contrast, old infarcts, narrowing on both sides and the software can shift the core further.` }));
}
const shortCite = t => { const a = t.split('. ')[0].replace(/ \p{Lu}{1,3}(?=,|$)/gu, '').replace(/, et al$/, ' et al.').replace(', ', ' and '); return `${a}, ${(t.match(/\. ((?:19|20)\d\d)(?=[;:.]|$)/) || [])[1]}`; };
const cite = i => el('a', { href: SOURCES[i][1], textContent: shortCite(SOURCES[i][0]) });
const list = a => a.map(n => `${NAME[n]} (${n})`).join(', ');
const TOLD = [
  r => [say(r.ok, r.yours === r.right && !r.ok ? `The total of ${r.right} is right, but the regions differ.` : `You scored ${r.yours}. The answer is ${r.right}.`), r.wrongSide ? el('p', { textContent: `The change is on the ${S.c.side === 'L' ? 'left' : 'right'} side of the brain.` }) : null, r.miss.length ? el('p', { textContent: `Missed: ${list(r.miss)}.` }) : null, r.extra.length && !r.wrongSide ? el('p', { textContent: `Marked but normal: ${list(r.extra)}.` }) : null, el('p', { textContent: S.c.ct }), el('p', { className: 'small' }, 'ASPECTS is a judgment, and trained readers often differ. When 15 clinicians scored 30 scans, agreement on the exact score was only slight to moderate (', cite(9), ').')],
  r => [say(r.ok, S.c.none ? 'No occlusion is identified on this CTA.' : S.c.artery), r.none || S.c.none ? null : el('p', { textContent: `Place: ${r.near ? 'correct' : 'not correct'}. Name: ${r.named ? 'correct' : `not correct${r.wrongSide ? ', because the mark is on the other side' : `, you chose ${SEGS[S.seg]}`}`}.${S.c.seg.length > 1 ? ' The block sits at the border of two segments, so either name is accepted.' : ''}` }), r.wrongSide ? el('p', { textContent: 'Your mark is on the other side of the brain.' }) : null, r.mm != null ? el('p', { textContent: `Your mark is ${r.mm} mm from the dataset's mark, which sits on the last filled part of the artery, just before the block.${r.near && r.mm > 6 ? ' That is close enough to count, but check that you had this segment in mind and not a neighbor.' : ''}` }) : null, el('p', { textContent: S.c.cta }), S.c.occ && S.ser !== '3d' ? el('div', { className: 'btns' }, btn('See it on the reconstruction', () => { S.fly = true; go({ ser: '3d' }); panel(); })) : null],
  r => [say(r.ok, PERF[mismatch([S.c.vol.core, S.c.vol.t6])] + '.'), el('p', { textContent: S.c.ctp }), S.c.mri != null ? el('p', { textContent: `Infarct on the follow-up MRI, 2 to 9 days later: ${S.c.mri} mL. The MRI was done after treatment, so it shows the final infarct and not the core at the time of the CT.` }) : null, numbers()],
];
/* What was overlooked, the blocked artery first. */
function debrief() {
  const c = S.c, d = DEBRIEFS[c.id], [e, a, p] = S.res, low = t => t[0].toLowerCase() + t.slice(1), best = mismatch([c.vol.core, c.vol.t6]);
  const missed = !a.ok ? c.none ? 'Nothing is blocked, and you called an occlusion. Follow an artery past the point before you say that it stops.'
      : a.none ? `The blocked artery. You saw no occlusion, but there is one: ${low(c.artery)}`
      : !a.near ? `The place of the block${a.wrongSide ? ', which is on the other side' : ''}: ${low(c.artery)}` : `The name of the artery. You marked the right place and called it “${SEGS[S.seg]}”.`
    : e.wrongSide ? 'The side of the early change on CT. Compare left with right in every region.'
    : e.miss.length ? `Early change on CT: ${list(e.miss)}.`
    : !p.ok ? `The proportions on the maps. You chose “${low(PERF[p.pick])}”, and the better reading is “${low(PERF[best])}”.`
    : e.extra.length ? `Nothing, but you called ${e.extra.length === 1 ? 'a normal region' : 'normal regions'} abnormal: ${list(e.extra)}.` : 'Nothing. You read all three scans correctly.';
  return window.Neurountangled?.debrief?.({ id: c.id, most: d.most, missed, other: d.other, skills: { early: e.pts > 0, artery: a.ok, perfusion: p.ok }, to: d.to });
}
function panel() {
  const P = $('panel'); if (S.mode === 'learn') return learn(P); const n = 3, end = S.res.filter(Boolean).length === n, i = CASES.indexOf(S.c);
  const steps = TITLES.slice(0, n).map((t, k) => { const r = S.res[k], on = k === S.step || r; return el('div', { className: 'step' + (on ? '' : ' shut') }, el('h3', {}, t, r ? el('span', { className: r.ok ? 'ok' : 'bad', textContent: r.ok ? 'Correct' : r.pts ? 'Close' : 'Review' }) : null), ...(r ? TOLD[k](r) : on ? DO[k]() : []).filter(Boolean), r && k === S.step && !end ? el('div', { className: 'btns' }, btn('Next: ' + TITLES[k + 1].toLowerCase(), () => next(k + 1), 'go')) : null); });
  P.replaceChildren(el('h2', { textContent: S.c.who }), ...steps, ...(end ? [el('div', { className: 'total' }, ...[el('div', { className: 'score' }, done[S.c.id].replace('/', ' of ')), el('p', { textContent: 'ASPECTS counts two points and perfusion one. The artery counts two: one for the place and one for the name.' }), debrief(), el('div', { className: 'btns' }, i < CASES.length - 1 ? btn('Next case', () => open(CASES[i + 1]), 'go') : null, btn('Read it again', () => open(S.c)))].filter(Boolean))] : []));
}
/* ---------- lessons ---------- */
function learn(P) {
  P.replaceChildren(el('h2', { textContent: 'What to look for' }), el('div', { className: 'list' }, ...LESSONS.flatMap((l, i) => [el('button', { type: 'button', textContent: l.t, 'aria-pressed': i === S.lesson, onclick: () => lesson(i) }), i === S.lesson ? el('div', {}, l.p, l.ref != null ? el('p', { className: 'small' }, 'Source: ', ...[l.ref].flat().flatMap((r, k) => [k ? '; ' : null, cite(r)].filter(Boolean))) : null) : null].filter(Boolean))));
}
function lesson(i) { const l = LESSONS[i], c = CASES.find(x => x.id === l.c); Object.assign(S, { lesson: i, c, ser: l.s, z: l.z ?? S.z, k: l.k ?? S.k, pl: 'ax', one: l.m || 'all', at: null, map: !!l.map, res: [], tap: null, fly: true, point: l.arrow ? 'occ' : '', marks: l.show ? [['show', l.show]] : [] }); if (l.w) S.win.ct = [...l.w]; S.marks.side = c.side; panel(); sync(); }
$('mode').onclick = e => { const v = e.target.closest('button')?.dataset.v; if (!v || v === S.mode) return; S.mode = v; if (v === 'learn') { strip(); lesson(S.lesson); } else open(CASES.find(c => !done[c.id]) || CASES[0]); };
$('src').append(...SOURCES.map(s => el('li', {}, s[0] + '. ', el('a', { href: s[1], textContent: s[1].replace('https://doi.org/', 'doi:') }))));
window.reader = { S, open, lesson, next, pick, CASES, LESSONS };
strip(); lesson(0); document.fonts?.ready.then(draw);
