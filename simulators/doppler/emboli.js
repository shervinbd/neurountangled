import { Trace } from './trace.js?v=20261230b';
import { mmode } from './head.js?v=20261230b';
import { locator } from './locate.js?v=20261230b';
import { B } from './studies.js?v=20261230b';
import { $, el, put, btn, press } from './dom.js?v=20261230b';
/* Emboli watching and the bubble test. Events are laid out in time before a run starts, then drawn and heard by the same wave engine. */
const R = (a, b) => a + Math.random() * (b - a);
export function plan(len = 45, rnd = Math.random) { /* emboli and artifacts, never closer than 2.2 s */
  const r = (a, b) => a + rnd() * (b - a), nE = 5 + (rnd() * 4 | 0), nA = 3 + (rnd() * 3 | 0), n = nE + nA, gap = (len - 5) / n, kinds = [...Array(nE).fill('emb'), ...Array(nA).fill('art')]; for (let i = n - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
  return kinds.map((k, i) => ev(k, 2.5 + i * gap + r(0, Math.max(0, gap - 2.2)), r));
}
function ev(kind, t, r = R) { return kind === 'art' ? { kind, t, dur: r(.22, .5) } : { kind, t, dur: r(.05, .14), v: r(35, 78), db: r(12, 19), w: r(3.5, 6), from: 64, to: 42 }; }
/* presses count within 1.6 s after the event starts; each event once */
export function mark(evs, taps) { const used = new Set(), res = taps.map(t => { const i = evs.findIndex((e, k) => !used.has(k) && t >= e.t - .05 && t <= e.t + 1.6); if (i >= 0) used.add(i); return { t, hit: i >= 0 && evs[i].kind === 'emb', art: i >= 0 && evs[i].kind === 'art' }; }); return { taps: res, found: res.filter(x => x.hit).length, of: evs.filter(e => e.kind === 'emb').length, fooled: res.filter(x => x.art).length, empty: res.filter(x => !x.hit && !x.art).length, miss: evs.filter((e, k) => e.kind === 'emb' && !used.has(k)) }; }
export const BANDS = [['None', 0, 0, 'No shunt found', '0'], ['1 to 10', 1, 10, 'Small', 'I'], ['11 to 30', 11, 30, 'Moderate', 'II'], ['31 to 100', 31, 100, 'Large', 'III'], ['More than 100, or a curtain', 101, 9999, 'Very large', 'IV or V']];
export const band = n => BANDS.findIndex(b => n >= b[1] && n <= b[2]);
export class Emboli {
  constructor(sound, clock) {
    this.sound = sound; this.clock = clock; this.evs = []; this.st = B.normal(74); this.st.R.mca = { psv: 92, edv: 38, dir: 1 }; this.tr = new Trace($('etr'), t => this.at(t), { hot: true, lo: -60, hi: 140, secs: 6 });
    this.tr.mode = mmode(this.st, 'R', 'temple', t => this.near(t)); this.tr.mlabels = (g, w, h) => { g.fillStyle = '#ffe27a'; g.fillRect(0, h * (52 - 34) / 48, w, 1.3); g.fillStyle = '#9fb7bb'; g.fillText('52', w + 8, h * (52 - 34) / 48); }; this.tr.W = 0; this.tr.t = 60;
    const lo = locator(); lo.show('temple', 'R', 0, 'Right temple, held by a headframe.'); $('etr').parentNode.append(lo); this.kind = 'watch'; for (const b of $('ekind').children) b.onclick = () => { this.stop(); this.kind = b.value; this.show(); };
    addEventListener('keydown', e => { if (e.code === 'Space' && this.run && this.kind === 'watch' && !$('p-emboli').hidden) { e.preventDefault(); this.tap(); } });
    new ResizeObserver(() => { if ($('etr').offsetWidth && this.tr.size()) this.tr.fill(); }).observe($('etr')); this.sn = $('esnd'); this.sn.onclick = () => { sound.on ? sound.stop() : sound.start(); this.sync(); }; this.show();
  }
  sync() { press(this.sn, this.sound.on); }
  near(t) { return this.evs.filter(e => t > e.t - .2 && t < e.t + (e.dur || .1) * 2 + .1); }
  strain(t) { if (!this.val) return 1; const x = t - this.val; return x < 0 ? 1 : x < 10 ? 1 - .38 * Math.min(1, x / 3) : x < 14 ? 1.22 : x < 18 ? 1.08 : 1; }
  at(t) { const k = this.strain(t), f = this.st.R.mca; return { hr: 74, ev: this.near(t), flows: [{ w: 1, fill: .62, turb: .04, f: { ...f, psv: f.psv * k, edv: f.edv * k } }] }; }
  sample(kind) { this.stop(); this.sound.start(); this.sync(); const n = this.clock(); this.evs = [0, 1.5, 3].map(d => ev(kind, n + .7 + d)); this.view(); $('emsg').textContent = kind === 'emb' ? 'Three emboli are coming. Each is a short bright mark on one side of the baseline, with a chirp. In the depth picture it slants.' : 'Three artifacts are coming. Each spreads to both sides of the baseline and to every depth at the same instant, with a thud.'; }
  stop() { this.run = null; this.evs = []; this.val = null; }
  show() {
    for (const b of $('ekind').children) press(b, b.value === this.kind); this.sync(); const p = $('epanel');
    if (this.kind === 'watch') { put(p, el('h2', { textContent: 'Catch the emboli' }), el('p', { textContent: 'The probe watches the right MCA of a man with a recently symptomatic right carotid plaque. Press the button, or the space bar, each time an embolus passes. Ignore artifacts. All signals here are made by computer.' }), el('div', { className: 'btns' }, btn('Show me an embolus', () => this.sample('emb')), btn('Show me an artifact', () => this.sample('art'))), el('div', { className: 'btns' }, btn('Start 45 seconds', () => this.watch(), 'go')), el('p', { id: 'emsg', role: 'status' })); }
    else { this.pick = [[0, 0], [0, 4], [0, 7], [2, 19], [3, 24], [9, 62], [14, 85], [40, 210], [120, 380]][Math.random() * 9 | 0]; this.did = {}; put(p, el('h2', { textContent: 'Is there a right-to-left shunt?' }), el('p', { textContent: 'A 41-year-old woman had a stroke with no cause found. One mL of air is shaken with 9 mL of saline and goes into an arm vein. Bubbles are caught by the lungs unless blood can cross from right to left, so any that reach the MCA took a shortcut.' }), el('div', { className: 'btns' }, btn('Inject at rest', () => this.inject('rest'), 'go'), btn('Inject with a strain', () => this.inject('val'), 'go')), el('p', { id: 'emsg', role: 'status' }), el('div', { id: 'eask' })); }
  }
  view() { if (innerWidth < 900) $('etr').scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  watch() { this.stop(); this.sound.start(); this.sync(); const n = this.clock(); this.t0 = n + .5; this.evs = plan().map(e => ({ ...e, t: e.t + this.t0 })); this.run = { taps: [], end: this.t0 + 46 }; put($('epanel'), el('h2', { textContent: 'Watching the right MCA' }), el('p', { id: 'eleft', className: 'big' }), btn('Embolus', () => this.tap(), 'go huge', { id: 'etap' }), el('p', { id: 'emsg', role: 'status' })); $('etap').focus({ preventScroll: true }); this.view(); }
  tap() { this.run.taps.push(this.clock()); $('emsg').textContent = `Marked ${this.run.taps.length}`; }
  finish() {
    const r = mark(this.evs, this.run.taps), L = 46, e0 = this.evs, t0 = this.t0; this.run = null; const at = t => `${Math.max(0, Math.min(100, (t - t0) / L * 100))}%`;
    const line = el('div', { className: 'line', role: 'img', ariaLabel: 'Timeline of emboli, artifacts and your marks' }, e0.map(e => { const i = el('i', { className: e.kind, title: e.kind === 'emb' ? 'Embolus' : 'Artifact' }); i.style.left = at(e.t); return i; }), r.taps.map(x => { const i = el('i', { className: 'tap' + (x.hit ? '' : ' off') }); i.style.left = at(x.t); return i; }));
    const good = r.found === r.of && !r.fooled && !r.empty; put($('epanel'), el('h2', { textContent: `You caught ${r.found} of ${r.of} emboli` }), el('p', { textContent: good ? 'No false marks. Well listened.' : `${r.fooled ? `${r.fooled} of your marks ${r.fooled > 1 ? 'were artifacts' : 'was an artifact'}. ` : ''}${r.empty ? `${r.empty} of your marks had nothing there. ` : ''}${!r.fooled && !r.empty ? 'No false marks. ' : ''}` }), el('div', { className: 'lrow' }, el('b', { textContent: 'Emboli' }), el('b', { className: 'a', textContent: 'Artifacts' }), el('b', { className: 't', textContent: 'Your marks' })), line,
      el('p', { textContent: 'Emboli here mean the plaque is active. In people with 70% or more carotid stenosis and no symptoms, those with emboli on Doppler had an ipsilateral stroke rate of 3.6% a year, against 0.7% without. Real recordings last about an hour, and automatic counters are not good enough to replace a person. Doppler does not reliably tell a gas bubble from a solid clot. This is a listening exercise, not training for clinical monitoring.' }), el('div', { className: 'btns' }, btn('Go again', () => this.watch(), 'go'), btn('Hear the examples', () => this.show())));
    this.evs = [];
  }
  inject(how) {
    this.stop(); this.sound.start(); this.sync(); const n = this.clock(), c = this.pick[how === 'rest' ? 0 : 1], m = c; this.val = how === 'val' ? n + 5 : null; const s0 = n + (how === 'val' ? 15.4 : 7), spread = c > 100 ? 7 : 9; this.evs = Array.from({ length: m }, () => { const x = (Math.random() + Math.random() * Math.random()) / 2; return { ...ev('emb', s0 + x * spread), db: R(9, 16), v: R(25, 85) }; }).sort((a, b) => a.t - b.t);
    this.run = { inj: how, start: n, end: Math.max(n + (how === 'val' ? 25 : 18)) }; put($('eask')); this.view();
  }
  ask() {
    const how = this.run.inj; this.run = null; this.did[how] = 1; $('emsg').textContent = how === 'rest' ? 'Recording at rest is done.' : 'Recording with the strain is done.'; if (!this.did.val) { put($('eask'), el('p', { textContent: this.did.rest ? 'Now repeat with the strain. It raises pressure in the right side of the heart when she lets go and can open a flap.' : '' })); return; }
    const c = this.pick[1], a = band(c); put($('eask'), el('h3', { textContent: 'How many bubbles reached the MCA with the strain?' }), el('div', { className: 'opts' }, BANDS.map((b, i) => btn(b[0], () => { const ok = i === a; put($('eask'), el('div', { className: 'fb ' + (ok ? 'ok' : 'no') }, el('b', { textContent: ok ? 'Right' : `Not quite. It was ${c ? c : 'none'}` }), el('p', { textContent: `${c} with the strain and ${this.pick[0]} at rest. Spencer grade ${b === BANDS[a] ? b[4] : BANDS[a][4]}. ${c === 0 ? 'A good strain and a good window are needed before you call it negative.' : c > 30 ? 'More than 30 is a large shunt and goes with a wide opening on echo.' : 'This is a small shunt. One this size is common in healthy people, so look for other causes too.'}` })), el('p', { textContent: 'The test finds a shunt but does not show where it is. Bubbles at rest or arriving late can also come from the lungs. An echocardiogram looks at the heart.' }), btn('Another patient', () => this.show(), 'go')); }))));
  }
  tick(t, still) {
    if (!$('etr').offsetWidth) return; if (!still || this.evs.length) this.tr.run(t); if (this.sound.on) this.sound.feed(t, x => this.at(x), -60, 140);
    if (!this.run) return; if (this.kind === 'watch') { const s = Math.max(0, Math.ceil(this.run.end - t)); if ($('eleft').textContent !== `${s} seconds left`) $('eleft').textContent = `${s} seconds left`; if (t > this.run.end) this.finish(); }
    else { const x = t - this.run.start, m = this.run.inj === 'rest' ? (x < 6 ? 'Saline is in. Watch the trace.' : 'Watch and count.') : x < 5 ? 'Saline is in. Strain starts in a moment.' : x < 15 ? `Straining. Flow falls as pressure in the chest rises. ${Math.ceil(15 - x)}` : 'She lets go. Watch and count.'; if ($('emsg').textContent !== m) $('emsg').textContent = m; if (t > this.run.end) this.ask(); }
  }
}
