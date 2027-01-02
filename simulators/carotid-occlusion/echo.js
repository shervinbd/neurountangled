import { measure } from './wave.js?v=20261231side';
import { Trace, NICE } from './trace.js?v=20261231side';
import { Neck, SIZE } from './neck.js?v=20261231side';
import { study } from './model.js?v=20261231side';
import { el, btn, press, num, put } from './dom.js?v=20261231side';
/* The ultrasound: color picture of the bifurcation and the wave under the sample. */
const SITES = [['cca', 'Common'], ['ica', 'Internal, at its start'], ['icad', 'Internal, higher up'], ['eca', 'External']], USUAL = 11, SLOW = 2.4;
export class Echo {
  constructor(box, o = {}) {
    this.o = o; this.c = el('canvas', { className: 'us', role: 'img', tabIndex: 0, ariaLabel: 'Color ultrasound of the carotid bifurcation. Tap an artery to put the sample there.' }); this.neck = new Neck(this.c); this.slow = false; this.tc = el('canvas', { className: 'tr', role: 'img', ariaLabel: 'Flow speed over time' });
    this.sd = [btn('Right', () => this.pick('R')), btn('Left', () => this.pick('L'))]; this.fl = [btn('Usual', () => this.sens(false)), btn('Slow flow', () => this.sens(true))]; this.st = SITES.map(([id, n]) => btn(n, () => { this.neck.go(id); this.aim(); }, '', { value: id })); this.rd = el('p', { className: 'rd', role: 'status' });
    box.replaceChildren(el('div', { className: 'bar' }, el('div', { className: 'seg', role: 'group', ariaLabel: 'Patient side' }, this.sd), el('div', { className: 'seg', role: 'group', ariaLabel: 'Color setting' }, this.fl)), el('div', { className: 'usg' }, el('div', {}, this.c, el('p', { className: 'cap', textContent: 'The head is to the left. Tap an artery to move the sample.' })), el('div', {}, this.tc, this.rd)), el('div', { className: 'seg sites', role: 'group', ariaLabel: 'Sample place' }, this.st));
    this.tr = new Trace(this.tc, () => this.now); this.tr.t = 30; this.c.onpointerdown = e => { const r = this.c.getBoundingClientRect(); this.neck.pick((e.clientX - r.left) / r.width * SIZE[0], (e.clientY - r.top) / r.height * SIZE[1]); this.aim(); };
    this.c.onkeydown = e => { const d = { ArrowLeft: -10, ArrowRight: 10 }[e.key]; if (!d) return; e.preventDefault(); this.neck.gx = Math.max(Math.max(8, this.neck.gt.a), Math.min(Math.min(SIZE[0] - 8, this.neck.gt.b), this.neck.gx + d)); this.aim(); };
    new ResizeObserver(() => { if (this.s && this.tc.offsetWidth && this.tr.size()) this.tr.fill(); }).observe(this.tc);
  }
  load(pt, keepView) { this.pt = pt; this.s = study(pt); if (!keepView) { this.slow = false; this.side = this.o.blind ? 'R' : pt.side; this.at = 'ica'; } else if (!this.o.blind) this.side = pt.side; this.pick(this.side); this.sens(this.slow, true); }
  pick(s) { this.side = s; this.neck.set(this.s, s, 'bif'); this.neck.go(this.at || 'ica'); press(this.sd[0], s === 'R'); press(this.sd[1], s === 'L'); this.aim(); }
  sens(v, quiet) { this.slow = v; this.neck.floor = v ? SLOW : USUAL; press(this.fl[0], !v); press(this.fl[1], v); if (!quiet && v) this.o.used?.('slow'); this.aim(); }
  aim() {
    const q = this.neck.flowAt(); this.at = q.id; const m = measure(q.f, this.s.hr), wall = this.slow ? 3 : 12, top = Math.max(Math.abs(m.max || 0), Math.abs(m.min || 0)), none = m.none || top < 4, hid = !none && top <= wall + 6; this.now = { hr: this.s.hr, wall, tap: false, flows: [{ id: q.id, w: 1, turb: q.turb, fill: Math.min(.9, .06 + q.turb * .5), f: q.f }] };
    const hi = Math.max(40, (m.max || 0) * 1.2), lo = Math.min(-hi * .2, (m.min || 0) * 1.2), span = NICE.concat(600).find(n => n >= hi - lo) || 600; this.tr.lo = lo; this.tr.hi = lo + span; if (this.tc.offsetWidth) { this.tr.size(); this.tr.fill(); }
    for (const b of this.st) press(b, b.value === q.id); this.m = m; put(this.rd, none ? 'No flow found here.' : hid ? 'No flow found at this setting.' : el('span', {}, el('b', { textContent: num(m.psv) }), ' cm/s peak, ', el('b', { textContent: num(m.edv) }), ' cm/s at the end of the beat')); this.o.used?.('echo');
  }
  tick(now) { if (!this.s || !this.c.offsetWidth) return; if (this.tr.canvas.offsetWidth) this.tr.run(now); if (!this.last || now - this.last > .055 || now < this.last) { this.last = now; this.neck.draw(now, this.neck.angle()); } }
  show(at, view = {}) { if (view.slow != null) this.sens(view.slow, true); if (view.side) this.pick(view.side); this.neck.go(at); this.aim(); }
}
