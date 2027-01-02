/* Plays the catheter angiograms. Each run is a sheet of 12 frames, 4 to a row, shown front and side together.
   The pictures are never cropped, recolored or drawn on: marks sit in their own layer above them. */
import { keyMark } from './viewer.js?v=20261231side';
const $ = i => document.getElementById(i); let t = 0, timer = 0, pick = null;
const src = u => window.fileURL ? window.fileURL(u) : u, still = matchMedia('(prefers-reduced-motion: reduce)');
export const SPOT = { C: [57, 53], S: [40, 57] };
const draw = () => { for (const i of document.querySelectorAll('#dsa img')) i.style.transform = `translate(${-(t % 4) * 25}%,${-(t / 4 | 0) * 100 / 3}%)`; $('fr').value = t; };
export const stop = () => { clearInterval(timer); timer = 0; $('play').textContent = 'Play'; };
export function play() { stop(); $('play').textContent = 'Pause'; if (t > 10) t = 0; draw(); timer = setInterval(() => { t++; draw(); if (t > 10) stop(); }, 420); }
export function show(run, name) {
  stop(); marks(); t = still.matches ? 3 : 0; $('dsaname').textContent = name;
  for (const v of 'CS') { const i = $('im' + v); i.src = src(`runs/${run}${v}.webp`); i.alt = `${name}, ${v === 'C' ? 'front' : 'side'} view`; } draw(); if (!still.matches) play();
}
export const aim = f => {
  pick = f; $('dsa').classList.toggle('aim', !!f);
  for (const v of 'CS') { const b = $('sh' + v); if (f) { b.tabIndex = 0; b.setAttribute('role', 'button'); b.setAttribute('aria-label', `${v === 'C' ? 'Front' : 'Side'} view. Arrow keys move a cross, and Enter marks that point.`); } else for (const a of ['tabindex', 'role', 'aria-label']) b.removeAttribute(a); }
};
export const near = (v, x, y) => Math.hypot(x - SPOT[v][0], y - SPOT[v][1]) <= 8;
export function marks(on) { for (const v of 'CS') { const m = $('mk' + v); m.hidden = !on; m.style.left = SPOT[v][0] + '%'; m.style.top = SPOT[v][1] + '%'; } }
$('play').onclick = () => timer ? stop() : play(); $('fr').oninput = e => { stop(); t = +e.target.value; draw(); };
for (const v of 'CS') keyMark($('sh' + v), () => !!pick, false);
for (const v of 'CS') $('sh' + v).onclick = e => { if (!pick) return; const r = $('sh' + v).getBoundingClientRect(); pick(v, (e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100); };
