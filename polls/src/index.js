/* The poll server: a Cloudflare Worker with one Durable Object for each poll, and one for the results of each assignment,
   one for each teaching session on rounds, one for each mock code of a team, one for each group activity in class, one for each game of Brain Board, and a single one that counts how often each simulator is used.
   Phones keep one WebSocket open and wait. Nothing asks for results again and again, so a class uses few of the free plan's daily requests. */
import { DurableObject } from 'cloudflare:workers';
import { Room, LIMIT } from './room.js';
import { Results } from './results.js';
import { Rounds, LIMIT as ROUNDS } from './rounds.js';
import { Mock, LIMIT as MOCK } from './mock.js';
import { Group, LIMIT as GROUP } from './group.js';
import { Board, LIMIT as BOARD } from './board.js';
import { Usage, LIMIT as USAGE, parse, dayOf } from './usage.js';

const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ'; // no vowels, so a code never spells a word
const CODE = /^[BCDFGHJKLMNPQRSTVWXZ]{5}$/;
const random = n => crypto.getRandomValues(new Uint8Array(n));
const newCode = () => { let c = ''; while (c.length < 5) for (const b of random(8)) if (b < 240 && c.length < 5) c += LETTERS[b % 20]; return c; };
const hash = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');

let full = ''; // the day on which counting has stopped, so that the counter is not even asked again

export default {
  async fetch(req, env) {
    const url = new URL(req.url), origin = req.headers.get('Origin') || '', ok = env.ORIGINS.split(' ').includes(origin);
    const head = { 'Access-Control-Allow-Origin': ok ? origin : 'null', Vary: 'Origin', 'Cache-Control': 'no-store' }, say = (o, status = 200) => Response.json(o, { status, headers: head });
    if (!ok) return say({ error: 'origin' }, 403); // only the site's own pages
    if (req.method === 'OPTIONS') return new Response(null, { headers: { ...head, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Max-Age': '86400' } });
    if (req.method === 'POST' && url.pathname === '/count') { // a simulator was used. Nothing about the visitor is read here, not even the address
      const m = +req.headers.get('Content-Length') <= USAGE.text && parse((await req.text()).slice(0, USAGE.text)); if (!m) return say({ error: 'bad' }, 400);
      const day = dayOf(Date.now()); if (full !== day && !(env.COUNTS && !(await env.COUNTS.limit({ key: 'all' })).success) && !(await env.USAGE.get(env.USAGE.idFromName('all')).add(m))) full = day;
      return new Response(null, { status: 204, headers: head });
    }
    if (req.method === 'POST' && url.pathname === '/usage') { // the owner's page
      if (!env.USAGE_KEY_HASH || await hash((await req.text()).slice(0, 80)) !== env.USAGE_KEY_HASH) return say({ error: 'key' }, 403);
      return say(await env.USAGE.get(env.USAGE.idFromName('all')).read());
    }
    // The address is used only to count, for one minute, and is not stored
    if (env.NEW_ROOMS && ['/rooms', '/rounds', '/mocks', '/groups', '/boards'].includes(url.pathname) && !(await env.NEW_ROOMS.limit({ key: req.headers.get('CF-Connecting-IP') || '' })).success) return say({ error: 'slow' }, 429);
    if (req.method === 'POST' && url.pathname === '/rooms') {
      // The instructor's page made this key and nobody else has it. The same key finds the same open poll again,
      // so a prepared poll opens on any computer, and every slide of a talk joins one poll, without an account.
      const key = (await req.text()).slice(0, 80); if (!/^[\w-]{32,64}$/.test(key)) return say({ error: 'bad' }, 400);
      const h = await hash(key), code = await env.DECKS.get(env.DECKS.idFromName(h)).room(h);
      return code ? say({ code }) : say({ error: 'busy' }, 503);
    }
    if (req.method === 'POST' && ['/rounds', '/mocks', '/groups', '/boards'].includes(url.pathname)) { // a teaching session, a mock code, a group activity or a game. The teacher's phone made this key and keeps it
      const all = { '/rounds': env.ROUNDS, '/mocks': env.MOCKS, '/groups': env.GROUPS, '/boards': env.BOARDS }[url.pathname];
      const key = (await req.text()).slice(0, 80); if (!/^[\w-]{32,64}$/.test(key)) return say({ error: 'bad' }, 400); const h = await hash(key);
      for (let k = 0; k < 5; k++) { const code = newCode(); if (await all.get(all.idFromName(code)).create(h)) return say({ code }); }
      return say({ error: 'busy' }, 503);
    }
    if (req.method === 'POST' && /^\/results(\/[0-9a-f]{20})?$/.test(url.pathname)) {
      if (env.RESULT_CALLS && !(await env.RESULT_CALLS.limit({ key: req.headers.get('CF-Connecting-IP') || '' })).success) return say({ error: 'slow' }, 429);
      const raw = await req.text(); let m; try { m = raw.length < 14000 && JSON.parse(raw); } catch { /* said below */ } if (!m || typeof m !== 'object') return say({ error: 'bad' }, 400);
      const secret = String(m.key || m.token || ''), h = await hash(secret), id = url.pathname.slice(9), at = i => env.RESULTS.get(env.RESULTS.idFromName(i));
      if (!id) { if (!/^[0-9a-f]{64}$/.test(secret)) return say({ error: 'bad' }, 400); const i = h.slice(0, 20), r = await at(i).make(h, { pub: String(m.pub), ends: m.ends }); return say(r.error ? r : { id: i, ends: r.ends }, r.error ? 400 : 200); } // the address comes from the key, so nobody else can take it
      const r = await at(id).act({ t: m.t, token: m.token, box: m.box, i: m.i, d: m.d }, h); return say(r, r.error ? { gone: 404, key: 403, out: 403 }[r.error] || 400 : 200);
    }
    const m = url.pathname.match(/^\/(rooms|rounds|mocks|groups|boards)\/([A-Z]{5})$/);
    if (m && CODE.test(m[2]) && req.headers.get('Upgrade') === 'websocket') { const all = { rooms: env.ROOMS, rounds: env.ROUNDS, mocks: env.MOCKS, groups: env.GROUPS, boards: env.BOARDS }[m[1]]; return all.get(all.idFromName(m[2])).fetch(req); }
    return say({ error: 'gone' }, 404);
  }
};

/* Remembers which poll belongs to a key, by its hash, until that poll is over */
export class Deck extends DurableObject {
  room(h) { return this.busy ||= this.find(h).finally(() => { this.busy = null; }); } // two slides that ask at once get one poll
  async find(h) {
    const at = c => this.env.ROOMS.get(this.env.ROOMS.idFromName(c)), old = await this.ctx.storage.get('code');
    if (old && await at(old).belongs(h)) return old;
    for (let k = 0; k < 5; k++) { const c = newCode(); if (await at(c).create(c, h)) { await this.ctx.storage.put('code', c); await this.ctx.storage.setAlarm(Date.now() + LIMIT.hours * 3600e3); return c; } }
    return null;
  }
  async alarm() { await this.ctx.storage.deleteAll(); }
}

export class PollRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    const sql = ctx.storage.sql; this.made = false;
    const table = () => { if (this.made) return; this.made = true; sql.exec('CREATE TABLE IF NOT EXISTS meta (id INTEGER PRIMARY KEY, json TEXT)'); sql.exec('CREATE TABLE IF NOT EXISTS voters (i INTEGER PRIMARY KEY, json TEXT)'); sql.exec('CREATE TABLE IF NOT EXISTS votes (n INTEGER, i INTEGER, c INTEGER, PRIMARY KEY (n, i)) WITHOUT ROWID'); };
    const store = {
      load: () => {
        if (!sql.exec("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'meta'").toArray().length) return {}; // a wrong code leaves nothing behind
        table(); const meta = sql.exec('SELECT json FROM meta').toArray()[0], votes = [];
        for (const r of sql.exec('SELECT n, i, c FROM votes')) (votes[r.n] ||= new Map()).set(r.i, r.c);
        return { meta: meta && JSON.parse(meta.json), voters: sql.exec('SELECT json FROM voters ORDER BY i').toArray().map(r => JSON.parse(r.json)), votes };
      },
      meta: m => { table(); sql.exec('INSERT OR REPLACE INTO meta VALUES (1, ?)', JSON.stringify(m)); },
      voter: v => sql.exec('INSERT OR REPLACE INTO voters VALUES (?, ?)', v.i, JSON.stringify(v)),
      vote: (n, i, c) => sql.exec('INSERT OR REPLACE INTO votes VALUES (?, ?, ?)', n, i, c),
      unvote: i => sql.exec('DELETE FROM votes WHERE i = ?', i),
      clear: () => { this.made = false; }
    };
    const conns = () => ctx.getWebSockets().map(ws => ({ who: ws.deserializeAttachment()?.who, send: o => { try { ws.send(JSON.stringify(o)); } catch { /* it just closed */ } }, close: () => { try { ws.close(1000, 'done'); } catch { /* it just closed */ } } }));
    this.room = new Room(store, conns);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); // answered without waking this object
  }
  async create(code, keyHash) { if (!this.room.create(code, keyHash)) return false; await this.ctx.storage.setAlarm(this.room.meta.ends); return true; }
  belongs(keyHash) { return this.room.meta?.keyHash === keyHash; }
  async fetch() {
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server); server.serializeAttachment({ who: null, n: 0 });
    if (!this.room.meta) { server.send('{"t":"error","error":"gone"}'); server.close(1000, 'gone'); }
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, raw) {
    const at = ws.deserializeAttachment() || { who: null, n: 0 }, no = error => { ws.send(JSON.stringify({ t: 'error', error })); ws.close(1000, error); };
    if (typeof raw !== 'string' || raw.length > LIMIT.message || ++at.n > (at.who?.role === 'host' ? 3000 : 400)) return no('bad');
    let m; try { m = JSON.parse(raw); } catch { return no('bad'); }
    if (!m || typeof m !== 'object') return no('bad');
    if (!at.who) {
      const r = this.room.hello(m, m.t === 'host' ? await hash(String(m.key || '')) : ''); if (r.error) return no(r.error);
      at.who = r.who; ws.serializeAttachment(at); return this.room.tell(r.who, true);
    }
    ws.serializeAttachment(at);
    if (this.room.act(at.who, m) === 'end') await this.wipe();
  }
  webSocketClose(ws) { const at = ws.deserializeAttachment(); ws.serializeAttachment({ who: null, n: 0 }); if (at?.who?.role === 'voter') this.room.tell({ role: 'host' }); }
  webSocketError(ws) { this.webSocketClose(ws); }
  async alarm() { this.room.end(); await this.wipe(); }
  async wipe() { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }
}

/* Who finished what in one assignment, locked so that only the instructor's link can open it. It deletes itself. */
export class ResultBox extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.r = new Results(ctx.storage); }
  make(h, m) { return this.ctx.blockConcurrencyWhile(async () => { const r = await this.r.make(h, m); if (r.made) await this.ctx.storage.setAlarm(r.ends); return r; }); }
  act(m, h) { return this.ctx.blockConcurrencyWhile(async () => { const r = await this.r.act(m, h); if (r.end) await this.ctx.storage.deleteAlarm(); return r; }); }
  async alarm() { await this.ctx.storage.deleteAll(); }
}

/* How often each simulator is used, as numbers for each day */
export class UsageCount extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.u = new Usage(ctx.storage.sql); }
  add(m) { return this.u.add(m); }
  read() { return this.u.read(); }
}

/* One teaching session on rounds. It sleeps while nobody taps, and wakes with what it last wrote down */
export class RoundsRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); const kv = ctx.storage.kv;
    this.of = ws => ({ id: ws.deserializeAttachment()?.id, who: ws.deserializeAttachment()?.who, send: o => { try { ws.send(JSON.stringify(o)); } catch { /* it just closed */ } }, close: () => { try { ws.close(1000, 'done'); } catch { /* it just closed */ } } });
    this.room = new Rounds({ load: () => kv.get('s'), save: s => kv.put('s', s), clear: () => { /* wipe() does it */ } }, () => ctx.getWebSockets().filter(ws => ws.readyState === 1).map(this.of));
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  async create(h) { if (this.room.s) return false; this.room.create(h); await this.ctx.storage.setAlarm(this.room.ends); return true; }
  async fetch() {
    const [client, server] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(server); server.serializeAttachment({ who: null, n: 0, id: crypto.randomUUID() });
    if (!this.room.s) { server.send('{"t":"error","error":"gone"}'); server.close(1000, 'gone'); }
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, raw) {
    const at = ws.deserializeAttachment() || { who: null, n: 0 }, no = error => { ws.send(JSON.stringify({ t: 'error', error })); ws.close(1000, error); };
    if (typeof raw !== 'string' || raw.length > ROUNDS.message || ++at.n > ROUNDS[at.who?.role || 'learner']) return no('bad');
    let m; try { m = JSON.parse(raw); } catch { return no('bad'); } if (!m || typeof m !== 'object') return no('bad');
    if (!at.who) { const r = this.room.hello(m, m.t === 'teach' ? await hash(String(m.key || '')) : ''); if (r.error) return no(r.error); at.who = r.who; ws.serializeAttachment(at); return this.room.enter(this.of(ws)); }
    ws.serializeAttachment(at); if (this.room.act(this.of(ws), m) === 'end') return this.wipe();
    if (this.room.stale) this.timer ||= setTimeout(() => { this.timer = null; if (this.room.stale) this.room.save(); }, 3000); // one write for many taps. If it is lost, the teacher's page sends the taps again
  }
  webSocketClose(ws) { ws.serializeAttachment({ who: null, n: 0 }); if (this.room.s) this.room.people(); }
  webSocketError(ws) { this.webSocketClose(ws); }
  async alarm() { const next = this.room.ring(); if (next) await this.ctx.storage.setAlarm(next); else await this.wipe(); }
  async wipe() { clearTimeout(this.timer); this.timer = null; await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }
}

/* One mock code stroke for a team. It wakes only when someone presses something: every screen runs the clock by itself */
export class MockRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); const kv = ctx.storage.kv;
    this.of = ws => ({ id: ws.deserializeAttachment()?.id, who: ws.deserializeAttachment()?.who, send: o => { try { ws.send(JSON.stringify(o)); } catch { /* it just closed */ } }, close: () => { try { ws.close(1000, 'done'); } catch { /* it just closed */ } } });
    this.room = new Mock({ load: () => kv.get('s'), save: s => kv.put('s', s), clear: () => { /* wipe() does it */ } }, () => ctx.getWebSockets().filter(ws => ws.readyState === 1).map(this.of));
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  async create(h) { if (this.room.s) return false; this.room.create(h); await this.ctx.storage.setAlarm(this.room.ends); return true; }
  async fetch() {
    const [client, server] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(server); server.serializeAttachment({ who: null, n: 0, id: crypto.randomUUID() });
    if (!this.room.s) { server.send('{"t":"error","error":"gone"}'); server.close(1000, 'gone'); }
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, raw) {
    const at = ws.deserializeAttachment() || { who: null, n: 0 }, no = error => { ws.send(JSON.stringify({ t: 'error', error })); ws.close(1000, error); };
    if (typeof raw !== 'string' || raw.length > (at.who?.role === 'host' ? MOCK.setup + 200 : MOCK.message) || ++at.n > MOCK[at.who?.role || 'person']) return no('bad');
    let m; try { m = JSON.parse(raw); } catch { return no('bad'); } if (!m || typeof m !== 'object') return no('bad');
    if (!at.who) { const r = this.room.hello(m, m.t === 'host' ? await hash(String(m.key || '')) : ''); if (r.error) return no(r.error); at.who = r.who; ws.serializeAttachment(at); return this.room.enter(this.of(ws)); }
    ws.serializeAttachment(at); if (this.room.act(this.of(ws), m) === 'end') await this.wipe();
  }
  webSocketClose(ws) { ws.serializeAttachment({ who: null, n: 0 }); this.room.left(); }
  webSocketError(ws) { this.webSocketClose(ws); }
  async alarm() { const next = this.room.ring(); if (next) await this.ctx.storage.setAlarm(next); else await this.wipe(); }
  async wipe() { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }
}

/* One group activity in class: teams that localize a lesion, or everyone reading one scan. It wakes only when someone presses something */
export class GroupRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); const kv = ctx.storage.kv;
    this.of = ws => ({ id: ws.deserializeAttachment()?.id, who: ws.deserializeAttachment()?.who, send: o => { try { ws.send(JSON.stringify(o)); } catch { /* it just closed */ } }, close: () => { try { ws.close(1000, 'done'); } catch { /* it just closed */ } } });
    this.room = new Group({ load: () => kv.get('s'), save: s => kv.put('s', s), clear: () => { /* wipe() does it */ } }, () => ctx.getWebSockets().filter(ws => ws.readyState === 1).map(this.of));
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  async create(h) { if (this.room.s) return false; this.room.create(h); await this.ctx.storage.setAlarm(this.room.ends); return true; }
  async fetch() {
    const [client, server] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(server); server.serializeAttachment({ who: null, n: 0, id: crypto.randomUUID() });
    if (!this.room.s) { server.send('{"t":"error","error":"gone"}'); server.close(1000, 'gone'); }
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, raw) {
    const at = ws.deserializeAttachment() || { who: null, n: 0 }, no = error => { ws.send(JSON.stringify({ t: 'error', error })); ws.close(1000, error); };
    if (typeof raw !== 'string' || raw.length > GROUP.message || ++at.n > GROUP[at.who?.role || 'person']) return no('bad');
    let m; try { m = JSON.parse(raw); } catch { return no('bad'); } if (!m || typeof m !== 'object') return no('bad');
    if (!at.who) { const r = this.room.hello(m, m.t === 'host' ? await hash(String(m.key || '')) : ''); if (r.error) return no(r.error); at.who = r.who; ws.serializeAttachment(at); return this.room.enter(this.of(ws)); }
    ws.serializeAttachment(at); if (this.room.act(this.of(ws), m) === 'end') await this.wipe();
  }
  webSocketClose(ws) { ws.serializeAttachment({ who: null, n: 0 }); this.room.left(); }
  webSocketError(ws) { this.webSocketClose(ws); }
  async alarm() { const next = this.room.ring(); if (next) await this.ctx.storage.setAlarm(next); else await this.wipe(); }
  async wipe() { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }
}

/* One game of Brain Board. It works like GroupRoom, with other rules */
export class BoardRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); const kv = ctx.storage.kv;
    this.of = ws => ({ id: ws.deserializeAttachment()?.id, who: ws.deserializeAttachment()?.who, send: o => { try { ws.send(JSON.stringify(o)); } catch { /* it just closed */ } }, close: () => { try { ws.close(1000, 'done'); } catch { /* it just closed */ } } });
    this.room = new Board({ load: () => kv.get('s'), save: s => kv.put('s', s), clear: () => { /* wipe() does it */ } }, () => ctx.getWebSockets().filter(ws => ws.readyState === 1).map(this.of));
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  async create(h) { if (this.room.s) return false; this.room.create(h); await this.ctx.storage.setAlarm(this.room.ends); return true; }
  async fetch() {
    const [client, server] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(server); server.serializeAttachment({ who: null, n: 0, id: crypto.randomUUID() });
    if (!this.room.s) { server.send('{"t":"error","error":"gone"}'); server.close(1000, 'gone'); }
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, raw) {
    const at = ws.deserializeAttachment() || { who: null, n: 0 }, no = error => { ws.send(JSON.stringify({ t: 'error', error })); ws.close(1000, error); };
    if (typeof raw !== 'string' || raw.length > BOARD.message || ++at.n > BOARD[at.who?.role || 'person']) return no('bad');
    let m; try { m = JSON.parse(raw); } catch { return no('bad'); } if (!m || typeof m !== 'object') return no('bad');
    if (!at.who) { const r = this.room.hello(m, m.t === 'host' ? await hash(String(m.key || '')) : ''); if (r.error) return no(r.error); at.who = r.who; ws.serializeAttachment(at); return this.room.enter(this.of(ws)); }
    ws.serializeAttachment(at); if (this.room.act(this.of(ws), m) === 'end') await this.wipe();
  }
  webSocketClose(ws) { ws.serializeAttachment({ who: null, n: 0 }); this.room.left(); }
  webSocketError(ws) { this.webSocketClose(ws); }
  async alarm() { const next = this.room.ring(); if (next) await this.ctx.storage.setAlarm(next); else await this.wipe(); }
  async wipe() { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }
}
