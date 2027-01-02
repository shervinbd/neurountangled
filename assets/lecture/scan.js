/* A real scan that the lecture can scroll: the sheets of slices belong to the simulators, seven or fewer to a row.
   v(r, g) turns the two stored bytes of a point into Hounsfield units. */
const sheets = {}, load = u => sheets[u] ||= fetch(u).then(r => { if (!r.ok) throw Error(r.status); return r.blob(); }).then(b => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })).catch(e => { delete sheets[u]; throw e; });
export const KIND = {
  daniel: { name: 'CT', files: ['one-patient/scans/ct.webp'], w: 416, h: 516, row: 7, n: 28, v: r => r - 40, win: [80, 40] },
  danielCta: { name: 'CT angiogram', files: ['one-patient/scans/cta0.webp', 'one-patient/scans/cta1.webp'], w: 416, h: 516, row: 7, n: 56, v: (r, g) => r + g * 256 - 100, win: [600, 200], clot: [255.6, 212.9, 14] },
  bleed: { name: 'CT', files: ['hemorrhage-ct/scans/c5.webp'], w: 390, h: 390, row: 6, n: 25, v: r => r - 40, win: [80, 40] },
  other: { name: 'CT', files: ['stroke-ct/cases/o-ct.webp'], w: 416, h: 516, row: 7, n: 28, v: (r, g) => r + g * 256 - 100, win: [80, 40] },
  otherCta: { name: 'CT angiogram', files: ['stroke-ct/cases/o-cta0.webp', 'stroke-ct/cases/o-cta1.webp'], w: 416, h: 516, row: 7, n: 56, v: (r, g) => r + g * 256 - 100, win: [600, 200], clot: [263.1, 224.2, 13] },
  ...Object.fromEntries(Object.entries({ lacune: ['Llacune', 23], wedge: ['Lwedge', 21], border: ['Lborder', 19], multi: ['Lmulti', 21] }).map(([k, [f, n]]) => [k, { name: 'DWI MRI', files: [`stroke-cause/scans/${f}-d.webp`], w: 208, h: 258, up: 2, row: 6, n, v: r => r * 1.43, win: [255, 127.5] }])),
  // the "Code stroke" scans. Artery positions are in mm in its cases and are turned into points here, as its viewer does
  ...Object.fromEntries(Object.entries({ a: [-24.1, -5.8, -16.1], c: [-33.4, 15.4, -19.1], e: [23.3, -4.5, -19.6], f: [-16.2, -4.4, -16.3], g: [14.1, -27.2, -16.9], h: [-12, -6.4, -21.7], d: null, k: null, j: 1 }).flatMap(([k, m]) => { const f = n => `code-stroke/scans/${k}-${n}.webp`, size = { w: 416, h: 516, row: 7, cut: 38 }; return [[`code-${k}Ct`, { name: 'CT', files: [f('ct')], ...size, n: 28, v: r => r - 40, win: [60, 38] }], [`code-${k}Cta`, { name: 'CT angiogram', files: [f('cta0'), f('cta1')], ...size, n: 56, v: (r, g) => r + g * 256 - 100, win: [600, 200], clot: m && m[0] ? [416 - (m[0] + 93.6) / .45, 516 - (m[1] + 136.1) / .45, Math.round((m[2] + 50.75) / 2.5)] : m && [201, 236, 18] }]]; })),
  // the first patient of "Subarachnoid hemorrhage"
  'sah-ct1': { name: 'CT', files: ['subarachnoid-hemorrhage/scans/ct1.webp'], w: 428, h: 428, row: 6, n: 28, v: r => r - 40, win: [80, 40] },
  'sah-cta1': { name: 'CT angiogram', files: ['subarachnoid-hemorrhage/scans/cta1.webp'], w: 440, h: 440, row: 6, n: 40, v: r => r * 3 - 100, win: [500, 200], clot: [225, 149, 10] },
  'code-bleedCt': { name: 'CT', files: ['code-stroke/scans/bleed-ct.webp'], w: 448, h: 448, row: 6, n: 32, v: r => r - 40, win: [80, 40] },
  // the hemorrhages of "The first day after a brain hemorrhage", and those of "Read a hemorrhage CT", whose size was measured
  ...Object.fromEntries(Object.entries({ deep: [400, 28], lobar: [400, 36], xa: [400, 36], ivh: [400, 30], vka: [400, 34], cereb: [400, 32], apl: [378, 26] }).map(([k, [w, n]]) => ['ich-' + k, { name: 'CT', files: [`ich-first-day/scans/${k}.webp`], w, h: w, row: 6, n, v: r => r - 40, win: [80, 40] }])),
  ...Object.fromEntries(Object.entries({ c2: [502, 25], c9: [446, 32] }).map(([k, [w, n]]) => ['hem-' + k, { name: 'CT', files: [`hemorrhage-ct/scans/${k}.webp`], w, h: w, row: 6, n, v: r => r - 40, win: [80, 40] }])),
  ...Object.fromEntries(['p', 'm'].map(k => ['reader-' + k, { name: 'CT', files: [`stroke-ct/cases/${k}-ct.webp`], reg: `stroke-ct/cases/${k}-reg.webp`, w: 416, h: 516, cut: 38, row: 7, n: 28, v: (r, g) => r + g * 256 - 100, win: [44, 36] }]))
};
export const REGIONS = ['', 'C', 'L', 'IC', 'I', 'M1', 'M2', 'M3', 'M4', 'M5', 'M6'];
export const preload = (...k) => k.forEach(k => KIND[k].files.forEach(f => load('../../simulators/' + f).catch(() => { })));
export function Scan(kind, z, title = '') {
  const K = KIND[kind], box = document.createElement('div'), cv = document.createElement('canvas'), x = cv.getContext('2d'), bar = document.createElement('input'), tag = document.createElement('b'); let job = 0, ring = null, pick = null, map = null, side = '', rule = [];
  box.className = 'scan'; cv.width = K.w * 2 * (K.up || 1); cv.height = (K.h - 2 * (K.cut || 0)) * 2 * (K.up || 1); if (K.cut) x.translate(0, -K.cut * 2); cv.tabIndex = 0; cv.setAttribute('role', 'img'); bar.type = 'range'; bar.min = 0; bar.max = K.n - 1; bar.setAttribute('aria-label', `Slice of the ${K.name}`);
  const lr = document.createElement('div'); lr.className = 'lr'; lr.innerHTML = '<span>Patient’s right</span><span>Patient’s left</span>'; const low = document.createElement('div'); low.style.cssText = 'width:100%;display:grid;justify-items:center'; low.append(lr, bar); box.append(tag, cv, low); tag.textContent = title || K.name;
  const raw = document.createElement('canvas'); raw.width = K.w; raw.height = K.h; const q = raw.getContext('2d', { willReadFrequently: true });
  async function draw() {
    const me = ++job; bar.value = z; cv.setAttribute('aria-label', `${K.name}, slice ${z + 1} of ${K.n}`);
    try {
      const per = Math.ceil(K.n / K.files.length), im = await load('../../simulators/' + K.files[z / per | 0]); if (me !== job) return; const i = z % per; q.clearRect(0, 0, K.w, K.h); q.drawImage(im, i % K.row * K.w, (i / K.row | 0) * K.h, K.w, K.h, 0, 0, K.w, K.h);
      const d = q.getImageData(0, 0, K.w, K.h), D = d.data, [ww, wl] = K.win, lo = wl - ww / 2; for (let p = 0; p < D.length; p += 4) { D[p] = D[p + 1] = D[p + 2] = (K.v(D[p], D[p + 1]) - lo) / ww * 255; D[p + 3] = 255; } q.putImageData(d, 0, 0);
      x.imageSmoothingQuality = 'high'; x.drawImage(raw, 0, 0, cv.width, K.h * 2 * (K.up || 1)); if (map && K.reg) { const R = await load('../../simulators/' + K.reg); if (me !== job) return; outline(R); } if (ring && Math.abs(ring[2] - z) < 2) { x.strokeStyle = '#ffb81f'; x.lineWidth = 6; x.beginPath(); x.arc(ring[0] * 2, ring[1] * 2, 42, 0, 7); x.stroke(); }
      for (const [k, name, [a, b], color] of rule) if (k === z) { x.strokeStyle = x.fillStyle = color; x.lineWidth = 5; x.beginPath(); x.moveTo(a[0] * 2, a[1] * 2); x.lineTo(b[0] * 2, b[1] * 2); x.stroke(); x.font = '800 40px Figtree,sans-serif'; x.fillText(name, b[0] * 2 + 12, b[1] * 2 + 12); }
    } catch { if (me === job) { x.fillStyle = '#fff1dc'; x.font = '600 30px Figtree,sans-serif'; x.fillText('The scan could not be loaded.', 60, 200); } }
  }
  // the ASPECTS regions: an outline for each, and its name in the middle. map holds the regions to draw
  function outline(R) {
    const w = 208, h = 258, t = document.createElement('canvas'); t.width = w; t.height = h; const g = t.getContext('2d', { willReadFrequently: true }); g.drawImage(R, z % K.row * w, (z / K.row | 0) * h, w, h, 0, 0, w, h); const D = g.getImageData(0, 0, w, h).data, k = cv.width / w, at = {}, low = {}, v = i => Math.round(D[i * 4] / 20);
    x.fillStyle = '#ffb81f'; for (let b = 1; b < h - 1; b++) for (let a = 1; a < w - 1; a++) { const i = b * w + a, r = v(i); if (!r || !map.includes(REGIONS[r])) continue; const q = a < w / 2 ? 'R' : 'L'; if (side && side !== q) continue; const s = at[q + r] ||= [0, 0, 0]; s[0] += a; s[1] += b; s[2]++; if (v(i - 1) !== r || v(i + 1) !== r || v(i - w) !== r || v(i + w) !== r) x.fillRect(a * k, b * k, k, k); if (REGIONS[r] === 'IC' && b > (low[q] ||= [0, 0, 0])[1]) low[q] = [a, b, 0]; }
    for (const q in low) for (const n in at) if (n[0] === q && REGIONS[+n.slice(1)] === 'IC') { const c = at[n][2]; at[n] = [low[q][0] * c, (low[q][1] + 3) * c, c]; }
    x.font = '700 24px Figtree,sans-serif'; x.textAlign = 'center'; for (const [n, [a, b, c]] of Object.entries(at)) if (c > 25) { const s = REGIONS[+n.slice(1)]; x.fillStyle = '#1f0922d0'; const m = x.measureText(s).width / 2 + 5; x.fillRect(a / c * k - m, b / c * k - 17, m * 2, 28); x.fillStyle = '#fff1dc'; x.fillText(s, a / c * k, b / c * k + 7); } x.textAlign = 'start';
  }
  const go = n => { z = Math.max(0, Math.min(K.n - 1, n)); draw(); };
  bar.oninput = () => go(+bar.value); cv.addEventListener('wheel', e => { e.preventDefault(); go(z + Math.sign(e.deltaY)); }, { passive: false });
  let from = null; cv.onpointerdown = e => { from = [e.clientY, z, 0]; cv.setPointerCapture(e.pointerId); }; cv.onpointermove = e => { if (!from) return; const n = Math.round((e.clientY - from[0]) / 14); if (n) from[2] = 1; if (from[1] + n !== z) go(from[1] + n); };
  cv.onpointerup = e => { const f = from; from = null; if (!f || f[2] || !pick) return; const r = cv.getBoundingClientRect(), cut = K.cut || 0, H = K.h - 2 * cut, k = Math.min(r.width / K.w, r.height / H), a = (e.clientX - r.left - (r.width - K.w * k) / 2) / k, b = (e.clientY - r.top - (r.height - H * k) / 2) / k + cut; pick(Math.hypot(a - K.clot[0], b - K.clot[1]) < 26 && Math.abs(z - K.clot[2]) < 4); };
  draw(); return { box, go, get z() { return z; }, aim(f) { pick = f; cv.classList.toggle('aim', !!f); }, mark() { if (!K.clot) return; ring = K.clot; go(K.clot[2]); }, regions(list, only) { map = list; side = only; draw(); },
    // lines to measure with: [slice, name, [from, to], color]
    rule(list) { rule = list; draw(); } };
}
