/* Drawn versions of three tests, all worked out from the same wall. They copy how each test treats a tissue, not any one scanner. */
import { T, TOP, LOW, tissue, blood, clot, icaX, pocket } from './model.js?v=20261227refs3';
const CT = { [T.OUT]: 52, [T.WALL]: 104, [T.FIBER]: 112, [T.LIPID]: 60, [T.BLEED]: 64, [T.CALC]: 330, [T.BLOOD]: 226, [T.CLOT]: 92 };
const MR = { [T.OUT]: 62, [T.WALL]: 118, [T.FIBER]: 128, [T.LIPID]: 104, [T.BLEED]: 262, [T.CALC]: 8, [T.BLOOD]: 6, [T.CLOT]: 150 };
const XA = -11, XB = 17;
const blur = (a, w, h, n) => { let b = new Float32Array(a.length); while (n--) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; b[i] = (a[x ? i - 1 : i] + 2 * a[i] + a[x < w - 1 ? i + 1 : i]) / 4; } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; a[i] = (b[y ? i - w : i] + 2 * b[i] + b[y < h - 1 ? i + w : i]) / 4; } } return a; };
let seed = 1; const noise = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647 - .5; };
function put(ctx, a, w, h, x, y, W, H, amp) {
  const im = new ImageData(w, h); seed = 42; const n = blur(Float32Array.from(a, () => noise() * amp * 3), w, h, 1); for (let i = 0; i < a.length; i++) { const v = a[i] + n[i]; im.data.set([v, v, v, 255], i * 4); }
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(im, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(c, x, y, W, H);
}
/* An injection of dye, seen from the front. Call it once for an artery and then once for each moment t, from 0 to 1.
   The clearing times are chosen to show the idea. They are not measured. */
export function dye(canvas, s) {
  const st = .25, w = Math.round((XB - XA) / st), h = Math.round((TOP - LOW) / st), A = new Float32Array(w * h), hold = new Float32Array(w * h), k = pocket(s), ctx = canvas.getContext('2d'); canvas.width = 280; canvas.height = 560;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let d = 0; const x = XA + (i + .5) * st, q = TOP - (j + .5) * st; for (let z = .3; z < 4.2; z += .6) if (blood(s, x, q, z) < 0) d += 1.2; A[j * w + i] = d; hold[j * w + i] = k ? Math.exp(-(((x - k.x) / 1.5) ** 2 + ((q - k.y - .4) / 2.4) ** 2) * 1.1) : 0; }
  const f = v => v < 0 ? 0 : v > 1 ? 1 : v * v * (3 - 2 * v);
  return t => { const a = new Float32Array(w * h); for (let j = 0; j < h; j++) { const late = (1 - j / h) * .12, fill = f((t - .04 - late) / .14), out = 1 - f((t - .46 - late) / .16), slow = 1 - f((t - .5) / 1.3); for (let i = 0; i < w; i++) { const n = j * w + i, c = fill * (out + (Math.max(out, slow) - out) * hold[n]); a[n] = 188 - 165 * (1 - Math.exp(-A[n] * c / 4.2)); } } put(ctx, blur(a, w, h, 1), w, h, 0, 0, 280, 560, 7); };
}
/* kind: angio, ct or mri. The long view is on top and the cross-section at height y sits below it. */
export function draw(canvas, s, kind, y) {
  const W = 280, L = 560, A = kind === 'angio' ? 0 : 250, ctx = canvas.getContext('2d'); canvas.width = W; canvas.height = L + A; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, L + A);
  if (kind === 'angio') {
    const st = .25, w = Math.round((XB - XA) / st), h = Math.round((TOP - LOW) / st), a = new Float32Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let d = 0; const x = XA + (i + .5) * st, q = TOP - (j + .5) * st; for (let z = .3; z < 4.2; z += .6) if (blood(s, x, q, z) < 0 && clot(s, x, q, z) > 0) d += 1.2; a[j * w + i] = 188 - 165 * (1 - Math.exp(-d / 4.2)); }
    return put(ctx, blur(a, w, h, 1), w, h, 0, 0, W, L, 7);
  }
  const V = kind === 'ct' ? CT : MR, st = .14, w = Math.round((XB - XA) / st), h = Math.round((TOP - LOW) / st), a = new Float32Array(w * h), n = 150, b = new Float32Array(n * n), sa = .13, cx = icaX(y) + .8;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) a[j * w + i] = V[tissue(s, XA + (i + .5) * st, TOP - (j + .5) * st, 0)];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) b[j * n + i] = V[tissue(s, cx + (i - n / 2) * sa, y, (j - n / 2) * sa)];
  put(ctx, blur(a, w, h, 2), w, h, 0, 0, W, L, kind === 'ct' ? 11 : 9); put(ctx, blur(b, n, n, 2), n, n, 18, L + 6, 244, 244, kind === 'ct' ? 11 : 9);
  ctx.fillStyle = '#161617'; ctx.fillRect(0, L, W, 6); ctx.strokeStyle = '#5fd6a6'; ctx.lineWidth = 2; ctx.setLineDash([7, 6]); ctx.beginPath(); const q = (TOP - y) / (TOP - LOW) * L; ctx.moveTo(0, q); ctx.lineTo(W, q); ctx.stroke(); ctx.setLineDash([]);
}
