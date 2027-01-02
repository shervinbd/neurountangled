import { measure } from './wave.js?v=20261230b';
import { Trace, NICE, clipped } from './trace.js?v=20261230b';
import { Neck, SIZE } from './neck.js?v=20261230b';
import { map, flowsAt, mmode, SPOT, RANGE, BEAMS } from './head.js?v=20261230b';
import { locator } from './locate.js?v=20261230b';
import { el, put, btn, press, num } from './dom.js?v=20261230b';
export const NAMES = { cca: 'Common carotid', ica: 'Internal carotid', icad: 'Upper internal carotid', eca: 'External carotid', va: 'Vertebral in the neck', sub: 'Subclavian', mca: 'MCA', aca: 'ACA', pca: 'PCA', oa: 'Eye artery', eica: 'Neck carotid from the jaw', va4: 'Vertebral inside the skull', eva: 'Vertebral below the mastoid', ba: 'Basilar' };
const SHORT = { cca: 'Common', ica: 'Internal', icad: 'Upper internal', eca: 'External', va: 'Vertebral', sub: 'Subclavian', mca: 'MCA', aca: 'ACA', pca: 'PCA', oa: 'Eye', eica: 'Jaw', va4: 'Vertebral', eva: 'Mastoid', ba: 'Basilar' };
const BLIND = { ica: 'Lower branch', icad: 'Lower branch, high up', eca: 'Upper branch' };
export const isNeck = id => ['cca', 'ica', 'icad', 'eca', 'va', 'sub'].includes(id);
const VIEW = { cca: 'bif', ica: 'bif', icad: 'bif', eca: 'bif', va: 'vert', sub: 'sub' };
export const nameOf = (key, blind) => key === 'ba' ? 'Basilar' : `${key[0] === 'R' ? 'Right' : 'Left'} ${((blind && BLIND[key.slice(2)]) || NAMES[key.slice(2)]).replace(/^([A-Z])(?=[a-z])/, m => m.toLowerCase())}`;
/* The scanner: picture, probe controls, running trace and readings. One is shared by all pages that need it. */
export class Machine {
  constructor(box, sound, on = {}) {
    this.on = on; this.sound = sound; this.range = 160; this.base = .25; this.side = 'R'; this.site = 'cca'; this.depth = 53; this.beam = 'temple'; this.tap = false; this.seen = new Set();
    this.nc = el('canvas', { className: 'dup', tabIndex: 0, role: 'img', ariaLabel: 'Ultrasound picture of the neck. Tap an artery or use the left and right arrow keys to move the sample.' }); this.neck = new Neck(this.nc);
    this.map = map(id => this.go(id)); this.tc = el('canvas', { className: 'tr', role: 'img', ariaLabel: 'Doppler trace. Tap to read a speed.' });
    this.sites = el('div', { className: 'chips', role: 'group', ariaLabel: 'Artery' }); this.read = el('dl', { className: 'read' }); this.note = el('p', { className: 'note', role: 'status' }); this.cap = el('p', { className: 'cap' });
    const seg = (o, f, l) => { const s = el('div', { className: 'seg', role: 'group', ariaLabel: l }, o.map(([v, t]) => btn(t, () => f(v), '', { value: v }))); return s; };
    this.wh = seg([['neck', 'Neck'], ['head', 'Head']], v => this.go(v === 'neck' ? this.side + '.cca' : this.side + '.mca'), 'Region'); this.sd = seg([['R', 'Right'], ['L', 'Left']], v => this.go(this.site === 'ba' ? v + '.mca' : v + '.' + this.site), 'Patient side');
    const slide = (id, lab, a, b, st, f) => { const i = el('input', { type: 'range', id, min: a, max: b, step: st, oninput: () => f(+i.value) }), o = el('output', { htmlFor: id }); const w = el('label', { className: 'sl', htmlFor: id }, el('span', {}, lab, ' ', o), i); w.i = i; w.o = o; return w; };
    this.dep = slide('m-depth', 'Depth', 34, 82, 1, v => { this.depth = v; this.refresh(); }); this.ang = slide('m-angle', 'Angle', 0, 85, 1, v => { this.set = v; this.auto = false; this.given = false; this.refresh(); }); this.gn = slide('m-gain', 'Gain', -12, 12, 1, v => { this.tr.gain = v; this.gn.o.textContent = v > 0 ? `+${v}` : num(v); this.tr.fill(); }); this.gn.i.value = 0; this.gn.o.textContent = '0'; this.wf = slide('m-wall', 'Wall filter', 2, 40, 1, v => { this.wall = v; this.refresh(); }); this.sg = slide('m-gate', 'Sample size', 1, 12, 1, v => { this.size = v; this.refresh(); });
    this.fz = btn('Freeze', () => this.freeze()); this.sn = btn('Sound', () => { sound.on ? sound.stop() : sound.start(); press(this.sn, sound.on); }, 'snd'); press(this.sn, false); this.tp = btn('Tap the temple', () => { this.tap = !this.tap; press(this.tp, this.tap); this.refresh(); }); press(this.tp, false); this.co = btn('Color', () => { this.neck.color = !this.neck.color; press(this.co, this.neck.color); }); press(this.co, true); this.al = btn('Align angle', () => { this.auto = true; this.given = false; this.refresh(); });
    this.sc = el('div', { className: 'pair', role: 'group', ariaLabel: 'Scale' }, el('span', {}, 'Scale'), btn('−', () => this.scale(-1), '', { ariaLabel: 'Lower the scale' }), btn('+', () => this.scale(1), '', { ariaLabel: 'Raise the scale' })); this.bl = el('div', { className: 'pair', role: 'group', ariaLabel: 'Baseline' }, el('span', {}, 'Baseline'), btn('▲', () => this.shift(.125), '', { ariaLabel: 'Move the baseline up' }), btn('▼', () => this.shift(-.125), '', { ariaLabel: 'Move the baseline down' })); this.au = btn('Auto scale', () => { this.fit(); this.refresh(); });
    this.sv = btn('Save reading', () => this.save(), 'go');
    this.pic = el('div', { className: 'pic' }, this.nc, this.map, this.cap); box.dataset.img = 'sim'; this.loc = locator();
    put(box, el('div', { className: 'bar' }, this.wh, this.sd), el('div', { className: 'scan' }, this.pic, this.loc), this.sites, this.tc, this.read, this.note, el('div', { className: 'knobs' }, this.dep, this.ang, this.gn, this.wf, this.sg), el('div', { className: 'keys' }, this.sc, this.bl, this.au, this.fz, this.sn, this.co, this.al, this.tp, this.sv));
    this.tr = new Trace(this.tc, t => this.sample(t)); this.tr.t = 40; this.auto = true;
    const mv = e => { const r = this.nc.getBoundingClientRect(); this.neck.pick((e.clientX - r.left) / r.width * SIZE[0], (e.clientY - r.top) / r.height * SIZE[1]); this.moved(); };
    this.nc.onpointerdown = e => { this.nc.setPointerCapture(e.pointerId); mv(e); this.nc.onpointermove = mv; }; this.nc.onpointerup = this.nc.onpointercancel = () => { this.nc.onpointermove = null; };
    this.nc.onkeydown = e => { const d = { ArrowLeft: -8, ArrowRight: 8 }[e.key]; if (!d) return; e.preventDefault(); const n = this.neck; n.gx = Math.max(Math.max(8, n.gt.a), Math.min(Math.min(SIZE[0] - 8, n.gt.b), n.gx + d)); this.moved(); };
    const cr = e => { const r = this.tc.getBoundingClientRect(); this.tr.cross = e.clientY - r.top > this.tr.mh ? this.tr.velocityAt(e.clientY - r.top) : null; this.tr.draw(); }; this.tc.onpointerdown = e => { cr(e); this.tc.setPointerCapture(e.pointerId); this.tc.onpointermove = cr; }; this.tc.onpointerup = this.tc.onpointercancel = () => { this.tc.onpointermove = null; };
    new ResizeObserver(() => { if (this.study && this.tc.offsetWidth && this.tr.size()) this.tr.fill(); }).observe(this.tc);
  }
  load(study, start, o = {}) { this.study = study; this.blind = o.blind; this.exam = o.exam; this.seen = new Set(); this.tap = false; press(this.tp, false); this.sv.hidden = !o.exam; this.view = null; this.wall = 5; this.size = 2; this.wf.i.value = 5; this.sg.i.value = 2; this.range = 160; this.base = .25; this.tr.frozen = false; press(this.fz, false); this.fz.textContent = 'Freeze'; this.go(start, true); if (o.angle) { this.set = o.angle; this.auto = false; this.given = true; this.fit(); this.refresh(); } }
  go(key, first) {
    const [side, site] = key === 'ba' ? [this.side, 'ba'] : key.split('.'), wasNeck = isNeck(this.site); this.side = side; this.site = site; this.tr.cross = null;
    if (isNeck(site)) { const v = VIEW[site]; if (first || this.view !== v || this.vs !== side || !wasNeck) { this.neck.set(this.study, side, v); this.view = v; this.vs = side; } this.neck.go(site); } else { [this.beam, this.depth] = SPOT[site]; const [a, b] = RANGE[this.beam]; this.dep.i.min = a; this.dep.i.max = b; this.dep.i.value = this.depth; if (first || wasNeck) this.base = .4; }
    if (isNeck(site) && !first && !wasNeck) this.base = .25; this.auto = true; this.given = false; if (!this.exam) this.fit(); this.refresh();
  }
  moved() { const q = this.neck.flowAt(); this.site = q.id; this.auto = true; this.given = false; this.refresh(); }
  /* everything now under the sample */
  parts() {
    if (isNeck(this.site)) { const q = this.neck.flowAt(), tr = this.neck.angle(); if (this.auto) this.set = tr; const k = Math.cos(tr * Math.PI / 180) / Math.cos(this.set * Math.PI / 180); return [{ id: q.id, w: 1, turb: q.turb, fill: Math.min(.9, .06 + q.turb * .5 + (this.size - 2) * .07), tap: q.id === 'eca', f: { ...q.f, psv: q.f.psv * k, edv: q.f.edv * k } }]; }
    return flowsAt(this.study, this.side, this.beam, this.depth).map(q => ({ ...q, fill: .62 }));
  }
  sample() { return this.now; }
  main() { const p = this.now.flows; return p.reduce((a, b) => !a || b.w > a.w ? b : a, null); }
  /* scale and baseline that hold the present wave */
  fit() { const p = this.parts(); let hi = 40, lo = -20; for (const q of p) { const m = measure(q.f, this.study.hr); if (!m.none) { hi = Math.max(hi, m.max * 1.18); lo = Math.min(lo, m.min * 1.18); } } if (hi > 60 && lo > -hi * .25) lo = -hi * .2; if (-lo > 60 && hi < -lo * .25) hi = -lo * .2; this.range = NICE.concat(600, 800).find(n => n >= hi - lo) || 800; this.base = Math.round(-lo / (hi - lo) * 16) / 16; }
  scale(d) { const a = NICE.concat(600, 800), i = a.findIndex(n => n >= this.range); this.range = a[Math.max(1, Math.min(a.length - 1, i + d))]; this.refresh(); }
  shift(d) { this.base = Math.max(0, Math.min(1, this.base + d)); this.refresh(); }
  freeze(v = !this.tr.frozen) { this.tr.frozen = v; press(this.fz, v); this.fz.textContent = v ? 'Run' : 'Freeze'; this.tr.draw(); }
  refresh() {
    const N = isNeck(this.site); this.now = { hr: this.study.hr, wall: this.wall, tap: this.tap, flows: this.parts() }; const t = this.tr; t.hi = this.range * (1 - this.base); t.lo = -this.range * this.base; t.hot = !N;
    this.nc.hidden = !N; this.map.toggleAttribute('hidden', N); this.dep.hidden = N; this.sg.hidden = !N; this.wf.o.textContent = `${this.wall} cm/s`; this.sg.o.textContent = `${this.size} mm`; for (const b of [this.ang, this.co, this.al, this.tp]) b.hidden = !N; this.tp.hidden = !(N && this.view === 'bif');
    const mode = N ? null : mmode(this.study, this.side, this.beam); if (!!mode !== !!t.mode) t.W = 0; t.mode = mode; const [ra, rb] = RANGE[this.beam]; t.mlabels = (g, w, h) => { const y = (this.depth - ra) / (rb - ra) * h; g.fillStyle = '#ffe27a'; g.fillRect(0, y - .5, w, 1.4); g.fillStyle = '#9fb7bb'; g.fillText(`${this.depth}`, w + 8, Math.max(8, Math.min(h - 6, y))); };
    if (!N) { const q = this.main(); this.site = q ? q.id : this.site; this.map.show(this.side, this.beam, this.depth, this.now.flows.map(f => f.id === 'ba' ? 'ba' : `${this.side}.${f.id}`)); this.dep.o.textContent = `${this.depth} mm`; this.dep.i.value = this.depth; }
    else { this.ang.i.value = this.set; this.ang.o.textContent = `${this.set}°`; }
    this.cap.textContent = N ? 'Head is to the left. Tap or drag to move the sample.' : 'Tap an artery to aim there.'; this.loc.show(N ? this.view : this.beam, this.side, N ? this.neck.gx / SIZE[0] : 0);
    for (const b of this.wh.children) press(b, (b.value === 'neck') === N); for (const b of this.sd.children) press(b, b.value === this.side);
    const L = N ? ['cca', 'ica', 'icad', 'eca', 'va', 'sub'] : ['mca', 'aca', 'pca', 'oa', 'eica', 'va4', 'eva', 'ba'], live = N || this.now.flows.length; put(this.sites, L.map(id => { const b = btn((this.blind && BLIND[id]) || SHORT[id], () => this.go(id === 'ba' ? 'ba' : `${this.side}.${id}`)); press(b, id === this.site && (live || this.onSpot(id))); return b; }));
    this.seen.add(this.key()); this.readings(); if (t.canvas.offsetWidth) t.fill(); this.on.move?.(this);
  }
  onSpot(id) { return SPOT[id][0] === this.beam && Math.abs(SPOT[id][1] - this.depth) < 9; }
  key() { return this.site === 'ba' ? 'ba' : `${this.side}.${this.site}`; }
  readings() {
    const N = isNeck(this.site), q = this.main(), m = q ? measure(q.f, this.study.hr) : { none: true }, cut = !m.none && clipped(m, this.tr.lo, this.tr.hi), it = (a, b, c = '') => el('div', { className: c }, el('dt', { textContent: a }), el('dd', { textContent: b })); this.m = { ...m, cut };
    const none = m.none || Math.max(Math.abs(m.max), Math.abs(m.min)) < 6, off = !none && Math.max(Math.abs(m.max), Math.abs(m.min)) <= this.wall + 2, low = !none && !off && Math.abs(m.edv) > 1 && Math.abs(m.edv) < this.wall; this.m.off = off; this.m.none = none;
    put(this.read, it('Peak', none || off ? '–' : cut ? 'Off scale' : num(m.psv), 'big'), it('End diastolic', none || off || low ? '–' : num(m.edv)), it('Mean', none || off || cut ? '–' : num(m.mean)), it('Pulsatility', none || off || low || cut || m.pi == null || m.pi > 6 ? '–' : m.pi.toFixed(1)), it('Heart rate', `${this.study.hr}`));
    this.note.textContent = none ? (N ? 'No flow found here.' : 'No signal at this depth.') : off ? 'The wall filter is hiding slow flow. Lower it before you call this artery blocked.' : low ? 'The wall filter is hiding the slow part of the wave. Lower it.' : cut ? 'The wave wraps past the edge of the screen. Raise the scale or move the baseline.' : N && this.given ? 'The machine is set as it was for the report.' : N && this.set > 60 ? `An angle above 60° gives a false high speed. At ${this.set}° small errors matter a lot.` : N && Math.abs(this.set - this.neck.angle()) > 4 ? 'The green line does not follow the artery, so the speed is wrong.' : N && this.size > 5 ? 'A large sample fills the clear window, even without disease.' : N ? 'Speeds in cm/s.' : 'Speeds in cm/s. Mean is the time-averaged maximum (TAMMV).'; this.tc.setAttribute('aria-label', `Doppler trace of the ${this.blind && BLIND[this.site] ? BLIND[this.site].toLowerCase() : nameOf(this.key()).replace(/^[RL]/, c => c.toLowerCase())}. ${none || off ? 'No signal.' : cut ? 'The wave wraps past the edge.' : `${m.psv < 0 ? 'Below' : 'Above'} the baseline, peak ${num(m.psv)}, end diastolic ${num(m.edv)}, mean ${num(m.mean)} centimeters per second.`} Tap to read a speed.`); this.note.classList.toggle('warn', cut || off || low || (N && !none && !this.given && (this.set > 60 || Math.abs(this.set - this.neck.angle()) > 4)));
  }
  save() { if (this.m.off) { this.note.textContent = 'The wall filter hides this flow. Lower the filter first, then save.'; return; } if (this.m.cut) { this.note.textContent = 'The peak is off the scale. Raise the scale first, then save.'; return; } if (isNeck(this.site) && Math.abs(this.set - this.neck.angle()) > 4) { this.note.textContent = 'Align the angle with the artery first, then save.'; return; } this.on.save?.(this.key(), this.m, this); }
  tick(t, still) { if (!this.study || !this.tc.offsetWidth) return; if (!still) this.tr.run(t); if (isNeck(this.site) && (!this.last || t - this.last > .055 || t < this.last)) { this.last = t; this.neck.draw(this.tr.frozen ? this.tr.t : t, this.set); } if (this.sound.on && !this.tr.frozen) this.sound.feed(t, () => this.now, this.tr.lo, this.tr.hi); }
}
