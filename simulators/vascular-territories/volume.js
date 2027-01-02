// The brain as numbers: which artery piece owns each 1.5 mm voxel, the infarct those pieces leave, and slices of the scan.
export const gun = async (s, A) => new A(await new Response(new Blob([Uint8Array.from(atob(s), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
export class Volume {
  async load(d) {
    [this.nx, this.ny, this.nz] = d.dim; this.o = d.org; this.sp = d.sp; this.n = this.nx * this.ny * this.nz; this.m = d.mri; this.scan = {}; this.wait = {};
    let bits, mb; [this.node, bits, this.bz, mb] = await Promise.all([gun(d.node, Uint16Array), gun(d.tis, Uint8Array), gun(d.bz, Uint8Array), gun(d.mask, Uint8Array)]);
    const open = (b, n) => { const a = new Uint8Array(n); for (let i = 0; i < n; i++) a[i] = b[i >> 3] >> (7 - (i & 7)) & 1; return a; };
    this.tis = open(bits, this.n); this.head = open(mb, this.m.dim[0] * this.m.dim[1] * this.m.dim[2]); this.soft = new Uint8Array(this.n); return this;
  }
  at(x, y, z) { const i = Math.round((x - this.o[0]) / this.sp), j = Math.round((y - this.o[1]) / this.sp), k = Math.round((z - this.o[2]) / this.sp); return i < 0 || j < 0 || k < 0 || i >= this.nx || j >= this.ny || k >= this.nz ? -1 : (k * this.ny + j) * this.nx + i; }
  /** Marks every voxel whose artery is dry, then smooths the mask by one voxel. Returns the volume in ml. */
  infarct(F, low) {
    const { n, nx, ny, node, tis, bz } = this, a = new Uint8Array(n); let c = 0, S = [0, 0, 0], b = [nx, ny, this.nz, 0, 0, 0];
    for (let i = 0; i < n; i++) { const q = node[i]; if (!q || !tis[i]) continue; if (F.dead[q - 1] || (low && bz[i] && F.col[q - 1])) { a[i] = 255; c++; const x = i % nx, y = (i / nx | 0) % ny, z = i / nx / ny | 0; S[0] += x; S[1] += y; S[2] += z; if (x < b[0]) b[0] = x; if (x > b[3]) b[3] = x; if (y < b[1]) b[1] = y; if (y > b[4]) b[4] = y; if (z < b[2]) b[2] = z; if (z > b[5]) b[5] = z; } }
    this.hard = a; this.box = c ? b : null; this.mid = c ? S.map((s, i) => this.o[i] + s / c * this.sp) : null; let p = a; for (const d of [1, nx, nx * ny]) { const q = new Uint8Array(n); if (c) for (let i = d; i < n - d; i++) q[i] = (p[i - d] + 2 * p[i] + p[i + d]) >> 2; p = q; } this.soft = p; return this.ml = c * this.sp ** 3 / 1000;
  }
  /** the slice with the most infarct in it: [x, y, z] in mm */
  worst() { if (!this.box) return null; const { nx, ny } = this, H = [new Uint32Array(nx), new Uint32Array(ny), new Uint32Array(this.nz)], a = this.hard; for (let i = 0; i < this.n; i++) if (a[i]) { H[0][i % nx]++; H[1][(i / nx | 0) % ny]++; H[2][i / nx / ny | 0]++; } return H.map((h, d) => { let m = 0; h.forEach((v, i) => { if (v > h[m]) m = i; }); return this.o[d] + m * this.sp; }); }
  /** Skin around the infarct (surface nets). Positions in mm, plus triangles. */
  skin() {
    const P = [], I = []; if (!this.box) return { P, I }; const { nx, ny, soft: s } = this, b = this.box, lo = [0, 1, 2].map(i => Math.max(1, b[i] - 2)), hi = [Math.min(nx - 2, b[3] + 2), Math.min(ny - 2, b[4] + 2), Math.min(this.nz - 2, b[5] + 2)], w = hi.map((h, i) => h - lo[i] + 1), id = new Int32Array(w[0] * w[1] * w[2]).fill(-1), D = [1, nx, nx * ny], L = 110, at = (x, y, z) => ((z - lo[2]) * w[1] + y - lo[1]) * w[0] + x - lo[0];
    for (let z = lo[2]; z < hi[2]; z++) for (let y = lo[1]; y < hi[1]; y++) for (let x = lo[0]; x < hi[0]; x++) {
      const i = (z * ny + y) * nx + x; let m = 0; for (let c = 0; c < 8; c++) if (s[i + (c & 1) + (c >> 1 & 1) * D[1] + (c >> 2) * D[2]] > L) m |= 1 << c; if (!m || m === 255) continue; let k = 0, X = 0, Y = 0, Z = 0;
      for (let c = 0; c < 8; c++) for (let d = 0; d < 3; d++) if (!(c >> d & 1)) { const e = c | 1 << d; if ((m >> c & 1) === (m >> e & 1)) continue; const v = s[i + (c & 1) + (c >> 1 & 1) * D[1] + (c >> 2) * D[2]], u = s[i + (e & 1) + (e >> 1 & 1) * D[1] + (e >> 2) * D[2]], t = (L - v) / (u - v); X += (c & 1) + (d === 0 ? t : 0); Y += (c >> 1 & 1) + (d === 1 ? t : 0); Z += (c >> 2) + (d === 2 ? t : 0); k++; }
      id[at(x, y, z)] = P.length / 3; P.push(this.o[0] + (x + X / k) * this.sp, this.o[1] + (y + Y / k) * this.sp, this.o[2] + (z + Z / k) * this.sp);
    }
    for (let z = lo[2] + 1; z < hi[2]; z++) for (let y = lo[1] + 1; y < hi[1]; y++) for (let x = lo[0] + 1; x < hi[0]; x++) { const i = (z * ny + y) * nx + x, q = s[i] > L, g = [x, y, z]; for (let d = 0; d < 3; d++) { if (q === s[i + D[d]] > L) continue; const u = (d + 1) % 3, v = (d + 2) % 3, c = (a, b) => { const h = [...g]; h[u] -= a; h[v] -= b; return id[at(...h)]; }, A = c(0, 0), B = c(1, 0), C = c(1, 1), E = c(0, 1); if (A < 0 || B < 0 || C < 0 || E < 0) continue; if (q) I.push(A, B, C, A, C, E); else I.push(A, C, B, A, E, C); } }
    return { P, I };
  }
  async read(q) { return this.wait[q] ||= (async () => { const r = await fetch(`${this.dir || 'mri/'}${q}.webp`); if (!r.ok) throw Error(r.status); const im = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' }), [nx, ny, nz] = this.m.dim, C = this.m.cols, W = nx * C, v = new Uint8Array(nx * ny * nz), c = document.createElement('canvas'); c.width = W; c.height = ny; const g = c.getContext('2d', { willReadFrequently: true });
    for (let r0 = 0; r0 * C < nz; r0++) { g.drawImage(im, 0, r0 * ny, W, ny, 0, 0, W, ny); const a = g.getImageData(0, 0, W, ny).data; for (let k = 0; k < C && r0 * C + k < nz; k++) for (let y = 0; y < ny; y++) for (let x = 0, o = ((r0 * C + k) * ny + y) * nx, i = (y * W + k * nx) * 4; x < nx; x++, i += 4) v[o + x] = a[i]; } im.close(); this.scan[q] = v; })().catch(e => { delete this.wait[q]; throw e; }); }
  /** Paints one slice. plane: 0 sagittal, 1 coronal, 2 axial. seq: DWI or T1. tint(node) gives a color or null. solid: see-through outside the head. */
  slice(cv, plane, mm, seq, tint, solid) {
    const M = this.m, D = M.dim, [u, v] = [[1, 2], [0, 2], [0, 1]][plane], W = D[u], H = D[v], st = [1, D[0], D[0] * D[1]], k = Math.min(D[plane] - 1, Math.max(0, Math.round((mm - M.org[plane]) / M.sp))), src = this.scan[seq === 'DWI' ? 'flair' : 't1'], o = new ImageData(W, H), a = new Float32Array(W * H), L = new Float32Array(W * H), c = [0, 0, 0], sz = [1, this.nx, this.nx * this.ny], dim = [this.nx, this.ny, this.nz], own = new Int32Array(W * H); c[plane] = k; if (!src) return false;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { c[u] = i; c[v] = j; const q = j * W + i, s = k * st[plane] + i * st[u] + j * st[v], h = this.head[s], val = src[s]; let l = 0, ok = true, b = 0; const f = [0, 0, 0];
      for (let d = 0; d < 3; d++) { const g = (M.org[d] + c[d] * M.sp - this.o[d]) / this.sp, r = Math.floor(g); if (r < 0 || r >= dim[d] - 1) ok = false; b += r * sz[d]; f[d] = g - r; }
      if (ok) { for (let e = 0; e < 8; e++) { const wt = (e & 1 ? f[0] : 1 - f[0]) * (e & 2 ? f[1] : 1 - f[1]) * (e & 4 ? f[2] : 1 - f[2]); if (wt) l += wt * this.soft[b + (e & 1) + (e >> 1 & 1) * sz[1] + (e >> 2) * sz[2]]; } const nn = b + Math.round(f[0]) + Math.round(f[1]) * sz[1] + Math.round(f[2]) * sz[2]; own[q] = this.tis[nn] ? this.node[nn] : 0; }
      l = Math.min(1, Math.max(0, (l / 255 - .3) / .3)) * h; L[q] = l; if (seq === 'DWI') { const w = Math.min(1, Math.max(0, (val - 52) / 26)) * h; a[q] = (6 + (50 + .2 * Math.min(190, val)) * (.14 + .86 * w)) * h + l * w * (150 - .12 * val); } else a[q] = val; }
    if (seq === 'DWI') { const t = new Float32Array(a.length); for (const s of [1, W]) { for (let q = 0; q < a.length; q++) { let x = 0; for (let d = -2; d <= 2; d++) x += a[Math.min(a.length - 1, Math.max(0, q + d * s))]; t[q] = x / 5; } a.set(t); } }
    // shown the way radiologists look: the left brain is on the right, the front of a side view on the left
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = j * W + i, t = ((H - 1 - j) * W + W - 1 - i) * 4, g = a[q] + (seq === 'DWI' ? ((i * 7919 + j * 104729) % 97) / 16 - 3 : 0); let R = g, G = g, B = g; const col = seq !== 'DWI' && tint && own[q] ? tint(own[q] - 1) : null; if (col) { const e = .5, w = .35 + g / 170; R += (col[0] * w - R) * e; G += (col[1] * w - G) * e; B += (col[2] * w - B) * e; } if (seq !== 'DWI' && L[q]) { const e = .72 * L[q], w = .45 + g / 260; R += (112 * w - R) * e; G += (48 * w - G) * e; B += (196 * w - B) * e; } o.data[t] = R; o.data[t + 1] = G; o.data[t + 2] = B; o.data[t + 3] = solid ? this.head[k * st[plane] + i * st[u] + j * st[v]] * 255 : 255; }
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } cv.getContext('2d').putImageData(o, 0, 0); return true;
  }
}
