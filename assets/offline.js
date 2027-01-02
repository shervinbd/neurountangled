/* Saving simulators for offline use, and keeping the saved copies up to date. install/ uses it, and so do the home page and assets/bar.js
   when the site is opened from a home screen or already has a saved copy.
   Each saved simulator is one cache, nu-<name>. Its offline.json, written by tools/offline.py, lists its files with a fingerprint of each.
   New files are first collected in nu-new-<name> and moved over together, so a saved copy never mixes two versions. */
const ROOT = new URL('../', import.meta.url).href, RECORD = '/__saved', INDEX = 'index.html', CODE = /\.(html|js|mjs|css|json)$/;
export const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const able = 'serviceWorker' in navigator && 'caches' in window && !!window.crypto?.subtle;
const CORE = { id: 'core', base: '', list: 'install/core.json' };
export const item = id => id === 'core' ? CORE : id === 'clinical-trials' ? { id, base: 'trials/', list: 'trials/offline.json' } : { id, base: `simulators/${id}/`, list: `simulators/${id}/offline.json` };
const key = p => new URL(p, ROOT).pathname, record = async id => await caches.has('nu-' + id) ? (await (await caches.open('nu-' + id)).match(RECORD))?.json() : null;

const WANT = 'neurountangled-offline'; // the simulators this person asked for, so that a download that was cut off goes on the next time
export const wanted = () => { try { return JSON.parse(localStorage.getItem(WANT)) || []; } catch { return []; } };
const want = (id, on) => { const s = new Set(wanted()); s[on ? 'add' : 'delete'](id); try { localStorage.setItem(WANT, JSON.stringify([...s])); } catch { /* private window */ } };

export const start = () => navigator.serviceWorker.register(new URL('sw.js', ROOT), { updateViaCache: 'none' });
export async function saved() { const o = {}; for (const id of wanted()) { const r = await record(id); if (r) o[id] = r.at; } return o; }
export async function drop(id) { want(id, false); await lock(id, async () => { await caches.delete('nu-' + id); await caches.delete('nu-new-' + id); }); }
export async function save(id, tell) { want(id, true); navigator.storage?.persist?.().catch(() => {}); await sync('core'); await sync(id, tell); }
const lock = (id, f) => navigator.locks ? navigator.locks.request('nu-' + id, f) : f();

const get = async (path, tag, again = 3) => { // a busy server refuses a file now and then, so ask again before giving up
  const r = await fetch(new URL(`${path}?h=${tag}`, ROOT), { cache: 'no-store' }); if (r.ok) return r;
  if (!again || r.status < 500 && r.status !== 429) throw Error(`${path}: ${r.status}`);
  await new Promise(f => setTimeout(f, 1000 * (4 - again))); return get(path, tag, again - 1);
};
const print = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 6).map(x => x.toString(16).padStart(2, '0')).join('');

const sync = (id, tell) => lock(id, async () => {
  if (id !== 'core' && !wanted().includes(id)) return; // removed while this was waiting
  const { base, list } = item(id), now = Date.now(), L = (await (await get(list, now)).json()).files, old = (await record(id))?.files || {};
  // The page itself is always compared, in case someone changed a simulator and forgot to renew the list
  const page = await print(await (await get(base + INDEX, now)).arrayBuffer()), missed = page !== L[INDEX] && page !== old[INDEX];
  const todo = Object.keys(L).filter(f => old[f] !== L[f] || missed && CODE.test(f)), files = {}, next = await caches.open('nu-new-' + id);
  for (const f in L) if (old[f]) files[f] = old[f];
  let n = 0; const run = async () => {
    for (let f; (f = todo[n++]);) {
      const tag = missed && CODE.test(f) ? now : L[f], at = key(base + f), hold = `${at}?h=${tag}`; let r = await next.match(hold);
      if (!r) { const g = await get(base + f, tag); await next.put(hold, new Response(await g.blob(), { headers: { 'Content-Type': g.headers.get('content-type') || '' } })); r = await next.match(hold); }
      files[f] = await print(await r.arrayBuffer()); got.push([at, hold]); tell?.(got.length / todo.length);
      if (id !== 'core' && !wanted().includes(id)) throw Error('stopped');
    }
  }, got = [];
  await Promise.all(Array.from({ length: 6 }, run));
  const c = await caches.open('nu-' + id);
  for (const [at, hold] of got) await c.put(at, await next.match(hold));
  for (const f in old) if (!(f in L)) await c.delete(key(base + f));
  await c.put(RECORD, new Response(JSON.stringify({ at: now, files })));
  await caches.delete('nu-new-' + id);
});

// Bring every saved copy up to date. At most every ten minutes, because each page of the site asks for it.
export async function refresh(force) {
  const T = 'neurountangled-checked'; if (!force && Date.now() - (+localStorage.getItem(T) || 0) < 6e5) return;
  localStorage.setItem(T, Date.now());
  try { for (const id of ['core', ...wanted()]) await sync(id); } catch { localStorage.removeItem(T); /* no connection: the next page tries again */ }
}

/* On every page that loads this file */
const at = document.querySelector('meta[name=nu-saved]')?.content;
if (at != null && !document.getElementById('again')) { // offline.html says it itself
  const d = document.createElement('div'); d.setAttribute('role', 'status'); d.style.cssText = 'background:#ffb81f;color:#1f0922;font:600 15px/1.4 system-ui,sans-serif;padding:9px 16px;text-align:center;flex:none;width:100%;grid-column:1/-1;position:relative;z-index:6';
  d.textContent = `No connection. This is your saved copy${+at ? ' from ' + new Date(+at).toLocaleDateString('en-US', { month: 'long', day: 'numeric' }) : ''}. It updates when you are back online.`;
  document.body.prepend(d);
}
if (able && (app || navigator.serviceWorker.controller)) start().then(() => at == null && refresh()).catch(() => { /* private window */ });
