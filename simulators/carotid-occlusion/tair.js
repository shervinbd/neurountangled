import { el, btn, press, put } from './dom.js?v=20261231side';
import { clamp } from './model.js?v=20261231side';
/* Whole CT angiograms from the TAIR project, to scroll in three planes. One sheet per scan: 180 axial slices, 10 in a row. */
const W = 200, H = 170, N = 180, COLS = 10, BASE = 59, TALL = 1 / .6; /* pixels are 0.6 mm wide and slices 1 mm apart */
const SIZE = [W, H, N], START = [100, 75, 100], SLAB = 5, SHARP = 3, GAP = 16, ZOOM = 2.5, STEP = 40;
const LOOK = { Arteries: [-60, 540], Calcium: [0, 750] };
const from = (mm, a, b, zero) => { const v = Math.round(Math.abs(mm)); return v ? `${v} mm ${mm > 0 ? a : b}` : zero; };
/* Each plane: the axis it scrolls along, the axes across and down the picture, how tall a pixel is, and what to call its place. */
const PLANES = [
  { id: 'ax', name: 'Axial', turn: 2, x: 0, y: 1, tall: 1, see: 'The patient’s right is on the left', place: k => from(k - BASE, 'below the skull base', 'above the skull base', 'At the skull base') },
  { id: 'co', name: 'Coronal', turn: 1, x: 0, y: 2, tall: TALL, see: 'The patient’s right is on the left', place: k => from(k * .6, 'behind the front edge', '', 'Front edge') },
  { id: 'sa', name: 'Sagittal', turn: 0, x: 1, y: 2, tall: TALL, see: 'The front is on the left', place: k => from((99.5 - k) * .6, 'right of the middle', 'left of the middle', 'In the middle') }
];
const made = {};
async function volume(id, url) {
  if (made[id]) return made[id];
  const img = new Image(); img.src = url(`tair/${id}.webp`); await img.decode();
  const c = el('canvas', { width: img.width, height: img.height }), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height).data, v = new Uint8Array(W * H * N);
  for (let z = 0; z < N; z++) for (let y = 0; y < H; y++) for (let x = 0, q = (((z / COLS | 0) * H + y) * c.width + z % COLS * W) * 4; x < W; x++, q += 4) v[(z * H + y) * W + x] = d[q];
  return made[id] = v;
}
export class Tair {
  constructor(box, url) {
    this.url = url; this.look = 'Arteries'; this.close = false; this.thick = true; this.big = innerWidth > 760 ? 'all' : 'ax'; /* one plane at a time on a phone */ this.at = [...START];
    const seg = (label, list, pick) => el('div', { className: 'seg', role: 'group', ariaLabel: label }, list.map(([v, n]) => btn(n, () => { pick(v); this.draw(); }, '', { value: v })));
    this.views = seg('Planes on screen', [['all', 'All planes'], ...PLANES.map(p => [p.id, p.name])], v => { this.big = v; });
    this.modes = seg('Brightness', Object.keys(LOOK).map(k => [k, k]), v => { this.look = v; });
    this.near = btn('Close-up', () => { this.close = !this.close; this.draw(); }); this.slab = btn('Thick slices', () => { this.thick = !this.thick; this.draw(); }, '', { title: 'Coronal and sagittal slices 6.6 mm thick, so more of each artery shows at once' });
    this.say = el('p', { className: 'cap', role: 'status' }); this.body = el('div', { className: 'tair' }, PLANES.map(p => this.plane(p)));
    put(box, el('div', { className: 'bar' }, this.views, el('div', { className: 'seg' }, this.modes, this.near, this.slab), this.say), this.body);
  }
  plane(p) {
    const c = p.c = el('canvas', { width: SIZE[p.x] * SHARP, height: Math.round(SIZE[p.y] * p.tall * SHARP), role: 'img', ariaLabel: `${p.name} slice. ${p.see}.` }); let roll = 0;
    const put = e => { const r = c.getBoundingClientRect(), [x0, y0, k] = this.part(p); this.set(p.x, x0 + (e.clientX - r.left) / r.width * SIZE[p.x] / k); this.set(p.y, y0 + (e.clientY - r.top) / r.height * SIZE[p.y] / k); this.draw(); };
    c.onclick = put; c.onpointermove = e => { if (e.buttons === 1 && e.pointerType === 'mouse' && !this.close) put(e); };
    /* the wheel turns slices, and lets the page scroll once the last slice is reached */
    c.addEventListener('wheel', e => { if (e.ctrlKey || !this.vol) return; const now = this.at[p.turn]; if (e.deltaY < 0 ? now === 0 : now === SIZE[p.turn] - 1) return; e.preventDefault(); roll += e.deltaMode ? e.deltaY * STEP : e.deltaY; const n = Math.trunc(roll / STEP); if (n) { roll -= n * STEP; this.set(p.turn, now + n); this.draw(); } }, { passive: false });
    p.slide = el('input', { type: 'range', min: 0, max: SIZE[p.turn] - 1, ariaLabel: `${p.name} slice`, oninput: () => { this.set(p.turn, +p.slide.value); this.draw(); } }); p.back = btn('−', () => { this.set(p.turn, this.at[p.turn] - 1); this.draw(); }, '', { ariaLabel: `Previous ${p.name.toLowerCase()} slice` }); p.next = btn('+', () => { this.set(p.turn, this.at[p.turn] + 1); this.draw(); }, '', { ariaLabel: `Next ${p.name.toLowerCase()} slice` });
    p.where = el('span'); return p.box = el('figure', { className: p.id }, el('figcaption', {}, el('b', { textContent: p.name }), p.where), c, el('div', { className: 'turn' }, p.back, p.slide, p.next), el('p', { className: 'cap', textContent: p.turn ? '' : p.see, hidden: !!p.turn }));
  }
  set(axis, v) { this.at[axis] = clamp(Math.floor(v), 0, SIZE[axis] - 1); }
  async load(id) {
    this.id = id; this.vol = null; this.at = [...START]; this.say.textContent = 'Loading the scan…'; this.body.style.visibility = 'hidden';
    try { const v = await volume(id, this.url); if (this.id !== id) return; this.vol = v; this.say.textContent = ''; this.body.style.visibility = ''; this.draw(); } catch (e) { if (this.id === id) this.say.textContent = 'This scan did not load. Reload the page to try again.'; console.error(e); }
  }
  /* the piece of the slice on screen: left edge, top edge, enlargement */
  part(p) { const f = a => clamp(this.at[a] - SIZE[a] / ZOOM / 2, 0, SIZE[a] * (1 - 1 / ZOOM)); return this.close ? [f(p.x), f(p.y), ZOOM] : [0, 0, 1]; }
  show(p) { this.at = [...p]; this.draw(); }
  draw() {
    if (!this.vol) return; const v = this.vol, skip = [1, W, W * H];
    for (const b of this.views.children) press(b, b.value === this.big); for (const b of this.modes.children) press(b, b.value === this.look); press(this.near, this.close); press(this.slab, this.thick); this.body.classList.toggle('one', this.big !== 'all');
    for (const p of PLANES) {
      p.box.hidden = this.big !== 'all' && this.big !== p.id; if (p.box.hidden) continue; const k = this.at[p.turn], t = this.thick && p.id !== 'ax' ? SLAB : 0, a = Math.max(0, k - t), b = Math.min(SIZE[p.turn] - 1, k + t), s = skip[p.turn], sx = skip[p.x], sy = skip[p.y];
      p.slide.value = k; p.back.disabled = !k; p.next.disabled = k === SIZE[p.turn] - 1; p.where.textContent = p.place(k);
      this.paint(p, (i, j) => { let m = 0; for (let q = a, n = a * s + i * sx + j * sy; q <= b; q++, n += s) if (v[n] > m) m = v[n]; return m; });
    }
  }
  paint(p, get) {
    const c = p.c, w = SIZE[p.x], h = SIZE[p.y], [x0, y0, zoom] = this.part(p), [lo, hi] = LOOK[this.look], o = el('canvas', { width: w, height: h }), k = o.getContext('2d'), m = k.createImageData(w, h);
    for (let j = 0, q = 0; j < h; j++) for (let i = 0; i < w; i++, q += 4) { m.data[q] = m.data[q + 1] = m.data[q + 2] = (get(i, j) / 255 * 900 - 150 - lo) / (hi - lo) * 255; m.data[q + 3] = 255; }
    k.putImageData(m, 0, 0); const g = c.getContext('2d'), X = (this.at[p.x] + .5 - x0) / w * zoom * c.width, Y = (this.at[p.y] + .5 - y0) / h * zoom * c.height; g.imageSmoothingQuality = 'high'; g.globalAlpha = 1; g.drawImage(o, x0, y0, w / zoom, h / zoom, 0, 0, c.width, c.height);
    /* where the other two planes cut this one */
    g.globalAlpha = .75; g.strokeStyle = '#ffb81f'; g.lineWidth = 1.5; g.beginPath(); for (const [a, b, e, f] of [[X, 0, X, Y - GAP], [X, Y + GAP, X, c.height], [0, Y, X - GAP, Y], [X + GAP, Y, c.width, Y]]) { g.moveTo(a, b); g.lineTo(e, f); } g.stroke();
  }
}
