/* "Lead a code stroke": 45 minutes for residents starting call. The class runs Ruth's code cold, learns what held it up, then runs the same code again and compares the two.
   Parts marked off are extras that a teacher can switch on in "Make it yours". */
import { start, el, wait } from 'lecture';
import { card, steps, say, sorter, gauge } from 'parts';
import { Scan, preload } from 'scan';
import { code, auto, chart, fit, GOALS, caseOf, CODE, TROUBLE } from 'code';
import { change } from 'code-delay';
const b = t => el('b', { text: t }), TNK = { drug: 'tnk', mg: 17.5, own: true }, low = s => s.bp[0] < 184 && s.bp[1] < 109, clear = s => !!s.reads.blood || s.at.ctrep != null; // somebody has read the CT

/* The orders that the large button suggests. The first list is a common way to do it: everything in turn. The second starts whatever can start */
const SLOW = [['lkw'], ['nihss'], ['meds'], ['labs'], ['ct'], ['cta'], ['wt'], ['nic', { goal: '175' }], ['lytic', TNK, low], ['angio'], ['go']];
const FAST = [['ct'], ['cta'], ['lkw'], ['meds'], ['wt'], ['prep'], ['nic', { goal: '175' }, clear], ['angio'], ['base'], ['nihss'], ['labs'], ['lytic', TNK, low], ['go', null, s => s.lytic && s.t > 19]];
const BLED = [['stop'], ['ct2'], ['fib'], ['nsgy'], ['nic', { goal: '175' }], ['cryo', null, s => s.ct2 != null], ['fib', null, s => s.at.cryo > s.at.event]];
const runs = {}; // the two runs of Ruth's code, for the comparison

/* ---------- which treatments are open, by hours since last well ---------- */
function doors() {
  const S = { h: 1, woke: false, lvo: true }, bar = (a, z) => el('i', { style: `left:${a / 24 * 100}%;width:${(z - a) / 24 * 100}%` });
  const row = (t, ...bars) => { const s = el('small'); return { s, bars, d: el('div', { class: 'door' }, b(t), el('div', { class: 'bar' }, bars, el('div', { class: 'at' })), s) }; };
  const A = row('Thrombolytic, standard window', bar(0, 4.5)), B = row('Thrombolytic, chosen by a scan', bar(4.5, 24)), C = row('Thrombectomy', bar(0, 6), bar(6, 24)), n = el('div', { class: 'big' }), r = el('input', { type: 'range', min: 0, max: 24, step: .5, value: 1, 'aria-label': 'Hours since last known well' });
  const pick = (k, L) => { const d = L.map(([t, v]) => { const x = el('button', { type: 'button', text: t, onclick: () => { S[k] = v; draw(); } }); x.v = v; return x; }); d.k = k; return d; }, P = [pick('woke', [['Awake', false], ['Woke with it', true]]), pick('lvo', [['Carotid or M1 blocked', true], ['No large artery', false]])];
  const open = (R, ok, text, i) => { R.d.className = `door ${ok ? 'open' : 'shut'}`; R.s.textContent = text; R.bars.forEach((x, k) => { x.className = ok && (i == null || i === k) ? 'here' : ''; }); };
  function draw() {
    const { h, woke, lvo } = S; n.textContent = `${h} ${h === 1 ? 'hour' : 'hours'} since last well`; for (const x of [A, B, C]) x.d.querySelector('.at').style.left = h / 24 * 100 + '%'; r.value = h; P.forEach(d => d.forEach(x => x.setAttribute('aria-pressed', x.v === S[d.k])));
    open(A, h <= 4.5, h <= 4.5 ? 'A plain CT without blood, and a deficit that disables.' : 'Closed at 4.5 hours.');
    open(B, h > 4.5 && !lvo, h <= 4.5 ? 'Not needed yet.' : lvo ? 'Thrombectomy is possible. Do not let another scan delay it.' : 'Perfusion has to show tissue to save. ' + (woke ? 'Within 4.5 hours of waking, MRI can show it too. ' : '') + (h <= 9 || woke && h <= 13 ? 'The guideline supports this.' : 'Trials support tenecteplase this late. The guideline does not go this far.'));
    open(C, lvo, !lvo ? 'No target.' : h <= 6 ? 'NIHSS 6 or more, ASPECTS 3 to 10, independent before.' : 'Still open to 24 hours, also with ASPECTS 3 to 5 in selected patients.', h <= 6 ? 0 : 1);
  }
  r.oninput = () => { S.h = +r.value; draw(); }; draw();
  return { box: el('div', { class: 'doors' }, n, el('div', { class: 'seg' }, ...P[0], ...P[1]), el('div', { class: 'rows' }, A.d, B.d, C.d), el('div', {}, r, el('div', { class: 'ax' }, [0, 4.5, 6, 9, 24].map(h => el('span', { text: h === 24 ? '24 hours' : h, style: `left:${h / 24 * 100}%` }))))), hide(v) { [A, B, C].forEach(x => { x.s.style.visibility = v ? 'hidden' : ''; if (v) { x.d.className = 'door'; x.bars.forEach(y => { y.className = ''; }); } }); if (!v) draw(); }, async set(o, live) { Object.assign(S, { woke: o.woke, lvo: o.lvo }); for (let k = 0; k <= 12 && live(); k++) { S.h = Math.round(o.h * k / 12 * 2) / 2; draw(); this.hide(true); await wait(.03); } } };
}
const PLAN = ['Thrombectomy only: pressure too high', 'Thrombolytic only, at her age', 'Thrombectomy if the drug fails', 'Lower the pressure, then the drug and thrombectomy at once'];
const W = ['Who and when', 'Scans', 'Treatment', 'What could go wrong'];

const scenes = [
  { k: 'start', t: 'Before the class', min: 0, notes: `Leave this up while people sit down.

For residents who start taking stroke call. They should already be able to examine a patient and localize a stroke. The student lecture "Sudden onset weakness" covers that.

The plan: the class runs one real code cold, and it will be slow. Then you teach what held it up. Then they run the same code again, and the screen puts both runs side by side.

You stay in charge. In the live code, the class calls the orders and you press them. The large button suggests an order when nobody speaks. Everywhere else it shows the answer or moves on.

Pen draws over anything, Board gives you a clean board, Ask puts up a question you think of on the spot. "Make it yours" adds your own slides, points and questions, and your hospital's numbers.

Start polls once. Without them, every vote works with raised hands.`,
    run(c) {
      c.patient('ruth'); c.page('Lead a code stroke', c.p('One patient, twice. The first time without help.'));
      const box = el('div'); c.add(box); const draw = () => box.replaceChildren(c.polls ? c.joinBox() : ''); draw();
      const foot = () => c.go('Begin', () => c.go_(1), !c.polls && c.alt('Start polls', async () => { try { await c.openPolls(); draw(); foot(); } catch { box.replaceChildren(c.p('The polls are not answering. Raised hands work too.', 'why')); } }), c.alt('Make it yours', c.mine)); foot();
    } },

  { k: 'alert', t: 'The pager goes off', q: 1, min: 2, notes: `Read the page aloud: "Woman, 84. Sudden left-sided weakness at lunch. Looks only to the right."

Ruth reached the hospital at 14:32. You reach her bedside six minutes later. Press the buttons as the class asks for things.

Ask one resident for the localization in one sentence. Right hemisphere, cortex and deep, so probably the right M1 or the top of the carotid.

Then the vote. Say: "Suppose the CT shows no blood and the right M1 is blocked. What is your plan?" The answer stays hidden, because the same question comes back near the end. Do not discuss it now.

Her NIH Stroke Scale is 20. Age 84, independent before (modified Rankin 1).`,
    run(c) {
      c.patient('ruth', 'whole'); const R = o => () => c.room()?.run(o); c.page('Woman, 84. Sudden left-sided weakness at lunch', c.p('Ruth has been here for 6 minutes. You have just reached her.'));
      c.add(c.acts([{ t: 'Hear the handoff', see: 'Glucose 128. Pressure 206/112. She has an IV', run: R({ view: 'whole', then: [[null, 'Nurse', 'She collapsed at lunch in front of her daughter, who is here. Glucose is 128, pressure 206 over 112. She has an IV.']] }) }, { t: 'Look at her eyes', see: 'Held to the right', run: R({ do: ['gaze'] }) }, { t: 'Hold up the left arm', see: 'It falls at once', run: R({ asks: 'Hold your arm up. Do not let it drop.', do: ['arm', 'L'] }) }, { t: 'Whose hand is this?', see: 'She does not know it is hers', run: R({ asks: 'Whose hand is this?', do: ['whose', 'L'], then: [[null, 'Ruth', '“Yours, dear.”']] }) }], true));
      c.go('What is your plan?', () => { c.page('No blood. Right M1 blocked', c.p('Pressure 206/112, one hour from the start. Your plan?')); c.poll({ id: 'plan', q: 'Ruth, 84. No blood on CT, right M1 blocked, pressure 206/112, one hour from onset. Your plan?', o: PLAN, a: 3, hold: 1 }); });
    } },

  { k: 'first', t: 'Run it, without help', q: 1, min: 4, pre: () => preload('code-eCt', 'code-eCta'), notes: `The class leads and you press. Pick one resident as the leader. The others may shout.

One minute in the code takes three seconds. The clock waits while they read a scan, choose a dose or answer the team. The nurse, the scanner and the phone can all work at once, but do not say so. That is what they should discover.

The colored bars show who is working. Empty space is waiting.

If an order is unsafe, the nurse or the pharmacist stops it. Let the class decide whether to hold or go ahead.

Stop after about four minutes, wherever they are, with "End". The run is kept for later.

If nobody speaks, the large button suggests one order at a time. That is a common way to do it, and it is slow.

At the end ask only one question: "Where did the minutes go?" Write their answers on the board.`,
    run(c) {
      c.page('You lead');
      code(c, { id: 'pressure', orders: CODE, script: SLOW, slow: true, end(run) { runs.first = run; const gave = run.marks.lytic != null, idle = c.p('Every empty stretch is somebody waiting.'); c.page('Where did the minutes go?', idle); c.add(c.why(gave ? `The drug went in ${Math.round(run.marks.lytic)} minutes after she arrived.` : 'She has not had the drug yet.', gave && run.marks.lytic <= 30 ? 'That is already fast. Which of these minutes could still go?' : 'Keep this run. She gets a second chance.')); c.next(); } });
    } },

  { k: 'doors', t: 'What is still open?', q: 2, min: 3, notes: `"Before we run it again: which treatments are open, and until when?" Move the white line yourself, or use the four patients. For each one ask what is open before you show it.

Two clocks. If somebody saw the start, count from then. If not, count from last known well, not from when the patient was found.

Ruth: one hour. Both doors are open.
Found at her desk: last heard from five hours ago. Too late for the standard window. Carotid blocked, so thrombectomy.
Woke at 6:50, good night at 23:15: more than eight hours. Thrombectomy, even with ASPECTS 5.
Woke with jumbled words, only a small branch blocked: no target for thrombectomy. MRI (DWI-FLAIR mismatch) within 4.5 hours of waking, or perfusion that shows tissue to save, can still open a thrombolytic.

Since the August 2026 correction, the perfusion route after waking or at 4.5 to 9 hours is only for people who cannot have thrombectomy.

From 4.5 to 24 hours, the tissue decides and not the clock. The guideline supports perfusion up to 9 hours, or within 9 hours of the middle of sleep, and DWI-FLAIR within 4.5 hours of waking. OPTION (2026) gave tenecteplase at 4.5 to 24 hours to people with NIHSS 6 to 25, or 4 to 5 with a disabling deficit, no large artery blocked and tissue to save on perfusion. An excellent outcome (mRS 0 or 1): 43.6% against 34.2%. Symptomatic hemorrhage: 2.8% against 0%. This goes further than the guideline, which makes no recommendation past 9 hours without a blocked large artery. Ask what your own center does.`,
    run(c) {
      const D = doors(); c.show('doors', D.box); D.hide(true); c.page('Which treatments can this patient still have?'); const T = (t, o, see) => ({ t, see, run: () => D.set(o, c.live), show: () => D.hide(false) });
      c.reveal([T('Ruth: her daughter saw it start', { h: 1, woke: false, lvo: true }, 'Both, and at the same time'), T('Found at her desk. She took a call 5 hours ago', { h: 5, woke: false, lvo: true }, 'Thrombectomy. The carotid is blocked'), T('Woke unable to speak. Good night was 8.5 hours ago', { h: 8.5, woke: true, lvo: true }, 'Thrombectomy, even with ASPECTS 5'), T('Woke with jumbled words, small branch blocked', { h: 8, woke: true, lvo: false }, 'A thrombolytic, if MRI or perfusion shows tissue to save')], () => c.next());
    } },

  { k: 'same', t: 'Two people, one score', q: 2, min: 3, notes: `Two men of 83. Both have an NIH Stroke Scale of 2. Both are inside the window, with nothing against treatment and no blocked artery.

Let the class examine both, then ask what each cannot do today. Then vote.

The first has a crooked smile and a tingling hand. He writes, buttons his shirt and plays the piano. Not disabling: aspirin and clopidogrel, started within 24 hours, for 21 days. That holds for a minor stroke (NIHSS 3 or less) that did not come from the heart, without a thrombolytic and without a high risk of bleeding. At NIHSS 4 or 5 many experts do the same. The guideline supports that only when the likely cause is atherosclerosis. Practice varies on how late to start. The 24 hours comes from the guideline, for NIHSS 3 or less. INSPIRES went up to 72 hours, but only when the likely cause was atherosclerosis. Many experts use 72 hours for other causes too, so accept both answers. In PRISMS, alteplase was no better than aspirin in people like him and caused more bleeding.

The second cannot take a step. Disabling: treat him.

The question to teach: "What can you no longer do?" Ask about walking, eating, washing, dressing, using the toilet, and work. Severe aphasia, a lost half of vision, or a hand that cannot work also disable, with a low total score.

A low score does not exclude a blocked large artery either. Get the CT angiogram.`,
    run(c) {
      c.patient('smile'); const R = (who, view, o) => () => { c.patient(who, view); say(c, o); }; c.page('NIHSS 2, and NIHSS 2', c.p('Two men, 83. No blood, no blocked artery.'));
      c.add(c.acts([{ t: 'The first: “Show your teeth”', see: 'Slight droop. His right hand tingles', run: R('smile', 'face', { asks: 'Show me your teeth.', do: ['teeth'] }) }, { t: 'What can he not do today?', see: 'Nothing. He could play the piano', run: R('smile', 'face', { asks: 'What can you not do today?', then: [[null, 'He says', '“Nothing, really. I could play the piano now.”']] }) }, { t: 'The second: “Lift your right leg”', see: 'It sinks to the bed', run: R('walk', 'whole', { asks: 'Hold your leg up. Do not let it drop.', do: ['leg', 'R'] }) }, { t: 'What can he not do today?', see: 'He cannot take a step', run: R('walk', 'whole', { asks: 'What can you not do today?', then: [[null, 'He says', '“I live on the third floor. I cannot take one step.”']] }) }], true));
      c.poll({ id: 'same', q: 'Two men, both NIHSS 2. One has a crooked smile and a tingling hand. One cannot walk. Who gets a thrombolytic?', o: ['Both', 'The one with the crooked smile', 'The one who cannot walk', 'Neither: the scores are too low'], a: 2, whyb: 'Function, not the number.', why: 'He cannot walk, so he is disabled. The other man gets aspirin and clopidogrel, if the clot did not come from his heart.' });
    } },

  { k: 'stops', t: 'What stops the drug?', q: 2, min: 3, notes: `For each card the class calls one word: stop, fix, or go. Then show it. Ask why each time.

Pressure 206/112: fix. It has to be below 185/110 first. Have the drug at the bedside, and start it when the CT shows no blood. Before the CT nobody knows whether this is a bleed, and in INTERACT4 lowering the systolic to 130 to 140 in the ambulance harmed people with ischemia. Do not wait for the written report.
Glucose 41: fix. Give dextrose, check again, examine again. If a disabling deficit stays, treat it as a stroke.
Apixaban at 6 this morning: stop. Within 48 hours it is a relative contraindication in the 2026 guideline, because the safety is not known. A normal INR does not clear it. It does not stop thrombectomy.
Warfarin with INR 2.9: stop. The limit is 1.7.
Daily aspirin: go on.
Platelets not back: go on, unless there is a reason to expect a low count. If alteplase is running and they come back under 100,000, stop it.
Thrombectomy planned: go on. It is no reason to skip the drug.

The full list, with the guideline's groups and where the US labels differ, is in the simulator "Thrombolysis: benefits, risks and checklist".`,
    run(c) {
      const S = sorter(['Stop', 'Fix it first', 'Go on'], 'Everything else fits. Does this stop the drug?'); c.show('sort', S.box); c.page('Stop, fix, or go?'); const T = (t, n, see) => ({ t, see, run: () => S.ask(t), show: () => S.put(t, n) });
      c.reveal([T('Pressure 206/112', 1, 'Below 185/110 first'), T('Glucose 41', 1, 'Dextrose, check, examine again'), T('Apixaban this morning', 0, 'A normal INR does not clear it'), T('Takes aspirin every day', 2, 'No reason to hold'), T('Platelets pending', 2, 'Do not wait without a reason'), T('Warfarin, INR 2.9', 0, 'The limit is 1.7'), T('Thrombectomy planned', 2, 'Give it anyway')], () => c.next(), true);
    } },

  { k: 'aspects', t: 'Score the CT', q: 3, min: 4, pre: () => preload('reader-p', 'reader-m', 'code-fCta', 'code-cCta', 'code-jCta'), notes: `First the map, on a normal CT. Point at each region and let the class name it before you turn the names on.

Lower level: caudate, lentiform, internal capsule, insula, M1, M2, M3. Upper level, above the head of the caudate: M4, M5, M6. Start at 10 and take one away for each region that is newly dark or has lost the border between gray and white.

A word of warning: the ASPECTS regions M1 and M2 are pieces of cortex. They are not the M1 and M2 segments of the artery.

Then the real one. Woman, 68, NIHSS 21. Scroll slowly, compare the sides, and ask for a number from everyone before the vote. The image has a narrow window already.

Her score is 4: caudate, lentiform, internal capsule, insula, M2 and M5 on the left. If the class is one or two off, that is normal between readers. What matters is the group, because the trials and the guideline use groups.

What it changes: at 3 to 5, thrombectomy is still recommended for selected patients. A wide area that is clearly dark is a different sign. It argues against a thrombolytic.`,
    run(c) {
      const A = Scan('reader-p', 11, 'A normal CT'); c.show('scan', el('div', { class: 'scans' }, A.box)); c.page('Ten regions, two levels'); const all = ['C', 'L', 'IC', 'I', 'M1', 'M2', 'M3', 'M4', 'M5', 'M6'];
      c.reveal([{ t: 'At the basal ganglia', run: () => { A.regions(null); A.go(11); }, show: () => A.regions(all), see: 'Caudate, lentiform, capsule, insula, M1 to M3' }, { t: 'Above the caudate', run: () => { A.regions(null); A.go(16); }, show: () => A.regions(all), see: 'M4, M5, M6' }], () => c.go('Now score this one', () => {
        const B = Scan('reader-m', 12, 'Woman, 68. NIHSS 21'); c.show('scan', el('div', { class: 'scans' }, B.box)); c.page('What is her ASPECTS?', c.p('Scroll, and compare the two sides.'));
        c.poll({ id: 'aspects', q: 'ASPECTS on this CT?', o: ['9 or 10', '6 to 8', '3 to 5', '0 to 2'], a: 2, whyb: 'ASPECTS 4.', why: 'Caudate, lentiform, capsule, insula, M2 and M5 on the left. Low, but not too low for thrombectomy in selected patients.', after: () => { const U = Scan('reader-m', 16, 'Upper level'), L = Scan('reader-m', 12, 'Lower level'); L.regions(['C', 'L', 'IC', 'I', 'M2'], 'L'); U.regions(['M5'], 'L'); c.show('scan', el('div', { class: 'scans' }, L.box, U.box)); c.next(); } });
      }));
    } },

  { k: 'targets', t: 'Is this artery worth opening?', q: 3, min: 3, pre: () => preload('code-eCta'), notes: `Three real CT angiograms. For each one the class finds the block, then says go or no go. Scroll for them, or let a resident come up.

1. Man, 59, woke with it, ASPECTS 5, NIHSS 21. The left carotid stops at its end. Go. Carotid or M1, 6 to 24 hours, ASPECTS 3 to 5, under 80, independent before, no large mass effect: Class 1 since 2026. In SELECT2, the shift across the whole disability scale favored thrombectomy. Independence, a secondary outcome, was 20% against 7%. Many remain seriously disabled, so tell the family.
2. Man, 81, cannot find words. The smaller of two M2 branches stops. No go for thrombectomy: ESCAPE-MeVO and DISTAL found no gain in function. He was given a thrombolytic, because aphasia disables. A dominant M2 near its origin is a different question: within 6 hours, with NIHSS 6 or more and ASPECTS 6 or more, thrombectomy is reasonable (Class 2a). From 6 to 24 hours the guideline says nothing about this branch, and many experts offer it when imaging shows tissue to save.
3. Man, 72, dizzy, then sleepy, NIHSS 14. His CT looked normal. The tip of the basilar is blocked. Go, up to 24 hours. The strongest advice is for NIHSS 10 or more, independent before, and no large infarct yet (PC-ASPECTS 6 or more).

Say how you call it: "Right M1, one hour, ASPECTS 6, independent before." Four facts are enough for the first call. Call as soon as you see it, and earlier when the deficit is severe.`,
    run(c) {
      let A; const S = (k, z, who) => () => { A = Scan(k, z, who); c.show('scan', el('div', { class: 'scans' }, A.box)); }, show = () => A.mark(); c.page('Go, or no go?', c.p('Find the block first. The circle shows it afterward.'));
      c.reveal([{ t: 'Man, 59, independent. 8.5 hours, NIHSS 21, ASPECTS 5', run: S('code-fCta', 24, 'CT angiogram'), show, see: 'Go. Left carotid, at its end. No mass effect' }, { t: 'Man, 81, independent. 1 hour, NIHSS 6: no words', run: S('code-cCta', 16, 'CT angiogram'), show, see: 'No go: the smaller M2 branch. He got a thrombolytic' }, { t: 'Man, 72, independent. 3 hours, NIHSS 14, hard to wake', run: S('code-jCta', 14, 'CT angiogram'), show, see: 'Go. The tip of the basilar artery' }], () => c.next());
    } },

  { k: 'dose', t: 'Pressure and dose', q: 4, min: 3, notes: `One number for each situation. Ask the class for the limit before you show it.

Before a thrombolytic: below 185/110. Labetalol, nicardipine or clevidipine.
After it: below 180/105 for 24 hours. Check every 15 minutes for 2 hours, every 30 minutes for 6 hours, then hourly.
Neither treatment: usually left alone below 220/120. The penumbra lives on pressure.
After the artery is opened: at or below 180/105. Do not push the systolic below 140 with drugs. That did harm in trials. It is not a floor to defend: 135 on its own needs no pressor.

If asked about a hemorrhage: 130 to 140. That is another course.

Then the dose. Ruth weighs 62 kg. The wrong answer to talk about is tenecteplase 56 mg. That is the alteplase dose (0.9 mg/kg) with the wrong name on it, more than three times too much. Say the drug, the dose and the weight aloud, and let the pharmacist repeat them.

Tenecteplase, one bolus, from the weight-band table of the guideline and the US label: under 60 kg 15 mg, 60 to under 70 kg 17.5 mg, 70 to under 80 kg 20 mg, 80 to under 90 kg 22.5 mg, 90 kg or more 25 mg. Some hospitals give exactly 0.25 mg/kg, which is 15.5 mg for Ruth. Say which one yours uses.
Alteplase 0.9 mg/kg, at most 90 mg, one tenth as a bolus and the rest over an hour.
A measured weight, not a guess.`,
    run(c) {
      const G = gauge('Ruth, now', '206/112'); c.show('gauge', G.box); c.page('How low, and when?'); const T = (t, lo, hi, text, see) => ({ t, see, run: () => G.clear(), show: () => G.limit(lo, hi, text) });
      c.reveal([T('Before a thrombolytic', 100, 185, 'Below 185/110', 'Below 185/110'), T('For 24 hours after it', 100, 180, 'Below 180/105', 'Below 180/105'), T('No thrombolytic and no thrombectomy', 100, 220, 'Leave it, below 220/120', 'Usually leave it, below 220/120'), T('After the artery is opened', 100, 180, 'At or below 180/105', 'At or below 180/105. Do not push it under 140')], () => c.go('Order the drug', () => {
        c.show('quote', card('Ruth, on the bed scale', '62 kg', 'The pressure is now 176/96.')); c.page('Say the order aloud'); c.poll({ id: 'dose', q: 'Ruth weighs 62 kg. Which order is right?', o: ['Tenecteplase 56 mg', 'Alteplase 17.5 mg', 'Tenecteplase 17.5 mg', 'Tenecteplase 25 mg, for everyone'], a: 2, whyb: '60 to under 70 kg: 17.5 mg.', why: 'One bolus. By exact weight it is 15.5 mg, if your hospital doses that way. 56 mg is the alteplase dose.' });
      }));
    } },

  { k: 'turn', t: '30 minutes after the dose', q: 4, min: 4, notes: `This is the man with the small M2 branch. He got alteplase for severe aphasia, which was right. Half an hour later he has a headache and vomits. The clock runs. Let the class give the orders.

What counts, roughly in this order and mostly at the same time:
Stop the alteplase. It runs for an hour. Tenecteplase is one bolus and cannot be taken back.
CT now.
Fibrinogen, blood count, INR, aPTT, type and cross. Do not wait for the results.
Call neurosurgery, and hematology if you have it.
Cryoprecipitate 10 units, once the CT shows blood. Aim for a fibrinogen of 150 or more and measure it again afterward.
Tranexamic acid 1 g can be added, above all when cryoprecipitate is slow to come. The evidence for both is limited.
Pressure: the best target is not known here, and an artery may still be blocked. Choose it for the patient.

PCC and vitamin K reverse warfarin, not a thrombolytic. The pharmacist will say so if they order it.

The last button puts every step on the screen.

Ask: "What would make you scan somebody after a thrombolytic?" New headache, vomiting, a jump in pressure, or a worse exam. The scan comes before any other explanation.

The hemorrhage is not shown as an image, because it did not happen to the person whose scans you saw.`,
    run(c) {
      const A = auto('branch', [['ct'], ['cta'], ['lkw'], ['meds'], ['wt'], ['prep'], ['lytic', { drug: 'alt', mg: 70, own: true }], ['nihss'], ['icu', null, s => s.lytic]], { until: s => !!s.event }); c.page('“My head.” Then he vomits', c.p('Man, 81. Alteplase for sudden aphasia, half an hour ago.'));
      const t0 = A.s.t; code(c, { id: 'branch', from: { s: A.s, starts: A.starts, t0 }, orders: TROUBLE, script: BLED, reads: [], goals: [], pace: 2.5, end(run) { const s = run.s, m = k => s.at[k] > t0 ? Math.round(s.at[k] - t0) : null, ct = s.ct2 > t0 ? Math.round(s.ct2 - t0) : null; c.page('Bleeding, until a CT says otherwise'); c.add(c.why(`${m('stop') != null ? `Alteplase off after ${m('stop')} min.` : 'The alteplase was never stopped.'} ${ct != null ? `CT after ${ct} min.` : 'No CT.'} ${m('cryo') != null ? `Cryoprecipitate in after ${m('cryo')} min.` : 'No cryoprecipitate.'}`, 'Stop the drug, scan, draw blood and call for help together.')); c.go('Show every step', () => { c.show('card', steps([['At once', 'Stop alteplase. Head CT. Protect the airway.'], ['Blood', 'Fibrinogen, blood count, INR, aPTT, type and cross. Do not wait for them.'], ['Call', 'Neurosurgery, intensive care, the blood bank.'], ['Blood on the CT', 'Cryoprecipitate 10 units. Tranexamic acid 1 g can be added, above all if it is slow to come.'], ['Then', 'Fibrinogen again, 150 or more. A pressure goal for this patient. Examine and scan again.']])); c.next(); }); } });
    } },
  { k: 'tongue', t: 'Her tongue is swelling', off: 1, q: 4, min: 2, notes: `Woman, 52, who takes lisinopril. Twenty minutes after the dose her tongue and lower lip are thick on the left, and her voice is muffled.

Vote on the first call. The airway comes first: somebody who can place a tube has to be there. Stop alteplase if it is running, and stop the ACE inhibitor.

Then methylprednisolone 125 mg, diphenhydramine 50 mg and famotidine 20 mg IV. If it grows, epinephrine 0.3 mg into the muscle. The August 2026 correction changed that from under the skin. The evidence for these drugs is weak, because this swelling comes more from bradykinin than from histamine. Icatibant or C1 inhibitor are further options.

Swelling of the floor of the mouth, palate or throat that spreads within 30 minutes carries the highest risk.`,
    run(c) {
      c.show('quote', card('Woman, 52. Takes lisinopril. 20 minutes after the thrombolytic', '“My tongue feels fat.”', 'The left half of the tongue and the lower lip are thick. Her voice is muffled. Saturation 95%.')); c.page('What do you do first?');
      c.poll({ id: 'tongue', q: 'Tongue and lip swelling 20 minutes after a thrombolytic. She takes lisinopril. What comes first?', o: ['Repeat the head CT', 'Get somebody who can secure the airway', 'Give diphenhydramine and watch', 'Give cryoprecipitate'], a: 1, whyb: 'Airway first.', why: 'Then stop alteplase if it is running, and give the drugs for swelling. If it grows, epinephrine 0.3 mg IM.' });
    } },
  { k: 'family', t: 'Tell her daughter', off: 1, q: 4, min: 3, pre: c => c.frame('talk', c.SIMS + 'thrombolysis/?open=early', { title: 'Benefit and risk for 100 people', base: 1120, css: '#neurountangled-bar,#neurountangled-strip,header,footer,.lead,.must{display:none!important}main{padding-top:10px!important}' }), notes: `One resident explains the thrombolytic to Ruth's daughter, who is played by a colleague. One minute. The class listens for four things: what the drug does, the chance that it helps, the chance of serious bleeding, and that waiting makes it work less well.

Use the picture of 100 people. Choose the time that fits Ruth, between 90 minutes and 3 hours at the latest.

The numbers are averages from trials of alteplase, most of them from before thrombectomy. They do not predict what will happen to one person.

If the family cannot be reached and the deficit disables, treatment does not have to wait for them. Follow your hospital's policy on emergency consent.`,
    run(c) { this.pre(c); c.show('talk'); const T = c.timer(60); T.box.classList.add('low'); c.page('“Is it dangerous?”', c.p('Her daughter wants to know what the drug does. You have one minute.'), T.box); c.go('Start the minute', () => { T.start(); c.go('What did you hear?', () => { T.stop(); c.add(c.acts(['What it does', 'How often it helps', 'How often it causes serious bleeding', 'Why now'].map(t => ({ t, see: 'Heard' })), true)); c.next(); }); }); } },

  { k: 'again', t: 'Back to Ruth: your plan', q: 5, min: 2, notes: `The same question as at the start. With phones, both votes stand side by side.

Go through the wrong answers.
Pressure too high: it can be lowered in minutes. It delays the drug. It does not forbid it.
Too old: the main recommendation has no upper age limit in the first six hours when ASPECTS is 3 to 10 and she was independent before.
Wait and see after the drug: no. A thrombolytic often fails to open an M1. Nobody waits for it.

Then ask: "What did we do one after another in the first run that can happen at the same time?" Write the answers on the board, and let the class use them as its plan for the next part.`,
    run(c) {
      c.patient('ruth', 'whole'); c.page('Your plan now?', c.p('No blood, right M1 blocked. ' + 'Pressure 206/112, one hour from the start. Your plan?')); c.poll({ id: 'plan2', prior: 'plan', q: 'Ruth again: no blood on CT, right M1 blocked, pressure 206/112, one hour from onset. Your plan?', o: PLAN, a: 3, whyb: 'All of it, at once.', why: 'Pressure comes down in minutes. Age does not exclude her. Nobody waits for the drug to work.', after: () => { c.fill(0, '84, independent. Last well 13:35. NIHSS 20, right hemisphere.'); c.next(); } });
    } },

  { k: 'second', t: 'Run it again', q: 5, min: 5, pre: () => preload('code-eCt', 'code-eCta'), notes: `The same patient, the same clock. Pick a new leader and give them 20 seconds to assign roles first.

This time stop and teach at the scans. The clock waits.
CT: no blood. Right insula, lentiform nucleus, M1 and M2 are dark, so ASPECTS is 6.
CT angiogram: the right M1 stops in the middle.

What fast looks like: CT ordered in the first minute, with the angiogram in the same trip. History and weight on the way. Pharmacy gets the thrombolytic ready during the CT, and the pressure drug hangs at the scanner. It starts the moment the CT shows no blood. The thrombectomy team is called on suspicion, because it needs 25 minutes to come in.

If they order everything at once and forget to ask about blood thinners, the pharmacist will stop them. Good.

If nobody speaks, the large button suggests everything that can start now.

Task times in this simulation are typical values, and every hospital is different.`,
    run(c) {
      c.page('Who does what?');
      code(c, { id: 'pressure', orders: CODE, script: FAST, reads: ['blood', 'asp', 'occ'], deep: true, end(run) { runs.second = run; const m = run.marks; c.fill(1, 'No blood. ASPECTS 6. Right M1 blocked.'); if (m.lytic != null) c.fill(2, `Thrombolytic at ${Math.round(m.lytic)} min.${m.punct != null ? ` Puncture at ${Math.round(m.punct)} min.` : ' Thrombectomy next.'}`); c.page('Is she on her way?'); c.add(c.why(m.punct != null ? `Groin puncture ${Math.round(m.punct)} minutes after arrival.` : 'The clock is stopped.', 'Next for her: checks every 15 minutes, nothing by mouth before a swallow screen, and a CT at 24 hours before any aspirin.')); c.next(); } });
    } },

  { k: 'compare', t: 'What did you gain?', q: 5, min: 2, notes: `Both runs on the same scale. Ask the class to name the one change that saved the most. Usually it is overlap: the first run is a staircase, the second a stack.

The estimate comes from HERMES. In 390 people whose artery was reopened, each hour of delay went with 5.2 fewer of 100 who were independent at 90 days (95% confidence interval 2.1 to 8.3). It is an average and says nothing certain about Ruth. Nobody was assigned to be treated late.

From arrival, the guideline asks for CT within 25 minutes. The national goals (Target: Stroke): thrombolytic within 60 minutes in 85% of patients, 45 in 75% and 30 in half, and the first device pass within 90 minutes in at least half of those who arrive directly. The puncture on this screen has to come a little earlier than that.

If a run was stopped early or a teacher jumped here, the screen uses an example run and says so.

Ask: "What is the longest gap in your own hospital?" That answer is the best thing to take home.`,
    run(c) {
      const own = [!!runs.first, !!runs.second], A = runs.first || auto('pressure', SLOW, { slow: true }).run, B = runs.second || auto('pressure', FAST).run, M = Math.max(90, ...[A, B].map(r => Math.ceil(r.now / 15) * 15)), sec = (t, r, mine) => el('section', {}, el('div', { class: 'head' }, el('h2', { text: t + (mine ? '' : ' (example)') }), GOALS.map(([k, t, g]) => { const v = r.marks[k]; return el('span', { class: v == null ? '' : v <= g ? 'ok' : 'late', text: k === 'ct' ? 'CT' : k === 'punct' ? 'Puncture' : t }, el('b', { text: v == null ? '–' : `${Math.round(v)} min` })); })), chart({ ...r, now: null }, M, .8));
      c.show('runs', el('div', { class: 'runs' }, sec('First run', A, own[0]), sec('Second run', B, own[1]))); const box = document.querySelector('.runs'); for (const s of box.children) fit(s.querySelector('.lanes'), (box.clientHeight - 45) / 2 - s.children[0].offsetHeight); c.page('What made the difference?'); const m = k => A.marks[k] != null && B.marks[k] != null ? Math.round(A.marks[k] - B.marks[k]) : null, d = m('lytic'), p = m('punct'), T = v => v > 0 ? `${v} minutes sooner` : v < 0 ? `${-v} minutes later` : 'At the same time';
      c.reveal([{ t: 'The thrombolytic', see: d == null ? 'Not given in both runs' : T(d) }, { t: 'The groin puncture', see: p == null ? 'Not reached in both runs' : T(p) }, { t: 'For 100 people like Ruth', see: p == null || p < 1 ? 'No estimate for these two runs' : (() => { const [n, lo, hi] = change('evt', 0, p), q = x => x < .5 ? 'fewer than 1' : `about ${Math.round(x)}`; return `${q(n)} more independent after 3 months (could be ${Math.max(0, Math.round(lo))} to ${Math.round(hi)})`; })() }], () => c.next());
    } },

  { k: 'defend', t: 'Present your plan', q: 6, min: 4, notes: `One resident presents Ruth's plan to you in one minute. You are the supervising physician on the phone. Start the minute.

Press each line when you hear it. Ask the class, not the presenter, what they heard. Then read the example.

Then push back with the three questions. Let the presenter answer first and the class help.

1. "Why not skip the drug, if she goes to thrombectomy anyway?" She is eligible and inside the window, and the guideline advises not to skip it. It can start within minutes, and thrombectomy takes longer and sometimes fails.
2. "Where is the perfusion scan?" Within six hours, the CT and the CT angiogram are enough to choose her. Another scan costs minutes.
3. "The suite is ready, but her pressure is 200. Do you wait?" Go, and keep treating it. The drug waits for 185/110. Before thrombectomy that is a reasonable target, not a condition.

A plan is a sentence with a decision in it. "I would like to" is better than "should we maybe".`,
    run(c) {
      c.patient('ruth', 'whole'); const T = c.timer(60); T.box.classList.add('low'); c.page('You have one minute', T.box); const H = ['Who she is, and when', 'What she cannot do', 'What the scans show', 'What you gave, and when', 'What you want now']; c.add(c.acts(H.map(t => ({ t, see: 'Heard' }))));
      c.go('Start the minute', () => { T.start(); c.go('One way to say it', () => { T.stop(); c.show('card', steps([[H[0], '“Ruth is 84 and independent. Her daughter saw it start at 13:35.”'], [H[1], '“NIH Stroke Scale 20. Left side paralyzed, eyes to the right, neglect.”'], [H[2], '“No blood, ASPECTS 6, right M1 occlusion.”'], [H[3], '“Pressure was 206/112 and is below 185/110 on nicardipine. Tenecteplase 17.5 mg is in. No blood thinners.”'], [H[4], '“I want to take her to thrombectomy now. Do you agree?”']])); c.go('Push back', () => {
        c.page('Defend it'); c.reveal([{ t: 'Why not skip the drug, if she goes to thrombectomy?', run: () => c.show('quote', card('Supervising physician', '“Why not skip the drug, if she goes to thrombectomy anyway?”')), see: 'She is eligible, and it does not delay the suite' }, { t: 'Where is the perfusion scan?', run: () => c.show('quote', card('Supervising physician', '“Where is the perfusion scan?”')), see: 'Not needed within 6 hours' }, { t: 'The suite is ready. Her pressure is 200', run: () => c.show('quote', card('Supervising physician', '“The suite is ready, but her pressure is 200. Do you wait?”')), see: 'Go, and treat it on the way. Only the drug waits' }], () => { c.fill(3, 'Bleeding, swelling of the tongue, pressure above 180/105.'); c.next(); });
      }); }); });
    } },

  { k: 'final', t: 'A new patient', q: 6, min: 3, pre: () => preload('code-aCta'), notes: `No help this time. Two minutes in pairs, then the vote.

Vera, 79. Slurred speech, a weak right arm, some trouble finding words. NIHSS 9. Her husband left her well at 9:05. It is now 11:13. She has atrial fibrillation and took apixaban at 6:00 today. INR 1.3.

CT: no blood, ASPECTS 8. CT angiogram: the left M1 is blocked.

Answer: straight to thrombectomy. Apixaban five hours ago rules out the thrombolytic here, because no drug level is available and the artery can be opened. A near-normal INR says nothing about apixaban. Do not reverse the drug only to make a thrombolytic possible. Apixaban does not rule out thrombectomy.

Ask one pair for the first call to the thrombectomy team in one sentence.

If time is left: "What would you do if there were no large artery blocked?" There is no settled answer. The guideline calls it a relative contraindication, so this is a decision for the stroke specialist, with a drug level if your hospital has one.`,
    run(c) {
      [0, 1, 2, 3].forEach(n => c.clear(n)); c.patient('vera'); const R = o => () => c.room()?.run(o), T = c.timer(120); T.box.classList.add('low'); c.page('Vera, 79. Slurred speech, weak right arm', el('div', { class: 'side' }, c.p('In pairs: your plan, and what you say on the phone.'), T.box));
      c.add(c.acts([{ t: 'Hold up the right arm', see: 'It sinks. NIHSS 9', run: R({ asks: 'Hold your arm up. Do not let it drop.', do: ['arm', 'R'] }) }, { t: 'Last well?', see: '9:05. It is now 11:13', run: R({ view: 'whole', then: [[null, 'Her husband', '“I left her at the sink at five past nine. She was fine.”']] }) }, { t: 'Blood thinners?', see: 'Apixaban, at 6:00 today', run: R({ view: 'whole', then: [[null, 'Her husband', '“Apixaban. She took it at six. She never misses a dose.”']] }) }, { t: 'Numbers', see: '158/84, glucose 118, INR 1.3', run: R({ view: 'whole', then: [[null, 'Nurse', 'Pressure 158 over 84. Glucose 118. INR 1.3.']] }) }, { t: 'CT', see: 'No blood. ASPECTS 8' }, { t: 'CT angiogram', see: 'Look, and find it', run: () => { const A = Scan('code-aCta', 20, 'Vera’s CT angiogram'); c.show('scan', el('div', { class: 'scans' }, A.box)); } }], true));
      c.go('Start two minutes', () => { T.start(); c.go('Vote', () => { T.stop(); const A = Scan('code-aCta', 14, 'Vera’s CT angiogram'); c.show('scan', el('div', { class: 'scans' }, A.box)); A.mark(); c.page('Vera: your plan?'); c.poll({ id: 'final', q: 'Left M1 occlusion, 2 hours from last well, NIHSS 9, ASPECTS 8. Apixaban 5 hours ago, INR 1.3. Your plan?', o: ['Thrombolytic and thrombectomy: the INR is under 1.7', 'Straight to thrombectomy, without a thrombolytic', 'Reverse the apixaban, then give a thrombolytic', 'No treatment on a blood thinner'], a: 1, whyb: 'Straight to thrombectomy.', why: 'The INR does not measure apixaban. The drug stops the thrombolytic, not the catheter.', after: () => { c.fill(0, '79, independent. Last well 9:05. NIHSS 9.'); c.fill(1, 'No blood. ASPECTS 8. Left M1 blocked.'); c.fill(2, 'Thrombectomy now. No thrombolytic.'); c.fill(3, 'Apixaban at 6:00 today.'); c.next(); } }); }); });
    } },
  { k: 'more', t: 'Another code', off: 1, q: 6, min: 5, notes: `Any of the 13 codes from the simulator, for a class that wants more. The buttons show only what the pager said, so nothing is given away.

The class leads and you press. If something goes wrong, emergency orders are in the list too.

Afterward, the simulator itself gives a full review of every step with its sources. Residents can run all 13 there on their own.`,
    run(c) {
      c.show('quote', card('The pager', 'Which one do you take?')); c.page('Pick a page'); const ids = ['wake', 'sugar', 'warfarin', 'basilar', 'tongue', 'core'], play = id => { const k = caseOf(id); c.page(k.alert.split('. ')[0]); code(c, { id, orders: [['Ask', ['lkw', 'meds', 'risk', 'base']], ['Check', ['glu', 'iv', 'nihss', 'wt', 'inr', 'labs']], ['Scan', ['ct', 'cta', 'ctp', 'ct2']], ['Treat', ['nic', 'd50', 'prep', 'lytic', 'pcc', 'vitk', 'cryo', 'stop', 'allergy', 'air']], ['Send', ['angio', 'nsgy', 'go', 'icu', 'obs']]], script: [], deep: true, end() { c.page(k.topic, c.p(k.sum)); c.next(c.alt('Another one', c.again)); } }); };
      c.add(el('ul', { class: 'acts' }, ids.map(id => el('li', {}, el('button', { type: 'button', text: caseOf(id).alert, onclick: () => play(id) }))))); c.next();
    } },

  { k: 'end', t: 'What to take away', q: 6, min: 1, notes: `Ask four residents for one line each before you show them.

They can run this code and twelve others in "Code stroke" on the site. Each takes about five minutes and ends with a review of every step.

Questions until the end of the hour.`,
    run(c) {
      c.show('card', steps([['At once', 'Scan, history, weight, pressure and phone calls run side by side.'], ['Function', 'Treat what disables, whatever the score.'], ['Say it aloud', 'Drug, dose, weight, pressure, and the time last well.'], ['Expect trouble', 'A worse patient after the drug is bleeding until a CT says otherwise.']])); c.page('Side by side, not one by one', c.p('Twelve more codes are free to run on your own. Five minutes each.'), el('h2', { text: 'neurountangled.com' }), c.p('“Code stroke”')); c.go('Back to the start', () => c.go_(0), c.alt('Open the codes', () => window.open(c.SIMS + 'code-stroke/', '_blank')));
    } }
];

start({ id: 'lead-a-code-stroke', title: 'Lead a code stroke', minutes: 45, questions: ['The code opens', 'Who can be treated?', 'Read the scans', 'Give the drug safely', 'Back to Ruth', 'Defend your plan'], summary: W, scenes,
  sources: () => [el('h2', { text: 'Sources and credits' }), el('p', { text: 'For education only. All patients are invented. The scans are real and come from other people, shared without names in open research datasets. Task times in the code are typical values, not those of your hospital.' }), el('ul', {}, ['Prabhakaran S, et al. 2026 AHA/ASA guideline for the early management of patients with acute ischemic stroke. Stroke 2026;57:e316-e436. doi 10.1161/STR.0000000000000513. Correction: doi 10.1161/STR.0000000000000530', 'American Heart Association. Target: Stroke Phase III, national goals', 'Saver JL, et al. Time to treatment with endovascular thrombectomy (HERMES). JAMA 2016;316:1279-1288. doi 10.1001/jama.2016.13647', 'Khatri P, et al. PRISMS. JAMA 2018;320:156-166. doi 10.1001/jama.2018.8496', 'Sarraj A, et al. SELECT2. N Engl J Med 2023;388:1259-1271. doi 10.1056/NEJMoa2214403', 'Goyal M, et al. ESCAPE-MeVO. N Engl J Med 2025;392:1385-1395. doi 10.1056/NEJMoa2411668', 'Psychogios M, et al. DISTAL. N Engl J Med 2025;392:1374-1384. doi 10.1056/NEJMoa2408954', 'Tao C, et al. ATTENTION. N Engl J Med 2022;387:1361-1372. doi 10.1056/NEJMoa2206317', 'Jovin TG, et al. BAOCHE. N Engl J Med 2022;387:1373-1384. doi 10.1056/NEJMoa2207576', 'Thomalla G, et al. WAKE-UP. N Engl J Med 2018;379:611-622. doi 10.1056/NEJMoa1804355', 'Ma H, et al. EXTEND. N Engl J Med 2019;380:1795-1803. doi 10.1056/NEJMoa1813046', 'Ma G, et al. OPTION. JAMA 2026;335:1137-1147. doi 10.1001/jama.2026.0210', 'Li G, et al. INTERACT4. N Engl J Med 2024;390:1862-1872. doi 10.1056/NEJMoa2314741', 'TNKase (tenecteplase), US prescribing information, 2025', 'Yaghi S, et al. Hemorrhagic transformation after alteplase. Stroke 2017;48:e343-e361. doi 10.1161/STR.0000000000000152', 'Pitts JK, et al. Tenecteplase-associated orolingual angioedema. Am J Health Syst Pharm 2024;81:e220-e225. doi 10.1093/ajhp/zxad334', 'Barber PA, et al. ASPECTS. Lancet 2000;355:1670-1674. doi 10.1016/S0140-6736(00)02237-6', 'CT and CT angiograms: ISLES’24, doi 10.5281/zenodo.17652035, CC BY-NC-SA 4.0. Converted to images, circles and outlines added. ASPECTS regions scored by Shervin Badihian', 'Hemorrhage CT: PHE-SICH-CT-IDS, CC BY 4.0. Converted to images', 'Patients and drawings: Neurountangled, CC BY 4.0. Face adapted from ICT FaceKit, MIT. Body from MakeHuman, CC0', 'Each simulator lists its own sources: Code stroke, Ischemic stroke CT reader, Thrombolysis'].map(t => el('li', { text: t })))] });
