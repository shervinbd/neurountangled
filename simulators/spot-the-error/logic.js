/* The rules of the game. No screen code here, so the tests, the page and the class activity use the same file. */
const wrong = l => typeof l === 'object' && !!l.ok; // a line with a mistake holds what it should say
export const MAX = 3;
export const errors = c => c.lines.flatMap((l, i) => wrong(l) ? [i] : []);
/* a tap on a line marks it or takes the mark away. No more than three marks */
export const mark = (L, i) => L.includes(i) ? L.filter(x => x !== i) : L.length < MAX ? [...L, i].sort((a, b) => a - b) : L;
export const caught = (c, L) => errors(c).filter(i => L.includes(i));
export const falseAlarms = (c, L) => L.filter(i => !wrong(c.lines[i]));
/* half of the score is finding a mistake, half is knowing what the line should say. fixes: { line: true or false } */
export const score = (c, L, fixes) => (caught(c, L).length + errors(c).filter(i => fixes[i]).length) / 6;
/* the answers of a question, in an order that is always the same for that line */
export function options(c, i) { const l = c.lines[i], o = [l.ok, ...l.no]; let h = 7; for (const x of c.id + i) h = (h * 31 + x.charCodeAt(0)) >>> 0; const k = h % 3; return [...o.slice(k), ...o.slice(0, k)].map(t => ({ t, ok: t === l.ok })); }
/* for a class. marks: { person: { at: [lines] } }. Gives how many people marked each line */
export function tally(c, marks) { const n = c.lines.map(() => 0), P = Object.values(marks); for (const m of P) if (Array.isArray(m.at)) for (const i of new Set(m.at)) if (i < n.length) n[i]++; return { n, all: P.length }; }
