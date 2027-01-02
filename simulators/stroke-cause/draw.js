/* Drawn test results. Every function returns markup made for a dark card. Only the heart ultrasound clips come from patients. */
const f = v => +v.toFixed(1), T = (x, y, t, o = '') => `<text x="${x}" y="${y}" ${o}>${t}</text>`;
const svg = (w, h, label, body) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg>`;

/* ---------- ECG: 25 mm/s and 10 mm/mV at 4 px per mm ---------- */
const bump = (t, c, w, a) => a * Math.exp(-(((t - c) / w) ** 2));
const beat = (t, { p = .13, q = -.09, r = 1.05, s = -.22, tw = .26, pc = -.17 } = {}) => bump(t, pc, .026, p) + bump(t, -.028, .009, q) + bump(t, 0, .013, r) + bump(t, .03, .011, s) + bump(t, .27, .055, tw);
const QS = { r: .05, q: 0, s: 0, tw: -.3 };
const fib = t => .045 * Math.sin(t * 37) + .035 * Math.sin(t * 46.3 + 1) + .02 * Math.sin(t * 61 + 2);
const AF = [.5, .72, .58, .84, .47, .66, .55, .7, .6, .62, .5, .77];
const run = (from, gaps, o) => { let t = from; return gaps.map(g => { const b = [t, o]; t += g; return b; }); };
const ECGS = {
  sinus: ['Sinus rhythm: one P wave before every beat, at regular intervals', () => run(.4, Array(9).fill(.82)), () => 0],
  af: ['Atrial fibrillation: irregular beats with no P waves', () => run(.3, AF, { p: 0 }), fib],
  pac: ['Sinus rhythm with early atrial beats', () => [.4, 1.22, 1.74, 2.78, 3.6, 4.1, 5.15, 5.97].map((t, i) => [t, i === 2 || i === 5 ? { p: .22, pc: -.13 } : {}]), () => 0],
  parox: ['Sinus rhythm that turns into atrial fibrillation', () => [...run(.4, [.82, .82, .82]), [2.45, { p: .22, pc: -.13 }], ...run(2.95, AF.slice(0, 6), { p: 0 })], t => t > 2.7 ? fib(t) : 0],
  q: ['Sinus rhythm in lead V2, with a deep Q wave in place of the normal R wave', () => run(.4, Array(9).fill(.78), { ...QS, wide: 1 }), () => 0],
};
export function ecg(kind) {
  const [label, beats, base] = ECGS[kind], bs = beats(), W = 640, H = 136, y0 = kind === 'q' ? 52 : 88; let g = '', d = '';
  for (let x = 0; x <= W; x += 4) g += `<path d="M${x} 0V${H}" stroke="#f0a9a0" stroke-width="${x % 20 ? .35 : 1}"/>`;
  for (let y = 0; y <= H; y += 4) g += `<path d="M0 ${y}H${W}" stroke="#f0a9a0" stroke-width="${y % 20 ? .35 : 1}"/>`;
  for (let x = 0; x <= W; x += .6) { const t = x / 100; let v = base(t); for (const [c, o] of bs) if (Math.abs(t - c) < .5) v += beat(t - c, o) + (o?.wide ? bump(t - c, .005, .034, -1.3) : 0); d += `${x ? 'L' : 'M'}${f(x)} ${f(y0 - v * 52)}`; }
  const note = kind === 'parox' ? `<path d="M270 12V126" stroke="#1745a8" stroke-width="2" stroke-dasharray="5 4"/>${T(278, 22, 'Atrial fibrillation starts', 'fill="#1745a8"')}` : '';
  return svg(W, H, label, `<rect width="${W}" height="${H}" fill="#fff6f3"/>${g}<path d="${d}" fill="none" stroke="#14192b" stroke-width="1.7" stroke-linejoin="round"/>${T(8, 18, kind === 'q' ? 'V2' : 'II', 'fill="#14192b" class="b"')}${note}`);
}

/* ---------- arteries, seen from the front, with a close-up ---------- */
const VES = [['M125 398C125 330 197 330 200 398', 17], ['M142 350L118 322', 9], ['M118 322L40 316', 8], ['M118 322L112 226', 9], ['M165 347L192 226', 9], ['M182 352L262 316', 8],
  ['M112 226C96 190 102 170 104 150S108 112 118 100', 7], ['M112 226C96 205 86 190 80 160', 4], ['M192 226C208 190 202 170 200 150S196 112 186 100', 7], ['M192 226C208 205 218 190 224 160', 4],
  ['M98 320C120 305 134 300 134 270V185C134 165 146 158 152 142', 5], ['M206 330C184 305 170 300 170 270V185C170 165 158 158 152 142', 5], ['M152 142V104', 7], ['M152 104C140 96 130 98 112 78', 4], ['M152 104C164 96 174 98 192 78', 4],
  ['M118 100C100 92 70 92 34 66', 6], ['M118 100C132 86 142 74 142 22', 5], ['M186 100C204 92 234 92 270 66', 6], ['M186 100C172 86 162 74 162 22', 5],
  ['M92 93C90 80 86 70 88 58', 1.6], ['M82 91C80 78 76 68 76 56', 1.6], ['M212 93C214 80 218 70 216 58', 1.6], ['M222 91C224 78 228 68 228 56', 1.6]];
const SPOT = { carotid: [193, 214, 'Left carotid artery'], web: [193, 214, 'Left carotid artery'], dissect: [134, 195, 'Right vertebral artery'], basilar: [152, 122, 'Basilar artery'] };
const SAY = { '': 'Smooth and open', carotid: 'Short, uneven plaque', dissect: 'Long, smooth taper', web: 'Web: a thin shelf', basilar: 'Plaque at a branch' };
const R = 30, hump = (y, c, w, p = 2) => Math.exp(-(Math.abs((y - c) / w) ** p));
const EDGE = {
  '': () => [R, R],
  carotid: y => [R - 21 * hump(y, 205, 27) - 4 * hump(y, 178, 9), R - 27 * hump(y, 212, 24) - 5 * hump(y, 242, 9)],
  dissect: y => { const k = y > 285 ? 0 : Math.max(0, Math.min(1, (285 - y) / 105)); return [R - 8 * k, R - 44 * k]; },
  web: () => [R, R],
  basilar: y => [R - 5 * hump(y, 215, 30), R - 41 * hump(y, 205, 32)],
};
function closeUp(kind) {
  const cx = 415, l = [], r = []; for (let y = 105; y <= 305; y += 4) { const [a, b] = EDGE[kind](y); l.push(`${f(cx - a)} ${y}`); r.unshift(`${f(cx + b)} ${y}`); }
  const wall = `<rect x="${cx - R - 6}" y="105" width="${2 * R + 12}" height="200" fill="#c9ab98"/><rect x="${cx - R}" y="105" width="${2 * R}" height="200" fill="${kind === 'dissect' ? '#6d2c7c' : '#f0cf6a'}"/>`;
  const extra = kind === 'web' ? `<path d="M${cx + R} 214L${cx - 6} 192L${cx - 4} 189L${cx + R} 202Z" fill="#c9ab98"/>` : '';
  const branch = kind === 'basilar' ? `<path d="M${cx + R} 199H${cx + 76}V211H${cx + R}Z" fill="#8d3b43"/>` : '';
  return `<clipPath id="cu-${kind || 'n'}"><circle cx="${cx}" cy="205" r="92"/></clipPath><g clip-path="url(#cu-${kind || 'n'})"><rect x="320" y="110" width="190" height="190" fill="#2c2c2f"/>${wall}${branch}<path d="M${l.join('L')}L${r.join('L')}Z" fill="#e5636b"/>${extra}</g><circle cx="${cx}" cy="205" r="92" fill="none" stroke="#ffd23f" stroke-width="2.5"/>`;
}
export function tree(kind = '', neck = false) {
  let g = ''; for (const [d, w] of VES) g += `<path d="${d}" stroke="#e5636b" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
  if (kind === 'map') {
    g += `<path d="M150 418C96 418 96 462 150 496C204 462 204 418 150 418Z" fill="#b8434d"/>`;
    const tag = (x, y, n, t, s) => `<path d="M${x} ${y}L318 ${n}" stroke="#ffd23f" stroke-width="1.5" fill="none"/><circle cx="${x}" cy="${y}" r="7" fill="none" stroke="#ffd23f" stroke-width="2.5"/>${T(324, n - 2, t, 'class="b"')}${T(324, n + 16, s, 'class="d"')}`;
    g += tag(222, 70, 40, 'Small deep artery', 'Blocks at its own wall') + tag(200, 168, 130, 'Large artery', 'Plaque sheds clots or') + T(324, 164, 'cuts the flow', 'class="d"') + tag(170, 240, 230, 'Artery wall tear', 'One of the other causes') + tag(168, 452, 400, 'Heart', 'Clots travel anywhere') + `${T(324, 300, 'Blood itself', 'class="b"')}${T(324, 318, 'Cancer, clotting disease', 'class="d"')}`;
    return svg(520, 505, 'Arteries from the heart to the brain, with the places where strokes start', g + T(8, 200, 'R') + T(284, 200, 'L'));
  }
  const s = SPOT[kind]; let cap = s ? `<path d="M${s[0]} ${s[1]}L324 205" stroke="#ffd23f" stroke-width="1.5"/><circle cx="${s[0]}" cy="${s[1]}" r="17" fill="none" stroke="#ffd23f" stroke-width="2.5"/>${T(415, 92, s[2], 'text-anchor="middle" class="b"')}` : T(415, 92, 'Close-up', 'text-anchor="middle" class="b"');
  cap += T(415, 324, SAY[kind], 'text-anchor="middle"');
  if (neck) g = `<g opacity=".28">${g}</g><g>${[3, 4, 6, 7, 8, 9].map(i => `<path d="${VES[i][0]}" stroke="#e5636b" stroke-width="${VES[i][1]}" fill="none" stroke-linecap="round"/>`).join('')}</g>`;
  return svg(520, 405, `Arteries of the neck and brain, seen from the front. ${s ? s[2] + '. ' : ''}${SAY[kind]}`, g + T(8, 200, 'R') + T(284, 200, 'L') + closeUp(kind) + cap);
}

/* ---------- neck MRI with fat suppression, one slice ---------- */
export function wall(kind) {
  const v = (x, b) => `<circle cx="${x}" cy="196" r="15" fill="#3c4048"/>${b ? `<path d="M${x - 15} 193A15 15 0 1 1 ${x + 10} 207A10.5 10.5 0 1 0 ${x - 15} 193Z" fill="#fff"/><circle cx="${x + 3}" cy="199" r="5" fill="#050608"/>` : `<circle cx="${x}" cy="196" r="9" fill="#050608"/>`}`;
  const car = x => `<circle cx="${x}" cy="128" r="12" fill="#050608" stroke="#5a5f69" stroke-width="3"/><ellipse cx="${x + (x < 200 ? -26 : 26)}" cy="136" rx="13" ry="17" fill="#15171c" stroke="#50545d" stroke-width="2"/>`;
  const mark = kind ? `<path d="M133 190L96 238" stroke="#ffd23f" stroke-width="2"/>${T(24, 256, 'Blood in the wall', 'fill="#ffd23f"')}` : '';
  return svg(400, 320, kind ? 'Neck MRI slice: a bright crescent in the wall of the right vertebral artery' : 'Neck MRI slice: normal artery walls', `<rect width="400" height="320" fill="#000"/><ellipse cx="200" cy="165" rx="176" ry="142" fill="#23262d"/><ellipse cx="200" cy="170" rx="160" ry="126" fill="#32363f"/><path d="M160 90Q200 60 240 90V118Q200 134 160 118Z" fill="#0b0c0f"/><rect x="162" y="140" width="76" height="52" rx="20" fill="#4d525d"/><path d="M96 262Q150 226 190 250Q200 290 210 250Q250 226 304 262Q250 300 200 296Q150 300 96 262Z" fill="#464b55"/><circle cx="200" cy="216" r="21" fill="#0d0f13"/><ellipse cx="200" cy="216" rx="14" ry="10" fill="#6d737f"/>${car(112)}${car(288)}${v(146, kind)}${v(254)}${T(12, 170, 'R')}${T(376, 170, 'L')}${mark}`);
}

/* ---------- heart ultrasound: real clips from published cases, with labels ---------- */
/* w, h, frames, frames a second, what it shows, caption, labels [x, y, text], pointer [from x, y, to x, y, text, anchor] */
export const CLIPS = {
  '': ['norm', 480, 397, 35, 20, 'Four chambers. The left ventricle squeezes well', 'A real ultrasound of another patient, whose heart pumps normally. The left atrium is slightly large.', [[318, 132, 'LV'], [205, 152, 'RV'], [297, 270, 'LA'], [207, 270, 'RA']]],
  apex: ['apex', 480, 432, 40, 10, 'The base of the left ventricle squeezes and the tip hardly moves', 'A real ultrasound of another patient, with stress cardiomyopathy. The base squeezes, but the tip hardly moves.', [[250, 235, 'LV'], [132, 290, 'RV']], [348, 62, 262, 112, 'Tip']],
  lv: ['lv', 480, 412, 39, 18, 'A clot on the wall near the tip of the left ventricle', 'A real ultrasound of another patient, after a silent heart attack. This clot was 11 by 18 mm.', [[292, 215, 'LV']], [362, 70, 236, 168, 'Clot']],
  veg: ['veg', 480, 372, 26, 20, 'A lump on the aortic valve swings with each beat', 'A real TEE of another patient. The lump on the aortic valve swings with each beat.', [[288, 48, 'LA'], [140, 222, 'LV'], [322, 130, 'Aorta']], [138, 62, 250, 138, 'Vegetation', 'end']],
  pfo: ['pfo', 440, 334, 67, 8, 'Bubbles fill the right side of the heart, then appear in the left side', 'A real bubble study of another patient, with a large PFO. Bubbles fill the right side, then appear on the left. A valve disease has also made the right side large.', [[165, 135, 'RV'], [265, 112, 'LV'], [172, 250, 'RA'], [258, 262, 'LA']]],
};
export function echo(kind = '') {
  const [, w, h, n, , label, , labels, p] = CLIPS[kind];
  const tags = labels.map(([x, y, t]) => T(x, y, t, 'text-anchor="middle" class="e"')).join('') + (p ? `<path d="M${p[0]} ${p[1]}L${p[2]} ${p[3]}" stroke="#ffd23f" stroke-width="2"/>${T(p[0] + (p[5] ? -5 : 5), p[1] + 5, p[4], `text-anchor="${p[5] || 'start'}" class="e" fill="#ffd23f"`)}` : '');
  return `<div class="clip" data-clip="${kind}"><div class="pic"><canvas width="${w}" height="${h}" role="img" aria-label="Heart ultrasound clip. ${label}."></canvas><svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${tags}</svg></div><div class="play"><button type="button"></button><input type="range" min="0" max="${n - 1}" value="0" aria-label="Moment in the clip"></div></div>`;
}
/* what stands under a picture */
export const note = ([k, a]) => k === 'echo' ? CLIPS[a][6] : 'A drawing, not a patient’s test.';
export const drawing = ([k, a, b]) => ({ ecg, tree: (x, n) => tree(x, n === 'neck'), wall, echo })[k](a, b);
