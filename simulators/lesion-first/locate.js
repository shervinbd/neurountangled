// Works out where any marked infarct lies: the structures, the arteries, the signs, and what the pattern says about the cause. Nothing here draws.
import { exam } from '../vascular-territories/logic.js?v=20261230b';
import { TERR, KEY } from '../vascular-territories/facts.js?v=20261230b';
import { gun } from '../vascular-territories/volume.js?v=20261230b';

const BELOW = new Set(['pon', 'sca', 'aic', 'pic', 'med']), MID = new Set(['mid1', 'mid2', 'tec']), FRONT = new Set(['aca', 'heu', 'mcs', 'mci', 'lsa', 'ach']);
export const PLAIN = {
  'Accumbens Area': 'nucleus accumbens', 'Amygdala': 'amygdala', 'Basal Forebrain': 'basal forebrain', 'Caudal Anterior Cingulate': 'front of the cingulate gyrus', 'Caudal Middle Frontal': 'back of the middle frontal gyrus', 'Caudate': 'caudate nucleus', 'Cerebellum Gray Matter': 'cerebellar cortex', 'Cerebellum White Matter': 'cerebellar white matter', 'Cuneus': 'cuneus', 'Entorhinal': 'entorhinal cortex', 'Fusiform': 'fusiform gyrus', 'Hippocampus': 'hippocampus', 'Inferior Parietal': 'inferior parietal lobule', 'Inferior temporal': 'inferior temporal gyrus', 'Insula': 'insula', 'Isthmus Cingulate': 'back of the cingulate gyrus', 'Lateral Occipital': 'outer occipital lobe', 'Lateral Orbitofrontal': 'orbitofrontal cortex', 'Lingual': 'lingual gyrus', 'Medial Orbitofrontal': 'inner orbitofrontal cortex', 'Middle Temporal': 'middle temporal gyrus', 'Pallidum': 'globus pallidus', 'Paracentral': 'paracentral lobule (leg area)', 'Parahippocampal': 'parahippocampal gyrus', 'Pars Opercularis': 'inferior frontal gyrus, opercular part', 'Pars Orbitalis': 'inferior frontal gyrus, orbital part', 'Pars Triangularis': 'inferior frontal gyrus, triangular part', 'Pericalcarine': 'primary visual cortex', 'Postcentral': 'postcentral gyrus (sensory strip)', 'Posterior Cingulate': 'back of the cingulate gyrus', 'Precentral': 'precentral gyrus (motor strip)', 'Precuneus': 'precuneus', 'Putamen': 'putamen', 'Rostral Anterior Cingulate': 'front of the cingulate gyrus', 'Rostral Middle Frontal': 'front of the middle frontal gyrus', 'Superior Frontal': 'superior frontal gyrus', 'Superior Parietal': 'superior parietal lobule', 'Superior Temporal': 'superior temporal gyrus', 'Supramarginal': 'supramarginal gyrus', 'Thalamus': 'thalamus', 'Transverse Temporal': 'primary auditory cortex', 'Ventral Diencephalon': 'hypothalamus and subthalamic area', 'Vermal lobules I-V': 'upper vermis', 'Vermal lobules VI-VII': 'middle vermis', 'Vermal lobules VIII-X': 'lower vermis', 'Midbrain': 'midbrain', 'Pons': 'pons', 'Medulla': 'medulla', 'Internal capsule, front limb': 'internal capsule, front limb', 'Internal capsule, back limb': 'internal capsule, back limb', 'Corona radiata': 'corona radiata', 'Centrum semiovale': 'centrum semiovale', 'Corpus callosum': 'corpus callosum',
};
const DEEP = new Set(['Accumbens Area', 'Basal Forebrain', 'Caudate', 'Pallidum', 'Putamen', 'Thalamus', 'Ventral Diencephalon', 'Internal capsule, front limb', 'Internal capsule, back limb', 'Corona radiata', 'Centrum semiovale', 'Corpus callosum', 'Cerebellum White Matter', 'Midbrain', 'Pons', 'Medulla']);
const xyz = (v, i) => [i % v.nx, (i / v.nx | 0) % v.ny, i / v.nx / v.ny | 0], mm = (v, i) => xyz(v, i).map((c, d) => v.o[d] + c * v.sp);

export class Atlas {
  /** d: map.json. vol: the volume. T: the artery tree. */
  async load(d, vol, T) {
    this.vol = vol; this.T = T; this.d = d; this.names = ['', ...d.names]; this.lab = await gun(d.lab, Uint8Array); this.size = {}; const own = this.own = new Int16Array(vol.n).fill(-1);
    for (let i = 0; i < vol.n; i++) if (vol.tis[i] && vol.node[i]) own[i] = T.own[vol.node[i] - 1];
    for (let i = 0; i < vol.n; i++) if (vol.tis[i] && this.lab[i] && this.lab[i] < 128) { const k = this.lab[i] + this.side(i); this.size[k] = (this.size[k] || 0) + 1; }
    // for each point of each pathway or area: the voxels around it, without the ones that belong to an artery on the wrong side of a border
    this.fn = {}; for (const k in d.fn) { const { r, no } = d.fn[k], not = new Set(no.split(' ')); this.fn[k] = {}; for (const s of ['L', 'R']) this.fn[k][s] = d.fn[k][s].map(p => { const o = []; this.ball(p, r, i => { if (own[i] >= 0 && !not.has(T.B[own[i]].g)) o.push(i); }); return o; }).filter(o => o.length > 3); }
    return this;
  }
  mid(z) { const { mid, midz } = this.d, n = midz.length; if (z <= midz[0]) return mid[0]; for (let i = 1; i < n; i++) if (z <= midz[i]) return mid[i - 1] + (mid[i] - mid[i - 1]) * (z - midz[i - 1]) / (midz[i] - midz[i - 1]); return mid[n - 1]; }
  key(i) { const b = this.own[i]; return b < 0 ? '' : KEY[this.T.B[b].id]; }
  below(i) { const b = this.own[i]; return b >= 0 && (BELOW.has(this.key(i)) || MID.has(this.T.B[b].id)); }
  /** Side of a voxel. In the brainstem the midline decides, elsewhere the artery that feeds it. */
  side(i) { const b = this.own[i] >= 0 && this.T.B[this.own[i]], stem = ['Midbrain', 'Pons', 'Medulla'].includes(this.names[this.lab[i] & 127]); if (b && b.side !== 'M' && !stem) return b.side; const [x, , z] = mm(this.vol, i); return x < (z < -4 ? this.mid(z) : 0) ? 'L' : 'R'; }
  ball(c, r, f) { const v = this.vol, a = [0, 1, 2].map(d => (c[d] - v.o[d]) / v.sp), R = r / v.sp, lim = [v.nx, v.ny, v.nz], lo = a.map(x => Math.max(0, Math.ceil(x - R))), hi = a.map((x, d) => Math.min(lim[d] - 1, Math.floor(x + R))); for (let z = lo[2]; z <= hi[2]; z++) for (let y = lo[1]; y <= hi[1]; y++) for (let x = lo[0]; x <= hi[0]; x++) if ((x - a[0]) ** 2 + (y - a[1]) ** 2 + (z - a[2]) ** 2 <= R * R) f((z * v.ny + y) * v.nx + x, x, y, z); }
  /** One mark: a slightly uneven ball of tissue around voxel i. It stays on its side, and above or below the tentorium. */
  blob(i, r) { const s = this.side(i), b = this.below(i), c = mm(this.vol, i), o = [], v = this.vol; this.ball(c, r * 1.15, (j, x, y, z) => { if (!v.tis[j] || this.own[j] < 0 || this.side(j) !== s || this.below(j) !== b) return; const p = [v.o[0] + x * v.sp - c[0], v.o[1] + y * v.sp - c[1], v.o[2] + z * v.sp - c[2]].map(q => q / r); if (r < 4 ? Math.hypot(...p) <= 1 : Math.hypot(...p) <= 1 + .08 * Math.sin(p[1] * 5 + p[2] * 3) + .06 * Math.sin(p[0] * 7 - p[2] * 4 + 1)) o.push(j); }); return o.length ? o : [i]; }
  /** Everything that the branch at voxel i feeds. */
  branch(i) { const b = this.own[i], o = []; for (let j = 0; j < this.own.length; j++) if (this.own[j] === b && this.vol.tis[j]) o.push(j); return o; }
  /** Separate infarcts in a set of voxels, largest first. Gaps up to 4.5 mm, such as a sulcus, count as one. */
  foci(set) {
    const v = this.vol, left = this.mask ||= new Uint8Array(v.n), out = [], N = []; for (let z = -3; z <= 3; z++) for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (x * x + y * y + z * z <= 9 && (x || y || z)) N.push((z * v.ny + y) * v.nx + x);
    for (const i of set) left[i] = 1;
    for (const a of set) { if (!left[a]) continue; const q = [a], o = []; left[a] = 0; while (q.length) { const i = q.pop(); o.push(i); for (const d of N) if (left[i + d]) { left[i + d] = 0; q.push(i + d); } } out.push(o); }
    const big = out.filter(o => o.length > 2).sort((a, b) => b.length - a.length); return big.length ? big : out.slice(0, 1);
  }
  /** Longest extent in mm, measured along 13 directions. */
  len(list) { const D = []; for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = 0; z <= 1; z++) if (z || y > 0 || (!y && x > 0)) { const n = Math.hypot(x, y, z); D.push([x / n, y / n, z / n, 1e9, -1e9]); } for (const i of list) { const p = xyz(this.vol, i); for (const d of D) { const t = p[0] * d[0] + p[1] * d[1] + p[2] * d[2]; if (t < d[3]) d[3] = t; if (t > d[4]) d[4] = t; } } return (Math.max(...D.map(d => d[4] - d[3])) + 1) * this.vol.sp; }
  /** Structures hit: name, side, share of the infarct, share of the structure. */
  parts(list) { const c = {}; for (const i of list) { let l = this.lab[i]; if (l > 127 && DEEP.has(this.names[l & 127])) l &= 127; const k = l + '|' + this.side(i); if (l) c[k] = (c[k] || 0) + 1; } return Object.entries(c).map(([k, n]) => { const [l, s] = k.split('|'), id = this.names[l & 127], white = l > 127 && !DEEP.has(id); return { id, white, side: s, n: (white ? 'white matter under the ' : '') + PLAIN[id], share: n / list.length, of: white ? null : n / (this.size[l + s] || 1), ml: n * this.vol.sp ** 3 / 1000 }; }).sort((a, b) => b.share - a.share); }
  /** Territories hit: key, side, share of the infarct, branches. */
  terr(list) { const c = {}; for (const i of list) { const b = this.T.B[this.own[i]]; if (!b) continue; const k = KEY[b.id], s = b.side === 'M' ? this.side(i) : b.side, q = c[k + s] ||= { key: k, side: s, n: 0, br: {} }; q.n++; q.br[b.id] = (q.br[b.id] || 0) + 1; } return Object.values(c).map(q => ({ ...q, share: q.n / list.length, br: Object.entries(q.br).sort((a, b) => b[1] - a[1]).map(x => x[0]) })).sort((a, b) => b.n - a.n); }
  /** Bedside signs. Runs the exam of Vascular territories on what was marked instead of on a closed artery. */
  signs(set) {
    const T = this.T, own = [...T.own], dead = new Array(T.n).fill(0), fn = {};
    for (const k in this.fn) { fn[k] = {}; for (const s of ['L', 'R']) fn[k][s] = this.fn[k][s].map(vx => { const hit = vx.filter(i => set.has(i)); let f = hit.length / vx.length; if (!f) return [[], 0]; f = Math.min(1, f * 1.4); /* a pathway that is mostly cut does not work */ const c = {}; hit.forEach(i => c[this.own[i]] = (c[this.own[i]] || 0) + 1); own.push(+Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]); dead.push(1); return [[own.length - 1, f * 100], 0]; }); }
    const r = exam({ ...T, own }, fn, { dead, col: new Uint8Array(dead.length) }), has = q => r.list.some(x => q.test(x.t)), v = (k, s) => r.L[k][s].v, W = { L: 'left', R: 'right' }, O = { L: 'right', R: 'left' }, add = (q, t, w) => r.list.push({ r: q, t, w, n: -1 });
    // what a closed artery shows by itself, but a mark has to be asked for
    const num = ['L', 'R'].filter(s => v('vpl', s) > .4 && !has(new RegExp('^Numb.*(' + O[s] + '|both)'))); if (num.length === 2) add(2, 'Numb or tingling on both sides', 'Sensory nucleus of the thalamus'); else if (num.length) add(2, `Numb or tingling ${O[num[0]]} face, arm and leg`, 'Sensory nucleus of the thalamus');
    for (const s of ['L', 'R']) { if (v('cbi', s) > .4 && !has(/Vertigo/)) add(5, 'Vertigo and vomiting', 'Lower cerebellum, which is tied to the balance system'); if (v('cbi', s) > .4 && !has(new RegExp('Falls to the ' + W[s]))) add(6.1, `Falls to the ${W[s]}, cannot walk straight`, 'Lower cerebellum'); if (v('floc', s) > .5 && v('mcp', s) > .4 && !has(/Vertigo|vertigo/)) add(5, 'Vertigo', 'Flocculus and its connections'); }
    // the motor strip is long: the model tests only the hand, the leg and the face, so its share decides the rest
    const strip = this.names.indexOf('Precentral'), hit = { L: 0, R: 0 }; for (const i of set) if (this.lab[i] === strip) hit[this.side(i)]++;
    for (const s of ['L', 'R']) { const f = hit[s] / this.size[strip + s], j = r.list.findIndex(x => new RegExp('^Weak ' + O[s] + ' face$').test(x.t)), any = r.list.some(x => new RegExp('^Weak ' + O[s]).test(x.t)); if (f > .25 && (j >= 0 || !any)) { if (j >= 0) r.list.splice(j, 1); add(1, `Weak ${O[s]} face and arm, leg less so`, 'Lower and middle part of the motor strip'); } else if (f > .04 && !any) add(1.4, `Perhaps slight weakness of the ${O[s]} face or arm`, 'Edge of the motor strip'); }
    r.list.sort((a, b) => a.r - b.r); return r;
  }
  /** The whole answer for a set of voxels. */
  read(set) {
    const v = this.vol, all = [...set], foci = this.foci(all).map(list => { const terr = this.terr(list), parts = this.parts(list), len = this.len(list), top = terr[0]; let bz = 0, deep = 0; for (const i of list) { if (v.bz[i]) bz++; if (this.lab[i] > 127 || DEEP.has(this.names[this.lab[i]])) deep++; } return { list, ml: list.length * v.sp ** 3 / 1000, len, terr, parts, top, bz: bz / list.length, deep: deep / list.length, surf: this.surface(list), hits: terr.filter(t => t === top || t.share >= .15 && t.n > 4) }; });
    const map = new Map(); for (const f of foci) for (const t of f.hits) { const k = t.key + t.side, o = map.get(k); if (o) { o.n += t.n; for (const b of t.br) if (!o.br.includes(b)) o.br.push(b); } else map.set(k, { ...t, br: [...t.br] }); }
    const terr = [...map.values()].sort((a, b) => b.n - a.n), beds = new Set(terr.map(t => FRONT.has(t.key) ? 'C' + t.side : 'V'));
    return { ml: all.length * v.sp ** 3 / 1000, foci, terr, beds, parts: this.parts(all), signs: this.signs(set).list, shared: shared(terr, beds), ...judge(foci, terr, beds) };
  }
  /** Does a pons infarct reach the front surface? True if there is no tissue just in front of it. */
  surface(list) { const v = this.vol, m = new Map(); for (const i of list) { const [x, y, z] = xyz(v, i), k = x + ',' + z; if (!m.has(k) || m.get(k)[1] < y) m.set(k, [i, y]); } let n = 0; for (const [i] of m.values()) { let open = 1; for (let d = 1; d <= 2; d++) if (v.tis[i + d * v.nx]) open = 0; n += open; } return n / m.size > .25; }
}
const SD = { L: 'left', R: 'right' };
/** The last artery that all marked places have in common. src: artery, neck, back or heart. */
export function shared(terr, beds) {
  if (!terr.length) return null; const keys = new Set(terr.map(t => t.key)), sides = new Set(terr.map(t => t.side)), s = SD[terr[0].side], within = (...a) => [...keys].every(k => a.includes(k));
  if (terr.length === 1) return { t: TERR[terr[0].key].n, s, src: 'artery', one: 1 };
  if (beds.size === 1 && !beds.has('V')) return within('mcs', 'mci', 'lsa') ? { t: `The ${s} middle cerebral artery (M1)`, src: 'artery', why: 'It feeds all of these places. A clot or a tight plaque there, or a source further up, can explain them together.' } : { t: `The ${s} internal carotid artery`, src: 'neck', why: 'It is the last artery that feeds all of these places. One plaque in the neck can explain them together. So can a clot from the heart.' };
  if (beds.size === 1) return within('pca', 'tha') && sides.size === 1 ? { t: `The ${s} posterior cerebral artery (P1)`, src: 'artery', why: 'It feeds all of these places. Look for a clot there, and then further up.' } : within('pic', 'med') && sides.size === 1 ? { t: `The ${s} vertebral artery`, src: 'back', why: 'It feeds all of these places. Look for plaque or dissection, and then for a clot from the heart.' } : { t: 'The basilar artery, or a vertebral artery below it', src: 'back', why: 'All of these places are fed from here. Plaque, dissection or a clot from the heart can explain them together.' };
  if (within('aca') && sides.size === 2) return { t: 'No single artery in most people', src: 'heart', why: 'In a few people one A1 feeds both inner frontal lobes, so one clot can do this. If both A1 arteries are normal, look at the heart and the aorta.' };
  const pca = beds.size === 2 && beds.has('V') && sides.size === 1 && [...keys].every(k => FRONT.has(k) || k === 'pca' || k === 'tha');
  return { t: 'No single brain artery', src: 'heart', why: pca ? 'The front and back of the brain have separate supplies, so think of the heart, the aorta or the blood itself. One exception: if this PCA arises from the carotid (fetal PCA), one carotid can explain it all.' : 'Only the heart and the aorta lie upstream of all of these places. Blood that clots too easily, as in cancer, can also do this.' };
}
/** Chooses the worked example or the pattern whose causes fit. kind: place or pattern. */
function judge(foci, terr, beds) {
  const f = foci[0]; if (!f) return {};
  if (foci.length > 1) {
    if (beds.size > 1) return { kind: 'pattern', id: 'shower', kang: beds.has('V') ? 'antpost' : 'bilat' };
    if (terr.every(t => t.key === 'tha') && terr.length === 2) return { kind: 'place', id: 'perch', kang: '' };
    if (beds.has('V')) return { kind: 'back', kang: '' }; const n = foci.reduce((a, x) => a + x.list.length, 0), bz = foci.reduce((a, x) => a + x.bz * x.list.length, 0) / n, deep = foci.reduce((a, x) => a + x.deep * x.list.length, 0) / n;
    const edge = foci.filter(x => new Set(x.hits.map(t => ({ mcs: 'm', mci: 'm' })[t.key] || t.key)).size > 1).length; if (edge > 1 && edge >= foci.length / 2 && deep < .5) return { kind: 'pattern', id: 'edge' };
    return bz > .5 && foci.length > 2 ? { kind: 'pattern', id: deep > .5 ? 'border' : 'edge' } : { kind: 'pattern', id: 'scatter', kang: new Set(terr.map(t => ({ mcs: 'm', mci: 'm', lsa: 'm', heu: 'aca' })[t.key] || t.key)).size > 1 ? 'oneac' : 'scatter' };
  }
  const k = f.top.key, b = f.top.br[0], small = f.len <= 20, P = (id, kang) => ({ kind: 'place', id, kang }), front = beds.size && !beds.has('V');
  if (k === 'pon') return small && !f.surf ? { kind: 'pattern', id: 'ponsdeep' } : P('pons'); if (k === 'aic') return P('aica'); if (k === 'sca') return P('sca'); if (k === 'pic') return P(f.parts[0].id === 'Medulla' ? 'medlat' : 'pica'); if (k === 'med') return P(/^(mme|asa)/.test(b) ? 'medmed' : 'medlat');
  if (k === 'tha') return P(MID.has(b) || f.parts[0].id === 'Midbrain' ? 'mid' : terr.filter(t => t.key === 'tha').length > 1 ? 'perch' : 'thlat', small ? f.len < 15 ? 'sub1' : 'sub2' : '');
  const cort = f.deep < .8, kg = cort ? f.deep < .25 ? 'cort' : 'both' : f.len < 15 ? 'sub1' : 'sub2';
  if (k === 'heu') return P('caud', kg); if (k === 'ach') return P('acha', kg); if (k === 'lsa') return P(small ? 'lacune' : 'striato', kg);
  if (!cort && small && front) return { kind: 'pattern', id: 'lacune', kang: kg };
  if (k === 'mcs' && small && f.parts.some(p => p.id === 'Precentral' && p.share > .3) && f.top.br.some(x => x === 'cen' || x === 'prc')) return P('hand', kg);
  return P(k, kg);
}
