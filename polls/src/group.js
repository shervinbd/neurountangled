/* A group activity in class: "Localize it" (kind 'place'), where each team puts one mark on a brain, "Read the scan together" (kind 'scan'), where everyone taps the same picture,
   and "Spot the error" (kind 'text'), where everyone marks three lines of the same document.
   All the rules are here, with no Cloudflare code, so the same file runs on the server and in the tests.
   The server knows no answers. It keeps which patient or scan is open and where people tapped, as numbers, and every screen works out the rest (assets/group/score.js).
   Nobody types anything, not even a name. store: { load(), save(state), clear() }. conns(): the open connections, each with id, who, send(object) and close() */
export const LIMIT = { idle: 60 * 60e3, most: 5 * 3600e3, people: 300, rounds: 30, message: 300, host: 2000, person: 900 };
export const TEAMS = [2, 8], KINDS = ['place', 'scan', 'text'];
const ID = /^[a-zA-Z0-9-]{1,20}$/, ten = v => Math.round(v * 10) / 10;
/* where someone tapped: x, y and z in mm on the brain, x and y in percent of the picture, or 'none' for "I see nothing". In a document: the numbers of three lines */
const okAt = (kind, at) => kind === 'text' ? Array.isArray(at) && at.length === 3 && new Set(at).size === 3 && at.every(v => Number.isInteger(v) && v >= 0 && v < 40) : kind === 'scan' && at === 'none' || Array.isArray(at) && at.length === (kind === 'place' ? 3 : 2) && at.every(v => typeof v === 'number' && Number.isFinite(v) && (kind === 'place' ? Math.abs(v) <= 200 : v >= 0 && v <= 100));

export class Group {
  constructor(store, conns) { this.store = store; this.conns = conns; this.s = store.load() || null; }
  /* false when this code is taken */
  create(keyHash, now = Date.now()) { if (this.s) return this.s.keyHash === keyHash; this.s = { keyHash, born: now, last: now, kind: 'place', step: 'wait', at: 0, teams: 4, people: [], next: 1, rounds: [] }; this.save(); return true; }
  get ends() { return this.s ? Math.min(this.s.last + LIMIT.idle, this.s.born + LIMIT.most) : 0; }
  save() { this.store.save(this.s); }
  get round() { return this.s.rounds.at(-1); }
  here() { return new Set(this.conns().filter(c => c.who?.role === 'person').map(c => c.who.i)); }
  sizes(on = this.here()) { const n = Array(this.s.teams).fill(0); for (const p of this.s.people) if (on.has(p.i)) n[p.team]++; return n; }
  /* The marks of the open round stay hidden until the instructor shows them. Before that, the big screen gets only who is ready, and a phone only its own mark */
  state(c, now = Date.now(), on = this.here()) {
    const s = this.s, open = s.step === 'ask', p = c.who.role === 'person' && s.people.find(p => p.i === c.who.i), key = p && (s.kind === 'place' ? p.team : p.i), o = { t: 'state', kind: s.kind, step: s.step, q: this.round?.q ?? null, n: s.rounds.length, people: on.size, teams: s.teams };
    if (s.kind === 'place') o.sizes = this.sizes(on); if (open) o.gone = now - s.at;
    const seen = r => open && r === this.round ? { q: r.q, marks: {} } : r;
    if (p) { o.me = p.i; o.team = p.team; o.mine = s.rounds.map(r => r.marks[key] ?? null); if (s.kind === 'place') o.rounds = s.rounds.map(seen); else o.qs = s.rounds.map(r => r.q); }
    else { o.rounds = s.rounds.map(seen); if (open) o.ready = s.kind === 'place' ? Object.fromEntries(Object.entries(this.round.marks).map(([k, m]) => [k, m.lock ?? -1])) : Object.keys(this.round.marks).length; }
    return o;
  }
  tell(which, now) { const on = this.here(); for (const c of this.conns()) if (c.who && which(c.who)) c.send(this.state(c, now, on)); }
  all(now) { this.tell(() => true, now); }
  /* After someone came, left or changed the team. Phones show the teams only while they wait */
  news(now) { this.tell(w => w.role === 'host' || this.s.kind === 'place' && this.s.step === 'wait', now); }

  /* The first message of a connection: { who } or { error } */
  hello(m, keyHash) {
    const s = this.s; if (!s) return { error: 'gone' };
    if (m.t === 'host') return s.keyHash === keyHash ? { who: { role: 'host' } } : { error: 'key' };
    if (m.t !== 'join' || typeof m.token !== 'string' || !/^[\w-]{16,64}$/.test(m.token)) return { error: 'bad' };
    let p = s.people.find(p => p.token === m.token);
    if (!p) { if (s.people.length >= LIMIT.people) return { error: 'full' }; p = { i: s.next++, token: m.token, team: this.seat() }; s.people.push(p); this.save(); }
    return { who: { role: 'person', i: p.i } };
  }
  /* the smallest team */
  seat() { const n = Array(this.s.teams).fill(0), on = this.here(); for (const p of this.s.people) n[p.team] += on.has(p.i) ? 1 : .001; return n.indexOf(Math.min(...n)); }
  /* c: the connection, once hello() has let it in */
  enter(c, now = Date.now()) {
    for (const x of this.conns()) if (x.id !== c.id && (c.who.role === 'host' && x.who?.role === 'host' || c.who.role === 'person' && x.who?.i === c.who.i)) { x.send({ t: 'error', error: 'moved' }); x.close(); } // the page that was opened last goes on
    c.send(this.state(c, now)); this.news(now);
  }
  left(now = Date.now()) { if (this.s) this.news(now); }

  act(c, m, now = Date.now()) {
    const s = this.s; if (!s || !c.who) return;
    if (c.who.role === 'host') {
      if (m.t === 'end') return this.end();
      if (m.t === 'set' && s.step === 'wait') {
        if (KINDS.includes(m.kind)) s.kind = m.kind;
        if (Number.isInteger(m.teams) && m.teams >= TEAMS[0] && m.teams <= TEAMS[1] && m.teams !== s.teams) { s.teams = m.teams; const on = this.here(); [...s.people].sort((a, b) => on.has(b.i) - on.has(a.i)).forEach((p, k) => { p.team = k % s.teams; }); } // everyone is dealt out again
      } else if (m.t === 'ask' && ['wait', 'answer'].includes(s.step) && typeof m.q === 'string' && ID.test(m.q) && m.n === s.rounds.length && s.rounds.length < LIMIT.rounds) { s.rounds.push({ q: m.q, marks: {} }); s.step = 'ask'; s.at = now; }
      else if (m.t === 'marks' && s.step === 'ask') s.step = 'marks';
      else if (m.t === 'answer' && ['ask', 'marks'].includes(s.step)) s.step = 'answer';
      else if (m.t === 'over' && s.step === 'answer') s.step = 'over';
      else if (m.t === 'again' && s.step === 'over') { s.step = 'wait'; s.rounds = []; }
      else return;
      s.last = now; this.save(); return this.all(now);
    }
    const p = s.people.find(p => p.i === c.who.i); if (!p) return;
    if (m.t === 'team' && s.kind === 'place' && s.step === 'wait' && Number.isInteger(m.team) && m.team >= 0 && m.team < s.teams) { p.team = m.team; s.last = now; this.save(); return this.news(now); }
    if (s.step !== 'ask' || m.n !== s.rounds.length) return; // a late tap for the round before is dropped
    const key = s.kind === 'place' ? p.team : p.i, old = this.round.marks[key];
    if (m.t === 'mark' && okAt(s.kind, m.at)) { if (old?.lock != null) return; this.round.marks[key] = { at: m.at === 'none' ? 'none' : m.at.map(ten) }; }
    else if (m.t === 'lock' && s.kind === 'place' && old && typeof m.on === 'boolean') { if (m.on === (old.lock != null)) return; if (m.on) old.lock = now - s.at; else delete old.lock; }
    else return;
    s.last = now; this.save(); const mate = new Set(s.kind === 'place' ? s.people.filter(x => x.team === p.team).map(x => x.i) : [p.i]); this.tell(w => w.role === 'host' || mate.has(w.i), now);
  }
  end() { for (const c of this.conns()) { c.send({ t: 'ended' }); c.close(); } this.s = null; this.store.clear(); return 'end'; }
  /* When the alarm rings: the time of the next one, or 0 when it is over */
  ring(now = Date.now()) { if (this.s && this.ends > now + 1000) return this.ends; this.end(); return 0; }
}
