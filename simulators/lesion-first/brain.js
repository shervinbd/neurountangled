// The 3D brain of Vascular territories, changed to show a lesion of any shape and to report where the surface was tapped.
import * as THREE from '../vascular-territories/lib/three.module.min.js';
import { Brain, VIEWS } from '../vascular-territories/brain3d.js?v=20261230b';
import { Volume } from '../vascular-territories/volume.js?v=20261230b';
export { VIEWS };
export class LesionVolume extends Volume {
  constructor() { super(); this.dir = '../vascular-territories/mri/'; }
  /** Fills the lesion from a list of voxels and smooths it by one voxel. */
  fill(list) {
    const { n, nx, ny } = this, a = new Uint8Array(n), b = [nx, ny, this.nz, 0, 0, 0], S = [0, 0, 0];
    for (const i of list) { a[i] = 255; const p = [i % nx, (i / nx | 0) % ny, i / nx / ny | 0]; p.forEach((v, d) => { S[d] += v; if (v < b[d]) b[d] = v; if (v > b[d + 3]) b[d + 3] = v; }); }
    let p = a; for (const d of [1, nx, nx * ny]) { const q = new Uint8Array(n); if (list.length) for (let i = d; i < n - d; i++) q[i] = (p[i - d] + 2 * p[i] + p[i + d]) >> 2; p = q; }
    this.hard = a; this.soft = p; this.box = list.length ? b : null; this.ml = list.length * this.sp ** 3 / 1000;
    return this.mid = list.length ? S.map((s, d) => this.o[d] + s / list.length * this.sp) : null;
  }
}
export class LesionBrain extends Brain {
  async load(d, vol, T) {
    await super.load(d, vol, T); const p = this.g.attributes.position; this.vi = Int32Array.from({ length: p.count }, (_, k) => vol.at(p.getX(k), -p.getZ(k), p.getY(k)));
    this.cv.setAttribute('aria-label', '3D brain with the infarct and its arteries. Drag or use the arrow keys to turn it. Tap the surface to see what lies there, or use the list of places.');
  }
  paint() { // violet where the infarct reaches the surface, amber arteries for the territory
    const w = this.w, { hard, soft } = this.vol, c = this.g.attributes.color, a = c.array, B = this.base, on = !this.hide, gain = this.vol.ml < 5 ? 2.2 : 1.3;
    for (let i = 0; i < w.length; i++) { const v = this.vi[i]; w[i] = on && v >= 0 ? hard[v] ? 1 : soft[v] / 255 : 0; } if (on) this.even(w, 1, 2);
    for (let i = 0; i < w.length; i++) { const e = Math.min(1, w[i] * gain) * .88, k = 1 - Math.sqrt(Math.min(1, this.dep[i] / 90)) * .45, D = [.44, .16, .74]; for (let j = 0; j < 3; j++) a[i * 3 + j] = B[i * 3 + j] + (D[j] * k - B[i * 3 + j]) * e; } c.needsUpdate = true;
    for (const g of this.tg) { const o = g.g.attributes.color; for (let i = 0; i < g.tn.length; i++) { const lit = this.lit?.has(this.T.own[g.tn[i]]); if (lit) o.setXYZ(i, .95, .6, .03); else o.setXYZ(i, .56, .05, .05); } o.needsUpdate = true; }
  }
  /** A tap reports a point on the surface instead of the nearest artery. */
  near(e) {
    const b = this.cv.getBoundingClientRect(), r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), this.cam);
    const h = r.intersectObject(this.mesh)[0]; if (h) this.ontap?.([h.point.x, -h.point.z, h.point.y]); return null;
  }
  /** True if the infarct can be seen on the outer surface, not only inside a fold. */
  shows() { if (!this.vi) return false; let n = 0; for (let i = 0; i < this.vi.length; i++) if (this.vi[i] >= 0 && this.vol.hard[this.vi[i]] && this.dep[i] < 50) n++; return n > 60; }
  pinAt(mm) { this.pin.visible = !!mm; if (mm) this.pin.position.set(mm[0], mm[2], -mm[1]); this.draw(); }
}
