// A real five-sequence MRI of one healthy volunteer. Lesions were written into the voxels beforehand (build/bake.py);
// this file loads the volumes, switches lesion patches on and off, and cuts slices.
export const SEQ = ['SWI', 'SWI mIP', 'T2*', 'T2', 'FLAIR', 'T1'];
export const SHOWS = {
  'SWI': 'Most blood products are black and look larger than they are (blooming), but a very fresh or a weeks-old hematoma can be bright inside. Best for microbleeds and siderosis. Veins and calcification are dark too.',
  'SWI mIP': 'The darkest value through a 9 mm slab. Veins join up into lines, which makes round microbleeds easier to pick out.',
  'T2*': 'Blood products are black. Less sensitive than SWI for small bleeds, so a count on T2* is not the same as a count on SWI.',
  'T2': 'Fluid is bright. Count perivascular spaces here.',
  'FLAIR': 'Fluid is dark, lesions are bright. Look for the multispot pattern, edema and acute sulcal blood. This volunteer has a few small spots of their own.',
  'T1': 'Anatomy, and the age of a hematoma. Microbleeds and siderosis are invisible here.',
};
const FILE = { 'SWI': 'swi', 'T2*': 't2star', 'T2': 't2', 'FLAIR': 'flair', 'T1': 't1' };
const SRC = q => q === 'SWI mIP' ? 'SWI' : q;
// drawing order: a clot goes over its own edema, small bleeds over swollen tissue
const ORDER = ['ri', 'pvl', 'pvs', 'wml', 'wmh', 'cal', 'css', 'cssn', 'csah', 'iche', 'diche', 'dcmb', 'cbl', 'cbd', 'cmb', 'cav', 'ich', 'dich'];
export const PLANES = { axial: { u: 0, v: 1, w: 2 }, coronal: { u: 0, v: 2, w: 1 }, sagittal: { u: 1, v: 2, w: 0 } };
export const UP = 2; // display pixels per voxel

export class Mri {
  constructor(vol, patch, inflate) {
    this.d = vol.dim; this.o = vol.org; this.sp = vol.sp; this.cols = vol.cols; this.mask = vol.mask; this.K = UP / vol.sp; this.inflate = inflate;
    this.P = {}; this.V = {}; this.undo = {}; this.want = []; this.wait = {}; this.small = document.createElement('canvas'); for (const p of patch) this.P[p.id] = p;
  }
  add(patch) { for (const p of patch) this.P[p.id] = p; } // more lesion patches (other ages of a bleed); unpacked when first shown
  async open(ps, q) { await Promise.all(ps.map(async p => { if (typeof p?.q[q] === 'string') p.q[q] = await this.inflate(p.q[q], Uint8Array); })); }
  has(seq) { const q = SRC(seq); return !!this.V[q] && this.want.every(i => this.P[i] && typeof this.P[i].q[q] !== 'string'); }
  async load(seq) { const q = SRC(seq); await (this.wait[q] ||= this.fetch(q).catch(e => { delete this.wait[q]; throw e; })); await this.open(this.want.map(i => this.P[i]), q); this.apply(q); }
  async fetch(q) {
    const r = await fetch(`mri/${FILE[q]}.webp`); if (!r.ok) throw Error(r.status); const im = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' });
    const [nx, ny, nz] = this.d, C = this.cols, W = nx * C, v = new Uint8Array(nx * ny * nz), c = document.createElement('canvas'); c.width = W; c.height = ny; const g = c.getContext('2d', { willReadFrequently: true });
    for (let r0 = 0; r0 * C < nz; r0++) { g.drawImage(im, 0, r0 * ny, W, ny, 0, 0, W, ny); const a = g.getImageData(0, 0, W, ny).data;
      for (let k = 0; k < C && r0 * C + k < nz; k++) { const z = r0 * C + k; for (let y = 0; y < ny; y++) for (let x = 0, o = (z * ny + y) * nx, i = (y * W + k * nx) * 4; x < nx; x++, i += 4) v[o + x] = a[i]; } }
    im.close(); await this.open(Object.values(this.P).filter(p => !p.id.includes('@')), q);
    this.V[q] = v; this.undo[q] = []; this.apply(q);
  }
  set(ids) { const rank = i => ORDER.indexOf(i.replace(/@\d$/, '').replace(/\d+/, '')); ids = [...ids].sort((a, b) => rank(a) - rank(b)); if (ids.join() === this.want.join()) return; this.want = ids; for (const q in this.V) this.apply(q); }
  apply(q) { // put back the healthy voxels, then write the lesions that are switched on
    const v = this.V[q], [nx, ny] = this.d, U = this.undo[q]; while (U.length) { const [p, old] = U.pop(); this.rows(p, (i, j, n) => v.set(old.subarray(j, j + n), i)); }
    for (const id of this.want) { const p = this.P[id], a = p?.q[q]; if (!a || typeof a === 'string') continue; const old = new Uint8Array(a.length); this.rows(p, (i, j, n) => { for (let x = 0; x < n; x++) { old[j + x] = v[i + x]; if (a[j + x]) v[i + x] = a[j + x]; } }); U.push([p, old]); }
  }
  rows(p, fn) { const [nx, ny] = this.d, [bx, by, bz] = p.b, [n, m, l] = p.n; for (let z = 0; z < l; z++) for (let y = 0; y < m; y++) fn(((bz + z) * ny + by + y) * nx + bx, (z * m + y) * n, n); }
  slab(pl, w, seq) { const k = PLANES[pl].w, last = this.d[k] - 1, i = Math.min(last, Math.max(0, Math.round((w - this.o[k]) / this.sp))); return seq === 'SWI mIP' ? [Math.max(0, i - 6), Math.min(last, i + 5)] : seq === 'SWI' ? [i, Math.min(last, i + 1)] : [i, i]; }
  // which pixels each lesion really changes on this slice and sequence: { id: { dark: [[x, y], ...], bright: [...] } }
  extent(pl, w, seq) {
    const P = PLANES[pl], [a, b] = this.slab(pl, w, seq), out = {}, nu = this.d[P.u], nv = this.d[P.v];
    for (const [p, old] of this.undo[SRC(seq)] || []) { const lo = Math.max(a, p.b[P.w]), hi = Math.min(b, p.b[P.w] + p.n[P.w] - 1); if (lo > hi) continue; const A = p.q[SRC(seq)], [n, m] = p.n, st = [1, n, n * m], dark = [], bright = [];
      for (let v = 0; v < p.n[P.v]; v++) for (let u = 0; u < p.n[P.u]; u++) { let d = 0; for (let k = lo; k <= hi; k++) { const i = (k - p.b[P.w]) * st[P.w] + v * st[P.v] + u * st[P.u]; if (A[i]) { const e = A[i] - old[i]; if (Math.abs(e) > Math.abs(d)) d = e; } }
        if (Math.abs(d) >= 28) (d < 0 ? dark : bright).push([(nu - .5 - u - p.b[P.u]) * UP, (nv - .5 - v - p.b[P.v]) * UP, Math.abs(d)]); }
      if (dark.length || bright.length) out[p.id] = { dark, bright }; }
    return out;
  }
  size(pl) { const P = PLANES[pl]; return [this.d[P.u] * UP, this.d[P.v] * UP]; }
  range(pl) { const w = PLANES[pl].w; return [Math.ceil(this.o[w]), Math.floor(this.o[w] + (this.d[w] - 1) * this.sp)]; }
  // pixel <-> mm. Radiological display: patient right on the left of the image; sagittal has the face on the left.
  toPx(pl, p) { const P = PLANES[pl], [W, H] = this.size(pl), K = this.K, s = this.sp / 2; return [W - (p[P.u] - this.o[P.u] + s) * K, H - (p[P.v] - this.o[P.v] + s) * K]; }
  toMm(pl, x, y, w) { const P = PLANES[pl], [W, H] = this.size(pl), K = this.K, s = this.sp / 2, r = [0, 0, 0]; r[P.u] = (W - x) / K - s + this.o[P.u]; r[P.v] = (H - y) / K - s + this.o[P.v]; r[P.w] = w; return r; }
  // draws the slice on ctx (full size) and the brain-only version on tex (one pixel per voxel) for the 3D view
  render(pl, w, seq, ctx, tex) {
    const P = PLANES[pl], d = this.d, st = [1, d[0], d[0] * d[1]], nu = d[P.u], nv = d[P.v], su = st[P.u], sv = st[P.v], sw = st[P.w], V = this.V[SRC(seq)], c = this.small;
    if (c.width !== nu || c.height !== nv) { c.width = nu; c.height = nv; } const g = c.getContext('2d'), im = g.createImageData(nu, nv), D = im.data, last = d[P.w] - 1, i0 = Math.min(last, Math.max(0, Math.round((w - this.o[P.w]) / this.sp)));
    const [a, b] = this.slab(pl, w, seq), min = seq === 'SWI mIP', n = b - a + 1, M = this.mask;
    for (let y = 0; y < nv; y++) for (let x = 0; x < nu; x++) { const base = (nu - 1 - x) * su + (nv - 1 - y) * sv; let t = min ? 255 : 0;
      for (let k = a, i = base + a * sw; k <= b; k++, i += sw) { if (min) { if (V[i] < t) t = V[i]; } else t += V[i]; } if (!min) t /= n;
      const j = (y * nu + x) * 4; D[j] = D[j + 1] = D[j + 2] = t; D[j + 3] = 255; }
    g.putImageData(im, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(c, 0, 0, nu * UP, nv * UP);
    if (tex) { for (let y = 0; y < nv; y++) for (let x = 0; x < nu; x++) { const i = (nu - 1 - x) * su + (nv - 1 - y) * sv + i0 * sw; if (!(M[i >> 3] >> (7 - (i & 7)) & 1)) D[(y * nu + x) * 4 + 3] = 0; } tex.putImageData(im, 0, 0); }
  }
}
