/* Pure decision logic: the drugs, how a plan is read and checked, and the four decision tools. No page code here.
   A plan is { meds: { id: [start, length] }, proc, when, tests: [], bp, ldl, statin, lip: [] }. statin and lip are the cholesterol drugs, which run long term and are not on the calendar. start is days from today, length is days, and EVER means long term. */
export const EVER = 999;
export const DRUGS = {
  asa: { t: 'Aspirin', d: '81 mg once a day', k: 'ap' }, clo: { t: 'Clopidogrel', d: '75 mg once a day', k: 'ap' }, tic: { t: 'Ticagrelor', d: '90 mg twice a day', k: 'ap' },
  asx: { t: 'Asundexian', d: '50 mg once a day', k: 'xi' },
  api: { t: 'Apixaban', d: '5 mg twice a day', k: 'ac', doac: 1 }, apl: { t: 'Apixaban, low dose', d: '2.5 mg twice a day', k: 'ac', doac: 1 }, dab: { t: 'Dabigatran', d: '150 mg twice a day', k: 'ac', doac: 1 }, war: { t: 'Warfarin', d: 'INR 2 to 3', k: 'ac' }, hep: { t: 'Enoxaparin', d: '1 mg/kg twice a day, injected', k: 'ac' },
};
export const KINDS = { ap: 'Antiplatelets', xi: 'Factor XIa inhibitor', ac: 'Anticoagulants' };
export const PROCS = { none: 'No procedure', car: 'Carotid revascularization', ics: 'Stent in a brain artery', pfo: 'PFO closure', laa: 'Left atrial appendage closure' };
export const TESTS = {
  mon: ['Long-term heart monitor', 'The rhythm is already known here, or the stroke has a better explanation, so more monitoring would not change today\'s plan.'],
  tee: ['Transesophageal echo', 'It would not change today\'s treatment.'],
  ct: ['Repeat head CT before a blood thinner', 'Nothing has changed since the last scan, so waiting for another one only adds delay.'],
  gene: ['CYP2C19 gene test', 'It matters only if you rely on clopidogrel, and routine testing is not standard. If a result is already known and shows a loss-of-function gene, ticagrelor plus aspirin may be preferred.'],
  apl: ['Antiphospholipid antibodies', 'Nothing here points to antiphospholipid syndrome, and false positives are common.'],
};
export const BP = { 140: 'Below 140/90', 130: 'Below 130/80', 110: 'Below 110/70' }, LDL = { 100: 'Below 100', 70: 'Below 70', 55: 'Below 55' };
export const STATINS = { none: ['No statin', 'or no change'], mod: ['Atorvastatin 20 mg', 'moderate intensity'], ator: ['Atorvastatin 80 mg', 'high intensity'], rosu: ['Rosuvastatin 20 mg', 'high intensity'] };
export const LIPIDS = { eze: ['Ezetimibe', '10 mg once a day'], pcsk: ['Evolocumab, a PCSK9 antibody', '140 mg every 2 weeks, injected'], bem: ['Bempedoic acid', '180 mg once a day'] };
export const onStatin = p => !!p.statin && p.statin !== 'none', highStatin = p => p.statin === 'ator' || p.statin === 'rosu';

export const blank = c => ({ meds: Object.fromEntries((c?.now || []).map(i => [i, [0, EVER]])), proc: 'none', when: 'soon', tests: [], bp: '', ldl: '', statin: '', lip: [] });
const end = m => m[1] >= EVER ? EVER : m[0] + m[1];
export const active = (p, day) => Object.keys(p.meds).filter(i => p.meds[i][0] <= day && day < end(p.meds[i]));
export const has = (p, ...ids) => ids.some(i => p.meds[i]);
export const kind = (p, k) => Object.keys(p.meds).filter(i => DRUGS[i].k === k);
/* Days on which test(active drugs) is true. Counted up to EVER. */
export function days(p, test) { const cut = [0, EVER, ...Object.values(p.meds).flatMap(m => [m[0], end(m)])].filter((x, i, a) => a.indexOf(x) === i).sort((a, b) => a - b); let n = 0; for (let i = 0; i < cut.length - 1; i++) if (test(active(p, cut[i]))) n += cut[i + 1] - cut[i]; return n; }
const count = (a, k) => a.filter(i => DRUGS[i].k === k).length;
export const dual = p => days(p, a => count(a, 'ap') >= 2);
/* Days on a pair that was tested together: aspirin plus clopidogrel, or aspirin plus ticagrelor. */
export const pair = p => days(p, a => count(a, 'ap') === 2 && a.includes('asa'));
/* First day, counted from today, with two antiplatelets. */
export const pairStart = p => { let d = 0; while (d < EVER && count(active(p, d), 'ap') < 2) d++; return d; };
export const single = p => { const a = active(p, EVER - 1); return count(a, 'ap'); };
export const mixed = p => days(p, a => count(a, 'ap') && count(a, 'ac'));
export const uncovered = p => days(p, a => !count(a, 'ap') && !count(a, 'ac'));
export const doacs = p => kind(p, 'ac').filter(i => DRUGS[i].doac);
/* Two anticoagulants at once. Enoxaparin with warfarin is the usual bridge and is judged on its own. */
const isBridge = a => count(a, 'ac') === 2 && a.includes('war') && a.includes('hep');
export const twoAC = p => days(p, a => count(a, 'ac') >= 2 && !isBridge(a));
export const bridge = p => days(p, isBridge);
/* Days without an anticoagulant once one has started. */
export const acGap = p => { const ac = kind(p, 'ac'); return ac.length ? EVER - Math.min(...ac.map(i => p.meds[i][0])) - days(p, a => count(a, 'ac')) : 0; };
/* Who needs an antiplatelet, or an anticoagulant, for the long term. */
const needsAP = c => c.g !== 'ac' && !c.aps, needsAC = c => !!c.aps || c.g === 'ac' && !c.bare;
/* Day after the stroke on which the first of these drugs starts. */
export const startDay = (p, c, ids) => { const s = ids.filter(i => p.meds[i]).map(i => p.meds[i][0]); return s.length ? c.day + Math.min(...s) : null; };

/* What the pharmacist and nurse question before a plan is signed. */
export function alerts(p, c) {
  const A = [], ap = kind(p, 'ap'), ac = kind(p, 'ac'), say = (who, text) => A.push({ who, text });
  if (!ap.length && !ac.length && !c.bare) say('Pharmacist', 'This plan has no antiplatelet and no anticoagulant. Is that what you want?');
  if (days(p, a => count(a, 'ap') >= 3)) say('Pharmacist', 'That is three antiplatelets at once. The bleeding risk rises and no trial shows a benefit.');
  else if (days(p, a => a.includes('clo') && a.includes('tic'))) say('Pharmacist', 'Clopidogrel and ticagrelor block the same receptor. They should not be taken together.');
  if (dual(p) > 95) say('Pharmacist', 'Two antiplatelets have no stop date within 90 days. When should one of them stop?');
  if (twoAC(p)) say('Pharmacist', c.aps && has(p, 'war') ? 'Apixaban and warfarin overlap here. Apixaban raises the INR by itself, so you could not tell when warfarin is working. The label stops apixaban and covers the gap with an injectable anticoagulant. Shall I set it up that way?' : 'Two anticoagulants are running at the same time. Which one do you want?');
  if (!c.aps && has(p, 'war') && doacs(p).length && !twoAC(p)) say('Pharmacist', 'You change between warfarin and a direct oral anticoagulant on a fixed date. The change depends on the INR, not on the calendar. Is there a reason not to stay on one drug?');
  if (c.aps && has(p, 'war') && !has(p, 'hep') && !doacs(p).length) say('Pharmacist', 'Warfarin takes at least five days to work. What covers her until the INR is in range?');
  if (needsAC(c) && !c.aps && has(p, 'hep')) say('Pharmacist', 'Enoxaparin at full dose, for atrial fibrillation? A direct oral anticoagulant works within hours and needs no bridge.');
  if (needsAC(c) && acGap(p)) say('Pharmacist', 'The anticoagulant stops, but the reason for it does not. Is that stop date intended?');
  if (needsAP(c) && (ap.length || ac.length) && uncovered(p)) say('Pharmacist', 'There are days on this calendar with no antiplatelet at all. Is that intended?');
  if (mixed(p)) say('Pharmacist', 'An antiplatelet is running together with an anticoagulant. Is there a recent heart stent or another reason for both?');
  if (days(p, a => a.includes('asx') && count(a, 'ac'))) say('Pharmacist', 'Asundexian was tested with antiplatelets, not on top of an anticoagulant.');
  if (days(p, a => a.includes('asx') && !count(a, 'ap'))) say('Pharmacist', 'Asundexian is labeled for use together with an antiplatelet, not alone.');
  if (has(p, 'apl') && !c.low) say('Pharmacist', 'The 2.5 mg apixaban dose needs two of three: age 80 or older, weight 60 kg or less, creatinine 1.5 or more. This patient does not meet that.');
  if (c.aps && doacs(p).length) say('Pharmacist', 'This patient is positive for all three antiphospholipid antibodies. Are you sure about a direct oral anticoagulant?');
  if (c.bleed && ac.length && Math.min(...ac.map(i => p.meds[i][0])) + c.day < 7) say('Nurse', 'Radiology reported a hematoma inside the infarct today. Do you still want the anticoagulant this week?');
  if (p.proc === 'car') { if (!c.carotid) say('Nurse', 'The vascular team asks which artery you want treated. The report shows no carotid narrowing that caused this stroke.'); else if (p.when === 'late') say('Nurse', 'The vascular team has a place this week. Do you want to wait six weeks?'); }
  if (has(p, 'asx') && p.meds.asx[0] + c.day > 3) say('Pharmacist', 'In the trial, asundexian was started within 72 hours of the stroke. This start is later than that. The label itself sets no time limit.');
  const open = [['Blood pressure goal', p.bp], ['LDL goal', p.ldl]].filter(([t, v]) => !v && c.rules.some(r => r.t === t)).map(x => x[0]);
  if (open.length) say('Nurse', open.length > 1 ? 'The blood pressure and LDL goals are empty. What should I write down?' : `The ${open[0]} is empty. What should I write down?`.replace('Blood', 'blood'));
  if (c.rules.some(r => r.t === 'Cholesterol drugs') && !onStatin(p)) say('Pharmacist', p.lip?.length ? `${LIPIDS[p.lip[0]][0]} without a statin? Is there a reason this patient cannot take one?` : 'No statin is ordered. Is that what you want?');
  return A;
}
/* Reads a plan against a case. ok: 2 fits, 1 open to debate, 0 change it. harm marks a choice that could hurt the patient, so a good score cannot hide it. */
export function grade(p, c) {
  const R = c.rules.map(r => ({ ...r, ok: r.f(p, c), mid: typeof r.mid === 'function' ? r.mid(p, c) : r.mid })).map(r => ({ ...r, harm: r.ok === 0 && !!(typeof r.harm === 'function' ? r.harm(p, c) : r.harm) }));
  const stop = (t, why, ref, risk) => R.push({ t, ok: 0, harm: true, why, ref, risk });
  if (days(p, a => a.includes('clo') && a.includes('tic'))) stop('Never clopidogrel with ticagrelor', 'Both block the same platelet receptor, P2Y12. The guideline pairs each of them with aspirin, not with each other.', ['ais'], 'Two drugs on the same receptor add bleeding and no known protection.');
  if (twoAC(p)) stop('One anticoagulant at a time', 'Two full anticoagulants together have no use here. When you change from one to another, stop the first when the second takes over.', ['eliq'], 'Two anticoagulants together can cause a major hemorrhage.');
  if (needsAC(c) && !c.aps && has(p, 'hep')) stop('No heparin bridge', 'A direct oral anticoagulant works within hours, so there is nothing to bridge. In the 2026 guideline review, early full-dose anticoagulants, mostly heparins, more than doubled brain bleeding and did not improve recovery.', ['ais'], 'Full-dose heparin soon after a stroke raises the risk of brain bleeding.');
  if (c.scans && p.go) { const s = c.scans[p.scan], ok = p.go === s.best ? 2 : s.other; R.push({ t: c.chk.t[+(p.go === 'wait')], ok, harm: !ok, mid: s.mid, why: `${c.chk.what}: ${s.report} ${s.why}`, ref: c.chk.ref, risk: s.risk }); }
  /* No anticoagulant at all, in someone who needs one for life. */
  if (needsAC(c) && !kind(p, 'ac').length) R[0].harm = true;
  if (!c.aps && has(p, 'war') && doacs(p).length && !twoAC(p)) R.push({ t: 'One anticoagulant from the start', ok: 1, mid: 'A change between warfarin and a direct oral anticoagulant cannot be set by date. The apixaban label says to stop warfarin and start apixaban once the INR is below 2. In the other direction, warfarin needs days to work.', why: 'Here there is no reason for the detour. Start the drug the patient will stay on.', ref: ['eliq', 'af23'] });
  if (needsAC(c) && acGap(p)) stop('An anticoagulant without a stop date', c.aps ? 'The antibodies stay, so the treatment stays.' : 'Atrial fibrillation does not go away after a few weeks, so neither does the reason for an anticoagulant.', c.aps ? ['g21'] : ['af23', 'g21'], 'Once the anticoagulant stops, the stroke risk is back.');
  if (needsAP(c) && kind(p, 'ap').length && uncovered(p)) stop('No days without an antiplatelet', 'One antiplatelet should run without a break, for the long term. Check the start of the second drug against the end of the first.', ['g21'], 'On the uncovered days nothing protects against the next stroke.');
  if (has(p, 'asx')) {
    const clash = days(p, a => a.includes('asx') && count(a, 'ac')), alone = days(p, a => a.includes('asx') && !count(a, 'ap')), safe = !clash && !alone, late = c.day + p.meds.asx[0] > 3, brief = p.meds.asx[1] < EVER, good = c.xi === true && safe && !late && !brief;
    R.push({ t: 'Asundexian', ok: good ? 2 : safe && (c.xi === true || c.xi?.soft) ? 1 : 0, harm: !safe, risk: clash ? 'A factor XIa inhibitor on top of an anticoagulant has not been tested, and the bleeding risk is unknown.' : alone ? 'Asundexian alone has not been shown to prevent strokes. The antiplatelet is the proven part.' : undefined, why: good ? 'This is a reasonable addition. The patient fits the US label and the trial: a recent, mild to moderate stroke that did not come from the heart, started within 72 hours, with an antiplatelet. It has no reversal drug, and drugs that speed up its breakdown, such as carbamazepine and phenytoin, should be avoided with it. It is not advised with moderate or severe liver disease, or while breastfeeding and for 5 days after the last dose. Stop it at least 24 hours before a planned procedure. Leaving it out would also have been fine. The 2026 stroke guideline was written before this trial and makes no recommendation on it.' : clash ? 'It was not tested together with an anticoagulant.' : alone ? 'The label asks for an antiplatelet alongside it. Here it runs without one, at least for some of the time.' : c.xi?.why || (late ? 'The label sets no time limit, but the trial started it within 72 hours. A later start is untested.' : 'In the trial people took it for the long term, for a median of about 14 months. A short course is untested.'), ref: ['oceanic', 'label'], ev: good ? 'oceanic' : null });
  }
  const spare = p.tests.filter(i => !c.need?.includes(i)).map(i => ({ t: TESTS[i][0], why: c.skip?.[i] || TESTS[i][1] }));
  for (const i of c.need || []) R.push({ t: TESTS[i][0], ok: p.tests.includes(i) ? 2 : 0, harm: !p.tests.includes(i) && !!c.bleed && kind(p, 'ac').length > 0, why: c.needWhy, ref: c.needRef || [] });
  return { R, spare, option: c.xi === true && !has(p, 'asx') };
}

/* ---------- decision tools ---------- */
const DAPT = n => ({ asa: [0, n], clo: [0, EVER] }), ICAS = { asa: [0, EVER], clo: [0, 90] }, ONE = { asa: [0, EVER] };
/* cause: laa, icas, lac. sev: low (TIA, ABCD2 under 4), tia (ABCD2 4 or more), minor (NIHSS 0-3), mild (4-5), more (6 or more). hrs: 24, 72, 99. */
export function antiplatelet({ cause, sev, hrs, lysis }) {
  const r = (meds, head, why, ref) => ({ meds, head, why, ref });
  let o;
  if (lysis) o = r(ONE, 'One antiplatelet, starting 24 hours after the thrombolytic', 'Scan again at 24 hours first. The guideline supports two antiplatelets only for people who did not get a thrombolytic. Starting any antiplatelet sooner is of uncertain safety and is kept for special cases, such as a fresh stent.', ['ais']);
  else if (cause === 'icas') o = r(ICAS, 'Two antiplatelets for up to 90 days, then one', 'This follows the medical arm of SAMMPRIS, where aspirin, clopidogrel, blood pressure and lipid control did better than a stent. ' + (sev === 'more' ? 'That trial enrolled people without a disabling stroke, so weigh the bleeding risk of a larger infarct first.' : 'Start as soon as you can and control risk factors hard.') + (sev !== 'low' && sev !== 'more' && hrs <= 72 ? ' The 2026 guideline also calls 21 days reasonable for a mild stroke or high-risk TIA from a narrowing of 50% or more, so a shorter course can be defended.' : '') + ' Continue aspirin, because clopidogrel alone is not well established here. The 90 days apply if the stroke was within the last 30 days.', ['g21', 'ais', 'sammpris']);
  else if (hrs === 24 && (sev === 'tia' || sev === 'minor')) o = r(DAPT(21), 'Two antiplatelets for 21 days, then one', 'This is the best supported use of two antiplatelets. Give loading doses on day 1. INSPIRES supports a start up to 72 hours when the likely cause is atherosclerosis, and many experts do the same for other causes that do not come from the heart. A course of up to 90 days is for a large brain artery narrowed by 70 to 99%. Most of the benefit comes in the first weeks, and the bleeding risk keeps adding up after that. If a CYP2C19 loss-of-function gene is already known, ticagrelor plus aspirin for 21 days, then ticagrelor alone, may be preferred.', ['ais', 'point', 'chance2']);
  else if (hrs <= 72 && cause === 'laa' && ['tia', 'minor', 'mild'].includes(sev)) o = r(DAPT(21), 'Two antiplatelets for 21 days are reasonable, then one', 'INSPIRES tested this group: a mild stroke, NIHSS up to 5, or a high-risk TIA, from presumed atherosclerosis, started within 72 hours. The guideline takes that to mean a responsible narrowing of 50% or more, or fresh infarcts that look like they came from a large artery.', ['ais', 'inspires']);
  else if (hrs === 24 && sev === 'mild' || hrs === 72 && ['tia', 'minor', 'mild'].includes(sev)) o = r(DAPT(21), 'Two antiplatelets for 21 days, then one', (sev === 'mild' ? 'At NIHSS 4 or 5, when the deficit is not disabling, many stroke experts give both drugs. Practice varies. INSPIRES supports starting within 72 hours, but only when the cause is presumed atherosclerotic. For other noncardioembolic causes at NIHSS 4 to 5, many extend that to 72 hours as expert practice. Starting within 24 hours, the guideline’s window for milder strokes, is also accepted.' : 'Practice varies. INSPIRES supports starting within 72 hours, but only when the cause is presumed atherosclerotic. For other noncardioembolic causes, many extend that to 72 hours as expert practice. Keeping to 24 hours, the guideline’s window, is also accepted.') + ' Start as early as you can. For a small-vessel stroke this goes further than the guideline' + (hrs === 72 ? ', so one antiplatelet after 24 hours is also accepted.' : '.') + (sev !== 'mild' ? '' : ' ARAMIS also gave both drugs up to NIHSS 5, whatever the cause, for about 12 days, but it compared them with alteplase and not with aspirin. The guideline alternative is ticagrelor plus aspirin for 30 days, started within 24 hours, a weak recommendation with more severe bleeding.' + (hrs === 24 ? ' A disabling deficit within 4.5 hours calls for a thrombolytic instead, if nothing rules it out.' : '')), ['ais', 'inspires', ...(sev === 'mild' ? ['aramis'] : [])]);
  else if (hrs === 99) o = r(ONE, 'One antiplatelet', 'The window for starting two has passed. The trials began within 72 hours at the latest. The 2021 guideline still accepted a start within 7 days of a minor stroke, but the 2026 guideline does not extend past 72 hours.', ['ais', 'g21']);
  else if (sev === 'more') o = r(ONE, 'One antiplatelet', 'The trials behind the two-drug advice stopped at NIHSS 5. ATAMIS, in China, tested two drugs within 48 hours at NIHSS 4 to 10. Fewer people got worse in the first week (4.8% against 6.7%), with similar bleeding. It was open-label and measured early worsening, not new strokes, so one drug stays the usual choice. Above NIHSS 10 two drugs are untested, and a bigger infarct is more likely to bleed.', ['ais', 'atamis']);
  else o = r(ONE, 'One antiplatelet', 'After a low-risk TIA the early stroke risk is small, so a second drug adds bleeding for little gain.', ['g21']);
  o.xi = sev === 'low' ? 'Asundexian does not fit: the label covers high-risk TIA only, and the trial asked for an ABCD2 score of 6 or 7.' : hrs === 99 ? 'Asundexian is untested this late. The trial started it within 72 hours, although the label says only "recent" and gives no limit.' : (cause === 'lac' ? 'Asundexian fits the label. The trial took small-vessel strokes only if there was also atherosclerosis somewhere. ' : 'Asundexian can be added if the patient meets the criteria below, but does not have to be. ') + (sev === 'tia' ? 'For a TIA, the trial asked for an ABCD2 score of 6 or 7. ' : '') + (sev === 'more' ? 'The label and the trial both stop at NIHSS 15. ' : '') + (lysis ? 'Wait at least 24 hours after the thrombolytic.' : '');
  return o;
}
/* size: small, mid, large. bleed: none, spots, clot. Returns the window in days after the stroke. */
export function timing({ size, bleed }) {
  if (bleed === 'clot') return { from: 14, to: 28, head: 'Wait about two weeks or more, then scan again', why: 'A hematoma inside the infarct can grow on an anticoagulant. The trials of early starting give little guidance here. For a stroke at high risk of bleeding, the 2021 guideline calls it reasonable to wait beyond 14 days. The 2026 guideline leaves the decision after bleeding into an infarct to the individual case. No trial has fixed the day. Repeat the CT before the first dose, and start only if the hematoma is shrinking and there is no new blood. If not, set a new date and scan again.', ref: ['g21', 'ais'] };
  if (size === 'large') return { from: 6, to: 7, late: 14, head: 'Day 6 or 7 is supported, if a repeat scan shows no hematoma', why: 'ELAN started on day 6 or 7 in its early group after a major stroke, and on day 12 to 14 in its later group. The 2026 guideline supports an early start mainly after milder strokes, so judge each large infarct on its own.', ref: ['ais', 'elan', 'catalyst'] };
  return { from: 0, to: 4, head: 'Starting within 4 days is reasonable', why: 'The 2026 guideline calls an early start low risk and reasonable in selected patients, but not proven to prevent more strokes. A pooled analysis of four trials, published after its evidence review, found fewer new strokes in the first 30 days with a start within 4 days, and equally rare brain bleeding. By 90 days the difference was no longer clear.' + (bleed === 'spots' ? ' With small spots of blood, the guideline says an anticoagulant may be considered case by case.' : ''), ref: ['ais', 'catalyst', 'elan'] };
}
/* sym: same (this artery caused the stroke or TIA) or none. near: near-occlusion with a collapsed artery beyond it. */
export function carotid({ sten, near, sym, sex, days: d }) {
  if (sym !== 'same') return { go: 0, head: 'No procedure because of this stroke', why: sten >= 70 ? 'The artery did not cause the stroke. In CREST-2, adding a stent to intensive medical care lowered the combined rate from 6.0% to 2.8%. It counts any stroke or death in the first 44 days and strokes on that side up to 4 years. In a separate trial, adding surgery did not clearly help (3.7% against 5.3%). The two trials do not show which procedure is better. Whether to consider revascularization at all is an unhurried talk for another day.' : 'The artery did not cause the stroke, and at this degree of narrowing without symptoms a procedure is not advised. CREST-2 studied 70% or more.', arr: null, ref: ['crest2'] };
  if (near) return { go: 1, head: 'Medicine for most patients', why: 'Beyond a near-occlusion the artery has collapsed and little flow is left. In the pooled trials opening it showed no lasting benefit at 5 years. Consider a procedure if symptoms keep coming back.', arr: -1.7, ref: ['cetc3'] };
  if (sten < 50) return { go: 0, head: 'No procedure', why: sten < 30 ? 'Below 30% a procedure caused more strokes than it prevented.' : 'From 30 to 49% a procedure had no clear effect. Look for other causes of the stroke too.', arr: sten < 30 ? -2.2 : 3.2, ref: ['cetc3', 'g21'] };
  const strong = sten >= 70, how = 'Surgery or a stent? That depends on many factors: age, anatomy, timing, other illness, what the patient wants and the team\'s own results. The vascular team and the patient settle it together. At low or standard surgical risk, the Society for Vascular Surgery recommends surgery over a stent placed through the leg. The 2021 guideline finds surgery reasonable from age 70, and when the procedure is done within a week of the stroke.';
  const late = d > 84 ? ' More than 12 weeks after the last symptoms, 125 people need a procedure to prevent one stroke, so the case for it is weak.' : d > 14 ? ' The best window has passed. Benefit falls quickly after two weeks, so do not lose more time.' : d < 2 ? ' Emergency revascularization in the first 48 hours is not advised: the 2026 guideline found no benefit, and in a large pooled analysis strokes and deaths were more common then than on days 3 to 14. Repeated TIAs or changing symptoms are different: call the specialist team now. A large infarct or bleeding is a reason to wait longer.' : ' Open the artery within 14 days of the last symptoms.';
  return { go: d > 84 ? 1 : 2, head: d > 84 ? 'The benefit has mostly gone' : d < 2 ? 'Plan it for day 3 to 14' : strong ? (d > 14 ? 'Open the artery as soon as possible' : 'Open the artery within two weeks') : 'Revascularization is recommended if the patient suits it', why: late.trim() + ' ' + how + (!strong && sex === 'f' ? ' At 50 to 69% women gained less than men, so discuss it openly.' : '') + (!strong ? ' Medicine has improved since these trials. In ECST-2, a procedure showed no benefit at 2 years in people at low or intermediate risk.' : '') + ' There is no fixed upper age. General health, disability and life expectancy count more.' + ' The team\'s rate of stroke or death should be below 6%.', arr: strong ? 16 : 4.6, ref: ['cetc3', 'cetc4', 'g21', 'svs', ...(strong ? [] : ['ecst2']), ...(d < 2 ? ['ais'] : [])] };
}
export const ropeAge = a => a < 30 ? 5 : a < 40 ? 4 : a < 50 ? 3 : a < 60 ? 2 : a < 70 ? 1 : 0;
export function pfo({ age, htn, dm, prior, smoke, cortex, shunt, asa, other }) {
  const parts = [['Age', ropeAge(age), 5], ['No hypertension', +!htn, 1], ['No diabetes', +!dm, 1], ['No earlier stroke or TIA', +!prior, 1], ['Does not smoke', +!smoke, 1], ['Infarct in the cortex', +!!cortex, 1]], rope = parts.reduce((n, x) => n + x[1], 0), risky = !!(shunt || asa);
  const cls = rope >= 7 ? (risky ? 'probable' : 'possible') : risky ? 'possible' : 'unlikely';
  const D = { probable: [.10, 2.1, .65], possible: [.38, 2.1, 1.53], unlikely: [1.14, -.7, 4.41] }[cls];
  const o = { parts, rope, cls, hr: D[0], arr: D[1], af: D[2], ref: ['scope', 'rope', 'g21'] };
  if (other) return { ...o, go: 0, head: 'Treat the other cause instead', why: 'The score only applies when the workup found no other cause. With one present, the PFO is probably a bystander.' };
  const old = age > 60;
  if (cls === 'unlikely') return { ...o, go: 0, head: 'Do not close it', why: 'The PFO is probably a bystander. In the pooled trials closure did not lower stroke risk in this group, and it caused the most atrial fibrillation.' };
  if (old) return { ...o, go: 1, head: 'Decide with a heart and stroke team', why: 'The trials behind these numbers stopped at age 60. Smaller studies suggest that selected older people with a large shunt or an atrial septal aneurysm may benefit. Look hard for atrial fibrillation first.' };
  return { ...o, go: risky ? 2 : 1, head: cls === 'probable' ? 'Offer closure' : risky ? 'Closure is reasonable' : 'Closure can be discussed', why: cls === 'probable' ? 'The PFO probably caused this stroke, and closure cut the recurrence rate by about 90% in this group. The yearly risk without it is about 1%, so there is time to plan. These numbers come from people aged 18 to 60 in whom no other cause was found.' : 'The PFO may have caused this stroke. Closure cut the recurrence rate by about 60% in this group.' + (risky ? '' : ' Without a large shunt or a septal aneurysm, the 2021 guideline calls the benefit not well established.') + ' Discuss the gain against the procedure and a small risk of atrial fibrillation.' };
}
