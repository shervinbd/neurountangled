/* Pure rules: time, consequences and scoring. No page code here. Tested in tests/engine.test.mjs.
   t is minutes since he arrived at 09:05. He was last well at 08:10, 55 minutes earlier. */
export const ARRIVE = 9 * 60 + 5, LAG = 55, KG = 82;
export const WEIGHT = { door: 10, exam: 6, ct: 8, treat: 14, artery: 10, angio: 16, unit: 12, mri: 6, cause: 5, home: 7, clinic: 6 };
export const ORDER = Object.keys(WEIGHT);
/* who does it, minutes. Your own tasks move the clock. The nurse works through hers beside you, one after another. */
export const TASKS = { well: ['you', 1], meds: ['you', 1], bleed: ['you', 1], base: ['you', 1], heart: ['you', 1], social: ['you', 6], glu: ['nurse', 1], iv: ['nurse', 3], kg: ['nurse', 1], alert: ['nurse', 1], ecg: ['nurse', 5], cath: ['nurse', 8] };
export const create = () => ({ v: 1, t: 0, nurse: 0, stage: 'door', did: {}, d: {}, at: {}, got: {}, harm: [], saved: [], near: [], fix: [] });
export const clock = t => { const m = ARRIVE + Math.round(t); return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

/* ---------- the first minutes ---------- */
export function task(s, k) {
  const [who, min] = TASKS[k]; if (s.did[k] != null) return;
  if (who === 'you') s.t += min, s.did[k] = s.t; else s.nurse = Math.max(s.nurse, s.t) + min, s.did[k] = s.nurse;
  if (k === 'alert') s.at.call = s.did[k];
}
export const leave = s => { s.t = Math.max(s.t, s.nurse); };
export const exam = s => { s.t += 4; };
export const toScanner = s => { s.t += 3; s.at.ct = s.t; s.t += 2; };

/* ---------- treatment ---------- */
export const tnk = kg => Math.min(25, kg * .25), alt = kg => Math.min(90, kg * .9);
/* 2026 guideline, Table 7: one dose for each 10 kg */
export const band = kg => kg < 60 ? 15 : kg < 70 ? 17.5 : kg < 80 ? 20 : kg < 90 ? 22.5 : 25;
export const doseOk = (drug, mg) => drug === 'tnk' ? Math.abs(mg - tnk(KG)) <= .51 || mg === band(KG) : drug === 'alt' ? Math.abs(mg - alt(KG)) <= 1.01 : false;
/* The last check before the drug. Returns every reason to stop, in a patient described by these findings. */
export function stops(o) {
  const r = [];
  if (o.ct !== 'clear') r.push('ct'); if (o.late == null || o.late > 270) r.push('time'); if (o.sbp >= 185 || o.dbp >= 110) r.push('pressure');
  if (o.inr > 1.7) r.push('clotting'); if (o.glu == null || o.glu < 60) r.push('glucose'); return r;
}
/* An unsafe order that somebody else caught. It stays on the record even though nobody was hurt. */
const near = (s, what) => (s.near ||= []).push([s.t, what]);
/* What was skipped at the bedside has to be done now, before the drug can go in. */
export function catchUp(s) { const o = []; for (const [k, m] of [['well', 1], ['meds', 1], ['glu', 2], ['kg', 2], ['iv', 3]]) if (s.did[k] == null) { s.t += m; s.did[k] = s.t; s.fix.push(k); o.push(k); } return o; }
export function pressure(s, k) { s.at.bp = s.t + { drip: 6, now: 9, low: 10, wait: 15 }[k]; s.d.bp = k; if (k === 'now') near(s, 'Unsafe order: the drug at a pressure of 198/112. The pharmacist stopped it'); s.t += { drip: 6, now: 9, low: 10, wait: 15 }[k]; }
export function timing(s, k) { s.d.when = k; s.t += { now: 0, labs: 25, never: 0 }[k]; s.d.lytic = k !== 'never'; }
export function give(s, drug, mg) { s.d.drug = drug; s.d.mg = mg; if (!doseOk(drug, mg)) near(s, `Unsafe order: ${drug === 'tnk' ? 'tenecteplase' : 'alteplase'} ${mg} mg. The pharmacist stopped it`); s.t += doseOk(drug, mg) ? 2 : 4; s.at.lytic = s.t; }
export function angiogram(s, perf) { s.t += perf ? 8 : 4; s.at.cta = s.t; s.d.perf = perf; }
export function team(s, k) {
  s.d.evt = k !== 'no'; s.d.call = k; if (k === 'no') return;
  if (k === 'wait') s.t += 60; const call = s.at.call != null && k === 'now' ? s.at.call : s.t; s.at.call = call; s.t = Math.max(s.t + 8, call + 30); s.at.groin = s.t;
}
export function firstPass(s) { s.t += 25; s.at.pass = s.t; }
export function again(s, k) { s.d.pass = k; if (k === 'again') { s.t += 12; s.at.open = s.t; } else s.t += 5; }

/* ---------- consequences ---------- */
export const treated = s => !!(s.d.lytic || s.at.open != null);
/* Fixed teaching rule: which of three real infarcts he ends up with */
export const infarct = s => s.at.open == null ? 'l' : s.at.open > 130 ? 'm' : 's';
export const ML = { s: 11, m: 42, l: 98 }, NIHSS24 = { s: 3, m: 8, l: 17 };
export function orders(s, o) {
  s.d.orders = o; const h = s.harm, rep = treated(s);
  if (rep && o.top === '220') h.push('bleed');
  if (s.at.open != null && o.top === '140') h.push('low');
  if (o.eat === 'eat') h.push('lungs');
}
export function swelling(s, picks) { s.d.swell = picks; if (!picks.includes('air') && !picks.includes('drugs')) s.harm.push('airway'); }
/* The complication has happened. The right response limits it. NEED: what must be done, and what must not. */
const NEED = { bleed: [['bct', 'cryo'], ['later', 'more']], low: [['fluid', 'scan'], ['sleep', 'beta']], lungs: [['sit', 'film'], ['thick']], airway: [['awake'], []] };
export function rescue(s, h, p) { const [must, not] = NEED[h], ok = must.every(k => p.includes(k) || (k === 'cryo' && !s.d.lytic)) && !not.some(k => p.includes(k)); if (ok) (s.saved ||= []).push(h); return ok; }
const cost = (s, h) => (h === 'bleed' ? 2 : 1) - ((s.saved || []).includes(h) ? 1 : 0);
export const mrs = s => Math.min(5, { s: 1, m: 2, l: 4 }[infarct(s)] + s.harm.reduce((a, h) => a + cost(s, h), 0));
/* Minutes later than a fast run of this same case */
export const FAST = 95;
export const lost = s => s.at.open == null ? null : Math.max(0, s.at.open - FAST);

/* ---------- scoring ---------- */
export const setScore = (picks, right) => Math.max(0, (picks.filter(p => right.includes(p)).length - picks.filter(p => !right.includes(p)).length) / right.length);
/* Each decision is kept as { stage, w, k (0 to 1), t (what), mine, best, why, ref } */
export const mark = (s, id, x) => { s.got[id] = { w: 1, ...x, k: Math.max(0, Math.min(1, +x.k)) }; };
export function stageScore(s, st) { const g = Object.values(s.got).filter(x => x.stage === st), w = g.reduce((a, x) => a + x.w, 0); return w ? g.reduce((a, x) => a + x.w * x.k, 0) / w * WEIGHT[st] : 0; }
/* Unsafe orders. Good decisions elsewhere cannot make up for one, so any of them caps the final score. */
export const CAP = 74;
const UNSAFE = { bleed: 'A pressure of up to 220/120 was allowed after treatment', low: 'The pressure was driven below 140 after the artery opened', lungs: 'He was fed before a swallow screen', airway: 'Swelling of the tongue was left untreated' };
export const unsafe = s => [...(s.near || []).map(x => x[1].replace(/^Unsafe order: /, 'You ordered ')), ...Object.keys(UNSAFE).filter(h => s.harm.includes(h)).map(h => UNSAFE[h]), ...(s.harm.includes('bleed') && ['d3', 'd7'].includes(s.d.start) ? ['Apixaban was started within days of a brain hemorrhage, without a new scan'] : [])];
export const final = s => unsafe(s).length ? Math.min(CAP, total(s)) : total(s);
export const total = s => Math.round(ORDER.reduce((a, st) => a + stageScore(s, st), 0));
