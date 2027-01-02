/* The tab "On rounds" on the instructors' page: pick a topic, and the page rounds/ makes the link and opens it */
import { load, search, placeUrl, simUrl } from 'find';
import { el, btn } from 'board';
export function rounds(box, D, HOME) {
  const link = (url, title, text) => el('a', { href: new URL(`rounds/#teach=${encodeURIComponent(url)}`, HOME).href }, el('b', { text: title }), text && el('small', { text })), row = (...a) => el('li', {}, link(...a)), off = s => D.sims.some(x => x.slug === s.slug && x.rounds === false);
  const all = [...D.groups.map(g => el('div', { style: `--c:var(--${g.id})` }, el('h3', { text: g.title }), el('ul', { class: 'topics' }, D.sims.filter(s => s.group === g.id && !off(s)).map(s => row(`simulators/${s.slug}/`, s.title))))), el('div', { style: '--c:var(--trials)' }, el('h3', { text: 'Trials' }), el('ul', { class: 'topics' }, row('trials/', 'Stroke trials lab')))];
  const q = el('input', { id: 'r-find', type: 'search', autocomplete: 'off', placeholder: 'Try Wallenberg or DAWN' }), said = el('p', { role: 'status', class: 'soft' }), list = el('div', { class: 'picker' }, all); let show = 20;
  const draw = async () => {
    const w = q.value.trim(); if (!w) { said.textContent = ''; list.replaceChildren(...all); return; }
    let F; try { F = await load(); } catch { said.textContent = 'The search didn’t load. Check your connection, or pick a simulator below.'; return; } if (q.value.trim() !== w) return;
    const R = search(F, w); if (R.idle) { said.textContent = ''; list.replaceChildren(...all); return; }
    const S = R.sims.filter(s => !off(s)), P = R.places.filter(p => !off(p.sim)), n = S.length + P.length, rows = [...S.map(s => row(simUrl(s), s.title, 'Whole simulator')), ...P.map(p => row(placeUrl(p), p.title, `${p.kind} in ${p.sim.title}`))];
    said.textContent = n ? `${n} ${n === 1 ? 'topic' : 'topics'}` : 'Nothing found. Try another word, or clear the search to see every simulator.';
    list.replaceChildren(el('ul', { class: 'topics' }, rows.slice(0, show)), ...(n > show ? [btn(`Show all ${n}`, () => { show = 1e3; draw(); }, 'link')] : []));
  };
  q.oninput = () => { show = 20; draw(); };
  let open; try { open = JSON.parse(localStorage.getItem('neurountangled-rounds')); } catch { /* private window */ }
  box.append(el('div', { class: 'split' }, el('div', {}, el('h2', { text: 'Pick a topic to teach' }), el('p', { class: 'soft', text: 'You get one link for your team’s group chat. Everyone who opens it follows what you open and press, on their own phone.' }),
    open?.code && el('p', {}, el('a', { class: 'btn line', href: new URL(`rounds/#${open.code}`, HOME).href, text: 'Go back to your last teaching' })),
    el('label', { class: 'field', for: 'r-find', text: 'Find a topic', style: 'margin-top:18px' }), q, said, list),
  el('aside', { class: 'note' }, el('h3', { text: 'How it works' }), el('p', { text: 'At the bedside, open any simulator on your phone and press Teach at the top. It does the same as this list.' }), el('p', { text: 'During the teaching you can move to any other topic, and the others move with you.' }), el('p', { text: 'Someone who wants to look around can do so, and then go back to you with one press.' }), el('p', { text: 'It ends when you press End, or after 45 minutes without a tap.' }),
    el('p', {}, 'No one needs an account, and nothing you type is sent. ', el('a', { href: new URL('privacy/#rounds', HOME).href, text: 'More about privacy' })), el('p', { class: 'soft', text: 'Code stroke and the first day after a brain hemorrhage run against the clock, so they are not in this list.' }))));
}
