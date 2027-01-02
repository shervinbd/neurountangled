// The numbers behind the page: where a lesion sits, which nerve fibers it cuts, and the published arm recovery curves.
export const gun = async (s, A) => new A(await new Response(new Blob([Uint8Array.from(atob(s), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());

/** Brain tissue on a 1.5 mm grid (RAS mm, x below 0 is the left side) and lesions grown inside it. */
export class Tissue {
  constructor(d, tis) {
    [this.nx, this.ny, this.nz] = d.dim; this.o = d.org; this.sp = d.sp; this.n = this.nx * this.ny * this.nz; this.st = [1, this.nx, this.nx * this.ny];
    this.tis = new Uint8Array(this.n); for (let i = 0; i < this.n; i++) this.tis[i] = tis[i >> 3] >> (7 - (i & 7)) & 1;
    this.near = []; for (let z = -1; z <= 1; z++) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const k = Math.abs(x) + Math.abs(y) + Math.abs(z); if (k) this.near.push([x + y * this.nx + z * this.st[2], [0, 10, 14, 17][k]]); }
  }
  at(p) { const c = [0, 1, 2].map(i => Math.round((p[i] - this.o[i]) / this.sp)); return c[0] < 1 || c[1] < 1 || c[2] < 1 || c[0] >= this.nx - 1 || c[1] >= this.ny - 1 || c[2] >= this.nz - 1 ? -1 : c[0] + c[1] * this.nx + c[2] * this.st[2]; }
  xyz(i) { return [i % this.nx, (i / this.nx | 0) % this.ny, i / this.st[2] | 0].map((v, k) => this.o[k] + v * this.sp); }
  side(i) { const x = this.o[0] + i % this.nx * this.sp; return x < -.4 ? -1 : x > .4 ? 1 : 0; }
  /** the nearest tissue voxel to a point, on the same side, within 9 mm */
  snap(p) { const s = p[0] < 0 ? -1 : 1; let b = -1, m = 81; for (let z = -9; z <= 9; z += 1.5) for (let y = -9; y <= 9; y += 1.5) for (let x = -9; x <= 9; x += 1.5) { const d = x * x + y * y + z * z; if (d >= m) continue; const i = this.at([p[0] + x, p[1] + y, p[2] + z]); if (i >= 0 && this.tis[i] && this.side(i) === s) { b = i; m = d; } } return b; }
  /** Slow waves that make the edge of a grown lesion uneven, the same every time. About 0.55 to 1.45. */
  rough(i) { const [x, y, z] = this.xyz(i); return 1 + .45 * Math.sin(x * .43 + 1.3 * Math.sin(y * .21 + z * .17)) * Math.cos(y * .37 + z * .31 + Math.sin(x * .19)); }
  /** Grows from a point through tissue, nearest first with an uneven edge, and stops at the asked volume or at the midline. */
  grow(p, ml) {
    const hard = new Uint8Array(this.n), i0 = this.snap(p); if (i0 < 0) return null; const s = this.side(i0), want = Math.max(1, Math.round(ml * 1000 / this.sp ** 3)), D = new Uint16Array(this.n).fill(65535), Q = [[i0]]; D[i0] = 0; let c = 0; const S = [0, 0, 0];
    for (let d = 0; d < Q.length && c < want; d++) for (const i of Q[d] || []) { if (hard[i] || D[i] !== d) continue; hard[i] = 1; c++; this.xyz(i).forEach((v, k) => { S[k] += v; }); if (c >= want) break; for (const [o, w0] of this.near) { const j = i + o; if (!this.tis[j] || hard[j]) continue; const w = Math.max(1, Math.round(w0 * this.rough(j))); if (d + w < D[j] && this.side(j) === s && this.inside(j)) { D[j] = d + w; (Q[d + w] ||= []).push(j); } } }
    return { hard, ml: c * this.sp ** 3 / 1000, mid: S.map(v => v / c), side: s, seed: i0 };
  }
  inside(i) { const x = i % this.nx, y = (i / this.nx | 0) % this.ny, z = i / this.st[2] | 0; return x > 1 && y > 1 && z > 1 && x < this.nx - 2 && y < this.ny - 2 && z < this.nz - 2; }
}

/** 6,588 streamlines from an atlas of 842 healthy people. b: bundle, s: side (-1, 0, 1), part: 1 leg, 2 arm, 3 face, by where a corticospinal streamline meets the cortex. */
export class Tracts {
  constructor(d, b, s, part, p) {
    this.n = d.n; this.m = d.m; this.names = d.names; this.b = b; this.s = Int8Array.from(s, v => v - 1); this.part = part; const { n, m } = this, P = this.P = new Float32Array(n * m * 3);
    for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) { let v = 0; for (let k = 0; k < m; k++) { v += p[(a * m + k) * n + i]; P[(i * m + k) * 3 + a] = v / 10; } }
  }
  /** the voxels each streamline runs through, both ends included */
  thread(T) {
    this.off = new Uint32Array(this.n + 1); const V = [], { P, m } = this; for (let i = 0; i < this.n; i++) { let last = -1; for (let k = 0; k < m - 1; k++) { const a = (i * m + k) * 3, L = Math.hypot(P[a + 3] - P[a], P[a + 4] - P[a + 1], P[a + 5] - P[a + 2]), q = Math.max(1, Math.ceil(L / .75)); for (let j = 0; j < q + (k === m - 2); j++) { const t = j / q, v = T.at([0, 1, 2].map(e => P[a + e] + (P[a + 3 + e] - P[a + e]) * t)); if (v >= 0 && v !== last) V.push(last = v); } } this.off[i + 1] = V.length; } this.vox = Uint32Array.from(V); return this;
  }
  /** 1 for every streamline that touches the lesion */
  cut(hard) { const c = new Uint8Array(this.n); for (let i = 0; i < this.n; i++) for (let k = this.off[i]; k < this.off[i + 1]; k++) if (hard[this.vox[k]]) { c[i] = 1; break; } return c; }
  /** share of streamlines the lesion touches, 0 to 1. side 0 counts both. null: this atlas has none, which is not the same as none touched */
  share(cut, name, side, part) { let a = 0, n = 0; this.each(name, side, part, i => { n++; a += cut[i]; }); return n ? a / n : null; }
  count(name, side, part) { let n = 0; this.each(name, side, part, () => { n++; }); return n; }
  each(name, side, part, f) { const b = this.names.indexOf(name); for (let i = 0; i < this.n; i++) if (this.b[i] === b && (!side || this.s[i] === side) && (!part || this.part[i] === part)) f(i); }
}

// --- Arm recovery: the five subgroups, in three recovery groups (in), of van der Vliet et al., Ann Neurol 2020 (412 people). Fugl-Meyer upper extremity score, 0 to 66.
export const GROUPS = [
  { id: 'poor', in: 'Poor', name: 'Poor', p: .27, r: .09, tau: 5.3, mu: -3.2, sd: .6 }, { id: 'mod1', in: 'Moderate', name: 'Slow and partial', p: .14, r: .46, tau: 10.1, mu: -2.1, sd: 2.2 },
  { id: 'mod2', in: 'Moderate', name: 'Slow but large', p: .11, r: .86, tau: 9.8, mu: -2.8, sd: 3 }, { id: 'good1', in: 'Good', name: 'Within weeks', p: .18, r: .89, tau: 2.7, mu: -1.3, sd: 2.9 }, { id: 'good2', in: 'Good', name: 'Quick', p: .30, r: .93, tau: 1.2, mu: 0, sd: 2.4 }];
/** residual SD of the published model, FM-UE points */
export const NOISE = 3.9, TOP = 66;
export const start = (g, z = 0) => TOP / (1 + Math.exp(-(g.mu + g.sd * z)));
export const score = (g, w, a = start(g)) => a + g.r * (TOP - a) * (1 - Math.exp(-w / g.tau));
const Z = Array.from({ length: 81 }, (_, i) => -4 + i * .1), WZ = Z.map(z => Math.exp(-z * z / 2)), WS = WZ.reduce((a, b) => a + b);
/** Normal curve, area to the left (Abramowitz and Stegun 26.2.17) */
const area = x => { const t = 1 / (1 + .2316419 * Math.abs(x)), q = Math.exp(-x * x / 2) * .3989423 * t * (.31938153 + t * (-.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return x > 0 ? 1 - q : q; };
/** How far the scores lie from the nearest curve of the model: the smallest sum of squared distances, in units of NOISE. 5.99 is a teaching tolerance chosen for this page, not a goodness-of-fit test. */
export const MISFIT = 5.99;
export const misfit = obs => Math.min(...GROUPS.flatMap(g => Z.map(z => { const a = start(g, z); return obs.reduce((s, [t, y]) => s + ((y - score(g, t, a)) / NOISE) ** 2, 0); })));
/** Bayes' rule on the published groups. obs: [[week, score]]. Returns the subgroup odds, the 10th, 50th and 90th percentile of a measured score at a later week, and ok: false when no curve passes near the scores.
    Uses the published mean values and residual SD, cut off at 0 and 66. It leaves out parameter uncertainty, so the spread is not a tested prediction interval. */
export function update(obs, later = 26) {
  const H = [], L = GROUPS.map(g => Z.reduce((sum, z, i) => { const a = start(g, z); let w = g.p * WZ[i] / WS; for (const [t, y] of obs) w *= Math.exp(-((y - score(g, t, a)) ** 2) / 2 / NOISE ** 2); H.push([score(g, later, a), w]); return sum + w; }, 0)), S = L.reduce((a, b) => a + b);
  const at = q => { let a = 0, b = TOP; for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (H.reduce((c, [v, w]) => c + w * area((m - v) / NOISE), 0) / S < q) a = m; else b = m; } return (a + b) / 2; };
  return { p: L.map(v => v / S), lo: at(.1), mid: at(.5), hi: at(.9), ok: misfit(obs) <= MISFIT };
}
