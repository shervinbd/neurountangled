/* Scan viewer: CT and CT angiogram sheets, and catheter angiograms shown as admission, now, after treatment. */
import { SCANS } from './scans.js?v=20261231titles';
const $ = i => document.getElementById(i), files = {};
/* The offline copy carries the scans inside the page as base64. */
const blob = n => { const d = globalThis.SCAN_DATA?.[n]; return d ? Promise.resolve(new Blob([Uint8Array.from(atob(d), c => c.charCodeAt(0))], { type: 'image/webp' })) : fetch(`scans/${n}.webp`).then(r => { if (!r.ok) throw Error(r.status); return r.blob(); }); };
const load = n => files[n] ||= blob(n).then(b => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })).catch(e => { delete files[n]; throw e; });
const PRE = { ct: [['Brain', 80, 40], ['Blood', 120, 60], ['Narrow', 40, 38]], cta: [['Vessels', 500, 200], ['Wide', 760, 280]] };
const V = { c: null, open: [], cur: 0, mark: false, tap: null, pin: null }; let job = 0;
export function reset(c) { V.c = c; V.open = []; V.cur = 0; V.mark = false; V.tap = V.pin = null; $('viewer').hidden = true; job++; load(c.ct).catch(() => {}); load(c.cta).catch(() => {}); }
export function show(k) {
  const c = V.c; let i = V.open.findIndex(o => o.k === k || k === 'dsa2' && o.k === 'dsa');
  if (i < 0) { const o = { ct: { k, t: 'CT', kind: 'ct', f: c.ct, z: c.cz, note: c.id === 'c4' ? 'Real scan. The dataset removed the skull to protect privacy.' : 'Real scan from another person. The story is invented.' }, cta: { k, t: 'CT angiogram', kind: 'cta', f: c.cta, z: 18, note: c.same ? 'Same person as the CT.' : 'This CT angiogram comes from a different person than the CT.' },
      inf: { k, t: 'Follow-up CT', kind: 'ct', f: 'inf', z: 11, note: 'An example from another person: low density in both frontal lobes near the midline, the anterior cerebral territory. The place may differ from this patient.' }, dsa: { k: 'dsa', t: 'Catheter angiogram', kind: 'dsa', f: c.art, z: 1, n: 2, note: 'One other person with vasospasm, seen from the front. Compare the arteries with those at admission.' } }[k === 'dsa2' ? 'dsa' : k]; if (o.kind !== 'dsa') { o.n = SCANS[o.f].n; o.win = PRE[o.kind][0].slice(1); } i = V.open.push(o) - 1; }
  if (k === 'dsa2') { V.open[i].n = 3; V.open[i].z = 2; } V.cur = i; $('viewer').hidden = false; sync();
}
export const setTap = f => { V.tap = f; $('scan').classList.toggle('tap', !!f); if (f && V.open[V.cur]) sync(); };
export function reveal() { V.mark = true; const i = V.open.findIndex(o => o.k === 'cta'), m = V.c.mark; if (i >= 0 && m) { V.cur = i; V.open[i].z = m[2]; } V.pin = null; sync(); }
const seg = (t, on, f) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-pressed', on); b.onclick = f; return b; };
function sync() {
  const o = V.open[V.cur]; if (!o) return; $('ser').replaceChildren(...V.open.map((x, i) => seg(x.t, i === V.cur, () => { V.cur = i; sync(); })));
  $('z').max = o.n - 1; $('z').value = o.z; $('win').hidden = o.kind === 'dsa'; $('zrow').hidden = o.kind === 'dsa'; $('steps').hidden = o.kind !== 'dsa'; $('note').textContent = o.note; $('scan').setAttribute('aria-label', `Scan slice. Arrow keys change the slice.${markable() ? ' Shift and arrow keys move a cross, and Enter marks that point.' : ''}`);
  if (o.kind === 'dsa') $('steps').replaceChildren(...['Admission', 'Now', 'After treatment'].slice(0, o.n).map((t, i) => seg(t, i === o.z, () => { o.z = i; sync(); })));
  else $('win').replaceChildren(...PRE[o.kind].map(([t, a, b]) => seg(t, a === o.win[0], () => { o.win = [a, b]; sync(); })));
  draw();
}
const move = d => { const o = V.open[V.cur]; if (!o) return; o.z = Math.max(0, Math.min(o.n - 1, o.z + d)); sync(); };
const wait = t => { $('wait').hidden = !t; $('wait').textContent = t; };
async function draw() {
  const me = ++job, o = V.open[V.cur], cn = $('scan'), late = setTimeout(() => { if (me === job) wait('Loading the scan'); }, 120);
  try {
    const im = await load(o.kind === 'dsa' ? `${o.f}-${o.z}` : o.f); if (me !== job) return; clearTimeout(late); wait('');
    const x = cn.getContext('2d', { willReadFrequently: true });
    if (o.kind === 'dsa') { cn.width = cn.height = 880; x.fillStyle = '#000'; x.fillRect(0, 0, 880, 880); const k = Math.min(880 / im.width, 880 / im.height), w = im.width * k, h = im.height * k; x.imageSmoothingQuality = 'high'; x.drawImage(im, (880 - w) / 2, (880 - h) / 2, w, h); $('lvl').textContent = ''; side(V.c.art === 'a26' || V.c.art === 'a12' ? ['R', ''] : ['', 'L']); return; }
    const { S, lo, st } = SCANS[o.f], t = document.createElement('canvas'); t.width = t.height = S; const y = t.getContext('2d', { willReadFrequently: true }); y.drawImage(im, o.z % 6 * S, (o.z / 6 | 0) * S, S, S, 0, 0, S, S);
    const p = y.getImageData(0, 0, S, S), D = p.data, [ww, wl] = o.win, a = lo - (wl - ww / 2); for (let i = 0; i < D.length; i += 4) D[i] = D[i + 1] = D[i + 2] = D[i] ? (D[i] * st + a) / ww * 255 : 0;
    y.putImageData(p, 0, 0); cn.width = cn.height = S * 2; x.imageSmoothingQuality = 'high'; x.drawImage(t, 0, 0, S * 2, S * 2);
    const m = V.c.mark; if (o.k === 'cta' && V.mark && m && Math.abs(m[2] - o.z) < 3) ring(x, m[0], m[1], m[3], '#4be08a'); if (o.k === 'cta' && V.pin && V.pin[2] === o.z) ring(x, V.pin[0], V.pin[1], 12, '#ffc46b');
    $('lvl').textContent = `Slice ${o.z + 1} of ${o.n}`; side(['R', 'L']);
  } catch { clearTimeout(late); if (me === job) wait('The scan could not be loaded. Check the connection, then change the slice to try again.'); }
}
const side = ([r, l]) => { $('sr').textContent = r; $('sl').textContent = l; };
const ring = (x, a, b, r, c) => { x.strokeStyle = c; x.lineWidth = 4; x.beginPath(); x.arc(a * 2, b * 2, r * 2, 0, 7); x.stroke(); };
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
const markable = () => !!V.tap && V.open[V.cur]?.k === 'cta';
keyMark($('scan'), markable);
$('scan').onclick = e => { const o = V.open[V.cur]; if (!V.tap || o?.k !== 'cta') return; const b = $('scan').getBoundingClientRect(), S = SCANS[o.f].S, k = S / Math.min(b.width, b.height), px = [(e.clientX - b.left - (b.width - S / k) / 2) * k, (e.clientY - b.top - (b.height - S / k) / 2) * k], m = V.c.mark;
  const hit = !!m && Math.hypot(px[0] - m[0], px[1] - m[1]) <= m[3] + 6 && Math.abs(o.z - m[2]) <= 4; if (!hit) { V.pin = [...px, o.z]; draw(); } V.tap(hit); };
$('z').oninput = e => { V.open[V.cur].z = +e.target.value; sync(); }; $('dn').onclick = () => move(-1); $('upb').onclick = () => move(1);
$('scan').onkeydown = e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (d && !(e.shiftKey && markable())) { e.preventDefault(); move(d); } };
let roll = 0; $('scan').addEventListener('wheel', e => { if (e.ctrlKey) return; e.preventDefault(); roll += e.deltaY; if (Math.abs(roll) > 30) { move(roll < 0 ? 1 : -1); roll = 0; } }, { passive: false });
