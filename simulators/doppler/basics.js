import { Trace, NICE } from './trace.js?v=20261230b';
import { Tube } from './tube.js?v=20261230b';
import { measure, at, moment, power } from './wave.js?v=20261230b';
import { $, el, put, btn, press, num } from './dom.js?v=20261230b';

/* ---------- the physics, on its own so it can be tested ---------- */
export const C = 1540; /* speed of sound in soft tissue, m/s */
export const echoTime = cm => 2 * cm / 100 / C * 1e6; /* down and back, microseconds */
export const loss = (mhz, cm) => .5 * mhz * cm * 2; /* rule of thumb: 0.5 dB for each cm and MHz, each way */
export const shift = (mhz, cms, deg = 0) => 2 * mhz * 1e6 * cms / 100 * Math.cos(deg * Math.PI / 180) / C; /* Hz */
export const shown = (cms, real, set) => cms * Math.cos(real * Math.PI / 180) / Math.cos(set * Math.PI / 180); /* speed on the screen when the angle is set wrong */
export const topSpeed = (mhz, cm) => C / (2 * cm / 100) / 2 * C / (2 * mhz * 1e6) * 100; /* fastest speed one pulse at a time can follow, cm/s, beam along the artery */

/* ---------- drawing helpers ---------- */
const INK = '#eaf3f4', DIM = '#b9cacd', TEAL = '#7fd6df', WARM = '#ffb36b', GREEN = '#7dff9a', RED = '#ff5a45', BLUE = '#6aaeff';
const text = (g, s, x, y, c = INK, a = 'left', w = 500, px = 15) => { g.font = `${w} ${px}px Figtree, system-ui, sans-serif`; g.textAlign = a; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y); };
const line = (g, x, y, X, Y, c, w = 1.5, dash = []) => { g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash); g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); g.setLineDash([]); };
const arrow = (g, x, y, X, Y, c, w = 4) => { const a = Math.atan2(Y - y, X - x), n = Math.hypot(X - x, Y - y); if (n < 3) return; const h = Math.min(13, n); line(g, x, y, X - Math.cos(a) * h * .7, Y - Math.sin(a) * h * .7, c, w); g.fillStyle = c; g.beginPath(); g.moveTo(X, Y); for (const s of [2.6, -2.6]) g.lineTo(X + Math.cos(a + s) * h, Y + Math.sin(a + s) * h); g.fill(); };
const cell = (g, x, y, r = 4.5, c = '#ff7a78') => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, r * .72, 0, 0, 7); g.fill(); };
const comma = n => Math.round(Math.abs(n)).toLocaleString('en-US');
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const smooth = (x, y, k) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), h = (p, q) => hash(p + k, q - k); return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; };
const room = v => NICE.concat(640, 800).find(n => n >= v) || 800;

/* The gray picture of an artery, built from echo strength, the size of the speckle and the loss with depth. */
export function gray(mhz, deep, W, H, wide, tall) {
  const d = new Uint8ClampedArray(W * H * 4), lat = Math.max(.05, .55 / mhz), ax = Math.max(.035, .3 / mhz), R = .33;
  const echo = (x, z) => {
    const y = z - deep - Math.sin(x * .9) * .05, a = Math.abs(y), cx = (x - wide * .62) / .5, cal = Math.abs(cx) < 1 && y > R - .17 * (1 - cx * cx) && y < R + .1;
    if (cal) return 0; if (Math.abs(cx) < .92 && y > R + .1) return -58; if (a < R - .02) return -60; if (a < R + .05) return -7; if (a < R + .16) return -22; if (z < .12) return -6;
    const band = Math.sin(z * 5.2 + Math.sin(x * .8) * .6); return -24 + (band > .93 ? 11 : 0) + smooth(x * 1.2, z * 2.2, 3) * 7;
  };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = i / W * wide, z = j / H * tall, u = x + (smooth(x / lat, z / ax, 11) - .5) * lat * 1.1, w = z + (smooth(x / lat, z / ax, 29) - .5) * ax * 1.1;
    const s = smooth(x / lat, z / ax, 5) * .7 + smooth(x / lat * 1.9, z / ax * 1.9, 17) * .3, fade = Math.max(0, loss(mhz, z) - 38) * 1.5;
    let db = echo(u, w) + 20 * Math.log10(.12 + s * 1.5) - fade; const noise = -50 + (loss(mhz, z) > 38 ? Math.min(16, (loss(mhz, z) - 38) * .7) : 0) + hash(i, j) * 12; db = Math.max(db, noise);
    const p = Math.max(0, Math.min(1, (db + 47) / 50)) ** 1.15 * 255, k = (j * W + i) * 4; d[k] = p; d[k + 1] = p; d[k + 2] = p * .97; d[k + 3] = 255;
  }
  return d;
}

/* ---------- the shapes in lesson 7 ---------- */
const dip = (x, a, b, e) => { const s = q => q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q); return s((x - a) / e) * s((b - x) / e); };
export const SHAPES = [
  { id: 'low', n: 'Low resistance', f: { psv: 90, edv: 40 }, fill: .08, dx: 'normal', go: 'Normal study', see: 'A quick rise, a gentle fall and forward flow through the whole beat.', why: 'The small arteries beyond this point are open, so blood keeps moving between beats. The brain works this way, and so does the internal carotid that feeds it.', tube: { r: () => .85 }, cap: 'Open small arteries downstream' },
  { id: 'high', n: 'High resistance', f: { psv: 90, edv: 9, k: 'ext' }, fill: .08, dx: 'icp', go: 'High intracranial pressure', see: 'A sharp, narrow peak with little flow in diastole.', why: 'Something downstream resists flow. This is normal in the external carotid, which feeds skin and muscle. In a brain artery it is not normal. High pressure in the head is one cause. Low blood pressure, low carbon dioxide and stiff arteries are others.', tube: { r: x => .85 - .55 * dip(x, .6, 2, .3) }, cap: 'Tight small arteries downstream, on the right' },
  { id: 'jet', n: 'Narrowing here', f: { psv: 330, edv: 125 }, fill: .55, turb: .75, dx: 'sev', go: 'Carotid stenosis 70% or more', see: 'Very fast in both systole and diastole, with the dark window filled in.', why: 'The same blood must pass through a smaller opening, so it speeds up. Beyond the tight spot it swirls, and cells move at many speeds at once. That fills the window.', tube: { r: x => 1 - .68 * dip(x, .32, .62, .14), plaque: true, swirl: x => .6 * dip(x, .55, .95, .12) }, jet: true, cap: 'The probe listens inside the narrow part' },
  { id: 'damp', n: 'Narrowing upstream', f: { psv: 46, edv: 25, k: 'parvus' }, fill: .1, dx: 'as', go: 'Aortic valve stenosis', see: 'A slow rise to a low, rounded peak. Diastolic flow is a large part of the wave.', why: 'The push of the heartbeat was lost at a tight place closer to the heart. The small arteries ahead open wide to draw in what they can. In one artery, look upstream for a narrowing. In every artery, think of the heart and the aortic valve.', tube: { r: x => .85 - .62 * dip(x, -.3, .3, .16), plaque: true }, cap: 'The tight part is on the left. The probe listens on the right' },
  { id: 'thump', n: 'Blocked ahead', f: { psv: 24, edv: 0, k: 'stump' }, fill: .4, dx: 'occ', go: 'Carotid occlusion', see: 'A short thump at the start of each beat, then nothing.', why: 'Blood knocks against a closed end and bounces back. No blood moves on.', tube: { r: x => x > .72 ? 0 : .85, plaque: true }, cap: 'The artery is closed on the right' },
  { id: 'both', n: 'In and out', f: { psv: 45, edv: 0, k: 'osc' }, fill: .4, dx: 'arrest', go: 'Cerebral circulatory arrest', see: 'Up in systole, down in diastole, with equal areas above and below the baseline.', why: 'Blood goes in with the beat and comes straight back out, so nothing moves forward overall. In brain arteries this is one pattern of circulatory arrest.', tube: { r: () => .7 }, cap: 'Cells move forward, then back' },
  { id: 'steal', n: 'Partly backward', f: { psv: 34, edv: 0, k: 'alt' }, fill: .4, dx: 'pre', go: 'Early subclavian steal', see: 'The direction changes within each beat, at the same moment every time.', why: 'Pressure at one end drops below the other for part of the beat, so flow turns around. In a vertebral artery, this points to a narrowed subclavian artery on the same side. It often starts as a dip in systole, then turns back and forth as here, then runs backward all the time.', tube: { r: () => .75 }, cap: 'Cells turn around in each beat' }
];
const PARTS = [
  ['base', 'Baseline', 'Zero speed. Above it, flow is in one direction. Below it, flow is in the other. In the head, above means toward the probe. In the neck, this simulator shows flow toward the head above the line.'],
  ['rise', 'Upstroke', 'The start of systole. A normal rise is steep and takes less than about a tenth of a second. A slow rise points to a narrowing closer to the heart.'],
  ['peak', 'Systolic peak', 'The fastest speed in the beat. It goes up where an artery is narrow. In the neck, carotid stenosis is graded mostly from this number.'],
  ['notch', 'Notch', 'A small dip near the end of systole, around the time the aortic valve closes. It is often easy to see, but it can be missing in a normal wave.'],
  ['dia', 'End diastolic', 'The speed just before the next beat. It tells you about the small arteries downstream. Open vessels give high diastolic flow. Tight or squeezed ones give little.'],
  ['win', 'Window', 'The dark space under the wave. It is dark because few cells are slow when flow is smooth. It fills in when flow is disturbed, but also when the sample is wide, as it is in the head.'],
  ['mean', 'Mean', 'The outer edge of the wave averaged over the whole beat. Speeds in the head are mostly reported as means, for example when grading spasm.']
];

/* ---------- lessons ---------- */
/* in: sliders [key, name, low, high, step, unit]. h: height of the picture. trace: true adds a Doppler trace under it. */
const LESSONS = [
  { id: 'echo', name: 'Echoes', title: 'Sound goes in, echoes come back', v: { d: 3 }, in: [['d', 'Depth of the artery', 1.5, 7, .5, ' cm']], h: 290,
    lead: 'The probe is a speaker and a microphone in one. Its crystals send a very short pulse of sound, far too high to hear, and then listen. Every border between two tissues sends some of it back.',
    alt: 'A pulse of sound travels down from the probe. Echoes return from the skin, muscle and artery walls. A graph shows each echo at its depth.',
    draw(g, W, H, t, v, still) {
      const top = 44, max = 8, Y = z => top + z / max * (H - top - 18), L = W * .54, mid = L * .5, F = [[.5, .5, 'Skin and fat'], [1.2, .4, ''], [v.d, 1, 'Front wall'], [v.d + .65, .9, 'Back wall']], span = echoTime(max), us = still ? span * .64 : Math.min(span, ((t % 5.4) / 4.4) * span), z = us / echoTime(1);
      const bg = g.createLinearGradient(0, top, 0, H); bg.addColorStop(0, '#4a2f2c'); bg.addColorStop(1, '#2b1b1c'); g.fillStyle = bg; g.fillRect(0, top, L, H - top); g.fillStyle = '#7d5a43'; g.fillRect(0, top, L, Y(.5) - top); g.fillStyle = '#8a1a29'; g.fillRect(0, Y(v.d), L, Y(v.d + .65) - Y(v.d));
      for (let i = 0; i < 9; i++) cell(g, Math.min(L - 5, (hash(i, 1) * L + (still ? 0 : t * 26)) % L), Y(v.d + .15 + hash(i, 2) * .35), 4);
      for (const [q, s] of F) line(g, 0, Y(q), L, Y(q), `rgba(255,226,200,${.35 + s * .5})`, 2.5);
      g.fillStyle = INK; g.beginPath(); g.roundRect(mid - 42, 4, 84, top - 6, [9, 9, 3, 3]); g.fill(); text(g, 'Probe', mid, 22, '#10191b', 'center', 700);
      const arc = (z, up, c, w, a) => { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = w; for (const k of [0, 5]) { g.beginPath(); up ? g.arc(mid, Y(z) + 62 + k, 70, -Math.PI * .5 - .5, -Math.PI * .5 + .5) : g.arc(mid, Y(z) - 62 - k, 70, Math.PI * .5 - .5, Math.PI * .5 + .5); g.stroke(); } g.globalAlpha = 1; };
      g.save(); g.beginPath(); g.rect(0, top, L, H - top); g.clip(); const down = 2 * z; if (down < max + .5) arc(down, false, '#fff', 3.5, 1 - down / max * .5); for (const [q, s] of F) { const back = 2 * q - down; if (down > q && back > -.2) arc(back, true, WARM, 1.5 + s * 1.8, .35 + s * .6); } g.restore();
      const gx = L + 26, gw = W - gx - 12; text(g, 'Echo strength', gx, 14, DIM); text(g, `${Math.round(us)} µs`, W - 10, 34, TEAL, 'right', 700, 17); line(g, gx, top, gx, H - 14, DIM);
      for (let k = 0; k <= 8; k += 2) { line(g, gx - 5, Y(k), gx, Y(k), DIM); if (k) text(g, k === 8 ? '8 cm' : k, gx - 8, Y(k), DIM, 'right', 500, 13); }
      for (const [q, s, n] of F) if (z >= q) { line(g, gx, Y(q), gx + gw * s * .3, Y(q), WARM, 5); if (n) text(g, n, gx + gw * s * .3 + 8, Y(q), INK, 'left', 600, 14); }
      line(g, gx, Y(Math.min(z, max)), gx + gw, Y(Math.min(z, max)), TEAL, 1.5, [4, 4]);
    },
    say: v => `The front wall is ${v.d} cm deep, so its echo is back after ${Math.round(echoTime(v.d))} millionths of a second. Depth = 1540 m/s × ${Math.round(echoTime(v.d))} µs ÷ 2 = ${v.d} cm.`,
    facts: [['Time gives depth', 'Sound moves through soft tissue at about 1540 m/s. An echo from each extra centimeter takes 13 µs longer to come back. The machine measures the time and works out the depth. It is divided by 2 because the sound goes down and back.'], ['Strength gives brightness', 'A strong echo becomes a bright dot and a weak one a dim dot. Many lines side by side make the gray picture.'], ['Why gel?', 'Air reflects nearly all of the sound. Gel removes the air between the probe and the skin.']],
    q: ['An echo comes back after 65 µs. How deep is the structure?', ['About 5 cm', 'About 10 cm', 'About 2.5 cm'], 'It takes 13 µs for each centimeter, there and back. 65 ÷ 13 = 5 cm.'] },

  { id: 'gray', name: 'Gray picture', title: 'High pitch for detail, low pitch for depth', v: { m: 9, d: 2.5 }, in: [['m', 'Frequency of the probe', 2, 15, 1, ' MHz'], ['d', 'Depth of the artery', 1, 5, .5, ' cm']], h: 280,
    lead: 'Move the frequency and watch two things: how fine the picture is, and how deep it reaches. You cannot have the most of both.',
    alt: 'A simulated gray ultrasound picture of an artery cut lengthwise, with a calcified plaque and the dark shadow behind it.',
    draw(g, W, H, t, v) {
      const wide = 6 * W / H, key = [v.m, v.d, W, H].join(); if (this.key !== key) { this.key = key; const w = Math.round(W / 2), h = Math.round(H / 2), c = this.off ||= document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(new ImageData(gray(v.m, v.d, w, h, wide, 6), w, h), 0, 0); }
      g.imageSmoothingEnabled = true; g.drawImage(this.off, 0, 0, W, H); for (let k = 1; k < 6; k++) { line(g, W - 9, k / 6 * H, W, k / 6 * H, DIM); text(g, `${k} cm`, W - 13, k / 6 * H, DIM, 'right', 500, 13); }
      const y = v.d / 6 * H, tag = (s, x, Y, a = 'center') => { g.font = '600 14px Figtree, system-ui, sans-serif'; const w = g.measureText(s).width + 12; g.fillStyle = '#05070acc'; g.fillRect(a === 'center' ? x - w / 2 : x - 6, Y - 11, w, 22); text(g, s, x, Y, WARM, a, 600, 14); };
      if (loss(v.m, v.d) < 46) { tag('Blood', W * .2, y); tag('Calcium', W * .62, y - 6); if (y + 78 < H) tag('Shadow', W * .62, Math.min(H - 16, y + 74)); } else tag('Too deep for this frequency', W * .45, y);
    },
    say: v => { const l = loss(v.m, v.d); return `At ${v.m} MHz, an echo from ${v.d} cm comes back about ${Math.round(l)} dB weaker. ${l > 45 ? 'Too little is left, and the artery sinks into noise. Use a lower frequency.' : v.m < 5 ? 'Plenty gets back, but the picture is coarse.' : l > 32 ? 'The artery is close to the limit of what this frequency can reach.' : 'This is a good match of detail and depth.'}`; },
    facts: [['Bright, gray and black', 'Artery walls and calcium send back strong echoes, so they are bright. Blood sends back very little, so it looks black. Calcium stops the sound, which leaves a dark shadow behind it.'], ['Neck', 'The carotid is only a few centimeters deep. A high-frequency probe shows the wall and the plaque in detail.'], ['Head', 'Bone weakens high frequencies most. A probe of about 2 MHz gets through the thin bone of the temple. In 10 to 20% of people even that fails. Many transcranial machines show no picture at all, only the Doppler signal.']],
    q: ['Why does transcranial Doppler use about 2 MHz instead of 10 MHz?', ['Low frequency gets through bone', 'Low frequency gives a finer picture', 'Low frequency travels faster in tissue'], 'Lower frequencies lose less strength on the way, so enough comes back through the skull. The price is less detail. The speed of sound is about the same for both.'] },

  { id: 'shift', name: 'Doppler shift', title: 'Moving blood changes the pitch', v: { s: 80, m: 2 }, in: [['s', 'Speed of the blood', -150, 150, 10, ' cm/s'], ['m', 'Frequency of the probe', 2, 6, 1, ' MHz']], h: 270,
    lead: 'A siren sounds higher as it comes toward you and lower as it leaves. Blood cells do the same to the echo. The change in pitch is the Doppler shift, and it is what the machine measures.',
    alt: 'Sound waves travel from the probe to moving blood cells and come back closer together when blood moves toward the probe, and further apart when it moves away.',
    draw(g, W, H, t, v, still) {
      const px = 58, ax = W * .5, top = H * .12, bot = H * .66, mid = (top + bot) / 2, s = v.s / 150, c = v.s > 0 ? RED : v.s < 0 ? BLUE : INK, T = still ? 3 : t;
      g.fillStyle = '#d99a8c'; g.fillRect(ax, top - 9, W, bot - top + 18); g.fillStyle = '#8a1a29'; g.fillRect(ax, top, W, bot - top); const n = 15, L = W - ax + 24; for (let i = 0; i < n; i++) { const x = ((i * L / n * 1.7 - T * v.s * .55) % L + L) % L; g.save(); g.beginPath(); g.rect(ax, top, W, bot - top); g.clip(); cell(g, ax - 12 + x, top + 12 + (i * 37 % 100) / 100 * (bot - top - 24), 6); g.restore(); }
      g.fillStyle = INK; g.beginPath(); g.roundRect(4, top + 4, px - 14, bot - top - 8, [9, 3, 3, 9]); g.fill(); g.save(); g.translate(px - 32, mid); g.rotate(-Math.PI / 2); text(g, 'Probe', 0, 0, '#10191b', 'center', 700); g.restore();
      const gap = 20, back = gap * (1 - .5 * s), sp = 55, waves = (y, d, col, dir) => { g.strokeStyle = col; g.lineWidth = 3; const o = ((T * sp / gap) % 1) * d; for (let x = dir > 0 ? o : d - o; x < ax - px + 14; x += d) { g.beginPath(); g.arc(px + x + (dir > 0 ? -34 : 34), y, 40, dir > 0 ? -.42 : Math.PI - .42, dir > 0 ? .42 : Math.PI + .42); g.stroke(); } };
      g.save(); g.beginPath(); g.rect(px - 6, 0, ax - px + 26, H); g.clip(); waves(mid - (bot - top) * .23, gap, '#fff', 1); waves(mid + (bot - top) * .23, back, c, -1); g.restore();
      text(g, 'Sent', (px + ax) / 2, top - 2, INK, 'center', 600, 14); text(g, 'Echo', (px + ax) / 2, bot + 6, c, 'center', 600, 14);
      const f = shift(v.m, v.s), y = H * .84, big = W < 420 ? 15 : 17; text(g, `Sent ${comma(v.m * 1e6)} Hz`, 8, y - 6, DIM, 'left', 500, big); text(g, `Echo ${comma(v.m * 1e6 + f)} Hz`, 8, y + 18, c, 'left', 600, big); text(g, `Shift ${f > 0 ? '+' : f < 0 ? '−' : ''}${comma(f)} Hz`, W - 8, y + 6, c, 'right', 700, big + 4);
      if (v.s) arrow(g, W - 14 - (v.s > 0 ? 0 : 70), top + (bot - top) / 2, W - 14 - (v.s > 0 ? 70 : 0), top + (bot - top) / 2, '#fff', 5);
    },
    ear: v => { const s = v.s * v.m / 2; return { get: () => s ? { hr: 60, wall: 5, flows: [{ f: { psv: Math.abs(s), edv: Math.abs(s) * .97, dir: Math.sign(s) }, w: 1, turb: .02, fill: .06 }] } : { flows: [] }, lo: -520, hi: 520 }; },
    say: v => v.s === 0 ? 'The blood is still. The echo has the same pitch as the sound that was sent, so there is no shift and nothing to hear.' : `Blood moves ${v.s > 0 ? 'toward' : 'away from'} the probe at ${Math.abs(v.s)} cm/s. The echo is ${comma(shift(v.m, v.s))} Hz ${v.s > 0 ? 'higher' : 'lower'} than the sound that was sent.`,
    facts: [['The formula', 'Shift = 2 × sent frequency × speed of blood × cos(angle) ÷ speed of sound. Faster blood gives a bigger shift. The machine turns it around to find the speed.'], ['You can hear it', 'The shift is a few hundred to a few thousand Hz, which the ear can pick up. The “whoosh” from the machine is the shift itself. A higher pitch means faster blood.'], ['Red is not “artery”', 'On a color picture, red and blue show direction, not oxygen. Most machines start with red for flow toward the probe and blue for flow away, but the operator can swap them. Check the color bar.']],
    small: 'The gaps between the waves are drawn with a far bigger change than the real one, which is about 1 part in 1000.',
    q: ['Color Doppler shows blue in the vertebral artery. What does that tell you?', ['The direction of flow, by the color bar', 'The vessel is a vein, not an artery', 'The blood in it is low in oxygen'], 'Color only shows direction relative to the probe. Look at the color bar and the position of the probe, then at the shape of the wave.'] },

  { id: 'angle', name: 'Angle', title: 'The probe only feels the part of the flow that comes at it', v: { a: 60, b: 60 }, in: [['a', 'Real angle between beam and artery', 0, 90, 5, '°'], ['b', 'Angle set on the machine', 0, 75, 5, '°']], h: 230, trace: 150,
    lead: 'The blood here always peaks at 100 cm/s. Change the angle of the beam, then tell the machine a different angle, and see what speed it reports.',
    alt: 'A beam meets an artery at an angle. An arrow shows the part of the flow that points along the beam.',
    draw(g, W, H, t, v, still) {
      const cy = H * .76, r = 24, cx = W * .36, A = v.a * Math.PI / 180, L = Math.min(W * .5, H * .62), c = Math.cos(A), s = Math.sin(A), X = cx + c * L, Y = cy - s * L;
      g.fillStyle = '#d99a8c'; g.fillRect(0, cy - r - 7, W, 2 * r + 14); g.fillStyle = '#8a1a29'; g.fillRect(0, cy - r, W, 2 * r); for (let i = 0; i < 26; i++) cell(g, ((hash(i, 3) * W + (still ? 0 : t * 60 * (.5 + at({ psv: 1, edv: .35 }, t, 60)))) % (W + 20)) - 10, cy - r + 7 + hash(i, 4) * 34, 5, '#d9474f');
      const wash = v.b !== v.a; line(g, cx, cy, X, Y, '#ffe27a', 3); g.save(); g.translate(X, Y); g.rotate(-A + Math.PI / 2); g.fillStyle = INK; g.beginPath(); g.roundRect(-22, -28, 44, 30, [7, 7, 2, 2]); g.fill(); g.restore();
      arrow(g, cx, cy, cx + 128, cy, '#fff', 5); if (c > .03) { const n = 128 * c; arrow(g, cx, cy, cx + n * c, cy - n * s, GREEN, 6); line(g, cx + 128, cy, cx + n * c, cy - n * s, DIM, 1.5, [4, 4]); }
      g.strokeStyle = '#ffe27a'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 40, -A, 0); g.stroke(); text(g, 'Flow', cx + 66, cy + 15, '#fff', 'center', 700); const tx = v.a > 45 ? 10 : 10; text(g, 'Part along the beam', tx, 16, GREEN, 'left', 600); text(g, `cos ${v.a}° = ${c.toFixed(2)}`, tx, 38, GREEN, 'left', 600);
      if (wash) text(g, `Set: ${v.b}°, real: ${v.a}°`, tx, 60, WARM, 'left', 600);
    },
    wave: v => { const p = shown(100, v.a, v.b), dead = v.a > 87; return { hr: 66, f: dead ? { psv: 0, edv: 0 } : { psv: p, edv: p * .35 }, fill: .08, hi: room(Math.max(60, p * 1.15)) }; },
    say: v => { const p = shown(100, v.a, v.b), e = Math.round(p - 100); return v.a > 87 ? 'At 90° nothing moves toward or away from the probe. There is no shift, so an open artery can look blocked. Tilt the beam.' : `The machine reports a peak of ${Math.round(p)} cm/s. The real peak is 100. ${Math.abs(e) < 2 ? 'The angle is set correctly, so the number is right.' : e > 0 ? `That is ${e}% too high, because the angle set is larger than the real one.` : `That is ${-e}% too low, because the angle set is smaller than the real one.`}${v.a > 60 ? ' Above 60°, a small mistake in the angle makes a large mistake in the speed.' : ''}`; },
    facts: [['Neck', 'You can see the artery, so you line up the angle marker with it. Keep the angle at 60° or less.'], ['Head', 'Most machines show no picture, so they assume an angle of 0°. If the real angle is larger, the speed reads too low, never too high.'], ['Why 60° is the limit', 'If the real angle is 60° and you set 65°, the speed reads 18% too high. At 30°, the same 5° mistake costs 6%.']],
    q: ['The real angle is 45°, but the machine is set to 60°. The peak will read:', ['Too high', 'Too low', 'Correct'], 'cos 45° ÷ cos 60° = 0.71 ÷ 0.50 = 1.41. The machine divides by too small a number, so a normal artery can look narrowed.'] },

  { id: 'wave', name: 'Blood to wave', title: 'How moving cells become a wave', v: { p: 12, k: 'smooth' }, in: [['p', 'Place in the heartbeat', 0, 100, 1, '%']], pick: ['k', [['smooth', 'Smooth flow'], ['rough', 'Disturbed flow']]], h: 200, trace: 180, clock: true,
    lead: 'At every instant the machine sorts the cells in its sample by speed. That gives one thin column. Put the columns side by side and you have the wave. Stop the picture and drag through one beat.',
    alt: 'Blood cells in an artery on the left. On the right, a column shows how many cells move at each speed at this moment.',
    draw(g, W, H, t, v, still) {
      const S = this.wave(v).s, tt = 40 + v.p / 100, now = moment(S, tt), ve = now.flows[0].v, L = W * .62, top = H * .16, bot = H * .84, dt = still ? 0 : Math.min(.05, Math.max(0, t - (this.last ?? t))); this.last = t; this.cells ||= Array.from({ length: 70 }, (_, i) => ({ x: Math.random(), y: Math.random() * 2 - 1, r: Math.random() }));
      g.fillStyle = '#d99a8c'; g.fillRect(0, top - 9, L, bot - top + 18); g.fillStyle = '#8a1a29'; g.fillRect(0, top, L, bot - top); line(g, L * .38, top + 4, L * .38, bot - 4, '#ffe27a', 2.5); line(g, L * .72, top + 4, L * .72, bot - 4, '#ffe27a', 2.5); text(g, 'Sample', L * .55, top - 20 < 10 ? 12 : top - 20, '#ffe27a', 'center', 600, 14);
      const rough = v.k === 'rough'; for (const c of this.cells) { const u = rough ? -.25 + 1.25 * c.r : (1 - Math.abs(c.y) ** 7) * (.93 + .07 * c.r), sp = ve * u; if (!this.stop) { c.x += sp * dt * .0035; if (rough) c.y = Math.max(-1, Math.min(1, c.y + Math.sin(t * 7 + c.r * 60) * dt * 1.4)); } if (c.x > 1) { c.x -= 1; c.y = Math.random() * 2 - 1; } if (c.x < 0) c.x += 1; const y = (top + bot) / 2 + c.y * ((bot - top) / 2 - 8), k = Math.max(0, Math.min(1, Math.abs(sp) / 100)); cell(g, 5 + c.x * (L - 10), y, 5, `hsl(${355 + k * 45} 95% ${48 + k * 28}%)`); }
      const x0 = L + 46, w = W - x0 - 10, hi = 125, lo = -35, Y = q => 8 + (hi - q) / (hi - lo) * (H - 16); for (let q = lo; q < hi; q += 2.5) { const p = Math.min(1, power(S, q + 1.25, tt, now) * (v.k === 'rough' ? .6 : .95)); g.fillStyle = `rgb(${40 + 215 * p},${44 + 205 * p},${48 + 175 * p})`; if (p > .02) g.fillRect(x0, Y(q + 2.5), Math.max(2, w * p), Y(q) - Y(q + 2.5) + .5); } line(g, x0, 6, x0, H - 6, DIM); for (const q of [0, 50, 100]) { text(g, q, x0 - 6, Y(q), DIM, 'right', 500, 13); } text(g, 'How many cells', W - 8, H - 12, DIM, 'right', 500, 13);
    },
    wave: v => { const r = v.k === 'rough', f = { psv: 95, edv: 36 }, s = { hr: 60, flows: [{ f, w: 1, turb: r ? .65 : .05, fill: r ? .7 : .06 }] }; return { hr: 60, f, s, hi: 125, lo: -35, secs: 1.5 }; },
    say: v => { const e = at({ psv: 95, edv: 36 }, v.p / 100, 60), when = v.p < 11 ? 'Systole begins and every cell speeds up.' : v.p < 20 ? 'This is the systolic peak.' : v.p < 41 ? 'The heart is finishing its beat and the cells slow down.' : v.p < 85 ? 'Diastole. The stretched arteries keep pushing blood on.' : 'End of diastole, the slowest moment.'; return `${when} The fastest cells move at ${Math.round(e)} cm/s, which is the outer edge of the wave.${v.k === 'rough' ? ' Many cells are slower, and some go backward, so the column fills in.' : ' Most cells move at nearly that speed, so the column is bright at the top and dark below.'}`; },
    facts: [['Across', 'Time. One hump is one heartbeat.'], ['Up and down', 'Speed, in cm/s. The distance from the baseline is how fast, and the side of the baseline is which way.'], ['Brightness', 'How many cells move at that speed at that moment. It is not how fast they go, and not how much blood flows in total.']],
    q: ['On the wave, a spot is very bright. What does that mean?', ['Many cells move at that speed', 'The cells there move very fast', 'The artery is narrow at that spot'], 'Height is speed. Brightness is the number of cells at that speed.'] },

  { id: 'parts', name: 'Parts of a wave', title: 'What each part of the wave tells you', v: { p: 100, e: 40, x: 'peak' }, pick: ['x', PARTS.map(p => [p[0], p[1]])], in: [['p', 'Systolic peak', 40, 250, 5, ' cm/s'], ['e', 'End diastolic', 0, 120, 5, ' cm/s']], trace: 290,
    lead: 'Press a part to see where it is and what it means. Then move the two speeds and watch the mean and the pulsatility index.',
    wave: v => { const e = Math.min(v.e, v.p * .8), f = { psv: v.p, edv: e }, hi = room(v.p * 1.22); return { hr: 60, f, fill: .06, hi, lo: -hi * .17, secs: 2.3, over: (g, T) => mark(g, T, f, v.x) }; }, clock: true,
    say: v => PARTS.find(p => p[0] === v.x).slice(1).join('. '),
    read: v => { const e = Math.min(v.e, v.p * .8), m = measure({ psv: v.p, edv: e }, 60); return [['Mean', `(${v.p} + 2 × ${num(e)}) ÷ 3 = ${num((v.p + 2 * e) / 3)} cm/s`], ['Pulsatility index', `(${v.p} − ${num(e)}) ÷ ${num(m.mean)} = ${((v.p - e) / m.mean).toFixed(1)}`]]; },
    facts: [['Pulsatility index', '(Peak − end diastolic) ÷ mean. It says how spiky the wave is. Usual values in brain arteries are 0.6 to 1.1. It rises when diastolic flow falls. It has many causes and does not give the pressure in the head.'], ['Not changed by the angle', 'A wrong angle multiplies every speed by the same number, so it cancels out in the index and in the shape.'], ['The short formula', 'The mean is about (peak + 2 × end diastolic) ÷ 3, because diastole lasts longer than systole. It fits ordinary waves only.']],
    q: ['The peak stays the same and end diastolic speed falls. The pulsatility index will:', ['Rise', 'Fall', 'Stay the same'], 'The top of the fraction gets bigger and the mean gets smaller. Less diastolic flow points to more resistance downstream.'] },

  { id: 'shapes', name: 'Shapes', title: 'Read the shape first, then the number', v: { x: 'low' }, pick: ['x', SHAPES.map(s => [s.id, s.n])], tube: true, h: 140, trace: 200,
    lead: 'The shape tells you where the problem is: here, upstream or downstream. Press each one, look and listen.',
    alt: 'An artery cut lengthwise with moving blood cells, matching the wave below.',
    wave: v => { const s = SHAPES.find(x => x.id === v.x), m = measure(s.f, 66), hi = room(Math.max(60, m.max * 1.15)); return { hr: 66, f: s.f, fill: s.fill, turb: s.turb, hi, lo: m.min < -3 ? -room(Math.max(40, -m.min * 1.4)) : -hi * .2, wall: s.f.psv < 50 ? 2 : 5 }; },
    say: v => SHAPES.find(x => x.id === v.x).see,
    facts: v => { const s = SHAPES.find(x => x.id === v.x); return [['Why it looks like this', s.why], ['A way to remember it', 'Diastolic flow tells you about what is ahead. The upstroke tells you about what is behind. The peak speed tells you about this spot.']]; },
    go: v => { const s = SHAPES.find(x => x.id === v.x); return [`See it in: ${s.go}`, s.dx]; },
    q: ['One MCA has a slow rise and a low, rounded peak. The other MCA is normal. Where do you look?', ['Upstream, such as the carotid on that side', 'Downstream, in the small arteries', 'In the heart, at the aortic valve'], 'A slow rise means the push was lost before the blood got here. On one side only, that points to a narrowing upstream on that side, often in the carotid. The aortic valve would slow the rise on both sides.'] },

  { id: 'knobs', name: 'Settings', title: 'A good wave can look bad when the settings are wrong', v: { m: 130, b: 40, g: 0, w: 5 }, in: [['m', 'Scale, total range', 100, 500, 10, ' cm/s'], ['b', 'Part of the screen below the baseline', 10, 90, 5, '%'], ['g', 'Gain', -12, 16, 2, ' dB'], ['w', 'Wall filter', 0, 70, 5, ' cm/s']], trace: 250, set: [['Good', { m: 220, b: 20, g: 0, w: 5 }], ['Wrapped', { m: 130, b: 40, g: 0, w: 5 }], ['Too bright', { m: 220, b: 20, g: 14, w: 5 }], ['Too dark', { m: 220, b: 20, g: -10, w: 5 }], ['Filter too high', { m: 220, b: 20, g: 0, w: 65 }]],
    lead: 'The blood never changes here. It peaks at 150 cm/s and ends diastole at 55. Only the settings change. Fix this one first, then try the other faults.',
    wave: v => ({ hr: 70, f: { psv: 150, edv: 55 }, fill: .08, lo: -v.m * v.b / 100, hi: v.m * (1 - v.b / 100), gain: v.g, wall: v.w }),
    say: v => { const hi = v.m * (1 - v.b / 100); return hi < 156 ? `The top of the scale is ${Math.round(hi)} cm/s and the peak is 150, so the tip is cut off and comes up from the bottom. This is aliasing, and the peak cannot be read. ${v.m * .9 >= 160 ? 'Move the baseline down.' : 'Make the scale larger, or move the baseline down.'}` : v.w > 50 ? 'The filter removes every speed under its limit. Diastolic flow is hidden, and the wave looks like high resistance. Turn the filter down.' : v.g > 7 ? 'Too much gain. Noise fills the screen, the edge looks thick and the peak reads too high.' : v.g < -5 ? 'Too little gain. The faint outer edge is lost, so the peak reads too low.' : v.m > 380 ? 'Nothing is wrong, but the wave is small and hard to measure. Bring the scale down.' : 'A good picture. The whole wave fits, it is large enough to measure, and the background is dark.'; },
    facts: [['Why it wraps', 'The machine takes one look with each pulse. It can only follow a shift up to half of its pulse rate. Anything faster is shown as if it went the other way, like a wheel that seems to turn backward in a film.'], ['Depth lowers the limit', `The next pulse has to wait for the last echo. At 2 MHz, the fastest speed it can follow is about ${Math.round(topSpeed(2, 5) / 10) * 10} cm/s at 5 cm, and half of that at 10 cm.`], ['Wrapped or truly backward?', 'A wrapped wave is cut off at the top and the missing tip appears at the far edge of the screen. Real backward flow starts at the baseline. When in doubt, make the scale larger.']],
    q: ['The systolic tip is missing at the top and shows at the bottom of the screen. What do you do first?', ['Make the scale larger', 'Turn the gain up', 'Raise the wall filter'], 'This is aliasing. A larger scale or a lower baseline makes room for the peak. Gain and filter do not change the limit.'] }
];
/* Marks one part of the wave on the trace in lesson 6. */
function mark(g, T, f, part) {
  const { pw, sh, hi, lo, secs } = T, y = v => (hi - v) / (hi - lo) * sh, x = b => b / secs * pw, m = measure(f, 60), box = (s, X, Y, a = 'left') => { g.font = '700 16px Figtree, system-ui, sans-serif'; const w = g.measureText(s).width + 14, l = Math.max(2, Math.min(pw - w - 2, a === 'left' ? X : a === 'right' ? X - w : X - w / 2)), Z = Math.max(14, Math.min(sh - 14, Y)); g.fillStyle = '#05070ae6'; g.fillRect(l, Z - 13, w, 26); text(g, s, l + 7, Z, GREEN, 'left', 700, 16); }, dot = (X, V) => { g.strokeStyle = GREEN; g.lineWidth = 3; g.beginPath(); g.arc(X, y(V), 9, 0, 7); g.stroke(); };
  if (part === 'base') { line(g, 0, y(0), pw, y(0), GREEN, 3); box('Baseline, speed 0', x(.5), y(0) + (sh - y(0)) / 2 + 2); }
  if (part === 'rise') { const a = [x(1), y(f.edv)], b = [x(1.095), y(f.psv)]; line(g, ...a, ...b, GREEN, 5); box('Upstroke', a[0] - 10, (a[1] + b[1]) / 2, 'right'); }
  if (part === 'peak') { line(g, 0, y(f.psv), pw, y(f.psv), GREEN, 1.5, [6, 5]); dot(x(1.1), f.psv); box(`Peak ${num(f.psv)}`, x(1.1) + 16, y(f.psv) - 17); }
  if (part === 'notch') { const v = at(f, .36, 60); dot(x(1.36), v); box('Notch', x(1.36) + 14, y(v) - 24); }
  if (part === 'dia') { line(g, 0, y(f.edv), pw, y(f.edv), GREEN, 1.5, [6, 5]); dot(x(1.985), f.edv); box(`End diastolic ${num(f.edv)}`, x(1.96), y(f.edv) - 28, 'right'); }
  if (part === 'win') { g.fillStyle = '#7dff9a3d'; g.beginPath(); g.moveTo(x(1.05), y(0)); for (let b = 1.05; b < 1.97; b += .02) g.lineTo(x(b), y(at(f, b, 60) * .62)); g.lineTo(x(1.97), y(0)); g.fill(); box('Window', x(1.5), (y(0) + y(f.edv * .6)) / 2, 'center'); }
  if (part === 'mean') { line(g, 0, y(m.mean), pw, y(m.mean), GREEN, 3); box(`Mean ${num(m.mean)}`, x(1.62), y(m.mean) - 18, 'center'); }
}
export { LESSONS };

/* ---------- the page ---------- */
export class Basics {
  constructor(sound, open) {
    Object.assign(this, { sound, open, i: 0, stop: false, t: 40, val: LESSONS.map(l => ({ ...l.v })), ans: {} });
    this.order = LESSONS.map(l => l.q[1].map((_, i) => i).sort(() => Math.random() - .5));
    put($('blist'), LESSONS.map((l, i) => btn(l.name, () => this.show(i))));
  }
  show(i, focus) {
    this.i = i; this.stop = false; const L = this.L = LESSONS[i], v = this.v = this.val[i]; L.stop = false; if (this.sound.on) this.sound.stop(); [...$('blist').children].forEach((b, k) => press(b, k === i));
    put($('bhead'), el('h2', { textContent: L.title, tabIndex: -1 }), el('p', { className: 'wide big', textContent: L.lead }));
    this.pic = L.draw || L.tube ? el('canvas', { className: 'bpic', role: 'img', 'aria-label': L.alt }) : null; if (this.pic) this.pic.style.height = L.h + 'px';
    this.tc = L.trace ? el('canvas', { className: 'bpic', role: 'img', 'aria-label': `Simulated Doppler wave. ${L.title}` }) : null; if (this.tc) this.tc.style.height = L.trace + 'px';
    const hear = L.ear || L.trace; this.hear = hear ? btn('Listen', () => { this.sound.on ? this.sound.stop() : this.sound.start(); press(this.hear, this.sound.on); }) : null; if (this.hear) press(this.hear, false);
    this.halt = i === 1 ? null : btn('Pause', () => this.hold(!this.stop));
    put($('bpics'), this.pic, this.tc, el('div', { className: 'keys' }, this.halt, this.hear));
    this.outs = {}; put($('bin'), L.set ? el('div', { className: 'chips' }, L.set.map(([n, o]) => btn(n, () => { Object.assign(v, o); for (const k in o) this.outs[k][0].value = o[k]; this.update(); }))) : null,
      L.pick ? this.chips = el('div', { className: 'chips' }, L.pick[1].map(([k, n]) => btn(n, () => { v[L.pick[0]] = k; this.update(); }, '', { value: k }))) : null,
      (L.in || []).map(([k, n, a, b, s, u]) => { const o = el('output'), r = el('input', { type: 'range', min: a, max: b, step: s, id: `b-${L.id}-${k}`, oninput: () => { v[k] = +r.value; if (L.id === 'wave') this.hold(true); this.update(); } }); r.value = v[k]; this.outs[k] = [r, o, u]; return el('label', { className: 'sl' }, el('span', {}, n, ' ', o), r); }));
    this.T = this.tc ? new Trace(this.tc, () => this.smp, { h: 220 }) : null; this.tube = L.tube ? new Tube(this.pic, {}) : null; this.quiz(); this.update(); if (focus) { $('bhead').firstChild.focus({ preventScroll: true }); $('p-basics').scrollIntoView({ block: 'start' }); }
  }
  hold(on) { this.stop = this.L.stop = on; if (this.halt) this.halt.textContent = on ? 'Play' : 'Pause'; }
  /* sliders or choices changed */
  update() {
    const { L, v } = this; for (const k in this.outs) { const [r, o, u] = this.outs[k]; o.textContent = `${v[k] < 0 ? '−' : ''}${Math.abs(v[k])}${u}`; r.setAttribute('aria-valuetext', o.textContent); } if (L.pick) for (const b of this.chips.children) press(b, b.value === v[L.pick[0]]);
    const s = L.say(v); if ($('bsay').textContent !== s) $('bsay').textContent = s; put($('bread'), (L.read?.(v) || []).map(([a, b]) => el('div', {}, el('dt', { textContent: a }), el('dd', { textContent: b }))));
    const f = typeof L.facts === 'function' ? L.facts(v) : L.facts, go = L.go?.(v); put($('bfacts'), f.map(([a, b]) => el('div', {}, el('dt', { textContent: a }), el('dd', { textContent: b })))); put($('bmore'), L.small ? el('p', { className: 'small', textContent: L.small }) : null, go ? el('div', { className: 'btns' }, btn(go[0], () => this.open(go[1]))) : null);
    if (this.T) {
      const w = this.w = L.wave(v), T = this.T; this.smp = w.s || { hr: w.hr, wall: w.wall, flows: w.f.psv ? [{ f: w.f, w: 1, turb: w.turb ?? .05, fill: w.fill }] : [] };
      Object.assign(T, { hi: w.hi, lo: w.lo ?? -w.hi * .2, gain: w.gain || 0 }); if (w.secs) T.secs = w.secs; const key = L.id === 'parts' ? [w.f.psv, w.f.edv].join() : L.id === 'wave' ? v.k : null;
      T.over = (g, q) => { w.over?.(g, q); if (L.clock) { const p = L.id === 'wave' ? v.p / 100 : (this.t % 2.3) / w.secs; if (L.id === 'wave' || this.sound.on) { const x = (L.id === 'wave' ? p / w.secs : p) * q.pw; line(g, x, 0, x, q.sh, '#ffe27a', 2); } } };
      if (this.tc.clientWidth) { if (L.clock) { if (this.key !== L.id + key || T.x < T.pw) { T.t = 40 + w.secs; T.fill(); } else T.draw(); this.key = L.id + key; } else { T.t = this.t; T.fill(); } }
    }
    if (this.tube) { const s = SHAPES.find(x => x.id === v.x), f = s.f; this.tube.o = { ...s.tube, flow: s.jet ? x => { const k = dip(x, .32, .62, .14); return { psv: 60 + 270 * k, edv: 22 + 103 * k }; } : () => f }; }
    this.paint();
  }
  paint() {
    if (!this.pic || this.tube || !this.pic.clientWidth) return; const c = this.pic, d = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight; if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); }
    const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = '#05070a'; g.fillRect(0, 0, W, H); this.L.draw(g, W, H, this.t, this.v, this.still);
  }
  quiz() {
    const L = this.L, i = this.i, [t, o, why] = L.q, a = this.ans[i], next = LESSONS[i + 1];
    put($('bquiz'), el('h3', { textContent: 'Check yourself' }), el('p', { textContent: t }), a == null ? el('div', { className: 'opts' }, this.order[i].map(k => btn(o[k], () => { this.ans[i] = k; this.quiz(); $('bquiz').querySelector('.fb').focus({ preventScroll: true }); }))) : el('div', { className: 'fb ' + (a === 0 ? 'ok' : 'no'), tabIndex: -1 }, el('b', { textContent: a === 0 ? `Right. ${o[0]}` : `You chose: ${o[a]}` }), a === 0 ? null : el('p', { className: 'key', textContent: `Best answer: ${o[0]}` }), el('p', { textContent: why })), el('div', { className: 'btns' }, next ? btn(`Next: ${next.name}`, () => this.show(i + 1, true), 'go') : btn('See the waves by diagnosis', () => this.open('normal'), 'go')));
  }
  tick(t, still) {
    this.still = still; const { L, v, T } = this; if (!L) return; const dt = Math.min(.1, Math.max(0, t - (this.was ?? t))); this.was = t; if (this.stop && !this.sound.on) { if (T && T.size()) T.fill(); return; }
    if (!this.stop) { this.t += dt; if (!still) {
      if (L.id === 'wave') { v.p = (v.p + dt * 22) % 100; const r = this.outs.p; r[0].value = v.p; const n = Math.round(v.p); if (n !== this.n) { this.n = n; r[1].textContent = `${n}%`; r[0].setAttribute('aria-valuetext', `${n}%`); const s = L.say(v); if ($('bsay').textContent !== s) $('bsay').textContent = s; } }
      if (T) L.clock ? T.size() ? T.fill() : T.draw() : T.run(this.t);
      if (this.tube) this.tube.draw(this.t, this.w.hr); else if (L.id !== 'gray') this.paint();
    } else if (this.tube) this.tube.draw(40.12, this.w.hr); }
    if (this.sound.on) { const e = L.ear?.(v) || { get: () => this.smp, lo: T.lo, hi: T.hi }; this.sound.feed(t, L.id === 'wave' ? () => this.smp : e.get, e.lo, e.hi); }
  }
  resize() { this.update(); }
}
