/* Shared by every simulator: the bar on top, the strip at the bottom, and the progress record.
   Add it as the first thing in <body>:  <script src="../../assets/bar.js?v=N" data-sim="slug"></script>
   (tools/build.py fills in the other data- values from simulators.json)
   Report a finished case with  Neurountangled.done('case id', score)  where score is 0 to 1, or null when there is nothing to grade.
   Where assets/case-list.js does not know the simulator, say that a case begins with  Neurountangled.start('case id'), so that it can be counted (assets/count.js).
   Where the page itself does not show which case is open, say so with  Neurountangled.at('case id'), and at(null) on the way back to the list.
   Where a simulator reports only the best result of each case, with load(), it says how this try went with  Neurountangled.tried('case id', score)  just before. A safety failure is 0. The skill badges count tries (assets/badges.js).
   A simulator with "sound": true in simulators.json gets the mute button. It reads  Neurountangled.mute.off , follows changes with  sound.on(off => ...)  and calls  sound.hint()  when it stays silent because of it. */
(() => {
  const s = document.currentScript, src = s.src, { sim, group, next, nextTitle } = s.dataset, home = new URL('../', s.src).pathname;
  // In a teaching session on rounds this page sits inside the page rounds/. rounds.js then has to run before the simulator does
  let host = null, live = null; try { host = parent !== window && parent.rounds || null; } catch { /* inside another website */ }
  if (host) live = window.roundsLive = host.join({ doc: document, off: s.dataset.rounds === 'off', at: location.pathname.slice(home.length) + location.search + location.hash });
  if (live) document.write(`<script src="${new URL('rounds.js' + new URL(src).search, src)}"><\/script>`);
  const teach = !host && s.dataset.rounds !== 'off';
  const esc = t => t.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  const CSS = `:host{all:initial;display:block;position:relative;z-index:5;flex:none;width:100%;grid-column:1/-1}
    *{box-sizing:border-box}nav,.strip{background:#2b0f2e;color:#fff1dc;font:600 15px/1.25 Figtree,system-ui,-apple-system,"Segoe UI",sans-serif;padding:0 max(14px,env(safe-area-inset-right,0px)) 0 max(14px,env(safe-area-inset-left,0px))}
    a{color:inherit;text-decoration:none;display:flex;align-items:center;min-height:44px}a:hover{text-decoration:underline;text-underline-offset:4px}a:focus-visible{outline:3px solid #ffb81f;outline-offset:-3px}
    button{font:inherit;color:inherit;background:none;border:2px solid #7a5580;border-radius:18px;min-height:36px;padding:0 14px;margin:4px 0;cursor:pointer;white-space:nowrap;touch-action:manipulation}button:hover{border-color:#fff1dc}button:focus-visible{outline:3px solid #ffb81f;outline-offset:2px}
    img{height:26px;width:auto;display:block}@media print{nav,.strip{display:none}}`;
  // An assignment opens one case with ?open=<case id> and leaves its own address in this tab, for the way back
  const ask = new URLSearchParams(location.search), open1 = ask.get('open'), go1 = ask.get('go'); let task = ''; try { task = sessionStorage.getItem('neurountangled-assignment') || ''; } catch { /* private window */ }
  let path = ''; try { const [id, ...sims] = (sessionStorage.getItem('neurountangled-path') || '').split(' '); if (sims.includes(sim)) path = id; } catch { /* private window */ } // one of the site's own pathways, while the visitor is in a simulator that belongs to it
  const back = path ? `<a class="back" href="${home}paths/${esc(path)}/" aria-label="Back to my pathway"><i>Back to my pathway</i><b>Pathway</b></a>` : task ? `<a class="back" href="${home}assignment/#${esc(task)}" aria-label="Back to my assignment"><i>Back to my assignment</i><b>Assignment</b></a>` : `<a href="${home}progress/" class="prog" aria-label="My progress"><i>My progress</i><b>Progress</b></a>`;
  const shadow = (id, html) => { const h = document.createElement('div'); h.id = id; h.attachShadow({ mode: 'open' }).innerHTML = `<style>${CSS}${html}`; return h; };

  const top = shadow('neurountangled-bar', `
    nav,nav div{display:flex;align-items:center;gap:22px}nav{justify-content:space-between}nav a{white-space:nowrap}i{font-style:normal}b{display:none;font-weight:600}@media(max-width:800px){nav div{gap:16px}nav i,.lab{display:none}nav b{display:inline}}@media(max-width:540px){nav,nav div{gap:12px}.say{display:none}}@media(max-width:400px){nav,nav div{gap:9px}button{padding:0 10px}nav{font-size:14px}img{height:21px}}@media(max-width:480px){img{height:26px;width:27px;object-fit:cover;object-position:left}}.ic{display:inline-flex;align-items:center;gap:7px}@media(max-width:800px){.ic{width:40px;min-height:40px;padding:0!important;justify-content:center;flex:none;border-radius:20px}.ic span{display:none}}@media(min-width:801px) and (max-width:900px){nav div{gap:14px}}@media(min-width:801px) and (max-width:1000px){.save{width:40px;padding:0;justify-content:center;flex:none}.save span{display:none}}@media(min-width:801px) and (max-width:860px){nav .back i{display:none}nav .back b{display:inline}}@media(max-width:340px){nav,nav div{gap:5px}}.save.on{border-color:#ffb81f;color:#ffb81f}.save.on path{fill:currentColor}.mute{width:40px;min-height:40px;padding:0!important;justify-content:center;flex:none;border-radius:20px}.mute .cross,.mute.off .wave{display:none}.mute.off .cross{display:inline}.mute.off{border-color:#ffb81f;color:#ffb81f}${'sound' in s.dataset ? '@media(max-width:380px){nav,nav div{gap:5px}}@media(max-width:359px){nav{padding-inline:8px}nav,nav div{gap:4px}nav .menu{padding:0 4px}nav .ic{width:36px;min-height:36px}}@media(min-width:801px) and (max-width:860px){nav div{gap:9px}}' : ''}.teach b{display:none}@media(max-width:1060px){.teach i,.can .prog,.busy .teach{display:none}.teach b{display:inline}}@media(max-width:640px){.can .say{display:none}}@media(max-width:540px){.teach{border:0;padding:0!important;min-height:44px;margin:0}}.in .save,.in .back,.in .prog,.in .say,.in .lab,.follows .mute{display:none}.back.done{background:#ffb81f;color:#1f0922;padding:0 14px;min-height:34px;border-radius:17px}
    </style><nav aria-label="Neurountangled" class="${host ? 'in' : ''}${live?.role === 'learner' ? ' follows' : ''}${teach ? ' can' : ''}${path || task ? ' busy' : ''}"><a href="${home}#simulators"><img src="${home}assets/logo-light.svg" alt="Neurountangled, all simulators"></a><div><button type="button" class="ic find" aria-haspopup="dialog" aria-label="Search" title="Search"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg><span>Search</span></button><button type="button" class="menu" aria-haspopup="dialog">Simulators</button><a class="lab" href="${home}trials/" aria-label="Stroke trials"><i>Stroke trials</i><b>Trials</b></a>${'sound' in s.dataset ? `<button type="button" class="ic mute" aria-pressed="false" aria-label="Mute sound" title="Mute sound"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5l5 4v-13l-5 4z" fill="currentColor"/><path class="wave" d="M16 9.2a4 4 0 0 1 0 5.6M18.6 6.6a7.6 7.6 0 0 1 0 10.8"/><path class="cross" d="m16.5 9.5 5 5m0-5-5 5"/></svg></button>` : ''}<button type="button" class="ic save" aria-expanded="false" aria-label="Save for later" title="Save for later"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5h12v17l-6-4.6-6 4.6z"/></svg><span>Save</span></button>${teach ? '<button type="button" class="teach" aria-label="Teach this on rounds" title="Teach this on rounds: others see what you open"><i>Teach this</i><b>Teach</b></button>' : ''}${back}<a class="say" href="${home}?sim=${sim}#feedback" aria-label="Send feedback"><i>Send feedback</i><b>Feedback</b></a></div></nav><p role="status" style="position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%)"></p>`); s.replaceWith(top);
  // "Search" and "Simulators" open the same box. Search starts in the text field, and an iPhone shows its keyboard only when a field gets the focus during the tap itself
  let menu; const get = () => import(new URL('menu.js' + new URL(src).search, src)).then(m => menu = m);
  const show = (find, from) => { if (menu) return menu.open(top.shadowRoot, home, sim, find, from); let hold; if (find) { hold = document.createElement('input'); hold.setAttribute('aria-hidden', 'true'); hold.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px;border:0;padding:0'; top.shadowRoot.append(hold); hold.focus({ preventScroll: true }); }
    get().then(m => { m.open(top.shadowRoot, home, sim, find, from); hold?.remove(); }).catch(() => { location.href = `${home}#simulators`; }); };
  for (const [c, find] of [['.find', true], ['.menu', false]]) { const b = top.shadowRoot.querySelector(c); b.addEventListener('click', () => show(find, b)); for (const t of ['pointerenter', 'pointerdown', 'focus']) b.addEventListener(t, () => { menu || get().catch(() => { /* the click tries again */ }); }, { once: true }); }
  // "Save" keeps the case, lesson or trial that is open. save.js finds out which one that is, from the page and from what was pressed last
  const now = { click: null, used: false, at: undefined }, mark = top.shadowRoot.querySelector('.save'); let keep;
  addEventListener('click', e => { const b = e.target.closest?.('button,a,[role=button]'); if (b && e.isTrusted) now.used = true; if (b) now.click = { b, text: b.textContent, hash: location.hash }; }, true);
  const saver = () => keep ||= import(new URL('save.js' + new URL(src).search, src)).then(m => m.start(top.shadowRoot, home, sim, now)).catch(e => { keep = null; throw e; });
  mark.addEventListener('click', () => saver().then(k => k.press()).catch(() => { top.shadowRoot.querySelector('[role=status]').textContent = 'Saving did not work. Check your connection and try again.'; }));
  for (const t of ['pointerenter', 'pointerdown', 'focus']) mark.addEventListener(t, () => { saver().catch(() => { /* the click tries again */ }); }, { once: true });
  // "Teach this" opens the page rounds/ with the case, lesson or simulator that is open here
  const lead = () => { const go = url => { location.href = `${home}rounds/#teach=${encodeURIComponent(url)}`; }, whole = location.pathname.slice(home.length); Promise.race([saver().then(k => k.where()), new Promise(r => setTimeout(r, 2500))]).then(url => go(url || whole), () => go(whole)); };
  top.shadowRoot.querySelector('.teach')?.addEventListener('click', lead);
  let some = !live && sim === 'clinical-trials'; try { some ||= !live && Object.keys(JSON.parse(localStorage.getItem('neurountangled-saved')) || {}).some(k => k.split('/')[0] === sim); } catch { /* private window */ }
  const reads = () => { if (scrollY > 400) { removeEventListener('scroll', reads); saver().catch(() => { /* the button tries again */ }); } }; addEventListener('scroll', reads, { passive: true }); // it remembers which section was read last
  if (some) addEventListener('load', () => saver().catch(() => { /* the button works without it */ })); // to show that something here is saved, and to put a button on each trial

  // "Mute" silences every simulator in this browser. Someone who follows a teacher hears nothing (rounds.js), and a copied tap does not change their setting. Only the choice to mute is kept, and turning the sound on removes it
  const sound = 'sound' in s.dataset ? (() => {
    const KEY = 'neurountangled-muted', follows = live?.role === 'learner', kept = (() => { try { return localStorage; } catch { return null; } })(), b = top.shadowRoot.querySelector('.mute'), heard = []; let off = false, note, timer, told = false;
    const stored = () => { try { return !follows && !!kept.getItem(KEY); } catch { return off; } };
    const face = () => { b.classList.toggle('off', off); b.setAttribute('aria-pressed', off); b.title = off ? 'Sound is muted. Turn it on' : 'Mute sound'; };
    const turn = v => { if (v === off) return; off = v; face(); if (!off) hide(); heard.forEach(f => f(off)); };
    const hide = () => { clearTimeout(timer); if (note) note.shadowRoot.querySelector('div').hidden = true; };
    const me = {
      get off() { return off; }, on: f => { heard.push(f); },
      set(v) { if (follows) return; try { v ? kept.setItem(KEY, '1') : kept.removeItem(KEY); } catch { /* private window: it lasts until the page closes */ } turn(v); },
      // Says why nothing is heard, with a button to change it. hint(true): only once, for voices that start by themselves and are also written on the page
      hint(once) {
        if (!off || once && told) return; told = true;
        if (!note) { note = shadow('neurountangled-muted', `:host{position:fixed;left:0;bottom:max(14px,env(safe-area-inset-bottom,0px));z-index:60;pointer-events:none}div{display:flex;align-items:center;gap:14px;width:max-content;max-width:calc(100% - 24px);margin:auto;padding:6px 8px 6px 18px;border-radius:26px;background:#2b0f2e;color:#fff1dc;border:2px solid #ffb81f;font:600 16px/1.25 Figtree,system-ui,-apple-system,"Segoe UI",sans-serif;pointer-events:auto}div[hidden]{display:none}button{background:#ffb81f;border-color:#ffb81f;color:#1f0922}@media print{div{display:none}}</style><div hidden><span role="status"></span><button type="button">Turn sound on</button></div>`); note.shadowRoot.querySelector('button').onclick = () => { me.set(false); b.focus({ preventScroll: true }); }; document.body.append(note); }
        const d = note.shadowRoot.querySelector('div'); d.hidden = false; d.firstChild.textContent = 'Sound is muted.'; clearTimeout(timer); timer = setTimeout(hide, 9000);
      } };
    off = stored(); face(); b.onclick = () => me.set(!off); addEventListener('storage', e => { if (e.key === KEY || e.key === null) turn(stored()); });
    return me;
  })() : null;

  // Phones: keep the text size when the phone is turned sideways, and do not zoom when a button is tapped twice
  const phone = document.createElement('style'); phone.textContent = 'html{-webkit-text-size-adjust:100%;text-size-adjust:100%}:where(button,summary,label,select,a,[role=button],input:not([type=range])){touch-action:manipulation}:where(select){max-width:100%;contain:paint}:where(body){overflow-wrap:break-word}:where(li,p) a{overflow-wrap:anywhere}'; document.head.prepend(phone);
  // Where the tabs are wider than the phone, bring the selected one into view
  const tabs = () => setTimeout(() => { for (const n of document.querySelectorAll('header nav,header [role=tablist],#modes')) { const t = n.scrollWidth > n.clientWidth + 2 && n.querySelector('[aria-pressed=true],[aria-current]:not([aria-current=false]),[aria-selected=true]'); if (!t) continue; const a = n.getBoundingClientRect(), r = t.getBoundingClientRect(); if (r.left < a.left || r.right > a.right) n.scrollLeft += r.left - a.left - (a.width - r.width) / 2; } }, 80);
  for (const e of ['click', 'hashchange', 'load']) addEventListener(e, tabs);
  // ?open=<case id> opens one case, ?go=<place> one lesson, syndrome or tool that the search found
  if (open1 || go1) { const o = document.createElement('script'); o.src = new URL((open1 ? 'open-case.js' : 'open-place.js') + new URL(s.src).search, s.src); Object.assign(o.dataset, open1 ? { sim, open: open1 } : { sim, go: go1 }); document.head.append(o); }
  // Which simulators were opened last, for "Continue" on the home page. It stays in this browser
  if (!live) try { const V = JSON.parse(localStorage.getItem('neurountangled-visits')) || {}; V[sim] = Date.now(); localStorage.setItem('neurountangled-visits', JSON.stringify(Object.fromEntries(Object.entries(V).sort((a, b) => b[1] - a[1]).slice(0, 12)))); } catch { /* private window */ }

  // How often each simulator is used, as numbers without anything about the visitor. count.js sends them once the page is ready, and leaves out those who only follow a teacher. See the page privacy/
  const tally = [], note = (what, x) => { tally.push([what, x, now.used || !!open1]); tally.go?.(); };
  if (live?.role !== 'learner' && /^((www\.)?neurountangled\.com|localhost)$/.test(location.hostname)) addEventListener('load', () => setTimeout(() => import(new URL('count.js' + new URL(src).search, src)).then(m => m.start(sim, now, tally, open1)).catch(() => { /* not counted */ }), 1000));

  // The home screen: the site's name and icon, whichever page it is added from. Saved copies are only looked after where someone uses them
  for (const [rel, href] of [['manifest', 'manifest.webmanifest'], ['apple-touch-icon', 'assets/icon-180.png']]) { const l = document.createElement('link'); l.rel = rel; l.href = home + href; document.head.append(l); }
  const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (app && !document.querySelector('meta[name=theme-color]')) { const m = document.createElement('meta'); m.name = 'theme-color'; m.content = '#2b0f2e'; document.head.append(m); }
  if (app || navigator.serviceWorker?.controller) { const go = () => import(new URL('offline.js' + new URL(src).search, src)).catch(() => { /* not needed to use the simulator */ }); if (document.readyState === 'complete') go(); else addEventListener('load', go); }

  // The strip at the bottom: next simulator, then the same four links in the same order everywhere
  const heads = () => [...document.querySelectorAll('h2,h3,h4,summary')];
  const find = re => heads().find(h => re.test(h.textContent.trim()));
  function open(re) {
    const h = find(re);
    if (!h) return;
    const page = h.closest('[hidden]'); if (page?.id) [page.id.replace(/^[pv]-/, ''), page.id.replace(/p$/, '')].map(id => document.querySelector(`a[href="#${id}"]`)).find(Boolean)?.click(); // it sits on another tab
    for (let d = h.closest('details'); d; d = d.parentElement.closest('details')) d.open = true;
    setTimeout(() => { h.scrollIntoView({ block: 'start' }); h.tabIndex = -1; h.focus({ preventScroll: true }); }, 60);
  }
  const ABOUT = /^About this simulator$/, REFS = /^References$/;
  addEventListener('DOMContentLoaded', () => {
    const strip = shadow('neurountangled-strip', `
      .strip{padding-block:20px}.in{max-width:1280px;margin:auto;display:flex;flex-wrap:wrap;gap:14px 40px;align-items:center;justify-content:space-between}
      .next{min-height:52px;padding:8px 22px;border-radius:26px;background:#ffb81f;color:#1f0922;font-weight:700;gap:.45em;flex-wrap:wrap}.next small{font-size:15px;font-weight:500;flex-basis:100%;margin-bottom:-6px}
      .links{display:flex;flex-wrap:wrap;gap:0 24px}.few a:not([data-go]){display:none}</style>
      <div class="strip"><div class="in">${next ? `<a class="next" href="../${next}/"><small>Next in ${esc(group)}</small>${esc(nextTitle)}</a>` : ''}
      <div class="links${host ? ' few' : ''}">${teach ? '<a href="#" data-go="teach">Teach this on rounds</a>' : ''}<a href="#" data-go="about">About</a><a href="#" data-go="refs">References</a><a href="${home}?sim=${sim}#feedback">Send feedback</a><a href="${home}progress/">My progress</a><a href="${home}review/">Daily review</a><a href="${home}install/">Use offline</a><a href="${home}#simulators">All simulators</a></div></div></div>`);
    strip.shadowRoot.addEventListener('click', e => { const g = e.composedPath().find(n => n.dataset?.go)?.dataset.go; if (g) { e.preventDefault(); if (g === 'teach') lead(); else open(g === 'about' ? ABOUT : REFS); } });
    document.body.append(strip);
  });

  // Progress stays in this browser. { sims: { slug: { last, items: { id: [best score or null, time] } } } }
  const KEY = 'neurountangled-progress';
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || { sims: {} }; } catch { return { sims: {} }; } };
  function add(list) {
    const P = read(), me = P.sims[sim] ||= { items: {} }, now = Date.now(); let news = false;
    for (const [id, score] of list) {
      const old = me.items[id], v = score == null || Number.isNaN(+score) ? null : Math.round(Math.min(1, Math.max(0, score)) * 100) / 100;
      if (old && (v == null || old[0] != null && old[0] >= v)) continue;
      me.items[id] = [v, now]; news = true;
    }
    if (news) { me.last = now; try { localStorage.setItem(KEY, JSON.stringify(P)); } catch { /* private window */ } }
    lit(me); if (news) report();
  }
  // A skill badge is for right answers in a row, so it needs every try and not only the best one. Nothing counts in a teaching session
  const tried = (id, score) => { if (host || score == null) return; const seen = read().sims[sim]?.items[id]?.[1]; import(new URL('badges.js' + new URL(src).search, src)).then(m => m.tried(home, sim, id, score, seen)).catch(() => { /* no badge this time */ }); };
  // Only where a learner joined an assignment: tell the instructor's list
  let soon; const report = () => { let on; try { on = localStorage.getItem('neurountangled-joined'); } catch { /* private window */ } if (!on) return; clearTimeout(soon); soon = setTimeout(() => import(new URL('report.js' + new URL(src).search, src)).then(m => m.sync()).catch(() => { /* sent the next time */ }), 400); };
  const lit = me => { if ((task || path) && open1 && me?.items[open1]) top.shadowRoot.querySelector('.back').classList.add('done'); }; lit(read().sims[sim]); // the assigned case is finished
  window.Neurountangled = { sim, sound, at: id => { now.at = id; }, start: id => note('start', id), tried, done: (id, score = null) => { tried(id, score); add([[id, score]]); note('done', id); }, load: list => { add(list); note('load', list); }, has: id => !!read().sims[sim]?.items[id], say: t => { top.shadowRoot.querySelector('[role=status]').textContent = t; } };
})();
