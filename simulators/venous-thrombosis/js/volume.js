// Loads the packed scans and works out each slice in Hounsfield units (HU).
// Voxel grid: x runs from the patient's right to left, y from front to back, z from low to high.
export const KNOTS = [[0, -150], [10, -20], [150, 120], [230, 440], [255, 1500]];
export const LUT = Float32Array.from({ length: 256 }, (_, c) => { let i = 0; while (i < 3 && c > KNOTS[i + 1][0]) i++; const [a, b] = KNOTS[i], [d, e] = KNOTS[i + 1]; return b + (c - a) / (d - a) * (e - b); });
export const HU = { clotPlain: 69, clotContrast: 52, bloodPlain: 66, bloodContrast: 72, edemaPlain: -11, edemaContrast: -9, wall: .7 };
const M = 64;
// A small block of smooth random grain, repeated through the volume, so added clot and blood look as noisy as the scan around them.
export function grain(seed = 7) {
  let s = seed; const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296, a = new Float32Array(M ** 3), o = new Float32Array(M ** 3);
  for (let i = 0; i < a.length; i++) a[i] = r() + r() + r() + r() - 2;
  let v = 0; const w = (x, y, z) => a[(x & 63) + (y & 63) * M + (z & 63) * M * M];
  for (let z = 0, i = 0; z < M; z++) for (let y = 0; y < M; y++) for (let x = 0; x < M; x++, i++) { o[i] = w(x, y, z) + .4 * (w(x + 1, y, z) + w(x - 1, y, z) + w(x, y + 1, z) + w(x, y - 1, z) + w(x, y, z + 1) + w(x, y, z - 1)); v += o[i] * o[i]; }
  v = Math.sqrt(v / o.length); for (let i = 0; i < o.length; i++) o[i] /= v; return o;
}
let G;
/** One voxel. mode 'plain' or 'contrast'; clot, g, blood are the overlay weights 0-1 (inside a clotted sinus g is its enhancing wall, elsewhere it is edema). */
export function voxel(hu, mode, stage, clot, g, blood, n, info) {
  if (!stage || !(clot || g || blood)) return hu; const plain = mode === 'plain', inside = clot > .25, edema = inside ? 0 : g, wall = inside ? g : 0;
  if (stage > 1 && edema) hu += edema * (plain ? HU.edemaPlain : HU.edemaContrast);
  if (stage > 2 && blood) hu += blood * ((plain ? HU.bloodPlain : HU.bloodContrast) + n - hu);
  if (clot) hu += plain ? clot * (HU.clotPlain + n - hu) : Math.max(clot, wall) * (HU.clotContrast + wall * (info.base + HU.wall * (info.sinus - info.base) - HU.clotContrast) + n - hu);
  return hu;
}
export class Volume {
  constructor(info) { this.info = info; [this.w, this.h, this.n] = [info.w, info.h, info.n]; this.size = this.w * this.h * this.n; this.base = {}; this.over = {}; }
  async sheet(name, chans) {
    const r = await fetch(`scans/${name}`); if (!r.ok) throw Error(`${name}: ${r.status}`); const im = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    const { w, h, n } = this, col = this.info.col, out = Array.from({ length: chans }, () => new Uint8Array(this.size)), cv = document.createElement('canvas'); cv.width = im.width; cv.height = h; const x = cv.getContext('2d', { willReadFrequently: true, alpha: false });
    for (let row = 0; row * col < n; row++) { // one row of slices at a time keeps the working memory small
      x.drawImage(im, 0, row * h, im.width, h, 0, 0, im.width, h); const d = x.getImageData(0, 0, im.width, h).data;
      for (let c = 0; c < col && row * col + c < n; c++) for (let y = 0, i = (row * col + c) * w * h; y < h; y++) for (let k = (y * im.width + c * w) * 4, e = k + w * 4; k < e; k += 4, i++) for (let q = 0; q < chans; q++) out[q][i] = d[k + q];
    }
    im.close?.(); cv.width = cv.height = 0; return out;
  }
  load(site) {
    const get = (o, k, f, c) => o[k] ||= this.sheet(f, c).then(v => { o[k] = v; return v; }, e => { delete o[k]; throw e; });
    return Promise.all([get(this.base, 'contrast', `${this.info.id}.jpg`, 1), get(this.base, 'plain', `${this.info.id}p.jpg`, 1), site && get(this.over, site, `${this.info.id}-${site}.webp`, 3)]);
  }
  dims(p) { return p === 'axial' ? [this.w, this.h, this.n] : p === 'coronal' ? [this.w, this.n, this.h] : [this.h, this.n, this.w]; }
  /** Voxel at picture position (a, b) on slice k of a plane. */
  at(p, a, b, k) { return p === 'axial' ? [a, b, k] : p === 'coronal' ? [a, k, this.n - 1 - b] : [k, a, this.n - 1 - b]; }
  /** One slice in HU. The plain look averages about 5 mm, like a routine head CT. */
  slice(p, k, mode, site, stage, half = mode === 'plain' ? 3 : 0) {
    G ||= grain(); const [W, H, N] = this.dims(p), { w, h, info } = this, B = this.base[mode][0], O = stage && site ? this.over[site] : null, out = new Float32Array(W * H), k0 = Math.max(0, k - half), k1 = Math.min(N - 1, k + half), sd = info.sd;
    const da = p === 'sagittal' ? w : 1, db = p === 'axial' ? w : -w * h, dk = p === 'axial' ? w * h : p === 'coronal' ? w : 1, st = p === 'axial' ? 0 : (this.n - 1) * w * h;
    for (let q = k0; q <= k1; q++) for (let b = 0, o = 0; b < H; b++) for (let a = 0, i = st + q * dk + b * db; a < W; a++, i += da, o++) {
      let v = LUT[B[i]]; if (O) { const c = O[0][i], e = O[1][i], d = O[2][i]; if (c || e || d) { const z = i / (w * h) | 0, r = i - z * w * h; v = voxel(v, mode, stage, c / 255, e / 255, d / 255, G[(r % w & 63) + ((r / w | 0) & 63) * M + (z & 63) * M * M] * sd, info); } } out[o] += v;
    }
    const m = k1 - k0 + 1; if (m > 1) for (let i = 0; i < out.length; i++) out[i] /= m; return { W, H, d: out };
  }
  clotAt(site, p, k) { const [W, H] = this.dims(p), O = this.over[site][0], out = new Uint8Array(W * H); for (let b = 0, o = 0; b < H; b++) for (let a = 0; a < W; a++, o++) { const [x, y, z] = this.at(p, a, b, k); out[o] = O[x + y * this.w + z * this.w * this.h]; } return out; }
  /** Distance in mm from a point to the nearest clotted voxel, up to max. */
  near(site, [x, y, z], max = 12) {
    const O = this.over[site][0], r = Math.ceil(max / this.info.sp); let best = Infinity;
    for (let c = -r; c <= r; c++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const X = x + a, Y = y + b, Z = z + c; if (X < 0 || Y < 0 || Z < 0 || X >= this.w || Y >= this.h || Z >= this.n) continue; if (O[X + Y * this.w + Z * this.w * this.h] > 127) best = Math.min(best, Math.hypot(a, b, c)); }
    best *= this.info.sp; return best <= max ? best : Infinity;
  }
}
const cache = new Map(); let list;
export async function volume(id, site) {
  list ||= fetch('scans/scans.json').then(r => r.json()).catch(e => { list = null; throw e; }); const info = (await list).find(s => s.id === id); if (!info) throw Error('no scan ' + id);
  let v = cache.get(id) || new Volume(info); cache.delete(id); cache.set(id, v); for (const k of cache.keys()) if (cache.size > 2 && k !== id) cache.delete(k); // keep two scans in memory
  await v.load(site); return v;
}
