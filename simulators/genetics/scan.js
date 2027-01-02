/* MRI stack and frontal angiogram.
   The MRI starts from a real, openly licensed scan of a healthy volunteer (OpenNeuro ds000221, CC0), aligned and resampled to
   40 axial slices, 3 mm apart, 0.67 mm pixels. Files in mri/ hold one sheet of 8 x 5 slices per sequence, plus tissue maps.
   Lesions (lesions.js) are painted into it here with the signal each sequence would show. The angiogram is drawn entirely by code.
   Coordinates are pixels from the slice center: x < 0 is image left (patient right), y < 0 is anterior; slice 0 is lowest. */
const Scan = (() => {
  const W = 288, H = 344, CX = 144, CY = 172, N = 40, PX = W * H, GAP = 4.5;     // GAP: slice spacing in pixels
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // value noise; vol() drifts slowly from slice to slice so lesion edges stay continuous through the stack
  const G = 256, grid = new Float32Array(G * G);
  { const r = rng(7); for (let i = 0; i < grid.length; i++) grid[i] = r(); }
  const vn = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const g = (a, b) => grid[(b & 255) * G + (a & 255)];
    return mix(mix(g(xi, yi), g(xi + 1, yi), u), mix(g(xi, yi + 1), g(xi + 1, yi + 1), u), v);
  };
  const vol = (x, y, s, f) => { const z = s * GAP * f, k = Math.floor(z), t = smooth(0, 1, z - k), a = vn(x * f + k * 37.3, y * f + k * 17.7), b = vn(x * f + (k + 1) * 37.3, y * f + (k + 1) * 17.7); return a + (b - a) * t; };
  const fbm = (x, y, s) => vol(x * .8 + y * .6, y * .8 - x * .6, s, .085) * .5 + vol(x * .94 - y * .34 + 50, y * .94 + x * .34, s, .17) * .32 + vol(x * .5 + y * .87, y * .5 - x * .87 + 90, s, .36) * .18;

  /* ---------- loading: each sheet is a script holding one image, fetched when first needed ---------- */
  const sheets = {}, waiting = {};
  window.MRI_DATA = async (key, uri) => {
    try {
      const im = new Image(); im.src = uri; await im.decode();
      const c = document.createElement('canvas'); c.width = W * 8; c.height = H * 5;
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, W * 8, H * 5);
      const names = key === 'TIS' ? ['wm', 'gm', 'csf'] : key === 'DIST' ? ['dv', 'dw'] : [key], out = names.map(() => new Uint8Array(PX * N));
      for (let s = 0; s < N; s++) { const d = x.getImageData(s % 8 * W, (s / 8 | 0) * H, W, H).data; for (let q = 0; q < PX; q++) for (let k = 0; k < out.length; k++) out[k][s * PX + q] = d[q * 4 + k]; }
      c.width = c.height = 0; names.forEach((n, k) => sheets[n] = out[k]); waiting[key].ok();
    } catch (e) { const w = waiting[key]; delete waiting[key]; w.no(e); }   // forget it, so a second tap really tries again
  };
  const load = key => (waiting[key] ||= (() => { const w = {}; w.p = new Promise((ok, no) => { w.ok = ok; w.no = no; }); const t = document.createElement('script'); t.src = `mri/${key.toLowerCase()}.js`; t.onerror = () => { t.remove(); delete waiting[key]; w.no(new Error('load')); }; document.head.append(t); return w; })()).p;
  const ready = seq => !!(sheets[seq] && sheets.wm && sheets.dv);
  const need = seq => Promise.all([load('TIS'), load('DIST'), load(seq)]);

  // target gray levels. wmh/ed are added to the native signal, the rest replace it
  const SEQ = {
    FLAIR: { wa: 232, name: 'FLAIR', wmh: 88, csf: 14, rim: 196, acute: 205, ich: 165, hs: 30, use: 'White matter disease and lacunes; CSF is dark' },
    T2: { wa: 158, name: 'T2', wmh: 66, csf: 236, rim: 150, acute: 160, ich: 178, hs: 10, use: 'Fluid is bright; flow voids and hemosiderin are black' },
    T1: { wa: 98, name: 'T1', wmh: -42, csf: 18, rim: 96, acute: 104, ich: 216, hs: 34, use: 'Anatomy; subacute blood and some mineral are bright, day-old blood is not' },
    T1C: { wa: 98, name: 'T1 + contrast', wmh: -42, csf: 18, rim: 96, acute: 104, ich: 216, hs: 34, enh: 246, use: 'Shows blood-brain barrier breakdown' },
    SWI: { wa: 128, name: 'SWI', wmh: 8, csf: 122, rim: 140, acute: 128, ich: 22, hs: 3, use: 'Blood products and calcium are both black and bloom; SWI alone cannot tell them apart' },
    DWI: { wa: 112, name: 'DWI', wmh: 14, csf: 6, rim: 96, acute: 250, ich: 54, hs: 10, use: 'Restricted diffusion is bright, as in recent infarcts; small, early or brainstem infarcts can be missed' },
    ADC: { wa: 104, name: 'ADC', wmh: 30, csf: 240, rim: 104, acute: 26, ich: 48, hs: 12, use: 'Dark where DWI is bright supports restricted diffusion, which is not specific to infarction; returns to normal in about the second week' }
  };
  const REGIONS = [['Posterior fossa', 6], ['Temporal poles', 9], ['Basal ganglia', 18], ['Centrum semiovale', 26]];
  const where = s => s < 3 ? 'Medulla' : s < 9 ? 'Pons and cerebellum' : s < 11 ? 'Temporal poles' : s < 15 ? 'Midbrain' : s < 21 ? 'Basal ganglia' : s < 25 ? 'Lateral ventricles' : s < 31 ? 'Centrum semiovale' : 'Vertex';
  const onAt = (l, step) => step >= (l.from || 0) && (l.to === undefined || step <= l.to);
  // half-height of a lesion in slices, used for drawing and for hit tests
  const reach = l => l.rs || (l.r || 4) / GAP;
  const pathAt = (l, s) => { const p = l.pts; if (s < p[0][2] - .4 || s > p[p.length - 1][2] + .4) return null; let i = 0; while (i < p.length - 2 && s > p[i + 1][2]) i++; const t = clamp((s - p[i][2]) / (p[i + 1][2] - p[i][2])); return [mix(p[i][0], p[i + 1][0], t), mix(p[i][1], p[i + 1][1], t), Math.hypot((p[i + 1][0] - p[i][0]), (p[i + 1][1] - p[i][1])) / Math.abs(p[i + 1][2] - p[i][2]) / 2, Math.atan2(p[i + 1][1] - p[i][1], p[i + 1][0] - p[i][0])]; };

  function renderMRI(ctx, dis, step, sl, seq, normal) {
    if (!ready(seq)) return false;
    const o0 = sl * PX, base = sheets[seq].subarray(o0, o0 + PX), wm = sheets.wm.subarray(o0, o0 + PX), gm = sheets.gm.subarray(o0, o0 + PX), csf = sheets.csf.subarray(o0, o0 + PX), dv = sheets.dv.subarray(o0, o0 + PX), dw = sheets.dw.subarray(o0, o0 + PX);
    const S = SEQ[seq], buf = Float32Array.from(base), les = normal ? [] : dis.lesions.filter(l => onAt(l, step));
    const T1x = seq === 'T1' || seq === 'T1C', blood = seq === 'SWI', diff = seq === 'DWI' || seq === 'ADC';
    // --- white matter hyperintensity: periventricular reach plus regional patches, limited to white matter
    const pv = les.find(l => l.t === 'pv'), pvm = pv ? pv.mm[step] : 0, patches = les.filter(l => l.t === 'wmh' && Math.abs(sl - l.s) < l.rs * 1.7), ed = les.filter(l => l.t === 'mass');
    const dep = new Float32Array(patches.length), grow = patches.map((l, i) => { dep[i] = ((sl - l.s) / l.rs) ** 2; const n = dis.steps.length - 1; return l.to !== undefined || n <= l.from ? 1 : .72 + .28 * (step - l.from + 1) / (n - l.from + 1); });
    if (pvm || patches.length) for (let j = 0, q = 0; j < H; j++) for (let i = 0; i < W; i++, q++) {
      if (wm[q] < 30) continue;
      const x = i - CX, y = j - CY, dm = dw[q] / 16; let f = 0, uf = 0;
      if (pvm && dv[q] < 250) f = 1.1 - dv[q] / 5 / pvm * .55;
      for (let k = 0; k < patches.length; k++) { const l = patches[k], dx = (x - l.x) / (l.rx * grow[k]), dy = (y - l.y) / (l.ry * grow[k]), r2 = dx * dx + dy * dy + dep[k]; if (r2 < 2.6) { const g = 1.06 - r2 * .5; if (g > f) { f = g; uf = l.uf ? 1 : l.ec || l.rx < 8 ? 2 : 0; } } }
      if (f <= .1) continue;
      f += (fbm(x, y, sl) - .5) * 1.05 + (vol(x, y, sl, .045) - .5) * .7; if (!uf) f -= .5 * smooth(2.2, .4, dm);
      if (uf === 1) { buf[q] = mix(buf[q], S.wa, smooth(.36, .66, f) * clamp((wm[q] * 1.25 + gm[q] * .2 - 40) / 130) * .9); continue; }
      buf[q] += S.wmh * smooth(.42, .72, f) * Math.min(1, wm[q] / 170) * (.88 + .24 * vol(x, y, sl, .3));
    }
    // --- focal lesions
    const each = (cx, cy, R, fn) => { for (let j = Math.max(0, (cy + CY - R) | 0); j <= Math.min(H - 1, cy + CY + R); j++) for (let i = Math.max(0, (cx + CX - R) | 0); i <= Math.min(W - 1, cx + CX + R); i++) { const q = j * W + i, x = i - CX, y = j - CY, v = fn(x - cx, y - cy, x, y, q); if (v) buf[q] = mix(buf[q], v[0], clamp(v[1])); } };
    const n1 = rng(sl * 131 + 9), tex = () => (n1() + n1() - 1) * 9;
    for (const l of les) {
      if (l.t === 'pv' || l.t === 'wmh') continue;
      if (l.t === 'tube') { const p = pathAt(l, sl); if (p) { const sx = 1 + p[2] / l.r * .6, c = Math.cos(p[3]), s = Math.sin(p[3]); each(p[0], p[1], l.r * sx + 4, (dx, dy, x, y, q) => { const u = (dx * c + dy * s) / sx, v = -dx * s + dy * c, h = Math.hypot(u, v); if (l.cis && h > l.r + .4) return [S.csf, smooth(l.r + 3.2, l.r + 1.6, h) * (blood || diff ? 0 : .9) * clamp((wm[q] + gm[q] + csf[q]) / 120)]; return [seq === 'T1C' ? 240 : blood ? 60 : seq === 'ADC' ? 40 : 8, smooth(l.r + .8, l.r - .8, h)]; }); } continue; }
      const dz = sl - l.s, rs = reach(l); if (Math.abs(dz) > rs + 3 + (l.ed || 0) / GAP) continue;
      const r = l.r, zf = dz * r / rs, sy = l.sy || 1, tilt = l.t === 'lac' ? grid[(l.x * 7 + l.y * 13 + 4096) & 65535 | 0] * 3 : 0, ca = Math.cos(tilt), sa = Math.sin(tilt), asp = l.t === 'lac' ? 1.25 : 1, D = (dx, dy) => Math.hypot((dx * ca + dy * sa) * asp, (dy * ca - dx * sa) / sy / asp, zf), wob = (x, y, a) => r * (1 + (fbm(x + r * 9, y, sl) - .5) * a);
      const tissue = q => clamp(1 - csf[q] / 200) * clamp((wm[q] + gm[q]) / 150);
      if (l.t === 'lac') each(l.x, l.y, r + 6, (dx, dy, x, y) => { const d = D(dx, dy) - wob(x, y, .5); return d < .6 ? [S.csf, smooth(.7, -.9, d)] : [S.rim, smooth(2.6, .5, d) * .6]; });
      else if (l.t === 'mb') { if (blood || seq === 'T2' && !l.swi) { const R = blood ? r : r * .5; each(l.x, l.y, R + 2, (dx, dy) => [blood ? 4 : 40, smooth(R + .8, R - .8, Math.hypot(dx, dy, dz * 3.2)) * (blood ? 1 : .45)]); } }
      else if (l.t === 'acute') each(l.x, l.y, r * 2 * sy + 6, (dx, dy, x, y, q) => { const e = smooth(1.6, -1.8, D(dx, dy) - wob(x, y, 1)) * (l.ctx ? clamp((gm[q] * 1.1 + wm[q] * .55) / 230) : tissue(q)); return [S.acute + tex() * .8 + (vol(x, y, sl, .25) - .5) * 26, e * (diff ? .96 : blood ? .2 : .62)]; });
      else if (l.t === 'old') each(l.x, l.y, r * 2 + 10, (dx, dy, x, y, q) => { const d = D(dx, dy) - wob(x, y, 1.1); return d < 0 ? [S.csf + tex() * .4, smooth(0, -2.4, d) * .95] : [S.rim, smooth(6, 0, d) * .75 * (wm[q] + gm[q]) / 255]; });
      else if (l.t === 'ich') each(l.x, l.y, r * 2.2 + 16, (dx, dy, x, y, q) => {
        const d = D(dx, dy) - wob(x, y, 1.05);
        if (d < 1.4 && l.age === 'acute') { const v = { FLAIR: 78, T2: 46, T1: 84, T1C: 84, SWI: 14, DWI: 34, ADC: 38 }[seq], rim = smooth(-6, 0, d); return [mix(v * (.85 + .3 * fbm(x + 90, y, sl)), v * .72, rim) + tex() * .6, smooth(1.4, -.2, d)]; }
        if (d < 1.4) { const core = S.ich * (.78 + .4 * fbm(x + 90, y, sl)) + tex(), rim = smooth(blood ? -6 : -3.2, 0, d); return [mix(core, S.hs, rim * (T1x ? .75 : .95)), smooth(1.4, -.2, d)]; }
        return [buf[q] + S.wmh * (blood ? 0 : 1), smooth(11, 2, d + (fbm(x, y, sl) - .5) * 9) * Math.min(1, wm[q] / 170) * .95];
      });
      else if (l.t === 'slit') each(l.x, l.y, 34, (dx, dy, x, y) => { const c = Math.cos(l.rot), s = Math.sin(l.rot), u = dx * c + dy * s, v = -dx * s + dy * c + (vol(x, y, sl, .12) - .5) * 5, d = Math.hypot(Math.max(Math.abs(u) - r * 1.7 * Math.sqrt(Math.max(0, 1 - (dz / rs) ** 2)), 0), v) + Math.max(0, Math.abs(dz) - rs + 1) * 3; return d < 1.7 && !blood ? [S.csf, .95] : [S.hs, smooth(blood ? 5 : 4, blood ? 2.4 : 1.6, d)]; });
      else if (l.t === 'cav') each(l.x, l.y, r * 1.8 + 8, (dx, dy, x, y) => {
        const d = D(dx, dy) - wob(x, y, .6);
        if (blood) return [5 + 24 * vol(x, y, sl, .3), smooth(3.4, 1, d)];
        if (seq === 'DWI' || seq === 'ADC') return [S.hs + 14, smooth(1.4, -1, d) * .85];
        if (d < -1.5) { const a = vol(x + 11, y, sl, .27), wall = Math.abs(a - .5) < .05; return [wall ? S.hs + 26 : (seq === 'T2' ? 70 + a * 210 : seq === 'FLAIR' ? 60 + a * 170 : 80 + a * 170) + tex(), 1]; }
        return [S.hs, smooth(2.2, .6, d) * (T1x ? .7 : .97)];
      });
      else if (l.t === 'mass') each(l.x, l.y, r * 1.7 + l.ed * 1.4, (dx, dy, x, y, q) => {
        const d = D(dx, dy) - wob(x, y, .75);
        if (d < 1.4) { const w = 4.2 * (.7 + .7 * vol(x, y, sl, .12)); if (seq === 'T1C') return d > -w ? [S.enh * (.84 + .22 * vol(x, y, sl, .4)), smooth(1.4, 0, d)] : [62 + tex(), smooth(-w, -w - 1.5, d)]; const c = { FLAIR: 158, T2: 205, T1: 78, SWI: 118, DWI: 128, ADC: 150 }[seq]; return [c * (d > -w ? .86 : 1.04) + tex(), smooth(1.4, -1, d) * .92]; }
        const e = Math.hypot(dx, dy, dz * GAP * .8) - r; return [buf[q] + S.wmh * 1.05, smooth(l.ed, l.ed * .55, e + (fbm(x, y, sl) - .5) * l.ed * .9) * Math.min(1, wm[q] / 170) * .95];
      });
      else if (l.t === 'nod' && l.cvm && seq !== 'T1C') continue;
      else if (l.t === 'nod') each(l.x, l.y, r + 4, (dx, dy) => { const d = Math.hypot(dx, dy, dz * 3.2); return seq === 'T1C' ? [S.enh, smooth(r + .7, r - 1, d) * .92] : [buf[(dy + l.y + CY | 0) * W + (dx + l.x + CX | 0)] + S.wmh, smooth(r + 1.8, r - .6, d) * .9]; });
      else if (l.t === 'ca') each(l.x, l.y, r + 4, (dx, dy, x, y) => [blood ? 6 : T1x ? 188 : diff ? 40 : 44, smooth(1, -1, D(dx, dy) - wob(x, y, 1)) * (blood ? 1 : .55)]);
      else if (l.t === 't1b') { if (T1x) each(l.x, l.y, r * 2, (dx, dy, x, y) => [212, smooth(3, -3, D(dx, dy) - wob(x, y, .5)) * .85]); }
      else if (l.t === 'por') each(l.x, l.y, r * 2.2, (dx, dy, x, y, q) => { const d = D(dx, dy) - r * (1 + (vol(x, y, sl, .035) - .5) * .7); return wm[q] + gm[q] + csf[q] < 60 ? null : d < 0 ? [S.csf + tex() * .3, smooth(0, -1.8, d)] : [S.rim, smooth(4.5, 0, d) * .5]; });
      else if (l.t === 'net') { if (!diff) each(l.x, l.y, r * 1.5, (dx, dy, x, y) => { const f = smooth(3, -4, D(dx, dy) - r), a = vol(x, y, sl, .27), b = vol(x + 80, y + 31, sl, .31); return [seq === 'T1C' ? 225 : blood ? 40 : 12, f * smooth(.055, .015, Math.hypot(a - .5, b - .5) * .55) * .95]; }); }
      else if (l.t === 'nidus') each(l.x, l.y, r * 1.6, (dx, dy, x, y, q) => { const f = smooth(2, -3, D(dx, dy) - wob(x, y, .7)), a = Math.abs(vol(x * .8 + y * .6, y * .8 - x * .6, sl, .2) - .5), b = Math.abs(vol(x + 60, y, sl, .24) - .5), v = smooth(.13, .03, Math.min(a, b)) * .93; return v * f > .02 ? [seq === 'T1C' ? 242 : blood ? 26 : diff ? 30 : 6, f * v] : [S.rim, f * .3]; });
      else if (l.t === 'siderosis') { if (blood) each(l.x, l.y, r * 1.4, (dx, dy, x, y, q) => { const c = csf[q] / 255, g = gm[q] / 255; return [3, smooth(r + 4, r - 6, D(dx, dy)) * smooth(.12, .4, c * 1.2 + (dv[q] > 75 ? 0 : -1)) * smooth(.02, .2, c * g * 2 + c * .3)]; }); }
      else if (l.t === 'ivy') { if (seq === 'FLAIR' || seq === 'T1C') each(l.x, l.y, r * 1.2, (dx, dy, x, y, q) => [246, smooth(r + 6, r - 10, Math.hypot(dx, dy, dz * r / rs)) * smooth(.04, .3, csf[q] / 255) * (dv[q] > 75 ? 1 : 0) * smooth(.28, .5, vol(x, y, sl, .07)) * .9]); }
    }
    const img = ctx.createImageData(W, H), o = img.data;
    for (let q = 0; q < PX; q++) { o[q * 4] = o[q * 4 + 1] = o[q * 4 + 2] = clamp(buf[q], 0, 255); o[q * 4 + 3] = 255; }
    ctx.putImageData(img, 0, 0); return true;
  }

  /* ---------- frontal angiogram: composite of both carotid and vertebral injections ---------- */
  function renderAngio(ctx, dis, step, normal, bypass) {
    const p = { fork: 1, mca: 1, aca: 1, pca: 1, prox: 1, smoke: 0, eca: 0, straight: 0, basilar: 1, tort: 1, avm: 0, an: 0, ls: 1, ...(normal || !dis.angio ? {} : dis.angio(step)) };
    if (bypass && !normal) p.byp = 1;
    const g = ctx.createRadialGradient(CX, CY - 20, 40, CX, CY, 210);
    g.addColorStop(0, '#d6d4d1'); g.addColorStop(.7, '#c2bfbc'); g.addColorStop(1, '#8f8b88');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // subtraction ghost of the skull
    ctx.strokeStyle = 'rgba(255,255,255,.32)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(CX, 150, 122, 128, 0, Math.PI * .9, Math.PI * 2.1); ctx.stroke();
    ctx.strokeStyle = 'rgba(90,80,84,.10)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(CX - 40, 212, 30, 22, 0, 0, 7); ctx.ellipse(CX + 40, 212, 30, 22, 0, 0, 7); ctx.stroke();
    const line = (pts, w0, w1, a = .9) => {
      if (w0 <= .05) return; ctx.lineCap = 'round';
      const n = 14; let prev = pts[0], tot = (pts.length - 1) * n, k = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const P0 = pts[Math.max(0, i - 1)], P1 = pts[i], P2 = pts[i + 1], P3 = pts[Math.min(pts.length - 1, i + 2)];
        for (let s = 1; s <= n; s++, k++) {
          const t = s / n, t2 = t * t, t3 = t2 * t, c = d => .5 * (2 * P1[d] + (P2[d] - P0[d]) * t + (2 * P0[d] - 5 * P1[d] + 4 * P2[d] - P3[d]) * t2 + (3 * P1[d] - P0[d] - 3 * P2[d] + P3[d]) * t3), q = [c(0), c(1)];
          let w = mix(w0, w1, k / tot); if (pts.w) w = pts.w(k / tot) * w;
          if (w > .12) { ctx.strokeStyle = `rgba(38,28,34,${a * clamp(.35 + w * .3, 0, 1)})`; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(...prev); ctx.lineTo(...q); ctx.stroke(); }
          prev = q;
        }
      }
    };
    const wavy = (a, b, amp, n, r) => { const o = [a]; const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; for (let i = 1; i < n; i++) { const t = i / n, o2 = (r() - .5) * 2 * amp * (p.straight ? .06 : 1); o.push([a[0] + dx * t - dy / L * o2, a[1] + dy * t + dx / L * o2]); } o.push(b); return o; };
    for (const sd of [-1, 1]) {
      const r = rng(sd + 41), X = v => CX + sd * v, forkY = 196;
      // internal carotid: neck, petrous, siphon, terminus
      const st = p.straight, ica = st ? [[X(46), 342], [X(45), 300], [X(38), 262], [X(28), 232], [X(27), 212], [X(26), forkY]] : [[X(48), 342], [X(47), 306], [X(50), 284], [X(36), 266], [X(24), 250], [X(33), 232], [X(20), 218], [X(27), 206], [X(26), forkY]];
      ica.w = t => t < .72 ? p.prox : mix(p.prox, Math.max(p.fork, .02), smooth(.72, .93, t));
      line(ica, 6.2, 5, .95);
      if (p.an && sd === 1) { ctx.fillStyle = 'rgba(38,28,34,.93)'; ctx.beginPath(); ctx.arc(X(37), 229, 2.5 + p.an * 3.5, 0, 7); ctx.arc(X(17), 217, 1.5 + p.an * 2.2, 0, 7); ctx.fill(); }
      // MCA
      const mc = p.byp ? Math.max(p.mca, .8) : p.mca, m1 = wavy([X(26), forkY], [X(78), st ? 184 : 190], 5, 3, r);
      m1.w = t => mix(Math.max(Math.min(p.fork, p.mca), .02), p.mca, smooth(.1, .75, t)); line(m1, 4.4, 3.8);
      const m2 = [];
      for (let k = 0; k < 7; k++) {
        const a = -1.32 + k * .33, tx = 78 + 40 * Math.cos(a) * .95, ty = 150 + 104 * Math.sin(a) * .95 + (k > 4 ? 12 : 0), b = wavy([X(78), st ? 184 : 190], [X(Math.min(tx, 116)), ty], 11, 5, r); m2.push(b);
        line(b, 2.7 * mc, .8 * mc, .85);
        for (let s = 2; s < 5; s++) { const o = b[s], e = [o[0] + sd * (r() * 26 - 9), o[1] - 10 - r() * 24]; line(wavy(o, e, 4, 3, r), 1.2 * mc, .4 * mc, .7); }
      }
      // ACA
      const a1 = wavy([X(26), forkY], [X(5), 182], 3, 2, r); a1.w = t => mix(Math.max(p.fork, .02), 1, t); line(a1, 3 * p.aca, 2.7 * p.aca);
      const a2 = wavy([X(5), 182], [X(6), 62], 4, 6, r); line(a2, 2.7 * p.aca, 1.4 * p.aca);
      for (let k = 1; k < 7; k++) { const o = a2[k], e = [X(20 + k * 5 + r() * 14), o[1] - 26 - r() * 14 + (k > 4 ? 14 : 0)]; line(wavy(o, e, 5, 4, r), 1.5 * p.aca, .5 * p.aca, .75); }
      // lenticulostriates
      for (let k = 0; k < 6; k++) { const x0 = 34 + k * 6; line(wavy([X(x0), 192], [X(x0 + 6 + k), 160 - r() * 8], 3, 3, r), .7 * p.ls, .35 * p.ls, .6); }
      // basal moyamoya collaterals
      if (p.smoke) {
        const N = 150 * p.smoke | 0;
        for (let k = 0; k < N; k++) { const x0 = 12 + r() * 42, y0 = 200 - r() * 12, len = 16 + r() * 40; line(wavy([X(x0), y0], [X(x0 + (r() - .4) * 24), y0 - len], 6, 4, r), .95, .3, .6); }
        for (let k = 0; k < N * 2.2; k++) { const a = r() * 6.3, q = Math.sqrt(r()); ctx.fillStyle = `rgba(38,28,34,${.10 * p.smoke + .03})`; ctx.beginPath(); ctx.arc(X(34 + Math.cos(a) * q * 26), 176 + Math.sin(a) * q * 25, 1.6 + r() * 3.4, 0, 7); ctx.fill(); }
      }
      // external carotid collaterals
      if (p.eca || p.byp) {
        const e = p.eca, sta = wavy([X(56), 340], [X(118), 150], 4, 5, r); sta[2][0] = X(92);
        line(sta, 1.2 + 2 * e + (p.byp ? 1.4 : 0), 1 + e + (p.byp ? 1.3 : 0), .85);
        if (e) for (let k = 0; k < 9 * e; k++) line(wavy([X(118 - k * 2), 150 - k * 9], [X(82 - k * 3 + r() * 10), 128 - k * 6], 5, 3, r), 1.2 * e, .4, .65);
        if (p.byp) line([[X(118), 150], [X(108), 146], [X(98), 156], [X(90), 172], [X(78), 188]], 3, 2.6, .95);
      }
      // PCA
      const pw = p.pca, pc = wavy([CX, 214], [X(46), 206], 3, 3, r); line(pc, 2.6 * pw * Math.min(p.basilar, 1.2), 2.1 * pw);
      for (let k = 0; k < 4; k++) line(wavy([X(46), 206], [X(40 + k * 14), 226 + (3 - k) * 7], 6, 4, r), 1.7 * pw, .6 * pw, .65);
      line(wavy([X(3 + p.basilar), 246], [X(52), 252], 5, 4, r), 1.2, .5, .6);
      line(wavy([X(17), 342], [CX, 262], 4 * p.tort, 4, r), 3 * p.basilar, 3 * p.basilar);
      // arteriovenous malformation with early draining vein
      if (p.avm && sd === 1) {
        const cx = X(66), cy = 104, R = 7 + 10 * p.avm;
        line(wavy([X(78), 190], [cx, cy + 6], 7, 5, r), 3.6, 3.2, .95);
        for (let k = 0; k < 60; k++) { const a = r() * 6.3, b = a + 1 + r() * 2, q = R * Math.sqrt(r()); line([[cx + Math.cos(a) * q, cy + Math.sin(a) * q], [cx + (r() - .5) * R, cy + (r() - .5) * R], [cx + Math.cos(b) * q, cy + Math.sin(b) * q]], 1.8, 1.4, .8); }
        line([[cx, cy - 4], [X(56), 78], [X(44), 60], [X(22), 42], [X(3), 34]], 5.2, 6, .62); line([[X(3), 34], [CX, 60], [CX, 110]], 6, 6, .4);
      }
    }
    const bw = p.basilar, bt = p.tort; line([[CX, 262], [CX + 7 * (bt - 1) * 3, 246], [CX - 3 * (bt - 1) * 3, 230], [CX, 214]], 4 * bw, 3.6 * bw, .95);
    const im = ctx.getImageData(0, 0, W, H), r = rng(3); for (let q = 0; q < im.data.length; q += 4) { const z = (r() + r() - 1) * 11; im.data[q] += z; im.data[q + 1] += z; im.data[q + 2] += z; } ctx.putImageData(im, 0, 0);
  }
  return { W, H, CX, CY, N, GAP, REGIONS, where, reach, pathAt, ready, need, SEQ, renderMRI, renderAngio, rng, clamp, smooth, onAt };
})();
