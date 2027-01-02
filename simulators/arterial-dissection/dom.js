export const $ = i => document.getElementById(i);
export const el = (t, p = {}, ...k) => { const e = document.createElement(t); for (const [a, v] of Object.entries(p)) a in e && a !== 'list' ? e[a] = v : e.setAttribute(a, v); e.append(...k.flat().filter(x => x != null && x !== false)); return e; };
export const put = (b, ...k) => b.replaceChildren(...k.flat().filter(x => x != null && x !== false));
export const btn = (t, f, c = '', o = {}) => el('button', { type: 'button', textContent: t, onclick: f, className: c, ...o });
export const press = (b, on) => b.setAttribute('aria-pressed', !!on);
export const num = v => v == null ? '–' : `${v < -.5 ? '−' : ''}${Math.abs(Math.round(v))}`;
