import { at } from './wave.js?v=20261230b';
/* The view through the skull. Each probe spot sees arteries at certain depths in mm. Toward the probe is above the baseline. */
export const BEAMS = {
  temple: [['mca', 40, 65], ['aca', 60, 76]], back: [['pca', 55, 75]], eye: [['oa', 40, 52]], jaw: [['eica', 40, 60]], neck: [['va4', 50, 74], ['ba', 75, 110]], mast: [['eva', 38, 54]]
};
export const SPOT = { mca: ['temple', 53], aca: ['temple', 70], pca: ['back', 63], oa: ['eye', 46], eica: ['jaw', 50], va4: ['neck', 64], eva: ['mast', 46], ba: ['neck', 88] };
export const RANGE = { temple: [34, 82], back: [44, 82], eye: [34, 60], jaw: [34, 66], neck: [44, 116], mast: [34, 60] };
const soft = (d, a, b) => Math.max(0, Math.min(1, (d - a) / 3 + .5, (b - d) / 3 + .5));
export function flowsAt(study, side, beam, d) {
  if ((beam === 'temple' || beam === 'back') && !study.window[side]) return [];
  const out = []; for (const [id, a, b] of BEAMS[beam]) { const w = soft(d, a, b); if (w <= 0) continue; let f = id === 'ba' ? study.ba : study[side][id]; let turb = .04; if (f.jet) { const j = f.jet, z = (d - j.at) / j.w; if (Math.abs(z) < 1) { f = { psv: j.psv, edv: j.edv, dir: f.dir }; turb = .34; } else if (z < 0) { f = { ...j.down, dir: f.dir }; turb = .12; } } out.push({ id, f, w, turb }); }
  return out;
}
/* color M-mode: every depth against time */
export function mmode(study, side, beam, evs) {
  const [lo, hi] = RANGE[beam]; return (t, col, img, rows) => {
    const D = img.data, ph = t * study.hr / 60;
    for (let y = 0; y < rows; y++) {
      const d = lo + (y + .5) / rows * (hi - lo), n = Math.random(); let r = 6 + n * 7, g = 8 + n * 7, b = 12 + n * 9, v = 0, w = 0; for (const q of flowsAt(study, side, beam, d)) { const u = at(q.f, ph, study.hr) * q.w; if (Math.abs(u) > Math.abs(v)) { v = u; w = q.w; } }
      if (Math.abs(v) > 6) { const m = Math.min(1, .35 + Math.abs(v) / 130) * w * (.75 + n * .4); if (v > 0) { r = 235 * m; g = 60 * m * m; b = 30 * m; } else { r = 30 * m; g = 90 * m * m; b = 245 * m; } }
      if (evs) for (const e of evs(t)) { const x = (t - e.t) / e.dur; if (x < -.2 || x > 1.6) continue; if (e.kind === 'art') { const k = .5 + .5 * Math.sin(d * 1.7 + t * 90); r += 150 * k; g += 130 * k; b += 150 * k; } else { const pos = e.from + (e.to - e.from) * (x + .2) / 1.8, q = Math.max(0, 1 - Math.abs(d - pos) / 3); r += 255 * q; g += 245 * q; b += 170 * q; } }
      const k = (y * img.width + col) * 4; D[k] = r; D[k + 1] = g; D[k + 2] = b; D[k + 3] = 255;
    }
  };
}
/* The map: arteries at the base of the brain seen from above, face at the top. The patient's right is on the left of the picture. */
const P = {
  'R.mca': 'M221 172C200 166 176 172 154 166C138 162 126 150 112 152M154 166C140 172 128 180 116 184', 'L.mca': 'M299 172C320 166 344 172 366 166C382 162 394 150 408 152M366 166C380 172 392 180 404 184',
  'R.aca': 'M221 170C226 156 240 148 251 142C253 122 250 96 252 72', 'L.aca': 'M299 170C294 156 280 148 269 142C267 122 270 96 268 72',
  'R.pca': 'M260 218C244 210 226 214 214 226C202 240 196 262 190 288', 'L.pca': 'M260 218C276 210 294 214 306 226C318 240 324 262 330 288',
  'R.oa': 'M216 160C210 138 202 116 196 90', 'L.oa': 'M304 160C310 138 318 116 324 90',
  'R.eica': 'M221 174C214 184 204 192 192 206C182 220 172 236 158 250', 'L.eica': 'M299 174C306 184 316 192 328 206C338 220 348 236 362 250',
  'R.eva': 'M226 356C216 374 194 370 176 354', 'L.eva': 'M294 356C304 374 326 370 344 354',
  'R.va4': 'M258 300C250 318 236 332 226 356', 'L.va4': 'M262 300C270 318 284 332 294 356', ba: 'M260 220C257 246 263 274 260 300'
};
const AT = { temple: [[86, 172], [434, 172]], back: [[86, 178], [434, 178]], eye: [[192, 58], [328, 58]], jaw: [[142, 270], [378, 270]], neck: [[214, 372], [306, 372]], mast: [[126, 338], [394, 338]] };
const TO = { temple: [246, 146], back: [246, 214], eye: [212, 146], jaw: [212, 184], neck: [260, 226], mast: [204, 366] };
const NAME = { mca: ['MCA', 146, 146], aca: ['ACA', 236, 100], pca: ['PCA', 176, 262], oa: ['Eye', 180, 116], eica: ['Carotid', 146, 226], va4: ['Vertebral', 204, 316] };
export function map(pickFn) {
  const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 520 390'); s.setAttribute('role', 'group'); s.setAttribute('aria-label', 'Arteries at the base of the brain');
  const x2 = (n, side) => side === 'R' ? n : 520 - n;
  s.innerHTML = `<defs><radialGradient id="hb"><stop offset=".55" stop-color="#26343b"/><stop offset="1" stop-color="#121b20"/></radialGradient><linearGradient id="ar" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#c9545a"/><stop offset="1" stop-color="#8f2c36"/></linearGradient></defs>
  <path d="M260 10C250 10 244 22 232 26C160 34 104 88 98 168C92 262 150 372 260 382C370 372 428 262 422 168C416 88 360 34 288 26C276 22 270 10 260 10Z" fill="#5b4a43"/><path d="M260 36C176 40 116 96 111 172C106 260 160 356 260 366C360 356 414 260 409 172C404 96 344 40 260 36Z" fill="#d8cfbd"/><path d="M260 48C184 52 128 104 124 174C120 254 170 344 260 354C350 344 400 254 396 174C392 104 336 52 260 48Z" fill="url(#hb)"/>
  <path d="M98 150C84 146 78 160 82 178C86 194 96 198 100 192ZM422 150C436 146 442 160 438 178C434 194 424 198 420 192Z" fill="#5b4a43"/>
  <g fill="none" stroke="#3d4e56" stroke-width="2"><path d="M256 60C258 100 254 126 256 150M264 60C262 100 266 126 264 150"/><path d="M134 168C166 188 190 188 212 176M386 168C354 188 330 188 308 176"/><path d="M222 60C214 90 206 110 210 140M298 60C306 90 314 110 310 140"/></g>
  <path d="M232 196C230 222 236 268 246 300C252 312 268 312 274 300C284 268 290 222 288 196C276 188 244 188 232 196Z" fill="#33434b"/><path d="M232 262C196 262 164 280 168 306C176 332 226 344 254 330M288 262C324 262 356 280 352 306C344 332 294 344 266 330" fill="#2b3a42" stroke="#3d4e56" stroke-width="1.5"/>
  <path d="M251 142H269M219 178C214 196 212 212 214 226M301 178C306 196 308 212 306 226" stroke="#a03a44" stroke-width="3" fill="none"/>`;
  for (const [id, d] of Object.entries(P)) { const g = document.createElementNS(NS, 'g'); g.dataset.id = id; g.setAttribute('class', 'art'); g.innerHTML = `<path d="${d}" class="hit"/><path d="${d}" class="wall"/><path d="${d}" class="lum"/>`; g.onclick = () => pickFn(id); s.append(g); }
  s.insertAdjacentHTML('beforeend', `<g class="nm">${['R', 'L'].map(k => Object.values(NAME).map(([t, x, y]) => `<text x="${x2(x, k)}" y="${y}" text-anchor="middle">${t}</text>`).join('')).join('')}<text x="292" y="262" text-anchor="middle">Basilar</text><text x="30" y="40" class="sd">Right</text><text x="490" y="40" class="sd" text-anchor="end">Left</text></g><g class="beam"><path/><circle r="5"/><rect x="-15" y="-9" width="30" height="18" rx="5"/></g>`);
  const [bp, bc, br] = s.querySelector('.beam').children;
  s.show = (side, beam, depth, ids) => { const i = side === 'R' ? 0 : 1, [ax, ay] = AT[beam][i], [tx0, ty] = TO[beam], tx = x2(tx0, side), [lo, hi] = RANGE[beam], q = Math.max(.05, Math.min(1, (depth - lo) / (hi - lo))), k = .22 + .78 * q; const L = Math.hypot(tx - ax, ty - ay), nx = -(ty - ay) / L * 9, ny = (tx - ax) / L * 9; bp.setAttribute('d', `M${ax} ${ay}L${tx + nx} ${ty + ny}L${tx - nx} ${ty - ny}Z`); bc.setAttribute('cx', ax + (tx - ax) * k); bc.setAttribute('cy', ay + (ty - ay) * k); br.setAttribute('transform', `translate(${ax} ${ay}) rotate(${Math.atan2(ty - ay, tx - ax) * 180 / Math.PI + 90})`); for (const g of s.querySelectorAll('.art')) g.classList.toggle('on', ids.includes(g.dataset.id)); };
  return s;
}
