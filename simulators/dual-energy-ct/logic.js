// The dual-energy arithmetic and the scoring, kept apart from the page so it can be tested in node.
// HU per mg/mL at 80 kVp and at 140 kVp with a 0.4 mm tin filter, calculated behind 18 cm of water (build/phys.py, SpekPy and xraylib).
export const IOD = [46.4, 15.2], CAL = [2.396, 1.304]; // iodine, and calcium as hydroxyapatite
export const SD = [3.6, 2.7]; // noise of the two images, HU
const VMI = [[40, 82.4], [50, 54.3], [60, 36.8], [70, 26], [80, 19.1], [100, 11.4], [120, 7.5], [140, 5.4], [160, 4.1], [190, 2.9]]; // HU per mg/mL of iodine at one photon energy
export const perKev = e => { const k = Math.max(40, Math.min(190, e)), i = Math.max(1, VMI.findIndex(v => v[0] >= k)), [a, p] = VMI[i - 1], [b, q] = VMI[i], t = Math.log(k / a) / Math.log(b / a); return p * (q / p) ** t; };
// Stored brightness (HU + 40) to soft tissue and calcium. Bone and natural calcium in the real scan are taken as everything above 85 HU.
export const split = v => { const b = v - 40, x = b - 85; return x > 0 ? [85 - 1.2 * x, 2.2 * x / (.4 * CAL[0] + .6 * CAL[1])] : [b, 0]; };
export const pair = (hu, i, c) => [hu + IOD[0] * i + CAL[0] * c, hu + IOD[1] * i + CAL[1] * c]; // blood changes both images equally, so it is part of hu
export const mixed = (l, h) => .4 * l + .6 * h;
export const iodine = (l, h) => (l - h) / (IOD[0] - IOD[1]); // takes the whole difference for iodine
export const vnc = (l, h) => h - IOD[1] * iodine(l, h);
export const vnca = (l, h) => h - CAL[1] * (l - h) / (CAL[0] - CAL[1]); // takes the whole difference for calcium. Not an independent measurement
export const kev = (l, h, k) => vnc(l, h) + perKev(k) * iodine(l, h);
export const VIEW = { mix: mixed, vnc, iod: iodine, vnca, kev, low: l => l, high: (l, h) => h };
export const hot = v => { const t = Math.max(0, Math.min(1, v / 3)); return [Math.min(1, t * 2.4) * 255, Math.max(0, Math.min(1, t * 2 - .55)) * 255, Math.max(0, t * 4 - 3.2) * 255]; }; // color of the iodine map, 0 to 3 mg/mL
export const mean = q => q.reduce((a, b) => a + b, 0) / q.length;
// Two measurements cannot fix three unknowns. Calcium gives exactly the same two values as this much blood (HU) with this much iodine (mg/mL), per mg/mL.
export const ALIAS = (() => { const i = (CAL[0] - CAL[1]) / (IOD[0] - IOD[1]); return { b: CAL[1] - IOD[1] * i, i }; })();
export const MAX = [75, 6, 50]; // ends of the sliders in the lab: blood in HU, iodine and calcium in mg/mL
export const fits = m => m.every((v, k) => v >= 0 && v <= MAX[k]);
export function twin(b, i, c) { // another mixture with the same values at both energies, or null
  if (c > 0) return [b + ALIAS.b * c, i + ALIAS.i * c, 0];
  const m = Math.min(b / ALIAS.b, i / ALIAS.i); return m < 1 ? null : [Math.max(0, b - ALIAS.b * m), Math.max(0, i - ALIAS.i * m), m];
}
// What the lab says about the mixture that was put in. b in HU, i and c in mg/mL.
export function verdict(b, i, c) {
  if (!b && !i && !c) return 'Nothing added. What you see is the real head and noise.';
  if (b && i && c) return 'You added all three. VNC stays bright from blood and from calcium. The iodine map is lit by contrast and by calcium.';
  if (c && i) return 'You added contrast and calcium. VNC stays bright although there is no blood. The calcium-removed image turns dark, because it treats the contrast as calcium and takes away too much.';
  if (c && b) return 'You added blood and calcium. The iodine map is lit although there is no contrast.';
  if (c) return 'You added calcium only. The iodine map is lit and VNC stays bright, although there is no contrast and no blood. The calcium-removed image matches normal brain, because here its assumption is right.';
  if (b && i) return 'You added blood and contrast. The iodine map is lit and VNC stays brighter than the brain around it.';
  if (b) return 'You added blood only. In this model it is equally bright at both energies, so VNC keeps it and the iodine map stays empty.';
  return 'You added contrast only. It is about three times as bright at 80 kVp as at 140 kVp. VNC matches normal brain, because here its assumption is right.';
}
export const right = (c, a) => a === c.a || !!c.ok?.includes(a); // ok: other readings that earn the same credit
export const grade = (c, a, b) => ({ first: right(c, a), second: b === 0, pts: right(c, a) + (b === 0) }); // the right answer to the second question is written first and shuffled on the page
export const order = (id, n) => { let h = 11; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; const o = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = (h >>> 16) % (i + 1);[o[i], o[j]] = [o[j], o[i]]; } return o; };
