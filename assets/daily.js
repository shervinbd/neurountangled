/* The daily review: which five questions come today, and which ones come back. review/ shows them, the home page and the progress page read how far someone is.
   Questions come from teach/questions.json, the list of the live polls. Only those with a field d are asked: they make sense to someone who does not know the simulator, some in other words, which d holds.
   Kept only in this browser, as neurountangled-review:
   { v: 1, q: { 'simulator/question': [step, due, time] }, today: { d, at, ids, a, t } }
     step  0 after a miss, 1 after it was right once since, 2 right the first time and still to be checked once, 9 known     due  the local date it comes back, '' when known
     d  the local date of the set     ids  its questions     a  the answer chosen for each, or null     t  the topic, left out for the mixed set
   assets/transfer.js may merge two of these: the newer time wins. tools/check-daily.mjs tests this file. */
export const KEY = 'neurountangled-review', N = 5, KNOWN = 9;
const CHECK = 2, GAP = [1, 7, 21], BACK = 3, DAY = 864e5; // a missed question comes back the next day at the earliest, then a week later. One that was right the first time comes back once after three weeks, because it may have been a guess. At most three of the five are old ones
// Some groups of simulators have few questions, so two of them share a topic. A new day always starts mixed
export const TOPICS = { exam: ['Exam and localization', ['exam']], vessels: ['Arteries and blood flow', ['vessels']], acute: ['Acute stroke and scans', ['emergency', 'scans']], bleeding: ['Bleeding and veins', ['bleeding']], cause: ['Cause, prevention and recovery', ['cause']] };
export const alone = x => !!x.d; // it can be asked by itself
let held; // where nothing can be saved, the set lasts as long as the page
export const date = (add = 0, now = new Date()) => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + add); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const json = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
export const read = () => { const R = json(KEY) || held; return R?.q ? R : { v: 1, q: {} }; };
const write = R => { held = R; try { localStorage.setItem(KEY, JSON.stringify(R)); } catch { /* private window */ } return R; };
export const progress = () => json('neurountangled-progress') || {};

export const missed = x => x[0] < CHECK; // still coming back because of a miss
export const waiting = R => Object.values(R.q).filter(missed).length;
export const due = (R, today = date()) => Object.values(R.q).filter(x => missed(x) && x[1] <= today).length;
export const current = (R, today = date()) => R.today?.d === today ? R.today : null; // yesterday's set is over, finished or not

// The new record of a question after an answer
export const after = (old, right, now = new Date()) => {
  if (!right) return [0, date(GAP[0], now), +now];
  const step = !old ? CHECK : old[0] === 0 ? 1 : KNOWN;
  return step < KNOWN ? [step, date(GAP[step], now), +now] : [KNOWN, '', +now];
};

/* Q: teach/questions.json. S: { simulator: { level, group } }. R: what is saved here. P: the progress in the simulators.
   First the missed questions that are due, then those due for a check, then questions about cases that went badly in a simulator, then new ones, and never two from the same simulator.
   topic: only questions of that topic. It has few simulators, so they take turns, and never two questions about the same case.
   skip: ids that may not come. plain: only questions without a picture. */
export function pick(Q, S, R, P = {}, { n = N, now = new Date(), rnd = Math.random, skip = [], plain = false, used = [], topic, along = [] } = {}) {
  const only = TOPICS[topic]?.[1], today = date(0, now), out = [], took = new Set(used), no = new Set(skip), pool = new Map();
  for (const [slug, L] of Object.entries(Q)) if (S[slug] && (!only || only.includes(S[slug].group))) for (const x of L) { const id = `${slug}/${x.i}`; if (alone(x) && !no.has(id) && !(plain && x.p)) pool.set(id, { id, slug, x, r: R.q[id] }); }
  const story = c => c.x.c == null ? c.id : `${c.slug}/${c.x.c}`, told = new Set(along.map(id => { const [slug, i] = id.split('/'), x = Q[slug]?.find(x => x.i === i); return x ? story({ id, slug, x }) : id; })); // the cases already in the set
  const all = [...pool.values()], add = (L, max) => { for (const c of L) { if (out.length >= max) return; if (!took.has(c.slug) && !told.has(story(c))) { took.add(c.slug); told.add(story(c)); out.push(c.id); } } };
  const back = all.filter(c => c.r && c.r[0] < KNOWN && c.r[1] <= today).sort((a, b) => missed(b.r) - missed(a.r) || (a.r[1] < b.r[1] ? -1 : a.r[1] > b.r[1] ? 1 : a.r[2] - b.r[2]));
  // within a topic the few simulators take turns, so the list is gone through again
  const fill = (L, max) => { for (let had = -1; out.length < max && out.length > had;) { had = out.length; add(L, max); if (!only) return; took.clear(); } };
  fill(back, Math.min(n, BACK));

  const bad = new Set(); // cases with a low score, or with a skill that was missed
  for (const [s, v] of Object.entries(P.sims || {})) for (const [c, i] of Object.entries(v.items || {})) if (i[0] != null && i[0] < .7) bad.add(`${s}/${c}`);
  for (const v of Object.values(P.skills || {})) for (const [k, i] of Object.entries(v)) if (!i[0]) bad.add(k);
  const mix = L => { const a = [...L]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // the questions of one case tell a story, so they come in order
  const first = L => { const seen = new Set(); return L.filter(c => { if (c.r) return false; const k = story(c); return !seen.has(k) && seen.add(k); }); }, fresh = first(all);
  add(mix(fresh.filter(c => [].concat(c.x.c ?? c.x.m ?? []).some(k => bad.has(`${c.slug}/${k}`)))), Math.min(n, out.length + 2));

  // the rest: simulators this person has used, the easier ones and those not asked lately are more likely
  const rate = slug => { const mine = all.filter(c => c.slug === slug), last = Math.max(0, ...mine.map(c => c.r?.[2] || 0));
    return rnd() + (P.sims?.[slug] ? .8 : 0) + (S[slug].level === 'Advanced' ? 0 : .3) + (mine.some(c => !c.r) ? 1 : 0) - (last ? Math.max(0, 1 - (now - last) / DAY / 5) * 1.5 : 0); };
  const free = c => !told.has(story(c)); if (only) took.clear();
  for (let had = -1; out.length < n && out.length > had; took.clear()) { // once round the simulators, and again when a topic has fewer than five
   had = out.length; const sims = [...new Set(all.map(c => c.slug))].filter(s => !took.has(s)).map(s => [rate(s), s]).sort((a, b) => b[0] - a[0]);
   for (const [, s] of sims) { // a new question, or the known one that was asked longest ago
    if (out.length >= n) break; const c = mix(fresh.filter(c => c.slug === s && free(c)))[0] || all.filter(c => c.slug === s && c.r?.[0] === KNOWN && free(c)).sort((a, b) => a.r[2] - b.r[2])[0]; if (c) add([c], n);
   }
   if (!only) break;
  }
  const old = [...back, ...all.filter(c => c.r && c.r[0] < KNOWN).sort((a, b) => a.r[1] < b.r[1] ? -1 : 1)]; // almost everything is waiting to come back
  fill(old, n);
  return mix(out);
}

// Today's set, made the first time it is asked for. more: another set on the same day, about one topic or mixed
export function open(Q, S, more = false, topic) {
  const R = read(), T = current(R), has = id => { const [s, i] = id.split('/'); return Q[s]?.some(x => x.i === i && alone(x)); };
  // a missed question that is no longer asked must not count as coming back
  let gone = false; for (const [id, x] of Object.entries(R.q)) if (x[0] < KNOWN && !has(id)) { R.q[id] = [KNOWN, '', x[2]]; gone = true; }
  if (T && !more && T.ids.length && T.ids.every(has)) return gone ? write(R) : R;
  const ids = pick(Q, S, R, progress(), { skip: more && T ? T.ids.filter((_, i) => T.a[i] != null) : [], topic }); // one that was left unanswered may come again
  R.today = { d: date(), at: Date.now(), ids, a: ids.map(() => null), ...(TOPICS[topic] && { t: topic }) }; return write(R);
}
export function answer(n, choice, right) {
  const R = read(), T = R.today; if (!T || T.a[n] != null) return R; // already answered in another tab
  T.a[n] = choice; T.at = Date.now(); R.q[T.ids[n]] = after(R.q[T.ids[n]], right); return write(R);
}
// Another question in place of one whose picture does not load
export function swap(Q, S, n) {
  const R = read(), T = R.today, rest = T.ids.filter((_, i) => i !== n), [id] = pick(Q, S, R, progress(), { n: 1, skip: T.ids, used: T.t ? [] : rest.map(id => id.split('/')[0]), along: rest, topic: T.t, plain: true });
  if (id) { T.ids[n] = id; T.at = Date.now(); } return write(R);
}
