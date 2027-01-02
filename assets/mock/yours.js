/* "Make it yours": what an instructor changed in a patient, as a small plain object. This file checks it, puts it into the patient, saves it and packs it into a link.
   Some changes alter the right treatment. Those that the review understands change the steps it looks for. The others are listed in unjudged(), so that the review never teaches something wrong about them.
   { v, name, base, age, lkw, sys, dia, glu, kg, thin, inr, nih, exam, alert, hand, off: [surprises that are not offered], plan: [{ id or s, to, at }], roles, ask: { role: text }, questions, points, drug, goals: { ct, lytic, groin } } */
import { CASES } from 'code-cases';
import { hm } from 'code-engine';
const text = (t, most) => typeof t === 'string' ? t.normalize('NFC').replace(/[\p{C}\p{Z}\s]+/gu, ' ').trim().slice(0, most) : '', whole = (v, lo, hi) => Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : undefined;
export const ALL = ['lead', 'nurse', 'scan', 'pharm', 'family', 'watch'], NEED = ['lead', 'nurse', 'scan', 'pharm', 'family'], PHONES = NEED, MOST = { own: 8, lines: 5, s: 120, line: 200 };
const caseOf = id => CASES.find(c => c.id === id);
/* Which details can change in this patient without a guess about the right treatment */
export const TIMES = [[30, '30 minutes'], [60, '1 hour'], [90, '1 hour and 30 minutes'], [120, '2 hours'], [180, '3 hours'], [300, '5 hours']];
export function can(id) {
  const c = caseOf(id); if (!c) return {}; const low = c.glu < 60, seen = c.mid == null && c.arr - c.lkw < 200 && !c.blood && !low;
  return { thin: !c.blood && !low && !c.doac, glu: !low, lkw: seen ? TIMES.filter(([m]) => m < 200 || c.evt && !c.doac) : [], sys: c.blood ? [150, 240] : [100, 240], evt: !!c.evt };
}
export function clean(o) {
  if (!o || typeof o !== 'object' || !caseOf(o.base)) return null; const K = can(o.base), m = { v: 1, name: text(o.name, 40) || 'My patient', base: o.base }, put = (k, v) => { if (v !== undefined && v !== '') m[k] = v; };
  put('age', whole(o.age, 18, 100)); if (K.lkw.some(([t]) => t === o.lkw)) m.lkw = o.lkw; put('sys', whole(o.sys, ...K.sys)); put('dia', whole(o.dia, 40, 140)); if (m.sys && m.dia > m.sys - 10) m.dia = m.sys - 10;
  if (K.glu) put('glu', whole(o.glu, 60, 400)); put('kg', whole(o.kg, 35, 200)); if (K.thin && (o.thin === 'apix' || o.thin === 'warf')) { m.thin = o.thin; if (o.thin === 'warf') m.inr = Number.isFinite(o.inr) ? Math.max(1, Math.min(8, Math.round(o.inr * 10) / 10)) : 2.4; }
  put('nih', whole(o.nih, 0, 42)); put('exam', text(o.exam, 240)); put('alert', text(o.alert, 160)); put('hand', text(o.hand, 400));
  const ids = L => (Array.isArray(L) ? L : []).filter(x => typeof x === 'string' && /^x-[a-z]{1,10}$/.test(x) && x !== 'x-own' && x !== 'x-set').slice(0, 30), off = [...new Set(ids(o.off))]; if (off.length) m.off = off;
  const plan = (Array.isArray(o.plan) ? o.plan : []).slice(0, 24).map(p => { if (!p || typeof p !== 'object') return null; const at = whole(p.at, 1, 120), s = text(p.s, MOST.s), r = {}; if (s) { r.s = s; if (PHONES.includes(p.to)) r.to = p.to; } else if (ids([p.id]).length && at !== undefined) r.id = p.id; else return null; if (at !== undefined) r.at = at; return r; }).filter(Boolean); const own = plan.filter(p => p.s).slice(0, MOST.own), set = plan.filter(p => p.id && !off.includes(p.id)); if (own.length + set.length) m.plan = [...set, ...own];
  if (Array.isArray(o.roles)) { const r = ALL.filter(x => x === 'lead' || o.roles.includes(x)); if (r.length < ALL.length) m.roles = r; }
  const ask = Object.fromEntries(ALL.map(r => [r, text(o.ask?.[r], MOST.line)]).filter(x => x[1])); if (Object.keys(ask).length) m.ask = ask;
  for (const k of ['questions', 'points']) { const L = (Array.isArray(o[k]) ? o[k] : []).map(t => text(t, MOST.line)).filter(Boolean).slice(0, MOST.lines); if (L.length) m[k] = L; }
  if (o.drug === 'tnk' || o.drug === 'alt') m.drug = o.drug; const goals = Object.fromEntries([['ct', 10, 60], ['lytic', 15, 90], ['groin', 30, 150]].map(([k, a, b]) => [k, whole(o.goals?.[k], a, b)]).filter(x => x[1] !== undefined)); if (Object.keys(goals).length) m.goals = goals;
  return m;
}
/* The words that everyone reads, with the new age and numbers in them. What the instructor wrote wins */
export function words(m) {
  const c = caseOf(m.base); let alert = c.alert, hand = c.hand; if (m.age) alert = alert.replace(/^(Woman|Man), \d+/, `$1, ${m.age}`);
  if (m.glu) hand = hand.replace(/Glucose is \d+/, `Glucose is ${m.glu}`); if (m.sys || m.dia) hand = hand.replace(/The pressure is \d+\/\d+/, `The pressure is ${m.sys || c.bp[0]}/${m.dia || c.bp[1]}`); return { alert: m.alert || alert, hand: m.hand || hand };
}
/* What the review cannot judge. The instructor reads this in the editor, and everyone in the review */
export const unjudged = m => !m ? [] : [(m.nih != null || m.exam) && 'the exam', (m.alert || m.hand) && 'the story in your own words', m.plan?.some(p => p.s) && 'your own surprises', m.ask && 'your own tasks for a role'].filter(Boolean);
/* c: a copy of the patient. steps: { hold, inr } makers from team.js, so that a change before the start teaches the same as the surprise */
export function put(c, m, say) {
  Object.assign(c, words(m)); c.yours = m; if (m.age && m.age !== +(caseOf(c.id).alert.match(/\d+/)?.[0])) c.other = true;
  if (m.kg) c.kg = m.kg; if (m.glu) c.glu = m.glu; if (m.exam) c.exam = m.exam;
  if (m.lkw) { c.lkw = c.arr - m.lkw; c.say.lkw = [`Last well at ${hm(c.lkw)}`, c.say.lkw[1]]; }
  if (m.sys || m.dia) { c.bp = [m.sys || c.bp[0], Math.min(m.dia || c.bp[1], (m.sys || c.bp[0]) - 10)]; say.pressure(c); }
  if (m.kg) say.weight(c); if (m.lkw > 270) say.late(c); if (m.thin === 'apix') say.apix(c); if (m.thin === 'warf') say.warf(c, m.inr);
  return c;
}

/* ---------- saved in this browser, and in a link ---------- */
const KEY = 'neurountangled-mock-yours', read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
export const saved = () => read().map(x => ({ id: x.id, m: clean(x.m) })).filter(x => x.m && typeof x.id === 'string');
const write = L => { try { localStorage.setItem(KEY, JSON.stringify(L)); return true; } catch { return false; } };
export const save = (id, m) => { const L = saved(), k = L.findIndex(x => x.id === id); if (k < 0) L.unshift({ id, m }); else L[k] = { id, m }; return write(L.slice(0, 50)); };
export const drop = id => write(saved().filter(x => x.id !== id));
export const newId = () => 'y' + crypto.getRandomValues(new Uint32Array(2)).join('').slice(0, 14);
const pipe = async (b, s) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer());
export async function encode(m) { const b = await pipe(new TextEncoder().encode(JSON.stringify(clean(m))), new CompressionStream('deflate-raw')); return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
export async function decode(t) { if (t.length > 12000) return null; const b = await pipe(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), new DecompressionStream('deflate-raw')); return b.length > 40000 ? null : clean(JSON.parse(new TextDecoder().decode(b))); }
