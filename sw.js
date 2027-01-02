/* Offline use. The network always comes first: a saved copy is shown only when there is no connection, so nobody who is online sees an old page.
   This file only reads what is saved. assets/offline.js saves it and keeps it up to date.
   The browser gets this file only after someone opens the site from their home screen or opens the page install/. */
const HERE = self.location.origin, RECORD = '/__saved';
// Pages that need the server, or whose links are private. They are never saved.
const LIVE = /^\/(teach|assignment|vote|slide|polls|rounds|mock|group|usage)(\/|$)/, OPEN = ['/teach/cases.json', '/teach/questions.json'];

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || u.origin !== HERE) return;
  const live = LIVE.test(u.pathname) && !OPEN.includes(u.pathname);
  if (live && q.mode !== 'navigate') return;
  e.respondWith(answer(q, u, live));
});

async function answer(q, u, live) {
  let r, err;
  try { r = await fetch(q); } catch (x) { err = x; }
  if (r && r.status < 500) return r;
  const c = live ? null : await saved(u.pathname, q);
  if (c) return c;
  if (r) return r;
  if (q.mode === 'navigate') { const o = await saved('/offline.html', q); if (o) return o; }
  throw err;
}

// Files are saved under their plain address, without ?v= or ?open=
async function saved(path, q) {
  const names = path.endsWith('/') ? [path + 'index.html'] : /\.\w+$/.test(path) ? [path] : [path, path + '/index.html'];
  for (const k of await caches.keys()) {
    if (!k.startsWith('nu-') || k.startsWith('nu-new-')) continue;
    const c = await caches.open(k);
    for (const n of names) {
      const r = await c.match(n); if (!r) continue;
      if (q.mode === 'navigate') { // tell the page that it is a saved copy, and from when
        const at = (await (await c.match(RECORD))?.json())?.at || 0, h = new Headers(r.headers); h.delete('content-length');
        return new Response((await r.text()).replace('<head>', `<head><meta name="nu-saved" content="${+at}">`), { headers: h });
      }
      const range = /^bytes=(\d+)-(\d*)$/.exec(q.headers.get('range') || '');
      if (!range) return r;
      const b = await r.blob(), a = +range[1], z = Math.min(range[2] ? +range[2] : Infinity, b.size - 1); // sound: Safari asks for a part of the file
      if (a > z) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${b.size}` } });
      return new Response(b.slice(a, z + 1), { status: 206, headers: { 'Content-Type': r.headers.get('content-type') || '', 'Content-Range': `bytes ${a}-${z}/${b.size}`, 'Accept-Ranges': 'bytes' } });
    }
  }
  return null;
}
