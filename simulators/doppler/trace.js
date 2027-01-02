import { column, power, moment, fold } from './wave.js?v=20261230b';
/* The running spectral picture. Several can run at once from the same clock. */
const GRAY = Array.from({ length: 256 }, (_, i) => { const x = i / 255; return [Math.min(255, 268 * x ** 1.05), Math.min(255, 262 * x ** 1.12), Math.min(255, 238 * x ** 1.25)]; });
const stops = [[0, 4, 6, 20], [.18, 10, 24, 92], [.36, 8, 92, 190], [.5, 20, 176, 170], [.64, 120, 214, 70], [.78, 250, 214, 50], [.9, 246, 110, 30], [1, 255, 244, 225]];
const HOT = Array.from({ length: 256 }, (_, i) => { const x = i / 255; let j = 0; while (j < stops.length - 2 && x > stops[j + 1][0]) j++; const a = stops[j], b = stops[j + 1], t = (x - a[0]) / (b[0] - a[0]); return [1, 2, 3].map(c => a[c] + (b[c] - a[c]) * t); });
export const NICE = [30, 40, 60, 80, 100, 130, 160, 200, 250, 320, 400, 500];
export class Trace {
  /* get() returns the sample described in wave.js, or null for no signal */
  constructor(canvas, get, o = {}) {
    Object.assign(this, { canvas, get, hot: false, lo: -40, hi: 120, gain: 0, secs: 4, h: 200, frozen: false, mode: null, calip: [], ...o });
    this.g = canvas.getContext('2d'); this.ax = o.axis === false ? 0 : 46; this.size(); this.clock = performance.now() / 1000; this.t = 0;
  }
  size() {
    const r = this.canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), W = Math.max(130, r.width | 0), H = Math.max(80, r.height | 0);
    if (W === this.W && H === this.H) return false; this.W = W; this.H = H; this.d = d; this.canvas.width = W * d; this.canvas.height = H * d;
    this.pw = W - this.ax; this.mh = this.mode ? Math.round(H * .3) : 0; this.sh = H - this.mh;
    this.n = Math.min(this.h, this.sh); this.buf = new ImageData(this.pw, this.n); this.out = new Float32Array(this.n); this.mem = new Float32Array(this.n).fill(1); this.off = document.createElement('canvas'); this.off.width = this.pw; this.off.height = this.n; this.og = this.off.getContext('2d');
    if (this.mh) { this.md = 44; this.mbuf = new ImageData(this.pw, this.md); this.moff = document.createElement('canvas'); this.moff.width = this.pw; this.moff.height = this.md; this.mg = this.moff.getContext('2d'); }
    this.x = 0; return true;
  }
  /* Fill the whole width at once, ending now */
  fill() { this.size(); this.x = 0; const dt = this.secs / this.pw; this.t0 = this.t - this.secs; for (let i = 0; i < this.pw; i++) this.col(i, this.t0 + (i + 1) * dt); this.x = this.pw; this.end = this.t; this.draw(); }
  col(i, t) {
    const s = this.get(t) || { flows: [] }; column(s, t, this.lo, this.hi, this.out, this.mem, this.gain); const m = this.hot ? HOT : GRAY, d = this.buf.data;
    for (let y = 0; y < this.n; y++) { const c = m[this.out[y] * 255 | 0], k = (y * this.pw + i) * 4; d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255; }
    if (this.mh) this.mode(t, i, this.mbuf, this.md);
  }
  /* advance to time t */
  run(t) {
    if (this.frozen) return; const dt = this.secs / this.pw, last = this.t; if (t - last > this.secs) { this.t = t; return this.fill(); }
    let k = Math.floor(last / dt), e = Math.floor(t / dt); while (k < e) { k++; if (this.x >= this.pw) this.x = 0; this.col(this.x, k * dt); this.x++; } this.t = t; this.draw();
  }
  draw() {
    const { g, d, W, H, ax, pw, sh, mh } = this; g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = '#05070a'; g.fillRect(0, 0, W, H);
    this.og.putImageData(this.buf, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(this.off, 0, mh, pw, sh);
    if (mh) { this.mg.putImageData(this.mbuf, 0, 0); g.drawImage(this.moff, 0, 0, pw, mh - 3); this.mlabels?.(g, pw, mh - 3); }
    if (this.x < pw && !this.frozen) { g.fillStyle = '#05070a'; g.fillRect(this.x, 0, 9, H); }
    const y = v => mh + (this.hi - v) / (this.hi - this.lo) * sh; g.fillStyle = '#e8f3f4'; g.font = '500 13px Figtree, system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillStyle = '#ffd9b0'; g.globalAlpha = .75; if (this.lo < 0 && this.hi > 0) g.fillRect(0, y(0) - .5, pw, 1); g.globalAlpha = 1;
    if (ax) { const span = this.hi - this.lo, st = [10, 20, 40, 50, 100, 200].find(q => span / q * 18 < sh && span / q <= 9) || 200; for (let v = Math.ceil(this.lo / st) * st; v <= this.hi; v += st) { const p = y(v); if (p < mh + 8 || p > H - 6) continue; g.fillStyle = '#9fb7bb'; g.fillRect(pw, p - .5, 5, 1); g.fillText(v === 0 ? '0' : v > 0 ? v : '−' + -v, pw + 8, p); } }
    if (this.marks) for (const m of this.marks) { const p = y(m.v); g.strokeStyle = '#7dff9a'; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(0, p); g.lineTo(pw, p); g.stroke(); g.setLineDash([]); }
    if (this.cross != null) { const p = y(this.cross); g.strokeStyle = '#7dff9a'; g.beginPath(); g.moveTo(0, p); g.lineTo(pw, p); g.stroke(); const t = `${Math.round(this.cross)} cm/s`.replace('-', '−'); g.fillStyle = '#05070a'; const w = g.measureText(t).width + 10; g.fillRect(4, p + (p > H - 24 ? -22 : 3), w, 19); g.fillStyle = '#7dff9a'; g.fillText(t, 9, p + (p > H - 24 ? -12 : 13)); }
    this.over?.(g, this);
  }
  velocityAt(py) { return this.hi - (py - this.mh) / this.sh * (this.hi - this.lo); }
}
/* What the automatic trace reads when part of the wave is off the scale: it can only follow what the screen shows. */
export function clipped(m, lo, hi) { return m.max > hi || m.min < lo; }

/* Sound. Short bursts of noise shaped by the same spectrum. Flow toward the probe is in the right ear, away in the left. */
const N = 1024, HOP = 512, HZ = 26;
function ifft(re, im) {
  for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let l = 2; l <= N; l <<= 1) { const a = 2 * Math.PI / l, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < N; i += l) { let cr = 1, ci = 0; for (let k = 0; k < l / 2; k++) { const p = i + k, q = p + l / 2, xr = re[q] * cr - im[q] * ci, xi = re[q] * ci + im[q] * cr; re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi; [cr, ci] = [cr * wr - ci * wi, cr * wi + ci * wr]; } } }
}
const win = Float32Array.from({ length: N }, (_, i) => Math.sin(Math.PI * (i + .5) / N));
export class Sound {
  constructor() { this.on = false; this.vol = 1; this.mute = globalThis.Neurountangled?.sound; this.mute?.on(() => this.level()); }
  level() { if (this.gain) this.gain.gain.value = this.on && !this.mute?.off ? this.vol : 0; }
  /* must be called from a tap */
  start() { this.ctx ||= new (window.AudioContext || window.webkitAudioContext)(); this.ctx.resume(); if (!this.gain) { this.gain = this.ctx.createGain(); this.gain.connect(this.ctx.destination); } this.on = true; this.level(); this.mute?.hint(); this.next = 0; this.tail = [new Float32Array(N), new Float32Array(N)]; }
  stop() { this.on = false; this.level(); }
  /* now = clock of the picture, get = sample at a time, lo and hi = scale, so the sound folds as the picture does */
  feed(now, get, lo, hi) {
    if (!this.on) return; const c = this.ctx, sr = c.sampleRate; if (c.state !== 'running') return; if (this.next < c.currentTime + .02) this.next = c.currentTime + .06;
    while (this.next < c.currentTime + .3) {
      const hops = 8, b = c.createBuffer(2, hops * HOP, sr), t0 = now + this.next - c.currentTime;
      for (let h = 0; h < hops; h++) {
        const t = t0 + h * HOP / sr, s = get(t), m = s && moment(s, t);
        for (let ch = 0; ch < 2; ch++) {
          const re = new Float32Array(N), im = new Float32Array(N), tl = this.tail[ch], o = b.getChannelData(ch), sg = ch ? 1 : -1;
          if (m) for (let k = 2; k < 420; k++) { const v = sg * k * sr / N / HZ; if (Math.abs(v) > 520) break; let p = power(s, v, t, m); if (v >= lo && v <= hi) { const w = hi - lo; p += power(s, v + w, t, m) + power(s, v - w, t, m); } else p = 0; p += .0015 * Math.exp(-k / 160); const a = Math.sqrt(p * -Math.log(1 - Math.random() * .999)) * .0042 * N / 16, f = Math.random() * 6.2832; re[k] = a * Math.cos(f); im[k] = a * Math.sin(f); re[N - k] = re[k]; im[N - k] = -im[k]; }
          ifft(re, im); for (let i = 0; i < N; i++) re[i] *= win[i] / 14; for (let i = 0; i < HOP; i++) { const y = tl[i] + re[i]; o[h * HOP + i] = y > .9 ? .9 : y < -.9 ? -.9 : y; tl[i] = re[i + HOP]; }
        }
      }
      const n = c.createBufferSource(); n.buffer = b; n.connect(this.gain); n.start(this.next); this.next += b.duration;
    }
  }
}
export { fold };
