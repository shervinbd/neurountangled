/* The search that the home page and the menu inside every simulator share. It looks through the simulators and through what is inside them.
   Everything comes from assets/find.json, which tools/find.mjs writes. It is fetched the first time someone searches. */
export const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'").replace(/₂/g, '2');
// a button's own name: its first piece of text, without a number in front or the small print behind
export const own = e => { const w = document.createTreeWalker(e, 4); for (let n; (n = w.nextNode());) { const t = n.data.replace(/\s+/g, ' ').trim(); if (t && !/^\d+\.?$/.test(t)) return t.replace(/^\d+\.\s+/, ''); } return ''; };
export const slug = s => norm(s).replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

let data; export const load = () => data ||= fetch(new URL('find.json' + new URL(import.meta.url).search, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { data = null; throw e; });
export const simUrl = s => s.url || `simulators/${s.slug}/`;
export const placeUrl = p => `${simUrl(p.sim)}?${p.how === 'open' ? 'open' : 'go'}=${encodeURIComponent(p.how === 'open' ? p.match : p.id)}`;
export const places = D => D.all ||= D.places.flatMap(({ sim, kind, steps = [], how, where, items }) => { const s = D.sims.find(s => s.slug === sim); return items.map(([title, words = '', match = title]) => ({ sim: s, kind, steps, how, where, title, words, match, id: slug(`${kind} ${title}`) })); });

/* ---------- matching ---------- */
// British spelling, on both sides
const US = [[/haem/g, 'hem'], [/oedem/g, 'edem'], [/isch?aem/g, 'ischem'], [/aemi/g, 'emi'], [/anaes/g, 'anes'], [/paed/g, 'ped'], [/caesar/g, 'cesar'], [/aetiol/g, 'etiol'], [/leuco/g, 'leuko'], [/(tum|col|behavi|fav)our/g, '$1or'], [/centre/g, 'center'], [/fibre/g, 'fiber'], [/\bgrey\b/g, 'gray'], [/(\w{4})is(e|es|ed|ing|ation)\b/g, '$1iz$2']];
const plain = t => US.reduce((t, [a, b]) => t.replace(a, b), norm(t)).replace(/'s\b/g, 's').replace(/'/g, '').replace(/\b(r?t)[- ]pa\b/g, '$1pa').replace(/\ba[- ]fib\b/g, 'afib');
const split = t => t.match(/\d+\.\d+|[a-z0-9]+/g) || [];
const bag = t => { const p = plain(t); return new Set([...split(p), ...(p.match(/[a-z0-9]+(-[a-z0-9]+)+/g) || []).map(x => x.replace(/-/g, '')), ...(norm(t).match(/[a-z]+(?='s\b)/g) || [])]); }; // "wake-up" is also "wakeup", and "Broca's" is also "Broca"
const base = w => w.length > 4 && /[^s]s$/.test(w) ? w.slice(0, -1) : w; // one or many
const FILLER = new Set('a an and are be can do does for from how i in is it me my of on or s should the to what whats when where which who why will with you your about after before if this that there vs versus'.split(' '));
const SOFT = new Set('read reading interpret use give start treat treatment treating manage management diagnose diagnosis cause causes sign signs symptom symptoms syndrome syndromes stroke strokes scan scans test tests exam patient patients case cases practice learn learning example examples guideline guidelines definition define type types grade score scale window acute explain lesson tutorial basics introduction trial trials simulator best early'.split(' '));

/* How well a word on the page fits a typed one: 0 it is that word or starts with it, 1 another form of it, -1 not at all.
   One or two letters must be the whole word, so "af" does not find "after" */
function fits(v, w) {
  if (v === w || w.length > 2 && v.startsWith(w)) return 0;
  if (w.length < 4) return -1;
  const b = base(w); if (b !== w && v.startsWith(b)) return 1;
  const g = w.replace(/(ing|ed|es)$/, ''); if (g !== w && g.length > 3 && v.startsWith(g)) return 1; // bleeding, bleeds
  if (w.length < 7 || v.length < 7) return -1;
  let n = 0; while (n < w.length && v[n] === w[n]) n++;
  return n >= 7 && n >= .7 * Math.max(w.length, v.length) ? 1 : -1; // anticoagulation, anticoagulant
}
// typing mistakes between two words: letters changed, missing, added or swapped. Stops counting above max
function typos(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return 9; let p = [], q = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const r = [i]; for (let j = 1; j <= b.length; j++) { r[j] = Math.min(q[j] + 1, r[j - 1] + 1, q[j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) r[j] = Math.min(r[j], p[j - 2] + 1); } p = q; q = r; }
  return q[b.length];
}

function index(D) {
  if (D.index) return D.index;
  const V = new Map(), add = (S, k = 1) => { for (const w of S) V.set(w, (V.get(w) || 0) + k); };
  const sims = D.sims.map(s => { const x = { s, T: bag(s.title), W: bag([s.summary, s.words, s.level].join(' ')) }; add(x.T, 5); add(x.W, 2); return x; }), of = new Map(sims.map(x => [x.s.slug, x]));
  const P = places(D).map((p, n) => { const x = { p, n, t: split(plain(p.title)).join(' '), T: bag(p.title), W: bag(p.words), M: of.get(p.sim.slug), trial: p.kind === 'Landmark trial' }; add(x.T, x.trial ? .2 : 1); add(x.W); return x; });
  const phrase = L => L.map(base).join(' '), bare = t => { const L = split(plain(t)), B = L.filter(w => !FILLER.has(w)); return B.length ? B : L; }, same = D.same.map(g => g.map(t => ({ k: phrase(bare(t)), w: bare(t) }))), ask = D.ask.map(([from, to, near]) => ({ from: [...new Set(from.flatMap(t => [split(plain(t)), bare(t)].filter((L, i) => !i || L.length > 1).map(phrase)))], to, near }));
  for (const g of same) for (const m of g) add(m.w.filter(w => w.length > 2)); for (const a of ask) for (const f of a.from) add(f.split(' ').filter(w => w.length > 2 && !V.has(w)));
  const at = k => { const [slug, title] = k.split(/:(.*)/); return title ? { place: P.find(x => x.p.sim.slug === slug && x.p.title === title)?.p } : { sim: of.get(slug)?.s }; };
  return D.index = { V, sims, P, same, ask, at, memo: new Map() };
}
const in1 = (S, w) => { let r = -1; for (const v of S) { const f = fits(v, w); if (!f) return 0; if (f > 0) r = 1; } return r; };

/* The typed words as units. A unit is one word, or a phrase that the site knows, and carries every other way to say it */
function units(I, W) {
  const U = []; for (let i = 0; i < W.length;) {
    let hit = null; for (let n = Math.min(4, W.length - i); n && !hit; n--) { const k = W.slice(i, i + n).map(base).join(' '), G = I.same.filter(g => g.some(m => m.k === k)); if (G.length) hit = { n, G }; }
    const n = hit?.n || 1, own = W.slice(i, i + n), alts = [{ w: own, c: 0 }]; if (hit) for (const g of hit.G) for (const m of g) if (m.w.join(' ') !== own.join(' ')) alts.push({ w: m.w, c: 1 });
    U.push({ w: own, alts }); i += n;
  } return U;
}
// 0 to 1 in the title, 2 to 4 in the other words for it, 5 to 7 only through the simulator, 9 not at all
const rate = (x, u) => { let best = 9; for (const { w, c } of u.alts) { let r = 0; for (const y of w) { const t = in1(x.T, y); let k = t < 0 ? 9 : t * .5; if (k > 1) { const e = in1(x.W, y); if (e >= 0) k = 2 + e * .5; } if (k > 8 && x.M && in1(x.M.T, y) >= 0) k = 5; r = Math.max(r, k); if (r > 8) break; } best = Math.min(best, r > 8 ? 9 : r + c); if (!best) break; } return best; };

function match(I, W) {
  const U = units(I, W), Q = W.join(' '), P = [];
  for (const x of I.P) {
    let worst = 0, own = 9; for (const u of U) { const r = rate(x, u); worst = Math.max(worst, r); own = Math.min(own, r); if (worst > 8) break; } if (worst > 8 || own > 4) continue;
    const whole = x.t === Q, starts = x.t.startsWith(Q + ' '), begins = x.t.startsWith(Q); // a trial that only happens to begin with these letters comes after the topics: "sah" is not SAHaRA
    P.push([whole ? -3 : starts ? -2 : begins && !x.trial ? -1 : worst + (x.trial ? 3 : 0), x]);
  }
  const S = []; for (const x of I.sims) { let r = 0; for (const u of U) r = Math.max(r, rate(x, u)); if (r < 9) S.push([r, x]); }
  return { P: P.sort((a, b) => a[0] - b[0] || a[1].trial - b[1].trial || a[1].t.length - b[1].t.length).map(x => x[1].p), S: S.sort((a, b) => a[0] - b[0]).map(x => x[1].s), T: S.filter(x => x[0] <= 1.5).map(x => x[1].s), U };
}
// The nearest word that the site knows, for one that it does not
function mend(I, w) {
  if (w.length < 4 || /\d/.test(w)) return null; if (I.memo.has(w)) return I.memo.get(w);
  const max = w.length < 7 ? 1 : 2; let best = null;
  for (const [v, n] of I.V) { if (v.length < 4 || /\d/.test(v) || v[0] !== w[0] && v[1] !== w[0] && v[0] !== w[1]) continue; let d = typos(w, v, max), end = 0; if (d > max && v.length > w.length + 1 && w.length > 6) { d = typos(w, v.slice(0, w.length), 1); end = .5; if (d > 1) continue; } if (d > max) continue; const c = d + end - Math.min(n, 60) / 100; if (!best || c < best[0]) best = [c, v]; } // still typing: compare with the start of longer words
  const r = best && best[1]; I.memo.set(w, r); return r;
}
const known = (I, w) => { const k = '=' + w; if (!I.memo.has(k)) { let r = false; for (const v of I.V.keys()) if (fits(v, w) >= 0) { r = true; break; } I.memo.set(k, r); } return I.memo.get(k); };

/* Words in the text of each simulator that the list above does not have, such as names of medicines. Fetched only when a search needs it */
export const loadMore = D => D.wait ||= fetch(new URL('find-more.json' + new URL(import.meta.url).search, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(m => { D.more = m; }).catch(() => { D.more = {}; });

/* The search for what was typed as it stands. Returns places and simulators, best first; top: simulators to name before the places; note: what to say above them, if anything;
   need: true when loadMore could find more; lost: the note says it all, so no counts; idle: nothing to search for yet. It never comes back empty for a real word: at worst it says so and offers a place to start */
function look(D, q) {
  const I = index(D), raw = split(plain(q)), none = { places: [], sims: [], top: [], note: '' }; if (raw.join('').length < 2) return { ...none, sims: D.sims, idle: true };
  let W = raw.filter(w => !FILLER.has(w)); if (!W.length) return { ...none, sims: D.sims, idle: true }; // so far only words such as "what is"
  const also = w => I.same.filter(g => g.some(m => m.k === base(w) || w.length > 2 && m.k.startsWith(w))).flatMap(g => g.filter(m => m.w.length === 1).map(m => m.w[0])), text = w => { for (const x of [w, base(w), w + 's', ...also(w)]) if (D.more?.[x]) return D.more[x]; if (!D.more || w.length < 3) return null; // still typing: the words that begin like this
    const n = {}; for (const v in D.more) if (v.startsWith(w)) for (const i of D.more[v]) n[i] = (n[i] || 0) + 1; const L = Object.keys(n).sort((a, b) => n[b] - n[a]).slice(0, 6).map(Number); return L.length ? L : null; };
  // spelling
  const fixed = W.map(w => known(I, w) || text(w) ? w : mend(I, w) || D.more && w.length > 5 && Object.keys(D.more).find(v => v[0] === w[0] && typos(w, v, 1) < 2) || w), mended = fixed.some((w, i) => w !== W[i]), lost = fixed.filter(w => !known(I, w));
  let need = !D.more && W.some(w => w.length > 3 && !known(I, w)); let note = mended ? `Showing results for “${fixed.join(' ')}”.` : '';
  // a question that the site has an answer for
  const key = fixed.map(base).join(' '), keep = fixed.filter(w => !SOFT.has(w)), short = keep.map(base).join(' '), pins = { places: [], sims: [] }; let near = false;
  const said = ` ${raw.map(w => base(fixed[W.indexOf(w)] ?? w)).join(' ')} `; const order = t => t.split(' ').sort().join(' '); let A = null, long = 0, all = true; // the longest phrase wins
  for (const a of I.ask) for (const f of a.from) if (f.length > long && (f === key || f === short || order(f) === order(key) || order(f) === order(short) || f.includes(' ') && (said.includes(` ${f} `) || ` ${key} `.includes(` ${f} `)))) { A = a; long = f.length; all = order(f) === order(key) || order(f) === order(short); }
  W = I.fixed = fixed;
  if (A) { for (const k of A.to) { const x = I.at(k); if (x.place) pins.places.push(x.place); if (x.sim) pins.sims.push(x.sim); } near = !!A.near; }
  // where the phrase is only a part of what was typed, the pages that fit all of it come first: "right MCA stroke"
  const join = (R, note) => ({ places: [...new Set([...(all ? [] : pins.places.filter(p => R.P.includes(p))), ...pins.places, ...R.P])], sims: [...new Set([...pins.sims, ...R.S])], top: [...new Set([...pins.sims, ...(R.T || [])])].slice(0, 3), note, need });
  if (near) return join({ P: [], S: [] }, `${note ? note + ' ' : ''}There is no page on exactly that. These are the closest.`);
  // one or two letters may be the start of a word
  const last = W[W.length - 1]; if (last.length < 3 && lost.includes(last) && !/\d/.test(last)) { const go = new RegExp('(^| )' + last), R = W.length > 1 ? match(I, W.slice(0, -1)) : { P: I.P.filter(x => !x.trial && go.test(x.t)).map(x => x.p), S: I.sims.filter(x => go.test(plain(x.s.title))).map(x => x.s) }; if (R.P.length || R.S.length) return join({ P: R.P, S: R.S }, note); }
  // everything that was typed
  if (!lost.length) { const R = match(I, W); if (R.P.length || R.S.length || A) { if (!R.P.length && !A && keep.length && keep.length < W.length) { const L = match(I, keep); if (L.P.length) return join({ P: L.P, S: [...R.S, ...L.S], T: R.T }, note); } return join(R, note); } }
  // words that come up in the text of a simulator
  const found = keep.filter(w => (lost.includes(w) || keep.length === 1) && text(w)); if (found.length) { const L = D.sims.filter(s => found.every(w => text(w).includes(D.sims.indexOf(s)))); if (L.length) return { ...none, sims: L, top: L, note: `“${found.join(' ')}” comes up inside ${L.length === 1 ? 'this simulator' : 'these simulators'}.`, need, lost: true, words: true }; }
  // without the general words, then as many of the others as fit
  const rest = keep.filter(w => known(I, w)); if (rest.length && rest.length === keep.length) { const R = match(I, rest); if (R.P.length || R.S.length) return join(R, note); }
  if (A) return join({ P: [], S: [] }, note);
  need ||= !D.more;
  if (rest.length) {
    const U = units(I, rest), sum = (x, top) => { let n = 0; for (const u of U) { const r = rate(x, u); if (r < top) n += (r < 2 ? 1.5 : 1) * Math.min(3, u.w.join('').length / 4); } return n; };
    const P = I.P.map(x => [sum(x, 5), x]).filter(x => x[0] && !x[1].trial).sort((a, b) => b[0] - a[0] || a[1].t.length - b[1].t.length), S = I.sims.map(x => [sum(x, 5), x]).filter(x => x[0]).sort((a, b) => b[0] - a[0]);
    if (P.length || S.length) { const s = S.filter(x => x[0] >= S[0][0] * .7).slice(0, 4).map(x => x[1].s); return { places: P.filter(x => x[0] >= P[0][0] * .7).slice(0, 8).map(x => x[1].p), sims: s, top: s.slice(0, 2), note: 'Nothing fits all of that. These are the closest.', need, part: true }; }
  }
  const s = D.start.map(k => I.at(k).sim); return { ...none, sims: s, top: s, note: `Nothing here on “${q.trim()}”. These are good places to start.`, need, lost: true };
}

/* The search as the page uses it. People see results while they type, so a part of a known phrase already leads where the whole phrase does:
   "hunt" to Hunt and Hess, "mini" to mini stroke. What the typed words find by themselves stays first */
export function search(D, q) {
  const I = index(D); I.fixed = null; const R = look(D, q), W = I.fixed; if (R.idle || !W || W.join('').length < 3) return R;
  const weak = R.lost || R.part || !R.places.length && !R.sims.length; const short = W.length > 1 && W[W.length - 1].length < 3; if (!weak && !short && (R.places.length > 5 || W.every(w => SOFT.has(w)))) return R;
  // 2: the phrase begins with what was typed, 1: its words do, 0: no
  const typed = W.join(' '), one = W.map(base).join(' '), part = k => k === one ? 0 : k.startsWith(typed) || k.startsWith(one) ? 2 : W.every(w => k.split(' ').some(v => v.startsWith(base(w)))) ? 1 : 0, best = a => Math.max(...a.map(part));
  const hits = [...I.ask.map(a => [best(a.from), a]), ...I.same.map(g => [best(g.map(m => m.k)), g])].filter(x => x[0]), top = Math.max(0, ...hits.map(x => x[0]));
  if (!hits.length && (R.lost || R.part) && !R.words && W.length > 1) { const cut = q.trim().replace(/[\s-]+[^\s-]*$/, ''), L = cut !== q.trim() && search(D, cut); if (L && !L.lost && !L.idle || L?.words) return W[W.length - 1].length < 4 || L.words ? { ...L, need: L.need || R.need } : { ...L, note: 'Nothing fits all of that. These are the closest.' }; } // the last word may be half typed
  const A = hits.filter(x => x[0] === top).slice(0, 4).map(x => x[1]); if (!A.length) return R;
  const P = [], S = [], T = []; let near = 0;
  for (const a of A) {
    if (a.to) { near += !!a.near; for (const k of a.to) { const x = I.at(k); if (x.place) P.push(x.place); else { S.push(x.sim); T.push(x.sim); } } continue; }
    const m = a.find(m => part(m.k) === top), L = look(D, m.w.join(' ')); if (L.part || L.lost && !D.more) continue; if (L.lost && /^Nothing/.test(L.note)) continue; P.push(...L.places); S.push(...L.sims); T.push(...L.top);
  }
  if (!P.length && !S.length) return R; const all = (...L) => [...new Set(L.flat())];
  if (short && top === 2 && !weak) return { ...R, places: all(P, R.places), sims: all(S, R.sims), top: all(T, R.top).slice(0, 3) }; // "blood th": the thinners before the pressure
  if (weak && !(R.words && !P.length)) return { places: all(P), sims: all(S), top: all(T).slice(0, 3), note: near === A.length ? 'There is no page on exactly that. These are the closest.' : '', need: R.need };
  return { ...R, places: all(R.places, P), sims: all(R.sims, S), top: all(R.top, T).slice(0, Math.max(3, R.top.length)) };
}

/* What this browser has finished in one simulator, and the case that comes next */
export function progress() { try { return JSON.parse(localStorage.getItem('neurountangled-progress'))?.sims || {}; } catch { return {}; } }
export const count = (s, P) => Math.min(Object.keys(P[s.slug]?.items || {}).length, s.total);

/* The next case that this browser has not finished: after the one finished last, or the first one left. cases is teach/cases.json. Null where a simulator has no fixed cases */
export function nextCase(s, P, cases) {
  const L = cases?.[s.slug]?.cases, it = P[s.slug]?.items || {}; if (!L) return null;
  const last = Object.entries(it).sort((a, b) => b[1][1] - a[1][1])[0]?.[0], i = L.findIndex(c => c[0] === last), c = [...L.slice(i + 1), ...L].find(c => !Object.hasOwn(it, c[0]));
  return c ? { id: c[0], name: c[1], url: `${simUrl(s)}?open=${encodeURIComponent(c[0])}` } : null;
}
/* One result, as a link. base is the address of the home page */
export function row(p, base) {
  const a = document.createElement('a'), b = document.createElement('b'), i = document.createElement('span');
  a.href = base + placeUrl(p); b.textContent = p.title; i.textContent = `${p.kind} in ${p.sim.title}`; a.append(b, ' ', i); return a;
}
/* A whole simulator among the results */
export function simRow(s, base) {
  const a = document.createElement('a'), b = document.createElement('b'), i = document.createElement('span');
  a.href = base + simUrl(s); b.textContent = s.title; i.textContent = s.url ? 'The whole lab' : 'The whole simulator'; a.append(b, ' ', i); return a;
}
