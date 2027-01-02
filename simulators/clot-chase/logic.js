/* The rules of the game, without any drawing. */
import { at } from './map.js?v=20261229clot4';

export const RATE = .3; // minutes on the clock for each second at the table
export const COST = { contrast: 1, open: 3, pull: 2 }, PAR = 25, GAP = 3, THIN = 12; // minutes, minutes, and mm: how close the wire gets to the clot, how far into a thin artery
export const ENTRY = { groin: ['ilr', -1], wrist: ['arm', -1] };

/* dir 1: with the blood, away from the heart. -1: against it. pos: mm from the end where the wire came in */
export function start(map, entry, clot = null) {
  const [e, dir] = ENTRY[entry]; return { map, entry, clot, path: [{ e, dir }], pos: 0, speed: 0, aim: null, t: 0, contrast: 0, wrong: [], seen: [e], phase: 'drive' };
}
export const here = s => s.path.at(-1);
export const edge = s => s.map.edges[here(s).e];
export const along = (s, pos = s.pos) => here(s).dir > 0 ? pos : edge(s).len - pos; // distance from the start of the edge
export const tip = s => at(edge(s), along(s));
const exit = (map, { e, dir }) => dir > 0 ? map.edges[e].to : map.edges[e].from;
export const ahead = s => exit(s.map, here(s));
/* The arteries to choose from at the next fork, as { e, dir } */
export const options = s => (s.map.nodes[ahead(s)] || []).filter(e => e !== here(s).e).map(e => ({ e, dir: s.map.edges[e].from === ahead(s) ? 1 : -1 }));
export const atFork = s => s.pos >= edge(s).len - .01 && options(s).length > 1;

/* Does this way lead to the clot? A wire goes against the blood toward the heart, then with it to the brain, and never turns back against it */
export function leads(map, way, clot, seen = new Set()) {
  const x = map.edges[way.e]; if (x.thin || seen.has(way.e)) return false; if (clot.e === way.e) return true;
  seen.add(way.e); const n = exit(map, way);
  return map.nodes[n].filter(e => e !== way.e).map(e => ({ e, dir: map.edges[e].from === n ? 1 : -1 })).some(o => (way.dir < 0 || o.dir > 0) && leads(map, o, clot, new Set(seen)));
}
/* On the way: every turn so far can still lead to the clot */
export const onTrack = s => !s.clot || s.path.every((w, i) => i === 0 || leads(s.map, w, s.clot) && !(s.path[i - 1].dir > 0 && w.dir < 0));
const fine = (s, o) => !s.clot || leads(s.map, o, s.clot) && !(here(s).dir > 0 && o.dir < 0);

export function aim(s, e) { if (options(s).some(o => o.e === e)) s.aim = e; return s.aim; }

/* Moves the wire for dt seconds. push: 1 forward, -1 back. Returns what happened: 'fork', 'enter', 'wrong', 'clot', 'thin', 'end', 'start' or null */
export function step(s, dt, push) {
  if (s.phase !== 'drive') return null; s.t += dt * RATE; if (!push) { s.speed = 0; return null; }
  s.speed = Math.min(1, s.speed + dt * 3); const x = edge(s); let go = x.v * s.speed * dt * (push < 0 ? 1.5 : 1);
  if (push < 0) {
    s.pos -= go; if (s.pos > 0) return null;
    if (s.path.length === 1) { s.pos = 0; return 'start'; }
    s.path.pop(); s.pos = edge(s).len; s.aim = null; s.speed = 0; return options(s).length > 1 ? 'fork' : null;
  }
  const next = s.pos + go;
  if (s.clot && s.clot.e === x.id) { const c = (here(s).dir > 0 ? s.clot.d : x.len - s.clot.d) - GAP; if (s.pos <= c + .01 && next >= c) { s.pos = c; s.phase = 'clot'; return 'clot'; } }
  if (x.thin && next >= THIN) { s.pos = THIN; return 'thin'; }
  if (next < x.len) { s.pos = next; return null; }
  s.pos = x.len; const O = options(s); if (!O.length) return 'end';
  const o = O.length === 1 ? O[0] : O.find(o => o.e === s.aim); if (!o) { s.speed = 0; return 'fork'; }
  const before = onTrack(s), good = fine(s, o); s.path.push(o); s.pos = .02; s.aim = null; if (!s.seen.includes(o.e)) s.seen.push(o.e);
  if (before && !good) { s.wrong.push(o.e); return 'wrong'; } return 'enter';
}
export function inject(s) { s.contrast++; s.t += COST.contrast; }
export function open(s) { if (s.phase === 'clot') { s.phase = 'open'; s.t += COST.open; } }
/* Draws the wire back by some mm, with the clot in the device */
export function back(s, mm) { s.pos -= mm; while (s.pos < 0 && s.path.length > 1) { s.path.pop(); s.pos += edge(s).len; } s.pos = Math.max(0, s.pos); }
export function pull(s) { if (s.phase === 'open') { s.phase = 'done'; s.t += COST.pull; } }

/* Stars: the artery is open, no wrong turn (and the right plan), and inside the time. The score weighs the route more than the clock */
export function result(s, plan = null) {
  const wrong = s.wrong.length, fast = s.t <= PAR, clean = !wrong && plan !== false;
  return { minutes: Math.round(s.t), wrong, fast, clean, stars: 1 + clean + fast, score: Math.max(.3, Math.round((1 - .2 * wrong - (plan === false ? .2 : 0) - (fast ? 0 : .1)) * 100) / 100) };
}
