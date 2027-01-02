/* One artery wall, described by distances in millimeters. Every picture on the page is worked out from this file:
   the 3D cut-open artery, the drawn angiogram, CT and MRI, and the pressure sum. y runs up the neck and y = 0 is the fork. */
export const T = { OUT: 0, WALL: 1, FIBER: 2, LIPID: 3, BLEED: 4, CALC: 5, BLOOD: 6, CLOT: 7 };
export const Y0 = 12, LY = 9, TOP = 38, LOW = -16, MEDIA = .7, FAR = 2.5;
/* narrow: percent, against the artery above. out: mm the outer wall has moved. core, cap: 0 to 2. calc: 0 none, 1 spots, 2 outer shell. clot: 0 none, 1 on the surface, 2 floating */
/* The animations also use these, each from 0 to 1 and 1 when left out: fill (how far plaque has filled the bulb), tear, grow (clot on the wall), pit, leak (bleeding).
   They may also give core and cap in fractions. vasa (0 when left out) draws small vessels growing in. */
export const HEALTHY = { kind: 'none', narrow: 0, out: 0, core: 0, cap: 0, bleed: false, ulcer: false, calc: 0, clot: 0, backup: true, bp: 95 };
export const PLAQUE = { ...HEALTHY, kind: 'plaque', narrow: 30 };

const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ease = v => { v = clamp(v); return v * v * (3 - 2 * v); }, mix = (a, b, t) => a + (b - a) * t;
export const bump = y => { const u = (y - Y0) / LY; return Math.abs(u) < 1 ? Math.cos(u * Math.PI / 2) ** 2 : 0; };
export const icaX = y => 5.4 * ease((y + 3) / 17), ecaX = y => -5.4 * ease((y + 3) / 15);
export const icaR = y => y < 0 ? mix(3.4, 3.5, ease((y + 6) / 6)) : y < 13 ? mix(3.5, 3.75, ease(y / 6)) : mix(3.75, FAR, ease((y - 13) / 12));
const ecaR = y => y < 0 ? mix(3.4, 3.2, ease((y + 6) / 6)) : mix(3.2, 1.8, ease(y / 7));
/* the channel of the internal carotid at one height: center and radius */
export function channel(s, y) {
  const R = icaR(y), w = s.kind === 'plaque' ? bump(y) * (s.fill ?? 1) : 0, r = R - (R - FAR * (1 - s.narrow / 100)) * w;
  return { x: icaX(y) - (R - r) * .8, r };
}
export const outer = (s, y) => { const b = s.kind === 'plaque' ? s.out * bump(y) / 2 : 0; return { x: icaX(y) + b, r: icaR(y) + MEDIA + b }; };
const smin = (a, b, k) => { const h = clamp(.5 + .5 * (b - a) / k); return mix(b, a, h) - k * h * (1 - h); };
const ball = (x, y, z, cx, cy, cz, r, sy = 1) => { const a = x - cx, b = (y - cy) / sy, c = z - cz; return Math.sqrt(a * a + b * b + c * c) - r; };
const back = (s, y) => { const c = channel(s, y); return c.x + c.r; }; // the plaque side of the channel

/* signed distances: below zero is inside */
export function tube(s, x, y, z) { const c = channel(s, y), a = Math.hypot(x - c.x, z) - c.r, b = Math.hypot(x - ecaX(y), z) - ecaR(y); return smin(a, b, .02 + .9 * ease(y / 4)); }
export function skin(s, x, y, z) { const o = outer(s, y), a = Math.hypot(x - o.x, z) - o.r, b = Math.hypot(x - ecaX(y), z) - ecaR(y) - MEDIA; return smin(a, b, .02 + 1.2 * ease(y / 4)); }
const CAP = [1.15, .38, .38], CORE = [0, .72, 1], part = (a, v) => { const i = Math.min(1, v | 0); return mix(a[i], a[i + 1], v - i); };
function web(s, x, y, z) {
  const c = channel(s, 7), u = x - c.x; if (u < -.1 * c.r) return 9;
  return Math.max(Math.abs(y - (6 + .62 * (c.r - u))) - .34, -.1 * c.r - u);
}
export function clot(s, x, y, z) {
  if (!s.clot) return 9;
  const w = s.kind === 'web', y0 = w ? 10 : Y0 + 2.6;
  if (s.clot === 1) { const c = channel(s, y0); return w ? ball(x, y, z, c.x + c.r - 1.3, 9.4, 0, 1.5, 1.35) : ball(x, y, z, c.x + c.r + .1, y0, 0, Math.min(1.5, c.r * .9) * (s.grow ?? 1), 1.7); }
  // a finger of clot: it starts on the wall and lies in mid-channel further up
  const a = w ? 8.6 : Y0 + .5, len = 15, t = clamp((y - a) / len), c = channel(s, a + t * len), e = ease(t * 2.6), rad = Math.min(1.45, c.r * .56) * (t > .8 ? Math.sqrt(clamp(1 - ((t - .8) / .2) ** 2, .02)) : 1);
  const cx = mix(c.x + c.r - rad * .5, c.x, e); return Math.max(Math.hypot(x - cx, z) - rad * (y < a + .8 ? Math.sqrt(clamp(1 - ((a + .8 - y) / 1.4) ** 2, .02)) : 1), a - .6 - y, y - a - len);
}
function pit(s, x, y, z) { if (s.kind !== 'plaque' || !s.ulcer) return 9; const y1 = Y0 - .6, h = thickness(s), d = Math.min(1.9, Math.max(1.2, h * .62)) * (s.pit ?? 1); return Math.min(ball(x, y, z, back(s, y1) + d * .35, y1, 0, d, 1.15), 9); }
const crackY = Y0 + 2.6;
function crack(s, x, y, z) { return s.kind === 'plaque' && s.cap === 2 ? Math.max(Math.abs(y - crackY - (x - back(s, crackY)) * .35) - .42 * (s.tear ?? 1), Math.abs(z) - 2, x - back(s, crackY) - .9, back(s, crackY) - .8 - x) : 9; }
/* where blood runs, without the clot */
export function blood(s, x, y, z) {
  let d = tube(s, x, y, z); d = Math.min(d, Math.max(pit(s, x, y, z), skin(s, x, y, z) + MEDIA + .3), crack(s, x, y, z));
  if (s.kind === 'web') d = Math.max(d, -web(s, x, y, z)); return d;
}
const leaked = (s, x, y, z) => { const o = outer(s, Y0); return ball(x, y, z, o.x + o.r - MEDIA - .6, Y0 - 1.6, 0, s.leak * 7.5) < 0; };
export function tissue(s, x, y, z) {
  const k = skin(s, x, y, z); if (k > 0) return T.OUT;
  const b = blood(s, x, y, z); if (b < 0) return clot(s, x, y, z) < 0 ? T.CLOT : T.BLOOD;
  if (s.kind === 'web' && tube(s, x, y, z) < 0) return T.FIBER;
  if (s.kind !== 'plaque') return T.WALL;
  const c = channel(s, y), ang = Math.abs(Math.atan2(z, x - c.x)), dl = Math.hypot(x - c.x, z) - c.r, near = x > ecaX(y) + ecaR(y) || y > 4;
  if (s.calc === 2 && k > -1.05 && k < -.25 && ang < 1.75 && Math.abs(y - Y0) < 6.2 && near && (Math.sin(y * 2.1 + ang * 3) > -.75)) return T.CALC;
  if (k > -MEDIA) return T.WALL;
  if (s.calc === 1 && [[1.1, .5, .75], [-3.4, -.5, .6], [4.8, -.3, .6]].some(([a, g, r]) => { const o = outer(s, Y0 + a); return ball(x, y, z, o.x + (o.r - MEDIA - .55) * Math.cos(g * .4), Y0 + a, (o.r - .9) * Math.sin(g * .4), r) < 0; })) return T.CALC;
  const size = Math.max(part(CORE, s.core), s.bleed ? .72 : 0);
  if (size && near && dl > part(CAP, s.cap) && k < -MEDIA - .22 && ang < 1.25 * size && Math.abs(y - Y0) < 7.2 * size) return s.bleed && ((s.leak ?? 1) >= 1 || leaked(s, x, y, z)) && (s.core === 0 || y < Y0 + 1.2 + (dl - 1.4) * .8) ? T.BLEED : T.LIPID;
  return dl > .12 && bump(y) > .02 ? T.FIBER : T.WALL;
}
/* numbers for the panel, measured on the model and not copied from the sliders */
export function thickness(s) { if (s.kind !== 'plaque') return 0; const o = outer(s, Y0); return o.x + o.r - MEDIA - back(s, Y0); }
export function narrowing(s) { let r = 9; for (let y = 6; y < 26; y += .1) r = Math.min(r, channel(s, y).r); return Math.round(100 * (1 - r / channel(s, 32).r)); }

/* Teaching sum for flow. Pressure is lost where fast blood leaves the narrow part (1.5 x half density x speed squared, less the speed above it)
   plus friction. The brain arteries widen to keep flow until the pressure past the plaque is near 50 mmHg; below that flow falls with pressure. */
export function flow(s) {
  const need = 4.5e-6, r = Math.min(...Array.from({ length: 200 }, (_, i) => channel(s, 6 + i * .1).r)) / 1000, A = Math.PI * r * r, A0 = Math.PI * (FAR / 1000) ** 2, mm = 133.3;
  const lose = q => (1.5 * 530 * q * q * (1 / A - 1 / A0) ** 2 + 8 * .0035 * .008 * q / (Math.PI * r ** 4)) / mm, side = s.backup ? need / 12 : need / 120; // flow per mmHg through the circle of Willis
  const pass = d => { let a = 0, b = 3 * need; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; lose(m) < d ? a = m : b = m; } return a; };
  let lo = 0, hi = s.bp; for (let i = 0; i < 40; i++) { const p = (lo + hi) / 2, used = need * clamp(p / 50); pass(s.bp - p) + side * (s.bp - p) > used ? lo = p : hi = p; }
  const pressure = Math.round(lo), brain = Math.round(100 * clamp(lo / 50));
  return { pressure, brain, state: brain < 95 ? 2 : pressure < 65 ? 1 : 0 };
}
/* where a clot could start. Each one is [id, words] */
export function sources(s) {
  const o = [];
  if (s.clot === 2) o.push(['float', 'A clot already hangs in the stream.']); else if (s.clot === 1) o.push(['clot', 'A clot already sits on the wall.']);
  if (s.kind === 'web') o.push(['web', 'Blood lingers behind the shelf and can clot there.']);
  if (s.kind === 'plaque') {
    if (s.cap === 2) o.push(['cap', s.core || s.bleed ? 'The cap has torn, so blood touches the core.' : 'The surface has torn.']); else if (s.cap === 1 && (s.core || s.bleed)) o.push(['thin', 'The cap over the core is thin and may tear.']);
    if (s.ulcer) o.push(['ulcer', 'The surface has a pit where blood can sit.']);
    if (s.bleed) o.push(['bleed', 'There is bleeding inside the plaque.']);
    if (s.core && !s.bleed) o.push(['core', 'There is a soft core under the cap.']);
  }
  return o;
}
export const canShed = s => s.clot > 0 || s.kind === 'web' || s.kind === 'plaque' && (s.cap === 2 || s.ulcer);
/* What each test shows. Shared by the captions and the practice answers. */
export function tests(s) {
  const p = s.kind === 'plaque', n = narrowing(s), a = [], c = [], m = [];
  if (p) a.push(n > 0 ? `The channel is ${n}% narrowed.` : 'The channel looks open.'); else a.push(s.kind === 'web' ? 'A thin shelf at the back wall.' : 'The channel is normal.');
  if (p && s.ulcer) a.push('Dye fills a pit.'); if (s.clot) a.push('The clot leaves a gap in the dye.'); if (p) a.push('It cannot show the plaque itself.');
  if (p) c.push(`The plaque is ${thickness(s).toFixed(1)} mm thick.`); else c.push(s.kind === 'web' ? 'The shelf splits the channel on the cross-section.' : 'The wall is thin.');
  if (p && (s.core || s.bleed)) c.push('The core is dark. CT cannot reliably tell fat from old blood.'); if (p && s.calc === 2) c.push('Calcium lines the outer edge.'); if (p && s.calc === 1) c.push('There are spots of calcium.'); if (p && s.ulcer) c.push('Dye enters the plaque.'); if (s.clot === 2) c.push('Dye rings the clot on the cross-section.');
  if (p && s.bleed) m.push('The bleeding is bright.'); if (p && s.core && !s.bleed) m.push('The fatty core stays gray.'); if (p && s.cap) m.push(s.cap === 2 ? 'The cap line is broken.' : 'The cap is too thin to see well.'); if (s.kind === 'web') m.push('The shelf looks like a thin fold.'); if (!m.length) m.push(p ? 'There is no bright signal, so no sign of bleeding.' : 'The wall is thin and even.');
  return { angio: a.join(' '), ct: c.join(' '), mri: m.join(' ') };
}
const P = (o, name, note) => ({ s: { ...PLAQUE, ...o }, name, note });
export const PRESETS = [
  P({ kind: 'none', narrow: 0 }, 'Healthy artery', 'The wide part above the fork is the bulb. Most carotid plaque grows here.'),
  P({}, 'Quiet plaque', 'It narrows the artery by 30%. It is mostly scar tissue under a thick cap.'),
  P({ bleed: true, core: 1, cap: 1 }, 'Bleeding inside', 'The narrowing is still 30%. The channel looks the same as in the quiet plaque.'),
  P({ core: 2, cap: 2, clot: 1 }, 'Torn cap', 'The narrowing is still 30%. Blood now touches the fatty core and a clot has formed.'),
  P({ ulcer: true, core: 1 }, 'Ulcer', 'The narrowing is still 30%. Part of the surface is gone.'),
  P({ narrow: 0, out: 3.5, core: 2, cap: 1, bleed: true }, 'Grew outward', 'The narrowing is 0%, yet this is the thickest plaque in the list.'),
  P({ kind: 'web', narrow: 0 }, 'Carotid web', 'This is a thin shelf of the wall itself. It is not atherosclerosis.'),
  P({ core: 1, cap: 2, clot: 2 }, 'Floating clot', 'The clot holds on at its lower end and the rest lies in the stream.'),
  P({ narrow: 85, backup: false }, 'Tight but smooth', 'The narrowing is 85% and other arteries give little help. Now flow is the problem.'),
];
/* the quiet corner where blood turns in circles, if there is one */
export function pocket(s) {
  if (s.kind === 'web') { const c = channel(s, 9.6); return { x: c.x + c.r - 1.5, y: 9.4, r: 1.2 }; }
  return s.kind === 'plaque' && s.ulcer ? { x: back(s, Y0 - .6) + .5, y: Y0 - .6, r: .8 } : null;
}
/* where a piece of clot breaks off */
export function origin(s) { const w = s.kind === 'web', y = s.clot === 2 ? (w ? 8.6 : Y0 + .5) + 13 : s.clot ? (w ? 10.5 : Y0 + 3.6) : w ? 10 : s.cap === 2 ? Y0 + 2.6 : Y0 - .6, c = channel(s, y); return { y, x: c.x + (s.clot === 2 ? 0 : c.r * .5) }; }
