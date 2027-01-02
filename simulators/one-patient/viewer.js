/* CT, CT angiogram, perfusion and MRI viewer. Scans are sheets of slices, seven to a row. Based on the viewer of the Code stroke simulator. */
const $ = i => document.getElementById(i), CT = { w: 416, h: 516, n: 28 }, MR = { w: 208, h: 258, n: 22 };
const files = {}, tiles = new Map();
export const file = n => files[n] ||= fetch(`scans/${n}.webp`).then(r => { if (!r.ok) throw Error(r.status); return r.blob(); }).then(b => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })).catch(e => { delete files[n]; throw e; });
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
async function tile(n, z, w, h) {
  const k = `${n}/${z}`; if (tiles.has(k)) return tiles.get(k);
  const im = await file(n), x = cv(w, h).getContext('2d', { willReadFrequently: true }); x.drawImage(im, z % 7 * w, (z / 7 | 0) * h, w, h, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data; if (tiles.size > 120) tiles.clear(); tiles.set(k, d); return d;
}
const RAMP = [[0, 0, 0], [28, 20, 120], [0, 110, 220], [0, 190, 150], [120, 215, 40], [250, 225, 30], [250, 130, 20], [220, 20, 30]];
const color = v => { const t = Math.min(.9999, Math.max(0, v)) * 7, i = t | 0; return RAMP[i].map((a, j) => a + (RAMP[i + 1][j] - a) * (t - i)); };
const NAME = { ct: 'CT', cta: 'CT angiogram', ctp: 'Perfusion', dwi: 'DWI', adc: 'ADC map' };
const PRE = { ct: [['Brain', 80, 40], ['Stroke', 40, 36], ['Blood', 60, 50]], cta: [['Vessels', 600, 200], ['Brain', 120, 50]] };
const V = { open: [], ser: '', z: { ct: 11, cta: 11, mr: 11 }, win: { ct: [80, 40], cta: [600, 200] }, mri: 's', mark: null, pick: null }; let job = 0;
const slot = () => V.ser === 'cta' ? 'cta' : V.ser === 'dwi' || V.ser === 'adc' ? 'mr' : 'ct', count = () => ({ cta: 56, mr: MR.n, ct: CT.n })[slot()], geo = () => slot() === 'mr' ? MR : CT;
/* where the M1 stops: pixel and angiogram slice, from the dataset's own expert mark */
export const CLOT = [255.6, 212.9, 14];
export function show(open, ser = open.at(-1), o = {}) { V.open = open; V.ser = ser; V.mark = null; V.pick = null; Object.assign(V, o); sync(); }
/* f(x, y, slice) in scan pixels; returns nothing. */
export const aim = f => { V.pick = f; $('scan').classList.toggle('aim', !!f); if (f) sync(); };
export const mark = m => { V.mark = m; if (m) V.z[slot()] = m[2]; sync(); };
/* Is the point inside the infarct, within about 5 mm? */
export async function inLesion(x, y, z) { const d = await tile('mri-' + V.mri, z, MR.w, MR.h); return d[((y | 0) * MR.w + (x | 0)) * 4 + 2] > 128; }
export const PEAK = { s: 12, m: 2, l: 9 };
export async function lesionAt(z) { const d = await tile('mri-' + V.mri, z, MR.w, MR.h); let n = 0, a = 0, b = 0; for (let i = 0; i < MR.w * MR.h; i++) if (d[i * 4 + 2] > 128) { n++; a += i % MR.w; b += i / MR.w | 0; } return n ? [a / n, b / n, z] : null; }
const button = (t, on, f) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-pressed', on); b.onclick = f; return b; };
function sync() {
  const { ser } = V; if (!ser) return; const w = V.win[ser];
  $('ser').replaceChildren(...V.open.map(k => button(NAME[k], k === ser, () => { V.ser = k; sync(); })));
  $('z').max = count() - 1; $('z').value = V.z[slot()]; $('win').hidden = !w;
  if (w) $('win').replaceChildren(...PRE[ser].map(([t, a, b]) => button(t, a === w[0], () => { V.win[ser] = [a, b]; sync(); })));
  draw();
}
const move = d => { const k = slot(); V.z[k] = Math.max(0, Math.min(count() - 1, V.z[k] + d)); sync(); };
async function draw() {
  const me = ++job, { ser } = V, g = geo(), z = V.z[slot()], cn = $('scan'), x = cn.getContext('2d'), late = setTimeout(() => { if (me === job) wait('Loading the scan'); }, 120);
  try {
    let d, e; if (ser === 'ctp') [d, e] = await Promise.all([tile('pa', z, 208, 258), tile('pb', z, 208, 258)]);
    else d = ser === 'ct' ? await tile('ct', z, g.w, g.h) : ser === 'cta' ? await tile(`cta${z > 27 ? 1 : 0}`, z % 28, g.w, g.h) : await tile('mri-' + V.mri, z, g.w, g.h);
    if (me !== job) return; clearTimeout(late); wait('');
    const k = 832 / g.w; cn.width = 832; cn.height = 1032; x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, g.w, g.h); x.imageSmoothingQuality = 'high';
    if (ser === 'ctp') maps(x, d, e); else {
      const im = new ImageData(g.w, g.h), D = im.data, [ww, wl] = V.win[ser] || [], lo = wl - ww / 2;
      for (let i = 0; i < D.length; i += 4) { D[i] = D[i + 1] = D[i + 2] = ser === 'dwi' ? d[i] * 1.5 : ser === 'adc' ? d[i + 1] * 1.25 : ((ser === 'ct' ? d[i] - 40 : d[i] + d[i + 1] * 256 - 100) - lo) / ww * 255; D[i + 3] = 255; }
      const t = cv(g.w, g.h); t.getContext('2d').putImageData(im, 0, 0); x.drawImage(t, 0, 0);
    }
    const m = V.mark; x.setTransform(2, 0, 0, 2, 0, 0);
    if (m && Math.abs(m[2] - z) < 2 && ser === m[4]) { const s = 416 / g.w, a = m[0] * s, b = m[1] * s; x.strokeStyle = '#ff9d66'; x.lineWidth = 2.5; x.beginPath(); x.arc(a, b, m[5] || 15, 0, 7); x.stroke(); text(x, Math.min(a + (m[5] || 15) + 6, 416 - 8 * m[3].length), b - 18, m[3]); }
    $('lvl').textContent = `${NAME[ser]}, slice ${z + 1} of ${count()}. Scan patient ${(ser === 'dwi' || ser === 'adc') && V.mri !== 's' ? 'B' : 'A'}`; cn.setAttribute('aria-label', `${NAME[ser]} slice ${z + 1} of ${count()}. Arrow keys change the slice.${V.pick ? ' Shift and arrow keys move a cross, and Enter marks that point.' : ''}`);
  } catch { clearTimeout(late); if (me === job) wait('The scan could not be loaded. Change the slice to try again.'); }
}
const text = (x, a, b, t) => { x.font = '600 15px "Figtree",sans-serif'; const w = x.measureText(t).width + 12; a = Math.min(a, 416 - w); x.fillStyle = '#05070ce0'; x.fillRect(a, b - 15, w, 22); x.fillStyle = '#ffb48a'; x.fillText(t, a + 6, b + 1); };
const wait = t => { $('wait').hidden = !t; $('wait').textContent = t; };
function maps(x, a, b) {
  const put = (kind, px) => { const im = new ImageData(208, 258), o = im.data;
    for (let i = 0; i < o.length; i += 4) { let c = [0, 0, 0]; if (kind) { const v = a[i + 2]; if (v) c = color((v - 1) / 254 * 20 / 12); } else { const v = a[i]; if (v) { const k = b[i + 1], q = Math.min(255, (v - 1) / 254 * 80 * 3 + 24); c = k > 150 ? [235, 60, 150] : k > 50 ? [60, 190, 110] : [q, q, q]; } } o[i] = c[0]; o[i + 1] = c[1]; o[i + 2] = c[2]; o[i + 3] = 255; }
    const t = cv(208, 258); t.getContext('2d').putImageData(im, 0, 0); x.drawImage(t, px, 110, 208, 258); };
  put(1, 0); put(0, 208); text(x, 6, 100, 'Delay (Tmax)'); text(x, 214, 100, 'Core and slow tissue');
  const g = x.createLinearGradient(20, 0, 180, 0); RAMP.forEach((c, i) => g.addColorStop(i / 7, `rgb(${c})`)); x.fillStyle = g; x.fillRect(20, 384, 160, 7); x.fillStyle = '#fff'; x.font = '500 13px "Figtree",sans-serif'; x.fillText('0', 20, 406); x.fillText('12+ seconds', 112, 406);
  x.fillStyle = '#eb3c96'; x.fillRect(222, 382, 12, 12); x.fillStyle = '#3cbe6e'; x.fillRect(222, 402, 12, 12); x.fillStyle = '#fff'; x.fillText('Flow under 30%', 240, 393); x.fillText('Tmax over 6 seconds', 240, 413);
}
$('z').oninput = e => { V.z[slot()] = +e.target.value; sync(); };
$('dn').onclick = () => move(-1); $('upb').onclick = () => move(1);
$('scan').onkeydown = e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (d && !(e.shiftKey && V.pick)) { e.preventDefault(); move(d); } };
/* Marking from the keyboard. The arrow keys (with Shift where they alone change the slice) move a cross, and Enter marks that point just as a click would.
   Nothing shows until someone gets here with the keyboard. */
export function keyMark(el, ready, shift = true) {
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
keyMark($('scan'), () => !!V.pick);
$('scan').onclick = e => { if (!V.pick) return; const r = $('scan').getBoundingClientRect(), g = geo(); V.pick((e.clientX - r.left) / r.width * g.w, (e.clientY - r.top) / r.height * g.h, V.z[slot()], V.ser); };
let roll = 0; $('scan').addEventListener('wheel', e => { if (e.ctrlKey) return; e.preventDefault(); roll += e.deltaY; if (Math.abs(roll) > 30) { move(roll < 0 ? 1 : -1); roll = 0; } }, { passive: false });
