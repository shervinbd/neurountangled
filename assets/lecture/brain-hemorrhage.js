/* "The first hours of a brain hemorrhage": 45 minutes for residents who can already run a code stroke. The class runs Rosa's first hour cold, learns to read a bleed,
   to stop it growing and to know whom to call, then runs the same hour again and compares the two. Parts marked off are extras. */
import { start, el } from 'lecture';
import { Scan, preload } from 'scan';
import { code, auto, chart, fit } from 'code';
import { BLEED, GOAL, caseOf, curve, growth } from 'bleed';
import { card, steps, say, sorter, gauge } from 'parts';
const A25 = { dose: 'a' }, G135 = { goal: '135' }, seen = s => s.at.ct != null;

/* The orders that the large button suggests. First everything in turn, as it often goes. Then whatever can start */
const SLOW = [['hx'], ['meds'], ['base'], ['gcs'], ['iv'], ['labs'], ['ct'], ['cta'], ['inr'], ['nic', G135], ['nsgy'], ['pcc', A25], ['vitk'], ['icu']];
const FAST = [['ct'], ['iv'], ['meds'], ['inr'], ['nsgy'], ['nic', G135, seen], ['stopac'], ['pcc', A25, s => seen(s) && s.at.inr != null], ['vitk', null, s => s.st.pcc != null], ['hx'], ['gcs'], ['base'], ['labs'], ['cta', null, seen], ['icu', null, s => s.st.pcc != null && s.st.nic != null]];
const ORDERS = [['Ask', ['hx', 'meds', 'base']], ['Check', ['gcs', 'iv', 'inr', 'labs']], ['Scan', ['ct', 'cta', 'ct2']], ['Treat', ['stopac', 'pcc', 'vitk', 'ffp', 'nic', 'lab']], ['Call', ['nsgy', 'icu', 'fam']]];
const runs = {}, demo = (q, slow, max = 60) => auto('vka', q, { slow, kit: BLEED, max, until: () => false });

const PLAN = ['Plasma, once the lab confirms the INR', 'Vitamin K now, PCC if the bleed grows', 'PCC and vitamin K, and lower the pressure, now', 'Surgery first, then reversal'];
const W = ['Who and when', 'The bleed', 'Reversal and pressure', 'Whom to call'];
const scan = (c, kind, z, title) => { const A = Scan(kind, z, title); c.show('scan', el('div', { class: 'scans' }, A.box)); return A; };

const scenes = [
  { k: 'start', t: 'Before the class', min: 0, notes: `Leave this up while people sit down.

For residents who can already run a code stroke. The course "Lead a code stroke" comes first.

At the end each resident should be able to do one thing: take a new patient with a brain hemorrhage, stabilize, reverse, and decide whom to call.

The plan: the class runs Rosa's first hour cold. Then you teach how to read a bleed, how to stop it growing, and who needs a surgeon. Then they run the same hour again and see both runs side by side. A new patient comes last.

The large button always does the next thing. In the live run the class calls the orders and you press them.

Pen, Board and Ask are at the bottom. "Make it yours" adds your own slides, points and questions, and your hospital's own PCC dose and phone numbers.

Short of time: leave out "What helps today" and "Measure it". Those save six minutes.`,
    run(c) {
      c.patient('rosa'); c.page('The first hours of a brain hemorrhage', c.p('One patient, twice. The first time without help.'));
      const box = el('div'); c.add(box); const draw = () => box.replaceChildren(c.polls ? c.joinBox() : ''); draw();
      const foot = () => c.go('Begin', () => c.go_(1), !c.polls && c.alt('Start polls', async () => { try { await c.openPolls(); draw(); foot(); } catch { box.replaceChildren(c.p('The polls are not answering. Raised hands work too.', 'why')); } }), c.alt('Make it yours', c.mine)); foot();
    } },

  { k: 'alert', t: 'She stopped making sense', q: 1, min: 2, notes: `Rosa is 78. An hour ago she stopped making sense and her left hand stopped working. Her daughter drove her in. She has atrial fibrillation.

Examine her with the class. Ask for the localization in one sentence: right parietal and occipital, because of the lost left half of vision and the neglect. The arm is only a little weak.

Nothing here tells a hemorrhage from an ischemic stroke. Headache, vomiting, a very high pressure and early drowsiness make a hemorrhage more likely, but only the CT decides.

Then the vote. "Suppose the CT shows blood and the INR is 3.4. What do you do first?" The answer stays hidden, because the question comes back.`,
    run(c) {
      c.patient('rosa', 'whole'); const R = o => () => c.room()?.run(o); c.page('Rosa, 78. She stopped making sense an hour ago', c.p('You meet her at the door.'));
      c.add(c.acts([{ t: 'Hear the handoff', see: 'Warfarin for atrial fibrillation. 186/105', run: R({ view: 'whole', then: [[null, 'Nurse', 'Her daughter drove her in. She takes warfarin for atrial fibrillation. Pressure 186 over 105.']] }) }, { t: 'Call her name', see: 'Drowsy. Wakes to voice', run: R({ asks: 'Rosa? Open your eyes.', do: ['loud'] }) }, { t: 'Test her visual fields', see: 'She misses everything on the left', run: R({ asks: 'How many fingers?', do: ['field', 'B'] }) }, { t: 'Hold up the left arm', see: 'It drifts down', run: R({ asks: 'Hold your arm up. Do not let it drop.', do: ['arm', 'L'] }) }], true));
      c.go('What is your plan?', () => { c.page('The CT shows blood. INR 3.4', c.p('Lobar, 14 mL. Pressure 186/105, one hour from the start. What first?')); c.poll({ id: 'plan', q: 'Rosa, 78, on warfarin. Lobar hemorrhage of 14 mL, INR 3.4, pressure 186/105, one hour from onset. What first?', o: PLAN, a: 2, hold: 1 }); });
    } },

  { k: 'first', t: 'Run her first hour', q: 1, min: 4, pre: () => preload('ich-vka'), notes: `The class leads and you press. One minute takes three seconds.

The nurse, the scanner and the phone can work at the same time. Do not say so. The green band under the lanes is a systolic pressure of 130 to 140, and the line is hers.

If an order is unsafe or in the wrong order, the pharmacist or the nurse says so. Vitamin K before the PCC is one example.

Stop after about four minutes with "End". The run is kept for later.

If nobody speaks, the large button suggests one order at a time. That is a common way to do it, and it is slow.

At the end ask: "What was she waiting for?"`,
    run(c) {
      c.page('You lead');
      code(c, { id: 'vka', kit: BLEED, orders: ORDERS, script: SLOW, slow: true, end(run) { runs.first = run; const v = run.marks.rev; c.page('What was she waiting for?', c.p('Every empty stretch is time in which she can bleed.')); c.add(c.why(v == null ? 'Her warfarin has not been reversed.' : `Reversal started ${Math.round(v)} minutes after she arrived.`, v == null ? 'Keep this run. She gets a second chance.' : 'What could have started earlier? Keep this run for later.')); c.next(); } });
    } },

  { k: 'place', t: 'Where is it, and why?', q: 2, min: 4, pre: () => preload('ich-deep', 'ich-apl', 'hem-c2', 'ich-vka'), notes: `Four real CT scans. For each: where is it, what is the likeliest cause, and does this patient need a search for a malformation? Let the class answer before you show it.

1. Man, 64, long-standing hypertension. Left putamen, deep. Small vessel disease from hypertension is the likeliest cause.
2. Woman, 81. Right temporal and parietal lobes. At this age, a lobar bleed raises the question of cerebral amyloid angiopathy. CT cannot prove it. MRI looks for small bleeds at the surface.
3. Man, 31, severe hypertension. Deep, but young. Do not stop at the pressure.
4. Rosa. Lobar, with blood in the back horn of the ventricle. Warfarin makes a bleed grow. It is not always why it started, so amyloid stays on the list.

Who needs acute CT angiography, with CT venography considered (2026 guideline): lobar and under 70, deep or posterior fossa and under 45, or deep or posterior fossa, 45 to 70, without a history of hypertension. A CT angiogram in the first hours can also show the spot sign, which predicts growth, in any patient.

The patients' stories are invented. The scans are real, from other people.`,
    run(c) {
      const S = (k, z, t) => () => scan(c, k, z, t); c.page('Where is it, and why?');
      c.reveal([{ t: 'Man, 64. Hypertension for years', run: S('ich-deep', 12, 'Man, 64'), see: 'Deep: left putamen. Small arteries damaged by pressure' }, { t: 'Woman, 81', run: S('ich-apl', 13, 'Woman, 81'), see: 'Lobar. At her age, think of amyloid angiopathy' }, { t: 'Man, 31. Severe hypertension', run: S('hem-c2', 10, 'Man, 31'), see: 'Deep, but under 45: search for a malformation' }, { t: 'Rosa, 78, on warfarin', run: S('ich-vka', 20, 'Rosa'), see: 'Lobar, and into the ventricle. Warfarin makes it grow' }], () => { c.fill(0, '78, warfarin. Began one hour before she arrived.'); c.next(); });
    } },

  { k: 'size', t: 'Measure it', q: 2, min: 3, pre: () => preload('hem-c9'), notes: `The number every surgeon asks for first. A times B times C, divided by 2, in centimeters gives milliliters.

A is the longest line across the clot on the slice where it is largest. B is the widest line at a right angle to A. C is the height: count the slices and multiply by their thickness. A slice with more than three quarters of the largest area counts as one, a quarter to three quarters counts as half, and less counts as zero.

Here: A 5.9, B 3.8, C 3.0. That is 67, and half of it is 34 mL.

The common mistake is to forget to divide by 2. The other is to count every slice in full.

The same clot, traced slice by slice with a computer, is 41 mL. The rule is quick and rough, and less exact for irregular clots. What matters is on which side of 30 mL you are, because surgery in lobar bleeds is studied from there. Say "about 35".`,
    run(c) {
      const A = scan(c, 'hem-c9', 19, 'Slices of 5 mm'), a = [19, 'A', [[246.5, 203.5], [281.5, 310.5]], '#ffb81f'], b = [19, 'B', [[244.6, 288.8], [313.4, 266.3]], '#7fd6c2']; c.page('A × B × C ÷ 2');
      c.reveal([{ t: 'A: the longest line', show: () => { A.go(19); A.rule([a]); }, see: '5.9 cm' }, { t: 'B: at a right angle to A', show: () => { A.go(19); A.rule([a, b]); }, see: '3.8 cm' }, { t: 'C: slices times thickness', see: '3.0 cm. Small end slices count half, or not at all' }], () => c.go('How many milliliters?', () => { c.page('A 5.9, B 3.8, C 3.0 cm'); c.poll({ id: 'size', q: 'A 5.9 cm, B 3.8 cm, C 3.0 cm. How large is this hemorrhage?', o: ['About 17 mL', 'About 34 mL', 'About 67 mL', 'About 135 mL'], a: 1, whyb: '67, then divide by 2.', why: 'Traced by computer, it is 41 mL. The rule is quick and rough. Say “over 30”.', after: () => { c.fill(1, 'Rosa: lobar, 14 mL, into the ventricle.'); c.next(); } }); }));
    } },

  { k: 'race', t: 'What are you racing?', q: 3, min: 3, notes: `Rosa's clot in three versions of the same hour. Ask the class to draw the lines with a finger before each one appears.

Say clearly that these curves come from the simulation. They show the direction, not a measurement.

What was measured: in 103 people scanned within 3 hours of the start, the bleed had grown clearly in 26% one hour later, and in another 12% by 20 hours (Brott, 1997).

How long it can go on: in 640 people in surgical trials, most with large hemorrhages, 68% of the bleeds had stopped growing within 12 hours of the first CT and 91% within 24 hours (Ziai, 2024). The curves shown here cover only the first 5 hours.

In 853 people who bled on anticoagulants, almost all on warfarin, growth was seen in 18% of those who had an INR under 1.3 and a systolic under 160 four hours after admission, and in 44% of those who did not reach both (Kuramatsu, 2015). That is an observation, not a trial. People who were treated fast may also have been different.

The point: brain that is already destroyed does not come back. The part you can still change is the growth, and most of that happens in the first hours.`,
    run(c) {
      const none = demo([], false, 300).run.hist, long = q => demo(q[0], q[1], 300).run.hist, G = growth([['No treatment', none, 'a'], ['One after another', long([SLOW, true]), 'b'], ['Everything at once', long([FAST, false]), 'c']], 300, 30);
      c.show('grow', G.box); c.page('14 mL, and not finished', c.p('Three versions of the same hour, from the simulation.'));
      c.reveal([{ t: 'Nobody treats her', show: () => G.show('a'), see: 'It nearly doubles, and she gets harder to wake' }, { t: 'One step after another', show: () => G.show('b'), see: 'It stops, but later' }, { t: 'Everything at once', show: () => G.show('c'), see: 'It barely grows' }, { t: 'How often do real bleeds grow?', see: 'In 26 of 100 within an hour of the first scan, in one early study' }], () => c.next());
    } },

  { k: 'reverse', t: 'Which drug, which antidote?', q: 3, min: 3, notes: `For each card the class calls the column. Then show it.

Warfarin, INR 3.4: PCC and vitamin K 10 mg IV. The PCC works within minutes and wears off, and the vitamin K keeps the INR down afterward. Give it right after the PCC. PCC is preferred over plasma from an INR of 2.0. Between 1.3 and 1.9 a small dose may be reasonable.
Apixaban this morning: PCC, about 50 units/kg. The support is weak (class 2b), because there is no trial that shows better function. Andexanet has been off the US market since December 2025.
Dabigatran: its own antibody, idarucizumab 5 g.
Heparin drip: protamine.
Aspirin: nothing, and no platelets. In PATCH, people given platelets did worse. The exception is an emergency craniotomy.
No blood thinner: nothing.

If a direct oral anticoagulant was swallowed within the past few hours, activated charcoal may be reasonable in somebody who can swallow safely.

Then the dose for Rosa. INR 3.4 means 25 units/kg. At 64 kg that is 1,600 units. Some hospitals use a fixed dose, so follow yours. Do not wait for the INR if it is slow. Aim to start within 60 minutes of arrival.`,
    run(c) {
      const S = sorter(['PCC', 'Its own antidote', 'No antidote'], 'She bleeds. What does she get?'); c.show('sort', S.box); c.page('Reverse it, with what?'); const T = (t, n, see) => ({ t, see, run: () => S.ask(t), show: () => S.put(t, n) });
      c.reveal([T('Warfarin, INR 3.4', 0, 'PCC, then vitamin K 10 mg IV'), T('Apixaban this morning', 0, 'PCC, about 50 units/kg. Weaker evidence'), T('Dabigatran', 1, 'Idarucizumab 5 g'), T('Heparin drip', 1, 'Protamine'), T('Aspirin', 2, 'No platelets, unless for emergency surgery'), T('No blood thinner', 2, 'PCC would only add a risk of clots')], () => c.go('Order it for Rosa', () => { c.show('quote', card('Rosa', '64 kg. INR 3.4', 'For an INR of 2 to under 4, the label gives 25 units/kg.')); c.page('Say the order aloud'); c.poll({ id: 'dose', q: 'Rosa weighs 64 kg and her INR is 3.4. Which order is right?', o: ['Four-factor PCC 1,600 units', 'PCC 1,600 units, then vitamin K 10 mg IV', 'Vitamin K 10 mg IV, then wait', 'Four units of plasma'], a: 1, whyb: 'Both.', why: 'PCC corrects the INR within minutes. Without vitamin K, it rises again within a day.' }); }), true);
    } },

  { k: 'press', t: 'How low, how fast?', q: 3, min: 2, notes: `One gauge, three patients. Ask for the target first.

Rosa, 186: down to 130 to 140, reached within 30 to 60 minutes, and held there without swings. For everyone who arrives between 140 and 220 this is class 1.
Man, 232: more careful. A slower way to 130 to 140, or a first fall of less than 30%, to about 160 to 180 (class 2a).
A large or severe bleed, or one that needs surgery: the same 130 to 140 can be reasonable, but the support is weaker.

Do not push below 130. In ATACH-2, the strictly treated group came close to 120 and had more kidney injury, without better recovery. The line to remember: lower it, then hold it.

Use a drip that can be adjusted. Nicardipine or clevidipine are usual.

Compare with ischemic stroke, where the pressure is usually left alone below 220/120 without treatment. This is why the CT comes first.`,
    run(c) {
      const G = gauge('Rosa', '186/105'); c.show('gauge', G.box); c.page('How low, how fast?'); const T = (t, at, lo, hi, text, see) => ({ t, see, run: () => { G.clear(); G.at(...at); }, show: () => G.limit(lo, hi, text) });
      c.reveal([T('Rosa: 186', [186, '186/105', 'Rosa'], 130, 140, '130–140', '130 to 140, within 30 to 60 minutes'), T('Another patient: 232', [232, '232/126', 'Man, 64'], 160, 180, '160–180 first', 'First to about 160 to 180, then slowly on'), T('The drip is on. Now 124', [124, '124/70', 'Rosa, 40 minutes later'], 130, 140, '130–140', 'Too low. Turn the drip down')], () => { c.fill(2, 'PCC and vitamin K. Systolic 130 to 140, and hold.'); c.next(); });
    } },

  { k: 'surgeon', t: 'Who needs the surgeon now?', q: 4, min: 4, pre: () => preload('ich-lobar', 'ich-cereb', 'ich-deep'), notes: `Call neurosurgery about every one of these within an hour of arrival. The question is what they can offer.

1. Woman, 68, independent. Right frontal lobe, 52 mL, coma scale 11, two hours in. Remove it. Lobar, 30 to 80 mL, coma scale 5 to 14, under 80, independent before: minimally invasive removal within 24 to 48 hours is class 1 for better function. A craniotomy with image guidance within 24 hours is the other route.
2. Man, 59. Blood has broken into the ventricle, fluid is backing up, and he went from talking to a coma scale of 7. The clot is not the target. The blocked fluid is. He needs a drain now, and an airway. The picture is one slice from another person.
3. Man, 64. Deep, 13 mL, awake. No operation. Pressure and close watching.

Then the vote: man, 73. Cerebellum, 17 mL, awake. He looks fine. That is the trap. At 15 mL or more, or with a squeezed brainstem, blocked fluid, or a decline, urgent removal is recommended to save life. Whether it improves function is not known. A drain alone may not be enough and can be harmful when the space around the brainstem is closed.

Rosa: 14 mL, lobar, awake. Below the 30 mL of the trials. No operation today, but the surgeon should know her.

The cerebellar scan was made for teaching: a hemorrhage was drawn into a real CT.`,
    run(c) {
      const S = (k, z, t) => () => scan(c, k, z, t); c.page('What can the surgeon offer?');
      c.reveal([{ t: 'Woman, 68. Independent. 52 mL, coma scale 11', run: S('ich-lobar', 15, 'Woman, 68'), see: 'Remove the clot, within a day or two' }, { t: 'Man, 59. Was talking. Now coma scale 7', run: () => c.show('vent', el('div', { class: 'pic' }, el('div', { class: 'slice', role: 'img', 'aria-label': 'One CT slice with bright blood in the left side ventricle' }))), see: 'A drain now. Blood is blocking the ventricles' }, { t: 'Man, 64. 13 mL, awake', run: S('ich-deep', 12, 'Man, 64'), see: 'No operation. Pressure, and watch him' }], () => c.go('One more: vote', () => {
        S('ich-cereb', 6, 'Man, 73. Dizzy, cannot sit')(); c.page('Man, 73. Awake and talking', c.p('17 mL. Fourth ventricle squeezed.')); c.poll({ id: 'cereb', q: 'Man, 73. Cerebellar hemorrhage of 17 mL, fourth ventricle squeezed, coma scale 14. What do you ask for?', o: ['Stroke unit, and a CT tomorrow', 'Intensive care, surgery if he gets worse', 'A ventricular drain only', 'Urgent surgery to remove it'], a: 3, whyb: 'Before he gets worse.', why: 'From 15 mL, removal is recommended to save life. Coma is too late.' });
      }));
    } },

  { k: 'day', t: 'What helps today?', q: 4, min: 3, notes: `Seven orders that somebody will suggest tonight. The class calls the column.

Today:
Compression sleeves on the legs, from the first day. They reduce clots (CLOTS 3).
A swallow screen before anything by mouth, tablets included.
Also treat fever, if she has one.

Later, or only if:
Low-dose heparin: at 24 to 48 hours, once the clot is stable.
Antiseizure drug: only after a seizure, or when an EEG shows one.
A new do-not-resuscitate order: not on day one, unless the patient had decided this before. Wait at least 48 hours. An early order makes death more likely by itself.

No:
Dexamethasone. No benefit, more infections.
Platelets because of aspirin.

And the bed: a stroke unit or neurological intensive care, not a general ward.`,
    run(c) {
      const S = sorter(['Today', 'Later, or only if', 'No'], 'Should Rosa get this tonight?'); c.show('sort', S.box); c.page('Today, later, or no?'); const T = (t, n, see) => ({ t, see, run: () => S.ask(t), show: () => S.put(t, n) });
      c.reveal([T('Leg compression', 0, 'From day one'), T('Swallow screen', 0, 'Before any tablet'), T('Low-dose heparin', 1, 'After 24 to 48 hours'), T('Levetiracetam', 1, 'Only after a seizure'), T('Dexamethasone', 2, 'Harm, no benefit'), T('Platelets', 2, 'Not for aspirin alone'), T('New do-not-resuscitate order', 1, 'Not before 48 hours')], () => c.next(), true);
    } },
  { k: 'family', t: '“Should we let her go?”', off: 1, q: 4, min: 3, notes: `Rosa's daughter asks this in the first hour. One resident answers, a colleague plays the daughter. One minute.

Listen for: we do not know yet. The first days tell us more than the first hour. We treat her fully now, and we will talk again on a set day. Did she ever say or write what she wants?

If there is an earlier directive, follow it.

Avoid a number for survival in the first hour. The scores were made from groups in whom care was often limited early, so they can predict worse than what full care gives.`,
    run(c) { c.show('quote', card('Rosa’s daughter', '“She would hate to be a burden. Should we let her go?”', 'She has been here for 50 minutes.')); const T = c.timer(60); T.box.classList.add('low'); c.page('You have one minute', T.box); c.go('Start the minute', () => { T.start(); c.go('What did you hear?', () => { T.stop(); c.add(c.acts(['“We do not know yet”', '“We treat her fully for now”', '“Did she ever write down what she wants?”', '“We talk again on ...”'].map(t => ({ t, see: 'Heard' })), true)); c.next(); }); }); } },

  { k: 'again', t: 'Back to Rosa: what first?', q: 5, min: 2, notes: `The same question. With phones, both votes stand side by side.

Go through the wrong answers.
Plasma after the lab: the bedside INR takes minutes, and plasma has to be thawed. In INCH, the INR was down to 1.2 or less within three hours in 9% with plasma and in 67% with PCC.
Vitamin K and wait: it takes hours. Growth happens now.
Surgery first: 14 mL is under the size that was studied, and nobody opens the skull at an INR of 3.4.

Then: "Which of these things can happen at the same time?" All of them. That is the plan for the next run.`,
    run(c) {
      c.patient('rosa', 'whole'); c.page('What first, now?', c.p('Lobar, 14 mL, INR 3.4. Pressure 186/105.')); c.poll({ id: 'plan2', prior: 'plan', q: 'Rosa again: lobar hemorrhage of 14 mL, INR 3.4, pressure 186/105, one hour from onset. What first?', o: PLAN, a: 2, whyb: 'All of it, now.', why: 'Plasma is slow, vitamin K alone takes hours, and 14 mL is not a surgical clot.' });
    } },

  { k: 'second', t: 'Run it again', q: 5, min: 5, pre: () => preload('ich-vka'), notes: `The same patient, the same clock. Choose a new leader and give them 20 seconds to share out the work.

The goals of the national measures: CT within 25 minutes, reversal and the first pressure drug within 60, and 130 to 140 within half an hour of that drug. A fast team is much quicker than that.

When the CT comes, the clock waits and the class says where the blood is.

What fast looks like: CT and IV in the first minute. Warfarin named and a bedside INR on the way. PCC ordered while she is still in the scanner room. The drip starts as soon as blood is seen. Neurosurgery is called before the report.

If nobody speaks, the large button suggests everything that can start now.`,
    run(c) {
      c.page('Who does what?');
      code(c, { id: 'vka', kit: BLEED, orders: ORDERS, script: FAST, deep: true, end(run) { runs.second = run; const m = run.marks; c.page('Is she safe for now?'); c.add(c.why(m.rev == null ? 'Her warfarin is not reversed yet.' : `Reversal at ${Math.round(m.rev)} minutes.`, m.range == null ? 'Her pressure is not in the range yet.' : `Pressure in range ${Math.round(m.range)} minutes after the drug.`)); c.next(); } });
    } },

  { k: 'compare', t: 'What did you gain?', q: 5, min: 3, notes: `Both hours on the same scale. Ask what changed the most.

The volume comes from the simulation. A few milliliters look like little. In real patients each extra milliliter goes with a worse outcome, and a clot that stops at 15 instead of 25 can be the difference between waking up and not.

If a run was stopped early, or you jumped here, the screen uses an example and says so.

Ask: "Where is the PCC in our hospital, and who can release it at 3 in the morning?" That is the best thing to take home.`,
    run(c) {
      const own = [!!runs.first, !!runs.second], A = runs.first || demo(SLOW, true).run, B = runs.second || demo(FAST).run, M = Math.max(60, ...[A, B].map(r => Math.ceil(r.now / 15) * 15)), sec = (t, r, mine) => el('section', {}, el('div', { class: 'head' }, el('h2', { text: t + (mine ? '' : ' (example)') }), GOAL.map(([k, t, g]) => { const v = r.marks[k]; return el('span', { class: v == null ? '' : v <= g ? 'ok' : 'late', text: { img: 'CT', rev: 'Reversal', bpstart: 'Drip', range: 'In range' }[k] }, el('b', { text: v == null ? '–' : `${Math.round(v)} min` })); })), chart({ ...r, now: null }, M, .8), curve(r, M));
      c.show('runs', el('div', { class: 'runs' }, sec('First run', A, own[0]), sec('Second run', B, own[1]))); const box = document.querySelector('.runs'); for (const s of box.children) fit(s.querySelector('.lanes'), (box.clientHeight - 45) / 2 - s.children[0].offsetHeight - s.lastChild.offsetHeight - 40);
      c.page('What made the difference?'); const d = k => A.marks[k] != null && B.marks[k] != null ? Math.round(A.marks[k] - B.marks[k]) : null, T = v => v == null ? 'Not reached in both runs' : v > 0 ? `${v} minutes sooner` : v < 0 ? `${-v} minutes later` : 'At the same time';
      c.reveal([{ t: 'Reversal', see: T(d('rev')) }, { t: 'The first pressure drug', see: T(d('bpstart')) }, { t: 'Her bleed at the end, in the simulation', see: `${A.vol.toFixed(1)} mL, and ${B.vol.toFixed(1)} mL. It was 14` }], () => c.next());
    } },

  { k: 'call', t: 'Call the neurosurgeon', q: 6, min: 3, notes: `One resident calls. You are the neurosurgeon, busy. One minute.

Press each line when you hear it, then show the example. The first sentence should hold the question.

Then push back.
1. "Why PCC? Plasma is cheaper." It takes minutes, a tenth of the volume, and it works more often.
2. "130? You will starve her brain." In small and medium bleeds, lowering the systolic under 150 did not change the blood flow around the clot. The kidneys are what suffers when it goes far below 130.
3. "Fourteen milliliters. Why are you calling me?" Because she may grow, blood has reached the ventricle, and you want the plan now: when to scan again and what would make you operate.`,
    run(c) {
      c.patient('rosa', 'whole'); const T = c.timer(60); T.box.classList.add('low'); c.page('You have one minute', T.box); const H = ['What you want', 'Who she is, and when', 'The bleed: place, size, ventricles', 'What you gave, and when', 'What would change the plan']; c.add(c.acts(H.map(t => ({ t, see: 'Heard' }))));
      c.go('Start the minute', () => { T.start(); c.go('One way to say it', () => { T.stop(); c.show('card', steps([[H[0], '“I need you to look at a scan and agree when we would operate.”'], [H[1], '“Rosa is 78 and independent. It began at 9. She takes warfarin.”'], [H[2], '“Right parieto-occipital, 14 mL, into the back horn. Coma scale 14. No hydrocephalus.”'], [H[3], '“INR was 3.4. PCC and vitamin K are in. Systolic is 136 on nicardipine.”'], [H[4], '“If she gets sleepier or it grows past 30, I scan and call you again.”']])); c.go('Push back', () => {
        const Q = t => () => c.show('quote', card('Neurosurgeon', `“${t}”`)); c.page('Defend it'); c.reveal([{ t: 'Why PCC? Plasma is cheaper', run: Q('Why PCC? Plasma is cheaper.'), see: 'Minutes instead of an hour, and it corrects the INR more often' }, { t: 'You will starve her brain', run: Q('130? You will starve her brain.'), see: 'Flow around the clot did not fall in studies. Just stop at 130' }, { t: 'Fourteen milliliters. Why call me?', run: Q('Fourteen milliliters. Why are you calling me?'), see: 'It may grow, and it has reached the ventricle' }], () => { c.fill(3, 'Neurosurgery and intensive care. CT if she changes.'); c.next(); });
      }); }); });
    } },

  { k: 'final', t: 'A new patient', q: 6, min: 3, pre: () => preload('ich-xa'), notes: `No help this time. Two minutes in pairs, then the vote.

Omar, 71. Found on the bathroom floor at 10:00, last seen well at 7:00, now 11:05. Weak left arm and leg, looks to the right. Coma scale 13. 196/106. He took apixaban at 7:00 and never misses a dose. INR 1.3. 92 kg.

CT: right basal ganglia, 9 mL. If somebody calls blood in the ventricles: the two bright spots at the back are calcium in the choroid plexus, which is normal. Blood would settle as a level or fill the horn.

Answer: PCC, about 50 units/kg (4,600 units), pressure to 130 to 140, intensive care. Call neurosurgery within the hour, so that they know him if it grows into the ventricle. No clot removal: deep and 9 mL.

Wrong answers. INR 1.3 says nothing about apixaban. Vitamin K does nothing for it. Idarucizumab is for dabigatran.

Be honest about the evidence: PCC for apixaban is class 2b. It improves clotting on paper, and nobody has shown better recovery.

Ask one pair: "What would make you call the surgeon again tonight?" Sleepier, a slower pulse with a rising pressure, or wider ventricles on the next CT.`,
    run(c) {
      [0, 1, 2, 3].forEach(n => c.clear(n)); c.patient('omar', 'whole'); const R = o => () => c.room()?.run(o), T = c.timer(120), see = () => scan(c, 'ich-xa', 17, 'Omar’s CT'); T.box.classList.add('low'); c.page('Omar, 71. Found on the bathroom floor', el('div', { class: 'side' }, c.p('In pairs: stabilize, reverse, and whom do you call?'), T.box));
      c.add(c.acts([{ t: 'Hold up the left arm', see: 'It drifts. Coma scale 13', run: R({ asks: 'Hold your arm up. Do not let it drop.', do: ['arm', 'L'] }) }, { t: 'Last well?', see: '7:00. It is now 11:05', run: R({ view: 'whole', then: [[null, 'His wife', '“He was fine at seven. I found him at ten.”']] }) }, { t: 'Blood thinners?', see: 'Apixaban, at 7:00 today', run: R({ view: 'whole', then: [[null, 'His wife', '“Apixaban. He took it at seven. He never misses it.”']] }) }, { t: 'Numbers', see: '196/106, INR 1.3, 92 kg', run: R({ view: 'whole', then: [[null, 'Nurse', 'Pressure 196 over 106. INR 1.3. He weighs 92 kilos.']] }) }, { t: 'CT', see: 'Look, and describe it', run: see }], true));
      c.go('Start two minutes', () => { T.start(); c.go('Vote', () => { T.stop(); see(); c.page('Omar: your plan?', c.p('Right basal ganglia, 9 mL.')); c.poll({ id: 'final', q: 'Deep hemorrhage, 9 mL. Apixaban 4 hours ago, INR 1.3, pressure 196/106. Your plan?', o: ['Pressure only: INR 1.3 needs no reversal', 'Vitamin K, pressure to 130–140, stroke unit', 'PCC, pressure to 130–140, call neurosurgery', 'Idarucizumab, then remove the clot'], a: 2, whyb: 'PCC, about 50 units/kg.', why: 'The INR does not measure apixaban. The surgeon should know him before it grows.', after: () => { c.fill(0, '71. Last well 7:00. Apixaban at 7:00.'); c.fill(1, 'Right basal ganglia, 9 mL. Ventricles clear.'); c.fill(2, 'PCC. Systolic 130 to 140, and hold.'); c.fill(3, 'Neurosurgery and intensive care, now.'); c.next(); } }); }); });
    } },
  { k: 'more', t: 'Another first hour', off: 1, q: 6, min: 5, notes: `Four more patients from the simulator, for a class that wants more. Each needs something different, so do not name it.

The class leads and you press. The simulator on the site runs the whole first day and reviews every step with its sources.`,
    run(c) {
      c.show('quote', card('Four patients', 'Whom do you take?')); c.page('Choose a patient'); const L = [['deep', 'Man, 64. Cannot move his right side. 232/126'], ['lobar', 'Woman, 68. Found in the garden, drowsy. 204/110'], ['apl', 'Woman, 81. Weak left side, a stent 6 weeks ago. 188/100'], ['cereb', 'Man, 73. Dizzy, cannot stand. 178/96']], play = id => { c.page(L.find(x => x[0] === id)[1].split('. ').slice(0, 2).join('. ')); code(c, { id, kit: BLEED, orders: [['Ask', ['hx', 'meds', 'base']], ['Check', ['gcs', 'iv', 'inr', 'labs']], ['Scan', ['ct', 'cta', 'ct2']], ['Treat', ['nic', 'lab', 'pcc', 'plt', 'air', 'dex']], ['Call', ['nsgy', 'evd', 'mis', 'post', 'icu', 'fam']]], script: [], deep: true, end() { c.page('What did this one need?', c.p(caseOf(id).teach)); c.next(c.alt('Another one', c.again)); } }); };
      c.add(el('ul', { class: 'acts' }, L.map(([id, t]) => el('li', {}, el('button', { type: 'button', text: t, onclick: () => play(id) }))))); c.next();
    } },

  { k: 'end', t: 'What to take away', q: 6, min: 1, notes: `Ask four residents for one line each before you show them.

They can run the whole first day of seven patients in "The first day after a brain hemorrhage" on the site.

Questions until the end of the hour.`,
    run(c) {
      c.show('card', steps([['It is still growing', 'The first hour decides how large it gets.'], ['Name the drug, then its antidote', 'Warfarin: PCC and vitamin K. A normal INR does not clear apixaban.'], ['130 to 140, and hold', 'Lower it within the hour. Not below 130.'], ['Call early', 'Lobar and over 30 mL, cerebellar, or blocked ventricles: the surgeon can change the outcome.']])); c.page('Stop it growing. Then make the call', c.p('Seven first days are free to run on your own.'), el('h2', { text: 'neurountangled.com' }), c.p('“The first day after a brain hemorrhage”')); c.go('Back to the start', () => c.go_(0), c.alt('Open the simulator', () => window.open(c.SIMS + 'ich-first-day/', '_blank')));
    } }
];

start({ id: 'brain-hemorrhage', title: 'The first hours of a brain hemorrhage', minutes: 45, questions: ['The door opens', 'Read the bleed', 'Stop it growing', 'Who needs a surgeon?', 'Back to Rosa', 'Decide and call'], summary: W, scenes,
  sources: () => [el('h2', { text: 'Sources and credits' }), el('p', { text: 'For education only. All patients are invented. The scans come from other people, shared without names in an open research dataset, except the cerebellar hemorrhage, which was drawn into a real CT. How a bleed grows on the board is a model. Task times are typical values, not those of your hospital.' }), el('ul', {}, ['Ziai WC, et al. 2026 guideline for the management of spontaneous intracerebral hemorrhage. Stroke 2026. doi 10.1161/STR.0000000000000541', 'Ruff IM, et al. 2024 AHA/ASA performance and quality measures for spontaneous intracerebral hemorrhage. Stroke 2024;55:e199-e230. doi 10.1161/STR.0000000000000464', 'Brott T, et al. Early hemorrhage growth in patients with intracerebral hemorrhage. Stroke 1997;28:1-5. doi 10.1161/01.str.28.1.1', 'Ziai WC, Badihian S, et al. Hemorrhage expansion rates before and after minimally invasive surgery for intracerebral hemorrhage. Stroke Vasc Interv Neurol 2024;4:e001165. doi 10.1161/SVIN.123.001165', 'Kuramatsu JB, et al. Anticoagulant reversal, blood pressure levels, and anticoagulant resumption. JAMA 2015;313:824-836. doi 10.1001/jama.2015.0846', 'Steiner T, et al. INCH. Lancet Neurol 2016;15:566-573. doi 10.1016/S1474-4422(16)00110-1', 'Baharoglu MI, et al. PATCH. Lancet 2016;387:2605-2613. doi 10.1016/S0140-6736(16)30392-0', 'Connolly SJ, et al. ANNEXA-I. N Engl J Med 2024;390:1745-1755. doi 10.1056/NEJMoa2313040', 'Pradilla G, et al. ENRICH. N Engl J Med 2024;390:1277-1289. doi 10.1056/NEJMoa2308440', 'CLOTS 3. Lancet 2013;382:516-524. doi 10.1016/S0140-6736(13)61050-8', 'Kcentra prescribing information. CSL Behring, 2024', 'Qureshi AI, et al. ATACH-2. N Engl J Med 2016;375:1033-1043. doi 10.1056/NEJMoa1603460', 'The CT to measure, and the man of 31: PHE-SICH-CT-IDS, CC BY 4.0. Lines added', 'Other CT scans, and the slice with blood in the ventricle: CQ500, CC BY-NC-SA 4.0. Chilamkurthy S, et al. Lancet 2018;392:2388-2396. doi 10.1016/S0140-6736(18)31645-3'].map(t => el('li', { text: t })))] });
