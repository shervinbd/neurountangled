/* The scan viewer. Each scan is one WebP sheet of 5 mm slices, six to a row, lowest slice first.
   The gray value in the file is the Hounsfield number plus 40, so the window is applied here. */
const $ = i => document.getElementById(i);

export const SCANS = {
  deep: { n: 28, S: 400, lo: -40 },
  lobar: { n: 36, S: 400, lo: -40 },
  xa: { n: 36, S: 400, lo: -40 },
  ivh: { n: 30, S: 400, lo: -40 },
  vka: { n: 34, S: 400, lo: -40 },
  apl: { n: 26, S: 378, lo: -40 },
  cereb: { n: 32, S: 400, lo: -40 },
};
const COL = 6;
const PRE = [['Brain', 80, 40], ['Blood', 60, 50], ['Wide', 200, 60]];

const files = {}, tiles = new Map();
const get = n => files[n] ||= fetch(`scans/${n}.webp`)
  .then(r => { if (!r.ok) throw Error(r.status); return r.blob(); })
  .then(b => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }))
  .catch(e => { delete files[n]; throw e; });

export const warm = c => { get(c.scan).catch(() => {}); };

const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

async function tile(n, z) {
  const k = `${n}/${z}`;
  if (tiles.has(k)) return tiles.get(k);
  const g = SCANS[n], im = await get(n), x = cv(g.S, g.S).getContext('2d', { willReadFrequently: true });
  x.drawImage(im, (z % COL) * g.S, ((z / COL) | 0) * g.S, g.S, g.S, 0, 0, g.S, g.S);
  const d = x.getImageData(0, 0, g.S, g.S).data;
  if (tiles.size > 90) tiles.clear();
  tiles.set(k, d);
  return d;
}

const V = { c: null, z: 14, win: [80, 40] };
let job = 0;

export function reset(c) {
  V.c = c; V.z = c.z0 ?? Math.round(SCANS[c.scan].n * 0.5); V.win = [80, 40];
  $('viewer').hidden = true;
}
export function show() { $('viewer').hidden = false; sync(); }

function sync() {
  const g = SCANS[V.c.scan];
  document.querySelector('.screen').dataset.img = V.c.scan === 'cereb' ? 'added' : 'real';
  $('z').max = g.n - 1; $('z').value = V.z;
  $('win').replaceChildren(...PRE.map(([t, a, b]) => {
    const e = document.createElement('button'); e.type = 'button'; e.textContent = t;
    e.setAttribute('aria-pressed', a === V.win[0]);
    e.onclick = () => { V.win = [a, b]; sync(); };
    return e;
  }));
  draw();
}
const move = d => { const n = SCANS[V.c.scan].n - 1; V.z = Math.max(0, Math.min(n, V.z + d)); sync(); };

async function draw() {
  const me = ++job, g = SCANS[V.c.scan], cn = $('scan'), x = cn.getContext('2d');
  const late = setTimeout(() => { if (me === job) wait('Loading the scan'); }, 120);
  try {
    const d = await tile(V.c.scan, V.z);
    if (me !== job) return;
    clearTimeout(late); wait('');
    cn.width = g.S; cn.height = g.S;
    const im = new ImageData(g.S, g.S), D = im.data, [ww, wl] = V.win, lo = wl - ww / 2;
    for (let i = 0; i < D.length; i += 4) { D[i] = D[i + 1] = D[i + 2] = ((d[i] + g.lo) - lo) / ww * 255; D[i + 3] = 255; }
    const t = cv(g.S, g.S); t.getContext('2d').putImageData(im, 0, 0);
    x.fillStyle = '#000'; x.fillRect(0, 0, g.S, g.S); x.drawImage(t, 0, 0);
    $('lvl').textContent = `Slice ${V.z + 1} of ${g.n} · 5 mm · window ${ww}/${wl}`;
  } catch {
    clearTimeout(late);
    if (me === job) wait('The scan could not be loaded. Check the connection, then move the slider to try again.');
  }
}
const wait = t => { $('wait').hidden = !t; $('wait').textContent = t; };

$('z').oninput = e => { V.z = +e.target.value; sync(); };
$('dn').onclick = () => move(-1);
$('upb').onclick = () => move(1);
$('scan').onkeydown = e => {
  const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
  if (d) { e.preventDefault(); move(d); }
};
let roll = 0;
$('scan').addEventListener('wheel', e => {
  if (e.ctrlKey) return;
  e.preventDefault(); roll += e.deltaY;
  if (Math.abs(roll) > 30) { move(roll < 0 ? 1 : -1); roll = 0; }
}, { passive: false });
