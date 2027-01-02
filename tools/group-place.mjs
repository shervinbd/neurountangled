/* Works out where the patients of "Localize it" are ill, for tools/group-bake.py. The infarcts, the signs and the arteries come from Start from the lesion.
   Prints JSON: for each patient the infarct as a list of voxels, and a coarse grid that says how close each place of the brain is to the answer. */
import fs from 'node:fs';
import { model } from '../simulators/vascular-territories/logic.js';
import { REAL } from '../simulators/vascular-territories/facts.js';
import { Volume } from '../simulators/vascular-territories/volume.js';
import { Atlas } from '../simulators/lesion-first/locate.js';
import { voxels } from '../simulators/lesion-first/shapes.js';
import { PLACES } from '../simulators/lesion-first/content.js';
const at = p => JSON.parse(fs.readFileSync(new URL('../simulators/' + p, import.meta.url))), R = Object.fromEntries(at('vascular-territories/mri/tree.json').map(r => [r.k, r.d]));
const T = model(R.tree), vol = await new Volume().load(R.vol), A = await new Atlas().load(at('lesion-first/map.json'), vol, T);
/* In the order that they get harder. Places whose signs fit another place just as well, such as the capsule and the pons, are left out: a team would lose points for a good answer. */
export const WHO = [['mcs', 'L'], ['pca', 'L'], ['aca', 'R'], ['mci', 'L'], ['hand', 'L'], ['pica', 'R'], ['thlat', 'R'], ['medlat', 'L'], ['sca', 'L'], ['aica', 'L'], ['mid', 'L']];
const G = 2, gx = Math.ceil(vol.nx / G), gy = Math.ceil(vol.ny / G), gz = Math.ceil(vol.nz / G), low = t => t[0].toLowerCase() + t.slice(1);
/* the tissue nearest to each point of the grid, up to 7.5 mm away */
const near = new Int32Array(gx * gy * gz).fill(-1);
for (let z = 0; z < gz; z++) for (let y = 0; y < gy; y++) for (let x = 0; x < gx; x++) { let m = 26, b = -1; for (let c = -5; c <= 5; c++) for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const d = i * i + j * j + c * c, X = x * G + i, Y = y * G + j, Z = z * G + c; if (d >= m || X < 0 || Y < 0 || Z < 0 || X >= vol.nx || Y >= vol.ny || Z >= vol.nz) continue; const v = (Z * vol.ny + Y) * vol.nx + X; if (vol.tis[v] && A.own[v] >= 0) { m = d; b = v; } } near[(z * gy + y) * gx + x] = b; }
const out = WHO.map(([id, side]) => {
  const p = PLACES.find(p => p.id === id), L = voxels(vol, T, id, side), S = new Set(L), c = { o: side === 'L' ? 'right' : 'left', s: side === 'L' ? 'left' : 'right', dom: side === 'L' }, key = A.key(L[L.length >> 1]), g = new Array(near.length).fill(0), real = p.real && p.realSide === side ? REAL.find(r => r.id === p.real) : null;
  // the infarct and 5 mm around it. A finger on a phone is not more exact than that
  const wide = new Set(L); for (const i of L) A.ball([vol.o[0] + i % vol.nx * vol.sp, vol.o[1] + (i / vol.nx | 0) % vol.ny * vol.sp, vol.o[2] + (i / vol.nx / vol.ny | 0) * vol.sp], 5, j => wide.add(j));
  near.forEach((v, k) => { if (v < 0) return; const same = A.side(v) === side; g[k] = same && wide.has(v) ? 4 : same && A.key(v) === p.t ? 3 : same ? 2 : 1; });
  if (key !== p.t) console.error('check the territory of', id, key, p.t);
  const mid = [0, 0, 0]; for (const i of L) { mid[0] += i % vol.nx; mid[1] += (i / vol.nx | 0) % vol.ny; mid[2] += i / vol.nx / vol.ny | 0; }
  return { id: id + side, place: id, side, signs: p.signs(c), name: p.n, what: p.what, artery: p.artery, not: p.not, art: p.art, see: p.see, zoom: p.zoom, real: real && { id: real.id, who: real.who, o: real.o }, mid: mid.map((m, d) => Math.round((vol.o[d] + m / L.length * vol.sp) * 10) / 10), grid: g.join(''), L: [...L] };
});
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify({ grid: { dim: [gx, gy, gz], org: vol.o, sp: vol.sp * G }, vol: { dim: [vol.nx, vol.ny, vol.nz], org: vol.o, sp: vol.sp }, mri: { dim: vol.m.dim, cols: vol.m.cols, org: vol.m.org, sp: vol.m.sp }, out }));
