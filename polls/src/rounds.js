/* One teaching session: a teacher opens a simulator, and everyone with the link sees the same page and the same taps in their own copy.
   All the rules are here, with no Cloudflare code, so the same file runs on the server and in the tests.
   The teacher's page numbers its steps. A step is a place on the page, such as [ 'c', 'panel/2/0', 123 ] for a tap. Nothing that anyone types is ever part of it:
   okStep() lets through only element addresses, numbers and true or false, and PAGE only the site's own simulators.
   store: { load(), save(state), clear() }. conns(): the open connections, each with id, who, send(object) and close() */
export const LIMIT = { idle: 45 * 60e3, most: 4 * 3600e3, steps: 600, people: 100, message: 2000, teacher: 40000, learner: 400 };
const PAGE = /^(simulators\/[a-z0-9-]+|trials)\/(\?(go|open)=[\w%.-]{1,120})?(#[\w-]{1,60})?$/, PATH = /^[\w:.-]{0,60}(\/\d{1,4}){0,40}$/, KIND = /^[cvpswi]$/;
const okStep = s => Array.isArray(s) && s.length > 1 && s.length <= 7 && KIND.test(s[0]) && typeof s[1] === 'string' && PATH.test(s[1]) && s.slice(2).every(x => typeof x === 'number' && Number.isFinite(x) || typeof x === 'boolean');

export class Rounds {
  constructor(store, conns) { this.store = store; this.conns = conns; this.s = store.load() || null; this.stale = false; }
  /* false when this code is taken */
  create(keyHash, now = Date.now()) { if (this.s) return this.s.keyHash === keyHash; this.s = { keyHash, born: now, last: now, page: null, n: 0, steps: [] }; this.save(); return true; }
  get ends() { return this.s ? Math.min(this.s.last + LIMIT.idle, this.s.born + LIMIT.most) : 0; }
  save() { this.stale = false; this.store.save(this.s); }
  learners() { return this.conns().filter(c => c.who?.role === 'learner'); }
  full() { const { page, n, steps } = this.s; return { t: 'state', page, n, steps }; }
  people() { const n = this.learners().length; for (const c of this.conns()) if (c.who?.role === 'teacher') c.send({ t: 'people', n }); }
  /* The first message of a connection: { who } or { error } */
  hello(m, keyHash) {
    if (!this.s) return { error: 'gone' };
    if (m.t === 'teach') return this.s.keyHash === keyHash ? { who: { role: 'teacher' } } : { error: 'key' };
    if (m.t !== 'watch') return { error: 'bad' };
    return this.learners().length >= LIMIT.people ? { error: 'full' } : { who: { role: 'learner' } };
  }
  /* c: the connection, once hello() has let it in. The teacher's page gets everything too, so that it can go on after it was closed */
  enter(c) {
    if (c.who.role === 'teacher') for (const x of this.conns()) if (x.who?.role === 'teacher' && x.id !== c.id) { x.send({ t: 'error', error: 'moved' }); x.close(); } // one page leads: the one that was opened last
    c.send(this.full()); this.people();
  }
  act(c, m, now = Date.now()) {
    if (!this.s) return; const s = this.s;
    if (m.t === 'again') return c.send(this.full());
    if (c.who?.role !== 'teacher') return; // a learner can only watch
    if (m.t === 'end') return this.end();
    if (m.t === 'page' && typeof m.url === 'string' && PAGE.test(m.url) && Number.isInteger(m.seed)) {
      if (s.page?.seed === m.seed) return; // sent twice
      Object.assign(s, { page: { url: m.url, seed: m.seed }, n: 0, steps: [], at: now, last: now }); this.save(); this.tell(this.full());
    } else if (m.t === 'do' && s.page && m.seed === s.page.seed && m.n === s.n + 1 && okStep(m.s)) { // the teacher's page sends again what did not arrive
      s.n = m.n; s.last = now; this.keep(m.n, m.s, Math.round((now - s.at) / 100)); this.stale = true; this.tell({ t: 'do', seed: m.seed, n: m.n, s: m.s });
    }
  }
  /* What someone who joins late has to repeat. Of a scroll or a slider only the last place matters, and of a long drag a few points.
     at: tenths of a second since the page was opened, because some answers appear only after a while */
  keep(n, s, at) {
    const L = this.s.steps, last = L.at(-1)?.[1], move = x => x[1][0] === 'p' && x[1][2] === 1;
    if (s[0] === 's') { const i = L.findIndex(x => x[1][0] === 's'); if (i >= 0) L.splice(i, 1); }
    else if (last && 'vi'.includes(s[0]) && last[0] === s[0] && last[1] === s[1] && !last[3]) L.pop();
    else if (s[0] === 'p' && s[2] > 1) { let i = L.length; while (i > 0 && move(L[i - 1])) i--; const M = L.splice(i), k = Math.ceil(M.length / 6); L.push(...M.filter((_, j) => j % k === 0 || j === M.length - 1)); }
    L.push([n, s, at]); if (L.length > LIMIT.steps) { const i = L.findIndex(move); L.splice(i < 0 ? 0 : i, 1); }
  }
  tell(m) { for (const c of this.learners()) c.send(m); }
  end() { for (const c of this.conns()) { c.send({ t: 'ended' }); c.close(); } this.s = null; this.stale = false; this.store.clear(); return 'end'; }
  /* When the alarm rings: the time of the next one, or 0 when the session is over */
  ring(now = Date.now()) { if (this.s && this.ends > now + 1000) return this.ends; this.end(); return 0; }
}
