/* The big 3D brain of "Localize it": the brain of Start from the lesion, with one numbered pin for each team. Only the big screen loads it. */
import * as THREE from '../../simulators/vascular-territories/lib/three.module.min.js';
import { model } from '../../simulators/vascular-territories/logic.js';
import { LesionBrain, LesionVolume } from '../../simulators/lesion-first/brain.js';
import { voxels } from '../../simulators/lesion-first/shapes.js';
const VT = new URL('../../simulators/vascular-territories/', import.meta.url).href, get = f => fetch(VT + 'mri/' + f).then(r => { if (!r.ok) throw Error(r.status); return r.json(); });
class TeamBrain extends LesionBrain {
  /* A mark in the far half of the brain is faint. Otherwise, from the side, a mark on the wrong side seems to lie in the infarct */
  draw() {
    let any = false; const side = Math.sin(this.th); for (const s of this.team?.children || []) { const far = Math.abs(side) > .35 && s.x * side < -3; s.material.opacity = far ? .35 : 1; s.renderOrder = far ? 19 : 20; any ||= far; } if (this.note) this.note.hidden = !any; super.draw();
  }
  pins(L) { // L: [{ at, n, color }]
    this.team ||= (() => { const g = new THREE.Group(); this.sc.add(g); return g; })(); for (const s of this.team.children) { s.material.map.dispose(); s.material.dispose(); } this.team.clear();
    for (const { at, n, color } of L) {
      const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 128; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fillStyle = color; x.fill(); x.lineWidth = 8; x.strokeStyle = '#1f0922'; x.stroke(); x.fillStyle = '#1f0922'; x.font = '800 78px Rounded,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 64, 69);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.position.set(at[0], at[2], -at[1]); s.scale.setScalar(L.length > 4 ? 9.5 : 13); s.renderOrder = 20; s.x = at[0]; this.team.add(s);
    }
    this.draw();
  }
}
let made;
/* One brain for the whole class, moved from round to round. It rejects when the browser cannot draw it */
export const brain = () => made ||= (async () => {
  const el = document.createElement('div'); el.className = 'brain'; el.innerHTML = '<div class="lb" aria-hidden="true" hidden></div>'; const [a, b] = await Promise.all([get('tree.json'), get('brain.json')]), R = Object.fromEntries(a.map(r => [r.k, r.d])), T = model(R.tree), vol = new LesionVolume(); vol.dir = VT + 'mri/'; await vol.load(R.vol);
  const B = new TeamBrain(el); await B.load(b[0], vol, T); B.cv.setAttribute('aria-label', '3D brain with the mark of each team. Drag or use the arrow keys to turn it.'); B.near = () => null; B.note = document.createElement('p'); B.note.className = 'far'; B.note.textContent = 'Faint marks are on the far side'; B.note.hidden = true; el.append(B.note);
  const turn = (th, ph, r = 330) => { B.view = ''; B.inner = ''; B.r = r; B.wear(); B.go(th, ph); };
  return {
    el,
    /* the marks alone, seen from the front left and a little from above */
    marks(pins) { vol.fill([]); B.mode = 'glass'; B.lit = null; B.hide = false; B.show({ tint: null, clotsAt: [] }); turn(-Math.PI / 2 - .6, 1.25); B.pins(pins); },
    /* the infarct and its artery. c: a patient of group/place.json */
    answer(c, pins) {
      vol.fill(voxels(vol, T, c.place, c.side)); const ids = c.art.split(' '); B.lit = new Set(T.B.filter(b => ids.includes(b.id) && (b.side === c.side || b.side === 'M')).map(b => b.i)); B.mode = 'glass'; B.hide = false; B.show({ tint: null, clotsAt: [] });
      const s = c.side === 'L' ? -1 : 1; if (c.see === 'below') turn(Math.PI - s * .5, 1.75, 270); else turn(s * (Math.PI / 2 + .45), 1.35, 300); B.pins(pins);
    },
    /* the same infarct as it would look on diffusion MRI, on its largest slice */
    async scan(cv) { if (!vol.scan.flair) await vol.read('flair'); return vol.slice(cv, 2, vol.worst()[2], 'DWI', null); }
  };
})();
