/* One live poll. All the rules are here, with no Cloudflare code, so the same file runs on the server, in the tests and in a preview.
   store: load() gives { meta, voters, votes }, and meta(m), voter(v), unvote(i), vote(n, i, c), clear() save one change each.
   conns(): the open connections, each with a `who` ({ role, i } or null), send(object) and close(). */
export const LIMIT = { people: 300, questions: 40, options: 7, question: 300, option: 180, story: 900, why: 1200, id: 80, name: 24, message: 6000, hours: 24 };
const clean = (t, n) => String(t ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

export class Room {
  constructor(store, conns) {
    this.store = store; this.conns = conns;
    const d = store.load(); this.meta = d.meta || null; this.voters = d.voters || []; this.votes = d.votes || []; // votes[n] is a Map of voter number to choice
  }
  static fresh(code, keyHash, now) { return { code, keyHash, ends: now + LIMIT.hours * 3600e3, next: 1, cur: -1, qs: [] }; }
  create(code, keyHash, now = Date.now()) { if (this.meta) return false; this.meta = Room.fresh(code, keyHash, now); this.store.meta(this.meta); return true; }

  /* who: what this connection is so far. Returns the new `who`, or null to close the connection. */
  hello(m, keyHash) {
    if (!this.meta) return { error: 'gone' };
    if (m.t === 'host') return keyHash === this.meta.keyHash ? { who: { role: 'host' } } : { error: 'key' };
    if (m.t !== 'join') return { error: 'bad' };
    const token = String(m.token || ''), name = clean(m.name, LIMIT.name);
    if (!/^[\w-]{16,64}$/.test(token)) return { error: 'bad' };
    let v = this.voters.find(v => v.token === token);
    if (v?.out) return { error: 'out' };
    if (!v) {
      if (!name) return { error: 'name' };
      if (this.voters.length >= LIMIT.people) return { error: 'full' };
      let nm = name; for (let k = 2; this.voters.some(x => !x.out && x.name.toLowerCase() === nm.toLowerCase()); k++) nm = `${name.slice(0, LIMIT.name - 4)} ${k}`;
      v = { i: this.meta.next++, token, name: nm }; this.voters.push(v); this.store.voter(v); this.store.meta(this.meta);
    }
    return { who: { role: 'voter', i: v.i } };
  }
  /* returns 'end' when the poll is over */
  act(who, m) {
    const M = this.meta, q = M?.qs[M.cur]; if (!M) return;
    if (who.role === 'voter') {
      const c = m.c; if (m.t !== 'vote' || !q || !q.open || m.n !== M.cur || !Number.isInteger(c) || c < 0 || c >= q.o.length || !this.voters.some(v => v.i === who.i && !v.out)) return this.tell(who);
      const V = this.votes[M.cur] ||= new Map(); if (V.get(who.i) === c) return this.tell(who);
      V.set(who.i, c); this.store.vote(M.cur, who.i, c); return this.tell(q.show ? null : who, true);
    }
    if (m.t === 'ask') {
      const o = (Array.isArray(m.o) ? m.o : []).slice(0, LIMIT.options).map(x => clean(x, LIMIT.option)).filter(Boolean), t = clean(m.q, LIMIT.question);
      const id = clean(m.id, LIMIT.id), at = id ? M.qs.findIndex(x => x.id === id) : -1;
      if (at >= 0) M.cur = at; // already asked: go back to it with its votes
      else if (!t || o.length < 2 || M.qs.length >= LIMIT.questions) return this.tell(who);
      else M.qs.push({ id, q: t, s: clean(m.s, LIMIT.story), e: clean(m.e, LIMIT.why), o, a: Number.isInteger(m.a) && m.a >= 0 && m.a < o.length ? m.a : null, open: true, show: false, answer: false }), M.cur = M.qs.length - 1;
    } else if (m.t === 'open' && q) { q.open = !!m.on; if (m.on) q.answer = false; } // nobody can change a vote after seeing the answer
    else if (m.t === 'show' && q) q.show = !!m.on;
    else if (m.t === 'answer' && q && q.a != null) { q.answer = !!m.on; if (m.on) { q.show = true; q.open = false; } }
    else if (m.t === 'remove') { const v = this.voters.find(v => v.i === m.i); if (v) { v.out = true; v.name = ''; this.store.voter(v); for (const V of this.votes) V?.delete(v.i); this.store.unvote(v.i); for (const c of this.conns()) if (c.who?.role === 'voter' && c.who.i === v.i) { c.send({ t: 'error', error: 'out' }); c.close(); } } }
    else if (m.t === 'end') { this.end(); return 'end'; }
    else return this.tell(who);
    this.store.meta(M); this.tell(null);
  }
  end() { for (const c of this.conns()) { c.send({ t: 'ended' }); c.close(); } this.store.clear(); this.meta = null; this.voters = []; this.votes = []; }
  counts(n) { const q = this.meta.qs[n], k = q.o.map(() => 0); for (const c of this.votes[n]?.values() || []) k[c]++; return k; }
  view(who, on) {
    const M = this.meta, n = M.cur, q = M.qs[n], live = this.voters.filter(v => !v.out);
    if (who.role === 'host') return { t: 'host', code: M.code, ends: M.ends, n, qs: M.qs.map((q, k) => ({ ...q, counts: this.counts(k) })),
      people: live.map(v => ({ i: v.i, name: v.name, on: on.has(v.i), did: M.qs.reduce((s, _, k) => s + (this.votes[k]?.has(v.i) ? 1 : 0), 0), now: !!this.votes[n]?.has(v.i) })) };
    const me = live.find(v => v.i === who.i), mine = this.votes[n]?.get(who.i);
    return { t: 'voter', code: M.code, name: me?.name, n, mine: mine ?? null, q: q ? { q: q.q, s: q.s || '', o: q.o, open: q.open, counts: q.show ? this.counts(n) : null, a: q.answer ? q.a : null, e: q.answer ? q.e || '' : '' } : null };
  }
  /* sends each person what they may see: everyone, or one person, and always the instructor when alsoHost is set */
  tell(who, alsoHost) {
    if (!this.meta) return; const all = [...this.conns()], on = new Set(all.filter(c => c.who?.role === 'voter').map(c => c.who.i));
    for (const c of all) { const w = c.who; if (!w) continue; if (!who || w.role === who.role && w.i === who.i || alsoHost && w.role === 'host') c.send(this.view(w, on)); }
  }
}
