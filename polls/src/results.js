/* The results of one assignment. All the rules are here, with no Cloudflare code, so the same file runs on the server, in the tests and in a preview.
   A learner's page locks the name and the finished cases with the assignment's public key before it sends them. Only the instructor's results link
   can open them, so what is stored here cannot be read here.
   Class totals: a learner may also agree to be counted, without a name, in how many people missed each case. That record has a random token of its own,
   so it cannot be matched to a name. The server adds the records up and gives the instructor only the sums: from LIMITS.least people on, only for cases
   that so many have finished, and new sums only after so many people have changed something. Otherwise one person's answers would show in the difference.
   db: get(key), put(key, value), delete(key), list({ prefix }), deleteAll(), like a Durable Object's storage */
export const LIMITS = { people: 500, box: 12000, days: 200, least: 5, cases: 250 };
const DAY = 864e5, PUB = /^[\w-]{87}$/, BOX = /^[\w-]{120,}$/, TOKEN = /^[\w-]{20,64}$/, CASE = /^[a-z0-9-]{1,40}\/[\w-]{1,60}$/;

export class Results {
  constructor(db) { this.db = db; }
  /* h: the hash of the instructor's key. The same key finds the same results again. */
  async make(h, m, now = Date.now()) {
    const old = await this.db.get('meta'); if (old) return { ends: old.ends };
    if (!PUB.test(m.pub)) return { error: 'bad' };
    const ends = Math.min(now + LIMITS.days * DAY, Math.max(now + DAY, Number(m.ends) || 0)); await this.db.put('meta', { h, pub: m.pub, ends, next: 1, n: 0 }); return { ends, made: true };
  }
  /* h: the hash of the key or of the learner's own token, whichever the message has */
  async act(m, h) {
    const M = await this.db.get('meta'); if (!M) return { error: 'gone' };
    if (m.t === 'info') return m.token && (await this.db.get('r:' + h))?.out ? { error: 'out' } : { pub: M.pub, ends: M.ends }; // a learner who has joined also asks if they are still on the list
    if (m.t === 'put' || m.t === 'drop') {
      if (!TOKEN.test(m.token)) return { error: 'bad' }; const k = 'r:' + h, old = await this.db.get(k);
      if (m.t === 'drop') { if (old && !old.out) { await this.db.delete(k); M.n--; await this.db.put('meta', M); } return { ok: true }; }
      if (old?.out) return { error: 'out' }; if (typeof m.box !== 'string' || m.box.length > LIMITS.box || !BOX.test(m.box)) return { error: 'bad' };
      if (!old) { if (M.n >= LIMITS.people || M.next > LIMITS.people * 4) return { error: 'full' }; M.n++; await this.db.put(k, { i: M.next++, box: m.box }); await this.db.put('meta', M); }
      else await this.db.put(k, { i: old.i, box: m.box });
      return { ok: true, ends: M.ends };
    }
    if (m.t === 'count' || m.t === 'uncount') return this.count(m, h);
    if (h !== M.h) return { error: 'key' };
    if (m.t === 'read') return { ends: M.ends, totals: await this.totals(), rows: [...(await this.db.list({ prefix: 'r:' })).values()].filter(r => !r.out).map(r => ({ i: r.i, box: r.box })) };
    if (m.t === 'remove') { for (const [k, r] of await this.db.list({ prefix: 'r:' })) if (r.i === m.i && !r.out) { await this.db.put(k, { i: r.i, out: true }); M.n--; await this.db.put('meta', M); } return { ok: true }; }
    if (m.t === 'end') { await this.db.deleteAll(); return { ok: true, end: true }; }
    return { error: 'bad' };
  }
  /* m.d: { 'simulator/case': 1 when it was missed, or 0 } for the graded cases this person finished */
  async count(m, h) {
    if (!TOKEN.test(m.token)) return { error: 'bad' }; const k = 't:' + h, old = await this.db.get(k), S = await this.db.get('sums') || { n: 0, new: [], shown: null };
    if (m.t === 'uncount') { if (old) { await this.db.delete(k); S.n--; S.new = S.new.filter(x => x !== h); if (S.n < LIMITS.least) S.shown = null; await this.db.put('sums', S); } return { ok: true }; }
    const d = m.d && typeof m.d === 'object' && !Array.isArray(m.d) ? Object.entries(m.d) : null; if (!d || d.length > LIMITS.cases || d.some(([c, v]) => !CASE.test(c) || v !== 0 && v !== 1)) return { error: 'bad' };
    const now = Object.fromEntries(d.sort((a, b) => a[0] < b[0] ? -1 : 1)); if (old && JSON.stringify(old) === JSON.stringify(now)) return { ok: true };
    if (!old) { if (S.n >= LIMITS.people) return { error: 'full' }; S.n++; } await this.db.put(k, now);
    if (d.length && !S.new.includes(h)) S.new.push(h);
    if (S.new.length >= LIMITS.least) { const c = {}; let n = 0; for (const r of (await this.db.list({ prefix: 't:' })).values()) { const L = Object.entries(r); n += L.length > 0; for (const [id, miss] of L) { (c[id] ||= [0, 0])[0]++; c[id][1] += miss; } }
      S.shown = { n, c: Object.fromEntries(Object.entries(c).filter(([, x]) => x[0] >= LIMITS.least)) }; S.new = []; }
    await this.db.put('sums', S); return { ok: true };
  }
  /* n: how many agreed. shown: { n: how many are in the sums, c: { case: [finished, missed] } }, or null while there are too few */
  async totals() { const S = await this.db.get('sums'); return { n: S?.n || 0, least: LIMITS.least, shown: S?.shown || null }; }
}
