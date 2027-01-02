/* What a delay means for 100 patients like this one. Averages from pooled trials, never a forecast for the patient in the case. No page code here. Times are minutes from hospital arrival unless a name says onset. */
import { door, onset, failures, has } from './engine.js?v=20261230rev14';
/* Thrombectomy: HERMES, 390 patients whose artery was reopened. Each hour of delay to reperfusion: 5.2 fewer of 100 independent (mRS 0 to 2) at 90 days, 95% CI 2.1 to 8.3. That is time from onset. From hospital arrival, the same paper gives 25 more of 1000 independent for each 15 minutes saved, about 10 of 100 an hour. The smaller figure is used, and the page says so. */
const EVT = [5.2, 2.1, 8.3];
/* Thrombolytic: the fitted line in figure 1 of Emberson 2014. Odds ratio 1.88 at 1 h and 1 at 6.33 h, so the log odds ratio falls .119 each hour. Its interaction test (chi-square 5.80) gives a standard error of .049. The interval turns the line around the mean delay of the trials, 4.0 h. Without the drug, 23.1% recovered with mRS 0 to 1 in the group treated within 3 h. */
const SLOPE = [.119, .119 - 1.96 * .119 / Math.sqrt(5.8), .119 + 1.96 * .119 / Math.sqrt(5.8)], ODDS = .231 / .769;
export const recover = (h, k = 0) => { const o = ODDS * Math.exp(SLOPE[0] * 2.33 + SLOPE[k] * (4 - h)); return 100 * o / (1 + o); };
/* fit: how well the patient matches the people in the trials. No fit, no number. */
const WELL = 'Good match', PART = 'Partial match';
export const FIT = {
  pressure: { m: 'evt', fit: WELL, why: 'She has a blocked M1 and came early, like most patients in these trials.', both: 1 },
  doac: { m: 'evt', fit: PART, why: 'She has a blocked M1 and came early, like the patients in these trials. Most of them also had a thrombolytic, and she should not. In those who had none, the loss was smaller, 3.4 of 100 for each hour, and may have been nothing (95% confidence interval from 0.5 more to 7.3 fewer).' },
  branch: { m: 'lytic', fit: WELL, why: 'He was in the window with a disabling deficit. The average already counts patients who bled, as he did. In these trials, treating sooner did not change the risk of a fatal hemorrhage.' },
  walk: { m: 'lytic', fit: PART, why: 'He was in the window with a disabling deficit. Only 1 in 10 patients in these trials had a score as low as his.' },
  tongue: { m: 'lytic', fit: WELL, why: 'She was in the window with a disabling deficit.' },
  stay: { m: 'lytic', fit: PART, why: 'He was in the window with a disabling deficit. There are few data on patients treated after a low glucose was corrected.' },
  mild: { no: 'He should not get a thrombolytic, and no artery is blocked. There is no treatment here that loses its effect by the minute. Start aspirin and clopidogrel today, because the next stroke is most likely in the first days.' },
  wake: { no: 'He came late and had a large area of early damage. The trials that measured the cost of delay mostly treated patients early, so their numbers do not fit him. He still should not wait.' },
  late: { no: 'Perfusion chose him, because it showed tissue still alive after many hours. The numbers for delay come from patients treated early without that scan. He still should not wait.' },
  core: { no: 'She had a large area of damage on CT. Newer trials suggest that delay costs these patients too, but only by comparing whole trials with each other. That is too weak for a number.' },
  basilar: { no: 'The trials that measured the cost of delay studied arteries in the front of the brain. For the basilar artery there is no reliable number per hour. He still should not wait.' },
  sugar: { no: 'This was low glucose, not a stroke. Speed mattered for the glucose, and these numbers do not apply.' },
  warfarin: { no: 'This was a hemorrhage. The numbers for delay come from blocked arteries. Fast reversal and pressure control are advised for other reasons, listed in the steps below.' },
};
const GOAL = { evt: 90, lytic: 60 };
/* Where the minutes went, with one thing to try. Only parts that the team controls. */
function gap(s, m) {
  const a = s.at, L = [[a.ct - 5, 'before the CT pictures', 'Go to the scanner at once. The history, the weight and the IV line can be done on the way.']];
  if (m === 'evt') { const known = Math.max(a.cta, a.ct), went = s.orders.find(o => o.id === 'go' && o.done != null)?.t; L.push([a.cta - a.ct - 4, 'between the CT and the CT angiogram', 'Order the CT angiogram together with the CT.'], [a.angio - known - 2, 'between the CT angiogram and the call to the thrombectomy team', 'Call as soon as you see the blocked artery. The team needs 25 minutes to come in, so the call sets the pace.'], [went - Math.max(a.angio + 20, a.cta) - 2, 'between the team being ready and leaving for the suite', 'Leave a few minutes before the team is ready. The move takes 5 minutes.']); }
  else L.push([s.lytic.t - a.ct - 4, 'between the CT and the dose', 'Have pharmacy get ready during the CT, read the scan yourself, and have the weight, the glucose and the pressure settled by then.']);
  const [n, where, tip] = L.filter(x => x[0] > 0).sort((x, y) => y[0] - x[0])[0] || []; return n >= 10 ? { n: Math.round(n), where, tip } : null;
}
/* Fewer or more of 100, for a move from one time to another: [best estimate, smallest, largest]. */
export function change(m, from, to) {
  if (m === 'evt') return EVT.map(x => Math.abs(to - from) / 60 * x);
  return [0, 1, 2].map(k => Math.abs(recover(from / 60, k) - recover(to / 60, k)));
}
/* { no } when no number fits. { wait } when the run did not reach the treatment. Otherwise the time, the goal and the change. */
export function delay(s, before) {
  const { c } = s, f = FIT[c.id]; if (f.no) return { no: f.no }; const m = f.m, at = m === 'evt' ? s.at.punct : s.lytic?.t;
  if (at == null) return { wait: m === 'evt' ? 'You did not reach the groin puncture in this run, so there is no time to compare.' : 'You did not give the thrombolytic in this run, so there is no time to compare.' };
  if (failures(s).length || s.told.leak || s.told.flood || m === 'lytic' && onset(s, at) > 270) return { wait: 'There is no estimate for this run. The safety problem above matters more than any minutes gained.' };
  const min = Math.round(door(s, at)), goal = GOAL[m], start = onset(s, 0) - c.since, cmp = to => change(m, start + to, start + min);
  const o = { m, fit: f.fit, why: f.why, both: f.both && !!s.lytic, tnk: m === 'lytic' && s.lytic.drug === 'tnk', min, goal, off: min - goal, n: cmp(goal), gap: gap(s, m) };
  if (before != null && Math.abs(before - min) >= 2) { o.before = before; o.gain = cmp(before); }
  return o;
}
/* Whole people. Under a half is not rounded down to nobody. */
export const people = x => x < .5 ? 'fewer than 1' : String(Math.round(x));
export const range = ([, a, b]) => people(a) === people(b) ? '' : a < .5 ? `anything from almost none to ${people(b)}` : `anything from ${people(a)} to ${people(b)}`;
