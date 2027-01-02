// The patient's path. Each step is marked: 'published' (a published median as it stands), 'estimate' (published figures that we combined
// or carried over to this patient) or 'illustrative' (our own number).
// Nothing here depends on race, sex, language or insurance: published gaps for those are shown beside the path, not built into it.
export const LEVERS = [
  { id: 'place', name: 'Where the patient lives', options: [['city', 'City'], ['town', 'Town, no thrombectomy nearby'], ['rural', 'Rural county']] },
  { id: 'ride', name: 'How the patient gets to the hospital', options: [['ahead', '911, crew calls ahead'], ['quiet', '911, no call ahead'], ['car', 'Family car']] },
  { id: 'call', name: 'When someone asks for help', options: [[10, 'After 10 minutes'], [60, 'After 1 hour'], [180, 'After 3 hours']] },
  { id: 'lang', name: 'Language', options: [['english', 'Speaks English'], ['interpreter', 'Other language, professional interpreter'], ['none', 'Other language, no interpreter']] },
  { id: 'cover', name: 'Insurance', options: [['private', 'Private'], ['medicaid', 'Medicaid'], ['none', 'None']] },
];
export const START = { place: 'city', ride: 'ahead', call: 10, lang: 'english', cover: 'private' };
export const DRUG_LIMIT = 270, EARLY_EVT = 360, SLOPE_END = 270, PER_15 = 0.91;

export function path(s) {
  const steps = [], add = (id, kind, min, label, basis, why, refs = []) => steps.push({ id, kind, min, label, basis, why, refs });
  const car = s.ride === 'car', rural = s.place === 'rural', direct = s.place === 'city' && !car;
  add('call', 'wait', s.call, car ? 'Until the family decides to go' : 'Until someone calls 911', 'illustrative', 'You choose this one. It is not an average.');
  if (car) add('ready', 'wait', 10, 'Getting into the car', 'illustrative', '');
  else {
    add('ambulance', 'wait', rural ? 13 : 6, 'Ambulance on its way', 'published', `Median from the 911 call to arrival: 6 minutes in urban and suburban areas, 13 in rural ones.`, ['mell']);
    add('scene', 'wait', 15, 'Crew with the patient', 'published', 'The time on scene that the STRATIS investigators used when they modeled ambulance routes.', ['froehler']);
  }
  const drive = rural ? 30 : s.place === 'town' ? 15 : car ? 10 : 15;
  add('drive', 'road', drive, direct ? 'Drive to a thrombectomy center' : 'Drive to the nearest hospital', 'illustrative', s.place === 'city' ? (car ? 'We assume that the nearest hospital does not do thrombectomy. In real life some families do drive to a center that does.' : 'The crew passes a closer hospital that does not do thrombectomy.') : '');
  const arrive = steps.reduce((n, x) => n + x.min, 0), slow = s.ride === 'ahead' ? 0 : 5;
  const needle = arrive + (direct ? 37 : 55) + slow;
  if (direct) add('door', 'hospital', 100 + slow, 'Hospital door to start of thrombectomy', slow ? 'estimate' : 'published', `Median 100 minutes for patients who came straight from the scene by ambulance.${slow ? ' The 5 minutes more without a call ahead are our assumption. No study we found measured them for thrombectomy. In a national registry, the first scan came 7 minutes later and the drug 4.5 minutes later, after adjustment.' : ''}`, slow ? ['jahan', 'lin'] : ['jahan']);
  else {
    add('dido', 'hospital', 132 + { ahead: -15, quiet: 7, car: 0 }[s.ride] + (rural ? 10 : 0), 'First hospital, door in to door out', 'estimate', `We start from 132 minutes, the median for all patients who could have thrombectomy, however they arrived. ${{ ahead: 'We take off 15: a call ahead was linked to 15 minutes less than arriving by private car, after adjustment.', quiet: 'We add 7: an ambulance without a call ahead was linked to 7 minutes more than arriving by private car, after adjustment.', car: 'We use it as it is for a private car. The study gives no separate median for these patients.' }[s.ride]}${rural ? ' We add 10 because rural hospitals took that much longer than urban ones, after adjustment.' : ''}`, ['stamm']);
    if (s.place === 'town') add('transfer', 'road', 35, 'Transfer to a thrombectomy center', 'published', 'Median transport time between hospitals in the STRATIS registry.', ['froehler']);
    else add('transfer', 'road', rural ? 75 : 20, 'Transfer to a thrombectomy center', 'illustrative', '');
    add('door2', 'hospital', 65, 'Second hospital, door to start of thrombectomy', 'published', 'Median for patients transferred from another hospital.', ['jahan']);
  }
  const puncture = steps.reduce((n, x) => n + x.min, 0);
  return { steps, arrive, needle, puncture, direct,
    drug: needle <= DRUG_LIMIT ? 'yes' : 'no',
    evt: puncture <= EARLY_EVT ? 'early' : 'late' };
}
// Of 100 treated people, how many fewer are independent at discharge than on a faster path.
// The published slope covers 30 to 270 minutes from onset to thrombectomy, so there is no answer (null) for a later start.
export const fewer = (slow, fast) => slow > SLOPE_END ? null : Math.round((slow - fast) / 15 * PER_15);
export const span = m => { const h = Math.floor(m / 60), r = Math.round(m % 60); return [h && `${h} h`, (r || !h) && `${r} min`].filter(Boolean).join(' '); };
export const clock = m => { const t = 9 * 60 + Math.round(m), h = Math.floor(t / 60) % 24; return `${h % 12 || 12}:${String(t % 60).padStart(2, '0')}\u00a0${h < 12 ? 'AM' : 'PM'}`; };
