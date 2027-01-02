/* "Reperfusion when the picture is unclear": 45 minutes for senior residents and fellows. Nadia's CT and her perfusion maps disagree. The class learns what a core volume is,
   where maps go wrong, which scan decides, and then defends a decision, first for Nadia and then for a man with a blocked artery and a mild deficit. */
import { start, el } from 'lecture';
import { Scan, preload } from 'scan';
import { Perf, warm } from 'perf';
import { code } from 'code';
import { card, steps, say, sorter, people } from 'parts';
const W = ['The patient', 'The pictures', 'What she can gain', 'The decision'], mL = v => v < 1 ? 'nothing' : `${Math.round(v)} mL`;
const PLAN = ['Thrombectomy now', 'Thrombectomy only if a second read is 6 or more', 'An MRI first, then decide', 'No thrombectomy: the infarct is too large'];
const perf = (c, id, z, o) => { const P = Perf(id, z, o); c.show('perf', P.box); return P; };
const scans = (c, kind, z, title) => { const A = Scan(kind, z, title); c.show('scan', el('div', { class: 'scans' }, A.box)); return A; };

const scenes = [
  { k: 'start', t: 'Before the class', min: 0, notes: `Leave this up while people sit down.

For senior residents and fellows who already run codes. The course "Lead a code stroke" comes first.

At the end each of them should be able to do one thing: defend a treatment decision when the scans and the patient disagree.

One patient carries the course. Nadia's CT and her perfusion maps tell different stories. The other scans are there to make one point each. A new patient comes last, and for that patient there is no firm rule.

The large button always does the next thing. Every map in this course is real, and the core is measured live when you move a limit.

Pen, Board and Ask are at the bottom. "Make it yours" adds your own slides, points and questions. A case of your own fits well after "Which scan decides?"

Short of time: leave out "When the picture does not fit the patient" and the third and fourth trap.`,
    run(c) {
      c.patient('nadia'); c.page('Reperfusion when the picture is unclear', c.p('One patient. Two scans that disagree. You decide, and defend it.'));
      const box = el('div'); c.add(box); const draw = () => box.replaceChildren(c.polls ? c.joinBox() : ''); draw();
      const foot = () => c.go('Begin', () => c.go_(1), !c.polls && c.alt('Start polls', async () => { try { await c.openPolls(); draw(); foot(); } catch { box.replaceChildren(c.p('The polls are not answering. Raised hands work too.', 'why')); } }), c.alt('Make it yours', c.mine)); foot();
    } },

  { k: 'nadia', t: 'Found at her desk', q: 1, min: 3, pre: () => { warm('nadia'); preload('code-hCta', 'code-hCt'); }, notes: `Nadia is 50, an accountant with two teenagers. She took a call at 8:30. A colleague found her at 13:05, not speaking. She arrives at 13:35.

Take her history and exam fast. This audience knows how. The point is the clock: five hours from last well when she arrives, and close to six at groin puncture.

NIHSS 18. Independent before (mRS 0). The CT angiogram shows the left internal carotid artery blocked near its end.

Do not show the CT yet. Say that the resident on call reads ASPECTS 4, and vote. The answer stays hidden, because the question comes back.`,
    run(c) {
      c.patient('nadia', 'whole'); const R = o => () => c.room()?.run(o); c.page('Nadia, 50. Found at her desk, not speaking', c.p('It is 13:35.'));
      c.add(c.acts([{ t: 'Last well?', see: '8:30. That is five hours ago', run: R({ view: 'whole', then: [[null, 'Her colleague', '“She took a call at half past eight. I found her at five past one.”']] }) }, { t: 'Before today?', see: 'Independent, mRS 0', run: R({ view: 'whole', then: [[null, 'Her colleague', '“She runs our accounts. She has two teenagers.”']] }) }, { t: 'Hold up the right arm', see: 'It does not move. NIHSS 18', run: R({ asks: 'Hold your arm up. Do not let it drop.', do: ['arm', 'R'] }) }, { t: 'CT angiogram', see: 'Left carotid blocked near its end', run: () => { const A = scans(c, 'code-hCta', 18, 'CT angiogram'); A.mark(); } }], true));
      c.go('What do you recommend?', () => { c.page('Left carotid blocked. ASPECTS read as 4', c.p('Five hours. NIHSS 18, mRS 0.')); c.poll({ id: 'plan', q: 'Nadia, 50, mRS 0. Left ICA occlusion, NIHSS 18, 5 hours from last well, ASPECTS read as 4. What do you recommend?', o: PLAN, a: 0, hold: 1, after: () => { c.fill(0, '50, mRS 0. NIHSS 18. Five hours from last well.'); c.next(); } }); });
    } },

  { k: 'disagree', t: 'Two scans, two stories', q: 1, min: 4, pre: () => { warm('nadia', 'c'); }, notes: `First the CT alone. Scroll, and ask two people to count ASPECTS without talking to each other.

Then show the reads. One read of this scan gave 4 and another gave 2. That is normal. Readers often differ by a point or two, most of all at the low end.

Then the summary map on the same slice. The software says: core 33 mL, delayed flow 102 mL.

So the CT says large, and the map says small. Ask: "Which one do you believe?" It is a vote of opinion, with no right answer yet. Write the main argument of each side on the board and leave it there. You come back to it.

If someone knows the answer already: ask them to wait for two parts.`,
    run(c) {
      scans(c, 'code-hCt', 13, 'Nadia, five hours'); c.page('Count her ASPECTS', c.p('Two readers. Do not talk to each other.'));
      c.reveal([{ t: 'Compare the two counts', see: 'The reads we have are 4 and 2. Which regions did you argue about?' }, { t: 'What does the software say?', show: () => { perf(c, 'nadia', 13, { views: ['ct', 'mask'], title: 'Nadia, five hours' }); }, see: 'Core 33 mL, delayed flow 102 mL' }], () => c.go('Which do you believe?', () => { c.page('Which one tells you how much brain is lost?'); c.poll({ id: 'believe', q: 'The CT reads ASPECTS 2 to 4. The software says a core of 33 mL. Which one tells you how much brain is lost?', o: ['The CT', 'The core volume', 'Both, for different things', 'Neither of them'], a: null, whyb: 'Keep your reason.', why: 'You will need it again in 20 minutes.', after: () => { c.fill(1, 'CT: ASPECTS 2 to 4. Core 33 mL, delay 102 mL.'); c.next(); } }); }));
    } },

  { k: 'number', t: 'Where a core volume comes from', q: 2, min: 6, pre: () => warm('c', 'g'), notes: `A man of 59 with a left middle cerebral artery stroke, NIHSS 20. The maps are real, and the page measures them as you move the limits.

Pink with stripes: flow under 30% of the other side. That is what the software calls core. Green: contrast arrives more than 6 seconds late.

Before each step ask: "Larger or smaller?" Then show it. The patient has not changed. Only the limit has.

What to say:
The 30% comes from groups of patients. In them it matched an MRI done soon afterward on average, and not in each person.
Programs also differ in how they remove noise and what they call normal. In a study of 35 patients, the median core was between 11 and 50 mL, depending on the program and its settings.
So never compare a core from one hospital's software with a core from another.

Then let someone move the slider themselves.

The vote: a core of 33 mL means very low flow at the minute of the scan. It is not dead tissue, and the 2026 guideline says so too. It cannot see that tissue was damaged earlier if flow has come back.`,
    run(c) {
      const P = perf(c, 'c', 9, { views: ['ct', 'mask'], title: 'Man, 59. Weak on the right, no speech' }), S = (low, slow, k) => ({ show: () => P.limits(low, slow), see: async () => { const v = await P.values(); return k(v); } });
      c.page('The software drew the line. Move it');
      c.reveal([{ t: 'Usual limits: 30%, 6 seconds', ...S(30, 6, v => `Core ${mL(v.core)}, delayed ${mL(v.slow)}`) }, { t: 'Flow under 20%', ...S(20, 6, v => `Core ${mL(v.core)}. The same patient`) }, { t: 'Flow under 40%', ...S(40, 6, v => `Core ${mL(v.core)}. The same patient`) }, { t: 'Delay over 10 seconds', ...S(30, 10, v => `Delayed ${mL(v.slow)}, core ${mL(v.core)}`) }], () => {
        P.limits(30, 6); const t = el('b', { text: '30%' }), r = el('input', { type: 'range', min: 15, max: 50, value: 30, 'aria-label': 'Flow limit for the core' }); let w = 0; r.oninput = () => { t.textContent = r.value + '%'; clearTimeout(w); w = setTimeout(() => P.limits(+r.value, 6), 120); }; c.add(el('label', { class: 'slide' }, el('span', {}, 'Your own limit: flow under ', t), r));
        c.go('So what is a core?', () => { c.page('What does “core 33 mL” mean?'); c.poll({ id: 'core', q: 'A CT perfusion core of 33 mL. What does that number tell you?', o: ['33 mL of brain has died', 'Flow was very low there during the scan', 'It will be the final infarct', '33 mL can still be saved'], a: 1, whyb: 'It measures flow.', why: 'It cannot see damage that came before, or tell what will recover.' }); });
      }, true);
    } },

  { k: 'traps', t: 'Trust it, or not?', q: 2, min: 8, pre: () => warm('n', 'h', 'b'), notes: `Four real patients. For each: look at the CT and the map side by side, scroll, and let the class say "trust it" or "do not trust it", and why. Then the later MRI appears with a yellow line around the infarct. Two minutes for each.

1. Woman, 40, NIHSS 5. Core 7 mL. The CT shows a hole as dark as fluid in the same place. An old infarct has almost no flow. The MRI found only 0.3 mL of new infarct. Read the CT first.

2. Woman, 85, NIHSS 8. Core 0. The CT already shows a wide dark area in the right temporal and parietal lobes. The infarct was 184 mL. Flow had come back to tissue that was already dead. This is the trap that matters most for Nadia: once tissue is dark on CT, normal flow on the map does not bring it back.

3. Woman, 79, NIHSS 9. Core 14 mL. The infarct was 21 mL, but almost all of it lay elsewhere, in the deep nuclei. About 12 mL of the marked core never became an infarct. This happens when the scan is early and the artery opens soon.

4. Woman, 87, NIHSS 18. The scan stopped at 24 seconds: core 44 mL, and no slow tissue at all. The same scan in full: 17 mL of core and 150 mL of slow tissue. The late contrast had not arrived. Always look at the curves: do they come back down?

Then the vote: 215 mL delayed, core 1 mL. It is what is at risk, not what is lost. The infarct was 4 mL.`,
    run(c) {
      let P; const T = (t, id, z, title, see, o = {}, end) => ({ t, see, go: 'Show what happened', run: () => { P = perf(c, id, z, { views: ['ct', 'mask'], title, ...o }); }, show: () => end ? end(P) : P.later() });
      c.page('Trust the map, or not?', c.p('Say why before the MRI appears.'));
      c.reveal([T('Woman, 40. Core 7 mL', 'g', 11, 'Woman, 40. NIHSS 5', 'An old infarct. New infarct: 0.3 mL'), T('Woman, 85. Core 0 mL', 'n', 6, 'Woman, 85. NIHSS 8', 'Flow returned to dead tissue. Infarct: 184 mL'), T('Woman, 79. Core 14 mL', 'h', 9, 'Woman, 79. NIHSS 9', 'Most of that core recovered'), T('Woman, 87. Core 44 mL, no delay', 'b', 8, 'Woman, 87. NIHSS 18. Scan stopped at 24 seconds', 'The scan stopped too early. In full: core 17 mL, delayed 150 mL', { views: ['mask', 'tmax'], cut: 0 }, P => P.cut(8))], () => c.go('One more: vote', () => {
        const Q = perf(c, 'q', 12, { views: ['ct', 'mask', 'tmax'], title: 'Woman, 87. NIHSS 18' }); c.page('Delayed 215 mL, core 1', c.p('A complete scan. The head stayed still.')); c.poll({ id: 'delay', q: 'Right hemisphere: 215 mL delayed, core 1 mL. The artery is opened soon. How large will the infarct be?', o: ['About 4 mL', 'About 50 mL', 'About 215 mL', 'The map cannot promise any of these'], a: 3, whyb: 'It was 4 mL.', why: 'Delay shows what is at risk while the artery stays blocked. It does not promise an outcome.', after: () => { Q.later(); c.next(); } });
      }));
    } },

  { k: 'fit', t: 'When the picture does not fit the patient', q: 3, min: 4, pre: () => { warm('i', 'm'); preload('code-jCta'); }, notes: `Three short ones. The same question each time: "The picture does not explain the patient. What have you not looked at?"

1. Man, 72. Drowsy, eyes out of line, weak on the right. The summary map would say zero and zero. The limits were made for the front of the brain, and bone adds noise near the brainstem. Follow the basilar artery on the CT angiogram. It stops at its tip. The scan is real.

2. Woman, 69, NIHSS 4. The software reports nothing. The MRI showed 13 mL of infarct, most of it at the back of the left side. Zoom in on the delay map: a small dark spot was there. The usual limits miss small infarcts.

3. Man, 84, NIHSS 6. The right side is delayed, 172 mL, but flow is nearly kept. The infarct was 1 mL. A narrowed artery in the neck can give this picture for years. Look at the neck arteries and ask whether the delay is new.

The rule for the class: treat the patient and the artery. If the map does not explain the patient, look again at the CT angiogram, and examine the patient again. A seizure and a low glucose belong on the list too.`,
    run(c) {
      let P, A; c.page('What have you not looked at?');
      c.reveal([{ t: 'Man, 72. Drowsy, eyes out of line. The map says zero', run: () => { A = scans(c, 'code-jCta', 14, 'Man, 72. CT angiogram'); }, show: () => A.mark(), see: 'The basilar artery. The summary map cannot clear the brainstem' }, { t: 'Woman, 69, NIHSS 4. Nothing marked', run: () => { P = perf(c, 'm', 9, { views: ['ct', 'mask', 'tmax'], title: 'Woman, 69. NIHSS 4' }); }, show: () => P.later(), see: '13 mL of infarct. The usual limits missed it' }, { t: 'Man, 84, NIHSS 6. Delayed 172 mL', run: () => { P = perf(c, 'i', 10, { views: ['ct', 'mask', 'tmax'], title: 'Man, 84. NIHSS 6' }); }, show: () => P.later(), see: '1 mL of infarct. Is the delay new? Look at the neck arteries' }], () => c.next());
    } },

  { k: 'which', t: 'Which scan decides?', q: 4, min: 4, notes: `Every extra scan costs time. For each patient the class calls the column: enough to act, one more scan decides, or no firm rule.

All were independent before (mRS 0 to 1) unless the card says otherwise.

Enough to act (CT and CT angiogram):
M1, 10 hours, ASPECTS 7, NIHSS 16. Class 1. Perfusion can be useful in the late window if it is there at once, but it is not a condition. Three meta-analyses found no difference in independence between patients chosen with and without it.
M1, 12 hours, age 72, ASPECTS 4, no mass effect. Class 1.
Basilar, 5 hours, NIHSS 14, PC-ASPECTS 8. Class 1.

One more scan decides:
Woke up with a disabling deficit, no artery to open. MRI (dark on DWI, normal on FLAIR), or perfusion within the extended window. It decides about a thrombolytic (class 2a).

No firm rule:
M1, 15 hours, age 84, ASPECTS 4. The class 1 recommendation is for people under 80.
M1, 3 hours, ASPECTS 8, needs help every day (mRS 4). Class 2b.

"No firm rule" does not mean no. It means that you owe the family and the team your reasons.`,
    run(c) {
      const S = sorter(['Enough to act', 'One more scan decides', 'No firm rule'], 'You have a CT and a CT angiogram. Is that enough?'); c.show('sort', S.box); c.page('Do you have enough?'); const T = (t, n, see) => ({ t, see, run: () => S.ask(t), show: () => S.put(t, n) });
      c.reveal([T('M1, 10 hours, ASPECTS 7', 0, 'Class 1. Perfusion is optional'), T('M1, 12 hours, age 72, ASPECTS 4', 0, 'Class 1, without mass effect'), T('Woke up disabled, arteries open', 1, 'MRI or perfusion, for a thrombolytic'), T('Basilar, 5 hours, NIHSS 14', 0, 'Class 1, with PC-ASPECTS 8'), T('M1, 15 hours, age 84, ASPECTS 4', 2, 'Class 1 is for under 80'), T('M1, 3 hours, mRS 4 before', 2, 'Class 2b. A talk with the family')], () => c.next(), true);
    } },
  { k: 'live', t: 'Run Nadia’s code', off: 1, q: 4, min: 8, pre: () => preload('code-hCt', 'code-hCta'), notes: `An extra for a class of 60 minutes. The class runs Nadia's code on the live board, as in "Lead a code stroke". One minute takes three seconds.

Watch one thing: how much time does each extra scan add before the call to the thrombectomy team?`,
    run(c) {
      c.page('Who does what?'); code(c, { id: 'core', deep: true, orders: [['Ask', ['lkw', 'meds', 'risk', 'base']], ['Check', ['nihss', 'wt', 'labs', 'inr']], ['Scan', ['ct', 'cta', 'ctp', 'rad']], ['Treat', ['nic', 'prep', 'lytic', 'asa']], ['Send', ['angio', 'go', 'icu']]], script: [['ct'], ['lkw'], ['base'], ['nihss'], ['meds'], ['labs'], ['cta'], ['angio', null, s => s.at.cta != null], ['go', null, s => s.at.angio != null]], end(run) { const m = run.marks; c.page('How long did it take?', c.p(m.punct == null ? 'She did not reach groin puncture in this run.' : `Groin puncture ${Math.round(m.punct)} minutes after arrival, ${((m.punct + 305) / 60).toFixed(1)} hours from last well.`)); c.next(); } });
    } },

  { k: 'large', t: 'What can she gain?', q: 5, min: 5, notes: `Suppose the worse reading is right, and Nadia has a very large infarct. Would you still open the artery?

LASTE took patients with ASPECTS 0 to 5 and no upper limit on size, within about 6.5 hours. Each picture is 100 people after 90 days.

Ask before each color: "How many?"

Walks and lives without help, or nearly (mRS 0 to 2): 5 with medical care, 13 with thrombectomy.
Needs some help but walks alone (mRS 3): 7 and 20.
Cannot walk alone, or needs constant care (mRS 4 to 5): 32 and 31.
Died: 56 and 36.

Say all of it. The gain is real, and most of the people who gain still have a serious disability. Symptomatic hemorrhage was more frequent with thrombectomy, 9.6% against 5.7%, with a wide margin of error.

Then one minute: a resident tells Nadia's husband what thrombectomy can and cannot do. A colleague plays him.
Listen for: a clear recommendation, that she can still be left with a serious disability, no promise, and "What would matter most to her?"`,
    run(c) {
      const G = people([['Medical care', [5, 7, 32, 56]], ['With thrombectomy', [13, 20, 31, 36]]], ['Independent', 'Walks alone, needs some help', 'Cannot walk alone', 'Died']); c.show('people', G.box); c.page('Suppose the worse reading is right', c.p('ASPECTS 0 to 5: 100 people after 90 days.'));
      c.reveal([{ t: 'How many are independent?', show: () => G.show(0), see: '5, and 13 with thrombectomy' }, { t: 'How many walk alone, with some help?', show: () => G.show(0, 1), see: '7, and 20' }, { t: 'How many died?', show: () => G.show(0, 1, 3), see: '56, and 36' }, { t: 'And the others?', show: () => G.show(0, 1, 2, 3), see: '32, and 31. Alive, and not able to walk alone' }], () => c.go('Tell her husband', () => {
        c.show('quote', card('Nadia’s husband', '“Will she be herself again?”', 'You recommend thrombectomy. He has two minutes before she leaves for the angiography room.')); const T = c.timer(60); T.box.classList.add('low'); c.page('You have one minute', T.box); c.add(c.acts(['A clear recommendation', '“She may still need help every day”', 'No promise', '“What matters most to her?”'].map(t => ({ t, see: 'Heard' })), true)); c.go('Start the minute', () => { T.start(); c.go('Done', () => { T.stop(); c.fill(2, 'More people live and walk. Many stay disabled.'); c.next(); }); });
      }));
    } },

  { k: 'again', t: 'Back to Nadia', q: 5, min: 2, pre: () => warm('nadia'), notes: `The same question as at the start. With phones, both votes stand side by side.

Then the table that settles it. Whichever reading is right, the answer is the same:
ASPECTS 4, within 6 hours: class 1.
ASPECTS 2, within 6 hours, under 80, no significant mass effect: class 2a.
ASPECTS 3 to 5, and the puncture slips past 6 hours: class 1.
The software's core of 33 mL: nothing in it speaks against treatment.

So the disagreement matters for what you tell the family, and not for what you do. That is the most useful question in a disagreement: "Would any answer change what I do?" If not, stop scanning.

An MRI costs time. In the pooled early trials the benefit fell with each hour.

One honest limit: at ASPECTS 0 to 2 and after 6 hours, the guideline has no recommendation. If she were there, you would be deciding without one.

A thrombolytic? No. She is past 4.5 hours, she can have thrombectomy, and a wide, clearly dark area is a contraindication.`,
    run(c) {
      perf(c, 'nadia', 13, { views: ['ct', 'mask'], title: 'Nadia, five and a half hours' }); c.page('What do you say now?', c.p('ASPECTS 2 to 4, core 33 mL. NIHSS 18.')); c.poll({ id: 'plan2', prior: 'plan', q: 'Nadia again: left ICA occlusion, ASPECTS 2 to 4, core 33 mL, 5.5 hours from last well. What do you recommend?', o: PLAN, a: 0, whyb: 'Every reading gives the same answer.', why: 'So another scan costs time and changes nothing.', after: () => c.go('Show each reading', () => { c.show('card', steps([['ASPECTS 4, within 6 hours', 'Thrombectomy, class 1.'], ['ASPECTS 2, within 6 hours, under 80', 'Reasonable, class 2a.'], ['ASPECTS 3 to 5, after 6 hours, under 80', 'Thrombectomy, class 1.'], ['ASPECTS 0 to 2, after 6 hours', 'No recommendation. Do not lose the next 30 minutes.']])); c.page('Would any answer change what you do?', c.p('Ask this before you order one more scan.')); c.fill(3, 'Thrombectomy now. No thrombolytic.'); c.next(); }) });
    } },

  { k: 'defend', t: 'Defend it', q: 6, min: 4, notes: `One resident holds the decision for Nadia. You play three colleagues. About a minute each. Let the resident answer before you show the example.

1. The proceduralist: "ASPECTS 2? You will only make her bleed." More symptomatic hemorrhage is possible, and still fewer people died and more walked in LASTE. She is 50, independent, and has no mass effect.

2. The radiologist: "The software says 33. It is a small infarct." The CT shows damage that flow cannot undo. Tell the family what the CT shows, not the smaller number.

3. The night team: "It will be 6 hours and 10 minutes at puncture. Too late?" No. With ASPECTS 3 to 5, under 80 and no mass effect, 6 to 24 hours is class 1 too.

A good defense has four parts: the decision, the strongest fact for it, the strongest fact against it, and what would change your mind.`,
    run(c) {
      const Q = (who, t) => () => c.show('quote', card(who, `“${t}”`)); c.show('quote', card('A good defense', 'The decision. The best reason for it. The best reason against it. What would change your mind.')); c.page('Defend it');
      c.reveal([{ t: 'The proceduralist', run: Q('The proceduralist', 'ASPECTS 2? You will only make her bleed.'), see: 'More bleeding is possible. Fewer died and more walked, even at ASPECTS 0 to 5' }, { t: 'The radiologist', run: Q('The radiologist', 'The software says 33. It is a small infarct.'), see: 'Flow cannot undo what is dark on CT. We tell the family about the CT' }, { t: 'The night team', run: Q('The night team', 'Puncture will be at 6 hours and 10 minutes. Is that too late?'), see: 'No. ASPECTS 3 to 5 is class 1 from 6 to 24 hours as well' }], () => c.next());
    } },

  { k: 'final', t: 'A new patient', q: 6, min: 4, pre: () => { preload('code-aCt', 'code-aCta'); warm('paul'); }, notes: `No help this time. Two minutes in pairs.

Paul, 62, a carpenter, mRS 0. Last well three hours ago. Slight droop on the right, the right arm drifts, he searches for words. NIHSS 4. Left M1 blocked, ASPECTS 8, core 14 mL, delayed flow 145 mL.

This vote has no key, because there is no firm rule.

What supports leaving the artery alone: the 2026 guideline recommends thrombectomy from NIHSS 6 and says nothing for lower scores.

What supports opening it: MILD-MT, published in December 2026. China, 26 centers, NIHSS under 6, mRS 0, age 18 to 80, within 24 hours, core 50 mL or less. Excellent outcome (mRS 0 to 1) in 69% with thrombectomy and 50% without. Symptomatic hemorrhage: 3 patients in each group. Early worsening: 14% against 31%.

What to hold against it: one trial, in one country. About two thirds had narrowed arteries in the head as the cause, and only a third received a thrombolytic. Serious complications of the procedure in 13%.

And a thrombolytic: he is inside 4.5 hours. The question is whether the deficit disables him. A carpenter who cannot find words or hold a tool is disabled, so the answer is probably yes.

Then one pair defends its decision in a minute. It is good if they name the gap in the guideline, use the trial for a patient who fits it, say what would change their mind, and have a plan if he gets worse. Either decision can be defended.`,
    run(c) {
      [0, 1, 2, 3].forEach(n => c.clear(n)); c.patient('paul', 'whole'); const R = o => () => c.room()?.run(o), T = c.timer(120); T.box.classList.add('low'); c.page('Paul, 62. A carpenter who loses words', el('div', { class: 'side' }, c.p('In pairs: decide, and be ready to defend it.'), T.box));
      c.add(c.acts([{ t: 'Hold up the right arm', see: 'It drifts. NIHSS 4', run: R({ asks: 'Hold your arm up. Do not let it drop.', do: ['arm', 'R'] }) }, { t: 'Last well?', see: 'Three hours ago. mRS 0', run: R({ view: 'whole', then: [[null, 'His son', '“We had coffee three hours ago. He was fine. He still builds stairs.”']] }) }, { t: 'CT', see: 'ASPECTS 8', run: () => { scans(c, 'code-aCt', 13, 'Paul’s CT'); } }, { t: 'CT angiogram', see: 'Left M1 blocked', run: () => { scans(c, 'code-aCta', 18, 'Paul’s CT angiogram').mark(); } }, { t: 'Perfusion', see: 'Core 14 mL, delayed 145 mL', run: () => { perf(c, 'paul', 13, { views: ['mask', 'tmax'], title: 'Paul' }); } }], true));
      c.go('Start two minutes', () => { T.start(); c.go('Vote', () => { T.stop(); perf(c, 'paul', 13, { views: ['mask', 'tmax'], title: 'Paul' }); c.page('Do you open the artery?', c.p('M1 blocked, NIHSS 4, three hours.')); c.poll({ id: 'final', q: 'Paul, 62, mRS 0. Left M1 occlusion, NIHSS 4, 3 hours, ASPECTS 8, core 14 mL. Do you open the artery?', o: ['Yes, now', 'Only if he gets worse', 'No, medical treatment only', 'I need one more fact first'], a: null, after: () => c.go('What is known?', () => {
        c.page('What is known, and what is not?'); c.show('card', steps([['The guideline', 'Thrombectomy from NIHSS 6. No recommendation below that.'], ['One trial, MILD-MT (2026)', 'Excellent outcome in 69% with thrombectomy, and in 50% without it.'], ['Its limits', 'One country. Two thirds had narrowed arteries in the head. Only a third had a thrombolytic.'], ['A thrombolytic', 'He is within 4.5 hours. Is losing words and grip disabling for a carpenter?']])); const D = c.timer(60); D.box.classList.add('low'); c.add(c.p('One pair defends its decision.'), D.box); c.add(c.acts(['The decision', 'The best reason for it', 'The best reason against it', 'What would change it'].map(t => ({ t, see: 'Heard' })), true)); c.go('Start the minute', () => { D.start(); c.go('Done', () => { D.stop(); c.fill(0, '62, mRS 0. NIHSS 4. Three hours from last well.'); c.fill(1, 'Left M1 blocked. ASPECTS 8. Core 14 mL.'); c.fill(2, 'One trial: 69 against 50 with an excellent outcome.'); c.fill(3, 'No firm rule. Decide, say why, and plan for worse.'); c.next(); }); });
      }) }); }); });
    } },

  { k: 'end', t: 'What to take away', q: 6, min: 1, notes: `Ask four people for one line each before you show them.

They can practice on 20 real perfusion scans in the "CT perfusion reader" on the site, and defend a plan in "Debate the plan".

Questions until the end of the hour.`,
    run(c) {
      c.show('card', steps([['A core is a flow number', 'It depends on the limit, the program and the minute of the scan.'], ['Read the CT first', 'What is dark on CT does not come back because the map looks good.'], ['Would any answer change what you do?', 'If not, do not order the next scan.'], ['No rule is not a no', 'Name the gap, give your reasons, and say what would change your mind.']])); c.page('Decide, and say why', c.p('The scans are free to read on your own.'), el('h2', { text: 'neurountangled.com' }), c.p('“CT perfusion reader” and “Ischemic stroke CT reader”')); c.go('Back to the start', () => c.go_(0), c.alt('Open the simulator', () => window.open(c.SIMS + 'ct-perfusion/', '_blank')));
    } }
];

start({ id: 'unclear-reperfusion', title: 'Reperfusion when the picture is unclear', minutes: 45, questions: ['The pictures disagree', 'What is a core?', 'Does it fit the patient?', 'Which scan decides?', 'What can she gain?', 'Defend it'], summary: W, scenes,
  sources: () => [el('h2', { text: 'Sources and credits' }), el('p', { text: 'For education only. The patients’ stories are invented. The scans are real, from other people, shared without names in the ISLES’24 dataset (CC BY-NC-SA). The software on this page is made for teaching and not for decisions about patients.' }), el('ul', {}, ['2026 guideline for the early management of patients with acute ischemic stroke. Stroke 2026. doi 10.1161/STR.0000000000000513', 'Costalat V, et al. LASTE. N Engl J Med 2024;390:1677-1689. doi 10.1056/NEJMoa2314063', 'Liu J, et al. MILD-MT. N Engl J Med 2026;395:2015-2026. doi 10.1056/NEJMoa2609149', 'Riedel EO, et al. ISLES’24: a real-world longitudinal multimodal stroke dataset. 2024. arxiv.org/abs/2408.11142', 'Martins N, et al. Ghost infarct core. Interv Neurol 2018;7:513-521. doi 10.1159/000490117', 'John S, et al. Core infarct on CT and on CT perfusion. J Cerebrovasc Endovasc Neurosurg 2020;22:8-14. doi 10.7461/jcen.2020.22.1.8'].map(t => el('li', { text: t })))]
});
