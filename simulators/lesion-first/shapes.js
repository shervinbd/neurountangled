// Where each lesion sits. A lesion is a set of blobs, each held inside the brain and, if `ids` is given, inside the territory of those arteries.
// Coordinates are mm on this one brain: x below 0 is the patient's left, y is forward, z is up. Everything is written for the left side.
// mid: x of the midline at that level, used to mirror a lesion to the right. both: drawn on both sides.
const b = (at, r, ids) => ({ at, r, ids });
export const SHAPES = {
  mcs: { d: [b([-46, 4, 24], [27, 32, 24], 'sup pre prc cen')] },
  mci: { d: [b([-54, -42, 14], [25, 28, 25], 'inf mte pte ppa ang toc')] },
  hand: { d: [b([-31, -33, 54], [9, 7.5, 8], 'prc cen apa pre')] },
  aca: { d: [b([-6, -10, 50], [16, 32, 25], 'a2 per cma pac sma pcu')] },
  pca: { d: [b([-12, -76, 2], [22, 30, 21], 'p2 cal poc pit spl')] },
  lacune: { d: [b([-21.5, -17, 15], [3.8, 5.8, 5.6], 'lsa1 lsa2 lsa3')] },
  striato: { d: [b([-23, 1, 13], [10, 24, 18], 'lsa1 lsa2 lsa3')] },
  acha: { d: [b([-19, -16, 4], [9, 9, 15], 'ach ach2 ach3')] },
  thlat: { d: [b([-14.5, -24.5, 5.5], [4, 4.2, 5], 'tge1 tge2 pch tub')] },
  caud: { d: [b([-12.5, 7, 12], [6, 8, 8], 'heu lsa1')] },
  mid: { mid: 1.1, d: [b([-2.6, -21.5, -10], [3.4, 6, 4.5])] },
  perch: { both: 1, d: [b([-3.8, -19.5, 3], [3.6, 5.5, 6])] },
  pons: { mid: 1.5, d: [b([-3, -17, -27], [4.5, 10.5, 6], 'pp1 pp2 pp3 pp4 pp5')] },
  aica: { mid: 1, d: [b([-21, -36, -36], [11, 10, 9], 'aic aic2 sc3')] },
  medlat: { mid: 1.5, d: [b([-5.6, -31, -46], [3.4, 4.6, 6])] },
  medmed: { mid: 1.5, d: [b([-1, -25, -46], [2.8, 5.8, 6])] },
  pica: { d: [b([-17, -62, -50], [25, 28, 18], 'pic pic2')] },
  sca: { d: [b([-19, -55, -22], [25, 25, 14], 'sca sca2')] },
  border: { d: [b([-23, 20, 25], [4, 4.5, 4]), b([-24, 7, 28], [4, 4, 4.5]), b([-25, -6, 29], [3.6, 4.6, 4]), b([-25, -19, 29], [4.2, 4, 4.5]), b([-24, -32, 28], [3.6, 4.2, 4])] },
  // only used on the pattern page
  wedge: { d: [b([-46, 8, 34], [15, 12, 14], 'sup pre prc cen')] },
  scatter: { d: [b([-48, 14, 26], [5, 5, 5]), b([-42, -8, 46], [5, 4, 5]), b([-54, -26, 28], [4, 5, 5]), b([-46, -52, 38], [5, 5, 4]), b([-30, 6, 30], [3.4, 3.4, 3.4]), b([-56, -36, 8], [4, 5, 4])] },
  edge: { d: [b([-26, 34, 42], [8, 14, 9], 'pre cma aif fpo per sup'), b([-34, -72, 32], [9, 12, 11], 'ang toc ppa poc pcu')] },
  shower: { d: [b([-46, 10, 32], [6, 6, 6]), b([44, -22, 40], [5, 6, 6]), b([12, -78, 8], [7, 9, 7], 'cal poc'), b([-28, -62, -40], [8, 8, 7], 'pic pic2 sca sca2'), b([48, -46, 34], [5, 5, 5]), b([-10, 30, 36], [4, 6, 5]), b([24, -56, -26], [5, 6, 5])] },
  ponsdeep: { mid: 1.5, d: [b([-6, -22, -26], [3, 3.4, 4])] },
};
/** The voxels of one lesion, as a sorted list. N: node of each voxel, own: branch of each node, B: branches. */
export function voxels(vol, T, id, side) {
  const s = SHAPES[id], out = new Set();
  for (const sd of s.both ? ['L', 'R'] : [side]) for (const { at, r, ids } of s.d) {
    const c = [...at], m = s.mid || 0, set = ids && new Set(ids.split(' ')), flip = sd === 'R'; if (flip) c[0] = 2 * m - c[0];
    const lo = c.map((v, i) => Math.floor((v - r[i] * 1.2 - vol.o[i]) / vol.sp)), hi = c.map((v, i) => Math.ceil((v + r[i] * 1.2 - vol.o[i]) / vol.sp)), dim = [vol.nx, vol.ny, vol.nz];
    for (let z = Math.max(0, lo[2]); z <= Math.min(dim[2] - 1, hi[2]); z++) for (let y = Math.max(0, lo[1]); y <= Math.min(dim[1] - 1, hi[1]); y++) for (let x = Math.max(0, lo[0]); x <= Math.min(dim[0] - 1, hi[0]); x++) {
      const i = (z * vol.ny + y) * vol.nx + x; if (!vol.tis[i]) continue;
      const p = [x, y, z].map((v, d) => (vol.o[d] + v * vol.sp - c[d]) / r[d]), wob = 1 + .1 * Math.sin(p[1] * 5 + p[2] * 3) + .07 * Math.sin(p[0] * 7 - p[2] * 4 + 1); // a slightly uneven edge
      if (Math.hypot(...p) > wob) continue;
      if (set) { const b = vol.node[i] && T.B[T.own[vol.node[i] - 1]]; if (!b || !set.has(b.id) || (b.side !== 'M' && b.side !== sd)) continue; }
      if (s.mid && (flip ? vol.o[0] + x * vol.sp < m : vol.o[0] + x * vol.sp > m)) continue;
      out.add(i);
    }
  }
  return Int32Array.from(out).sort();
}
