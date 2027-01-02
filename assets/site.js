/* Where comments go. The key is public by design: it can only send mail to its owner. */
const FORM_KEY = '334763ef-ef65-44d1-a812-060a151d2267';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];

/* ---------- the brain made of six threads, each running down to its topic ---------- */
/* Drawn as SVG, whole by default. The script only holds part of a thread back while it is moving, so it always ends complete. */
{
  const svg = $('#threads'), head = $('header'), pulls = $$('.pull a');
  const css = getComputedStyle(document.documentElement);
  const cols = pulls.map(a => css.getPropertyValue('--' + a.dataset.g).trim());
  const dark = ['#a83219', '#b07400', '#c04a78', '#bfa988', '#2b8d68', '#2a7fb8'];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf = 0, last = 0;
  const amt = pulls.map(() => still ? 1 : 0), goal = pulls.map(() => 1), share = [];

  // each thread is two strands: the part behind the brain, and the coil; each strand is an edge, a color and a twist
  const strands = [0, 1].map(() => pulls.map((_, i) => ['#1f0922', cols[i], dark[i]].map((c, j) => {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('stroke', c);
    if (j < 2) { p.setAttribute('pathLength', 1); p.setAttribute('stroke-linecap', 'round'); } else p.setAttribute('class', 'twist');
    return svg.appendChild(p);
  })));

  function bez(a, b, c, d, n) { const o = []; for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; o.push([0, 1].map(j => u ** 3 * a[j] + 3 * u * u * t * b[j] + 3 * u * t * t * c[j] + t ** 3 * d[j])); } return o; }
  const f1 = v => v.toFixed(1);
  function path(p) {
    let s = `M${f1(p[0][0])} ${f1(p[0][1])}`;
    for (let i = 1; i < p.length - 1; i++) { const m = p[i], q = p[i + 1]; s += `Q${f1(m[0])} ${f1(m[1])} ${f1((m[0] + q[0]) / 2)} ${f1((m[1] + q[1]) / 2)}`; }
    const e = p[p.length - 1]; return s + `L${f1(e[0])} ${f1(e[1])}`;
  }
  function layout() {
    const R = head.getBoundingClientRect(), W = R.width;
    const box = e => { const r = e.getBoundingClientRect(); return { x: r.left - R.left, y: r.top - R.top, w: r.width, h: r.height }; };
    const P = pulls.map(box), say = box($('.say')), phone = innerWidth <= 700, bar = box($('.bar'));
    // brain drawing is 830 x 730, starting at 60, 45
    let x0, y0, w;
    if (phone) { w = Math.min(W - 24, 560); x0 = (W - w) / 2; y0 = say.y + say.h + 14; }
    else { const top = bar.y + bar.h - 6, room = P[0].y - top - 46; const left = say.x + say.w + 8; w = Math.min(W - left - 20, room * 830 / 730); const right = Math.max(20, (W - 1280) / 2 + 10); x0 = Math.max(left, W - right - w); y0 = top + Math.max(0, (room - w * 730 / 830) / 2); }
    const k = w / 830, lw = 9.2 * k;
    THREADS.forEach((f, i) => {
      const pts = []; const p = P[i];
      for (let j = 0; j < f.length; j += 2) pts.push([x0 + (f[j] - 60) * k, y0 + (f[j + 1] - 45) * k]);
      const n = pts.length, e = pts[n - 1];
      let tail;
      if (phone) { const gx = 14 + (5 - i) * 9 + (W - Math.min(W, 1280)) / 2, ty = P[0].y - 10, my = p.y + p.h / 2; tail = [...bez(e, [e[0], e[1] + (ty - e[1]) * .6], [gx, ty - 60], [gx, ty], 40), ...bez([gx, ty], [gx, my - 16], [gx, my], [p.x + 4, my], 24)]; }
      else { const tx = p.x + p.w / 2, ty = p.y + 6; const d = ty - e[1]; tail = bez(e, [e[0] + 14, e[1] + d * .55], [tx, ty - Math.max(70, d * .5)], [tx, ty], 70); }
      const all = pts.concat(tail).reverse(), t = tail.length;   // starts at the topic, ends deep in the brain
      share[i] = t / all.length;
      [path(all.slice(0, t + 2)), path(all.slice(t - 1))].forEach((d, s) => strands[s][i].forEach((el, j) => {
        el.setAttribute('d', d); el.setAttribute('stroke-width', f1([lw * 1.5, lw, lw * .62][j]));
        if (j === 2) el.setAttribute('stroke-dasharray', `${f1(Math.max(1, lw * .16))} ${f1(lw * .62)}`);
      }));
    });
  }
  function draw() {
    amt.forEach((a, i) => [a / share[i], (a - share[i]) / (1 - share[i])].forEach((v, s) => strands[s][i].forEach((el, j) => {
      if (j === 2) { el.style.opacity = v >= 1 ? '' : 0; return; }
      el.style.visibility = v > 0 ? '' : 'hidden';
      if (v >= 1) { el.removeAttribute('stroke-dasharray'); el.removeAttribute('stroke-dashoffset'); }
      else { el.setAttribute('stroke-dasharray', '1 2'); el.setAttribute('stroke-dashoffset', 1 - Math.max(0, v)); }
    })));
  }
  function tick(now) {
    const dt = Math.max(0, Math.min(50, now - last)); last = now; let busy = false;
    amt.forEach((a, i) => {
      const g = goal[i];
      if (Math.abs(g - a) > .002) { busy = true; const v = Math.max(.12, Math.abs(g - a)) * dt / 620; amt[i] = a < g ? Math.min(g, a + v) : Math.max(g, a - v); }
      else { amt[i] = g; if (g < 1) { goal[i] = 1; busy = true; } }
    });
    draw(); raf = busy ? requestAnimationFrame(tick) : 0;
  }
  const go = () => { if (!still && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  // pointing at a topic tugs its thread, which then winds back by itself
  const tug = i => { if (!still) { goal[i] = .42; go(); } };
  pulls.forEach((a, i) => { a.addEventListener('pointerenter', e => e.pointerType === 'mouse' && tug(i)); a.addEventListener('focus', () => a.matches(':focus-visible') && tug(i)); });
  layout(); draw(); go();
  if (!still) setTimeout(() => { if (amt.every(a => a < 1)) { amt.fill(1); goal.fill(1); draw(); } }, 6000);
  new ResizeObserver(() => { layout(); draw(); }).observe(head);
  document.fonts?.ready.then(() => { layout(); draw(); });
}

/* ---------- what this browser has done ---------- */
const store = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } }, P = store('neurountangled-progress').sims || {}, V = store('neurountangled-visits');
const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;
const doneIn = (slug, total) => Math.min(Object.keys(P[slug]?.items || {}).length, total), tag = (t, c, h = '') => { const x = document.createElement(t); if (c) x.className = c; x.textContent = h; return x; };
const HERE = document.currentScript.src, part = f => import(new URL(f + new URL(HERE).search, HERE));

/* ---------- search and filters ---------- */
{
  const q = $('#q'), levels = $$('#levels button'), times = $$('#times button'), cards = $$('.cards li'), norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const hay = cards.map(c => norm([c.dataset.k, ...[...c.querySelectorAll('a > *')].map(x => x.textContent)].join(' ')));
  const inside = $('#inside'), list = inside.querySelector('ul'), more = inside.querySelector('button');
  const groups = $$('.g').map(g => ({ g, ul: g.querySelector('.cards'), li: [...g.querySelectorAll('.cards li')], all: g.querySelector('.all'), link: $(`.jump a[href="#${g.id}"]`).parentElement }));
  let open = []; try { open = (sessionStorage.getItem('neurountangled-open') || '').split(' ').filter(Boolean); } catch { /* private window */ }
  // how much of a simulator fits in the time, counting only what is not finished yet
  const fit = (c, t) => {
    const { s, m, n, u } = c.dataset, left = n - doneIn(s, +n) || +n, one = m / n;
    if (u === 'whole') return +m <= t ? { all: true, one: +m } : null; // one long case fits as a whole or not at all
    const k = Math.min(left, Math.floor(t / one + .01)); return k < 1 ? null : { all: k === left, rest: left < n, one, n: k };
  };
  const says = (f, t, u) => f.all ? (f.rest ? `You can finish it in ${t} minutes` : `All of it fits in ${t} minutes`) : `In ${t} minutes: about ${f.n} ${f.n === 1 ? u : u + 's'}`;
  const on = b => b.getAttribute('aria-pressed') === 'true', press = (b, v) => b.setAttribute('aria-pressed', v);
  let F = null, D = null, want = null; const fetchList = () => want ||= part('find.js').then(async f => { D = await f.load(); F = f; }).catch(() => { want = null; }); // the list for the search comes when someone goes to the box
  function run(again) {
    const w = norm(q.value).split(/\s+/).filter(Boolean), lv = levels.filter(on).map(b => b.dataset.l), t = +(times.find(on)?.dataset.t || 0), fits = new Map(), typed = q.value.trim().length > 1, R = typed && D ? F.search(D, q.value) : null, has = R && new Set(R.sims.map(s => s.slug)), busy = w.length + lv.length + t > 0; let n = 0;
    cards.forEach((c, i) => {
      const f = t ? fit(c, t) : null, ok = (!lv.length || lv.includes(c.dataset.l)) && (!t || !!f) && (has ? has.has(c.dataset.s) : w.every(x => new RegExp('(^|[^a-z0-9])' + x.replace(/[^a-z0-9]/g, '\\$&')).test(hay[i]))); // without the list, the words on the cards
      c.hidden = !ok; n += ok; fits.set(c, f); c.querySelector('.fit')?.remove(); if (ok && f) c.querySelector('a').append(tag('span', 'fit', says(f, t, c.dataset.u)));
    });
    for (const { g, ul, li, all, link } of groups) {
      // with a time chosen, what can be finished comes first, then the shortest cases
      const order = t ? [...li].sort((a, b) => { const x = fits.get(a), y = fits.get(b); return !!y - !!x || !!y?.all - !!x?.all || (x?.one || 99) - (y?.one || 99); }) : li, long = open.includes(g.id);
      if (order.some((x, i) => ul.children[i] !== x)) ul.append(...order);
      g.hidden = link.hidden = !li.some(c => !c.hidden); const some = !w.length && !lv.length, k = li.filter(c => !c.hidden).length; ul.classList.toggle('few', busy); ul.classList.toggle('short', some && !long);
      all.hidden = !some || k < 4; all.setAttribute('aria-expanded', long); all.textContent = long ? 'Show fewer' : `Show all ${k} simulators`;
    }
    $$('.first:not(.lab), .paths, .again, .daily').forEach(x => x.classList.toggle('off', busy)); // the results come straight under the search box
    const tell = (L, wide) => {
      const show = wide ? L : L.slice(0, 9), item = a => { const li = tag('li'); li.append(a); return li; }; inside.hidden = !L.length && !top.length; $('#ins').textContent = R?.lost ? 'Simulators' : top.length ? 'Best matches' : 'Inside the simulators'; list.replaceChildren(...top.map(s => item(F.simRow(s, ''))), ...show.map(p => item(F.row(p, ''))));
      more.hidden = show.length === L.length; more.textContent = `Show all ${L.length} results`; more.onclick = () => { tell(L, true); list.querySelectorAll('a')[top.length + 9].focus(); };
      const num = !n && L.length ? `${many(L.length, 'result', 'results')} inside the simulators` : many(n, 'simulator', 'simulators') + (t ? ` with something you can do in ${t} minutes` : '') + (L.length ? `, and ${many(L.length, 'result', 'results')} inside them` : '');
      $('#n').textContent = R?.note ? R.note + (R.lost ? '' : ` ${num}.`) : num; $('#none').hidden = n + L.length + top.length > 0 || typed && !D && again !== 'no list';
    };
    const level = s => !lv.length || !s.level || lv.includes(s.level), L = R && !R.idle ? R.places.filter(p => level(p.sim)) : [];
    const top = R && !R.idle ? R.top.filter(level) : []; // the whole simulators that fit best
    tell(L);
    if (typed && !D) { if (again !== 'no list') fetchList().then(() => run(D ? '' : 'no list')); } else if (R?.need) F.loadMore(D).then(run);
  }
  const clear = () => { q.value = ''; [...levels, ...times].forEach(b => press(b, false)); run(); };
  $$('.pick').forEach(x => { x.hidden = false; }); $('.jump').hidden = false;
  levels.forEach(b => b.addEventListener('click', () => { press(b, !on(b)); run(); }));
  times.forEach(b => b.addEventListener('click', () => { const v = !on(b); times.forEach(x => press(x, v && x === b)); run(); })); // one at a time
  q.addEventListener('focus', fetchList, { once: true }); q.addEventListener('input', run); $('#clr').addEventListener('click', () => { clear(); q.focus(); });
  $$('.pull a').forEach(a => a.addEventListener('click', clear));
  for (const { g, li, all } of groups) all.addEventListener('click', () => {
    const long = !open.includes(g.id), first = li.find(c => !c.offsetParent); open = long ? [...open, g.id] : open.filter(x => x !== g.id); try { sessionStorage.setItem('neurountangled-open', open.join(' ')); } catch { /* private window */ } run();
    if (long) first?.querySelector('a').focus({ preventScroll: true }); else all.scrollIntoView({ block: 'center', behavior: 'instant' });
  });
  run();
  // the row of categories stays on top and marks the one in view
  const bar = $('.jump ul'), mark = () => {
    const at = groups.filter(x => !x.g.hidden && x.g.getBoundingClientRect().top < innerHeight * .4).pop();
    for (const x of groups) { const a = x.link.firstChild; if ((x === at) === a.hasAttribute('aria-current')) continue; if (x !== at) { a.removeAttribute('aria-current'); continue; } a.setAttribute('aria-current', 'true'); bar.scrollTo({ left: a.offsetLeft - (bar.clientWidth - a.offsetWidth) / 2, behavior: 'instant' }); }
  };
  let wait = 0; addEventListener('scroll', () => { wait ||= requestAnimationFrame(() => { wait = 0; mark(); }); }, { passive: true });
  $('.jump a').addEventListener('click', e => { e.preventDefault(); q.focus({ preventScroll: true }); q.scrollIntoView({ block: 'center' }); });
}

/* ---------- progress on the cards, and the way back to where someone stopped ---------- */
{
  const L = $$('.cards li').map(c => ({ slug: c.dataset.s, total: +c.dataset.n, title: c.querySelector('h3').textContent, url: c.querySelector('a').getAttribute('href'), li: c }));
  $$('.lab a').forEach(a => L.push({ slug: a.dataset.s, total: +a.dataset.n, title: a.querySelector('h2').textContent, url: a.getAttribute('href') }));
  for (const s of L) {
    s.n = doneIn(s.slug, s.total); s.at = Math.max(P[s.slug]?.last || 0, V[s.slug] || 0);
    if (s.n && s.li) { const x = tag('span', 'got', s.n >= s.total ? `Finished, all ${s.total} done` : `${s.n} of ${s.total} done`); x.style.setProperty('--w', `${s.n / s.total * 100}%`); s.li.querySelector('.lv').before(x); }
  }
  const ways = $$('.path').map(a => {
    let n = 0, total = 0; for (const x of a.dataset.steps.split(' ')) { const [sim, what] = x.split('*'), has = P[sim]?.items || {}; if (what[0] === '~') { total++; n += Object.keys(has).length >= +what.slice(1); } else for (const i of what.split('.')) { total++; n += Object.hasOwn(has, i); } }
    if (n) a.querySelector('small').textContent = n === total ? 'Finished' : `${n} of ${total} finished`;
    return { path: true, n, total, title: a.querySelector('h3').textContent, url: a.getAttribute('href'), at: V['path ' + a.getAttribute('href').split('/')[1]] || 0 };
  });
  const [s, ...more] = [...L, ...ways].filter(s => s.at && s.n < s.total).sort((a, b) => b.at - a.at), rest = more.slice(0, 3);
  const far = s => (s.path ? 'Pathway, ' : '') + (s.n ? `${s.n} of ${s.total} done` : s.path ? 'not started yet' : 'Opened, nothing finished yet');
  if (s) {
    const b = $('.say .btn'); $('.say p').textContent = 'Welcome back. Pick up where you left off.'; b.textContent = `Continue: ${s.title}`; b.href = s.url; s.a = b; s.line = tag('p', 'far', far(s)); b.after(s.line);
    $('.first:not(.lab)').hidden = true; $('#pt').textContent = 'Follow a pathway';
    for (const x of rest) { x.a = tag('a'); x.a.href = x.url; x.line = tag('span', '', far(x)); x.a.append(tag('b', '', x.title), ' ', x.line); const li = tag('li'); li.append(x.a); $('#again ul').append(li); }
    $('#again').hidden = !rest.length;
    // straight to the next case, where a simulator has them in a fixed order
    Promise.all([part('find.js'), fetch('teach/cases.json' + new URL(HERE).search).then(r => r.json())]).then(([F, C]) => { for (const x of [s, ...rest]) { const c = !x.path && x.n && F.nextCase(x, P, C); if (c) { x.a.href = c.url; x.line.textContent += `. Next: ${c.name}`; } } }).catch(() => { /* the links still open the simulators */ });
  }
}

/* ---------- the daily review: how far today's five questions are, and how many come back ---------- */
part('daily.js').then(D => {
  const R = D.read(), T = D.current(R), box = $('#daily'), n = T ? T.a.filter(a => a != null).length : 0, back = D.due(R), wait = D.waiting(R);
  if (T) box.querySelectorAll('ol li').forEach((x, i) => x.classList.toggle('on', i < n));
  const say = !Object.keys(R.q).length ? '' : T && n === T.ids.length ? `Done for today. ${wait ? `${many(wait, 'question', 'questions')} you missed will come back.` : 'Five more questions come tomorrow.'}` : T && n ? `${n} of ${T.ids.length} answered today.` : back ? `Five questions, about 4 minutes. ${back === 1 ? 'One that you missed is' : `${Math.min(back, 3)} that you missed are`} back today.` : '';
  if (say) box.querySelector('p').textContent = say; if (T && n) box.querySelector('.btn').textContent = n === T.ids.length ? 'See today’s answers' : 'Go on';
}).catch(() => { /* the link still works */ });

/* ---------- moving pictures on the pathways ---------- */
{
  const box = $('.paths'), b = $('#still'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  if (box && b) {
    const set = () => { b.hidden = calm.matches; }; set(); calm.addEventListener('change', set); box.classList.add('run');
    b.addEventListener('click', () => { b.textContent = box.classList.toggle('hold') ? 'Play the pictures' : 'Pause the pictures'; });
  }
}

/* ---------- previews: a strip of frames, fetched only when someone presses Preview ---------- */
{
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, el = (t, c, h = '') => { const x = document.createElement(t); x.className = c; x.textContent = h; return x; };
  let shut = null;
  $$('.pv').forEach(b => {
    b.hidden = false;
    b.addEventListener('click', () => {
      shut?.();
      const n = +b.dataset.n, src = `assets/previews/${b.dataset.s}.webp?v=${b.dataset.v}`;
      const box = el('div', 'frame'), film = el('div', 'film'), tip = el('p', 'keep', 'Loading'), bar = el('i', ''), x = el('button', '', 'Close');
      let at = 0, timer = 0;
      x.type = 'button'; tip.setAttribute('role', 'status'); film.tabIndex = 0; film.setAttribute('role', 'slider');
      film.setAttribute('aria-label', `${b.getAttribute('aria-label')}. Use the arrow keys to ${b.dataset.d}`); film.setAttribute('aria-valuemin', 1); film.setAttribute('aria-valuemax', n);
      const show = i => { at = Math.max(0, Math.min(n - 1, i)); film.style.backgroundPosition = `${at / (n - 1) * 100}% 0`; bar.style.width = (at + 1) / n * 100 + '%'; film.setAttribute('aria-valuenow', at + 1); film.setAttribute('aria-valuetext', `Picture ${at + 1} of ${n}`); };
      const stop = () => { clearInterval(timer); timer = 0; }, used = () => { stop(); box.classList.add('used'); };
      const pick = e => { const r = film.getBoundingClientRect(); used(); show(Math.floor((e.clientX - r.left) / r.width * n)); };
      film.addEventListener('pointerdown', e => { film.setPointerCapture(e.pointerId); pick(e); });
      film.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' ? e.movementX || e.buttons : film.hasPointerCapture(e.pointerId)) pick(e); });
      film.addEventListener('keydown', e => { const k = { ArrowRight: at + 1, ArrowUp: at + 1, ArrowLeft: at - 1, ArrowDown: at - 1, Home: 0, End: n - 1 }[e.key]; if (k !== undefined) { e.preventDefault(); used(); show(k); } });
      const end = shut = () => { stop(); box.remove(); b.hidden = false; if (shut === end) shut = null; };
      x.addEventListener('click', () => { end(); b.focus(); });
      box.addEventListener('keydown', e => { if (e.key === 'Escape') { end(); b.focus(); } });
      box.append(film, bar, tip, x); b.hidden = true; b.after(box); x.focus({ preventScroll: true });
      const im = new Image();
      im.onload = () => {
        if (shut !== end) return;
        film.style.backgroundImage = `url(${src})`; film.style.backgroundSize = `${n * 100}% 100%`; show(0); tip.className = ''; tip.textContent = `Drag to ${b.dataset.d}`;
        if (!still) timer = setInterval(() => { if (at === n - 1) { stop(); show(0); } else show(at + 1); }, Math.max(160, 2200 / n)); // plays once, then waits for a hand
      };
      im.onerror = () => { tip.textContent = 'The preview didn’t load. Close it and try again.'; };
      im.src = src;
    });
  });
}

/* ---------- feedback ---------- */
{
  const f = $('#f'), out = $('#f-out'), btn = $('#f-go'), sel = $('#f-sim');
  const want = new URLSearchParams(location.search).get('sim'), opt = [...sel.options].find(o => o.dataset.s === want);
  if (want && opt) sel.value = opt.value;
  // "Want to contribute?" in About opens the form on that choice, which needs an address to answer to
  const kind = $('#f-kind'), join = $('[data-kind]'), msg = $('#f-msg'), hint = msg.placeholder, joins = () => kind.value === join.dataset.kind;
  const shape = () => { msg.placeholder = joins() ? 'Your work, and what you’d like to help with' : hint; };
  kind.addEventListener('change', shape); f.addEventListener('reset', () => setTimeout(shape));
  join.addEventListener('click', () => { kind.value = join.dataset.kind; sel.selectedIndex = 0; shape(); setTimeout(() => msg.focus({ preventScroll: true })); });
  f.addEventListener('submit', async e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(f)), m = $('#f-msg'), mail = $('#f-mail');
    if (!d.message.trim()) { out.textContent = 'Write your comment first.'; m.focus(); return; }
    if (mail.value && !mail.checkValidity()) { out.textContent = 'That email address looks incomplete.'; mail.focus(); return; }
    if (joins() && !mail.value) { out.textContent = 'Add your email, so that Shervin can reply.'; mail.focus(); return; }
    if (d.botcheck) return;
    btn.disabled = true; out.textContent = 'Sending…';
    try {
      const body = { access_key: FORM_KEY, subject: `Neurountangled: ${d.type} (${d.simulator})`, from_name: 'Neurountangled', ...d }; delete body.botcheck;
      for (const k of ['source', 'name', 'email']) if (!body[k]) delete body[k];
      const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) });
      const j = await r.json(); if (!r.ok || !j.success) throw 0;
      out.textContent = joins() ? 'Sent. Thank you for offering to help.' : 'Sent. Thank you for helping to get this right.'; f.reset();
    } catch { out.textContent = 'It didn’t send. Your comment is still here, so please check your connection and try again.'; }
    btn.disabled = false;
  });
}

/* ---------- opened from a home screen, or with simulators saved for offline use ---------- */
{
  const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, src = document.currentScript.src;
  if (app) $('#phone')?.replaceChildren('Save simulators for offline use');
  if (app || navigator.serviceWorker?.controller) import(new URL('offline.js' + new URL(src).search, src)).catch(() => { /* the page works without it */ });
}
