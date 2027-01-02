// Draws trials/elan.webp: twenty axial slices of one healthy brain with a painted infarct, for the stroke sizes of the ELAN trial.
// Start `python3 -m http.server 8123` in the root of the site, then: node trials/build/elan.mjs trials/elan.webp   (needs Playwright)
import { createRequire } from 'module';
import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright'), out = process.argv[2], b = await chromium.launch(), p = await b.newPage();
await p.goto('http://localhost:8123/trials/LICENSE.txt');
const r = await p.evaluate(async () => {
  const S = '/simulators/', { model } = await import(S + 'vascular-territories/logic.js'), { LesionVolume } = await import(S + 'lesion-first/brain.js'), { SHAPES, voxels } = await import(S + 'lesion-first/shapes.js');
  const R = Object.fromEntries((await (await fetch(S + 'vascular-territories/mri/tree.json')).json()).map(r => [r.k, r.d])), T = model(R.tree), V = new LesionVolume(); V.dir = S + 'vascular-territories/mri/'; await V.load(R.vol); await V.read('t1');
  const B = (at, r, ids) => ({ at, r, ids }), SUP = 'sup orb pre prc cen apa', INF = 'inf ate mte pte ppa ang toc', LSA = 'lsa1 lsa2 lsa3', ACA = 'a2 per cma pac sma pcu fpo aif orb', PCA = 'p1 p2 cal poc pit spl';
  // [key, blobs in mm for the left side, height of the slice, midline]
  const P = [
    ['spot', [B([-47, -14, 34], [5.6, 6, 6])], 34], ['deep', [B([-22, -14, 15], [4.6, 5.6, 6])], 15], ['pons', [B([-5, -20, -27], [4, 5, 5])], -27, 1.5],
    ['shower', [B([-46, 10, 30], [3.4, 3.6, 3.6]), B([-49, -8, 30], [3.3, 3.3, 3.6]), B([-46, -34, 30], [3.6, 3.4, 3.6]), B([-34, -58, 30], [3.4, 3.4, 3.6]), B([-36, 25, 30], [3.3, 3.3, 3.6])], 30],
    ['mca front', [B([-46, 26, 24], [18, 17, 20], SUP)], 24], ['mca back', [B([-50, -46, 24], [20, 17, 22], INF)], 24], ['mca deep', SHAPES.striato.d, 12], ['border', [B([-25, 0, 27], [4.6, 33, 6])], 27],
    ['aca front', [B([-6, 36, 28], [15, 20, 20], ACA)], 28], ['aca back', [B([-6, -30, 48], [14, 22, 16], ACA)], 48], ['pca', [B([-10, -82, 6], [18, 18, 16], 'cal poc')], 6], ['two minor', [B([-22, 4, 15], [4.6, 5.2, 5]), B([-30, -46, 15], [4.8, 5.4, 5])], 15],
    ['whole mca', [B([-44, -10, 15], [46, 62, 60], [SUP, INF, LSA, 'm1'].join(' '))], 18], ['whole aca', [B([-4, 12, 36], [24, 80, 60], ACA)], 40], ['whole pca', [B([-24, -62, 0], [36, 60, 34], PCA)], 0], ['two mca', [B([-52, 6, 24], [27, 34, 26], SUP), B([-52, -40, 24], [27, 26, 26], INF)], 28],
    ['front and deep', [B([-46, 14, 20], [30, 24, 26], SUP), B([-23, 1, 13], [10, 24, 18], LSA)], 16], ['back and deep', [B([-46, -42, 16], [27, 22, 24], INF), B([-23, 1, 13], [10, 26, 18], LSA)], 14], ['stem', [B([-4, -18, -27], [9, 12, 11])], -27, 1.5], ['pica', SHAPES.pica.d, -46],
  ];
  const sheet = document.createElement('canvas'), g = sheet.getContext('2d', { willReadFrequently: true }), cv = document.createElement('canvas'), info = [], cell = [];
  for (const [k, d, z, mid] of P) {
    SHAPES.tmp = { d, mid }; const list = voxels(V, T, 'tmp', 'L'); V.fill(list);
    // widest extent of the mark on any axial slice
    const by = new Map(); for (const i of list) { const s = i / V.nx / V.ny | 0; (by.get(s) || by.set(s, []).get(s)).push([i % V.nx, (i / V.nx | 0) % V.ny]); } let w = 0; if (list.length < 9000) for (const a of by.values()) for (const u of a) for (const v of a) w = Math.max(w, Math.hypot(u[0] - v[0], u[1] - v[1]));
    V.slice(cv, 2, z, 'T1', null, true); const im = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height); cell.push(im); info.push([k, V.ml.toFixed(1) + ' ml', list.length < 9000 ? ((w + 1) * V.sp).toFixed(0) + ' mm' : 'large', cv.width, cv.height]);
  }
  const { width: w, height: h } = cell[0]; sheet.width = w * 4; sheet.height = h * 5; cell.forEach((im, i) => g.putImageData(im, i % 4 * w, (i / 4 | 0) * h));
  return { info, url: sheet.toDataURL('image/webp', .86) };
});
console.log(r.info.map(x => x.join('\t')).join('\n')); fs.writeFileSync(out, Buffer.from(r.url.split(',')[1], 'base64')); console.log(out, fs.statSync(out).size); await b.close();
