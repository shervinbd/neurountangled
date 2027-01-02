/* The owner's page usage/: how often each simulator is used, by day, week and month. The key is the part of the link after #, which is never sent to the web server that hosts the page.
   The counts come from polls/src/usage.js, as [day or month, simulator, opened, started, finished] */
import { SERVER } from 'live';
const D = JSON.parse(document.getElementById('data').textContent), out = document.getElementById('out'), OFF = 'neurountangled-uncounted';
const el = (t, p = {}, ...k) => { const e = document.createElement(t); for (const [a, v] of Object.entries(p)) a === 'text' ? e.textContent = v : a.startsWith('on') ? e[a] = v : e.setAttribute(a, v); e.append(...k.flat().filter(x => x != null && x !== false)); return e; };
const DAY = 864e5, ms = d => Date.parse(d + 'T00:00:00Z'), iso = t => new Date(t).toISOString().slice(0, 10), num = n => n.toLocaleString('en-US'), say = (d, o) => new Date(ms(d)).toLocaleDateString('en-US', { timeZone: 'UTC', ...o });
const monday = d => iso(ms(d) - (new Date(ms(d)).getUTCDay() + 6) % 7 * DAY), before = m => iso(ms(m + '-01') - DAY).slice(0, 7);
/* of: the period of a day. back: the period before. show: its name in the table */
const BY = {
  Day: { n: 14, of: d => d, back: d => iso(ms(d) - DAY), show: d => say(d, { weekday: 'short', month: 'short', day: 'numeric' }) },
  Week: { n: 12, of: monday, back: d => iso(ms(d) - 7 * DAY), show: d => `Week of ${say(d, { month: 'short', day: 'numeric' })}` },
  Month: { n: 12, of: d => d.slice(0, 7), back: before, show: m => say(m + '-01', { month: 'short', year: 'numeric' }) }
};
const WHAT = { Opened: 2, 'Cases started': 3, 'Cases finished': 4 }; let by = 'Day', what = 'Opened', R;
const names = new Map(D.map(s => [s.slug, s.title])), rows = () => [...R.months, ...R.days];

function table() {
  const B = BY[by], c = WHAT[what], first = R.since && B.of(R.since), P = [B.of(R.today)]; while (P.length < B.n && first && P.at(-1) > first) P.push(B.back(P.at(-1)));
  const N = new Map([...names.keys(), ...new Set(R.days.concat(R.months).map(r => r[1]))].map(s => [s, { all: 0 }])), sum = { all: 0 };
  for (const [d, s, ...v] of rows()) { const x = v[c - 2], p = d.length === 7 ? by === 'Month' ? d : '' : B.of(d); for (const o of [N.get(s), sum]) { o.all += x; o[p] = (o[p] || 0) + x; } }
  const line = (t, o) => el('tr', {}, el('th', { scope: 'row', text: t }), el('td', { class: 'sum', text: num(o.all) }), P.map(p => el('td', o[p] ? { text: num(o[p]) } : { class: 'none', text: '0' })));
  return el('div', { class: 'wide-table', tabindex: '0', role: 'region', 'aria-label': `${what} by ${by.toLowerCase()}` }, el('table', {}, el('thead', {}, el('tr', {}, el('th', { scope: 'col', text: 'Simulator' }), el('th', { scope: 'col', text: 'Total' }), P.map((p, i) => el('th', { scope: 'col', text: B.show(p) + (i ? '' : ', so far') })))),
    el('tbody', {}, line('All simulators', sum), [...N].sort((a, b) => b[1].all - a[1].all || (names.get(a[0]) || a[0]).localeCompare(names.get(b[0]) || b[0])).map(([s, o]) => line(names.get(s) || s, o)))));
}
function file() { // opens in Excel and other spreadsheets
  const q = t => `"${String(t).replace(/"/g, '""')}"`, t = [['Date (UTC)', 'Simulator', 'Opened', 'Cases started', 'Cases finished'], ...rows().map(([d, s, ...v]) => [d, names.get(s) || s, ...v])].map(r => r.map(q).join(',')).join('\r\n');
  const a = el('a', { href: URL.createObjectURL(new Blob(['\ufeff' + t], { type: 'text/csv' })), download: `neurountangled-use-${R.today}.csv` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const group = (name, all, now, set) => el('fieldset', {}, el('legend', { text: name }), Object.keys(all).map(k => el('button', { type: 'button', 'aria-pressed': k === now(), text: k, onclick: e => { set(k); for (const b of e.target.parentElement.querySelectorAll('button')) b.setAttribute('aria-pressed', b === e.target); out.querySelector('.wide-table').replaceWith(table()); } })));
function mine() {
  let on = false; try { on = !!localStorage.getItem(OFF); } catch { /* private window */ }
  const box = el('input', { type: 'checkbox' }); box.checked = on; box.onchange = () => { try { box.checked ? localStorage.setItem(OFF, '1') : localStorage.removeItem(OFF); } catch { box.checked = false; } };
  return el('label', { class: 'mine' }, box, el('span', { text: 'Do not count my own visits in this browser. Your other devices need this too.' }));
}
function draw() {
  const sum = c => rows().reduce((n, r) => n + r[c], 0);
  out.replaceChildren(el('dl', { class: 'sums' }, Object.entries(WHAT).map(([k, c]) => el('div', {}, el('dt', { text: k }), el('dd', { text: num(sum(c)) })))),
    R.since ? el('p', { class: 'soft', text: `Counted since ${say(R.since, { month: 'long', day: 'numeric', year: 'numeric' })}. Earlier use was not recorded.` }) : el('p', { class: 'soft', text: 'Nothing has been counted yet.' }),
    el('div', { class: 'pick2 under' }, group('Show', BY, () => by, k => { by = k; }), group('Count', WHAT, () => what, k => { what = k; })), table(),
    el('div', { class: 'row under' }, el('button', { type: 'button', class: 'btn', text: 'Download as a spreadsheet', onclick: file }), el('button', { type: 'button', class: 'btn line', text: 'Refresh', onclick: load })), mine(),
    el('ul', { class: 'mean soft' }, ['Opened: how many times the page of the simulator was opened. One person who opens it twice counts as two, so this is not a number of people.',
      'Cases started and finished: each case counts once per visit. Lessons and tools count here only where the simulator keeps them in the learner’s progress. In a few simulators with one-question cases, a case counts as started when it is answered.',
      'Not counted: use without an internet connection, browsers that block the counter, search engines, and phones that only follow a teacher on rounds. The teacher’s phone counts.',
      'Days and weeks follow UTC. Weeks start on Monday.', R.full > 0 && `On ${R.full} ${R.full === 1 ? 'day' : 'days'} the daily limit was reached, so the real use was higher.`].filter(Boolean).map(text => el('li', { text })))); 
}
async function load() {
  const key = location.hash.replace(/^#key=/, ''), tell = (...t) => out.replaceChildren(...t.map(text => el('p', { role: 'status', text })));
  if (!/^[0-9a-f]{64}$/.test(key)) return tell('This page opens only with its private link.');
  try {
    const r = await fetch(`${SERVER}/usage`, { method: 'POST', body: key }); if (r.status === 403) return tell('This link is not valid. Check that you copied all of it.'); if (!r.ok) throw 0;
    R = await r.json(); draw();
  } catch { tell('The counts could not be loaded. Check your connection.'); out.append(el('button', { type: 'button', class: 'btn', text: 'Try again', onclick: load })); }
}
addEventListener('hashchange', load); load();
