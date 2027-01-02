/* Small pictures that several courses share: a quotation, a list of steps, cards that the class sorts, and the pressure with its limits. */
import { el } from 'lecture';
export const card = (small, big, more) => el('div', { class: 'card talk' }, small && el('p', { class: 'soft', text: small }), el('blockquote', { text: big }), more && el('p', { class: 'soft', text: more }));
export const steps = L => el('div', { class: 'card' }, el('ol', {}, L.map(([h, t]) => el('li', {}, el('b', { text: h }), t))));
/* the patient in the 3D room does or says something */
export const say = (c, o) => { const R = () => c.room()?.run(o), me = c.live; c.room() ? R() : c.frames.room.ready.then(() => me() && R()); };
/* cards sorted into three columns: ask shows the card, put drops it in column n */
export function sorter(names, first) {
  const top = el('p', { text: first }), cols = names.map(t => el('section', {}, el('h2', { text: t })));
  return { box: el('div', { class: 'sort' }, top, el('div', {}, cols)), ask(t) { top.textContent = t; }, put(t, n) { if ([...cols[n].children].some(x => x.textContent === t)) return; cols[n].append(el('p', { text: t })); } };
}
/* a pressure and the limits that apply to it. The needle can move: at(systolic, text) */
export function gauge(who, text) {
  let v = parseInt(text); const n = el('div', { class: 'n hot', text }), z = el('i'), m = el('u'), t = el('span'), w = el('div', { class: 'soft', text: who }), pc = v => (v - 100) / 140 * 100 + '%'; m.style.left = pc(v); z.style.width = 0;
  return { box: el('div', { class: 'gauge' }, w, n, el('div', {}, el('div', { class: 'bar' }, z, t, m), el('div', { class: 'ax' }, [100, 135, 170, 205, 240].map(x => el('span', { text: x, style: `left:${pc(x)}` })), el('i', { text: 'systolic, mm Hg' })))), limit(lo, hi, text) { z.style.left = pc(lo); z.style.width = `calc(${pc(hi)} - ${pc(lo)})`; t.textContent = text; t.style.left = hi - lo < 30 ? `calc(${pc(hi)} + .8rem)` : ''; n.className = `n ${v > hi || v < lo ? 'hot' : 'good'}`; }, clear() { z.style.width = 0; t.textContent = ''; n.className = 'n hot'; }, at(x, text, name) { v = x; n.textContent = text; m.style.left = pc(x); if (name) w.textContent = name; } };
}
/* a hundred people for each group: groups [[title, [n of a, b, c, d]], ...], and what the four colors mean. show(n) fills the first n colors */
export function people(groups, names) {
  const dots = groups.map(([, L]) => L.flatMap((n, k) => Array.from({ length: n }, () => [el('i'), k]))), box = el('div', { class: 'people' }, groups.map(([t], g) => el('section', {}, el('h2', { text: t }), el('div', { class: 'dots' }, dots[g].map(d => d[0])))), el('ul', {}, names.map((t, k) => el('li', {}, el('i', { class: 'abcd'[k] }), t))));
  return { box, show(...on) { dots.flat().forEach(([d, k]) => { d.className = on.includes(k) ? 'abcd'[k] : ''; }); } };
}
