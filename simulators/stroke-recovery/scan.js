// MRI slices of one healthy volunteer, with a simulated lesion painted in.
export class Scan {
  constructor(d, head, T) { this.m = d.mri; this.T = T; const n = this.n = this.m.dim[0] * this.m.dim[1] * this.m.dim[2]; this.head = new Uint8Array(n); for (let i = 0; i < n; i++) this.head[i] = head[i >> 3] >> (7 - (i & 7)) & 1; }
  async load(url = 'mri/t1.webp') { const r = await fetch(url); if (!r.ok) throw Error(r.status); const im = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' }), [nx, ny, nz] = this.m.dim, C = this.m.cols, W = nx * C, v = new Uint8Array(this.n), c = document.createElement('canvas'); c.width = W; c.height = ny; const g = c.getContext('2d', { willReadFrequently: true });
    for (let r0 = 0; r0 * C < nz; r0++) { g.drawImage(im, 0, r0 * ny, W, ny, 0, 0, W, ny); const a = g.getImageData(0, 0, W, ny).data; for (let k = 0; k < C && r0 * C + k < nz; k++) for (let y = 0; y < ny; y++) for (let x = 0, o = ((r0 * C + k) * ny + y) * nx, i = (y * W + k * nx) * 4; x < nx; x++, i += 4) v[o + x] = a[i]; } im.close(); this.v = v; return this; }
  /** plane: 0 sagittal, 1 coronal, 2 axial. Left brain on the right, front of a side view on the left. rgb: lesion color */
  slice(cv, plane, mm, hard, rgb) {
    if (!this.v) return; const M = this.m, D = M.dim, T = this.T, [u, v] = [[1, 2], [0, 2], [0, 1]][plane], W = D[u], H = D[v], st = [1, D[0], D[0] * D[1]], k = Math.min(D[plane] - 1, Math.max(0, Math.round((mm - M.org[plane]) / M.sp))), o = new ImageData(W, H), c = [0, 0, 0], dim = [T.nx, T.ny, T.nz]; c[plane] = k;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { c[u] = i; c[v] = j; const s = k * st[plane] + i * st[u] + j * st[v]; let l = 0, b = 0, ok = !!hard; const f = [0, 0, 0]; if (ok) { for (let d = 0; d < 3; d++) { const g = (M.org[d] + c[d] * M.sp - T.o[d]) / T.sp, r = Math.floor(g); if (r < 0 || r >= dim[d] - 1) ok = false; b += r * T.st[d]; f[d] = g - r; } if (ok) for (let e = 0; e < 8; e++) l += (e & 1 ? f[0] : 1 - f[0]) * (e & 2 ? f[1] : 1 - f[1]) * (e & 4 ? f[2] : 1 - f[2]) * hard[b + (e & 1) + (e >> 1 & 1) * T.st[1] + (e >> 2) * T.st[2]]; }
      const g = this.v[s], t = ((H - 1 - j) * W + W - 1 - i) * 4, e = Math.min(1, Math.max(0, (l - .25) / .5)) * .78, w = .55 + g / 300; for (let q = 0; q < 3; q++) o.data[t + q] = g + ((rgb?.[q] ?? 0) * w - g) * e; o.data[t + 3] = 255; }
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } cv.getContext('2d').putImageData(o, 0, 0);
  }
  /** mm at a point of a drawn slice, fx and fy from 0 to 1 */
  where(plane, fx, fy) { const M = this.m, [u, v] = [[1, 2], [0, 2], [0, 1]][plane]; return [u, M.org[u] + (1 - fx) * (M.dim[u] - 1) * M.sp, v, M.org[v] + (1 - fy) * (M.dim[v] - 1) * M.sp]; }
  frac(plane, p) { const M = this.m, [u, v] = [[1, 2], [0, 2], [0, 1]][plane]; return [1 - (p[u] - M.org[u]) / M.sp / (M.dim[u] - 1), 1 - (p[v] - M.org[v]) / M.sp / (M.dim[v] - 1)]; }
}
