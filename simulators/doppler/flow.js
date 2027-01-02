/* Three small flow models for the "What changes the wave" tab. They teach the pattern, not one patient's numbers. */
/* Carotid: s = diameter narrowing 0 to .99, col = collateral supply 0 to 1.
   Pressure lost in the plaque grows with friction (radius^4) and turbulence (flow^2). The brain's small vessels open up to keep flow steady until they can open no more. */
export function carotid(s, col = .5) {
  if (s >= .995) return { flow: 0, jet: 0, jetD: 0, cca: { psv: 52, edv: 5 }, dist: null, mca: mcaFrom(0, col), drop: 1 };
  const r = 1 - s, k1 = 1e-4 * (r ** -4 - 1), k2 = 3e-4 * (r ** -2 - 1) ** 2, rmin = .5;
  let q = 1; if (1 - k1 - k2 < rmin) q = k2 < 1e-9 ? 1 / (rmin + k1) : (-(rmin + k1) + Math.sqrt((rmin + k1) ** 2 + 4 * k2)) / (2 * k2);
  const drop = Math.min(1, k1 * q + k2 * q * q), g = r ** -1.15, dia = 26 / 72 * (1 + .55 * Math.min(1, Math.max(0, (s - .4) / .4)));
  const jet = 72 * q * g, late = Math.min(1, drop / .5), dp = 72 * q * (1 - .22 * late);
  return { flow: q, jet, jetD: jet * Math.min(.6, dia), drop, cca: { psv: 85 - 33 * (1 - q), edv: 22 - 17 * (1 - q) }, dist: { psv: dp, edv: dp * (.37 + .2 * late), k: late > .55 ? 'parvus' : 'low' }, mca: mcaFrom(q, col, late) };
}
function mcaFrom(q, col, late = 1) { const f = Math.min(1, q + (1 - q) * col), m = 60 * f, pi = .9 - .4 * (1 - f) - .15 * late; return { psv: m * (1 + 2 / 3 * pi), edv: m * (1 - pi / 3), k: late > .75 && f < .85 ? 'blunt' : 'low', from: f }; }
/* Spasm: d = diameter narrowing of the MCA, f = blood flow to the whole brain (1 = normal) */
export function spasm(d, f) {
  const held = d < .45 ? 1 : 1 - (d - .45) * 2, m = 60 * f * held / (1 - d) ** 2, e = 37 * f * (1 - .12 * d), pi = Math.max(.55, .9 - .25 * (f - 1));
  return { mca: { psv: m * (1 + 2 / 3 * pi), edv: m * (1 - pi / 3) }, eica: { psv: e * (1 + 2 / 3 * .95), edv: e * (1 - .95 / 3) }, mfv: m, ext: e, lr: m / e };
}
export const mcaGrade = (m, r) => m < 120 ? 'none' : r < 3 ? 'hyper' : m > 200 && r > 6 ? 'severe' : m > 200 || r > 6 ? 'mixed' : m >= 150 ? 'moderate' : 'mild';
export const baGrade = (m, r) => m > 85 && r > 3 ? 'severe' : m > 85 && r > 2.5 ? 'moderate' : m > 70 && r > 2 ? 'present' : 'none';
/* Internal carotid against the accreditation commission table (2021, updated 2023). Each number gets its own band: 0 under 50%, 1 for 50 to 69%, 2 for 70% or more.
   plaque is the part of the width it fills, 0 to 1. grade: normal, 0, 1, 2 or mixed when the numbers or the plaque disagree. */
export function iac({ psv, ratio, edv, plaque = 0 }) {
  const b = (x, lo, hi) => x < lo ? 0 : x <= hi ? 1 : 2, p = b(psv, 180, 230), r = b(ratio, 2, 4), e = b(edv, 40, 100), half = plaque >= .5;
  const grade = p === r && r === e && (p > 0) === half ? (p === 0 && !plaque ? 'normal' : p) : p === 0 && psv >= 125 && r === 1 && half ? 1 : 'mixed';
  return { psv: p, ratio: r, edv: e, grade };
}
/* Sickle cell screening, ages 2 to 16, types SS and Sβ0 (ASH 2020). mean = time-averaged mean of the maximum velocity in the MCA or the end of the internal carotid. image = the machine shows a picture.
   twice: a second study is needed before treatment. once: one study is enough. */
export const scd = (mean, image) => image ? mean > 205 ? 'once' : mean >= 185 ? 'twice' : 'below' : mean > 220 ? 'once' : mean >= 200 ? 'twice' : mean >= 170 ? 'conditional' : 'normal';
/* What must be true before a brain death examination in an adult (2023 US guideline checklist). low = lowest core temperature so far, warm = hours at 36 °C or more since then. Drugs and metabolic causes are checked apart from this. */
export const ready = ({ temp, sys, map, low = 37, warm = 0 }) => ({ temp: temp >= 36, wait: low > 35.5 || warm >= 24, sys: sys >= 100, map: map >= 75 });
/* Pressure: arterial pressure 120/80 when the mean is 93, intracranial pressure icp in mmHg. Vessel tone adds to the closing pressure and fades as the vessels open at low perfusion pressure, so diastolic flow stops near the diastolic pressure and net flow stops near the mean. */
export function pressure(icp, map = 93) {
  const sys = map + 27, dia = map - 13, cpp = map - icp, close = icp + 26 * Math.max(0, Math.min(1, (cpp - 10) / 60)), sc = 1 + Math.min(.5, Math.max(0, (icp - 15) / 60)), s = (sys - close) * 1.2 * sc, d = (dia - close) * 1.2 * sc;
  if (s <= 9) return { k: 'none', cpp, f: null };
  if (d < -s * .3) return { k: s > 26 ? 'osc' : 'spike', cpp, f: { psv: Math.max(16, s), edv: 0, k: s > 26 ? 'osc' : 'spike' } };
  return { k: 'flow', cpp, f: { psv: s, edv: Math.max(0, d), k: d < s * .25 ? 'ext' : 'low', r: .21 + (1 / 3 - .21) * Math.max(0, Math.min(1, (d / s - .25) / .17)) } }; /* the wave narrows as diastolic flow falls */
}
