/* Results that arrive by themselves. A learner types a name once for an assignment, and after that each finished case goes to the instructor.
   The name and the cases are locked in this browser with the assignment's public key. The server keeps only the locked copy, and the instructor's private link opens it.
   A learner can also agree to be counted in class totals: which graded cases went badly, under a random token of its own and without the name. The server adds these up
   and the instructor gets only sums, from five people on (polls/src/results.js).
   assets/bar.js loads this file only where a learner has joined an assignment, so it stands alone. */
const SERVER = ['localhost', '127.0.0.1'].includes(location.hostname) ? 'http://localhost:8787' : 'https://polls.neurountangled.com', KEY = 'neurountangled-joined';
const peer = () => { try { return parent.previewResults || window.previewResults; } catch { return null; } }; // a preview can put its own server here
const E = new TextEncoder(), EC = { name: 'ECDH', namedCurve: 'P-256' };
export const available = !!SERVER && !!globalThis.crypto?.subtle;
export const WHY = { gone: 'The results of this assignment were deleted.', out: 'Your instructor took you off this list.', full: 'This assignment is full.', key: 'This results link is damaged. Copy it again.', slow: 'Too many tries at once. Wait a minute.', busy: 'The server is not answering. Try again in a moment.' };
async function call(path, m) {
  let r; try { r = peer() ? await peer()(path, m) : await fetch(`${SERVER}/results${path}`, { method: 'POST', body: JSON.stringify(m), keepalive: m.t === 'put' && JSON.stringify(m).length < 60000 }).then(r => r.json()); } catch { throw new Error('busy'); }
  if (r.error) throw new Error(r.error); return r;
}
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), un = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function lockKey(priv, pub, salt) {
  const s = await crypto.subtle.importKey('raw', await crypto.subtle.deriveBits({ name: 'ECDH', public: pub }, priv, 256), 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt, info: E.encode('neurountangled results') }, s, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function lock(o, pub) {
  const one = await crypto.subtle.generateKey(EC, true, ['deriveBits']), mine = new Uint8Array(await crypto.subtle.exportKey('raw', one.publicKey)), iv = crypto.getRandomValues(new Uint8Array(12));
  const k = await lockKey(one.privateKey, await crypto.subtle.importKey('raw', un(pub), EC, false, []), mine), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, E.encode(JSON.stringify(o)))), all = new Uint8Array(77 + c.length);
  all.set(mine); all.set(iv, 65); all.set(c, 77); let t = ''; for (let i = 0; i < all.length; i += 3000) t += b64(all.subarray(i, i + 3000)); return t; // 3000 is a multiple of 3, so the pieces join cleanly
}
async function unlock(box, priv) {
  const a = un(box), k = await lockKey(priv, await crypto.subtle.importKey('raw', a.subarray(0, 65), EC, false, []), a.subarray(0, 65));
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: a.subarray(65, 77) }, k, a.subarray(77))));
}

/* ---------- the instructor ---------- */
const ownerKey = async s => hex(await crypto.subtle.digest('SHA-256', E.encode('owner ' + s)));
/* s: the one secret. It opens the results and proves whose they are. */
export async function make(ends) {
  const p = await crypto.subtle.generateKey(EC, true, ['deriveBits']), s = (await crypto.subtle.exportKey('jwk', p.privateKey)).d, pub = b64(await crypto.subtle.exportKey('raw', p.publicKey));
  const r = await call('', { t: 'new', key: await ownerKey(s), pub, ends }); return { id: r.id, ends: r.ends, s };
}
export const idOf = async s => hex(await crypto.subtle.digest('SHA-256', E.encode(await ownerKey(s)))).slice(0, 20);
export async function read(s) {
  const id = await idOf(s), key = await ownerKey(s), [{ pub }, { ends, rows, totals }] = await Promise.all([call('/' + id, { t: 'info' }), call('/' + id, { t: 'read', key })]), q = un(pub);
  const priv = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', d: s, x: b64(q.subarray(1, 33)), y: b64(q.subarray(33)) }, EC, false, ['deriveBits']);
  const L = await Promise.all(rows.map(async r => { try { const o = await unlock(r.box, priv); return { i: r.i, who: String(o.who || '').slice(0, 60), on: /^\d{4}-\d\d-\d\d$/.test(o.on) ? o.on : '', did: o.did && typeof o.did === 'object' ? o.did : {} }; } catch { return null; } }));
  return { ends, rows: L.filter(r => r?.who), totals };
}
export const remove = async (s, i) => call('/' + await idOf(s), { t: 'remove', key: await ownerKey(s), i });
export const end = async s => call('/' + await idOf(s), { t: 'end', key: await ownerKey(s) });

/* ---------- the learner ---------- */
const all = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const put = (id, x) => { const A = all(); if (x) A[id] = x; else delete A[id]; try { Object.keys(A).length ? localStorage.setItem(KEY, JSON.stringify(A)) : localStorage.removeItem(KEY); return true; } catch { return false; } };
export const joined = id => all()[id] || null;
export const info = id => call('/' + id, { t: 'info' });
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
/* only what was assigned: { simulator: [case ids], or how many } */
function finished(want) {
  let P = {}; try { P = JSON.parse(localStorage.getItem('neurountangled-progress'))?.sims || {}; } catch { /* private window */ }
  const o = {}; for (const [sim, w] of Object.entries(want)) { const it = P[sim]?.items || {}, n = Array.isArray(w) ? w.filter(i => Object.hasOwn(it, i)) : Math.min(w, Object.keys(it).length); if (Array.isArray(n) ? n.length : n) o[sim] = n; } return o;
}
const LOW = .7; // the same line as in the daily review: a case below this went badly
/* { 'simulator/case': 1 if it was missed, or 0 } for the graded cases of the assignment. A case that was missed once stays missed, because a later try is easier */
function marks(want, old = {}) {
  let P = {}; try { P = JSON.parse(localStorage.getItem('neurountangled-progress'))?.sims || {}; } catch { /* private window */ }
  const d = {}; for (const [sim, w] of Object.entries(want)) if (Array.isArray(w)) for (const i of w) { const s = P[sim]?.items?.[i]?.[0], k = `${sim}/${i}`; if (s != null) d[k] = old[k] || +(s < LOW); } return d;
}
/* the class totals go out on their own, and a failure here never holds up the list of finished cases */
async function countIn(id) {
  const a = joined(id); if (!a?.count || a.off) return; const d = marks(a.want, a.count.d), now = JSON.stringify(d); if (now === a.count.sent || now === '{}') return;
  put(id, { ...a, count: { ...a.count, d } }); try { await call('/' + id, { t: 'count', token: a.count.token, d }); const x = joined(id); if (x?.count) put(id, { ...x, count: { ...x.count, sent: now } }); } catch { /* sent the next time */ }
}
/* yes: be counted from now on. no: take it back */
export async function count(id, yes) {
  const a = joined(id); if (!a || !!a.count === yes) return;
  if (yes) { put(id, { ...a, count: { token: b64(crypto.getRandomValues(new Uint8Array(18))), d: {} } }); return countIn(id); }
  await call('/' + id, { t: 'uncount', token: a.count.token }); put(id, { ...joined(id), count: undefined });
}
let busy = Promise.resolve();
/* Sends what is new for each assignment this browser has joined. What could not be sent is sent the next time. */
export function sync(only) {
  // the assignment's own page also asks if its list still exists
  return busy = busy.catch(() => {}).then(async () => {
    for (const [id, a] of Object.entries(all())) {
      if (only && id !== only || a.off && !only) continue; if (a.ends < Date.now()) { put(id, null); continue; }
      const did = finished(a.want), now = JSON.stringify([a.who, did]); const same = now === a.sent && !a.late; if (same && !only) { await countIn(id); continue; }
      try { if (same) { await call('/' + id, { t: 'info', token: a.token }); await countIn(id); continue; } await call('/' + id, { t: 'put', token: a.token, box: await lock({ who: a.who, on: today(), did }, a.pub) }); const x = joined(id); if (x) put(id, { ...x, sent: now, late: undefined }); await countIn(id); }
      catch (e) { const x = joined(id); if (x) put(id, { ...x, ...(e.message === 'gone' || e.message === 'out' ? { off: e.message } : { late: 1 }) }); if (only) throw e; }
    }
  });
}
export async function join(id, { who, want, pub, ends }) {
  const old = joined(id), a = { token: old?.token || b64(crypto.getRandomValues(new Uint8Array(18))), who, want, pub, ends, late: 1, count: old?.count };
  if (!put(id, a)) throw new Error('private'); try { await sync(id); } catch (e) { if (!old) put(id, null); throw e; }
}
/* takes back what was sent, and stops */
export async function leave(id) { const a = joined(id); if (!a) return; try { if (a.count) await call('/' + id, { t: 'uncount', token: a.count.token }); await call('/' + id, { t: 'drop', token: a.token }); } catch (e) { if (e.message !== 'gone') throw e; } put(id, null); }
