/* The "My progress" page. It reads what each simulator recorded in this browser and draws one thread for each topic: the more you finish, the straighter it gets. */
(() => {
  const D = JSON.parse(document.getElementById('data').textContent), KEY = 'neurountangled-progress', $ = i => document.getElementById(i);
  const el = (t, p = {}, ...k) => { const e = document.createElement(t); for (const [a, v] of Object.entries(p)) a === 'text' ? e.textContent = v : a.startsWith('on') ? e[a] = v : e.setAttribute(a, v); e.append(...k.filter(Boolean)); return e; };
  let P; try { P = JSON.parse(localStorage.getItem(KEY)); } catch { /* private window */ } P = P?.sims || {};
  const pct = a => Math.round(a.reduce((x, y) => x + y, 0) / a.length * 100), nice = n => n.toLocaleString('en-US');
  for (const s of D.sims) {
    const items = Object.values(P[s.slug]?.items || {}); s.scores = items.map(i => i[0]).filter(v => v != null);
    s.n = Math.min(items.length, s.total); s.last = P[s.slug]?.last || 0; s.full = s.n >= s.total; s.avg = s.scores.length ? pct(s.scores) : null;
  }
  const started = D.sims.filter(s => s.n), all = D.sims.reduce((a, s) => a + s.n, 0), url = s => `../${s.url || `simulators/${s.slug}/`}`;

  $('sum').textContent = all ? `You have finished ${nice(all)} of ${nice(D.sims.reduce((a, s) => a + s.total, 0))} cases and exercises, in ${started.filter(s => !s.url).length} of ${D.sims.filter(s => !s.url).length} simulators${started.some(s => s.url) ? ' and the trials lab' : ''}.` : 'Nothing here yet. Finish a case in any simulator and it shows up on this page.';

  /* the daily review */
  const R = (() => { try { return JSON.parse(localStorage.getItem('neurountangled-review'))?.q; } catch { /* private window */ } })() || {}, asked = Object.values(R), wait = asked.filter(x => x[0] < 2).length;
  if (asked.length) $('daily').querySelector('span').textContent = `: ${nice(asked.length)} ${asked.length === 1 ? 'question' : 'questions'} answered, ${wait ? `${nice(wait)} still coming back because you missed ${wait === 1 ? 'it' : 'them'}` : 'no missed ones waiting to come back'}.`;

  /* what to do next: practice what was missed more than once, finish what is open, then the topic with the lowest scores, then the first one not tried */
  const groupAvg = g => { const v = D.sims.filter(s => s.group === g).flatMap(s => s.scores); return v.length >= 3 ? pct(v) : null; };
  const picks = [], add = (s, why) => { if (s && picks.length < 2 && !picks.some(p => p[0].slug === s.slug)) picks.push([s, why]); };
  const again = window.Neurountangled?.next?.(); if (again) picks.push([{ ...D.sims.find(s => s.slug === again.sim), href: again.href, summary: again.line }, again.why]);
  if (!all) add(D.sims.find(s => s.slug === D.first), 'A good place to start');
  const open = started.filter(s => !s.full).sort((a, b) => b.last - a.last)[0]; if (open) add(open, `Pick up where you left off: ${open.n} of ${open.total} ${open.of} done`);
  const weak = D.groups.map(g => [g, groupAvg(g.id)]).filter(([, a]) => a != null && a < 80).sort((a, b) => a[1] - b[1])[0];
  if (weak) { const L = D.sims.filter(s => s.group === weak[0].id && !s.full && s !== open); add(L.find(s => !s.n) || L[0], `Your lowest scores are in ${weak[0].title.toLowerCase()}, ${weak[1]}% on average`); }
  if (all) add(D.sims.find(s => !s.n), 'You have not tried this one yet');
  $('next').append(...picks.map(([s, why]) => el('a', { class: 'go1', href: s.href || url(s) }, el('img', { src: `../assets/shots/${s.slug}.webp`, alt: '', width: 800, height: 500 }), el('div', {}, el('small', { text: why }), el('b', { text: s.title }), el('span', { text: s.summary })))));

  /* one thread: loops everywhere at 0, a calm line at 1 */
  function thread(p, seed) {
    const W = 1200, k = (1 - p) ** .8, N = 420; let d = '';
    for (let i = 0; i <= N; i++) {
      const t = i / N, ease = Math.min(1, Math.sin(Math.PI * t) * 1.6), a = t * 58 + seed, b = t * 23 + seed * 2.1;
      const x = t * W + k * ease * (52 * Math.sin(a) + 30 * Math.sin(b * 1.7)), y = 42 + k * ease * (26 * Math.cos(a) + 13 * Math.sin(b)) + (1 - k) * 5 * Math.sin(t * 7 + seed);
      d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 1200 84'); s.setAttribute('preserveAspectRatio', 'none'); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = `<path d="${d}" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`; return s;
  }
  $('groups').append(...D.groups.map((g, i) => {
    const L = D.sims.filter(s => s.group === g.id), n = L.reduce((a, s) => a + s.n, 0), T = L.reduce((a, s) => a + s.total, 0), v = L.flatMap(s => s.scores);
    const p = L.reduce((a, s) => a + s.n / s.total, 0) / L.length; // every simulator counts the same
    return el('section', { class: 'in pg', style: `--c:var(--${g.id})`, 'aria-labelledby': 'g-' + g.id },
      el('div', { class: 'h' }, el('h2', { id: 'g-' + g.id, text: g.title }), el('p', {}, el('b', { text: `${n} of ${T}` }), ' done', v.length ? `, average score ${pct(v)}%` : '')),
      thread(p, i * 1.9 + .6),
      el('ul', {}, ...L.map(s => el('li', {}, el('a', { href: url(s), class: s.n ? '' : 'no' }, el('b', { text: s.title }), el('span', { text: s.n ? `${s.n} of ${s.total} ${s.of}${s.avg != null ? `, ${s.avg}%` : ''}` : 'Not started' }), el('i', { style: `--w:${s.n / s.total * 100}%` }))))));
  }));

  const box = $('clear'), ask = () => {
    const b = el('button', { type: 'button', class: 'btn', text: 'Clear my progress', onclick: () => {
      const yes = el('button', { type: 'button', class: 'btn sure', text: 'Yes, clear it all', onclick: () => { try { localStorage.clear(); } catch { /* private window */ } location.reload(); } });
      box.replaceChildren(el('p', { role: 'status', text: 'This removes your scores, your badges, your daily review, your saved list and everything else this site keeps in this browser. It cannot be undone.' }), yes, el('button', { type: 'button', class: 'btn', text: 'Keep it', onclick: () => { ask(); box.querySelector('button').focus(); } })); yes.focus();
    } }); box.replaceChildren(b);
  };
  let kept; try { kept = localStorage.getItem('neurountangled-saved'); } catch { /* private window */ }
  if (all || asked.length || kept) ask();
})();
