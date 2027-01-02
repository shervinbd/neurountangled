/* How often each simulator is used. All the rules are here, with no Cloudflare code, so the same file runs on the server and in the tests.
   One row for each simulator and day (UTC), with four numbers: opened, started, finished and how many messages made up the row. Nothing about who sent them.
   sql: exec(query, ...values) with toArray(), like a Durable Object's SQLite storage */
import { SIMS } from './sims.js';
// The free plan allows 100,000 requests and 100,000 written rows a day for everything on this server. Counting stops for the day long before that, so polls and teaching keep working
export const LIMIT = { day: 20000, each: 60, text: 80, daily: 120 };
const KNOWN = new Set(SIMS), LINE = /^([a-z0-9-]{1,40}) ([01]) (\d{1,2}) (\d{1,2})$/;
export const dayOf = now => new Date(now).toISOString().slice(0, 10);
/* "aphasia 1 2 1": opened once, two cases started, one finished. null when it is anything else */
export function parse(text) {
  const m = LINE.exec(text); if (!m || !KNOWN.has(m[1])) return null; const [o, s, f] = m.slice(2).map(Number);
  return o + s + f > 0 && s <= LIMIT.each && f <= LIMIT.each ? { sim: m[1], o, s, f } : null;
}
export class Usage {
  constructor(sql) { this.sql = sql; sql.exec('CREATE TABLE IF NOT EXISTS uses (day TEXT, sim TEXT, o INTEGER, s INTEGER, f INTEGER, n INTEGER, PRIMARY KEY (day, sim)) WITHOUT ROWID'); this.day = ''; this.n = 0; }
  /* false when this day is full */
  add({ sim, o, s, f }, now = Date.now()) {
    const day = dayOf(now); if (day !== this.day) { this.day = day; this.n = this.sql.exec('SELECT COALESCE(SUM(n), 0) AS n FROM uses WHERE day = ?', day).toArray()[0].n; }
    if (this.n >= LIMIT.day) return false; this.n++;
    this.sql.exec('INSERT INTO uses VALUES (?, ?, ?, ?, ?, 1) ON CONFLICT (day, sim) DO UPDATE SET o = o + excluded.o, s = s + excluded.s, f = f + excluded.f, n = n + 1', day, sim, o, s, f); return true;
  }
  /* rows: [day, simulator, opened, started, finished]. Days older than LIMIT.daily are added up by month, as "2026-12" */
  read(now = Date.now()) {
    const from = dayOf(now - LIMIT.daily * 864e5).slice(0, 8) + '01', list = q => this.sql.exec(q, from).toArray().map(r => [r.d, r.sim, r.o, r.s, r.f]);
    return { today: dayOf(now), full: this.sql.exec('SELECT COUNT(*) AS n FROM (SELECT day FROM uses GROUP BY day HAVING SUM(n) >= ?)', LIMIT.day).toArray()[0].n, since: this.sql.exec('SELECT MIN(day) AS d FROM uses').toArray()[0].d,
      days: list('SELECT day AS d, sim, o, s, f FROM uses WHERE day >= ? ORDER BY day'), months: list('SELECT substr(day, 1, 7) AS d, sim, SUM(o) AS o, SUM(s) AS s, SUM(f) AS f FROM uses WHERE day < ? GROUP BY 1, 2 ORDER BY 1') };
  }
}
