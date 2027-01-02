import { inside } from './lesion.js?v=20261227mute';
// One healthy volunteer's FLAIR. The stroke is added here, slice by slice, and a DWI look is computed from the same picture.
let H, D; export const ready = (async () => { const [h, im] = await Promise.all([fetch('mri/flair.json').then(r => r.json()), fetch('mri/flair.webp').then(r => r.blob()).then(b => createImageBitmap(b, { colorSpaceConversion: 'none' }))]); H = h[0]; const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); D = g; H.n = H.cols * H.rows; return H; })();
export const zOf = k => H.z0 + k * H.dz;
export function best(L) { if (!L.length) return 24; let m = 0, b = 24; for (let k = 0; k < H.n; k++) { let s = 0; for (let y = -110; y < 66; y += 5) for (let x = -72; x < 73; x += 5) s += inside(L, x, y, zOf(k)); if (s > m) { m = s; b = k; } } return b; }
export function slice(cv, k, L, seq) {
  const { nx, ny } = H, s = D.getImageData(k % H.cols * nx, (k / H.cols | 0) * ny, nx, ny).data, z = zOf(k), o = new ImageData(nx, ny), a = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = j * nx + i, v = s[q * 4], m = s[q * 4 + 1] / 255, x = H.ox + i * H.sp, y = H.oy + j * H.sp, w = Math.min(1, Math.max(0, (v - 52) / 26)) * m, l = L.length ? inside(L, x, y, z) : 0; a[q] = seq === 'DWI' ? (6 + (50 + .2 * Math.min(190, v)) * (.14 + .86 * w)) * m + l * w * (138 - .12 * v) : v + l * w * Math.min(62, 235 - Math.min(235, v)); }
  if (seq === 'DWI') { const b = new Float32Array(a.length), R = 2; for (const step of [1, nx]) { for (let q = 0; q < a.length; q++) { let t = 0; for (let d = -R; d <= R; d++) t += a[Math.min(a.length - 1, Math.max(0, q + d * step))]; b[q] = t / 5; } a.set(b); } }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const t = ((ny - 1 - j) * nx + (nx - 1 - i)) * 4, v = a[j * nx + i] + (seq === 'DWI' ? ((i * 7919 + j * 104729) % 97) / 16 - 3 : 0); o.data[t] = o.data[t + 1] = o.data[t + 2] = v; o.data[t + 3] = 255; } // shown the way radiologists look: left brain on the right
  cv.width = nx; cv.height = ny; cv.getContext('2d').putImageData(o, 0, 0);
}
