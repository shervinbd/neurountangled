import { TURN, cell, project, facing, edges } from './logic.js?v=20261230rev14';
const src = u => window.packed?.(u) || u, cache = {};
export const picture = u => cache[u] ??= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete cache[u]; no(Error(u)); }; i.src = src(u); });

// A turning angiogram. One sheet holds 24 projections; the other half of the turn is their mirror image.
export class Mip {
  constructor(box, { onTap, onTurn } = {}) {
    this.box = box; this.onTap = onTap; this.onTurn = onTurn; this.a = 0; this.marks = []; this.sacs = []; this.aim = null;
    box.innerHTML = '<div class="shot mip" tabindex="0" role="application"><canvas></canvas><i class="edge l"></i><i class="edge r"></i><p class="load" role="status">Loading the scan</p></div><div class="play turn"><button type="button" class="spin" aria-pressed="false">Turn</button><input type="range" min="0" max="48" value="0" aria-label="Turn the angiogram"><output></output></div>';
    this.shot = box.firstChild; this.cv = box.querySelector('canvas'); this.sl = box.querySelector('input'); this.out = box.querySelector('output'); this.bt = box.querySelector('.spin');
    this.sl.addEventListener('input', () => { this.stop(); this.turn(+this.sl.value); });
    this.bt.addEventListener('click', () => this.timer ? this.stop() : this.spin());
    let s = null;
    this.shot.addEventListener('pointerdown', e => { s = { x: e.clientX, y: e.clientY, a: this.a, mv: 0 }; });
    addEventListener('pointermove', e => { if (!s) return; const d = e.clientX - s.x; s.mv = Math.max(s.mv, Math.hypot(d, e.clientY - s.y)); if (s.mv > 7) { this.stop(); this.turn(s.a - Math.round(d / this.shot.clientWidth * 34)); } });
    addEventListener('pointerup', e => { if (s && s.mv <= 7) { const b = this.cv.getBoundingClientRect(); this.tap((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height); } s = null; });
    addEventListener('pointercancel', () => { s = null; });
    this.shot.addEventListener('keydown', e => {
      const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (k) { e.preventDefault(); if (!this.live) return this.turn(this.a + k[0]); const A = this.aim ??= { x: .5, y: .5 }; A.x = Math.min(.99, Math.max(.01, A.x + k[0] * .02)); A.y = Math.min(.99, Math.max(.01, A.y + k[1] * .02)); this.draw(); }
      if ((e.key === 'Enter' || e.key === ' ') && this.live) { e.preventDefault(); const A = this.aim ??= { x: .5, y: .5 }; this.tap(A.x, A.y); }
    });
    this.ro = new ResizeObserver(() => this.draw()); this.ro.observe(this.shot);
  }
  // cols and w, h in pixels per picture; s in pixels per mm; o: the middle of the view in mm; mm: width of the view; ar: width / height
  async show(url, { cols, w, h, s, base = 0, mm, ar, mid = [0, 0], label }) {
    this.stop(); this.f = { cols, w, h, s, base, mm: mm || w / s, ar: ar || w / h, mid }; this.im = null; this.marks = []; this.sacs = []; this.aim = null; this.shot.style.aspectRatio = this.f.ar; this.shot.style.setProperty('--ar', this.f.ar); this.shot.setAttribute('aria-label', label);
    const L = this.shot.querySelector('.load'); L.hidden = false; L.textContent = 'Loading the scan'; this.draw(); const me = this.url = url;
    try { const im = await picture(url); if (this.url !== me) return; this.im = im; L.hidden = true; this.draw(); } catch { if (this.url === me) L.textContent = 'The scan did not load. Reload the page to try again.'; }
  }
  turn(a) { this.a = ((a % TURN) + TURN) % TURN; this.draw(); this.onTurn?.(this.a); }
  spin() { this.bt.textContent = 'Stop'; this.bt.setAttribute('aria-pressed', 'true'); this.timer = setInterval(() => this.box.isConnected && this.box.offsetParent ? this.turn(this.a + 1) : this.stop(), 110); }
  stop() { clearInterval(this.timer); this.timer = 0; this.bt.textContent = 'Turn'; this.bt.setAttribute('aria-pressed', 'false'); }
  // screen fraction to mm in the view, y up from the bottom of the picture
  mm(x, y) { const f = this.f; return { x: (x - .5) * f.mm + f.mid[0], y: (.5 - y) * f.mm / f.ar + f.mid[1] + f.h / f.s / 2 + f.base }; }
  at(p) { const f = this.f, q = p.flat ? { x: p.x, y: p.z } : project(p, this.a); return { x: (q.x - f.mid[0]) / f.mm + .5, y: .5 - (q.y - f.base - f.h / f.s / 2 - f.mid[1]) * f.ar / f.mm }; }
  tap(x, y) { if (this.live && x >= 0 && y >= 0 && x <= 1 && y <= 1) this.onTap?.(this.mm(x, y), this.a); }
  draw() {
    const f = this.f; this.sl.value = this.a; this.out.textContent = facing(this.a); if (!f) return; this.sl.setAttribute('aria-valuetext', facing(this.a));
    const [l, r] = edges(this.a), W = Math.round(this.shot.clientWidth * Math.min(2, devicePixelRatio)), H = Math.round(W / f.ar), cv = this.cv, c = cv.getContext('2d'); this.shot.querySelector('.l').textContent = l; this.shot.querySelector('.r').textContent = r; this.shot.classList.toggle('aim', !!this.live);
    if (!W) return; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } c.fillStyle = '#000'; c.fillRect(0, 0, W, H); if (!this.im) return;
    const { k, flip } = cell(this.a), z = W / f.mm, dw = f.w / f.s * z, dh = f.h / f.s * z, cx = W / 2 - f.mid[0] * z, cy = H / 2 + f.mid[1] * z;
    c.save(); c.imageSmoothingQuality = 'high'; c.translate(cx, cy); if (flip) c.scale(-1, 1); c.drawImage(this.im, k % f.cols * f.w, Math.floor(k / f.cols) * f.h, f.w, f.h, -dw / 2, -dh / 2, dw, dh); c.restore();
    // Drawn sacs: the brighter of the two pictures wins, as in a real projection of this kind.
    c.globalCompositeOperation = 'lighten';
    for (const s of this.sacs) { const p = this.at(s), R = s.r * z * 1.06, g = c.createRadialGradient(p.x * W, p.y * H, 0, p.x * W, p.y * H, R); for (const [q, v] of [[0, 250], [.55, 242], [.78, 218], [.9, 150], [1, 0]]) g.addColorStop(q, `rgb(${v},${v},${v})`); c.fillStyle = g; c.beginPath(); c.arc(p.x * W, p.y * H, R, 0, 7); c.fill(); }
    c.globalCompositeOperation = 'source-over'; const u = W / 100;
    for (const m of this.marks) {
      if (m.a != null && m.a !== this.a) continue;
      if (m.line) { const [p, q] = m.line.map(v => this.at(v)); for (const [col, w] of [['#000a', 1.1], ['#ffd23f', .55]]) { c.strokeStyle = c.fillStyle = col; c.lineWidth = w * u; c.beginPath(); c.moveTo(p.x * W, p.y * H); c.lineTo(q.x * W, q.y * H); c.stroke(); for (const e of [p, q]) { c.beginPath(); c.arc(e.x * W, e.y * H, w * u * 1.5, 0, 7); c.fill(); } } continue; }
      const p = this.at(m); for (const [col, w] of [['#000a', 1.1], [m.no ? '#ff6b75' : '#ffd23f', .55]]) { c.strokeStyle = col; c.lineWidth = w * u; c.beginPath(); c.arc(p.x * W, p.y * H, Math.max(2 * u, m.r * z), 0, 7); c.stroke(); }
    }
    if (this.live && this.aim && document.activeElement === this.shot) { const x = this.aim.x * W, y = this.aim.y * H; c.strokeStyle = '#ffd23f'; c.lineWidth = .3 * u; c.beginPath(); c.moveTo(x - 4 * u, y); c.lineTo(x + 4 * u, y); c.moveTo(x, y - 4 * u); c.lineTo(x, y + 4 * u); c.stroke(); }
  }
}
