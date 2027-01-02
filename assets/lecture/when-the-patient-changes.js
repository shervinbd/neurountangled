/* "When the patient changes": 45 minutes for nurses and the stroke team. The class works an evening with Marcus in which something changes and nobody is told.
   It learns what to check, what counts as a change, what a nurse can do alone and how to hand it off, then works a second night. A new patient comes last. */
import { start, el } from 'lecture';
import { shift, auto, lanes, tiles } from 'shift';
import { card, steps, say, sorter, gauge } from 'parts';
const runs = {}, W = ['The patient', 'What to watch', 'What I do myself', 'What I say'];
const SWELL = '#neurountangled-bar,#neurountangled-strip,.tabs,header,footer,.lead,.pick,.vtop,#read,#find,label[for=slice],#exam,.side section:not(.patient),#learn>section:not(:first-child),#learn~*,.phead .small,#alarm{display:none!important}body{padding:0!important}#learn>section{padding:14px 20px!important;max-width:none!important}';
const swell = c => c.frame('swell', c.SIMS + 'malignant-edema/', { title: 'A brain that swells after a large infarct', base: 960, css: SWELL });
const hours = (c, h) => { const w = c.frames.swell.win, r = w.document.getElementById('time'); r.value = w.Logic.toSlider(h); r.dispatchEvent(new w.Event('input', { bubbles: true })); };
const BEFORE = ['Give them with a sip of water', 'Crush them into applesauce', 'Nothing by mouth until the swallow screen', 'Ask his wife whether he chokes'];

const scenes = [
  { k: 'start', t: 'Before the class', min: 0, notes: `Leave this up while people sit down.

For nurses, nurse practitioners and everyone on the stroke team. No other course is needed first.

At the end each person should be able to do one thing: notice a change, do what they can do alone, and hand it off in under a minute.

One patient carries the course. The class works an evening with Marcus, and later a second night. In each of them something changes at a time that nobody is told. The board shows only what somebody has checked.

The large button always does the next thing. In the shifts the class calls the checks and you press them.

Your hospital's own orders win over this course. Under "Make it yours" you can add your phone numbers, your limits and your own points.

Short of time: leave out "The evening tablets" and "One number, four limits".`,
    run(c) {
      c.patient('marcus'); c.page('When the patient changes', c.p('Two shifts. Something will change, and nobody will tell you when.'));
      const box = el('div'); c.add(box); const draw = () => box.replaceChildren(c.polls ? c.joinBox() : ''); draw();
      const foot = () => c.go('Begin', () => c.go_(1), !c.polls && c.alt('Start polls', async () => { try { await c.openPolls(); draw(); foot(); } catch { box.replaceChildren(c.p('The polls are not answering. Raised hands work too.', 'why')); } }), c.alt('Make it yours', c.mine)); foot();
    } },

  { k: 'meet', t: 'You take over Marcus', q: 1, min: 3, notes: `Marcus is 55. Sudden loss of speech and weakness on the right at 13:00 today. Tenecteplase at 14:00. The artery could not be opened. It is 19:00, and you take over.

Press the handoff first. Ask: "What is missing?" Nothing was said about how he looks when he is well for him. That is the baseline, and nobody can hand it to you. You have to see it yourself, together with the nurse who is leaving.

Then examine him with the class. Say each finding aloud, because the class will need it: he is awake and follows with his eyes, he says nothing, his right arm barely moves, his right leg drifts down. NIHSS 14.

The most important one for tonight: he is awake. His silence is aphasia. Later somebody will confuse the two.`,
    run(c) {
      c.patient('marcus', 'whole'); const R = o => () => c.room()?.run(o); c.page('Marcus, 55. It is 19:00', c.p('Large stroke on the left side of the brain. Tenecteplase at 14:00.'));
      c.add(c.acts([{ t: 'Hear the handoff', see: 'Pressure fine, NIHSS 14, “stable”', run: R({ view: 'whole', then: [[null, 'Day nurse', '“Left MCA stroke. Tenecteplase at two. They could not open the artery. NIHSS 14. Pressure is fine. He is stable.”']] }) }, { t: 'Is he awake?', see: 'Yes. He follows you with his eyes', run: R({ asks: 'Good evening, Marcus.', do: ['loud'] }) }, { t: 'Does he speak?', see: 'Not a word. That is aphasia', run: R({ view: 'face', asks: 'What is your name?', then: [[null, 'Marcus', '(He looks at you and says nothing.)']] }) }, { t: 'Hold up the right leg', see: 'It drifts down to the bed', run: R({ asks: 'Hold this leg up.', do: ['leg', 'R'] }) }], true));
      c.go('He is yours now', () => { c.page('“He is stable”', c.why('Stable compared with what?', 'See the baseline yourself, with the nurse who is leaving.')); c.fill(0, 'Marcus, 55. Awake, no words. NIHSS 14.'); c.next(); });
    } },

  { k: 'evening', t: 'Work the evening', q: 1, min: 5, notes: `The class decides, you press. Every action takes minutes, and there is another patient in room 12.

The board shows only what somebody has checked, and how old it is. It does not show Marcus as he is now. Do not say more than that. Do not say that something will happen at a certain time.

The large button suggests what often happens on a busy evening: the pressure is taken more or less on time, and the neuro check waits.

What is hidden: his pressure rises above 180/105 at about 19:50. At 20:40 his right leg stops moving and he holds his head. From 21:00 he is sleepy and vomits. If nobody sees it, the man in the next bed rings at 21:20.

When the call goes out, the shift ends. Then press "Show what was hidden".

Ask only one question afterward: "When could we have known?" Nobody is to blame. The run is kept for later.`,
    run(c) {
      c.page('You have Marcus, and room 12'); shift(c, { id: 'evening', slow: true, end(R, open) {
        runs.evening = R; c.page(R.called ? 'The stroke team is on the way' : 'The shift ends here', c.p('How long has he been like this?')); c.go('Show what was hidden', () => { open(); c.add(c.why('When could you have known?', R.rang ? 'The patient in the next bed noticed first.' : 'Look at the empty space before the first red frame.')); c.next(); });
      } });
    } },

  { k: 'when', t: 'What do you check, and when?', q: 2, min: 4, notes: `First the vote. It is 19:10, and the tenecteplase was at 14:00. How often do you check him?

The times after a thrombolytic, pressure and neuro check together:
Every 15 minutes for 2 hours, until 16:00.
Every 30 minutes for 6 hours, until 22:00.
Every hour until 24 hours, until 14:00 tomorrow.
A pressure above 180/105 is treated, and then checked more often.

Then ask: "What is in a neuro check?" At least five things: is he awake, does he follow, the speech, the arms and legs, the pupils. Compare each with the baseline and not with normal.

The line to remember: a pressure without a neuro check is half a check. On most evenings it is the neuro check that waits.

These times are for the first day after a thrombolytic. Many units use the same times after a thrombectomy, with the groin or wrist and the foot or hand added. Follow your own orders.`,
    run(c) {
      c.show('quote', card('19:10', 'Tenecteplase was at 14:00.', 'He has been on the ward since 16:00. His last check was at 18:30.')); c.page('How often do you check him now?');
      c.poll({ id: 'often', q: 'Tenecteplase at 14:00. It is 19:10. How often do you check pressure and neuro status?', o: ['Every 15 minutes', 'Every 30 minutes', 'Every hour', 'Every 4 hours'], a: 1, whyb: 'Until 22:00.', why: 'Every 15 minutes for 2 hours, every 30 for 6 hours, then hourly to 24 hours.', after: () => c.go('What is in a neuro check?', () => {
        c.show('card', steps([['Awake?', 'Eyes open by themselves, to voice, or only to touch.'], ['Follows and speaks?', '“Close your eyes.” “What is this?”'], ['Arms and legs', 'Both sides, held up, against his baseline.'], ['Face, eyes and pupils', 'Same size, both react, looking where?'], ['And what is new', 'Headache, vomiting, restlessness, a new cough.']])); c.page('Five things, four minutes', c.why('Half a check', 'is a pressure without a neuro check.')); c.fill(1, 'Pressure and neuro check, together, on time.'); c.next();
      }) });
    } },

  { k: 'limits', t: 'One number, four limits', q: 2, min: 3, notes: `194/108, four times. Each time ask: "Do you treat this?" The number is the same, and the answer is not.

1. Marcus tonight, five hours after a thrombolytic. Yes. Keep it at or below 180/105 for 24 hours.
2. Another patient, ischemic stroke, no thrombolytic, no procedure. Usually leave it alone. High pressure helps to feed the brain behind the blockage. Call if it goes above 220/120.
3. A patient with a brain hemorrhage. Yes, and fast. The goal is 130 to 140, reached smoothly.
4. A patient whose artery was opened by thrombectomy. Yes, at or below 180/105. But not too low: pushing the systolic under 140 with drugs in the first three days did harm in trials. 140 is not a floor to defend. If it is 135 on its own and nothing has changed, keep watching and tell the team.

So a pressure is only half an order. Ask at every handoff: "What is the limit for this patient, and until when?"`,
    run(c) {
      const G = gauge('Marcus, five hours after tenecteplase', '194/108'); c.show('gauge', G.box); c.page('Do you treat 194/108?'); const T = (t, who, lo, hi, text, see) => ({ t, see, run: () => { G.clear(); G.at(194, '194/108', who); }, show: () => G.limit(lo, hi, text) });
      c.reveal([T('After a thrombolytic', 'Marcus, five hours after tenecteplase', 100, 180, 'up to 180/105', 'Yes. At or below 180/105, for 24 hours'), T('No thrombolytic, no procedure', 'Woman, 70, ischemic stroke', 100, 220, 'below 220/120', 'Usually not. Call above 220/120'), T('A brain hemorrhage', 'Man, 61, bleeding in the brain', 130, 140, '130–140', 'Yes, soon and smoothly'), T('The artery was opened', 'Woman, 66, after thrombectomy', 100, 180, 'at or below 180/105', 'Yes, to 180/105. Do not push it under 140')], () => { c.add(c.why('Ask at every handoff:', '“What is the limit, and until when?”')); c.next(); });
    } },

  { k: 'spot', t: 'Is this new?', q: 3, min: 5, notes: `The same test twice: first at 19:00, then at 21:00. Ask before each answer: "Is this new?" Let the class point at what they see.

1. The right leg. At 19:00 it drifted to the bed. At 21:00 it does not lift at all. New. This is worth a call by itself.
2. The left arm, his good side. The same both times. A check that finds nothing new is a result. Write it down, because the next person will compare with it.
3. He does not answer. That is not new. He has had aphasia since 13:00. Judge waking by the eyes and by how he reacts, not by the answers.
4. His eyes. At 19:00 they were open. At 21:00 they are closed, and he opens them only when called. New, and the most serious of the four.

How much change is enough? There is no single number. Many units call at 4 points or more on the NIHSS, others at 2. Use yours. But new sleepiness, a new severe headache, vomiting or a larger pupil are enough without any points.

Then what else can look like this: low glucose, a seizure, a sedative, a fever, a pressure that is too low. Check what takes a minute. Do not wait for it before you call.`,
    run(c) {
      const at = (who, o, view = 'whole') => async () => { const me = c.live; c.show('room'); c.room() || await c.frames.room.ready; if (!me()) return; c.room().show(who, view); c.room().run(o); };
      const T = (t, a, b, o, see, view) => ({ t, see, go: 'Now the same at 21:00', run: at(a, o, view), show: at(b, o, view) });
      c.patient('marcus', 'whole'); c.page('19:00 and 21:00: new?');
      c.reveal([T('The right leg', 'marcus', 'marcusSleepy', { asks: 'Hold this leg up.', do: ['leg', 'R'] }, 'New. It does not lift at all'), T('The left arm', 'marcus', 'marcus', { asks: 'And this arm.', do: ['arm', 'L'] }, 'The same. Write that down too'), T('He does not answer', 'marcus', 'marcus', { view: 'face', asks: 'What is your name?', then: [[null, 'Marcus', '(He looks at you and says nothing.)']] }, 'Not new: aphasia. He is awake', 'face'), T('His eyes', 'marcus', 'marcusSleepy', { asks: 'Marcus?', do: ['loud'] }, 'New. He opens them only when called', 'face')], () => { c.add(c.why('New sleepiness', 'counts without points. So does vomiting.')); c.next(); });
    } },

  { k: 'scope', t: 'What can you do alone?', q: 3, min: 4, notes: `Marcus is sleepier and has vomited. The class calls the column for each card.

Do it now, without asking:
Turn him on his side, and have suction ready.
Nothing by mouth.
Check the glucose.
Stop the alteplase, if it is still running. Marcus had tenecteplase, one push, so for him there is nothing to stop. For a patient with an infusion this comes first.

If there is an order for it:
Labetalol for 194/108.
Dextrose for a glucose of 48. Many hospitals have this as a nurse protocol. The guideline says to treat below 60.

Call first:
A head CT. Some hospitals let nurses activate it. Then it moves to the first column.
Aspirin tonight. Not within 24 hours of the thrombolytic, and not before the CT.

Then ask: "Which of these is different in our hospital?" That is the most useful minute of this part. Write the answers on the board.

Do not leave him alone. Send somebody else to make the call if you can, or call from the bedside.`,
    run(c) {
      const S = sorter(['Do it now', 'If there is an order', 'Call first'], 'Marcus is sleepy and has vomited'); c.show('sort', S.box); c.page('What can you do now?'); const T = (t, n, see) => ({ t, see, run: () => S.ask(t), show: () => S.put(t, n) });
      c.reveal([T('On his side', 0, 'And suction in reach'), T('Labetalol, 194/108', 1, 'Yes: above 180/105'), T('Glucose check', 0, 'It can mimic a stroke'), T('Dextrose, glucose 48', 1, 'Often a nurse protocol'), T('Stop the alteplase', 0, 'Before you call'), T('Head CT', 2, 'Or activate it'), T('Aspirin tonight', 2, 'Not for 24 hours')], () => { c.fill(2, 'Side, suction, glucose. Nothing by mouth.'); c.next(); }, true);
    } },

  { k: 'tablets', t: 'The evening tablets', q: 3, min: 2, notes: `Go back an hour in the story. Marcus is awake. His evening tablets are in the cup.

Nothing by mouth until he has passed a swallow screen, and that includes tablets and water. Crushing them into applesauce is still giving them by mouth.

Patients who aspirate often do not cough. His wife cannot see it either.

Ask: "Who does the screen here, and how soon?" It should be somebody trained for it. Repeat it when a patient changes. After tonight, the old result no longer counts.

If he fails: another route for the drugs he cannot miss, and a full swallow assessment.`,
    run(c) {
      c.patient('marcus', 'face'); c.page('His tablets are due', c.p('He is awake. No swallow screen yet.')); c.poll({ id: 'tablets', q: 'Marcus is awake. His evening tablets are due, and nobody has done a swallow screen. What do you do?', o: BEFORE, a: 2, whyb: 'Tablets count.', why: 'Many patients who aspirate do not cough. Screen again after every change.' });
    } },

  { k: 'handoff', t: 'Say it in under a minute', q: 4, min: 4, notes: `First show the bad call and ask what is missing. What changed, since when, compared with what, and what do you want?

Then one nurse makes the call. You are the resident, tired, and you say only "Yes?" One minute. Press each line when you hear it.

Situation comes first, and it is the change: "Marcus is suddenly sleepy and cannot lift his right leg."
Background in one sentence: large stroke, tenecteplase at 14:00.
Assessment: the numbers against the baseline. NIHSS 14 at 19:00, now 18. Pressure 194/108. Glucose 138. "I am worried about bleeding" is an assessment, and nurses may say it.
Request: "I need you here now, and I want a CT."

If the person on the phone says "Let us watch him for an hour", the class answers together: "I am concerned. I am calling the stroke code." Every nurse can do that. Find out before the class how it works in your hospital.`,
    run(c) {
      c.show('quote', card('The phone rings at 21:05', '“Hi, it’s about Marcus in room 9. He’s a bit off. His pressure was a little high before. Could you maybe have a look when you have time?”')); c.page('What is missing?');
      c.reveal([{ t: 'What is missing in this call?', see: 'What changed, since when, compared with what, and what you want' }], () => c.go('Now one of you calls', () => {
        const T = c.timer(60), H = ['The change', 'Who he is, in one sentence', 'Numbers against the baseline', 'What you think', 'What you want, and when']; T.box.classList.add('low'); c.show('quote', card('The resident on call', '“Yes?”')); c.page('You have one minute', T.box); c.add(c.acts(H.map(t => ({ t, see: 'Heard' })), true)); c.go('Start the minute', () => { T.start(); c.go('One way to say it', () => {
          T.stop(); c.show('card', steps([[H[0], '“Marcus is suddenly sleepy, and his right leg no longer moves.”'], [H[1], '“He is 55, with a large left-sided stroke and tenecteplase at 14:00.”'], [H[2], '“NIHSS 14 at seven, now 18. Pressure 194/108. Glucose 138. He vomited.”'], [H[3], '“I am worried that he is bleeding.”'], [H[4], '“I need you here now, and a CT. I am staying with him.”']])); c.page('And if the answer is “Let’s watch him”?', c.why('“I am concerned. I am calling the stroke code.”', 'Everyone on the team can say this.')); c.fill(3, 'The change first. What I want, last.'); c.next();
        }); });
      }));
    } },

  { k: 'swell', t: 'The next day: his brain swells', q: 5, min: 4, pre: swell, notes: `What happened in the evening: the CT showed a small hemorrhage inside the infarct. The pressure was brought down, and he did not need surgery. The next day his NIHSS is 17, and he is awake.

But the infarct is large. Move through the hours and ask each time: "What do you see on the scan, and what do you see in him?"

24 hours: the scan already changes. He looks the same.
36 hours: sleepy. The pupils are still equal. This is the moment to call.
48 hours: hard to wake. One pupil begins to grow.
60 hours: he cannot be woken, and one pupil is large. This is late.

The message: sleepiness comes before the pupil. If you wait for the pupil, you lose hours.

The hours are an example from a model. Real patients differ. In one group of patients with very large infarcts who got worse, two thirds had done so by 48 hours.

Up to the age of 60, removing part of the skull within 48 hours saves lives. That is why the time of your call matters. Over 60 it can still save life, but with much more disability, so the family has to be part of it early.

The scan is real. The infarct and the swelling were added.`,
    run(c) {
      const me = c.live; swell(c); c.show('swell'); const T = (h, t, see) => ({ t, see, run: () => swell(c).then(() => me() && hours(c, h)) }); T(6, '')?.run(); c.page('What do you see first?', c.p('His second day: NIHSS 17, awake.'));
      c.reveal([T(24, '24 hours', 'The scan changes. He looks the same'), T(36, '36 hours', 'He is sleepy. The pupils are equal. Call now'), T(48, '48 hours', 'Hard to wake. A pupil begins to grow'), T(60, '60 hours', 'He cannot be woken. This is late')], () => { c.add(c.why('Sleepiness comes before the pupil.', '')); c.next(); });
    } },

  { k: 'night', t: 'Work the second night', q: 5, min: 4, notes: `The same patient, 30 hours after the stroke. New orders: checks every hour, call above 220/120. He is awake at 19:00, NIHSS 17.

Choose a new leader. Before the first press, ask: "What are we looking for tonight?" Sleepiness.

What is hidden: from 20:40 he is sleepy. The NIHSS rises by one point only, from 17 to 18. From 22:10 he needs strong touch, and at 23:10 the left pupil is larger.

If somebody says "one point is nothing", stop and ask the class. One point for the level of consciousness is the most important point on the scale.

The large button now does what is due on time, and calls at the first change. If the class relies on it, let them. If they want to check more often, better.`,
    run(c) {
      c.page('What are you looking for tonight?'); shift(c, { id: 'night', end(R, open) { runs.night = R; c.page(R.called ? 'Neurosurgery is on the phone' : 'The shift ends here', c.p('How long did he wait this time?')); c.go('Show what was hidden', () => { open(); c.add(c.why('NIHSS 17 to 18.', 'One point, and an emergency. Look at which point it is.')); c.next(); }); } });
    } },

  { k: 'compare', t: 'What made the difference?', q: 5, min: 2, notes: `Both shifts under each other. If a shift was not played, or stopped early, the screen shows an example and says so.

The number to look at is the middle one: for how long did nobody know?

Ask: "What would make this gap smaller on our ward tomorrow?" Take one answer that can start tomorrow. For example: the neuro check is done together by the nurse who leaves and the nurse who comes. Or somebody covers room 12 while the check is due.`,
    run(c) {
      const own = [runs.evening, runs.night], A = own[0]?.called ? own[0] : auto('evening', true), B = own[1]?.called ? own[1] : auto('night', false), sec = (t, R, mine) => el('section', {}, el('h2', { text: t + (mine ? '' : ' (example)') }), tiles(R), lanes(R, true)); c.show('shifts', el('div', { class: 'shifts' }, sec('The evening', A, A === own[0]), sec('The second night', B, B === own[1])));
      c.page('For how long did nobody know?'); const g = R => Math.max(0, Math.round(R.seen - R.began)); c.add(c.why(`${g(A)} minutes, then ${g(B)}.`, 'What would make it shorter on your ward tomorrow?')); c.next();
    } },
  { k: 'groin', t: 'After a thrombectomy', off: 1, q: 5, min: 5, notes: `An extra shift for a class of 60 minutes. Nora is 66. A blocked artery was opened through the right groin, and she is back at 17:00. NIHSS 5. The orders: pressure, groin and foot every 15 minutes.

What is hidden: from 17:35 there is a firm swelling under the dressing, and her back hurts. The pressure falls slowly and the pulse rises. The neuro check stays the same until late, so a team that watches only the brain will miss it.

What to do: press on the site, call, lay her flat, and get the pulse and the pressure again.

Also ask: "And what if the foot is cold?" That is a blocked leg artery. Call at once.`,
    run(c) { c.page('Nora, 66. Her artery is open'); shift(c, { id: 'groin', end(R, open) { c.page('What gave it away?', c.p('Not the neuro check.')); c.go('Show what was hidden', () => { open(); c.add(c.why('The pulse goes up, the pressure goes down.', 'Look under the dressing, and feel the foot.')); c.next(); }); } }); } },
  { k: 'three', t: 'Three small things', off: 1, q: 5, min: 3, notes: `An extra. In the QASC trial, 19 stroke units in Australia either got help to set up nurse-led protocols for three things in the first 72 hours, or only a copy of the guideline.

Fever: measure, and treat above 37.5 °C.
Sugar: measure, and treat a high glucose.
Swallowing: screen before anything by mouth.

After 90 days, 42% in the protocol group were dead or dependent, against 58% in the other. That is about one fewer for every six patients. The number of deaths alone did not differ clearly.

The point: nurses led it, and none of it needed a new drug. Ask which of the three is weakest on your ward.`,
    run(c) { c.show('card', steps([['Fever', 'Measure it. Treat above 37.5 °C, and look for the cause.'], ['Sugar', 'Measure it. Treat under 60 at once. Bring a high one down to 140 to 180.'], ['Swallowing', 'Screen before the first sip or tablet.']])); c.page('Three small things, led by nurses'); c.reveal([{ t: 'How many were dead or dependent after 90 days?', see: '42 of 100 with the protocols, 58 without' }], () => c.next()); } },

  { k: 'final', t: 'A new patient', q: 6, min: 4, notes: `No help this time. Two minutes in pairs: what is new, what do you do, what do you say?

Ines, 67. A stroke in the left half of the cerebellum yesterday morning. She was dizzy, with a clumsy left arm and leg, awake and joking. NIHSS 2. It is 15:00 on her second day. Her daughter says: "She is finally resting."

She wakes when called and falls asleep again. NIHSS 3. She vomited twice. Pressure 178/92, pulse 56. Glucose 118.

Answer: call now, and stay with her. The NIHSS hardly sees the cerebellum. Swelling there presses on the brainstem and blocks the fluid, and it can go from sleepy to coma within hours. It often begins on the second to fourth day. She may need a drain or surgery.

Wrong answers. Let her sleep: sleep and sleepiness look the same until you wake her. An antiemetic first: it can make her sleepier and hides the sign. NIHSS 3: the number is low, and the change is what matters.

Then one nurse makes the call. The class listens for the five lines.`,
    run(c) {
      [0, 1, 2, 3].forEach(n => c.clear(n)); c.patient('inesSleepy', 'whole'); const R = o => () => c.room()?.run(o), T = c.timer(120); T.box.classList.add('low'); c.page('Ines, 67. “She is finally resting”', el('div', { class: 'side' }, c.p('In pairs: what is new, what do you do, what do you say?'), T.box));
      c.add(c.acts([{ t: 'Call her name', see: 'She wakes, then drifts off', run: R({ asks: 'Ines? Open your eyes.', do: ['loud'] }) }, { t: 'How was she this morning?', see: 'Awake and joking. NIHSS 2', run: R({ view: 'whole', then: [[null, 'Her daughter', '“This morning she was joking with me. Now she is finally resting.”']] }) }, { t: 'Her stroke', see: 'Left cerebellum, yesterday morning', run: R({ view: 'whole', then: [[null, 'Chart', 'Infarct in the left half of the cerebellum. Dizzy, clumsy left arm and leg.']] }) }, { t: 'Numbers', see: '178/92, pulse 56, glucose 118. NIHSS 3', run: R({ view: 'whole', then: [[null, 'You', 'Pressure 178 over 92. Pulse 56. Glucose 118. She has vomited twice.']] }) }], true));
      c.go('Start two minutes', () => { T.start(); c.go('Vote', () => { T.stop(); c.page('What do you do?', c.p('Cerebellar stroke, second day. NIHSS 2, now 3.')); c.poll({ id: 'final', q: 'Ines, cerebellar stroke, day 2. She was joking this morning. Now she wakes to voice and drifts off. NIHSS 2, now 3. What do you do?', o: ['Let her sleep, and check again in an hour', 'Give something for the vomiting first', 'Call now, and stay with her', 'Chart NIHSS 3 and tell the evening team'], a: 2, whyb: 'New sleepiness.', why: 'The cerebellum swells against the brainstem. The NIHSS hardly shows it.', after: () => c.go('Make the call', () => {
        const D = c.timer(60); D.box.classList.add('low'); c.show('quote', card('The resident on call', '“An NIHSS of 3? What is the problem?”')); c.page('You have one minute', D.box); c.add(c.acts(['The change', 'Who she is', 'Numbers against the baseline', 'What you think', 'What you want'].map(t => ({ t, see: 'Heard' })), true)); c.go('Start the minute', () => { D.start(); c.go('Done', () => { D.stop(); c.fill(0, 'Ines, 67. Cerebellar stroke. Joking this morning.'); c.fill(1, 'New sleepiness. NIHSS 2, now 3. Pulse 56.'); c.fill(2, 'Side, suction, glucose. Stay with her.'); c.fill(3, '“She is newly sleepy. Come now. She needs a CT.”'); c.next(); }); });
      }) }); }); });
    } },

  { k: 'end', t: 'What to take away', q: 6, min: 1, notes: `Ask four people for one line each before you show them.

Then ask everyone to say one thing that they will do differently on their next shift.

On the site they can practice the NIHSS, and see how the brain swells in "Malignant infarction and cerebral edema".

Questions until the end of the hour.`,
    run(c) {
      c.show('card', steps([['See the baseline yourself', '“Stable” means nothing without it.'], ['Pressure and neuro check, together and on time', 'Between checks nobody knows.'], ['Sleepiness is the alarm', 'It comes before the pupil, and it may be only one point.'], ['The change first, what you want last', '“Come now. I am staying with him.”']])); c.page('You are the one who sees it first', c.p('The simulations are free to use on your own.'), el('h2', { text: 'neurountangled.com' })); c.go('Back to the start', () => c.go_(0), c.alt('Open the NIHSS simulator', () => window.open(c.SIMS + 'nihss/', '_blank')));
    } }
];

start({ id: 'when-the-patient-changes', title: 'When the patient changes', minutes: 45, questions: ['Your shift begins', 'What do you check?', 'What is new, and what can I do?', 'What do I say?', 'The second night', 'A new patient'], summary: W, scenes,
  sources: () => [el('h2', { text: 'Sources and credits' }), el('p', { text: 'For education only. All patients and shifts are invented. The brain scan is real, and the infarct and swelling were added. Your hospital’s orders and protocols come first.' }), el('ul', {}, ['2026 guideline for the early management of patients with acute ischemic stroke. Stroke 2026. doi 10.1161/STR.0000000000000513', '2026 guideline for the management of spontaneous intracerebral hemorrhage. Stroke 2026. doi 10.1161/STR.0000000000000541', 'Middleton S, et al. QASC. Lancet 2011;378:1699-1706. doi 10.1016/S0140-6736(11)61485-2'].map(t => el('li', { text: t })))]
});
