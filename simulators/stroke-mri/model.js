/* Lesions drawn into a real, normal-looking scan. Signals are relative to normal tissue (T1: white matter = 1, all others: brain = 1; ADC in 10⁻⁶ mm²/s).
   DWI is always worked out from T2 and ADC, as it is in a scanner, so the sequences agree with each other. */
const mix = (a, b, t) => a + (b - a) * t, cap = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), step = (a, b, v) => { const t = cap((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/* Blood by age, in hours. t1, t2, ss: center. r1, r2, rs: rim. ed: edema. gone: mm lost from the edge as it shrinks. */
const BLOOD = [
  { h: 1, t1: .74, r1: .72, t2: 1.75, r2: .6, ss: 1.12, rs: .1, adc: 620, ed: .25, gone: 0 },
  { h: 14, t1: .74, r1: .72, t2: 1.65, r2: .5, ss: 1.05, rs: .08, adc: 600, ed: .5, gone: 0 },
  { h: 30, t1: .68, r1: .7, t2: .42, r2: .4, ss: .1, rs: .05, adc: 560, ed: .75, gone: 0 },
  { h: 66, t1: .7, r1: .74, t2: .36, r2: .38, ss: .07, rs: .05, adc: 560, ed: .95, gone: 0 },
  { h: 96, t1: 1.12, r1: 1.62, t2: .36, r2: .38, ss: .08, rs: .05, adc: 580, ed: 1, gone: .2 },
  { h: 150, t1: 1.58, r1: 1.66, t2: .42, r2: .42, ss: .1, rs: .06, adc: 600, ed: .95, gone: .5 },
  { h: 192, t1: 1.6, r1: 1.68, t2: 2.1, r2: .8, ss: 1.05, rs: .1, adc: 760, ed: .8, gone: .8 },
  { h: 312, t1: 1.6, r1: 1.6, t2: 2.5, r2: .45, ss: 1.2, rs: .08, adc: 900, ed: .45, gone: 1.4 },
  { h: 504, t1: 1.5, r1: .62, t2: 2.2, r2: .26, ss: 1, rs: .05, adc: 1000, ed: .12, gone: 2 },
  { h: 720, t1: 1.05, r1: .58, t2: 1.7, r2: .24, ss: .7, rs: .05, adc: 1000, ed: .05, gone: 2.8 },
  { h: 2160, t1: .46, r1: .48, t2: .3, r2: .26, ss: .06, rs: .04, adc: 900, ed: 0, gone: 4 },
  { h: 8760, t1: .42, r1: .46, t2: .28, r2: .25, ss: .05, rs: .04, adc: 900, ed: 0, gone: 4.6 },
];
/* Infarct by age, in hours. adc and t2 follow the published averages. fluid: how much of the center has become a cavity. enh: contrast uptake. */
const DEAD = [
  { h: 0, adc: 1, t2: 1, t1: 1, fluid: 0, enh: 0 }, { h: 1, adc: .75, t2: 1, t1: 1, fluid: 0, enh: 0 }, { h: 3, adc: .65, t2: 1.03, t1: .99, fluid: 0, enh: 0 }, { h: 6, adc: .6, t2: 1.12, t1: .97, fluid: 0, enh: 0 },
  { h: 24, adc: .58, t2: 1.4, t1: .88, fluid: 0, enh: 0 }, { h: 72, adc: .57, t2: 1.6, t1: .8, fluid: 0, enh: .35 }, { h: 168, adc: .82, t2: 1.62, t1: .76, fluid: 0, enh: 1 }, { h: 216, adc: 1, t2: 1.62, t1: .76, fluid: 0, enh: 1 },
  { h: 336, adc: 1.3, t2: 1.7, t1: .72, fluid: .05, enh: 1 }, { h: 720, adc: 1.8, t2: 1.85, t1: .62, fluid: .35, enh: .7 }, { h: 2160, adc: 2.3, t2: 1.9, t1: .55, fluid: .9, enh: .05 }, { h: 8760, adc: 2.4, t2: 1.9, t1: .5, fluid: 1, enh: 0 },
];
export function at(list, h) { let i = 1; while (i < list.length - 1 && h > list[i].h) i++; const a = list[i - 1], b = list[i], t = cap((Math.log1p(h) - Math.log1p(a.h)) / (Math.log1p(b.h) - Math.log1p(a.h))), o = {}; for (const k in a) o[k] = mix(a[k], b[k], t); return o; }
export const blood = h => at(BLOOD, h), dead = h => at(DEAD, h);
/* Microbleeds, x y slice radius in scan pixels of 0.9 mm */
export const DOTS = {
  lobar: [[46, 160, 14, 2.4], [163, 150, 14, 2], [62, 184, 14, 2.6], [58, 168, 17, 2.2], [150, 172, 17, 2.7], [163, 118, 17, 2], [84, 188, 17, 2], [50, 146, 12, 2.4], [160, 168, 12, 2.6], [140, 197, 12, 2], [72, 172, 20, 2.4], [142, 160, 20, 2.2], [62, 118, 20, 1.9], [150, 182, 10, 2.4], [46, 128, 10, 2]],
  deep: [[80, 104, 12, 2.6], [131, 100, 12, 2.2], [96, 126, 12, 2.4], [116, 124, 12, 2], [97, 129, 14, 2.4], [84, 106, 14, 2], [118, 126, 14, 2.2], [100, 128, 8, 2.6], [108, 134, 8, 2], [78, 152, 6, 2.6], [101, 126, 6, 2.2], [130, 156, 6, 2]],
};
const hash = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); };
export function rough(x, y, z, s) { const a = x / s, b = y / s, i = Math.floor(a), j = Math.floor(b), u = step(0, 1, a - i), v = step(0, 1, b - j); return mix(mix(hash(i, j, z), hash(i + 1, j, z), u), mix(hash(i, j + 1, z), hash(i + 1, j + 1, z), u), v); }
/* p: normal signals at one point { t1, t2, fl, ss, adc, dwi }. L: { kind, h }. d: mm inside the hematoma edge (negative outside). w: 0 to 1, how far inside the infarct. */
export function paint(p, L, d, w, x, y, z) {
  let { t1, t2, fl, ss, adc } = p, ce = t1; const t0 = t2, a0 = adc;
  if (L.kind === 'bleed' && d > -14) {
    const b = blood(L.h), q = d - b.gone, white = .35 + .65 * step(.7, .86, p.t1), wet = p.t2 > 2 ? 0 : 1;
    const e = b.ed * step(-4 - 10 * b.ed, -2.5, d + 5 * (rough(x, y, z, 26) - .5)) * white * wet; t1 *= 1 - .26 * e; t2 *= 1 + 1.4 * e; fl *= 1 + 1.05 * e; ss *= 1 + .3 * e; adc += 620 * e;
    const inn = step(-.6, .6, q), core = step(1.2, 3.6, q), g = 1 + .14 * (rough(x, y, z, 5) - .5) + .1 * (rough(x, y, z, 2) - .5);
    const T = mix(b.r2, b.t2, core) * g;
    t1 = mix(t1, mix(b.r1, b.t1, core) * g, inn); t2 = mix(t2, T, inn); fl = mix(fl, T > 1 ? 1 + (T - 1) * .5 : T, inn); adc = mix(adc, b.adc, inn);
    ss = mix(ss, mix(b.rs, b.ss, core) * g, step(-2.2, -.6, q)); ce = t1;
  }
  if (L.kind === 'spot') w = z === L.z ? step(L.r + 1.2, L.r - 1.8, Math.hypot(x / 2 - L.x, (y / 2 - L.y) * .85) + 1.6 * (rough(x, y, z, 9) - .5)) : 0;
  if ((L.kind === 'infarct' || L.kind === 'spot') && w > .01) {
    const b = L.scar ? { ...dead(L.h), fluid: 0, adc: 1.4, t1: .78 } : dead(L.h), wet = 1 - step(1.9, 2.6, p.t2), v = step(.15, .75, w) * wet, c = b.fluid * step(.6, .95, w - .25 * rough(x, y, z, 14)), g = 1 + .12 * (rough(x, y, z, 7) - .5);
    adc *= mix(1, b.adc * g, v); t2 *= mix(1, b.t2 * g, v); fl *= mix(1, 1 + (b.t2 - 1) * .95, v); t1 *= mix(1, b.t1, v); ss *= mix(1, 1 + (b.t2 - 1) * .25, v);
    if (L.h > 500) { adc = mix(adc, 2500, c); t2 = mix(t2, 3.6, c); fl = mix(fl, .35, c); t1 = mix(t1, .3, c); ss = mix(ss, 1.9, c); }
    if (L.ht) { const k = v * step(.9, .78, p.t1) * step(.6, .72, rough(x, y, z, 6)); ss = mix(ss, .1, k); t2 = mix(t2, t2 * .55, k); t1 = mix(t1, 1.25, k * .8); fl = mix(fl, fl * .7, k); }
    ce = t1 + .75 * b.enh * v * (1 - c) * (.25 + .75 * step(.92, .7, p.t1)) * (.7 + .6 * rough(x, y, z, 6));
  }
  if (DOTS[L.kind]) for (const [a, b, k, r] of DOTS[L.kind]) { if (k !== z) continue; const s = Math.hypot(x / 2 - a, y / 2 - b); ss = mix(ss, .06, step(r + .7, r - .5, s)); t2 = mix(t2, t2 * .7, step(r * .5, 0, s)); }
  if (L.kind === 'sulcus' && z >= 19 && z <= 20) { const s = step(27, 20, Math.hypot(x / 2 - 76, y / 2 - 142)) * step(1.35, 1.8, p.t2); if (L.old) ss = mix(ss, .1, s); else { fl = mix(fl, 2.1, s); ss = mix(ss, .25, s); t2 = mix(t2, 1.5, s); } }
  return { t1, t2, fl, ss, adc, ce, dwi: p.dwi * t2 / t0 * Math.exp((a0 - adc) / 1000) };
}
/* ---------- naming the age ---------- */
export const BLEED = [
  { id: 'be', say: 'It Be', t: 'Hyperacute', when: 'under 24 hours', a: 0, b: 24, h: 6, t1: 'I', t2: 'B', what: 'Oxyhemoglobin, inside red cells', p: 'T1 is about the same as brain and T2 is slightly bright, so it can pass for any wet lesion. Look at GRE (T2*): a dark rim gives the blood away.' },
  { id: 'iddy', say: 'Iddy', t: 'Acute', when: '1 to 3 days', a: 24, b: 72, h: 48, t1: 'I', t2: 'D', what: 'Deoxyhemoglobin, inside red cells', p: 'T1 is still about the same as brain, or slightly darker, but T2 has turned dark. Swelling around it is growing.' },
  { id: 'biddy', say: 'Biddy', t: 'Early subacute', when: '3 to 7 days', a: 72, b: 168, h: 120, t1: 'B', t2: 'D', what: 'Methemoglobin, still inside red cells', p: 'T1 turns bright, starting at the edge and moving in. T2 stays dark because the red cells are still whole.' },
  { id: 'baby', say: 'Baby', t: 'Late subacute', when: '7 to 14 days', a: 168, b: 336, h: 264, t1: 'B', t2: 'B', what: 'Methemoglobin, free after red cells burst', p: 'Both T1 and T2 are bright. A dark rim of hemosiderin starts to form around it. The center can stay bright past 2 weeks, so a clearly dark rim on T2 points to an older bleed.' },
  { id: 'doo', say: 'Doodoo', t: 'Chronic', when: 'over 14 days', a: 336, b: 1e9, h: 2160, t1: 'D', t2: 'D', what: 'Hemosiderin, in scavenger cells', p: 'The change starts at the rim, which is dark on both. At first the center can still be bright. In the end only a thin dark slit is left, and that is what the rhyme describes. GRE (T2*) stays very dark for years.' },
];
export const DEADS = [
  { id: 'h', t: 'First hours', when: 'under about 6 hours', a: 0, b: 6, h: 3, s: ['Bright', 'Low', 'Normal or faint', 'Normal'], p: 'Water is trapped in swollen cells, so ADC drops first. FLAIR changes later. While it is still normal, there is a DWI-FLAIR mismatch. The limit is not sharp: the infarct already showed on FLAIR in 19% of patients in the first 1.5 hours, and in 67% between 4.5 and 6 hours.' },
  { id: 'w1', t: 'First week', when: '6 hours to 7 days', a: 6, b: 168, h: 72, s: ['Bright', 'Low', 'Bright', 'Slightly dark'], p: 'FLAIR and T2 are now bright, and ADC is still low. FLAIR is already bright in about half of patients at 3 to 4.5 hours, so this look can also be a stroke only hours old. Contrast uptake begins after about 3 days.' },
  { id: 'w2', t: 'Second week', when: '1 to 2 weeks', a: 168, b: 336, h: 240, s: ['Bright', 'Near normal', 'Bright', 'Dark'], p: 'ADC passes through normal at about day 9 on average, sooner in some patients. DWI is still bright, but now because of T2. Contrast uptake is common.' },
  { id: 'old', t: 'Weeks to months', when: 'over 2 weeks', a: 336, b: 1e9, h: 2160, s: ['Fades, then dark', 'High', 'Bright rim, dark center', 'Very dark'], p: 'Dead tissue is cleared and fluid often takes its place, but some old infarcts leave only a scar. ADC is high and stays high. From here on, MRI cannot tell months from years.' },
];
export const stageAt = (list, h) => list.find(s => h >= s.a && h < s.b) || list.at(-1);
/* Which stage fits the signals that a learner picked? */
export const nameBleed = (t1, t2) => BLEED.find(s => s.t1 === t1 && s.t2 === t2) || null;
export function nameInfarct(dwi, adc, flair) {
  if (adc === 'High') return dwi === 'Bright' ? null : 'old';
  if (dwi !== 'Bright') return null;
  if (adc === 'Low') return flair === 'Normal' ? 'h' : flair === 'Bright' ? 'w1' : null;
  return flair === 'Bright' ? 'w2' : null;
}
/* The curves in the stroke chart, from the same numbers that draw the pictures */
export const curve = (k, h) => { const b = dead(h); return k === 'adc' ? b.adc : k === 'flair' ? b.t2 : b.t2 * Math.exp(.78 * (1 - b.adc)); };
