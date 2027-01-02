/* One mock code stroke for a team: the instructor's phone or computer leads, one big screen shows the patient, and every phone has a role.
   All the rules are here, with no Cloudflare code, so the same file runs on the server and in the tests.
   The server knows nothing about the patient. It keeps the clock and a numbered list of what was pressed, and every screen works out the same patient from that list (assets/mock/team.js).
   Time counts in tenths of a minute of the code, as whole numbers, so that every screen gets exactly the same result.
   A nickname is the only thing that the team types. The instructor can also write a surprise in their own words. okDo() lets through short names of actions and a few numbers and choices.
   store: { load(), save(state), clear() }. conns(): the open connections, each with id, who, send(object) and close() */
export const LIMIT = { idle: 60 * 60e3, most: 5 * 3600e3, people: 60, screens: 6, log: 900, message: 600, setup: 7000, own: 120, host: 4000, person: 1500, screen: 60 };
export const ROLES = ['lead', 'nurse', 'scan', 'pharm', 'family', 'watch'];
/* Who gets which role when they come in. With two people, one leads and one is the nurse, and the page gives them the work of the empty roles */
const SEATS = ['lead', 'nurse', 'scan', 'pharm', 'family', 'watch', 'nurse', 'scan', 'pharm', 'watch', 'lead'];
export const PACES = [6, 12, 20]; // seconds for one minute of the code
const ID = /^[a-z0-9-]{1,14}$/, KEYS = { drug: v => v === 'tnk' || v === 'alt', goal: v => v === '175' || v === '135', mg: v => typeof v === 'number' && v > 0 && v <= 200, n: v => Number.isInteger(v) && v >= 0 && v < 2000, z: v => Number.isInteger(v) && v >= 0 && v < 100 };
/* Only the instructor may send these: numbers for the monitor, and a surprise in their own words for one role or for everyone */
const num = v => Number.isInteger(v) && v >= 0 && v <= 300, HOST = { a: num, b: num, h: num, x: num, r: num, to: v => ROLES.includes(v), s: v => typeof v === 'string' && v.length > 0 && v.length <= LIMIT.own };
const okDo = (id, o, host) => typeof id === 'string' && ID.test(id) && (o === undefined || o && typeof o === 'object' && !Array.isArray(o) && Object.entries(o).every(([k, v]) => Object.hasOwn(KEYS, k) ? KEYS[k](v) : host && Object.hasOwn(HOST, k) && HOST[k](v)));
export const clean = (t, most = 20) => String(t ?? '').normalize('NFC').replace(/[\p{C}\p{Z}\s]+/gu, ' ').trim().slice(0, most);

/* The instructor's own version of a patient. The pages know what it means and check it (assets/mock/yours.js). Here it only has to be small and plain: words, numbers and lists */
const plainly = (v, d = 0) => typeof v === 'string' ? clean(v, 400) : typeof v === 'number' && Number.isFinite(v) || typeof v === 'boolean' ? v : d > 3 || !v || typeof v !== 'object' ? null : Array.isArray(v) ? v.slice(0, 40).map(x => plainly(x, d + 1)) : Object.fromEntries(Object.entries(v).filter(([k]) => /^[a-z]{1,12}$/.test(k)).slice(0, 40).map(([k, x]) => [k, plainly(x, d + 1)]));
export const own = v => { if (!v || typeof v !== 'object' || Array.isArray(v)) return null; const o = plainly(v); return JSON.stringify(o).length > LIMIT.setup ? null : o; };

export class Mock {
  constructor(store, conns) { this.store = store; this.conns = conns; this.s = store.load() || null; }
  /* false when this code is taken */
  create(keyHash, now = Date.now()) { if (this.s) return this.s.keyHash === keyHash; this.s = { keyHash, born: now, last: now, phase: 'wait', case: 'pressure', run: 0, pace: 12, on: false, t: 0, at: now, people: [], next: 1, log: [] }; this.save(); return true; }
  get ends() { return this.s ? Math.min(this.s.last + LIMIT.idle, this.s.born + LIMIT.most) : 0; }
  save() { this.store.save(this.s); }
  /* the clock of the code, in tenths of a minute */
  clock(now) { const s = this.s; return s.on ? s.t + (now - s.at) / (s.pace * 100) : s.t; }
  hold(now) { this.s.t = this.clock(now); this.s.at = now; }
  here() { return new Set(this.conns().filter(c => c.who?.role === 'person').map(c => c.who.i)); }
  count(role) { return this.conns().filter(c => c.who?.role === role).length; }
  people() { const on = this.here(); return this.s.people.map(p => ({ i: p.i, name: p.name, role: p.role, here: on.has(p.i) })); }
  head(now) { const s = this.s; return { phase: s.phase, case: s.case, run: s.run, pace: s.pace, on: s.on, clock: Math.round(this.clock(now) * 100) / 100, people: this.people() }; }
  state(c, now = Date.now()) { return { t: 'state', ...this.head(now), log: this.s.log, mine: this.s.mine ?? null, me: c.who.i ?? null }; }
  tell(m) { for (const c of this.conns()) if (c.who) c.send(m); }
  news(now) { this.tell({ t: 'head', ...this.head(now) }); }
  all(now) { for (const c of this.conns()) if (c.who) c.send(this.state(c, now)); }

  /* The first message of a connection: { who } or { error } */
  hello(m, keyHash) {
    const s = this.s; if (!s) return { error: 'gone' };
    if (m.t === 'host') return s.keyHash === keyHash ? { who: { role: 'host' } } : { error: 'key' };
    if (m.t === 'screen') return this.count('screen') >= LIMIT.screens ? { error: 'full' } : { who: { role: 'screen' } };
    if (m.t !== 'join' || typeof m.token !== 'string' || !/^[\w-]{16,64}$/.test(m.token)) return { error: 'bad' };
    let p = s.people.find(p => p.token === m.token);
    if (!p) {
      const name = clean(m.name); if (!name) return { error: 'name' }; if (s.people.length >= LIMIT.people) return { error: 'full' };
      p = { i: s.next++, token: m.token, name, role: this.seat() }; s.people.push(p); this.save();
    }
    return { who: { role: 'person', i: p.i } };
  }
  seat() { const left = this.s.people.map(p => p.role), on = Array.isArray(this.s.mine?.roles) ? this.s.mine.roles : ROLES; for (const r of SEATS) { if (!on.includes(r) && r !== 'lead') continue; const k = left.indexOf(r); if (k < 0) return r; left.splice(k, 1); } return on.includes('watch') ? 'watch' : on.find(r => r !== 'lead' && r !== 'family') || 'lead'; }
  /* c: the connection, once hello() has let it in */
  enter(c, now = Date.now()) {
    for (const x of this.conns()) if (x.id !== c.id && (c.who.role === 'host' && x.who?.role === 'host' || c.who.role === 'person' && x.who?.i === c.who.i)) { x.send({ t: 'error', error: 'moved' }); x.close(); } // the page that was opened last goes on
    c.send(this.state(c, now)); this.news(now);
  }
  left(now = Date.now()) { if (this.s) this.news(now); }

  act(c, m, now = Date.now()) {
    const s = this.s; if (!s || !c.who) return; const host = c.who.role === 'host', me = c.who.role === 'person' && s.people.find(p => p.i === c.who.i);
    if (m.t === 'again') return c.send(this.state(c, now));
    if (host) {
      if (m.t === 'end') return this.end();
      const p = s.people.find(p => p.i === m.i);
      if (m.t === 'case' && s.phase === 'wait' && typeof m.id === 'string' && ID.test(m.id)) { s.case = m.id; s.mine = own(m.mine); s.last = now; this.save(); return this.all(now); }
      else if (m.t === 'pace' && PACES.includes(m.pace)) { this.hold(now); s.pace = m.pace; }
      else if (m.t === 'role' && p && ROLES.includes(m.role)) p.role = m.role;
      else if (m.t === 'out' && p) { s.people.splice(s.people.indexOf(p), 1); for (const x of this.conns()) if (x.who?.i === p.i) { x.send({ t: 'error', error: 'out' }); x.close(); } }
      else if (m.t === 'start' && s.phase === 'wait') Object.assign(s, { phase: 'run', run: s.run + 1, on: true, t: 0, at: now, log: [] });
      else if (m.t === 'on' && s.phase === 'run' && typeof m.on === 'boolean') { this.hold(now); s.on = m.on; }
      else if (m.t === 'skip' && s.phase === 'run' && Number.isInteger(m.by) && m.by > 0 && m.by <= 300) { this.hold(now); s.t += m.by; }
      else if (m.t === 'stop' && s.phase === 'run') { this.hold(now); Object.assign(s, { phase: 'over', on: false }); }
      else if (m.t === 'new' && s.phase === 'over') Object.assign(s, { phase: 'wait', on: false, t: 0, log: [] });
      else if (m.t === 'do' && s.phase === 'run') return this.add(0, m, now);
      else return;
      s.last = now; this.save(); return ['start', 'new'].includes(m.t) ? this.all(now) : this.news(now);
    }
    if (!me) return;
    if (m.t === 'role' && ROLES.includes(m.role) && s.phase !== 'over') { me.role = m.role; s.last = now; this.save(); this.news(now); }
    if (m.t === 'do' && s.phase === 'run') this.add(me.i, m, now);
  }
  /* An entry is [time, who, action, choice]. who is 0 for the instructor. run: a press that was meant for the patient before is dropped */
  add(i, m, now) {
    const s = this.s; if (i === 0 && typeof m.o?.s === 'string') m.o.s = clean(m.o.s, LIMIT.own);
    if (!s.on && i || m.run !== s.run || !okDo(m.id, m.o, i === 0) || s.log.length >= LIMIT.log) return;
    const e = [Math.floor(this.clock(now)), i, m.id, ...(m.o ? [m.o] : [])]; s.log.push(e); s.last = now; this.save();
    this.tell({ t: 'add', n: s.log.length, run: s.run, e, clock: Math.round(this.clock(now) * 100) / 100 });
  }
  end() { for (const c of this.conns()) { c.send({ t: 'ended' }); c.close(); } this.s = null; this.store.clear(); return 'end'; }
  /* When the alarm rings: the time of the next one, or 0 when it is over */
  ring(now = Date.now()) { if (this.s && this.ends > now + 1000) return this.ends; this.end(); return 0; }
}
