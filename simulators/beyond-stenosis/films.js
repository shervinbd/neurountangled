/* Short animations for the lessons and the real cases. Each film turns a moment t, from 0 to 1, into a state of the model in model.js.
   side lists the drawn tests beside the 3D artery. say holds the captions with the moment each one starts. read gives the numbers under the film. */
import { PLAQUE, PRESETS, Y0, flow, narrowing, thickness } from './model.js?v=20261227refs3';
const go = (t, a, b) => { const v = Math.max(0, Math.min(1, (t - a) / (b - a))); return v * v * (3 - 2 * v); };
const size = s => [['Narrowing', `${narrowing(s)}%`], ['Plaque thickness', `${thickness(s).toFixed(1)} mm`]];
const web = PRESETS[6].s, float = PRESETS[7].s;
export const FILMS = {
  grow: { name: 'A plaque grows outward', dur: 11, side: ['angio', 'ct'], read: size,
    state: t => ({ ...PLAQUE, narrow: 0, fill: go(t, .06, .38), out: 3.5 * go(t, .38, .88), core: 2 * go(t, .3, .85) }),
    say: [[0, 'The bulb is healthy. It is wider than the artery above it.'], [.06, 'Plaque fills the extra width. The stenosis is still 0%.'], [.38, 'Now the outer wall moves out. The plaque gets thicker and the channel stays open.'], [.88, 'The plaque is over 5 mm thick and the stenosis is still 0%. The angiogram never showed a narrowing.']] },
  bleed: { name: 'Bleeding inside the plaque', dur: 11, side: ['angio', 'mri'], read: size,
    state: t => ({ ...PLAQUE, core: 1, cap: 1, vasa: go(t, .08, .42), bleed: t > .4, leak: go(t, .38, .85) }),
    say: [[0, 'This plaque has a small soft core. It narrows the artery by 30%.'], [.08, 'Small new vessels grow in from the outer wall.'], [.42, 'They leak, and blood collects in the core.'], [.85, 'The MRI is now bright. The angiogram looks the same as it did at the start.']] },
  tear: { name: 'The cap tears', dur: 12, side: ['ct', 'mri'], read: size, bit: t => t > .8 ? (t - .8) / .2 : null,
    state: t => ({ ...PLAQUE, core: 2, cap: t < .42 ? go(t, .06, .38) : 2, tear: go(t, .4, .52), clot: t > .53 ? 1 : 0, grow: .3 + .7 * go(t, .53, .74) }),
    say: [[0, 'A large soft core lies under a thick cap.'], [.06, 'The cap gets thinner.'], [.42, 'It tears, and blood touches the core.'], [.54, 'A clot forms on the tear.'], [.8, 'A piece breaks off and travels up toward the brain.']] },
  pit: { name: 'An ulcer forms', dur: 9, side: ['angio', 'ct'], read: size,
    state: t => ({ ...PLAQUE, core: 1, ulcer: t > .1, pit: .15 + .85 * go(t, .1, .55) }),
    say: [[0, 'The surface of this plaque is smooth.'], [.1, 'Part of the surface breaks down and leaves a pit.'], [.55, 'Dye fills the pit on both tests. The narrowing is still 30%.'], [.75, 'Some blood circles in the pit, where a clot can form.']] },
  web: { name: 'Dye behind a carotid web', dur: 10, dye: true, side: ['web', 'healthy'], state: () => web,
    say: [[0, 'Dye arrives in both arteries.'], [.3, 'Both are full. The shelf is a thin gap in the dye.'], [.5, 'The dye washes out of the healthy artery.'], [.72, 'It still sits behind the shelf, where blood turns slowly. Blood that lingers can clot.']] },
  float: { name: 'A clot in the stream', dur: 12, side: ['ct'], state: () => float, level: t => 6 + 26 * t, read: (s, t) => [['Height of the cross-section', `${Math.round(6 + 26 * t)} mm`]],
    say: [[0, 'The green line is where the cross-section is cut. Below the clot the channel is bright.'], [.24, 'Here the clot holds on to the wall.'], [.44, 'Higher up it hangs free. Dye runs all around it: the donut sign.'], [.84, 'Above the tip the channel is bright again.']] },
  clots: { name: 'Route 1: clots', dur: 12, brain: 'clots', side: [], state: () => PRESETS[3].s, bit: t => t < .9 ? t / .3 % 1 : null,
    say: [[0, 'A clot sits on a torn plaque. The narrowing is only 30%, so flow is normal in this model.'], [.12, 'Pieces break off and travel up with the blood.'], [.35, 'Each one blocks a small artery. The infarcts are scattered on the side of the plaque.']], read: s => [['Narrowing', `${narrowing(s)}%`], ['Pressure past it', `${flow(s).pressure} mmHg`]] },
  low: { name: 'Route 2: low flow', dur: 12, brain: 'low', side: [], state: t => ({ ...PLAQUE, narrow: Math.round(50 + 25 * go(t, .05, .45)), backup: false, bp: Math.round(95 - 30 * go(t, .6, .9)) }),
    say: [[0, 'The channel is 50% narrowed, and other arteries give little help. Flow is still normal.'], [.08, 'It narrows to 75%. The pressure past it falls, and the brain arteries widen to keep up.'], [.6, 'Now the blood pressure drops, and the brain arteries cannot widen further.'], [.8, 'Flow falls. The border zones, at the far ends of two territories, run short first.'], [.92, 'If the flow stays low, infarcts form there.']],
    read: s => { const f = flow(s); return [['Narrowing', `${s.narrow}%`], ['Blood pressure', `${s.bp} mmHg`], ['Pressure past it', `${f.pressure} mmHg`], ['Flow to the brain', `${f.brain}%`]]; } },
};
export const levelOf = f => f.level ? f.level(0) : Y0;

/* One slice of a real head CT, with the forehead at the top. The side of the plaque is on the left of the picture.
   The slice and the places of the added infarcts are made by build/brainct.py. scan(name) gives the loaded picture. */
const CTW = 468, CTH = 600, DARK = 66;
export function brainMap(kind, scan) {
  const clots = kind === 'clots', d = document.createElement('div'), c = document.createElement('canvas'), note = document.createElement('div'); let ct, add, last = '', now = [0, 0, 0, 0];
  d.className = 'brainmap'; c.width = CTW; c.height = CTH; c.setAttribute('role', 'img'); note.className = 'sides'; note.innerHTML = '<span>Side of the plaque</span><span>Other side</span>';
  c.setAttribute('aria-label', `CT slice of a brain. ${clots ? 'Small dark infarcts appear, scattered on the side of the plaque.' : 'The border zones on the side of the plaque turn orange as flow falls. Then dark infarcts appear in them.'}`); d.append(c, note);
  const g = c.getContext('2d', { willReadFrequently: true }), read = (im, x, w, h) => { g.clearRect(0, 0, CTW, CTH); g.drawImage(im, x, 0, w, h, 0, 0, CTW, CTH); return g.getImageData(0, 0, CTW, CTH).data; };
  /* m: how strong each added layer is. For clots: dark in showers 1 to 3, then the color of each new one. For low flow: border-zone color, dark infarcts. */
  function paint() {
    if (!ct) return; const key = now.map(v => v.toFixed(2)).join(); if (key === last) return; last = key;
    const p = g.createImageData(CTW, CTH), o = p.data, n = now, [r, u, b] = clots ? [201, 120, 235] : [255, 160, 60];
    for (let i = 0; i < o.length; i += 4) {
      const A = add[i] / 255, B = add[i + 1] / 255, C = add[i + 2] / 255; let v = ct[i], q;
      if (clots) { v -= DARK * Math.max(A * n[0], B * n[1], C * n[2]); q = .6 * Math.max(A * n[3], B * n[4], C * n[5]); } else { v -= DARK * B * n[1]; q = .42 * A * n[0]; }
      o[i] = v + (r - v) * q; o[i + 1] = v + (u - v) * q; o[i + 2] = v + (b - v) * q; o[i + 3] = 255;
    }
    g.putImageData(p, 0, 0); g.fillStyle = '#fff'; g.font = '600 22px "Figtree",sans-serif'; g.fillText('R', 8, 28); g.fillText('L', CTW - 22, 28);
  }
  Promise.all([scan('brain-ct'), scan('brain-added')]).then(([a, b]) => { ct = read(a, 0, a.naturalWidth, a.naturalHeight); add = read(b, clots ? 0 : b.naturalWidth / 2, b.naturalWidth / 2, b.naturalHeight); paint(); })
    .catch(() => { g.fillStyle = '#fff'; g.font = '600 22px sans-serif'; g.fillText('The scan did not load.', 120, 300); });
  return { box: d, at(t, s) {
    if (clots) { const hit = [.3, .6, .87]; now = [...hit.map(h => go(t, h, h + .1)), ...hit.map(h => go(t, h - .01, h + .02) * (1 - .85 * go(t, h + .04, h + .12)))]; }
    else now = [Math.min(1, Math.max(0, 100 - flow(s).brain) / 25) * (1 - .7 * go(t, .9, 1)), go(t, .9, 1)];
    paint();
  } };
}
