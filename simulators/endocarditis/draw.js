/* The moving drawings, apart from the heart (heart.js): the brain on three kinds of scan, and an artery wall after an embolus lands.
   All of it is schematic. The numbers that place the lesions were chosen for teaching and do not come from a patient. */
const TAU = Math.PI * 2, mix = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/* Fit a canvas to its box and return a context that draws in W by H units. */
export function fit(cv, W, H) {
  const w = cv.clientWidth || W, d = Math.min(2.5, devicePixelRatio || 1), x = Math.round(w * d), y = Math.round(w * H / W * d);
  if (cv.width !== x || cv.height !== y) { cv.width = x; cv.height = y; }
  const g = cv.getContext('2d'); g.setTransform(x / W, 0, 0, x / W, 0, 0); g.clearRect(0, 0, W, H); return g;
}
const FONT = '"Figtree",system-ui,sans-serif';

const smooth = (g, P, close) => { g.beginPath(); const n = P.length; if (close) { g.moveTo((P[n - 1][0] + P[0][0]) / 2, (P[n - 1][1] + P[0][1]) / 2); for (let i = 0; i < n; i++) { const b = P[(i + 1) % n]; g.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + b[0]) / 2, (P[i][1] + b[1]) / 2); } g.closePath(); } else { g.moveTo(...P[0]); for (let i = 1; i < n - 1; i++) g.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2); g.lineTo(...P[n - 1]); } };
export const lump = (g, x, y, r, seed, rough, squash = 1, turn = 0) => { const R = rng(seed), P = []; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, q = r * (1 - rough / 2 + rough * R()); const u = Math.cos(a) * q, v = Math.sin(a) * q * squash; P.push([x + u * Math.cos(turn) - v * Math.sin(turn), y + u * Math.sin(turn) + v * Math.cos(turn)]); } smooth(g, P, true); };

/* ---------- what is inside the growth ---------- */
export function drawScope(cv, kind, t) {
  const g = fit(cv, 200, 200), R = rng(kind === 'infected' ? 4 : 8); g.save(); g.beginPath(); g.arc(100, 100, 96, 0, TAU); g.clip(); g.fillStyle = kind === 'infected' ? '#f1dfb8' : '#f8e3dc'; g.fillRect(0, 0, 200, 200);
  g.strokeStyle = '#d58f8599'; g.lineWidth = 1.4; for (let i = 0; i < 46; i++) { const x = R() * 200, y = R() * 200, a = R() * TAU; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * 22 + 6, y + Math.sin(a) * 22, x + Math.cos(a) * 48, y + Math.sin(a) * 48); g.stroke(); }
  const w = i => Math.sin(t * 1.4 + i) * 1.2;
  for (let i = 0; i < (kind === 'infected' ? 34 : 90); i++) { g.fillStyle = '#c987a8'; g.beginPath(); g.ellipse(R() * 200 + w(i), R() * 200, 3.4, 2.3, R() * 3, 0, TAU); g.fill(); }
  if (kind === 'infected') { for (let i = 0; i < 9; i++) { const x = 24 + R() * 152, y = 24 + R() * 152; g.fillStyle = '#f7ecf5'; g.strokeStyle = '#8d6ba8'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, 10, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#5b3d86'; for (const [a, b] of [[-4, -2], [1, 3], [4, -3]]) { g.beginPath(); g.arc(x + a, y + b, 3.4, 0, TAU); g.fill(); } }
    g.fillStyle = '#23457a'; for (let c = 0; c < 6; c++) { const x = 30 + R() * 140, y = 30 + R() * 140; for (let i = 0; i < 15; i++) { g.beginPath(); g.arc(x + (R() - .5) * 26 + w(i) * .5, y + (R() - .5) * 20, 1.9, 0, TAU); g.fill(); } } }
  else { g.fillStyle = '#c8494b'; for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(R() * 200, R() * 200, 5.4, 0, TAU); g.fill(); } }
  g.restore(); g.lineWidth = 3; g.strokeStyle = '#b9b9be'; g.beginPath(); g.arc(100, 100, 97, 0, TAU); g.stroke();
}

/* ---------- the brain ---------- */
export const BRAIN = [900, 300];
/* [slice 0 top, 1 middle, 2 cerebellum; x, y in a 300-unit tile; radius; day it appears; still appears under treatment; squash; turn] */
const L = {
  infected: { dwi: [[0, 92, 118, 5, 0, 1], [0, 188, 78, 4.5, 0, 1], [0, 210, 170, 6, 0, 1, .7, .6], [2, 196, 178, 7, 0, 1], [1, 104, 70, 5, 1, 1, .7, -.5], [1, 217, 210, 7, 2, 1, .7, .8], [0, 118, 206, 4.5, 3, 1], [1, 96, 168, 5, 5, 0], [2, 92, 160, 5, 8, 0], [0, 178, 226, 5.5, 11, 0], [1, 206, 118, 11, 15, 0, .8, .3], [0, 82, 164, 5, 20, 0]],
    swi: [[1, 190, 74, 3, 0, 1], [0, 112, 90, 2.6, 0, 1], [2, 118, 206, 3.2, 0, 1], [1, 112, 222, 2.8, 2, 1], [0, 206, 122, 3, 4, 1], [1, 226, 150, 2.6, 6, 1], [2, 184, 146, 2.8, 8, 0], [0, 84, 196, 3.2, 9, 0], [1, 86, 122, 2.6, 13, 0], [0, 176, 236, 2.8, 16, 0], [1, 206, 236, 3, 22, 0]] },
  sterile: { dwi: [[1, 206, 226, 25, 0, 1, .72, -.8], [0, 188, 196, 17, 0, 1, .7, -.5], [0, 104, 96, 5, 0, 1], [0, 200, 108, 7, 0, 1, .7, .5], [2, 194, 184, 17, 0, 1, .7, -.4], [1, 88, 112, 6, 0, 1], [0, 114, 172, 5, 1, 1], [2, 100, 148, 5, 3, 1], [1, 100, 216, 17, 6, 0, .7, .8], [0, 84, 148, 11, 10, 0, .7, .2], [1, 194, 62, 9, 14, 0, .7, .5], [2, 128, 208, 11, 19, 0, .7, .2]], swi: [[0, 122, 128, 2.4, 0, 1]] }
};
/* Other ways each disease can go. A ninth value of 1 marks a bleed in the brain. */
const T = L.infected.dwi, B = L.infected.swi, N = L.sterile.dwi, all = a => a.map(l => l.with(5, 1));
const WAYS = {
  infected: {
    trunk: { dwi: [[1, 212, 132, 62, 0, 1, .6, 1.45], [0, 206, 132, 44, 0, 1, .6, 1.5], T[7], T[9]], swi: [B[0], B[7]] },
    silent: { dwi: [T[0], T[1], T[4], T[6], T[7], T[8]], swi: B },
    bleed: { dwi: [[1, 220, 192, 24, 0, 1, .8, .7, 1], T[0], T[4], T[7]], swi: [[1, 220, 192, 26, 0, 1, .8, .7, 1], B[1], B[2], B[4], B[8]] }
  },
  sterile: {
    one: { dwi: [[1, 212, 132, 60, 0, 1, .6, 1.45], [0, 206, 132, 40, 0, 1, .6, 1.5]], swi: [] },
    again: { dwi: all(N), swi: L.sterile.swi }
  }
};
/* [name, label, what to know] */
export const COURSES = {
  infected: [['', 'Scattered infarcts', 'Small infarcts in several territories, with microbleeds.'], ['trunk', 'One large artery blocked', 'One vegetation piece blocks the middle cerebral artery. Without the fever it looks like any large stroke.'], ['silent', 'No symptoms', 'Small infarcts and microbleeds that the person does not notice. They are found only because someone ordered an MRI.'], ['bleed', 'A bleed comes first', 'An infected aneurysm bursts before anyone knows about the valve.']],
  sterile: [['', 'Many sizes', 'Large and small infarcts in several territories.'], ['one', 'One territory', 'A single large infarct. This can look like any other stroke from the heart.'], ['again', 'New emboli on treatment', 'Emboli keep coming although the cause is treated and an anticoagulant is given.']]
};
export const lesions = (kind, scan, day, rx, way) => ((WAYS[kind]?.[way] || L[kind])?.[scan] || []).filter(l => l[4] <= day && (l[5] || !rx));
let base = null, glow = null;
export const loadBrain = () => base ? Promise.resolve() : fetch('img/brain.webp').then(r => { if (!r.ok) throw Error(r.status); return r.blob(); }).then(b => createImageBitmap(b)).then(im => {
  const c = document.createElement('canvas'); c.width = 900; c.height = 300; const x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'lighter'; x.drawImage(im, 0, 0); x.globalAlpha = .22; x.drawImage(im, 0, 0); glow = c; base = im;
});
let ink = null;
export function drawBrain(cv, scan, { kind, day, rx, way, t = 0 }) {
  const g = fit(cv, ...BRAIN); g.fillStyle = '#000'; g.fillRect(0, 0, ...BRAIN); if (!base) return;
  g.drawImage(base, 0, scan === 'swi' ? 300 : 0, 900, 300, 0, 0, 900, 300);
  const Q = lesions(kind, scan, day, rx, way), P = Q.filter(l => !l[8]);
  if (scan === 'dwi' && P.length) {
    ink ||= Object.assign(document.createElement('canvas'), { width: 900, height: 300 }); const x = ink.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, 900, 300); x.fillStyle = '#fff';
    P.forEach(([s, a, b, r, d, , q = 1, turn = 0], i) => { x.shadowColor = '#fff'; x.shadowBlur = Math.min(5, r * .5); lump(x, s * 300 + a, b, r * ease((day - d) * 2 + .5), 50 + i, .5, q, turn); x.fill(); }); x.shadowBlur = 0;
    x.globalCompositeOperation = 'source-in'; x.drawImage(glow, 0, 0); g.globalCompositeOperation = 'lighten'; g.drawImage(ink, 0, 0); g.globalCompositeOperation = 'source-over';
  }
  if (scan === 'swi') for (const [s, a, b, r, d] of P) { const q = r * 1.5 * ease((day - d) * 2 + .5), c = g.createRadialGradient(s * 300 + a, b, 0, s * 300 + a, b, q); c.addColorStop(0, '#000'); c.addColorStop(.65, '#050505'); c.addColorStop(1, '#0000'); g.fillStyle = c; g.beginPath(); g.arc(s * 300 + a, b, q, 0, TAU); g.fill(); }
  for (const [s, a, b, r, , , q, turn] of Q.filter(l => l[8])) { g.save(); const k = g.getTransform().a; g.shadowBlur = 7 * k; if (scan === 'dwi') { g.shadowColor = g.fillStyle = '#a9a9ad70'; lump(g, s * 300 + a, b, r + 1, 31, .4, q, turn); g.fill(); } g.shadowBlur = 5 * k; g.shadowColor = g.fillStyle = scan === 'dwi' ? '#1d1d20' : '#040404'; lump(g, s * 300 + a, b, r - 2, 31, .4, q, turn); g.fill(); g.restore(); }
  // rings around what appeared in the last two days
  for (const [s, a, b, r, d] of P) if (d > 0 && day - d < 2) { g.strokeStyle = `rgba(255,179,107,${.9 - (day - d) * .42})`; g.lineWidth = 2; g.beginPath(); g.arc(s * 300 + a, b, r + 9 + Math.sin(t * 4) * 1.5, 0, TAU); g.stroke(); }
}

/* ---------- a catheter angiogram from the side ---------- */
export const ANGIO = [900, 420];
let tree = null;
/* Each artery wanders, thins out and gives off side branches, the way cortical branches follow the folds. */
function grow() {
  const R = rng(29), S = []; tree = S;
  const go = (x, y, a, w, steps, tag, n) => {
    const P = [[x, y]], kids = []; let bend = 0, next = 3 + (R() * 3 | 0), side = R() < .5 ? 1 : -1, home = a;
    for (let i = 0; i < steps; i++) {
      bend = bend * .72 + (R() - .5) * (n ? .62 : .4); a += bend + (home - a) * .09; const hx = (x - 450) / 415, hy = (y - 228) / 212, out = hx * hx + hy * hy; if (out > .86) { const in_ = Math.atan2(228 - y, 450 - x), d = Math.atan2(Math.sin(in_ - a), Math.cos(in_ - a)); a += Math.sign(d) * .34; if (out > 1.02) break; }
      x += Math.cos(a) * 10.5; y += Math.sin(a) * 10.5; P.push([x, y]);
      if (i === next && n < 3) { kids.push([x, y, a + side * (.55 + R() * .5), w * (1 - i / steps * .5) * (.5 + R() * .16), Math.max(5, (steps - i) * (.62 + R() * .5) | 0)]); side = -side; next += 3 + (R() * 3 | 0); }
    }
    S.push({ P, w, tag, n }); for (const k of kids) if (k[3] > .45) go(...k, tag, n + 1);
  };
  S.push({ P: [[492, 440], [494, 410], [480, 386], [462, 372], [452, 354], [464, 338], [486, 334], [492, 320], [478, 306], [462, 300]], w: 12, tag: 'trunk', n: 0 });
  [[-2.75, 4.6, 34], [-2.3, 4.2, 32], [-1.85, 4.4, 27], [-1.4, 4.6, 28], [-.95, 4.8, 34], [-.5, 4.6, 38], [-.08, 4, 36], [.28, 3, 26]].forEach(([a, w, n], i) => go(462, 300, a, w, n, 'm' + i, 0)); go(462, 300, -3.05, 4, 36, 'a', 0);
}
export function drawAngio(cv, { kind, day, way, t = 0 }) {
  const trunk = way === 'trunk' || way === 'one', burst = way === 'bleed', sterile = kind === 'sterile';
  if (!tree) grow(); const g = fit(cv, ...ANGIO), bg = g.createRadialGradient(470, 190, 60, 470, 210, 520); bg.addColorStop(0, '#c9c9c9'); bg.addColorStop(1, '#8f8f8f'); g.fillStyle = bg; g.fillRect(0, 0, ...ANGIO); g.lineCap = g.lineJoin = 'round';
  const gone = s => trunk ? s.tag[0] === 'm' : sterile && s.tag === 'm4' && s.n > 0, main = tree.find(x => x.tag === 'm4' && !x.n).P;
  for (const s of tree) { if (gone(s)) continue; const P = sterile && s.P === main ? s.P.slice(0, 11) : s.P, n = P.length, C = s.n || s.tag === 'trunk' ? 1 : 3;
    for (let i = 0; i < C; i++) { const Q = P.slice(Math.floor(i * n / C), Math.floor((i + 1) * n / C) + 2); if (Q.length < 2) continue; smooth(g, Q); const w = s.w * (1 - i * .2); g.strokeStyle = `rgba(28,28,30,${clamp(.4 + w * .12, 0, .93)})`; g.lineWidth = w; g.stroke(); } }
  let at = null, say = '';
  if (trunk) { at = main[0]; say = 'Middle cerebral artery blocked'; } else if (sterile) { at = main[11]; say = 'Branch cut off'; }
  if (!sterile && !trunk && way !== 'silent' && (burst || day >= 4)) { const p = main[main.length - 10], r = burst ? 9 : 11 * ease((day - 4) / 12) + 2.5; at = p; say = 'Infected aneurysm'; g.fillStyle = 'rgba(24,24,26,.92)'; lump(g, p[0], p[1] - r * .4, r, 71, .3, .86); g.fill(); }
  if (at) { g.strokeStyle = '#a3401a'; g.lineWidth = 3; g.beginPath(); g.arc(at[0], at[1] - 3, 26 + Math.sin(t * 3) * 1.5, 0, TAU); g.stroke(); g.font = `700 22px ${FONT}`; g.fillStyle = '#1c1c1e'; const w = g.measureText(say).width, x = at[0] + 36 + w > 880 ? at[0] - 40 - w : at[0] + 36; g.fillStyle = '#ffffffd9'; g.fillRect(x - 7, at[1] - 23, w + 14, 34); g.fillStyle = '#7a2d10'; g.fillText(say, x, at[1] + 2); }
}

/* ---------- the artery wall after a clot lands ---------- */
export const WALL = [900, 520];
export const STAGES = {
  infected: [[0, 'An infected piece lands where a small artery splits.'], [.2, 'It blocks flow. The tissue beyond it can become an infarct.'], [.38, 'Bacteria and white cells spread into the wall and weaken it.'], [.6, 'The weak wall bulges. This is an infective, or mycotic, aneurysm.'], [.86, 'It may shrink with antibiotics, stay, grow or burst.']],
  sterile: [[0, 'A sterile piece lands in the same place.'], [.2, 'It blocks flow. The tissue beyond it can become an infarct.'], [.38, 'There are no bacteria in the wall, so the wall is not eaten away.'], [.6, 'The clot may break up, or the branch stays closed.'], [.86, 'An aneurysm at this spot would make you doubt a sterile cause.']]
};
export const stage = (kind, k) => STAGES[kind].filter(s => s[0] <= k).pop()[1];
export function drawWall(cv, k, t) {
  const g = fit(cv, ...WALL); g.lineCap = g.lineJoin = 'round'; g.fillStyle = '#161617'; g.fillRect(0, 0, ...WALL);
  ['infected', 'sterile'].forEach((kind, row) => {
    g.save(); g.translate(0, row * 262); const inf = kind === 'infected', hit = clamp(k / .18), sick = inf ? ease((k - .36) / .22) : 0, big = inf ? ease((k - .56) / .3) : 0, melt = inf ? 0 : ease((k - .6) / .3), Y = 146, x0 = 560;
    const up = [[-20, Y - 34], [300, Y - 34], [500, Y - 36], [640, Y - 62], [780, Y - 96], [920, Y - 118]], lo = [[-20, Y + 34], [300, Y + 34], [500, Y + 36], [640, Y + 62], [780, Y + 92], [920, Y + 112]], mid = [[920, Y - 62], [780, Y - 40], [690, Y - 14], [628, Y], [690, Y + 14], [780, Y + 38], [920, Y + 58]];
    const lumen = c => { g.fillStyle = c; g.beginPath(); g.moveTo(...up[0]); up.slice(1).forEach(p => g.lineTo(...p)); mid.forEach(p => g.lineTo(...p)); [...lo].reverse().forEach(p => g.lineTo(...p)); g.closePath(); g.fill(); };
    const walls = (w, c) => { g.lineWidth = w; g.strokeStyle = c; for (const p of [up, lo, mid]) { smooth(g, p); g.stroke(); } }; walls(26, '#c98d80'); walls(18, '#a85c57');
    if (big > 0) { g.beginPath(); g.ellipse(x0 - 6, Y - 40 - 34 * big, 40 + 26 * big, 12 + 40 * big, -.12, 0, TAU); g.lineWidth = mix(16, 5, big); g.strokeStyle = '#d9665a'; g.stroke(); g.fillStyle = '#7d1f2b'; g.fill(); }
    lumen('#7d1f2b');
    if (sick > 0) { const R = rng(3); for (let i = 0; i < 60 * sick; i++) { const a = -Math.PI * R(), e = 1 + R() * .3, x = x0 - 6 + Math.cos(a) * (40 + 30 * big) * e, y = Y - 40 - 34 * big + Math.sin(a) * (10 + 42 * big) * e; g.fillStyle = i % 4 ? '#23457a' : '#f7ecf5'; g.beginPath(); g.arc(x + Math.sin(t * 2 + i), y, i % 4 ? 2.4 : 6, 0, TAU); g.fill(); if (!(i % 4)) { g.fillStyle = '#5b3d86'; g.beginPath(); g.arc(x - 1.5, y, 2.6, 0, TAU); g.arc(x + 2, y + 1, 2.4, 0, TAU); g.fill(); } } }
    const cells = 60; for (let i = 0; i < cells; i++) { const R = rng(i + 90), f = (R() + t * .11 * (i % 3 + 2) / 3) % 1, y = (R() - .5) * 52, x = f * 960 - 20, stop = hit >= 1; if (x > x0 - 70 && stop && (y < 14 || melt < .4) && !(melt > .4)) { if (i % 3) continue; } g.fillStyle = '#e06a66'; const s = Math.max(0, x - 500), down = i % 2 ? 1 : -1; if (s && stop && melt < .5) continue; g.beginPath(); g.ellipse(x, Y + (s ? down * (14 + s * .21) + y * .5 : y), 7, 4.4, .2, 0, TAU); g.fill(); }
    const px = mix(40, x0 - 4, ease(hit)), s = 1 - .75 * melt; g.fillStyle = inf ? '#d9b25c' : '#f0cdbf'; lump(g, px, Y, 40 * s, inf ? 5 : 6, inf ? .5 : .28, .8); g.fill(); if (inf) { const R = rng(2); g.fillStyle = '#23457a'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(px + (R() - .5) * 52, Y + (R() - .5) * 38, 2.4, 0, TAU); g.fill(); } }
    if (inf && k > .93) { const a = clamp((k - .93) / .05); g.fillStyle = `rgba(178,40,50,${.75 * a})`; lump(g, x0 - 20, Y - 122 + 8 * (1 - a), 62 * a, 15, .5, .42); g.fill(); g.font = `600 20px ${FONT}`; g.fillStyle = '#ffb3b0'; g.fillText('Some burst', x0 + 70, 26); }
    g.font = `700 24px ${FONT}`; g.fillStyle = '#fff'; g.fillText(inf ? 'Infected piece' : 'Sterile piece', 22, 40); g.restore();
  });
}
