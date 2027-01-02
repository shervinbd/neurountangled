/* "Sudden onset weakness": 45 minutes for medical students. Daniel's case opens, the foundations follow, and the class then solves his case with them. The teacher leads: each part asks first.
   Parts marked off are extras that a teacher can switch on in "Make it yours". */
import { start, el, wait } from 'lecture';
import { Scan, preload } from 'scan';
import { drawing } from 'draw';
import { strip } from 'rhythm';
const b = t => el('b', { text: t });

/* ---------- Daniel's exam: the voices and movements of "One stroke patient, start to finish" ---------- */
const exam = c => { const R = o => () => c.room()?.run(o); return {
  talk: { t: 'Ask him what month it is', see: 'He cannot get the word out', run: R({ ask: 'doc-month', asks: 'What month is it now?', then: [['pt-month', 'Daniel', '“uh … the … the … no.”']] }) },
  eyes: { t: 'Watch his eyes', see: 'They rest to his left', run: R({ ask: 'doc-follow', asks: 'Follow my finger with your eyes.', do: ['follow'] }) },
  face: { t: 'Show your teeth', see: 'The right side of the mouth stays behind', run: R({ ask: 'doc-teeth', asks: 'Show me your teeth.', do: ['teeth'] }) },
  armR: { t: 'Hold up the right arm', see: 'It falls at once', run: R({ ask: 'doc-arm', asks: 'Hold your arm up. Do not let it drop.', do: ['arm', 'R'] }) },
  armL: { t: 'Hold up the left arm', see: 'It stays up for 10 seconds', run: R({ ask: 'doc-arm', asks: 'Hold your arm up. Do not let it drop.', do: ['arm', 'L'] }) },
  leg: { t: 'Hold up the right leg', see: 'It sinks to the bed', run: R({ ask: 'doc-leg', asks: 'Hold your leg up. Do not let it drop.', do: ['leg', 'R'] }) }
}; };

/* ---------- the 3D brain: "Vascular territories in 3D" without the page around it ---------- */
const BRAIN = `#neurountangled-bar,#neurountangled-strip,header,footer,.lead,#mri-sec,#more,.under,#key3d,.acts,#clots,.small,scan-kind,#p-quiz,.pick label:last-child,#res .lesson{display:none!important}
body{overflow:hidden}main.in{max-width:none;margin:0;padding:0!important}.hero{display:grid;grid-template-columns:1.25fr 1fr;gap:22px;height:100vh;padding:16px;margin:0}.left,.right{height:calc(100vh - 32px);overflow:auto;margin:0}.right{position:static!important}.brain{height:100%!important;background:#2b2230!important}#signs li span{display:none}#signs ul{gap:4px}#res h2,#tcard h2{font-size:27px}.hold .hero{grid-template-columns:minmax(0,1fr)}.hold .right{display:none}#tcard .acts{display:none!important}.orient,.ends{color:#fff1dc!important}`;
const brain = c => c.frame('brain', c.SIMS + 'vascular-territories/', { title: 'The brain and its arteries in 3D', base: 1180, css: BRAIN });
const drawn = async d => { for (let i = 0; i < 100 && !d.querySelector('#res h2'); i++) await wait(.25); }; // it opens with an artery of its own
const block = async (c, art, side = 'L') => { await brain(c); const d = c.frames.brain.doc, w = c.frames.brain.win; await drawn(d); const s = d.querySelector(`#side [data-s="${side}"]`), a = d.querySelector('#art'); if (s?.getAttribute('aria-pressed') !== 'true') s?.click(); a.value = art; a.dispatchEvent(new w.Event('change', { bubbles: true })); };

/* ---------- two angiogram runs, front view. The pictures are shown whole and unchanged ---------- */
function angio(c) {
  const shot = n => { const im = el('img', { src: `${c.SIMS}one-patient/runs/${n}C.webp`, alt: '' }), s = el('div', { class: 'shot', style: '--ar:1' }, im); let t = 0; const draw = () => { im.style.transform = `translate(${-(t % 4) * 25}%,${-(t / 4 | 0) * 100 / 3}%)`; }; const id = setInterval(() => { t = (t + 1) % 15; if (t < 12) draw(); }, 420); c.later(() => clearInterval(id)); draw(); return s; };
  const after = shot(178); after.style.visibility = 'hidden'; const cap = el('p', { text: 'Left carotid artery, seen from the front. Scan of another person.' }); return { box: el('div', { class: 'angio' }, shot(177), after, cap), open() { after.style.visibility = ''; cap.textContent = 'Before, and after the clot is out. Left carotid artery, seen from the front. Scan of another person.'; } };
}

/* ---------- the 3D brain ---------- */
const hold = (c, on) => c.frames.brain?.doc?.body.classList.toggle('hold', on); // hides what is lost, so that the class can say it first
const tap = (c, q) => c.frames.brain.doc.querySelector(q)?.click();
const tab = async (c, name) => { await brain(c); const F = c.frames.brain; await drawn(F.doc); if ((F.win.location.hash.slice(1) || 'block') !== name) { F.win.location.hash = name; await wait(.15); } };
const land = async (c, k) => { await tab(c, 'territories'); tap(c, `#terr [data-t="${k}"]`); };
const clot = async (c, n) => { await tab(c, 'block'); tap(c, `#presets [data-i="${n}"]`); look(c, 'surface', 'left'); };
const whole = async (c, mode = 'surface', view = 'left', names) => { brain(c); c.show('brain'); const ok = c.live; await tab(c, 'territories'); if (!ok()) return; hold(c, true); tap(c, '#terr button'); look(c, mode, view, names); }; // all territories, nothing blocked
const look = (c, mode, view, names) => { tap(c, `#modes [data-m="${mode}"]`); if (view) tap(c, `#views [data-v="${view}"]`); const n = c.frames.brain.doc.querySelector('#names'); if ((n.getAttribute('aria-pressed') === 'true') !== !!names) n.click(); };

/* ---------- "Penumbra and collaterals" ---------- */
const PEN = `#neurountangled-bar,#neurountangled-strip,header,footer,.band.tint,main>section:not(.work),.side .ctl:nth-child(3),.side .ctl:nth-child(5),.side .small,.side .chk,.machine>.cap,.machine>.say,.read div:nth-child(n+3),#speed,.pic .cap,.vtop .seg,.side .ctl:first-child{display:none!important}
body{overflow:hidden}main{padding:0!important}.work{max-width:none!important;height:100vh;margin:0!important;padding:14px!important;display:grid!important;grid-template-columns:minmax(0,2.7fr) minmax(0,1fr)!important;gap:20px;align-items:start}.viewer{position:static!important}.machine{height:calc(100vh - 28px);box-sizing:border-box;grid-template:auto auto auto minmax(0,1fr)/auto minmax(0,1fr)!important;align-content:start!important;gap:14px 18px!important}.pic{grid-area:1/1/5/2!important;height:min(calc(100vh - 54px),620px)!important;width:auto!important;max-width:none!important;aspect-ratio:217/272}.pic canvas{height:100%!important;width:100%!important}.vtop{display:contents!important}.machine>scan-kind{grid-area:1/2!important}.clock{grid-area:2/2!important}.clock b{font-size:44px;line-height:1;display:block}.read{grid-area:3/2!important;grid-template-columns:1fr!important}.read dd:not(.u){font-size:44px!important;line-height:1}.keys{grid-area:4/2!important;align-self:end}`;
const pen = c => c.frame('pen', c.SIMS + 'penumbra/', { title: 'Core and penumbra in one brain slice', base: 1060, css: PEN });
const flow = async (c, { coll, map = 95, hours = 0, open }) => {
  await pen(c); const d = c.frames.pen.doc, w = c.frames.pen.win, g = i => d.getElementById(i), hit = (box, v) => [...g(box).querySelectorAll('button')].find(b => b.value === String(v))?.click();
  hit('site', 'm1'); hit('coll', coll); g('map').value = map; g('map').dispatchEvent(new w.Event('input', { bubbles: true })); g('reset').click(); hit('view', 'tissue'); const live = c.live; for (let k = 0; k < hours * 4 && live(); k++) { g('skip').click(); await wait(.06); } if (open) g('open').click(); return { dead: g('r-core').textContent, risk: g('r-risk').textContent };
};

/* ---------- small pictures ---------- */
const quote = (who, ask, text, more) => el('div', { class: 'card talk' }, el('p', { class: 'soft', text: ask }), el('blockquote', { text }), el('p', { class: 'soft', text: who }), more);
const map = () => { const d = el('div', { class: 'tree' }); d.innerHTML = drawing(['tree', 'map']); return d; };
const paper = (title, kind) => { const cv = el('canvas', { role: 'img', 'aria-label': kind === 'af' ? 'Rhythm strip: uneven gaps between beats and no P waves' : 'Rhythm strip: even beats, each after a P wave' }); strip(cv, kind); return el('div', { class: 'paper' }, el('h2', { text: title }), cv, el('p', { text: '10 seconds. Simulated.' })); };
const WHERE = ['Left lenticulostriate branch', 'Left anterior cerebral artery', 'Left MCA trunk (M1)', 'Left side of the pons'];

const W = ['The syndrome', 'Where', 'What', 'Why'];
const scenes = [
  { k: 'start', t: 'Before the class', min: 0, notes: `Leave this up while people sit down.

The simulation gives you the patients, the brain and the scans. The teaching is yours. Each part puts a question on the screen. Let the class answer aloud, explain it your way, then press the large button. It shows the answer.

At the bottom: Pen draws over anything, Board gives you a clean board, Ask puts up a question you think of on the spot.

To add your own slides, questions and points, or to leave parts out, open Menu and "Make it yours".

Start polls once. One code works for the whole lecture. Without polls, every vote works with raised hands. Keys: arrows or a clicker, D pen, B board, V ask, N these notes, F full screen.`,
    run(c) {
      c.patient('daniel'); c.page('Sudden onset weakness', c.p('One patient, and the anatomy and physiology you need to work him out.'));
      const box = el('div'); c.add(box); const draw = () => box.replaceChildren(c.polls ? c.joinBox() : ''); draw();
      const foot = () => c.go('Begin', () => c.go_(1), !c.polls && c.alt('Start polls', async () => { try { await c.openPolls(); draw(); foot(); } catch { box.replaceChildren(c.p('The polls are not answering. Raised hands work too.', 'why')); } }), c.alt('Test the sound', () => c.room()?.run({ then: [['wf-base', 'Elena, his wife', '“He’s completely independent. He teaches music full time.”']] })), c.alt('Make it yours', c.mine)); foot();
    } },

  { k: 'story', t: 'Daniel', q: 1, min: 2, notes: `Tell the story yourself and use the buttons for the voices.

Daniel Miller is 65, right-handed, and teaches music full time. He has high blood pressure and takes lisinopril. He was well at 8:10 at breakfast. Ten minutes later his wife found him on the kitchen floor.

Ask: "What do you already know from the story alone?" Sudden, focal, and loss of function. That is vascular until shown otherwise.

Do not mention his heart. Elena will tell you later that it flutters. If a student asks about palpitations now, praise it and say that you will ask her.`,
    run(c) {
      c.patient('daniel', 'whole'); const R = o => () => c.room()?.run(o); c.page('Daniel, 65, right-handed', c.p('A music teacher. His wife found him on the kitchen floor.'));
      c.add(c.acts([{ t: 'What happened?', see: 'Well at 8:10. On the floor at 8:20', run: R({ then: [['wf-well', 'Elena, his wife', '“We had breakfast together, and he was fine. I left the kitchen at ten past eight. When I came back at twenty past, he was on the floor.”']] }) }, { t: 'How was he before?', see: 'Independent', run: R({ then: [['wf-base', 'Elena, his wife', '“He’s completely independent. He teaches music full time.”']] }) }, { t: 'His medicines?', see: 'Lisinopril. No anticoagulant', run: R({ then: [['wf-meds', 'Elena, his wife', '“Just the one for blood pressure, lisinopril. No, nothing to thin the blood.”']] }) }, { t: 'His numbers?', see: '198/112 mmHg, regular pulse, glucose 134 mg/dL', run: R({ view: 'whole', then: [['nu-bp', 'Nurse', 'His pressure is one ninety eight over one twelve.']] }) }])); c.next();
    } },

  { k: 'exam', t: 'Examine him', q: 1, min: 3, notes: `The class calls out what to test, and you press it. Ask them to name each sign in one or two words and write their words on the board (B).

What is there: nonfluent speech with few words, gaze resting to his left, right face weak with the forehead spared, right arm falls at once, right leg sinks to the bed. The left side is normal.

Then vote on where it is. This vote is before any teaching, so the answer stays hidden. The same question comes back after the foundations, and the screen shows both votes side by side. If they ask, say "we will find out".

Without phones, count hands and write the numbers on the board.`,
    run(c) {
      c.patient('daniel'); const X = exam(c); c.page('What do you want to test?'); c.add(c.acts([X.talk, X.eyes, X.face, X.armR, X.armL, X.leg], true));
      c.go('Where is the lesion?', () => { c.fill(0, 'Aphasia, gaze to the left, right face, arm and leg weak.'); c.page('If this is a blockage, which vessel?', c.p('Aphasia, gaze to the left, right face, arm and leg weak.')); c.poll({ id: 'where', q: 'Aphasia, gaze to the left, right face, arm and leg weak. If this is a blockage, which vessel?', o: WHERE, a: 2, hold: 1 }); });
    } },
  { k: 'minutes', t: 'Run the first minutes', off: 1, q: 1, min: 3, notes: `This is a simulation of the first minutes. The class tells you the order. Each step costs a minute or two, and the team needs five minutes to reach him after the call. These times are simplified.

If they want to see what a late call costs, press "Try another order" and call last.

What they learn: oxygen 97%, glucose 134, pressure 198/112, last known well 8:10, no blood thinner. Glucose is the one blood result needed before a thrombolytic in most patients.

When all six are done, the first line of the summary at the bottom fills in. That is the summary they will give at the end.`,
    run(c) {
      c.patient('daniel', 'whole'); let t = 5, called = 0, n = 0; const clock = m => `9:${String(m).padStart(2, '0')}`, big = el('div', { class: 'big' }), team = c.p('', 'soft'), R = o => c.room()?.run(o);
      const draw = () => { big.textContent = clock(t); team.textContent = !called ? 'Nobody else knows about him yet.' : t >= called + 5 ? `The stroke team is at the bedside. They came at ${clock(called + 5)}.` : `Alert called at ${clock(called)}. The team arrives at ${clock(called + 5)}.`; team.className = called ? 'ok' : 'warn'; };
      const did = m => () => { t += m; n++; draw(); if (n === 6) end(); }, once = (a, m) => { let used = false; const d = did(m), run = a.run; return { ...a, run: () => { if (!used) { used = true; d(); } return run?.(); } }; };
      const end = () => { const late = called - 5; c.add(c.why(late ? `${late} minutes later than possible.` : 'No time lost.', late ? `The team could have been here at ${clock(10)}. The call would not have needed any of these results.` : 'Everything else was done while the team was on its way.')); c.next(c.alt('Try another order', c.again)); };
      c.page('You have him. Go.', big, team); draw();
      c.add(c.acts([
        once({ t: 'Measure the glucose', see: '134 mg/dL', run: () => R({ view: 'whole', then: [['nu-glu', 'Nurse', 'Glucose is one thirty four.']] }) }, 1),
        once({ t: 'Ask when he was last well', see: '8:10. Found at 8:20', run: () => R({ then: [['wf-well', 'Elena, his wife', '“We had breakfast together, and he was fine. I left the kitchen at ten past eight. When I came back at twenty past, he was on the floor.”']] }) }, 2),
        once({ t: 'Measure the blood pressure', see: '198/112 mmHg', run: () => R({ view: 'whole', then: [['nu-bp', 'Nurse', 'His pressure is one ninety eight over one twelve.']] }) }, 1),
        once({ t: 'Call the stroke alert', see: 'They are coming', run: () => { called = t - 1; draw(); return R({ then: [[null, 'You', 'Stroke alert, emergency department. 65-year-old man, suddenly weak on the right.']] }); } }, 1),
        once({ t: 'Check airway and oxygen', see: 'Breathing well, 97%', run: () => R({ view: 'whole', then: [[null, 'Nurse', 'Airway is clear. Oxygen is 97%.']] }) }, 1),
        once({ t: 'Ask about blood thinners', see: 'None', run: () => R({ then: [['wf-meds', 'Elena, his wife', '“Just the one for blood pressure, lisinopril. No, nothing to thin the blood.”']] }) }, 1)
      ], true)); c.go('Do what is left', () => { const b = c_left(); b?.click(); }); const c_left = () => [...document.querySelectorAll('#panel .acts button')].sort((a, b) => b.textContent.startsWith('Call') - a.textContent.startsWith('Call')).find(b => !b.dataset.used);
    } },

  { k: 'supply', t: 'Two systems and a circle', q: 2, min: 3, pre: brain, notes: `Leave Daniel. "Before we answer that, let us build the map."

Ask a student to name the arteries from the neck up. Turn the brain by dragging, and use the pen to trace.

Front: each internal carotid gives the ophthalmic, posterior communicating and anterior choroidal arteries, then ends as the ACA and MCA.
Back: the vertebrals give the PICAs, join as the basilar, which gives the AICAs, pontine branches and SCAs, and ends as the two PCAs.

The circle: one anterior and two posterior communicating arteries join them. Then close the left carotid in the neck and ask what is lost. In this model nothing is, because the circle is open. In a patient a clot can still travel on. Now drop the pressure: the far edges fail first. That is the border zone.

Many people have an incomplete circle, so the same blockage can be silent in one person and a disaster in another. A PCA fed by the carotid (fetal PCA) is a common variant.`,
    run(c) {
      whole(c, 'glass', 'front', true); c.page('How does blood reach the brain?');
      c.reveal([{ t: 'The front: two internal carotids', run: () => whole(c, 'glass', 'front', true), see: 'Each ends as the ACA and the MCA' }, { t: 'The back: two vertebrals', run: () => whole(c, 'glass', 'below', true), see: 'PICA, then the basilar: AICA, SCA, and the two PCAs' }, { t: 'Close the left carotid in the neck', run: async () => { hold(c, true); await clot(c, 2); }, show: () => hold(c, false), see: 'The circle of Willis can feed it from the other side' }, { t: 'Now his pressure falls', run: async () => { hold(c, true); await clot(c, 3); }, show: () => hold(c, false), see: 'The edges between territories fail first: border zone' }], () => c.next());
    } },

  { k: 'lands', t: 'What does each artery feed?', q: 2, min: 4, pre: brain, notes: `For each color ask "what lives here?" before you show the signs. The card on the screen stays hidden until you press.

ACA: inner surface, leg area. Leg weaker than arm, abulia, sometimes transcortical motor aphasia on the left.
MCA, superior division: lateral frontal. Face and arm more than leg, Broca aphasia on the left, gaze toward the lesion because the frontal eye field is lost.
MCA, inferior division: temporal and parietal. Wernicke aphasia on the left, neglect on the right, a contralateral field cut, and little or no weakness.
PCA: occipital lobe, and part of the thalamus and medial temporal lobe. Homonymous hemianopia. On the left with the splenium: reads nothing but can write.

Draw the homunculus on the board if you like it. It explains why the ACA takes the leg.

Neglect can follow a left lesion too, but it is more common, more severe and longer lasting after a right one.`,
    run(c) {
      whole(c); c.page('What is lost if this closes?', c.p('Name the function first, then the sign.')); const T = (t, k, view, see) => ({ t, see, run: async () => { hold(c, true); await land(c, k); look(c, 'surface', view); }, show: () => hold(c, false) });
      c.reveal([T('Anterior cerebral artery', 'aca', 'inner', 'Leg more than arm. Abulia'), T('MCA, superior division', 'mcs', 'left', 'Face and arm. Broca aphasia on the left. Gaze'), T('MCA, inferior division', 'mci', 'left', 'Wernicke aphasia on the left, neglect on the right. A field cut'), T('Posterior cerebral artery', 'pca', 'inner', 'Homonymous hemianopia')], () => c.next());
    } },

  { k: 'fluent', t: 'He was found confused', q: 3, min: 2, notes: `Play him. Ask for silence, then ask what is wrong with his speech. Fluent, normal melody, empty, with invented words, and he does not follow the command. This is Wernicke aphasia.

Vote, and then "Talk, then vote again" if they are split.

The trap is delirium. A confused person is inattentive but uses real words, and can usually name and repeat. The field cut settles it.

Say why he is not weak: the inferior division does not reach the motor strip.`,
    run(c) {
      const say = n => c.sound(`${c.SIMS}aphasia/audio/wernicke-${n}.mp3`), T = quote('A 70-year-old man. Recorded with a computer voice.', '“What brought you to the hospital?”', '“Well, I was doing the thing over there with the other ones, and then the brafter came up on it, and she said that it was all for the going, so I had to flink the window before Tuesday, you see. And it went fine, very fine, all of it.”'), C = () => quote('He keeps his eyes open and smiles.', '“Close your eyes.”', '“Yes, I did that one, on the other side of it.”');
      c.show('quote', T); c.page('“Confused” since lunch'); c.add(c.acts([{ t: 'Listen to him', see: 'Fluent, but it means nothing', run: () => { c.show('quote', quote('A 70-year-old man. Recorded with a computer voice.', '“What brought you to the hospital?”', T.querySelector('blockquote').textContent)); say('talk'); } }, { t: 'Give him a command', see: 'He does not follow it', run: () => { c.show('quote', C()); say('comp'); } }, { t: 'Strength and vision', see: 'No weakness. He misses everything on his right' }], true));
      c.poll({ id: 'fluent', q: 'Fluent speech without meaning, does not follow commands, misses the right side of vision, no weakness. Where?', o: ['Left MCA, superior division', 'Left MCA, inferior division', 'Left posterior cerebral artery', 'Nowhere: this is delirium'], a: 1, whyb: 'Wernicke aphasia.', why: 'Temporal and parietal cortex, with the visual fibers beneath it. The motor strip belongs to the other division.' });
    } },
  { k: 'neglect', t: 'Whose hand is this?', off: 1, q: 3, min: 2, notes: `A 38-year-old woman. Her left leg gave way at home. She is quite sure that nothing much is wrong.

Play "Touch both arms", then "Whose hand is this?" and stay quiet afterward. It is the moment they will remember.

She feels each side alone. When both are touched she feels only the right. That is extinction, a part of neglect. It is a cortical sign and points to the right hemisphere.

Patients like her may not complain, so ask someone who was with them. Always test each side alone first.

If asked: her neck pain comes from a torn carotid artery, which is a common cause of stroke in younger adults.`,
    run(c) {
      c.patient('parietal', 'whole'); const R = o => () => c.room()?.run(o); c.page('38 years old. Her left leg gave way.', c.p('Examine her. What is missing?'));
      c.add(c.acts([{ t: 'Hold up the left arm', see: 'It drifts down', run: R({ ask: 'doc-arm', asks: 'Hold your arm up, with the palm to the ceiling. Close your eyes.', do: ['arm', 'L'] }) }, { t: 'Touch the left arm alone', see: 'She feels it', run: R({ asks: 'Close your eyes. Which side am I touching?', do: ['touch', 'L'], then: [[null, 'She says', '“Left.”']] }) }, { t: 'Touch both arms', see: 'She feels only the right', run: R({ ask: 'doc-touch', asks: 'Close your eyes. Which side am I touching?', do: ['touch', 'B'], then: [['parietal-touch', 'She says', '“Right.”']] }) }, { t: '“Whose hand is this?”', see: '“I think that is yours.”', run: R({ ask: 'doc-hand', asks: 'Whose hand is this?', do: ['whose', 'L'], then: [['parietal-hand', 'She says', '“I think that is yours.”']] }) }], true));
      c.go('What is this?', () => { c.add(c.why('Neglect.', 'The left side of the world no longer counts. It is a cortical sign, and it points to the right hemisphere.')); c.next(); });
    } },
  { k: 'field', t: 'Half the page is gone', off: 1, q: 3, min: 2, notes: `They answer alone this time. Play her story and the visual field test, then vote. Then talk and vote again.

If they are stuck, send them back to the three steps. No weakness at all is a real stroke pattern.

The answer: both eyes lose the same half, so the problem is in the brain, behind the optic chiasm. The left half is seen by the right occipital lobe, fed by the right posterior cerebral artery.`,
    run(c) {
      c.patient('pca'); const R = o => () => c.room()?.run(o); c.page('She was reading', c.p('61 years old. Her strength, speech and sensation are normal.'));
      c.add(c.acts([{ t: 'How did this start?', see: 'The left half of the page went, just like that', run: R({ ask: 'doc-start', asks: 'How did this start?', then: [['pca-start', 'She says', '“I was reading, and the left half of the page went. Just like that.”']] }) }, { t: 'Test what she sees', see: 'She misses the left. The same with either eye covered', run: R({ ask: 'doc-fields', asks: 'Look at my nose. Tell me which side moves.', do: ['field', 'B'], then: [['pca-fields', 'She says', '“Right.”']] }) }], true));
      c.poll({ id: 'field', q: 'The left half of what she sees is gone, in both eyes. No weakness. Where is the problem?', o: ['Left eye', 'Right middle cerebral artery', 'Right posterior cerebral artery', 'Brainstem'], a: 2, whyb: 'Behind both eyes.', why: 'Losing the same half in both eyes means the brain, not the eye.', after: () => c.go('Block it and see', () => { brain(c); c.show('brain'); block(c, 'p2', 'R'); c.next(); }) });
    } },

  { k: 'deep', t: 'Cortex or capsule?', q: 3, min: 4, pre: brain, notes: `The most useful distinction on the ward. Draw the internal capsule on the board: all the motor fibers of half the body pass through a space the size of a fingertip.

First, one lenticulostriate branch. A tiny infarct, and yet face, arm and leg are equally weak. The signs of cortex are missing: no aphasia, neglect, field cut or gaze deviation. These signs point to cortex, but they do not prove it. A larger deep stroke, in the thalamus or the striatum, can also cause aphasia or neglect.
Then M1 past those branches: the cortex goes and the deep nuclei are spared.
Then M1 at its start: both go. A clot there takes the deep branches with it, and they have no collaterals.

Name the classic lacunar syndromes: pure motor, pure sensory, sensorimotor, ataxic hemiparesis, dysarthria-clumsy hand. They suggest a small deep infarct but do not prove it, so the arteries still need imaging.

Then the vote. If someone says "left pons", they are right too. The base of the pons gives the same picture. It is not among the answers for that reason.`,
    run(c) {
      whole(c); c.page('Same weakness, different size', c.p('What tells you that the cortex is involved?')); const see = m => () => hold(c, false);
      c.reveal([{ t: 'One lenticulostriate branch', run: async () => { hold(c, true); await block(c, 'lsa2', 'L'); look(c, 'cut'); }, show: see(), see: 'Face, arm and leg alike. No cortical sign' }, { t: 'M1, past the deep branches', run: async () => { hold(c, true); await clot(c, 1); }, show: see(), see: 'Aphasia, gaze and a field cut. The capsule is spared' }, { t: 'M1, at its start', run: async () => { hold(c, true); await clot(c, 0); look(c, 'cut'); }, show: see(), see: 'Cortex and capsule together' }], () => c.go('Your turn: localize', () => {
        c.show('quote', quote('68 years old. High blood pressure and diabetes.', 'On waking', 'Right face, arm and leg equally weak. Speech slurred, but the words are right.', el('p', { class: 'soft', text: 'Names, repeats and reads. Visual fields full. No neglect. Sensation normal.' }))); c.page('Localize her weakness');
        c.poll({ id: 'lacune', q: 'Right face, arm and leg equally weak, slurred speech. Names, repeats and reads. Fields full, sensation normal. Where?', o: ['Left MCA, superior division', 'Left internal capsule', 'Left anterior cerebral artery', 'Right internal capsule'], a: 1, whyb: 'Pure motor stroke.', why: 'Dense weakness of face, arm and leg without a cortical sign: a small deep infarct. The base of the left pons could do the same.' });
      }));
    } },

  { k: 'stem', t: 'Dizzy and hoarse', q: 3, min: 3, pre: brain, notes: `Sudden vertigo and vomiting for an hour. He is hoarse, chokes on water and falls to the left. His strength is normal.

Do the pin tests in order and let them notice that the signs are crossed. Then ask for the level, not only "brainstem". Draw the medulla on the board: spinal trigeminal nucleus and tract, spinothalamic tract, nucleus ambiguus, vestibular nuclei, inferior cerebellar peduncle, descending sympathetic fibers.

Level comes from the cranial nerve: hoarse voice and swallowing mean nucleus ambiguus, so the medulla. The lateral pons (AICA) would give deafness and a weak whole side of the face. The medial medulla would give weak limbs and a tongue that deviates.

Usual cause: the vertebral artery more often than the PICA itself. In a young person think of dissection.

A second rule for gaze: the eyes look toward a hemisphere stroke, but away from a stroke in the pons. Ask them to apply that to Daniel. Seizures can reverse it too.

Nothing by mouth until swallowing is tested. His answers are written, because he has no recorded voice.`,
    run(c) {
      c.patient('stem', 'whole'); const R = o => () => c.room()?.run(o), pin = (s, z, sharp) => R({ ask: 'doc-pin', asks: 'Tell me what you feel.', do: ['pin', s, z], then: [[null, 'He says', sharp ? '“Sharp.”' : '“Dull. You are just touching me.”']] }); c.page('Vertigo for an hour', c.p('Hoarse, chokes on water, falls to the left. Normal strength and hearing.'));
      c.add(c.acts([{ t: 'Pin, left face', see: 'Dull', run: pin('L', 'f') }, { t: 'Pin, right face', see: 'Sharp', run: pin('R', 'f', 1) }, { t: 'Pin, left arm', see: 'Sharp', run: pin('L', 'a', 1) }, { t: 'Pin, right arm', see: 'Dull', run: pin('R', 'a') }], true));
      c.poll({ id: 'stem', q: 'Vertigo, hoarse, chokes on water, falls to the left. Pain lost on the left face and right body. Normal strength and hearing. Where?', o: ['Left lateral pons', 'Left medial medulla', 'Left lateral medulla', 'Right thalamus'], a: 2, whyb: 'Crossed signs: brainstem.', why: 'Hoarse voice and choking put it in the medulla. The lateral pons would take hearing and the face. The medial medulla would take strength.', after: () => c.go('Block it and see', async () => { brain(c); c.show('brain'); c.next(); hold(c, false); await clot(c, 9); }) });
    } },

  { k: 'penumbra', t: 'Dead, or only silent?', q: 4, min: 4, pre: pen, notes: `Now the physiology. The artery closes and the patient is weak at once. Ask: "Is that brain dead?"

Normal flow is about 50 mL/100 g/min. That is the usual textbook figure for the whole brain.

The thresholds come from awake monkeys with a snare on the MCA (Jones, 1981). A mild deficit appeared when flow fell below about 23, and paralysis was complete below about 8. If the snare was released promptly, even complete paralysis recovered. Tissue died below 10 to 12 after 2 to 3 hours, or below 17 to 18 if the artery stayed closed. So the line for death rises with time. The authors put the differences between animals down to collaterals.

Draw the two thresholds and the time axis on the board. The space between them is the penumbra: silent and alive.

Then the same clot at three hours in two people. The only difference is the collaterals, the leptomeningeal arteries that join the ACA, MCA and PCA over the surface. This is why the clock alone does not tell you who can still be helped, and why imaging can select patients late.

Then the pressure. The penumbra has used up its autoregulation, so flow follows pressure. That is why a high pressure is often left alone at first in people who get no reperfusion treatment, as long as it is below 220/120.

The deep nuclei die first, because the lenticulostriates are end arteries.

The volumes come from a teaching model. They are not a prediction for a patient.`,
    run(c) {
      pen(c); c.show('pen'); c.page('Can this tissue still be saved?', c.p('Amber: at risk. Red: dead. A teaching model.')); let last = null; const F = o => () => { last = flow(c, o); }, n = async () => { const r = await last; return `${r.dead} mL dead, ${r.risk} mL still at risk`; };
      c.reveal([{ t: 'The first minute', run: F({ coll: 2 }), see: 'Silent, not dead. It can recover' }, { t: 'Three hours, good collaterals', run: F({ coll: 3, hours: 3 }), see: n }, { t: 'Three hours, poor collaterals', run: F({ coll: 1, hours: 3 }), see: n }, { t: 'Good collaterals, low pressure', run: F({ coll: 3, hours: 3, map: 65 }), see: n }], () => { c.add(c.why('Time and collaterals.', 'Opening the artery saves what is still amber.')); c.next(); });
    } },

  { k: 'causes', t: 'Read the infarct, find the cause', q: 4, min: 3, pre: () => preload('lacune', 'wedge', 'border', 'multi'), notes: `Four real MRIs (DWI, bright is new infarct). For each one ask: "Which vessel, and what process?" Scroll to show the extent.

One small deep spot: one perforator, usually small vessel disease from hypertension and diabetes. A plaque in the parent artery or a small embolus can look the same.
Wedge to the cortex: a branch blocked by an embolus. The heart, the aortic arch or the carotid.
A string in the deep white matter on one side: internal border zone, low flow, so look for a tight carotid on that side.
Several territories: a source upstream of all of them. The heart, the arch or the blood itself, such as cancer or endocarditis.

The five TOAST groups: large artery atherosclerosis, cardioembolism, small vessel occlusion, other determined cause, undetermined. Each group has its own prevention, and that is why we look.

The pattern tells you where to look first. It does not prove the cause. Two of the wedges in our collection look the same, and one came from the heart and the other from a plaque.`,
    run(c) {
      const S = (k, z) => () => { const A = Scan(k, z, 'DWI MRI, another person'); c.show('scan', el('div', { class: 'scans' }, A.box)); }; c.show('map', map()); c.page('Where could the clot come from?');
      c.reveal([{ t: 'Name the sources', run: () => c.show('map', map()), see: 'Small artery, large artery, heart, and others' }, { t: 'One small deep spot', run: S('lacune', 12), see: 'Small vessel disease, most often' }, { t: 'A wedge to the cortex', run: S('wedge', 15), see: 'An embolus: heart, arch or carotid' }, { t: 'A string in the white matter', run: S('border', 13), see: 'Low flow. Look for a tight carotid on that side' }, { t: 'Several territories', run: S('multi', 14), see: 'A source upstream: heart, arch or the blood itself' }], () => c.next(), true);
    } },

  { k: 'again', t: 'Back to Daniel: where?', q: 5, min: 2, pre: brain, notes: `The same question as at the start. Do not remind them how they voted. Test anything again if they ask.

Then show the answer. With phones, both votes stand side by side.

Go through the wrong answers, because each one uses something from today:
Lenticulostriate branch: explains the weakness, not the aphasia or the gaze.
ACA: the leg would be worst.
Pons: no aphasia, and the eyes would look to the right, away from the lesion.
M1: cortex (aphasia, gaze) and dense weakness that includes the leg. The top of the carotid can look the same.

Block it in the model and compare the figure with him.`,
    run(c) {
      c.patient('daniel'); const X = exam(c); c.page('If it is a blockage, which vessel?'); c.add(c.acts([X.talk, X.eyes, X.armR, X.leg], true));
      c.poll({ id: 'where2', prior: 'where', q: 'Daniel again: aphasia, gaze to the left, right face, arm and leg weak. If this is a blockage, which vessel?', o: WHERE, a: 2, whyb: 'Cortex and dense weakness.', why: 'Aphasia and gaze point to cortex. From the left pons, the eyes would turn right.', after: () => { c.fill(1, 'Left hemisphere, cortex and deep: M1.'); c.go('Block it and see', () => { brain(c); c.show('brain'); hold(c, false); clot(c, 0); c.next(); }); } });
    } },
  { k: 'onset', t: 'How a stroke starts', off: 1, q: 5, min: 3, pre: c => c.frame('onset', '../onset.html', { title: 'How it starts', base: 1000 }), notes: `Before you play: "Elena left him at 8:10 and found him at 8:20. How do you think it looked in between?"

Play the stroke first. Then ask which of the others they want. Two words matter: sudden, and loss. Sight, face and arm go in the same minute and stay gone.

Migraine aura adds something and spreads over minutes. A seizure adds movement first. Low glucose starts with sweating and confusion.

These are patterns, not proof. A stroke can start with a seizure, and a mimic can look exactly like a stroke. When in doubt, treat it as a stroke until shown otherwise.`,
    run(c) {
      this.pre(c); c.show('onset'); const set = k => async () => { await c.frames.onset.ready; const d = c.frames.onset.doc, b = [...d.querySelectorAll('.tabs4 button')][k]; b.click(); const p = d.querySelector('#oplay'); if (p.textContent !== 'Pause') p.click(); };
      c.page('How does a stroke start?', c.p('Watch what this person sees and what the body does. Is something lost, or is something added? How fast?'));
      const a = [{ t: 'Stroke', see: 'Lost, all at once, and it stays', run: set(0) }, { t: 'Migraine aura', see: 'Added, and it spreads over minutes', run: set(1) }, { t: 'Focal seizure', see: 'Movement first, weakness after', run: set(2) }, { t: 'Low glucose', see: 'Sweating and confusion first', run: set(3) }]; c.add(c.acts(a)); let k = 0;
      const nx = () => { a[k++].b.click(); if (k < 4) c.go(`Play: ${a[k].t}`, nx); else c.next(); }; c.go('Play: Stroke', nx);
    } },
  { k: 'breakfast', t: 'The man at breakfast', off: 1, q: 5, min: 2, notes: `A new patient with the same weak right side. His brother tells the story. Let them hear it and see the arm fall before they vote.

Vote alone first. Then "Talk, then vote again": 30 seconds with a neighbor and a second vote. The screen shows both.

Do not press "Give glucose" yet. It comes on the next part.`,
    run(c) {
      c.patient('hypo', 'whole'); const R = o => () => c.room()?.run(o); c.page('Another weak right side', c.p('59 years old. He uses insulin.'));
      c.add(c.acts([{ t: 'Ask his brother how it started', see: 'Sweaty and slow first, weak later', run: R({ ask: 'doc-saw', asks: 'What did you see happen?', then: [['hypo-w-saw', 'His brother', '“He was sweaty and slow at breakfast. Then he talked nonsense. The weakness came after that.”']] }) }, { t: 'Hold up the right arm', see: 'It sinks to the bed', run: R({ ask: 'doc-arm', asks: 'Hold your arm up, with the palm to the ceiling. Close your eyes.', do: ['arm', 'R'] }) }], true), el('h3', { text: 'The alert is called. Which result could change everything in the next minute?' }));
      c.poll({ id: 'mimic', q: 'Sweaty and confused at breakfast, then weak on the right. He uses insulin. Which result could change everything in the next minute?', o: ['Platelet count', 'Glucose', 'Cholesterol', 'ECG'], a: 1 });
    } },
  { k: 'glucose', t: 'Give him glucose', off: 1, q: 5, min: 2, notes: `His glucose is 34. Press "Give glucose" and let them watch the arm.

Half an hour later it is 104 and the arm stays up. That strongly supports low glucose as the cause. It does not prove it, because a TIA can also clear in half an hour. If he stayed weak with a normal glucose, stroke would lead again.

Then ask: "So what makes Daniel different?" Let them say it before you press: well at 8:10 and like this at 8:20, glucose 134, and signs that all fit one place. The last one is the next question.`,
    run(c) {
      c.patient('hypo', 'whole'); const n = el('div', { class: 'big warn', text: '34' }), s = c.p('mg/dL, on arrival'); c.page('His glucose is', n, s);
      c.go('Give glucose', async () => { const ok = c.live; c.go('Half an hour passes', () => { }); for (let g = 34; g <= 104; g += 2) { if (!ok()) return; n.textContent = g; s.textContent = `mg/dL, ${Math.round((g - 34) / 70 * 30)} minutes later`; await wait(.05); } n.className = 'big ok'; c.room()?.show('sweet', 'whole'); c.go('Test the arm again', async () => { c.room()?.run({ ask: 'doc-arm', asks: 'Hold your arm up, with the palm to the ceiling. Close your eyes.', do: ['arm', 'R'] }); c.go('What makes Daniel different?', () => { c.patient('daniel'); c.add(c.why('Daniel:', 'well at 8:10, like this at 8:20. His glucose is 134. His speech, face, arm and eyes all point to one place in the brain.')); c.next(); }); }); });
    } },

  { k: 'dx', t: 'What is it?', q: 5, min: 3, pre: () => preload('daniel', 'bleed'), notes: `They know where. Now what. Ask for a differential of a sudden left hemisphere syndrome before you open the vote: ischemic stroke, hemorrhage, hypoglycemia, seizure with Todd paresis, migraine aura, functional.

What the bedside has already answered: his glucose is 134, onset was sudden and without shaking that anyone saw. What it cannot answer is bleeding or blockage. Headache, vomiting, drowsiness and very high pressure make bleeding more likely, but none of them decides.

Then the scans. Scroll both. Acute blood is bright. A left putaminal hemorrhage could give him exactly these signs.

Then ask: "So is A normal?" At this stage a normal CT does not exclude an infarct. Point out what to look for: loss of the insular ribbon, a blurred lentiform nucleus, a dense MCA.

Both scans are real and come from other people.`,
    run(c) {
      c.patient('daniel'); c.page('Sudden, and glucose is 134', c.p('Give me a differential.')); c.poll({ id: 'dx', q: 'Sudden left hemisphere syndrome, glucose 134, no shaking seen. What can you not exclude at the bedside?', o: ['Hypoglycemia', 'Intracerebral hemorrhage', 'Bell palsy', 'A right hemisphere stroke'], a: 1, whyb: 'Bleeding or blockage?', why: 'No sign at the bedside separates them. That takes a scan.', after: () => c.go('Scan him', () => {
        const A = Scan('daniel', 12, 'A'), B = Scan('bleed', 5, 'B'); c.show('scan', el('div', { class: 'scans' }, A.box, B.box)); c.page('Which one could be Daniel?', c.p('Both people could have these signs. Scroll and describe what you see.')); c.go('Show the answer', () => { A.go(12); B.go(12); c.add(c.why('B is a hemorrhage. Daniel is A.', 'His CT excludes blood. It does not exclude an infarct, which can take hours to show.')); c.next(); });
      }) });
    } },
  { k: 'normal', t: 'A normal CT', off: 1, q: 5, min: 2, pre: () => preload('other', 'otherCta'), notes: `Another real patient: 81 years old, NIH Stroke Scale 16. Scroll the CT with the class and ask: "Is this reassuring?" Take a show of hands.

Then press "Look at the arteries". The same man has a blocked left middle cerebral artery. The circle marks where it stops.

CT darkens as water enters the tissue, and that takes time. Never call a normal CT reassuring in a patient with a new deficit. Ask for the arteries at the same time.`,
    run(c) {
      const A = Scan('other', 12, 'CT'); c.show('scan', el('div', { class: 'scans' }, A.box)); c.page('81 years old, severe stroke signs', c.p('Scroll through his CT. Is it reassuring?'));
      c.go('Look at the arteries', () => { const B = Scan('otherCta', 13, 'CT angiogram, same man'); A.box.after(B.box); B.mark(); c.add(c.why('His left middle cerebral artery is blocked.', 'CT finds blood. Early on it can miss the stroke. The CT angiogram shows the artery.')); c.next(); });
    } },

  { k: 'cta', t: 'Find the clot', q: 5, min: 2, pre: () => preload('danielCta'), notes: `Ask one student to come up, or to tell you where to click. They scroll and compare the two sides. A click on the right spot marks it.

The left M1 stops and the right one runs on. They predicted this from the exam. Say so.

Ask what the scan adds that the exam cannot: the exact site, the arch and neck on the way up, and how well the branches beyond the clot fill, which is a view of the collaterals.`,
    run(c) {
      const A = Scan('danielCta', 19, 'Daniel’s CT angiogram'), msg = c.p('', 'soft'); let n = 0; c.show('scan', el('div', { class: 'scans' }, A.box)); c.page('Find the blocked artery', c.p('Scroll, compare the two sides, and click where an artery stops.'), msg);
      const found = me => { A.aim(null); A.mark(); msg.textContent = ''; c.room()?.run({ then: [['ra-cta', 'Radiologist', 'The left middle cerebral artery stops in the M1 segment.']] }); c.fill(2, 'Ischemic stroke: left M1 occlusion, no hemorrhage.'); c.add(c.why(me ? 'Found.' : 'Here.', 'The left M1 stops. You put it there from the exam.')); c.next(); };
      A.aim(ok => { n++; if (ok) found(1); else msg.textContent = n > 2 ? 'Not there. Look near the middle of the brain, on the right of the picture.' : 'Not there. Does the same artery look different on the other side?'; }); c.go('Show it', () => found(0));
    } },
  { k: 'clock', t: 'When did it start?', off: 1, q: 5, min: 2, notes: `A quick one, and the most common mistake on call. She said good night at 11 pm. Her husband found her at 7 am with a weak left arm. It is 8 am.

Vote. Then drag the white line, or press the button, and watch the hours grow.

If someone saw it start, count from that moment. If nobody did, count from the last time the person was known to be well.

It does not mean that nothing can be done. Imaging can still find patients to treat late or after waking up with a stroke. So call the alert anyway.`,
    run(c) {
      const used = el('div', { class: 'used' }), hand = el('div', { class: 'hand' }), r = el('input', { type: 'range', min: 0, max: 9, step: .5, value: 8, 'aria-label': 'When the clock starts' }), draw = () => { const v = +r.value; hand.style.left = v / 9 * 100 + '%'; hand.className = v > 5 ? 'hand far' : 'hand'; used.style.width = (9 - v) / 9 * 100 + '%'; const h = 9 - v; used.textContent = h < 1 ? '' : `${h} hour${h === 1 ? '' : 's'}`; }; r.oninput = draw; draw();
      c.show('night', el('div', { class: 'night' }, el('div', { class: 'sky' }, el('i', { class: 'moon' }), used, hand, r), el('div', { class: 'marks' }, el('div', {}, b('11 pm'), 'Says good night'), el('div', {}, b('7 am'), 'Found weak'), el('div', {}, b('8 am'), 'Now')))); c.page('How long has it been?', c.p('Nobody saw it happen. For the standard 4.5-hour window, when does the clock start?'));
      c.poll({ id: 'clock', q: 'Well at 11 pm. Found weak at 7 am. It is now 8 am. How long has it been?', o: ['1 hour', '5 hours', '9 hours', 'Unknown, so it cannot be used'], a: 2, whyb: 'Last known well.', why: 'Count from 11 pm. Imaging can still find people to treat this late, so call anyway.', after: async () => { c.next(); const ok = c.live; for (let v = +r.value; v >= 0 && ok(); v -= .5) { r.value = v; draw(); await wait(.09); } } });
    } },
  { k: 'orders', t: 'Treat Daniel', off: 1, q: 5, min: 2, notes: `Daniel was last well at 8:10. It is about 9:25, so he is well inside the 4.5-hour window. No blood on the CT, a disabling deficit, no blood thinner.

Let the class give the orders. If they say "give the drug", press it. The pharmacist stops them: the pressure is over 185/110. Then bring it down and try again.

The thrombectomy team is called at the same time. One does not wait for the other, and nobody waits to see whether the drug works.

Students do not make these decisions. They make them possible by having the time, the pressure, the glucose and the blood thinner list ready.

Doses and full criteria are for residents.`,
    run(c) {
      c.patient('daniel', 'whole'); let bp = 0, drug = 0, team = 0; const n = el('div', { class: 'big warn', text: '198/112' }), R = o => c.room()?.run({ view: 'whole', ...o }); c.page('Your orders, please', c.p('75 minutes since he was last well. No blood on the CT. Blood pressure:'), n);
      const end = () => { if (!drug || !team) return; c.next(); };
      const press = async () => { if (bp) return; bp = 1; const ok = c.live; for (let k = 0; k <= 22; k++) { if (!ok()) return; n.textContent = `${198 - k}/${Math.round(112 - k * 14 / 22)}`; await wait(.07); } n.className = 'big ok'; await R({ then: [['nu-bpok', 'Nurse', 'It’s down to one seventy six over ninety eight.']] }); };
      const A = [{ t: 'Give the thrombolytic', run: async () => { if (bp < 1) { A[0].b.classList.add('bad'); await R({ then: [['ph-press', 'Pharmacist', 'Stop. The pressure is over one eighty five over one ten. I can’t release the drug yet.']] }); return 'no'; } A[0].b.classList.remove('bad'); drug = 1; end(); await R({ then: [['nu-given', 'Nurse', 'The drug is in. I’m starting the fifteen minute checks.']] }); }, see: 'Given, at 176/98' }, { t: 'Bring the pressure down', see: 'Below 185/110', run: press }, { t: 'Call the thrombectomy team', see: 'The room will be ready', run: async () => { team = 1; end(); await R({ then: [['iv-come', 'Neurointerventionalist', 'Good call. Bring him straight up. The room will be ready.']] }); } }, { t: 'Wait and see if he improves', run: async () => { A[3].b.classList.add('bad'); await R({ then: [[null, 'Nurse', 'He is no better, and the artery is still closed.']] }); return true; }, see: 'Only time is lost' }]; c.add(c.acts(A));
      c.go('Do the next right thing', () => (!bp ? A[1] : !drug ? A[0] : A[2]).b.click());
    } },

  { k: 'open', t: 'Save the penumbra', q: 5, min: 3, pre: c => { for (const n of [177, 178]) new Image().src = `${c.SIMS}one-patient/runs/${n}C.webp`; }, notes: `Connect it to the physiology: every treatment here has one aim, to restore flow before amber turns red.

Ask what could stop you from giving a thrombolytic. The answers they need: last known well over 4.5 hours in the standard window, hemorrhage, a recent anticoagulant, and pressure above 185/110. His was 198/112, so it had to come down first. Tenecteplase or alteplase.

Thrombectomy: for a large vessel occlusion, up to 24 hours in selected patients. HERMES pooled five trials: for every 2.6 people treated, one more had less disability. Do not wait to see whether the drug works.

The runs are real and come from another person. Watch the branches appear after the clot is out.

The next morning is one possible result. Many patients do worse, some better. Ask which signs are left and what that says about which tissue was lost.`,
    run(c) {
      const A = angio(c); c.show('angio', A.box); c.page('Restore the flow'); 
      c.reveal([{ t: 'Dissolve the clot', see: 'Thrombolysis within 4.5 hours, no blood on CT, pressure below 185/110' }, { t: 'Take the clot out', run: () => { c.show('angio'); A.open(); c.room()?.run({ then: [['iv-open', 'Neurointerventionalist', 'There’s the clot. Let’s take another run.']] }); }, see: 'Thrombectomy. For every 2.6 treated, one more has less disability' }, { t: 'See him the next morning', run: () => { c.patient('better'); const me = c.live; frames.then(async () => { await wait(.6); if (me()) c.room()?.run({ then: [['pt-day1-s', 'Daniel', '“I can talk … Slow … But … I can talk.”']] }); }); }, see: 'Slow speech, slight drift of the right arm. One possible result' }], () => c.next()); const frames = c.frames.room.ready;
    } },

  { k: 'why', t: 'Why did it happen?', q: 5, min: 3, notes: `The diagnosis is not finished without a cause, because prevention depends on it. Ask them which tests they want before you press.

Elena: his heart has fluttered a few times this year, and nobody checked it. His ECG on arrival showed sinus rhythm.
Arteries: a left carotid plaque that narrows it by 30%. TOAST asks for at least 50%.
Echo: large left atrium, normal pump function, no clot seen. That does not exclude one.
Monitor: at 03:12, 14 minutes of this. Ask a student to read it: irregular gaps, no P waves. Atrial fibrillation.

Then vote. If someone argues for "undetermined, because there are two causes", that is a good argument. The plaque is below the TOAST threshold, so it does not count as a second cause.

What changes: an oral anticoagulant instead of an antiplatelet for the long term. When to start depends on the size of the infarct and on bleeding.

If you have time, ask how the answer would change with a 70% stenosis on the left. And on the right.`,
    run(c) {
      c.patient('daniel', 'whole'); c.page('Why Daniel?', c.p('What would you ask, and what would you order?')); const card = (t, x) => c.show('quote', el('div', { class: 'card talk' }, el('p', { class: 'soft', text: t }), el('blockquote', { text: x })));
      c.reveal([{ t: 'Ask Elena about his heart', run: () => { c.patient('daniel', 'whole'); c.frames.room.ready.then(() => c.room()?.run({ then: [['wf-heart', 'Elena, his wife', '“He said his heart was fluttering, a few times this year. He never had it checked.”']] })); }, see: 'It has fluttered a few times this year' }, { t: 'Look at his arteries', run: () => card('CT angiogram, neck', 'A plaque in the left carotid artery narrows it by 30%.'), see: 'Less than the 50% that TOAST asks for' }, { t: 'Look at his heart', run: () => card('Echocardiogram', 'Large left atrium. Normal pump function. No clot seen.'), see: 'A large atrium goes with atrial fibrillation' }, { t: 'Record his rhythm', run: () => c.show('paper', el('div', { class: 'papers' }, paper('On arrival', 'sinus'), paper('At 03:12, for 14 minutes', 'af'))), see: 'Uneven gaps, no P waves: atrial fibrillation' }], () => c.go('Name the cause', () => {
        c.page('What caused his stroke?'); c.poll({ id: 'cause', q: 'Left M1 occlusion. Left carotid plaque of 30%, large left atrium, 14 minutes of atrial fibrillation. What is the cause?', o: ['Large artery atherosclerosis', 'Cardioembolism', 'Small vessel disease', 'Undetermined'], a: 1, whyb: 'Atrial fibrillation.', why: 'So he needs an anticoagulant for the long term, not an antiplatelet.', after: () => { c.fill(3, 'Cardioembolism from atrial fibrillation.'); c.next(); } });
      }), true);
    } },

  { k: 'final', t: 'A new patient', q: 6, min: 4, notes: `The whole method again, without help. They call the tests and you press them. Give them two minutes in pairs, then vote on the site.

Findings: slurred speech, unaware of his weakness, eyes to his right, left face and arm weak, and extinction on the left. Onset was seen, 40 minutes ago. The childhood seizure is there to distract them.

Then ask one student for four sentences in the same order as Daniel's: the syndrome, where, what, and why. Correct answers: right hemisphere syndrome with neglect and gaze to the right. Right MCA, probably M1. Ischemic stroke is likely, but hemorrhage is not excluded. The cause is unknown, so they should say how they would look for it.

The inferior division would give neglect without this much weakness.`,
    run(c) {
      [0, 1, 2, 3].forEach(n => c.clear(n)); c.patient('rmca', 'whole'); const R = o => () => c.room()?.run(o), T = c.timer(120); T.box.classList.add('low'); c.page('67 years old. “I am fine.”', el('div', { class: 'side' }, c.p('The syndrome, where, what, and why. In pairs.'), T.box));
      c.add(c.acts([{ t: 'Say hello', see: 'Slurred. Says he is fine', run: R({ ask: 'doc-hi', asks: 'Hello. Can you hear me?', then: [['rmca-hi', 'He says', '“Good morning. I am fine, really. I do not know why I am here.”']] }) }, { t: 'What happened?', see: 'The cup fell, and his face dropped', run: R({ ask: 'doc-saw', asks: 'What did you see happen?', then: [['rmca-w-saw', 'His brother', '“He was pouring coffee and the cup just fell. His face dropped at the same moment.”']] }) }, { t: 'Last known well?', see: '40 minutes ago', run: R({ ask: 'doc-wellh', asks: 'When was he last completely well?', then: [['rmca-w-wellh', 'His brother', '“When the cup fell. Forty minutes ago. He was fine until then.”']] }) }, { t: 'Other illness?', see: 'High pressure. One seizure as a child', run: R({ ask: 'doc-health', asks: 'Has he been ill before?', then: [['rmca-w-health', 'His brother', '“High blood pressure. And one seizure, when he was a small child.”']] }) }, { t: 'Look at the eyes', see: 'They rest to his right', run: R({ do: ['gaze'] }) }, { t: 'Left arm', see: 'Falls at once', run: R({ ask: 'doc-arm', asks: 'Hold your arm up, with the palm to the ceiling. Close your eyes.', do: ['arm', 'L'] }) }, { t: 'Touch both arms', see: 'Feels only the right', run: R({ ask: 'doc-touch', asks: 'Close your eyes. Which side am I touching?', do: ['touch', 'B'], then: [['rmca-touch', 'He says', '“Right.”']] }) }, { t: 'Pressure, glucose', see: '174/92, and 131', run: R({ view: 'whole', then: [[null, 'Nurse', 'Pressure is 174 over 92. Glucose is 131.']] }) }], true));
      const vote = () => { T.stop(); c.page('Where is it?'); c.poll({ id: 'final', q: 'Eyes to the right, left face and arm weak, neglects the left, unaware of it. Which vessel?', o: ['Right MCA, inferior division', 'Right lenticulostriate branch', 'Right posterior cerebral artery', 'Right MCA trunk (M1)'], a: 3, whyb: 'Neglect, gaze and dense weakness.', why: 'Cortex and motor fibers together, on the right.', after: () => { c.fill(0, 'Neglect, gaze to the right, left face and arm weak.'); c.fill(1, 'Right hemisphere: M1.'); c.go('What, and why?', () => { c.fill(2, 'Ischemic stroke until a CT shows blood.'); c.fill(3, 'Not known yet. Arteries, heart rhythm, echo.'); c.next(); }); } }); };
      c.go('Start two minutes', () => { T.start(); c.go('Vote', vote); });
    } },
  { k: 'call', t: 'Call your resident', off: 1, q: 6, min: 3, notes: `One volunteer gives the summary aloud. You are the resident on the phone. Start the minute.

Press each line when you hear it. Ask the class, not the volunteer, which lines they heard. Praise what was there before asking what was missing.

Then show one way to say it and read it aloud. It takes about 40 seconds. Point out what is not there: no stroke score, no list of normal findings, no treatment decision. It also says what is not known yet, the blood thinners, and that is good practice.`,
    run(c) {
      c.patient('rmca', 'whole'); const T = c.timer(60); c.page('You have one minute', T.box, c.acts(W.map(t => ({ t, see: 'Heard' })))); c.go('Start the minute', () => { T.start(); c.go('One way to say it', () => { T.stop(); c.show('card', el('div', { class: 'card' }, el('ol', {}, [[W[0], '“I have a 67-year-old man with sudden left-sided weakness. His brother saw it start 40 minutes ago, and he was well until then.”'], [W[1], '“Left face and arm are weak, his eyes rest to the right and he neglects the left. That fits the right hemisphere.”'], [W[2], '“I am worried about a stroke from a blocked right middle cerebral artery. Bleeding is still possible.”'], [W[3], '“The stroke alert is called. Pressure is 174/92 and glucose 131. He needs a CT and CT angiogram now. I am finding out about blood thinners.”']].map(([h, t]) => el('li', {}, b(h), t))))); c.next(); }); });
    } },

  { k: 'end', t: 'What to take away', q: 6, min: 1, notes: `Read them, or ask four students to say one each before you show them.

After class they can run Daniel's whole case themselves, from arrival to the clinic three months later. It takes about 25 minutes.

Questions until the end of the hour.`,
    run(c) {
      c.show('card', el('div', { class: 'card' }, el('ol', {}, [['Where', 'Cortical signs mean cortex. Crossed signs mean brainstem. Weakness alone is often deep.'], ['What', 'The exam cannot tell bleeding from blockage.'], ['How much', 'Collaterals and time decide what can still be saved.'], ['Why', 'The infarct says where to look. The cause decides the prevention.']].map(([h, t]) => el('li', {}, b(h), t))))); c.page('Where, what, how much, why', c.p('Daniel’s whole case is free to run yourself, from arrival to the clinic. About 25 minutes.'), el('h2', { text: 'neurountangled.com' }), c.p('“One stroke patient, start to finish”')); c.go('Back to the start', () => c.go_(0), c.alt('Open his case', () => window.open(c.SIMS + 'one-patient/', '_blank')));
    } }
];

start({ id: 'sudden-weakness', title: 'Sudden onset weakness', minutes: 45, questions: ['The case', 'Blood supply', 'Localize', 'Core, penumbra and cause', 'Back to Daniel', 'Your turn'], summary: W, scenes,
  sources: () => [el('h2', { text: 'Sources and credits' }), el('p', { text: 'For education only. All patients are invented. The scans are real and come from other people, shared without names in open research datasets. The times in Daniel’s first minutes are simplified.' }), el('ul', {}, ['Prabhakaran S, et al. 2026 AHA/ASA guideline for the early management of patients with acute ischemic stroke. Stroke 2026, and its correction. doi 10.1161/STR.0000000000000513', 'Ziai WC, et al. 2026 AHA/ASA guideline for spontaneous intracerebral hemorrhage. Stroke 2026. doi 10.1161/STR.0000000000000541', 'Goyal M, et al. HERMES. Lancet 2016;387:1723-1731. doi 10.1016/S0140-6736(16)00163-X', 'Jones TH, et al. Thresholds of focal cerebral ischemia in awake monkeys. J Neurosurg 1981;54:773-782. doi 10.3171/jns.1981.54.6.0773', 'Adams HP, et al. TOAST classification. Stroke 1993;24:35-41. doi 10.1161/01.str.24.1.35', 'Fisher CM. Lacunar strokes and infarcts: a review. Neurology 1982;32:871-876. doi 10.1212/wnl.32.8.871', 'Kleindorfer DO, et al. 2021 AHA/ASA guideline for the prevention of stroke. Stroke 2021;52:e364-e467. doi 10.1161/STR.0000000000000375', 'DWI MRI: OpenNeuro ds004889, CC0', 'CT and CT angiograms: ISLES’24, doi 10.5281/zenodo.17652035, CC BY-NC-SA 4.0. Converted to images, circles added', 'Hemorrhage CT: PHE-SICH-CT-IDS, CC BY 4.0. Converted to images', 'Angiograms: AmTICIS dataset, CC BY-NC-ND. Shown whole and unchanged', 'Territory map: Liu CF, et al. Sci Data 2023;10:74. © 2021 Johns Hopkins University, CC BY-SA 4.0. Adapted', 'Patients, voices and drawings: Neurountangled, CC BY 4.0. Face adapted from ICT FaceKit, MIT. Body from MakeHuman, CC0', 'Each simulator lists its own sources: Stroke or mimic?, One stroke patient, Vascular territories in 3D, Penumbra and collaterals, Find the stroke cause, Aphasia, Ischemic stroke CT reader'].map(t => el('li', { text: t })))] });
