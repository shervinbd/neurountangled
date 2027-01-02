// The scan of the model, as stacks to scroll. The pictures are a real whole-spine T2 scan (OpenNeuro ds005616, CC0; build/mri.py). This file adds the infarct to them.
// DWI and ADC pictures are worked out from the same scan, because no DWI was acquired.
import { lossImage } from './section.js?v=20261229use';
let M = null, seen = null, last = null; const IM = {}, got = {};
const get = async f => { const r = await fetch('mri/' + f + '?v=261226i'); if (!r.ok) throw Error(f); return r; }, names = seq => seq === 'T2' ? ['axial-t2', 'side-t2'] : ['axial-dwi', 'axial-adc', 'side-dwi', 'side-adc'];
/** Loads the stacks of one contrast: T2, or DWI with its ADC map. */
export const load = seq => got[seq] ||= (async () => { M ||= await (await get('mri.json')).json(); await Promise.all(names(seq).map(async n => { const i = new Image(); i.src = URL.createObjectURL(await (await get(n + '.webp')).blob()); await i.decode(); IM[n] = i; })); })().catch(e => { delete got[seq]; throw e; });
export const ready = seq => !!M && names(seq).every(n => IM[n]);
export const cuts = () => M.z.length, sides = () => M.side.x.length, middle = () => M.side.x.indexOf(0);
/** The cut that lies closest to a cord segment, and the segment at a cut (null below the tip of the cord). */
export const cutOf = i => M.seg.reduce((b, v, k) => M.z[k] > M.tip && Math.abs(v - i) < Math.abs(M.seg[b] - i) ? k : b, 0), segOf = k => M.z[k] > M.tip ? Math.round(M.seg[k]) : null;
/** Distance of a side view from the middle of the cord in mm, to the patient's left. */
export const offset = j => M.side.x[j];
/** How strongly an infarct shows, 0 to 1. T2 is often faint in the first hours; DWI and ADC change sooner. */
export const shows = (seq, late) => seq === 'T2' ? late ? 1 : .1 : late ? 1 : .8;
const soft = (c, w, h) => { c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; return x; }, cv2 = (w, h) => { const c = document.createElement('canvas'); return [c, soft(c, w, h)]; };
/** Brightens (or darkens on ADC) the scan where the loss map says so. The grain of the scan stays, because its own values are scaled. */
function blend(x, w, h, loss, seq, f) {
  const d = x.getImageData(0, 0, w, h), p = d.data, l = loss.getImageData(0, 0, w, h).data;
  for (let i = 0; i < p.length; i += 4) { const a = Math.min(1, l[i + 3] / 255 * f); if (a < .01) continue; const v = p[i], u = seq === 'ADC' ? v * (1 - .58 * a) : seq === 'DWI' ? Math.min(255, v * (1 + 1.25 * a)) : v + a * Math.max(0, Math.min(222, 178 + (v - 95) * .75) - v); p[i] = p[i + 1] = p[i + 2] = u; }
  x.putImageData(d, 0, 0);
}
/** One tile of a stack, drawn over the whole canvas or cut to a window given in full-size pixels. */
function tile(x, name, n, cols, w, h, W, H, win = [0, 0, w, h]) { const im = IM[name], r = im.naturalWidth / (cols * w), e = .5; x.drawImage(im, (n % cols * w + win[0]) * r + e, (Math.floor(n / cols) * h + win[1]) * r + e, win[2] * r - 2 * e, win[3] * r - 2 * e, 0, 0, W, H); }
const dash = (x, q) => { x.strokeStyle = '#ffd21fd9'; x.lineWidth = 2; x.setLineDash([7, 6]); x.beginPath(); for (const [a, b, c, d] of q) { x.moveTo(a, b); x.lineTo(c, d); } x.stroke(); x.setLineDash([]); };
/** Cut k across the cord. The marks at the top and bottom show where side view j runs. */
export function axial(cv, sim, k, seq, late, j) {
  const S = 504, t = M.tile, mm = t * M.mm, x = soft(cv, S, S), s = M.seg[k], i = Math.floor(s), g = s - i; tile(x, 'axial-' + seq.toLowerCase(), k, M.cols, t, t, S, S);
  if (M.z[k] > M.tip) {
    // the infarct is first drawn as coarse as the scan can resolve, then enlarged with it. Between two segments their maps are mixed.
    const n = Math.round(mm / (seq === 'T2' ? 1.05 : 1.3)), q = n / mm, [a, ax] = cv2(n, n), [b, bx] = cv2(S, S), w = M.w[k] * .97, h = M.h[k] * .97; let any = false; ax.globalCompositeOperation = 'lighter';
    for (const [m, f] of [[i, 1 - g], [Math.min(29, i + 1), g]]) if (f > .02 && sim.hurt[m] > .02) { any = true; ax.globalAlpha = f; ax.drawImage(lossImage(sim, m, [255, 255, 255], 255), n / 2 + (M.ox[k] - w / 2) * q, n / 2 + (M.oy[k] - h / 2) * q, w * q, h * q); }
    if (any) { bx.drawImage(a, 0, 0, S, S); blend(x, S, S, bx, seq, shows(seq, late)); }
  }
  if (j != null) { const X = S / 2 + M.side.x[j] / mm * S; dash(x, [[X, 0, X, S * .17], [X, S * .83, X, S]]); }
}
/** The side view that runs through a point of the cut, given as a share of its width. */
export const sideAt = u => { const X = (u - .5) * M.tile * M.mm; return M.side.x.reduce((b, v, j) => Math.abs(v - X) < Math.abs(M.side.x[b] - X) ? j : b, 0); };
const lin = (P, v) => { let k = 0; while (k < P.length - 2 && v > P[k + 1][0]) k++; const [a, b] = [P[k], P[k + 1]]; return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (v - a[0]) / (b[0] - a[0]))); };
const W = 420, H = 540, MM = 195 / H, V = ['C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12', 'L1', 'L2', 'L3', 'L4', 'L5'];
/** The part of the spine that the side view shows. It stays still while the line moves, and follows only when the line nears its edge. */
function frame(k, fresh) {
  const D = M.side, fw = W * MM / D.mm, fh = H * MM / D.mm, row = (D.top - M.z[k]) / D.mm, lim = v => Math.max(0, Math.min(D.h - fh, v)); if (!seen || fresh) seen = lim(row - fh / 2); else seen = lim(Math.max(row - fh * .84, Math.min(row - fh * .16, seen)));
  const c = lin([...M.mid], D.top - (seen + fh / 2) * D.mm), sx = Math.max(0, Math.min(D.w - fw, (D.front - c) / D.mm - fw * .6)); return { sx, sy: seen, fw, fh, X: y => ((D.front - y) / D.mm - sx) * D.mm / MM, Y: z => ((D.top - z) / D.mm - seen) * D.mm / MM };
}
/** Side view j, front of the body on the left, with the line of cut k. fresh moves the window to the cut. */
export function sagittal(cv, sim, j, seq, late, k, fresh) {
  const D = M.side, x = soft(cv, W, H), { sx, sy, fw, fh, X, Y } = last = frame(k, fresh), z1 = Math.max(1, .72 * W / (cv.clientWidth || W)); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); tile(x, 'side-' + seq.toLowerCase(), j, D.cols, D.w, D.h, W, H, [sx, sy, fw, fh]);
  if (sim.list.length && Math.abs(D.x[j]) < 9) {
    const r = seq === 'T2' ? .45 : .3, w = Math.round(W * r), h = Math.round(H * r), [a, ax] = cv2(w, h), [b, bx] = cv2(W, H), up = M.z.map((z, n) => [z, n]).reverse(); ax.fillStyle = '#fff'; let any = false;
    for (let n = 0; n < h; n++) {
      const z = D.top - (sy + (n + .5) / r * MM / D.mm) * D.mm; if (z < M.tip || z > M.z[0]) continue; const c = lin(up, z), c0 = Math.floor(c), c1 = Math.min(M.z.length - 1, c0 + 1), at = A => A[c0] + (A[c1] - A[c0]) * (c - c0), q = at(M.seg), s0 = Math.floor(q), s1 = Math.min(29, s0 + 1), g = q - s0; if (sim.hurt[s0] < .02 && sim.hurt[s1] < .02) continue;
      const tap = Math.min(1, ((z - M.tip) / 9) ** .6 + .1), hw = at(M.w) / 2 * tap, d = at(M.h) / 2 * tap, y = lin(M.mid, z) - at(M.oy), us = [-.8, 0, .8].map(e => (D.x[j] + e - at(M.ox)) / hw).filter(u => Math.abs(u) < .98); if (!us.length) continue;
      for (let m = 0; m < 16; m++) { const v = 1 - (m + .5) / 8; let l = 0; for (const u of us) if (u * u + v * v < 1) l += (sim.dead(s0, u, v) * (1 - g) + sim.dead(s1, u, v) * g) / 3; if (l < .04) continue; any = true; ax.globalAlpha = Math.min(1, l); const x0 = X(y + (v + 1 / 16) * d) * r, x1 = X(y + (v - 1 / 16) * d) * r; ax.fillRect(x0, n, x1 - x0 + .05, 1); }
    }
    if (any) { bx.drawImage(a, 0, 0, W, H); blend(x, W, H, bx, seq, shows(seq, late) * (seq === 'T2' ? 1.35 : 1)); }
  }
  // the line of the cut, square to the cord. It leaves the cord itself free.
  const cx = X(M.y[k]), cy = Y(M.z[k]), m = M.slope[k], gap = 34; dash(x, [[0, cy - cx * m, cx - gap, cy - gap * m], [cx + gap, cy + gap * m, W, cy + (W - cx) * m]]);
  x.font = `700 ${Math.round(15 * z1)}px Figtree,system-ui,sans-serif`; x.fillStyle = '#fff'; x.textAlign = 'center'; x.shadowColor = '#000'; x.shadowBlur = 4;
  M.body.forEach(([y, z], n) => { if (n % 2 === 1 && (n > 5 || n % 4 === 1) || n > 17) { const q = Y(z); if (q > 14 * z1 && q < H - 10) x.fillText(V[n], X(y), q + 5 * z1); } }); x.shadowBlur = 0;
}
/** The cut whose line runs through a point of the side view, given as shares of its width and height. */
export function cutAt(u, v) { const { X, Y } = last, px = u * W, py = v * H; let b = 0, e = 1e9; M.z.forEach((z, k) => { const d = Math.abs(Y(z) + (px - X(M.y[k])) * M.slope[k] - py); if (d < e) { e = d; b = k; } }); return b; }
