/* Scan viewer. Scans are sheets of slices, seven to a row (six for the hemorrhage scan). */
const $ = i => document.getElementById(i);
const FULL = { w: 416, h: 516, col: 7, n: 28, lo: -40, mm: '5 mm' }, BLEED = { w: 448, h: 448, col: 6, n: 32, lo: -40, mm: '5 mm' };
const files = {}, tiles = new Map();
const get = n => files[n] ||= fetch(`scans/${n}.webp`).then(r => { if (!r.ok) throw Error(r.status); return r.blob(); }).then(b => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })).catch(e => { delete files[n]; throw e; });
export const warm = c => { const a = [c.scan + '-ct']; if (!c.noocc) a.push(c.scan + '-cta0'); if (has4(c)) a.push(c.scan + '-pa', c.scan + '-pb'); a.reduce((p, n) => p.then(() => get(n)), Promise.resolve()).catch(() => {}); };
const has4 = c => 'acdefgh'.includes(c.scan);
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
async function tile(n, z, g, row = 0, w = g.w, h = g.h) {
  const k = `${n}/${z}/${row}`; if (tiles.has(k)) return tiles.get(k);
  const im = await get(n), x = cv(w, h).getContext('2d', { willReadFrequently: true }); x.drawImage(im, z % g.col * w, ((z / g.col | 0) + row) * h, w, h, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data; if (tiles.size > 120) tiles.clear(); tiles.set(k, d); return d;
}
const RAMP = [[0, 0, 0], [28, 20, 120], [0, 110, 220], [0, 190, 150], [120, 215, 40], [250, 225, 30], [250, 130, 20], [220, 20, 30]];
const color = v => { const t = Math.min(.9999, Math.max(0, v)) * 7, i = t | 0; return RAMP[i].map((a, j) => a + (RAMP[i + 1][j] - a) * (t - i)); };
const PRE = { ct: [['Brain', 80, 40], ['Stroke', 40, 36], ['Blood', 60, 50]], cta: [['Vessels', 600, 200], ['Brain', 120, 50]] };
const V = { c: null, ser: '', z: 11, k: 14, win: {}, open: [], marks: false }; let job = 0;
export const series = (s) => { const c = s.c, o = []; if (s.at.ct != null) o.push(['ct', 'CT']); if (s.at.cta != null && !c.noocc) o.push(['cta', 'CT angiogram']); if (s.at.ctp != null && has4(c)) o.push(['ctp', 'Perfusion']); return o; };
export function reset(c) { Object.assign(V, { c, ser: '', z: 11, k: 14, win: { ct: [80, 40], cta: [600, 200] }, open: [], marks: false }); $('viewer').hidden = true; }
export function update(s) {
  const o = series(s), key = o.map(x => x[0]).join(); if (key !== V.open.map(x => x[0]).join()) { V.open = o; if (o.length) V.ser = o.at(-1)[0]; $('viewer').hidden = !o.length; sync(); }
}
/* After the code: where the artery is blocked. */
export function reveal() { V.marks = true; const m = spot(); if (m && V.open.some(o => o[0] === 'cta')) { V.ser = 'cta'; V.k = m[2]; } sync(); }
function spot() { const c = V.c; if (c.markpx) return c.markpx; const p = c.mark; return p && [416 - (p[0] + 93.6) / .45, 516 - (p[1] + 136.1) / .45, Math.max(0, Math.min(55, Math.round((p[2] + 50.75) / 2.5)))]; }
const geo = () => V.c.scan === 'bleed' ? BLEED : FULL, count = () => V.ser === 'cta' ? 56 : geo().n;
function sync() {
  const { ser } = V; if (!ser) return; const cta = ser === 'cta', w = V.win[ser];
  $('ser').replaceChildren(...V.open.map(([k, t]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-pressed', k === ser); b.onclick = () => { V.ser = k; sync(); }; return b; }));
  $('z').max = count() - 1; $('z').value = cta ? V.k : V.z; $('win').hidden = !w;
  if (w) $('win').replaceChildren(...PRE[ser].map(([t, a, b]) => { const e = document.createElement('button'); e.type = 'button'; e.textContent = t; e.setAttribute('aria-pressed', a === w[0]); e.onclick = () => { V.win[ser] = [a, b]; sync(); }; return e; }));
  draw();
}
const move = d => { const n = count() - 1, k = V.ser === 'cta' ? 'k' : 'z'; V[k] = Math.max(0, Math.min(n, V[k] + d)); sync(); };
async function draw() {
  const me = ++job, { c, ser } = V, g = geo(), cn = $('scan'), x = cn.getContext('2d'), late = setTimeout(() => { if (me === job) wait('Loading the scan'); }, 120);
  try {
    let d, e; if (ser === 'ctp') [d, e] = await Promise.all([tile(c.scan + '-pa', V.z, FULL, 0, 208, 258), tile(c.scan + '-pb', V.z, FULL, 0, 208, 258)]);
    else d = ser === 'ct' ? await tile(c.scan + '-ct', V.z, g) : await tile(`${c.scan}-cta${V.k > 27 ? 1 : 0}`, V.k % 28, g);
    if (me !== job) return; clearTimeout(late); wait('');
    cn.width = g.w * 2; cn.height = g.h * 2; x.setTransform(2, 0, 0, 2, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, g.w, g.h); x.imageSmoothingQuality = 'high';
    if (ser === 'ctp') maps(x, d, e); else {
      const im = new ImageData(g.w, g.h), D = im.data, [ww, wl] = V.win[ser], lo = wl - ww / 2;
      for (let i = 0; i < D.length; i += 4) { D[i] = D[i + 1] = D[i + 2] = ((ser === 'ct' ? d[i] + g.lo : d[i] + d[i + 1] * 256 - 100) - lo) / ww * 255; D[i + 3] = 255; }
      const t = cv(g.w, g.h); t.getContext('2d').putImageData(im, 0, 0); x.drawImage(t, 0, 0);
    }
    const m = V.marks && ser === 'cta' && spot(); if (m && Math.abs(m[2] - V.k) < 2) { x.strokeStyle = '#ff6673'; x.lineWidth = 2.5; x.beginPath(); x.arc(m[0], m[1], 15, 0, 7); x.stroke(); text(x, m[0] > 208 ? m[0] - 112 : m[0] + 20, m[1] - 16, 'Blocked here', '#ff8d97'); }
    $('lvl').textContent = ser === 'cta' ? `${V.k + 1} of 56` : `${V.z + 1} of ${g.n}`;
  } catch { clearTimeout(late); if (me === job) wait('The scan could not be loaded. Check the connection, then change the slice to try again.'); }
}
const text = (x, a, b, t, c = '#fff') => { x.font = '600 15px "Figtree",sans-serif'; const w = x.measureText(t).width + 12; x.fillStyle = '#161617e0'; x.fillRect(a, b - 15, w, 22); x.fillStyle = c; x.fillText(t, a + 6, b + 1); };
const wait = t => { $('wait').hidden = !t; $('wait').textContent = t; };
function maps(x, a, b) {
  const put = (kind, px) => { const im = new ImageData(208, 258), o = im.data;
    for (let i = 0; i < o.length; i += 4) { let c = [0, 0, 0]; if (kind) { const v = a[i + 2]; if (v) c = color((v - 1) / 254 * 20 / 12); } else { const v = a[i]; if (v) { const k = b[i + 1], q = Math.min(255, (v - 1) / 254 * 80 * 3 + 24); c = k > 150 ? [235, 60, 150] : k > 50 ? [60, 190, 110] : [q, q, q]; } } o[i] = c[0]; o[i + 1] = c[1]; o[i + 2] = c[2]; o[i + 3] = 255; }
    const t = cv(208, 258); t.getContext('2d').putImageData(im, 0, 0); x.drawImage(t, px, 110, 208, 258); };
  put(1, 0); put(0, 208); text(x, 6, 100, 'Delay (Tmax)'); text(x, 214, 100, 'Core and slow tissue');
  const g = x.createLinearGradient(20, 0, 180, 0); RAMP.forEach((c, i) => g.addColorStop(i / 7, `rgb(${c})`)); x.fillStyle = g; x.fillRect(20, 384, 160, 7); x.fillStyle = '#fff'; x.font = '500 13px "Figtree",sans-serif'; x.fillText('0', 20, 406); x.fillText('12+ seconds', 112, 406);
  x.fillStyle = '#eb3c96'; x.fillRect(222, 382, 12, 12); x.fillStyle = '#3cbe6e'; x.fillRect(222, 402, 12, 12); x.fillStyle = '#fff'; x.fillText('Flow under 30%', 240, 393); x.fillText('Tmax over 6 seconds', 240, 413);
}
$('z').oninput = e => { V[V.ser === 'cta' ? 'k' : 'z'] = +e.target.value; sync(); };
$('dn').onclick = () => move(-1); $('upb').onclick = () => move(1);
$('scan').onkeydown = e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); move(d); } };
let roll = 0; $('scan').addEventListener('wheel', e => { if (e.ctrlKey) return; e.preventDefault(); roll += e.deltaY; if (Math.abs(roll) > 30) { move(roll < 0 ? 1 : -1); roll = 0; } }, { passive: false });
