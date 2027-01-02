/* Where each practice case is on the page of its simulator. Each line says how a visitor would get to a case: the tab, then the button for it.
   open-case.js uses it to open a case from a link, openCase() below to know which case is open, for save.js and count.js. No simulator knows about this file,
   so if a simulator changes its case list, run tools/check-open.mjs and tools/check-save.mjs. */
const all = q => [...document.querySelectorAll(q)];
export const tab = re => all('nav button,nav a,[role=tab],#modes button,#mode button,header button').find(b => re.test(b.textContent.trim()));
const nth = q => i => all(q)[i], words = q => (i, c) => all(q).find(b => b.textContent.trim().startsWith(c[1]));
const at = (first, a, b) => (i, c, L) => { const n = L.filter(x => x[0].startsWith(first)).length; return i < n ? a(i) : b(i - n); };
export const HOW = {
  'coma-exam': { ready: () => document.getElementById('load').matches('[hidden],.flat'), hash: 'exam', pick: nth('.cases button') },
  'stroke-syndromes': { hash: c => c[0] },
  aphasia: { hash: 'practice', pick: nth('#cases button') },
  'vision-loss': { hash: c => c[3] },
  'clot-chase': { ready: () => !!document.querySelector('#strip button'), tab: /^Practice/, pick: nth('#strip button') },
  'spot-the-error': { ready: () => !!document.querySelector('#habits li'), tab: /^Practice/, pick: nth('#strip button') },
  penumbra: { pick: i => all('#exp button').filter(b => /^Run it/.test(b.textContent.trim()))[i] },
  'aneurysm-avm': { tab: c => c[0].startsWith('find') ? /^Practice: aneurysms/ : /^Practice: AVMs/, pick: at('find', nth('.pick button'), nth('.pick button')) },
  'intracranial-atherosclerosis': { tab: c => c[0].startsWith('place') ? /^Practice: place/ : /^Practice: read/, pick: at('place', nth('.pick button'), nth('.pick button')) },
  thrombectomy: { tab: c => ({ name: /^Name the/, find: /^Find the/, grade: /^Grade with/ })[c[0].split('-')[0]], pick: (i, c, L) => all(c[0].startsWith('name') ? '.pick.wide button' : c[0].startsWith('find') ? '.picks .pick button' : '.pick button')[L.filter(x => x[0].split('-')[0] === c[0].split('-')[0]).indexOf(c)] },
  'stroke-ct': { tab: /^Practice/, pick: nth('#strip button') },
  'hemorrhage-ct': { tab: c => c[0].startsWith('sim') ? /^Find the cause/ : /^Measure/, pick: (i, c, L) => all('#strip button')[L.filter(x => x[0].startsWith('sim') === c[0].startsWith('sim')).indexOf(c)] },
  'ct-perfusion': { tab: /^Practice/, pick: nth('#strip button') },
  'dual-energy-ct': { tab: /^Practice/, pick: nth('#strip button') },
  'stroke-mri': { tab: /^Practice/, pick: nth('#strip button') },
  'small-vessel': { tab: /^Practice/, pick: nth('#strip button') },
  'carotid-occlusion': { ready: () => document.getElementById('load').hidden, tab: c => c[0].startsWith('scan') ? /^Real scans/ : /^Practice/, pick: at('scan', nth('#n-real button,#n-still button'), nth('#n-prc button')) },
  'arterial-dissection': { ready: () => document.getElementById('load').hidden, hash: 'practice', pick: nth('#clist button') },
  'code-stroke': { pick: (i, c) => all('.topics button').find(b => b.textContent.trim().startsWith(c[2])) },
  thrombolysis: { hash: c => c[0] },
  'stroke-disparities': { hash: c => c[0] },
  'stroke-or-mimic': { hash: 'patients', pick: words('.pick button') },
  tia: { hash: 'practice', pick: words('.pick button') },
  'ich-first-day': { pick: words('.topics button') },
  'subarachnoid-hemorrhage': { pick: (i, c) => document.getElementById(c[0]) },
  'malignant-edema': { hash: 'practice', pick: nth('#dots button') },
  'beyond-stenosis': { tab: /^Practice/, pick: nth('#strip button') },
  'stroke-cause': { tab: /^Practice/, pick: nth('#strip button') },
  'heart-brain': { tab: /^Practice/, pick: nth('#strip button') },
  endocarditis: { tab: /^Practice/, pick: nth('#strip button') },
  'venous-thrombosis': { hash: c => c[0].startsWith('scan') ? 'read' : 'cases', pick: at('scan', nth('#rlist button'), nth('#clist button')) },
  caa: { now: () => +document.querySelector('#ask:not([hidden])')?.textContent.match(/^Case (\d+) of/)?.[1] - 1, tab: /^Practice/, pick: () => document.querySelector('#vars button[data-n="1"]'), times: i => i },
  genetics: { hash: (c, i) => `case-${i + 1}` },
  'young-and-pregnancy': { hash: c => `practice-${c[0]}` },
  'prevention-clinic': { tab: /^Practice/, pick: words('.cards button') }
};

const text = e => e.textContent.replace(/\s+/g, ' ').trim(), val = (v, ...a) => typeof v === 'function' ? v(...a) : v;
export const seen = e => e.getClientRects().length > 0 && !e.closest('[hidden]'), PRESSED = '[aria-pressed=true],[aria-current]:not([aria-current=false]),[aria-selected=true]', on = e => e.matches(`${PRESSED},.on,.sel,.active`), off = e => e.matches('[aria-pressed=false],[aria-current=false],[aria-selected=false]');
export const tabs = () => all('nav button,nav a,[role=tab],#modes button,#mode button,header button').filter(e => e.matches(PRESSED) && seen(e));

// the button of each case in the list L, or null where another tab is open
const buttons = (how, L) => { const T = tabs(); return L.map((c, i) => { const re = val(how.tab, c); return (!re || !T.length || T.some(t => re.test(text(t)))) && how.pick(i, c, L) || null; }); };
/* The number of the case whose button was pressed, or -1. Ask while the click is still on its way, because many lists disappear when a case opens */
export function pressedCase(sim, L, target) { const how = HOW[sim]; return how?.pick && !how.now ? buttons(how, L).findIndex(b => b?.contains(target)) : -1; }

/* The number of the open case in the list L, or -1. guess: when the list of cases is not on the page, look for the title of one in the text */
export function openCase(sim, L, now, guess = true) {
  const how = HOW[sim]; if (!how) return -1;
  if (now.at !== undefined) return L.findIndex(c => c[0] === now.at);
  if (how.now) { const i = how.now(); return i >= 0 ? i : -1; }
  if (!how.pick) return L.findIndex((c, i) => location.hash === '#' + val(how.hash, c, i));
  const here = buttons(how, L), shown = here.map(b => !!b && seen(b));
  const i = here.findIndex((b, i) => shown[i] && on(b)); if (i >= 0) return i;
  const j = here.findIndex((b, i) => shown[i] && !off(b) && b === now.click?.b && location.hash === now.click.hash); if (j >= 0) return j; // a button that starts a case and stays as it is
  if (!guess || shown.some(Boolean)) return -1; // the list is on the page, so no case is open
  const t = document.querySelector('main')?.innerText || document.body.innerText; return L.findIndex(c => !/\d$/.test(c[1]) && t.includes(c[1]));
}
