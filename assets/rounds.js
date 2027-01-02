/* Runs first in a simulator while a teaching session is on. The teacher's copy says what was tapped, and a learner's copy does the same tap in its own simulator.
   So no picture is sent: a tap is about 40 bytes. bar.js loads this file only inside the page rounds/, whose rounds-page.js keeps the connection and is spoken to through
   R = { role, seed, steps, step(n, s), ready(), again(), alone(), take(message) }. Text that someone types is never copied. */
(() => {
  const R = window.roundsLive; if (!R) return; const teacher = R.role === 'teacher', { seed } = R;
  // Both copies draw the same "random" numbers. Every tap starts a new row of them, so that an animation in between does not matter
  let r = seed; const deal = n => { r = (seed + n * 7919) >>> 0; }; Math.random = () => { r = (r + 0x6D2B79F5) >>> 0; let t = r; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  // Nothing that happens in a session is written into anyone's own progress, and both copies start from the same clean page
  window.roundsSeed = seed; // for a page that shuffles by the clock
  const M = new Map(), store = { getItem: k => M.has(k) ? M.get(k) : null, setItem: (k, v) => { M.set(String(k), String(v)); }, removeItem: k => { M.delete(k); }, clear: () => M.clear(), key: i => [...M.keys()][i] ?? null, get length() { return M.size; } };
  try { Object.defineProperty(window, 'localStorage', { value: store, configurable: true }); } catch { /* keeps its own */ }
  if (!teacher) { // ten phones must not talk at once
    const css = document.createElement('style'); css.textContent = '#mute,#voice,#neurountangled-muted{display:none!important}'; document.head.append(css);
    const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { this.muted = true; return play.call(this); };
    if (window.speechSynthesis) speechSynthesis.speak = u => setTimeout(() => u.onend?.(new Event('end')), 1500);
    const C = window.AudioContext; if (C) { const get = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'destination').get, mute = new WeakMap(); Object.defineProperty(BaseAudioContext.prototype, 'destination', { get() { if (!mute.has(this)) { const g = this.createGain(); g.gain.value = 0; g.connect(get.call(this)); mute.set(this, g); } return mute.get(this); } }); }
  }
  const PRESS = 'button,a,summary,label,select,input,textarea,option,[role=button],[role=tab],[role=radio],[role=checkbox],[role=option]';
  /* An element as its nearest id and then child numbers, such as "panel/2/0" */
  const path = e => { const P = []; for (; e && e !== document.body; e = e.parentElement) { if (e.id && /^[\w:.-]+$/.test(e.id) && document.getElementById(e.id) === e) return [e.id, ...P].join('/'); if (!e.parentElement) return null; P.unshift([...e.parentElement.children].indexOf(e)); } return ['', ...P].join('/'); };
  const at = p => { const [id, ...k] = p.split('/'); let e = id ? document.getElementById(id) : document.body; for (const i of k) e = e?.children[i]; return e || null; };
  const say = e => { const t = (e.textContent || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 60); let h = 7; for (const c of t) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return h; };
  const round = x => Math.round(x * 1e4) / 1e4, is3d = e => e.tagName === 'CANVAS';
  // On a 3D picture a point is measured from the middle in heights, because the camera shows the same height on every phone. Elsewhere it is a share of the box
  const rel = (e, x, y) => { const b = e.getBoundingClientRect(); return is3d(e) ? [round((x - b.x - b.width / 2) / b.height), round((y - b.y) / b.height)] : [round((x - b.x) / (b.width || 1)), round((y - b.y) / (b.height || 1))]; };
  const abs = (e, x, y) => { const b = e.getBoundingClientRect(); return is3d(e) ? [b.x + b.width / 2 + x * b.height, b.y + y * b.height] : [b.x + x * b.width, b.y + y * b.height]; };
  const ours = e => !e?.closest || e.closest('#neurountangled-bar,#neurountangled-strip,#neurountangled-muted,#mute,#voice');

  /* ---------- doing the steps: a learner always, and the teacher's own page after it was closed ---------- */
  let seen = 0, alone = false, hold = false, acting = false, queue = [], busy = false, lost = 0;
  // Catching up runs the simulator's timers faster, and keeps the teacher's pauses in proportion, so that an answer that the teacher waited for also appears here
  const FAST = 15, timer = window.setTimeout.bind(window); let fast = false; window.setTimeout = (f, ms, ...a) => timer(f, fast ? ms / FAST : ms, ...a);
  const wait = ms => new Promise(r => timer(r, ms)), until = async (f, ms) => { for (const end = Date.now() + ms; Date.now() < end; await wait(50)) { const x = f(); if (x) return x; } return null; };
  const fire = (e, type, x, y, buttons, C = PointerEvent) => e.dispatchEvent(new C(type, { bubbles: true, cancelable: true, composed: true, view: window, clientX: x, clientY: y, button: 0, buttons, pointerId: 77, pointerType: 'mouse', isPrimary: true, detail: 1 }));
  for (const k of ['setPointerCapture', 'releasePointerCapture']) { const f = Element.prototype[k]; Element.prototype[k] = function (id) { if (id !== 77) return f.call(this, id); }; } // a copied finger cannot be captured
  const has = Element.prototype.hasPointerCapture; Element.prototype.hasPointerCapture = function (id) { return id === 77 || has.call(this, id); };
  const press = f => { acting = true; try { f(); } finally { acting = false; } }; // a checkbox answers a copied tap with an event that looks like the learner's own
  async function act(s, quick) {
    const [k, p, a, b, c] = s, e = await until(() => { const e = at(p); return e && !e.disabled && e; }, k === 's' || k === 'i' ? 300 : 8000); if (!e) return k === 's' || k === 'i';
    if (k === 'c') { hold = false; if (a && say(e) !== a) await until(() => say(at(p) || e) === a, 1500); const t = at(p) || e; if (typeof t.click === 'function' && b === undefined) press(() => t.click()); else { const [x, y] = abs(t, b, c); fire(t, 'click', x, y, 0, MouseEvent); } }
    if (k === 'v') { if (e.tagName === 'SELECT') e.selectedIndex = a; else e.value = a; e.dispatchEvent(new Event('input', { bubbles: true })); if (b) e.dispatchEvent(new Event('change', { bubbles: true })); }
    if (k === 'p') { const [x, y] = abs(e, b, c), n = ['down', 'move', 'up', 'cancel'][a]; fire(e, 'pointer' + n, x, y, a < 2 ? 1 : 0); fire(e, 'mouse' + (a > 1 ? 'up' : n), x, y, a < 2 ? 1 : 0, MouseEvent); }
    if (k === 'w') { const [x, y] = abs(e, a, b); e.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, clientX: x, clientY: y, deltaY: c })); }
    if (k === 's' && !hold) { const q = e.getBoundingClientRect(); scrollTo({ top: scrollY + q.y + a * q.height - innerHeight * .35, behavior: quick ? 'instant' : 'smooth' }); }
    if (k === 'i' && !hold) e.scrollTop = a * (e.scrollHeight - e.clientHeight);
    return true;
  }
  async function run() {
    if (busy) return; busy = true;
    if (document.readyState !== 'complete') await new Promise(r => addEventListener('load', r, { once: true }));
    if (/[?&](go|open)=/.test(location.search)) await until(() => document.documentElement.dataset.opened, 20000);
    if (/vascular-territories|stroke-recovery/.test(location.pathname)) await until(() => window.sim, 90000); // these start over once the brain has arrived, as open-place.js knows
    while (queue.length && !alone) { if (queue.length > 3) fast = true; const quick = fast, [n, s, t] = queue.shift(); if (n <= seen) continue; deal(n); try { if (!await act(s, quick)) lost++; } catch (e) { lost++; console.warn('rounds', s, e); } seen = n; if (s[0] === 'c') await wait(!quick ? 30 : Math.max(250, Math.min(9000, ((queue[0]?.[2] ?? 0) - t) * 100 || 0) / FAST)); }
    fast = false;
    document.documentElement.dataset.rounds = `${seen}/${lost}`; busy = false; R.ready();
  }

  /* ---------- the teacher: every tap becomes a step ---------- */
  if (teacher) {
    let live = !R.steps.length; const go = s => { if (s[1] == null || !live) return; seen++; deal(seen); R.step(seen, s); }, ready = R.ready; R.ready = () => { live = true; ready(); };
    let label = null, moved = 0, down = null, held = {};
    const later = (k, f, ms) => { if (held[k]) { held[k].f = f; return; } held[k] = { f }; timer(() => { const g = held[k].f; held[k] = null; g(); }, ms); };
    addEventListener('click', e => {
      if (!e.isTrusted || ours(e.target)) return; const b = e.target.closest(PRESS), t = b || e.target;
      if (b?.matches('select,option,textarea,input:not([type=checkbox],[type=radio],[type=button],[type=submit])')) return;
      if (label && label.control === t && Date.now() - moved < 60) return; // the click that a label passes on
      if (b?.tagName === 'LABEL') { label = b; moved = Date.now(); }
      if (b?.tagName === 'A' && b.getAttribute('href')?.[0] !== '#' && b.hasAttribute('href')) return; // it leaves this page
      if (b) go(['c', path(b), say(b)]); else go(['c', path(t), 0, ...rel(t, e.clientX, e.clientY)]);
    }, true);
    for (const [ev, last] of [['input', 0], ['change', 1]]) addEventListener(ev, e => {
      const t = e.target; if (!e.isTrusted || ours(t) || !t.matches?.('select,input[type=range]')) return; const f = () => go(['v', path(t), t.tagName === 'SELECT' ? t.selectedIndex : +t.value, last]); if (last) f(); else later('v', f, 90); }, true);
    const pt = (e, k) => go(['p', path(down.t), k, ...rel(down.t, e.clientX, e.clientY)]);
    addEventListener('pointerdown', e => { if (e.isTrusted && e.isPrimary && !ours(e.target) && !e.target.closest(PRESS)) { down = { t: e.target }; pt(e, 0); } }, true);
    addEventListener('pointermove', e => { if (down && e.isTrusted && e.isPrimary) later('p', () => { if (down) pt(e, 1); }, 90); }, true);
    for (const [x, k] of [['pointerup', 2], ['pointercancel', 3]]) addEventListener(x, e => { if (down && e.isTrusted && e.isPrimary) { if (k === 2) pt(e, 1); pt(e, k); down = null; } }, true); // a finger that scrolls the page is cancelled
    addEventListener('wheel', e => { if (e.isTrusted && e.defaultPrevented && !ours(e.target)) go(['w', path(e.target), ...rel(e.target, e.clientX, e.clientY), Math.sign(e.deltaY) * Math.min(200, Math.abs(e.deltaY))]); });
    addEventListener('scroll', e => { const t = e.target; if (t === document) later('s', () => { const y = innerHeight * .35, a = document.elementsFromPoint(innerWidth / 2, y).find(x => !ours(x) && getComputedStyle(x).position !== 'fixed'); if (a) go(['s', path(a), round((y - a.getBoundingClientRect().y) / (a.getBoundingClientRect().height || 1))]); }, 350);
      else if (t.scrollHeight > t.clientHeight + 4) later('i', () => go(['i', path(t), round(t.scrollTop / (t.scrollHeight - t.clientHeight))]), 350); }, { capture: true, passive: true });
    if (!live) { queue = R.steps; run(); } else ready();
    return;
  }

  /* ---------- a learner ---------- */
  R.take = m => {
    if (alone) return; const next = queue.at(-1)?.[0] ?? seen;
    if (m.t === 'state') queue.push(...m.steps.filter(x => x[0] > next)); else if (m.n > next + 1) return R.again(); else if (m.n > next) queue.push([m.n, m.s]);
    run();
  };
  // A tap of one's own means "let me look". Scrolling only waits for the teacher's next tap
  const mine = e => { if (e.isTrusted && !acting && !alone && !ours(e.target)) { alone = true; queue = []; R.alone(); } };
  for (const x of ['click', 'input']) addEventListener(x, mine, true); for (const x of ['wheel', 'touchmove']) addEventListener(x, e => { if (e.isTrusted) hold = true; }, { capture: true, passive: true });
  R.take({ t: 'state', steps: R.steps });
})();
