// Three linked planes of one scan. Scroll or use the slider to move through slices; press on a picture to move the crosshair.
const PL = ['axial', 'coronal', 'sagittal'], NAME = { axial: 'Axial', coronal: 'Coronal', sagittal: 'Sagittal' };
export const WIN = { plain: [80, 38], contrast: [320, 130] };
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
export class Viewer {
  constructor(host, { onmove } = {}) {
    this.host = host; this.onmove = onmove; this.at = [0, 0, 0]; this.mode = 'plain'; this.stage = 0; this.site = null; this.zoom = 1; this.mark = false; this.cross = true; this.P = {}; this.plane = 'axial'; host.classList.add('viewer');
    const bar = el('div', 'vbar'); this.tabs = el('div', 'seg planes'); this.modes = el('div', 'seg'); this.zb = el('button', 'btn small', 'Zoom in'); this.zb.type = 'button'; this.zb.onclick = () => { this.zoom = this.zoom === 1 ? 2.4 : 1; this.draw(); };
    for (const [k, t] of [['plain', 'Plain CT'], ['contrast', 'With contrast']]) { const b = el('button', '', t); b.type = 'button'; b.dataset.k = k; b.onclick = () => { this.mode = k; this.draw(); }; this.modes.append(b); }
    for (const p of PL) { const b = el('button', '', NAME[p]); b.type = 'button'; b.dataset.k = p; b.onclick = () => { this.plane = p; this.draw(); }; this.tabs.append(b); }
    this.modes.setAttribute('role', 'group'); this.modes.setAttribute('aria-label', 'Scan'); this.tabs.setAttribute('role', 'group'); this.tabs.setAttribute('aria-label', 'Plane'); bar.append(this.modes, this.tabs, this.zb);
    this.wrap = el('div', 'panes'); this.note = el('p', 'wait', 'Loading the scan'); this.note.setAttribute('role', 'status'); this.wrap.append(this.note);
    for (const p of PL) {
      const f = el('div', 'pane'), c = el('canvas'), s = el('input'), l = el('span', 'lv'), h = el('span', 'pn', NAME[p]); f.dataset.p = p; c.tabIndex = 0; c.setAttribute('role', 'img'); s.type = 'range'; s.min = 0; s.setAttribute('aria-label', `${NAME[p]} slice`); const ft = el('div', 'pf'); ft.append(h, s, l); f.append(c, ft); this.wrap.append(f); this.P[p] = { f, c, s, l };
      const ax = PL.indexOf(p) === 0 ? 2 : PL.indexOf(p) === 1 ? 1 : 0; this.P[p].ax = ax; const move = d => { this.at[ax] = Math.max(0, Math.min(this.N(p) - 1, this.at[ax] + d)); this.moved(); };
      s.oninput = () => { this.at[ax] = +s.value; this.moved(); }; let acc = 0; c.addEventListener('wheel', e => { if (e.ctrlKey || !this.v) return; e.preventDefault(); acc += e.deltaY; const n = Math.trunc(acc / 25); if (n) { acc -= n * 25; move(-Math.sign(n) * Math.min(4, Math.abs(n))); } }, { passive: false });
      c.addEventListener('keydown', e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 6, PageDown: -6 }[e.key]; if (d) { e.preventDefault(); move(d); } });
      const pick = e => { if (!this.v) return; const b = c.getBoundingClientRect(), t = this.P[p].t; if (!t) return; const a = Math.floor(((e.clientX - b.left) / b.width * c.width - t.x) / t.s), q = Math.floor(((e.clientY - b.top) / b.height * c.height - t.y) / t.s), [W, H] = this.v.dims(p); if (a < 0 || q < 0 || a >= W || q >= H) return; const z = this.zoom; this.at = this.v.at(p, a, q, this.at[ax]); if (z > 1) this.hold = p; this.moved(); this.hold = null; };
      let down = null; c.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; if (e.pointerType === 'mouse') { c.setPointerCapture(e.pointerId); pick(e); } }); c.addEventListener('pointermove', e => { if (down && e.pointerType === 'mouse' && this.zoom === 1) pick(e); });
      c.addEventListener('pointerup', e => { if (down && e.pointerType !== 'mouse' && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 9) pick(e); down = null; }); c.addEventListener('pointercancel', () => { down = null; });
    }
    host.replaceChildren(bar, this.wrap);
  }
  N(p) { return this.v.dims(p)[2]; }
  moved() { this.draw(); this.onmove?.(this.at); }
  async show(get, { at, site = null, stage = 0, mode, mark = false } = {}) {
    const me = this.job = {}; this.note.textContent = 'Loading the scan'; this.note.hidden = false; this.wrap.classList.add('busy'); this.get = get;
    try { const v = await get(); if (me !== this.job) return false; Object.assign(this, { v, site, stage, mark }); if (mode) this.mode = mode; this.at = (at || [v.w >> 1, v.h >> 1, v.n >> 1]).slice(); this.note.hidden = true; this.wrap.classList.remove('busy'); this.draw(); return true; }
    catch (e) { console.error(e); if (me === this.job) { this.note.textContent = 'The scan could not be loaded. Check the connection and '; const b = el('button', 'btn small', 'try again'); b.type = 'button'; b.onclick = () => this.show(get, { at, site, stage, mode, mark }); this.note.append(b); } return false; }
  }
  set(o) { Object.assign(this, o); this.draw(); }
  draw() {
    for (const b of this.modes.children) b.setAttribute('aria-pressed', b.dataset.k === this.mode); for (const b of this.tabs.children) b.setAttribute('aria-pressed', b.dataset.k === this.plane); this.zb.textContent = this.zoom > 1 ? 'Zoom out' : 'Zoom in'; for (const p of PL) this.P[p].f.classList.toggle('on', p === this.plane);
    if (!this.v || this.raf) return; this.raf = requestAnimationFrame(() => { this.raf = 0; for (const p of PL) if (this.P[p].f.offsetParent) this.pane(p); });
  }
  pane(p) {
    const q = this.P[p], { c, s, l, ax } = q, k = this.at[ax], { W, H, d } = this.v.slice(p, k, this.mode, this.site, this.stage), [ww, wl] = WIN[this.mode], lo = wl - ww / 2, t = q.tmp ||= document.createElement('canvas'); t.width = W; t.height = H;
    const im = new ImageData(W, H), D = im.data, mk = this.mark && this.site ? this.v.clotAt(this.site, p, k) : null;
    for (let i = 0, o = 0; i < d.length; i++, o += 4) { const g = Math.max(0, Math.min(255, (d[i] - lo) / ww * 255)); D[o] = D[o + 1] = D[o + 2] = g; D[o + 3] = 255; if (mk && mk[i] > 127) { D[o] = g * .4 + 153; D[o + 1] = g * .4 + 36; D[o + 2] = g * .4 + 30; } }
    t.getContext('2d').putImageData(im, 0, 0);
    // All three planes share one scale, so a structure has the same size in each.
    const box = p === 'axial' ? [this.v.w, this.v.h] : p === 'coronal' ? [this.v.w, this.v.h] : [this.v.h, this.v.h], R = 3; c.width = box[0] * R; c.height = box[1] * R; const x = c.getContext('2d'), z = R * this.zoom; x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high';
    const [a, b] = p === 'axial' ? [this.at[0], this.at[1]] : p === 'coronal' ? [this.at[0], this.v.n - 1 - this.at[2]] : [this.at[1], this.v.n - 1 - this.at[2]];
    let ox = (c.width - W * z) / 2, oy = (c.height - H * z) / 2; if (this.zoom > 1) { if (this.hold === p && q.t) { ox = q.t.x; oy = q.t.y; } else { ox = Math.min(0, Math.max(c.width - W * z, c.width / 2 - (a + .5) * z)); oy = H * z > c.height ? Math.min(0, Math.max(c.height - H * z, c.height / 2 - (b + .5) * z)) : (c.height - H * z) / 2; } }
    q.t = { x: ox, y: oy, s: z }; x.drawImage(t, ox, oy, W * z, H * z);
    if (this.cross) { const X = ox + (a + .5) * z, Y = oy + (b + .5) * z, g = 15 * R / 3 * 2; x.strokeStyle = '#4fd8e8'; x.lineWidth = 2; x.globalAlpha = .8; x.beginPath(); x.moveTo(X, 0); x.lineTo(X, Y - g); x.moveTo(X, Y + g); x.lineTo(X, c.height); x.moveTo(0, Y); x.lineTo(X - g, Y); x.moveTo(X + g, Y); x.lineTo(c.width, Y); x.stroke(); x.globalAlpha = 1; }
    x.font = `600 ${11 * R}px "Figtree",sans-serif`; x.fillStyle = '#fff'; x.textBaseline = 'middle'; const [L, Z] = p === 'sagittal' ? ['Front', 'Back'] : ['R', 'L']; x.textAlign = 'left'; x.fillText(L, 6 * R, 12 * R); x.textAlign = 'right'; x.fillText(Z, c.width - 6 * R, 12 * R);
    s.max = this.N(p) - 1; s.value = k; l.textContent = `${k + 1} of ${this.N(p)}`; c.setAttribute('aria-label', `${NAME[p]} ${this.mode === 'plain' ? 'plain' : 'contrast'} CT, slice ${k + 1} of ${this.N(p)}. Use the arrow keys to scroll.`);
  }
}
