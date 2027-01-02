/* Map arithmetic and scoring, kept apart from the page so both can be tested without a browser.
   A volume is n slices of 208 rows and 168 columns, 1 mm in plane. Column 0 is the patient's right. */
export const W = 168, H = 208, A = W * H;

/* Gaussian blur with the widths used to measure the scans: 1.2 mm in plane and 0.3 of a slice across. */
export function blur(src, n) {
  const kernel = s => { const r = Math.ceil(s * 4), k = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * s * s))), t = k.reduce((a, b) => a + b); return k.map(v => v / t); };
  const clamp = (v, m) => v < 0 ? 0 : v >= m ? m - 1 : v;
  let a = Float32Array.from(src), b = new Float32Array(src.length);
  const pass = (k, len, step, starts) => {
    const r = k.length >> 1;
    for (const s of starts()) for (let i = 0; i < len; i++) { let t = 0; for (let j = -r; j <= r; j++) t += k[j + r] * a[s + clamp(i + j, len) * step]; b[s + i * step] = t; }
    [a, b] = [b, a];
  };
  const kxy = kernel(1.2), kz = kernel(.3);
  pass(kxy, W, 1, function* () { for (let s = 0; s < a.length; s += W) yield s; });
  pass(kxy, H, W, function* () { for (let z = 0; z < n; z++) for (let x = 0; x < W; x++) yield z * A + x; });
  if (n > 1) pass(kz, n, A, function* () { for (let i = 0; i < A; i++) yield i; });
  return a;
}
/* Removes specks: a 3 x 3 opening in each slice, then every joined piece smaller than minMl. */
export function clean(m, n, voxelMl, minMl) {
  const thin = new Uint8Array(m.length), wide = new Uint8Array(m.length), out = new Uint8Array(m.length);
  const near = (src, i, all) => { for (let y = -W; y <= W; y += W) for (let x = -1; x <= 1; x++) if (!!src[i + y + x] !== all) return !all; return all; };
  const inner = f => { for (let z = 0; z < n; z++) for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) f(z * A + y * W + x); };
  inner(i => { thin[i] = near(m, i, true) ? 1 : 0; });
  inner(i => { wide[i] = near(thin, i, false) ? 1 : 0; });
  const seen = new Uint8Array(m.length), stack = [];
  for (let s = 0; s < m.length; s++) {
    if (!wide[s] || seen[s]) continue;
    const piece = [s]; seen[s] = 1; stack.push(s);
    while (stack.length) {
      const i = stack.pop(), z = i / A | 0;
      for (let dz = z ? -1 : 0; dz <= (z < n - 1 ? 1 : 0); dz++) for (let y = -W; y <= W; y += W) for (let x = -1; x <= 1; x++) { const j = i + dz * A + y + x; if (wide[j] && !seen[j]) { seen[j] = 1; stack.push(j); piece.push(j); } }
    }
    if (piece.length * voxelMl > minMl) for (const i of piece) out[i] = 1;
  }
  return out;
}
/* Slow tissue: Tmax over `slow` seconds. Core: flow under `low` percent of the other side.
   T and F are the blurred maps in seconds and in fractions of normal flow. `free` lets the core lie outside the slow tissue, on the given side. */
export function measure({ T, F, tissue, n, mm }, low = 30, slow = 6, free = '') {
  const ml = mm / 1000, s = new Uint8Array(T.length), c = new Uint8Array(T.length);
  for (let i = 0; i < T.length; i++) s[i] = tissue[i] && T[i] > slow ? 1 : 0;
  const S = clean(s, n, ml, 3);
  for (let i = 0; i < T.length; i++) c[i] = tissue[i] && F[i] < low / 100 && (free ? (i % W < W / 2) === (free === 'R') : S[i]) ? 1 : 0;
  return { slow: S, core: clean(c, n, ml, 1), ml };
}
/* mL in slices from a up to, but not including, b */
export const volume = (m, ml, a = 0, b = m.length / A) => { let t = 0; for (let i = a * A; i < b * A; i++) t += m[i]; return t * ml; };

/* Contrast passage is stored in 8 bits: fine steps for brain, coarse steps for vessels and bone. */
export const hu = v => v < 192 ? v / 1.6 - 20 : 100 + (v - 192) / 63 * 640;
/* the matching point on the other side of a tilted midline: mid = [angle, offset in mm] */
export function mirror(x, y, [angle, off]) { const c = Math.cos(angle), s = Math.sin(angle), u = x - W / 2, v = y - H / 2, d = u * c + v * s - off; return [u - 2 * d * c + W / 2, v - 2 * d * s + H / 2]; }

/* What the maps show, for describing them only: 0 = little or no slow tissue (under 5 mL), 1 = core under half of it, 2 = core half or more. */
export const pattern = ({ core, slow }) => slow < 5 ? 0 : core < slow / 2 ? 1 : 2;
/* What the raw scan shows: 1 = the head moves more than 5 mm, 2 = it ends before contrast has left the veins, 0 = neither. */
export const quality = d => Math.max(...d.move) > 5 ? 1 : d.vof.at(-1) > Math.max(...d.vof) * .7 ? 2 : 0;
export const right = (key, pick) => [key].flat().includes(pick);
export const full = 3, total = r => r.filter(Boolean).reduce((t, x) => t + (x.ok ? 1 : 0), 0);
