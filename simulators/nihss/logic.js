// The scale: items, score definitions, scoring rules, and the function that works out a patient's score from the findings.
// Definitions are shortened from the NIH Stroke Scale form (NINDS, a work of the US government).
const ITEMS = [
{ n: '1a', t: 'Level of consciousness', s: ['Alert, responds keenly', 'Not alert, but wakes to minor stimulation', 'Needs repeated or painful stimulation', 'Only reflex responses, or none'], tip: 'Use the least stimulus that works: voice, then touch, then pain.', rules: ['Choose a score even with a tube, bandages or a language barrier.', 'Give 3 only if there is no movement except reflex posturing to pain.', 'A 3 here fixes item 8 at 2 and item 9 at 3.'] },
{ n: '1b', t: 'Questions: month and age', s: ['Both correct', 'One correct', 'Neither correct'], tip: 'Check both answers against the chart at the top.', rules: ['Only the first answer counts. No credit for being close, and no hints.', 'Aphasia or stupor with no comprehension: 2.', 'Cannot speak because of a tube, trauma, severe dysarthria or language barrier: 1.'] },
{ n: '1c', t: 'Commands: eyes and grip', s: ['Does both tasks', 'Does one task', 'Does neither task'], tip: 'Ask first. If nothing happens, demonstrate and score that.', rules: ['Use the hand that is not weak. If no hand can be used, substitute another one step command.', 'A clear attempt limited by weakness gets full credit.', 'Score only the first attempt.'] },
{ n: '2', t: 'Best gaze', s: ['Normal', 'Partial gaze palsy, can be overcome', 'Forced deviation or total gaze palsy'], tip: 'Only horizontal movement counts. Follow the finger, then turn the head.', rules: ['Deviation overcome by following or by head turning: 1.', 'An isolated third, fourth or sixth nerve palsy: 1.', 'Testable in aphasia. Do not use caloric testing.', 'Do not turn the head if the neck could be injured.'] },
{ n: '3', t: 'Visual fields', s: ['No visual loss', 'Partial hemianopia', 'Complete hemianopia', 'Bilateral hemianopia, or blind'], tip: 'Test all four quadrants, then both sides together.', rules: ['Looking toward the moving fingers is enough.', 'A lost quadrant is 1. Give 3 only when both halves are lost completely, or for blindness from any cause.', 'Extinction with both sides together is not a field cut, but the NIHSS still gives it 1 point here. Use it again in item 11.', 'One eye blind or missing: score the other eye.'] },
{ n: '4', t: 'Facial palsy', s: ['Symmetrical', 'Minor: flat fold, uneven smile', 'Partial: lower face nearly or fully paralyzed', 'Complete: upper and lower face, one or both sides'], tip: 'Show teeth, raise eyebrows, close eyes. Use grimace to pain if he cannot follow.', rules: ['The forehead separates 2 from 3.', 'In a patient who does not understand, score the grimace to pain.'] },
{ n: '5a', t: 'Left arm', s: ['Holds for 10 seconds', 'Drifts, does not reach the bed', 'Some effort against gravity, reaches the bed', 'No effort against gravity, falls', 'No movement'], un: 'Amputated, or shoulder fused', tip: 'You place the arm palm down, at 45 degrees lying or 90 degrees sitting. He has to hold it for 10 seconds.', rules: ['Test each arm on its own, the stronger one first.', 'UN only for amputation or a fused shoulder, with the reason written down.', 'If the arm drops at once, ask for any movement. That separates 3 from 4.', 'In aphasia, encourage with an urgent voice and by showing him. Do not use a painful stimulus.'] },
{ n: '5b', t: 'Right arm' },
{ n: '6a', t: 'Left leg', s: ['Holds for 5 seconds', 'Drifts, does not reach the bed', 'Some effort against gravity, reaches the bed', 'No effort against gravity, falls', 'No movement'], un: 'Amputated, or hip fused', tip: 'Leg at 30 degrees for 5 seconds, always lying down.', rules: ['Test each leg on its own, the stronger one first.', 'UN only for amputation or a fused hip, with the reason written down.', 'In aphasia, encourage with an urgent voice and by showing him. Do not use a painful stimulus.'] },
{ n: '6b', t: 'Right leg' },
{ n: '7', t: 'Limb ataxia', s: ['Absent', 'In one limb', 'In two limbs'], un: 'Amputated, or joint fused', tip: 'Finger to nose, then heel to shin, both sides.', rules: ['Count it only if it is worse than the weakness explains.', 'Paralyzed, or does not understand: 0, not UN.', 'If part of the visual field is lost, hold your finger where he can see it. Blind patient: touch the nose from an outstretched arm.'] },
{ n: '8', t: 'Sensory', s: ['Normal', 'Mild to moderate loss, still feels touch', 'Severe or total loss, does not feel touch'], tip: 'Pin on the face, arms, trunk and legs. Compare the two sides.', rules: ['Count only loss from the stroke. Test arms, not hands.', 'Give 2 only when total loss is clearly shown. Stupor or aphasia is usually 0 or 1.', 'The definition of 2 is no awareness of touch on the face, arm and leg. Total loss in one limb alone is 1.', 'Loss on both sides from a brainstem stroke: 2. Coma, or quadriplegic with no response: 2.'] },
{ n: '9', t: 'Best language', s: ['No aphasia', 'Mild to moderate aphasia', 'Severe aphasia', 'Mute or global aphasia'], tip: 'Picture, names, sentences. The picture and objects here are practice stand-ins for the official cards. The sentences are the official ones.', rules: ['Ask yourself: could I tell which card he is looking at from his answer? Yes is 1, no is 2.', 'Tube: ask him to write. Blind: put objects in his hand.', 'Coma: 3. Stupor: 3 only if mute and follows no command.'] },
{ n: '10', t: 'Dysarthria', s: ['Normal', 'Slurs some words, can be understood', 'Cannot be understood, or mute'], un: 'Tube or other physical barrier', tip: 'Have him read the word list. Listen to the sounds, not the choice of words.', rules: ['With severe aphasia, score how clearly he speaks on his own.', 'Mute or anarthric: 2. UN is only for a tube or another physical barrier.'] },
{ n: '11', t: 'Extinction and inattention', s: ['None', 'One modality', 'More than one modality, or profound neglect'], tip: 'Touch both sides together. Use what you found in item 3.', rules: ['Never untestable. Score it only if it is present.', 'Not recognizing his own hand, or facing only one side of space: 2.', 'Severe visual loss with normal touch: 0.', 'Aphasia, but appears to attend to both sides: 0.', 'Coma: the form has no rule here, unlike items 8 and 9. Scored only if present, it is 0. Many courses teach 2. Both are accepted here.'] }
];
ITEMS[7] = { ...ITEMS[6], n: '5b', t: 'Right arm' }; ITEMS[9] = { ...ITEMS[8], n: '6b', t: 'Right leg' };

const SIDES = ['L', 'R'];
function scoreFrom(f) {
  const o = [], coma = f.loc === 3, max = o => Math.max(0, ...Object.values(o || {}));
  o[0] = f.loc;
  o[1] = coma || (f.noComp && f.loc) || (f.noComp && f.mute) ? 2 : f.tube || f.anarth || f.unclear || f.barrier ? 1 : f.q ? 2 - f.q[0] - f.q[1] : f.noComp ? 2 : 0;
  o[2] = coma ? 2 : 2 - f.cmd[0] - f.cmd[1];
  const g = f.gaze || {}; o[3] = g.total ? 2 : g.dev ? (g.over ? 1 : 2) : g.vi ? 1 : 0;
  const v = new Set(f.vf || []), half = s => v.has('U' + s) + v.has('L' + s);
  // 3 needs both halves lost completely. Partial loss on both sides stays partial.
  o[4] = half('L') === 2 && half('R') === 2 ? 3 : Math.max(half('L'), half('R')) === 2 ? 2 : v.size ? 1 : f.ext && f.ext.vis ? 1 : 0;
  o[5] = Math.max(0, ...SIDES.map(s => { const w = (f.face || {})[s]; return !w ? 0 : w[0] > .8 && w[1] > .8 ? 3 : w[1] > .8 ? 2 : w[1] > .1 ? 1 : 0; }));
  o[6] = (f.arm || {}).L || 0; o[7] = (f.arm || {}).R || 0; o[8] = (f.leg || {}).L || 0; o[9] = (f.leg || {}).R || 0;
  // Ataxia counts only in a limb that can do the task. Coma, no comprehension, or a limb that cannot lift: absent.
  const limb = k => ((k[0] === 'a' ? f.arm : f.leg) || {})[k[1]] || 0, canDo = k => limb(k) !== 'UN' && limb(k) < 3;
  o[10] = coma || f.noComp ? 0 : Math.min(2, Object.keys(f.atx || {}).filter(canDo).length);
  const S = f.sens || {}, all2 = s => S[s] && S[s].f === 2 && S[s].a === 2 && S[s].l === 2;
  // The form also gives 2 to loss on both sides from a brainstem stroke, and to a quadriplegic patient who does not respond.
  const both = f.stem && S.L && S.R && ['f', 'a', 't', 'l'].some(z => S.L[z] && S.R[z]), quad = f.loc > 1 && [6, 7, 8, 9].every(i => o[i] === 4);
  o[11] = coma || both || quad || all2('L') || all2('R') ? 2 : Math.max(max(S.L), max(S.R)) ? 1 : 0;
  o[12] = coma ? 3 : f.lang; o[13] = f.tube ? 'UN' : f.dys;
  // The form has no coma rule for item 11 and scores it only if present, so coma is 0. Many courses teach 2, so the case accepts both.
  const e = f.ext || {}; o[14] = coma ? 0 : e.hand || e.space || !!e.tact + !!e.vis > 1 ? 2 : e.tact || e.vis ? 1 : 0;
  return o;
}
const sum = a => a.reduce((x, y) => x + (typeof y === 'number' ? y : 0), 0);
// Items marked UN. A total with any of these is incomplete and cannot be compared with a full score.
const untested = a => a.flatMap((v, i) => v === 'UN' ? [i] : []);
const okFor = (c, i, v) => v === c.key[i] || !!(c.alt && c.alt[i] && c.alt[i].includes(v));
// Differences between the learner's scores and the answer key
function compare(c, mine) {
  const rows = ITEMS.map((it, i) => ({ i, mine: mine[i], key: c.key[i], ok: okFor(c, i, mine[i]) }));
  // Lowest and highest total when an item accepts more than one score
  const end = f => sum(c.key.map((k, i) => c.alt && c.alt[i] ? f(...c.alt[i].map(v => v === 'UN' ? 0 : v)) : k));
  return { rows, right: rows.filter(r => r.ok).length, mine: sum(mine), key: sum(c.key), alt: c.alt ? end(Math.min) : null, high: end(Math.max) };
}
// Short questions on the rules that are most often missed. The live polls number them by their place, so add new ones at the end.
// null holds the place of a question that was taken out, so the numbers of the others stay the same.
const RULES = [
['He is asked the month and says "May. No, June." It is June. His age is correct. Score 1b.', [0, 1, 2], 1, 'Only the first answer counts.'],
['She is awake and intubated, and writes the correct month and age. Score 1b.', [0, 1, 2], 1, 'A patient who cannot speak because of a tube scores 1, whatever is written.'],
['He is alert with global aphasia and does not understand the questions. Score 1b.', [0, 1, 2], 2, 'Aphasia with no comprehension scores 2.'],
['She opens and closes her eyes. Asked to grip, her weak hand clearly tries but cannot close. Score 1c.', [0, 1, 2], 0, 'A clear attempt limited by weakness gets full credit.'],
['The eyes rest to the right. When you turn his head, they cross fully to the left. Score 2.', [0, 1, 2], 1, 'Deviation that can be overcome by following or by the head turn is 1.'],
['Only the right eye fails to move outward. Everything else is normal. Score 2.', [0, 1, 2], 1, 'An isolated third, fourth or sixth nerve palsy scores 1.'],
['She has been blind in both eyes for years from glaucoma. Score 3.', [0, 1, 2, 3], 3, 'Blindness from any cause scores 3.'],
null,
['Right lower face is fully paralyzed. Forehead and eye closing are normal. Score 4.', [0, 1, 2, 3], 2, 'Complete palsy, 3, needs the upper face as well.'],
['The arm sinks slowly and touches the bed at 8 seconds. Score the arm.', [0, 1, 2, 3, 4], 2, 'It reached the bed before 10 seconds with some effort against gravity: 2. Drift that never touches the bed is 1.'],
['The leg drops at once. On the bed, the toes and thigh move a little. Score the leg.', [0, 1, 2, 3, 4], 3, 'No effort against gravity is 3. No movement at all is 4.'],
['Her arm is painful from arthritis and she will not lift it. Score the arm.', ['Score what she does', 'UN', 0], 0, 'Pain is not a reason for UN. Only amputation or a fused joint is. Score what you see.'],
['The left arm is completely paralyzed, so finger to nose cannot be done. The other limbs are accurate. Score 7.', [0, 1, 'UN'], 0, 'A paralyzed limb cannot show ataxia, and the form scores that 0. It does not prove that the cerebellum is normal. UN is only for an amputation or a fused joint.'],
['He cannot feel a pin in both feet from diabetes. Feeling is otherwise normal. Score 8.', [0, 1, 2], 0, 'Only loss from the stroke counts.'],
['1a is 3. What do items 8 and 9 score?', ['0 and 0', '2 and 3', 'UN and UN'], 1, 'Coma fixes sensory at 2 and language at 3.'],
['1a is 3. What does the form say about item 11?', ['Always score 2', 'It gives no rule for coma', 'Score UN'], 1, 'The form fixes items 8 and 9 in coma but not item 11. It says 11 is scored only if present, which gives 0, and that it is never untestable. Many courses teach 2. Use the rule your hospital or course teaches.'],
['He is anarthric but fully understands and answers with eye movements. Score 10.', [0, 1, 2, 'UN'], 2, 'Mute or anarthric is 2. UN needs a tube or another physical barrier.'],
['He talks fluently, but you cannot tell from his words which picture he is looking at. Score 9.', [1, 2, 3], 1, 'If the examiner can identify the card from the answer, it is 1. If not, it is 2.'],
['She has severe aphasia but looks at and responds to people on both sides. Score 11.', [0, 1, 'UN'], 0, 'With aphasia, if she appears to attend to both sides, the score is 0. This item is never untestable.'],
['He says his own left hand belongs to you. Score 11.', [0, 1, 2], 2, 'Not recognizing his own hand is profound neglect, 2.'],
['He misses fingers only in the upper right quadrant, with either eye. Score 3.', [0, 1, 2, 3], 1, 'A clear quadrant loss is partial hemianopia, 1.'],
null,
['She lost her left eye years ago. The right eye sees all four quadrants. Score 3.', [0, 1, 3], 0, 'With one eye blind or missing, score the fields of the other eye.'],
null,
['He is blind and says nothing when shown the cards. He names objects put in his hand and repeats well. Score 9.', [0, 1, 2], 0, 'He cannot see the cards. Language tested by touch and repetition is normal.'],
['She speaks only Portuguese and no interpreter is there. She is alert and does not answer the month or age. Score 1b.', [0, 1, 2], 1, 'A language barrier is a reason other than aphasia, so it is 1. Get an interpreter before you score language.'],
['The left arm drifts, and it also misses the nose widely, far more than the drift explains. All other limbs are accurate. Score 7.', [0, 1, 2], 1, 'Ataxia out of proportion to weakness counts, even in a weak limb. One limb is 1.'],
['The left arm drifts and is slow, but it lands on the nose each time. Score 7.', [0, 1, 'UN'], 0, 'Slowness from weakness is not ataxia.'],
['A brainstem stroke has dulled pin and touch in both arms and both legs. Score 8.', [0, 1, 2], 2, 'The form gives 2 to a patient with a brainstem stroke and loss of sensation on both sides.'],
['An old stroke left his right arm with a drift. Today only his speech is new. The arm drifts and does not touch the bed. Score the right arm.', [0, 1, 'UN'], 1, 'Score what he does now, even if it is old. Write in the notes that it was there before.'],
['She is intubated and awake. Score 10.', [0, 2, 'UN'], 2, 'A tube is a physical barrier: UN, with the reason written down.'],
['One arm is UN because of an amputation and the other items add up to 6. How do you report it?', ['6', '6, with the arm untestable', '10'], 1, 'UN is not 0. Report the item and the reason, so nobody reads 6 as a complete score.'],
['An alert man with aphasia lets his arm lie on the bed. What does the form allow you to do?', ['Pinch the arm', 'Urge him with your voice and show him', 'Score UN'], 1, 'The form allows an urgent voice and pantomime, but not a painful stimulus. Aphasia is never a reason for UN.'],
['His arm drops at 4 seconds. He says he was not ready and asks to try again. On the second try you coach him and he holds for 10. Score the arm.', [0, 1, 2], 2, 'Score what he did without coaching: the arm reached the bed before 10 seconds.'],
['A sedated patient does not open his eyes to pain and does not move. What do you record?', ['UN on every item', 'What you see, with the sedative and dose', '0 on every item'], 1, 'The form has no rule for sedation and no UN for it. Score what you see, write down the drug, and repeat when it has worn off.'],
['A deaf patient with no other findings does not answer spoken questions. What do you do first?', ['Score 1b as 2', 'Write the questions, or use a sign language interpreter', 'Score 9 as 3'], 1, 'The form has no rule for hearing loss. Make sure he has received the question before you score the answer, and note how you asked.'],
['The total is 2, for hand ataxia and extinction. Can you rule out a blocked large vessel?', ['Yes', 'No'], 1, 'A low score lowers the chance of a large vessel occlusion but does not exclude it. That needs vessel imaging.'],
['The total is 0. He is dizzy and falls to one side when he stands. Does the 0 rule out a stroke?', ['Yes', 'No'], 1, 'The scale does not test balance or gait. A cerebellar stroke can score 0. Watch him sit, stand and walk.'],
['Two patients both score 2. One cannot walk. The other has mild numbness and does everything as usual. Do they get the same treatment decision?', ['Yes', 'No'], 1, 'The decision on clot dissolving treatment turns on whether the deficit is disabling, not on the total.'],
['An alert man with aphasia cannot find the words, but every sound he makes is crisp. Score 10.', [0, 1, 2], 0, 'Aphasia is scored in item 9. Item 10 is only about how clearly he speaks.'],
['Neither side of the face moves at all, upper or lower. Score 4.', [0, 2, 3], 2, 'Complete paralysis of one or both sides is 3. Both sides can look equal, so check for movement and not only for symmetry.'],
['You scored the leg 1. Ten minutes later, during ataxia testing, it looks stronger. What do you do?', ['Change it to 0', 'Leave it as 1'], 1, 'Record each item as you test it, and do not go back and change scores.']
];
if (typeof module !== 'undefined') module.exports = { ITEMS, scoreFrom, sum, compare, okFor, untested, RULES };
