// Sorting the clues, and the symptoms over time. No page code here, so node can test it.
const LEAN = { '-1': 'Toward stroke', '0': 'Neither', '1': 'Toward a mimic' };
const fair = (q, v) => v === q.lean || (q.ok || []).includes(v);
// Where a clue sits on the board: where the learner put it if that is a fair reading, otherwise where it belongs.
const place = (q, v) => fair(q, v) ? v : q.lean;
const tally = (c, marks) => { const n = { '-1': 0, '0': 0, '1': 0 }; c.clues.forEach((q, i) => { if (marks[i] !== undefined) n[place(q, marks[i])]++; }); return n; };
const NEED_CLUES = 4;
// Clues that must be opened before an answer: the time last known well, and the glucose.
const lacking = (c, marks) => c.clues.filter((q, i) => q.need && marks[i] === undefined);
const right = (c, k) => k === c.dx || (c.also || []).includes(k), isStroke = k => k === 'stroke' || k === 'both';
/* Symptoms over 70 minutes. kind: loss (something taken away), added (something extra), general (whole body).
   from, to: minutes. rise, fall: how long it takes to build up and to fade. where: part of the drawing. */
const STARTS = {
  stroke: { t: 'Stroke', line: 'Sight, face and arm on the left stop working in the same minute, and stay that way.', note: 'Mostly loss, at its worst from the start. In a TIA the same loss clears on its own. Some strokes come in steps, or are found on waking, so a clear moment is not always there.',
    tr: [['Left half of sight', 'loss', 'field', 5, 99, .05, 1], ['Left face droops', 'loss', 'face', 5, 99, .05, 1], ['Left arm is weak', 'loss', 'arm', 5, 99, .05, 1]] },
  aura: { t: 'Migraine aura', line: 'Bright zigzags grow for twenty minutes. Then tingling creeps from hand to face. Then words fail for a while.', note: 'Mostly added, spreading slowly, one after another. Some auras only take sight away. In a brain imaging study the change moved across the visual cortex at about 3.5 mm a minute.', ref: 'hadji',
    tr: [['Zigzags in the left field', 'added', 'zig', 5, 30, 1, 1], ['Tingling: hand', 'added', 'hand', 26, 44, 2, 4], ['Tingling: arm', 'added', 'fore', 31, 46, 2, 4], ['Tingling: face', 'added', 'face', 37, 50, 2, 4], ['Trouble with words', 'loss', 'words', 42, 57, 3, 5], ['Headache', 'general', 'head', 48, 99, 10, 1]] },
  seizure: { t: 'Focal seizure', line: 'Jerks start in the left hand and reach the arm and face within a minute. They stop, and weakness is left behind for a while.', note: 'Added movement that spreads in seconds. The weakness comes after it and wears off, often within minutes and sometimes over hours.', ref: 'gallmetzer',
    tr: [['Jerking: hand', 'added', 'hand', 5, 8, .1, .1], ['Jerking: arm', 'added', 'fore', 5.4, 8, .1, .1], ['Jerking: face', 'added', 'face', 5.9, 8, .1, .1], ['Left arm is weak', 'loss', 'arm', 8, 24, .1, 12], ['Sleepy', 'general', 'head', 8, 40, .2, 25]] },
  glucose: { t: 'Low blood glucose', line: 'The person is sweaty and shaky, then muddled. Weakness on one side comes last, if at all. Here the glucose is back to normal at 60 minutes.', note: 'General signs often come first. Some people get no warning, and the weakness can look exactly like stroke. A glucose measurement is what reveals it.', ref: 'yoshino',
    tr: [['Sweating, shaking', 'general', 'body', 5, 60, 8, 8], ['Muddled', 'general', 'head', 18, 62, 8, 8], ['Right arm is weak', 'loss', 'armR', 32, 60, 6, 6]] } };
const level = (tr, m) => { const [, , , a, b, r, f] = tr; return m < a ? 0 : m < b ? Math.min(1, (m - a) / r) : Math.max(0, 1 - (m - b) / f); };
if (typeof module !== 'undefined') module.exports = { lacking, right, isStroke, LEAN, fair, place, tally, STARTS, level, NEED_CLUES };
