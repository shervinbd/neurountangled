/* The connection to a live poll or a teaching session on rounds, shared by the instructor's page and the phones. It waits for news and never asks again and again. */
// Empty means that polls are switched off, and the site then does not mention them. On a developer's own computer it is the local server.
export const SERVER = ['localhost', '127.0.0.1'].includes(location.hostname) ? 'http://localhost:8787' : 'https://polls.neurountangled.com';
const NET = window.pollNet || { // a preview can put its own server here
  on: !!SERVER,
  create: async (key, what = 'rooms') => { const r = await fetch(`${SERVER}/${what}`, { method: 'POST', body: key }); if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'busy'); return r.json(); },
  open: (code, what = 'rooms') => new WebSocket(`${SERVER.replace(/^http/, 'ws')}/${what}/${code}`)
};
export const available = NET.on, create = NET.create;
export const SAY = {
  gone: 'There is no poll with this code. Check the letters, or ask your instructor for a new code.', key: 'This browser did not start that poll.', out: 'Your instructor removed you from this poll.', full: 'This poll is full.',
  name: 'Choose a nickname first.', slow: 'Too many polls were started from your network. Wait a minute and try again.', bad: 'Something went wrong. Reload the page.', busy: 'The poll server is not answering. If it stays like this, it may have reached its daily limit, which resets at midnight UTC.'
};
/* hello: the first message. on: { state(view), ended(), error(code), link(true or false) }.
   what: 'rounds' for a teaching session, 'mocks' for a mock code. Those have to notice a lost signal within seconds, so it asks more often and never gives up while the page is open */
export function connect(code, hello, on, what = 'rooms') {
  const quick = what !== 'rooms'; let ws, tries = 0, stop = false, timer, beat, seen = false, due;
  const check = () => { if (ws.readyState !== 1) return; ws.send('ping'); if (quick) due ||= setTimeout(() => { due = null; const old = ws; old.onopen = old.onmessage = old.onclose = null; old.close(); on.link(false); go(); }, 6000); };
  const go = () => {
    clearTimeout(timer); clearTimeout(due); due = null; clearInterval(beat); const me = ws = NET.open(code, what); if (quick) due = setTimeout(() => { due = null; ws.close(); }, 12000);
    // a socket that was already replaced says nothing more. Without this, one that closes late would open a second connection
    ws.onopen = () => { if (ws !== me) return me.close(); ws.send(JSON.stringify(hello())); clearInterval(beat); beat = setInterval(check, quick ? 20000 : 60000); };
    ws.onmessage = e => { if (ws !== me) return; clearTimeout(due); due = null; if (e.data === 'pong') return; const m = JSON.parse(e.data); if (m.t === 'error') { stop = true; on.error(m.error); } else if (m.t === 'ended') { stop = true; on.ended(); } else { tries = 0; seen = true; on.link(true); on.state(m); } };
    ws.onclose = () => { if (ws !== me) return; clearInterval(beat); if (stop) return; if (!seen && tries >= 4 && !quick) { stop = true; on.error('busy'); return; } on.link(false); timer = setTimeout(go, Math.min(quick ? 8000 : 30000, 1000 * 2 ** tries++) * (.7 + Math.random() * .6)); }; // spread out, so a class does not return in one moment
  };
  // a phone that was asleep comes back at once
  const wake = () => { if (document.visibilityState !== 'visible' || stop) return; if (ws.readyState > 1) { clearTimeout(timer); go(); } else if (quick) check(); };
  document.addEventListener('visibilitychange', wake); if (quick) addEventListener('online', wake); go();
  return { send: m => ws.readyState === 1 && (ws.send(JSON.stringify(m)), true), close: () => { stop = true; clearTimeout(timer); clearTimeout(due); clearInterval(beat); document.removeEventListener('visibilitychange', wake); removeEventListener('online', wake); ws.close(); } };
}
