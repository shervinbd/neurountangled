/* Skill badges: for getting cases right in a row, never for time spent. Everything stays in this browser as neurountangled-badges:
     { log: [['simulator/case', time, 1 or 0], ...], got: { badge: time } }
   bar.js calls tried() when a case is finished. The page My progress draws the badges, and transfer.js takes them to another device.
   The rules, which the page explains to learners too:
   - A case is right from 80% on (PASS), or what the badge asks for. A safety failure is always a miss, and the simulator then reports 0.
   - One miss starts the row again. A badge that was earned stays.
   - A case counts once in 7 days, right or wrong, so that a second try right after the answer proves nothing. Then it counts again.
   - A row holds different cases. "each" is how many of them must come from every simulator of the badge.
   tools/check-badges.mjs, which tools/build.py runs, checks the rules and that each badge can be earned. */
export const KEY = 'neurountangled-badges', PASS = .8, WEEK = 7 * 864e5, MOST = 500;
/* id: [title, what the learner did, group for the color, picture in assets/, simulators, how many in a row, { each, pass, one and many: what a case is called }] */
const B = (id, title, did, group, art, sims, need, o = {}) => ({ id, title, did, group, art, sims, need, each: 1, pass: PASS, one: 'case', many: 'cases', ...o });
const spot = b => b.art.startsWith('shots/') ? '50% 50%' : '0 50%'; // a picture in beads/ is a strip of frames, and the first one is shown
export const BADGES = [
  B('scale', 'Stroke scale', 'Score 5 patients in a row on the NIHSS, with at least 13 of 15 scores right in each', 'exam', 'beads/nihss.webp', ['nihss'], 5, { pass: .86, one: 'patient', many: 'patients' }),
  B('localize', 'Localizer', 'Place 10 strokes in a row, from the signs to the artery and from the scan to the signs', 'exam', 'beads/vascular-territories.webp', ['vascular-territories', 'lesion-first'], 10, { each: 3 }),
  B('eyes', 'Eyes and vision', 'Solve 10 patients in a row with abnormal eye movements or lost vision', 'exam', 'shots/eye-movements.webp', ['eye-movements', 'vision-loss'], 10, { each: 3, one: 'patient', many: 'patients' }),
  B('language', 'Aphasia', 'Name the aphasia and its place in 8 patients in a row', 'exam', 'beads/aphasia.webp', ['aphasia'], 8, { one: 'patient', many: 'patients' }),
  B('neck', 'Artery detective', 'Work out 10 diseased arteries in a row: blocked, torn or narrowed', 'vessels', 'beads/carotid-occlusion.webp', ['carotid-occlusion', 'arterial-dissection', 'vasculopathies'], 10, { each: 2 }),
  B('ct', 'CT reader', 'Read 10 head CTs correctly in a row, for infarcts and for bleeding', 'scans', 'beads/hemorrhage-ct.webp', ['hemorrhage-ct', 'stroke-ct'], 10, { each: 3, one: 'CT', many: 'CTs' }),
  B('mri', 'MRI reader', 'Read 10 brain MRIs correctly in a row, for infarcts and for small vessel disease', 'scans', 'beads/stroke-mri.webp', ['stroke-mri', 'small-vessel'], 10, { each: 3, one: 'MRI', many: 'MRIs' }),
  B('angio', 'Angiogram reader', 'Get 10 angiograms right in a row: naming arteries, finding the clot or grading the flow', 'scans', 'shots/thrombectomy.webp', ['thrombectomy'], 10, { one: 'angiogram', many: 'angiograms' }),
  B('perfusion', 'Perfusion reader', 'Read 6 CT perfusion studies in a row without a mistake', 'scans', 'beads/ct-perfusion.webp', ['ct-perfusion'], 6, { one: 'study', many: 'studies' }),
  B('mimic', 'Stroke or not', 'Tell stroke and TIA from their look-alikes in 10 patients in a row', 'emergency', 'shots/stroke-or-mimic.webp', ['stroke-or-mimic', 'tia'], 10, { each: 3, one: 'patient', many: 'patients' }),
  B('code', 'Code leader', 'Run 5 code strokes in a row with at least 80% of the steps right and no safety failure', 'emergency', 'beads/code-stroke.webp', ['code-stroke'], 5, { one: 'code', many: 'codes' }),
  B('veins', 'Bleeding and veins', 'Solve 10 cases in a row of amyloid angiopathy, vein clots and fistulas', 'bleeding', 'beads/caa.webp', ['caa', 'venous-thrombosis', 'dural-fistula'], 10, { each: 2 }),
  B('cause', 'Cause finder', 'Find the cause of 10 strokes in a row, with the tests that prove it', 'cause', 'beads/stroke-cause.webp', ['stroke-cause', 'heart-brain', 'endocarditis'], 10, { each: 2 }),
  B('prevent', 'Prevention planner', 'Plan safe prevention for 8 patients in a row', 'cause', 'beads/prevention-clinic.webp', ['prevention-clinic'], 8, { one: 'patient', many: 'patients' })
];
const simOf = key => key.slice(0, key.indexOf('/')), isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const good = x => Array.isArray(x) && typeof x[0] === 'string' && x[0].includes('/') && Number.isFinite(x[1]);
/* What is saved, or an empty record. s: the storage */
export function read(s) { let o; try { o = JSON.parse(s.getItem(KEY)); } catch { /* private window */ } o = isObj(o) ? o : {}; return { log: Array.isArray(o.log) ? o.log.filter(good) : [], got: isObj(o.got) ? o.got : {} }; }

/* Where a badge stands after a list of tries: { run: the cases of the row, have: how many beads are full, lack: { simulator: still needed }, at: when the row was first complete } */
export function row(b, log) {
  const last = {}; let run = [], at = 0;
  const look = () => { const lack = {}; let miss = 0; for (const s of b.sims) { const n = b.each - run.filter(k => simOf(k) === s).length; if (n > 0 && b.sims.length > 1) { lack[s] = n; miss += n; } } return { lack, have: Math.max(0, b.need - Math.max(b.need - run.length, miss)) }; };
  for (const [k, t, ok] of [...log].sort((x, y) => x[1] - y[1])) {
    if (!b.sims.includes(simOf(k)) || t - (last[k] ?? -Infinity) < WEEK) continue;
    last[k] = t; run = ok ? [...run.filter(x => x !== k), k] : []; if (!at && look().have >= b.need) at = t;
  }
  return { run, at, ...look() };
}
/* Every badge with where it stands. got: when it was earned, or 0 */
export const all = R => BADGES.map(b => { const r = row(b, R.log); return { ...b, ...r, got: R.got[b.id] || r.at }; });

/* Keeps a finished case. seen: when this visitor did the case before, from the progress record, for those who used the site before there were badges.
   Returns the badges that moved: [{ badge, before, now, won }] */
export function keep(s, sim, id, score, seen = 0, now = Date.now()) {
  const L = BADGES.filter(b => b.sims.includes(sim)); if (!L.length || score == null || Number.isNaN(+score)) return [];
  const R = read(s), key = `${sim}/${id}`, last = Math.max(seen || 0, ...R.log.filter(x => x[0] === key).map(x => x[1])); if (now - last < WEEK) return [];
  const old = L.map(b => row(b, R.log).have); R.log = [...R.log, [key, now, score >= L[0].pass - 1e-9 ? 1 : 0]].slice(-MOST);
  const out = L.map((b, i) => { const r = row(b, R.log), won = !R.got[b.id] && r.have >= b.need; if (won) R.got[b.id] = now; return { badge: b, before: old[i], now: r.have, won }; });
  try { s.setItem(KEY, JSON.stringify(R)); } catch { return []; } return out;
}
/* What another device needs: the earned badges, the rows that are under way with the miss before them, and what cannot count again yet */
export function carry(s, now = Date.now()) {
  const R = read(s), want = new Set(R.log.filter(x => now - x[1] < WEEK));
  for (const b of BADGES) if (!R.got[b.id]) { const mine = R.log.filter(x => b.sims.includes(simOf(x[0]))), miss = mine.findLastIndex(x => !x[2]); mine.slice(Math.max(0, miss)).forEach(x => want.add(x)); }
  return { got: R.got, log: R.log.filter(x => want.has(x)) };
}
/* Two records as one. A badge keeps the day it was first earned */
export function blend(a, b) {
  const min = t => Math.floor(t / 6e4), have = new Set(a.log.map(x => x[0] + min(x[1]))), log = [...a.log, ...b.log.filter(x => !have.has(x[0] + min(x[1])))].sort((x, y) => x[1] - y[1] || (x[0] < y[0] ? -1 : 1)).slice(-MOST), got = { ...a.got };
  for (const [k, t] of Object.entries(b.got)) if (BADGES.some(x => x.id === k) && !(min(got[k] ?? Infinity) <= min(t))) got[k] = t;
  for (const x of BADGES) if (!got[x.id]) { const t = row(x, log).at; if (t) got[x.id] = t; }
  return { log, got };
}

/* ---------- the note in a simulator ---------- */
/* Shown when a badge is earned, and once half way. It never covers the page and goes away by itself, except an earned badge, which waits a little longer */
let host, timer;
export function tried(home, sim, id, score, seen) {
  let s; try { s = localStorage; } catch { return; } const L = keep(s, sim, id, score, seen), x = L.find(m => m.won) || L.find(({ badge: b, before, now }) => !read(s).got[b.id] && now > before && now === Math.ceil(b.need / 2)); if (!x) return;
  const { badge: b, won, now } = x, left = b.need - now;
  if (!host) { host = document.createElement('div'); host.id = 'neurountangled-badge'; document.body.append(host); host.attachShadow({ mode: 'open' }).innerHTML = `<style>:host{position:fixed;left:0;right:0;bottom:max(14px,env(safe-area-inset-bottom,0px));z-index:61;pointer-events:none}
    div{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:4px 14px;align-items:center;width:max-content;max-width:min(560px,calc(100% - 24px));margin:auto;padding:10px 10px 10px 12px;border-radius:22px;background:#2b0f2e;color:#fff1dc;border:2px solid #ffb81f;font:500 16px/1.35 Figtree,system-ui,-apple-system,"Segoe UI",sans-serif;pointer-events:auto;box-sizing:border-box;animation:up .35s ease-out}
    @keyframes up{from{transform:translateY(24px);opacity:0}}div[hidden]{display:none}i{width:58px;height:58px;border-radius:50%;border:3px solid #ffb81f;background-size:cover;box-sizing:border-box}b{display:block;font-weight:700;font-size:18px}a{color:#ffb81f;font-weight:600;text-underline-offset:4px;display:inline-block;padding:8px 0}
    button{font:600 15px/1 inherit;font-family:inherit;color:inherit;background:none;border:2px solid #7a5580;border-radius:22px;min-height:44px;padding:0 14px;cursor:pointer}button:hover{border-color:#fff1dc}a:focus-visible,button:focus-visible{outline:3px solid #ffb81f;outline-offset:2px}@media(prefers-reduced-motion:reduce){div{animation:none}}@media print{div{display:none}}</style><div hidden><i aria-hidden="true"></i><span role="status"></span><button type="button">Close</button></div>`; host.shadowRoot.querySelector('button').onclick = () => { host.shadowRoot.querySelector('div').hidden = true; }; }
  const box = host.shadowRoot.querySelector('div'), say = box.querySelector('span'), el = (t, p) => Object.assign(document.createElement(t), p); box.hidden = false; box.querySelector('i').style.cssText = `background-image:url("${home}assets/${b.art}");background-position:${spot(b)}`;
  say.replaceChildren(el('b', { textContent: won ? `Badge earned: ${b.title}` : `${now} right in a row` }), won ? '' : `${left} more for the badge ${b.title}. `, el('a', { href: `${home}progress/#badges`, textContent: 'See my badges' }));
  clearTimeout(timer); timer = setTimeout(() => { if (!box.matches(':focus-within,:hover')) box.hidden = true; }, won ? 20000 : 9000);
}

/* ---------- the page My progress ---------- */
const page = /\/progress\//.test(globalThis.location?.pathname) && document.getElementById('badges-list');
if (page) {
  const D = JSON.parse(document.getElementById('data').textContent), name = k => D.sims.find(s => s.slug === k)?.title, SHOW = 6; let more = false;
  const el = (t, p = {}, ...k) => { const e = document.createElement(t); for (const [a, v] of Object.entries(p)) a === 'text' ? e.textContent = v : a.startsWith('on') ? e[a] = v : e.setAttribute(a, v); e.append(...k.filter(Boolean)); return e; };
  const and = L => L.length < 3 ? L.join(' and ') : `${L.slice(0, -1).join(', ')} and ${L.at(-1)}`, day = t => new Date(t).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const draw = () => {
    let s = null; try { s = localStorage; } catch { /* private window */ } const L = all(s ? read(s) : { log: [], got: {} }).map((b, i) => ({ ...b, i })).sort((a, b) => !!b.got - !!a.got || b.got - a.got || b.have / b.need - a.have / a.need || a.i - b.i), won = L.filter(b => b.got).length, show = more ? L : L.slice(0, Math.max(SHOW, Math.ceil(won / 3) * 3));
    document.getElementById('badges-sum').textContent = won ? `You have earned ${won} of ${L.length}.` : `There are ${L.length} to earn, each for getting cases right in a row.`;
    page.replaceChildren(el('ul', {}, ...show.map(b => {
      const lack = Object.entries(b.lack), to = lack.sort((x, y) => y[1] - x[1])[0]?.[0] || b.sims[0], gone = b.need - b.have, close = lack.length && lack.reduce((a, [, n]) => a + n, 0) >= gone; // only cases of these simulators can still fill the row
      return el('li', { class: b.got ? 'has' : '', style: `--c:var(--${b.group})` }, el('span', { class: 'pic', 'aria-hidden': 'true' }, el('img', { src: `../assets/${b.art}`, alt: '', loading: 'lazy', style: `object-position:${spot(b)}` })),
        el('div', {}, el('h3', { text: b.title }), el('p', { text: `${b.did}.` }),
          b.got ? el('p', { class: 'when', text: `Earned ${day(b.got)}` }) : el('div', { class: 'count' }, el('span', { class: 'knots', 'aria-hidden': 'true' }, ...Array.from({ length: b.need }, (_, i) => el('i', { class: i < b.have ? 'on' : '' }))), el('span', { text: `${b.have} of ${b.need}` })),
          b.got ? null : el('p', { class: 'how' }, b.have && close ? `Still needed: ${and(lack.map(([k, n]) => `${n} from ${name(k)}`))}. ` : '', el('a', { href: `../simulators/${to}/`, 'aria-label': `${b.have ? 'Continue' : 'Start'} with ${name(to)}, for the badge ${b.title}`, text: b.have ? `Continue with ${name(to)}` : `Start with ${name(to)}` }))));
    })));
    if (L.length > show.length) page.append(el('button', { type: 'button', class: 'btn', text: `Show all ${L.length} badges`, onclick: () => { more = true; const n = show.length; draw(); const h = page.querySelectorAll('h3')[n]; h.tabIndex = -1; h.focus(); } }));
  };
  draw(); if (location.hash === '#badges') document.getElementById('badges').scrollIntoView(); addEventListener('pageshow', e => { if (e.persisted) draw(); });
}
