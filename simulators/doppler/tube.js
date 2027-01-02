import { at } from './wave.js?v=20261230b';
/* An artery cut lengthwise with blood cells moving at the speed of the wave. o: { r(x) 0 to 1, flow(x) wave at x, swirl(x) 0 to 1, squeeze } x runs 0 to 1 with the flow. */
export class Tube {
  constructor(c, o) { this.c = c; this.o = o; this.p = Array.from({ length: 170 }, () => ({ x: Math.random(), y: Math.random() * 1.9 - .95, s: Math.random() })); this.t = 0; }
  draw(t, hr) {
    const { c, o } = this, d = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight; if (!W) return; if (c.width !== (W * d | 0)) { c.width = W * d; c.height = H * d; } const g = c.getContext('2d'), dt = Math.min(.05, Math.max(0, t - this.t)); this.t = t; g.setTransform(d, 0, 0, d, 0, 0);
    const mid = H / 2, R = H * .36, n = 90, edge = s => { for (let i = 0; i <= n; i++) { const x = i / n; g.lineTo(x * W, mid + s * R * o.r(x)); } }, back = s => { for (let i = n; i >= 0; i--) { const x = i / n; g.lineTo(x * W, mid + s * R * o.r(x)); } };
    g.fillStyle = o.squeeze ? '#3a2430' : '#2a2026'; g.fillRect(0, 0, W, H); g.fillStyle = '#d99a8c'; g.fillRect(0, mid - R - 9, W, 2 * R + 18); g.fillStyle = '#efd9a0'; if (o.plaque) { g.beginPath(); g.moveTo(0, mid - R); g.lineTo(W, mid - R); back(-1); g.fill(); g.beginPath(); g.moveTo(0, mid + R); g.lineTo(W, mid + R); back(1); g.fill(); } else { g.fillStyle = '#d99a8c'; }
    const gr = g.createLinearGradient(0, mid - R, 0, mid + R); gr.addColorStop(0, '#6d0f1c'); gr.addColorStop(.5, '#a81e2e'); gr.addColorStop(1, '#6d0f1c'); g.fillStyle = gr; g.beginPath(); edge(-1); back(1); g.closePath(); g.fill();
    const ph = t * hr / 60; for (const p of this.p) {
      const v = at(o.flow(p.x), ph, hr) * (1 - .55 * p.y * p.y), sw = o.swirl?.(p.x) || 0; p.x += v * dt / 420 * (1 - sw * .6); if (sw) { p.x += Math.sin(t * 9 + p.s * 40) * sw * .004 * Math.min(1, Math.abs(v) / 60); p.y += Math.cos(t * 11 + p.s * 60) * sw * .05; p.y = Math.max(-.95, Math.min(.95, p.y)); }
      if (p.x > 1) { p.x -= 1; p.y = Math.random() * 1.9 - .95; } if (p.x < 0) p.x += 1; const y = mid + p.y * R * o.r(p.x) * .93, k = R * o.r(p.x); if (k < 1.2) continue; g.fillStyle = p.s > .5 ? '#ff7a78' : '#f0525a'; g.beginPath(); g.ellipse(p.x * W, y, Math.min(4.2, k * .6), Math.min(3, k * .5), 0, 0, 7); g.fill();
    }
  }
}
