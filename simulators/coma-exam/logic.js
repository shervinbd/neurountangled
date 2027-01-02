// The findings of each patient, the reflexes worked out from them, and the two coma scores.
// Nothing here draws. stage.js moves the patient from the same findings, so picture, wording and score always agree.
(function (root) {
  const other = s => s === 'L' ? 'R' : 'L', NAME = { L: 'left', R: 'right' };
  const full = () => ({ l: 1, r: 1, u: 1, d: 1 }), none = () => ({ l: 0, r: 0, u: 0, d: 0 });
  // wake: 'open' | 'voice' | 'pain' | 'none'.  arm: 6 obeys, 5 localizes, 4 withdraws, 3 flexor posture, 2 extensor posture, 1 nothing.
  // pup: [width in mm, light reaction 0 to 1].  move: how far each eye can be driven to the patient's left, right, up and down.
  // look: awake and obeys. track: eyes follow or blink on request. aware: conscious but cannot move. tube: breathing tube, so no speech and a ventilator.
  // neck: clear | unknown. ears: 1 when that eardrum is intact and the canal clear. vit: pulse, blood pressure, oxygen saturation.
  // aff: how much of the light each eye passes on, 0 to 1. nt: Glasgow parts that cannot be tested, with the reason, such as { E: 'swollen lids' }.
  // rest: where each eye sits, +x is the patient's left.  spont: still | rove | bob | fix.  v5 cornea feels, v7 lids close.
  function base(x) {
    return Object.assign({ wake: 'open', verbal: 5, arm: { L: 6, R: 6 }, weak: { L: 0, R: 0 }, pup: { L: [3.5, 1], R: [3.5, 1] }, ptosis: { L: 0, R: 0 }, move: { L: full(), R: full() }, rest: { L: [0, 0], R: [0, 0] }, spont: 'fix',
      v5: { L: 1, R: 1 }, v7: { L: 1, R: 1 }, face: { L: 0, R: 0 }, cough: 1, breath: 'regular', look: 0, track: 0, tube: 0, aff: { L: 1, R: 1 }, nt: {}, neck: 'clear', ears: { L: 1, R: 1 }, vit: { hr: 84, bp: '138/80', o2: 97 } }, x);
  }
  const AWAKE = () => base({ look: 1, track: 1, vit: { hr: 74, bp: '124/76', o2: 98 } });

  /* ---------- breathing: chest volume from 0 to 1 at any second, the same every time ---------- */
  const hash = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  const puff = (u, up) => u < 0 || u > 1 ? 0 : u < up ? .5 - .5 * Math.cos(u / up * Math.PI) : .5 + .5 * Math.cos((u - up) / (1 - up) * Math.PI);
  const ataxic = (() => { const list = []; let t = 0; for (let i = 0; t < 120; i++) { const len = 1.1 + 1.3 * hash(i), gap = hash(i + 50) > .72 ? 3 + 6 * hash(i + 90) : .1 + 1.6 * hash(i + 130); list.push([t, len, .22 + .78 * hash(i + 200)]); t += len + gap; } list.end = t; return list; })();
  const BREATH = {
    regular: { name: 'Regular', rate: '14 a minute', say: 'Breathing is even, about 14 a minute.', at: t => .5 * puff((t % 4.3) / 3.1, .42) },
    cs: { name: 'Cheyne-Stokes', rate: 'uneven, with pauses', say: 'Breaths grow deeper, then shallower, then stop for about 15 seconds. The cycle repeats.', at: t => { const c = t % 42; if (c > 27) return 0; return (.12 + .88 * Math.sin(c / 27 * Math.PI)) * puff((c % 2.25) / 1.9, .42); } },
    cnh: { name: 'Fast and deep', rate: '32 a minute', say: 'Breathing is fast, deep and regular, about 32 a minute, with no pauses.', at: t => .95 * puff((t % 1.875) / 1.8, .45) },
    apneustic: { name: 'Apneustic', rate: '6 a minute', say: 'Each breath in is held for 2 to 3 seconds before it is let out.', at: t => { const c = t % 9.5; return .8 * (c < 1.3 ? .5 - .5 * Math.cos(c / 1.3 * Math.PI) : c < 4.2 ? 1 : c < 5.4 ? .5 + .5 * Math.cos((c - 4.2) / 1.2 * Math.PI) : 0); } },
    ataxic: { name: 'Ataxic', rate: 'uneven', say: 'Breaths come at random, some deep and some shallow, with uneven gaps.', at: t => { t %= ataxic.end; for (const [a, n, h] of ataxic) if (t >= a && t < a + n) return h * puff((t - a) / n, .42); return 0; } },
    slow: { name: 'Slow', rate: '5 a minute', say: 'Breathing is slow and shallow, about 5 a minute.', at: t => .36 * puff((t % 12) / 3.4, .42) },
    // on a ventilator set at 14 a minute, with or without breaths of the patient's own in between
    over: { name: 'Above the ventilator rate', rate: 'ventilator set at 14', say: 'The ventilator gives 14 breaths a minute. The patient adds uneven breaths of their own in between.', at: t => Math.max(.55 * puff((t % 4.3) / 1.9, .5), hash(Math.floor(t / 4.3) + 7) > .45 ? .38 * puff((t % 4.3 - 2.3) / 1.6, .45) : 0) },
    vent: { name: 'At the ventilator rate', rate: 'ventilator set at 14', say: 'The chest rises 14 times a minute, only when the ventilator pushes. No breaths of their own.', at: t => .55 * puff((t % 4.3) / 1.9, .5) }
  };

  /* ---------- the levels ---------- */
  // Losing a level also loses the reflexes that run through it.
  const LEVELS = ['Awake', 'Early diencephalon', 'Late diencephalon', 'Midbrain', 'Lower pons', 'Medulla'];
  const central = [
    AWAKE(),
    base({ wake: 'voice', verbal: 4, arm: { L: 5, R: 5 }, pup: { L: [2.2, 1], R: [2.2, 1] }, spont: 'rove', breath: 'cs', vit: { hr: 80, bp: '152/84', o2: 96 } }),
    base({ wake: 'none', verbal: 1, arm: { L: 3, R: 3 }, pup: { L: [2, 1], R: [2, 1] }, spont: 'still', breath: 'cs', vit: { hr: 76, bp: '168/86', o2: 95 } }),
    base({ wake: 'none', verbal: 1, arm: { L: 2, R: 2 }, pup: { L: [4.5, 0], R: [4.5, 0] }, spont: 'still', breath: 'cnh', rest: { L: [.1, 0], R: [-.1, 0] }, vit: { hr: 62, bp: '188/88', o2: 96 }, move: { L: { l: .8, r: 0, u: 0, d: 0 }, R: { l: 0, r: .8, u: 0, d: 0 } } }),
    base({ wake: 'none', verbal: 1, arm: { L: 1, R: 1 }, pup: { L: [4.5, 0], R: [4.5, 0] }, spont: 'still', tube: 1, breath: 'over', vit: { hr: 50, bp: '208/92', o2: 98 }, move: { L: none(), R: none() }, v5: { L: 0, R: 0 }, v7: { L: 0, R: 0 } }),
    base({ wake: 'none', verbal: 1, arm: { L: 1, R: 1 }, pup: { L: [5.5, 0], R: [5.5, 0] }, spont: 'still', tube: 1, breath: 'vent', vit: { hr: 112, bp: '84/46', o2: 98 }, move: { L: none(), R: none() }, v5: { L: 0, R: 0 }, v7: { L: 0, R: 0 }, cough: 0 })
  ];
  const ULEVELS = ['Awake', 'Early third nerve', 'Late third nerve', 'Midbrain', 'Lower pons', 'Medulla'];
  // s is the side of the mass. notch: the opposite peduncle is pressed on the tentorium, so the weak side is the side of the mass.
  function uncal(s, stage, notch) {
    const o = other(s), w = notch ? s : o, g = notch ? o : s, k = s === 'L' ? 1 : -1, away = s === 'L' ? 'r' : 'l';
    if (!stage) return AWAKE(); if (stage > 3) return central[stage];
    if (stage === 1) { const f = base({ wake: 'voice', verbal: 4, vit: { hr: 78, bp: '156/86', o2: 97 } }); f.pup[s] = [6, .25]; f.arm = { [w]: 4, [g]: 5 }; f.weak[w] = 1; f.face[w] = notch ? 0 : .5; return f; }
    if (stage === 2) { const f = base({ wake: 'none', verbal: 1, spont: 'still', breath: 'cnh', vit: { hr: 68, bp: '178/88', o2: 97 } }); f.pup[s] = [8, 0]; f.pup[o] = [3, 1]; f.ptosis[s] = 1; f.rest[s] = [.62 * k, -.3]; f.move[s][away] = 0; f.move[s].u = 0; f.move[s].d = .15; f.arm = { [w]: 2, [g]: 4 }; f.weak[w] = 1; f.face[w] = notch ? 0 : .6; return f; }
    const f = base({ wake: 'none', verbal: 1, spont: 'still', breath: 'cnh', vit: { hr: 58, bp: '196/90', o2: 96 }, arm: { L: 2, R: 2 }, move: { L: { l: .7, r: 0, u: 0, d: 0 }, R: { l: 0, r: .7, u: 0, d: 0 } }, rest: { L: [.15, 0], R: [-.15, 0] } }); f.pup[s] = [7, 0]; f.pup[o] = [5, 0]; f.rest[s] = [.5 * k, -.2]; return f;
  }

  /* ---------- reflexes ---------- */
  const mm = v => (Math.round(v * 2) / 2) + ' mm';
  const after = (p, gain = 1) => p[0] - p[1] * gain * Math.max(.3, p[0] - Math.max(1, p[0] * .52)); // width in bright light. gain: how well the lit eye sees it
  const lit = (f, s) => ({ L: after(f.pup.L, f.aff[s]), R: after(f.pup.R, f.aff[s]) }); // both pupils with the light in eye s
  const react = r => r > .6 ? 'brisk' : r > 0 ? 'slow' : 'none';
  // Head turned toward s: the eyes are driven the other way. Cold water in ear s: the eyes are driven toward s.
  const driven = (f, dir) => ({ L: f.move.L[dir], R: f.move.R[dir] });
  const word = g => g > .85 ? 'moves fully' : g > .45 ? 'moves most of the way' : g > .1 ? 'barely moves' : 'does not move';
  const pair = (g, all, nil) => { const a = word(g.L), b = word(g.R); if (a === b) return g.L > .85 ? all : g.L <= .1 ? nil : `Each eye ${a}.`; return `The right eye ${b}. The left eye ${a}.`; };
  const ARM = { 5: s => `the ${s} hand reaches for your hand`, 4: s => `the ${s} arm pulls away`, 3: s => `the ${s} arm bends slowly at the elbow and wrist`, 2: s => `the ${s} arm straightens and turns inwards`, 1: s => `the ${s} arm does not move` };
  const cap = s => s[0].toUpperCase() + s.slice(1);
  function pain(f, s, where) {
    if (f.wake === 'open' && f.arm.L === 6) return 'They say "ouch" and push you off.';
    if (f.aware) return 'No arm or leg moves. The eyes stay open. No sound.';
    const a = { ...f.arm }; if (where === 'nail' && a[s] === 5) a[s] = 4; // the pressed hand pulls back
    // One nail tests one arm. The trapezius is a central stimulus, so both arms are watched.
    const t = where === 'nail' ? cap(ARM[a[s]](NAME[s])) + '. This tests that arm only.' : a.L === a.R ? { 5: 'Both hands reach for your hand.', 4: 'Both arms pull away.', 3: 'Both arms bend slowly at the elbow and wrist. The legs straighten.', 2: 'Both arms straighten and turn inwards. The legs straighten.', 1: 'Neither arm moves.' }[a.L] : cap(ARM[a.R]('right')) + '. ' + cap(ARM[a.L]('left')) + '.';
    const g = grimace(f), e = f.wake === 'pain' ? ' The eyes open.' : f.wake === 'voice' ? ' The eyes open.' : ' The eyes stay shut.';
    const voice = f.tube ? '' : ['', ' No sound.', ' A groan, no words.', ' A single word.', ' They say "stop" clearly.', ' They say "stop" clearly.'][f.verbal];
    return t + e + voice + (g === 'none' ? ' No grimace.' : g === 'both' ? ' Both sides of the face grimace.' : ` The ${g} side of the face grimaces less.`);
  }
  function grimace(f) { if (!f.v7.L && !f.v7.R || f.arm.L < 2 && f.arm.R < 2 && !f.v5.L) return 'none'; if (f.face.L > .3) return 'left'; if (f.face.R > .3) return 'right'; return 'both'; }
  const NO_TUBE = 'Not tested. There is no breathing tube, and suction to the windpipe is not a routine test without one.';
  const NO_COUGH = 'Not tested yet. An untested cough is not an absent cough.';
  // Why a test must not or cannot be done. seen: which safety checks the learner has made.
  function blocked(f, act, s, seen) {
    if (f.aware && (act === 'turn' || act === 'nod' || act === 'cold')) return seen.cmd ? 'Not needed. This patient is awake and aware. Ask them to look up, down and to each side instead.' : 'The eyes are open, so this patient may be aware. Ask for blinks and a look up first.';
    if (act === 'turn' || act === 'nod') return !seen.neck ? 'Check the neck first. Moving an injured neck or skull base can cause harm.' : f.neck !== 'clear' ? 'Not testable. The neck has not been cleared. An untested reflex is not an absent reflex.' : '';
    if (act === 'cold') return !seen.ears ? 'Look in the ears first. The canal must be clear and the eardrum intact.' : !f.ears[s] ? `Not testable. There is blood behind the ${NAME[s]} eardrum.${f.ears[other(s)] ? ' Use the other ear.' : ''}` : '';
    return act !== 'cough' || f.look ? '' : !f.tube ? NO_TUBE : f.cough == null ? NO_COUGH : '';
  }
  // Speech follows the verbal score and the tube, not how awake the eyes look.
  const EYES = { open: f => f.aware ? 'The eyes are open and turn up toward your voice.' : f.track ? 'They look at you.' : 'The eyes are open but do not turn to you.', voice: () => 'The eyes open, then drift shut.', pain: () => 'The eyes stay shut.', none: () => 'The eyes stay shut.' };
  const speech = f => f.tube ? 'A breathing tube blocks speech, so speech cannot be tested.' : (f.wake === 'pain' || f.wake === 'none') && f.verbal > 1 ? 'No sound to your voice. Listen again when you press.' : ['', 'No sound.', 'A groan, no words.', 'Single words that do not answer you.', 'They give their name, but say they are at home and that it is 1998.', 'They give their name, the hospital and the right month.'][f.verbal];
  // What an examiner does and sees. Observation only: no level is named here.
  function see(f, act, s) {
    const S = NAME[s], up = f.wake === 'open' && f.arm.L === 6;
    switch (act) {
      case 'look': return [`You stand at the foot of the bed`, f.wake === 'open' ? (f.aware ? 'The eyes are open. Nothing else moves.' : 'Eyes open, looking around, moving both arms.') : 'The eyes are closed. ' + (f.arm.L < 4 && f.arm.L > 1 && f.arm.L === f.arm.R ? (f.arm.L === 3 ? 'The arms rest slightly bent.' : 'The arms rest straight and turned in.') : 'The arms lie still.')];
      case 'breathe': return ['You watch the chest for a minute', BREATH[f.breath].say];
      case 'name': return ['You call loudly and ask for name, place and month', EYES[f.wake](f) + ' ' + speech(f)];
      case 'cmd': return ['You ask for two blinks, then a look up', f.aware ? 'Two blinks. Then both eyes look up.' : up ? 'Two blinks. Then both eyes look up.' : 'Nothing happens.'];
      case 'gaze': return ['You ask for a look to the left, then to the right', up ? 'Both eyes look left, then right.' : f.aware ? 'The eyes stay in the middle. They do not go to either side.' : 'Nothing happens.'];
      case 'fist': return ['You ask for a fist', up ? 'Both hands make a fist.' : 'Neither hand moves.'];
      case 'trap': return [`You squeeze the ${S} trapezius`, pain(f, s)];
      case 'nail': return [`You press the ${S} nail bed`, pain(f, s, 'nail')];
      case 'lids': { const t = pup => `Right pupil ${mm(f.pup.R[0])}, left pupil ${mm(f.pup.L[0])}. `; const r = f.rest, off = e => Math.abs(r[e][0]) > .3 || Math.abs(r[e][1]) > .2;
        const g = f.spont === 'rove' ? 'Both eyes drift slowly from side to side together.' : f.spont === 'bob' ? 'Both eyes jerk down fast, then drift back up slowly, again and again.' : off('L') && off('R') ? (r.L[1] < -.3 && r.R[1] < -.3 ? 'Both eyes point down and in, toward the nose.' : 'The eyes sit turned outwards.') : off('L') || off('R') ? (() => { const e = off('L') ? 'L' : 'R'; return `The ${NAME[e]} eye sits down and out. The ${NAME[other(e)]} eye looks straight ahead.`; })() : f.spont === 'fix' && f.wake === 'open' ? 'The eyes look at you.' : 'The eyes look straight ahead and stay still.'; return [f.wake === 'open' ? 'You look at the eyes' : 'You lift both lids', t() + g]; }
      case 'light': { const o = other(s), d = e => { const p = f.pup[e], r = react(p[1] * f.aff[s]); if (r !== 'none' && p[0] < 1.5) return `The ${NAME[e]} pupil is ${mm(p[0])} and narrows a trace. You need a magnifier to see it`; return r === 'none' ? `The ${NAME[e]} pupil stays at ${mm(p[0])}` : `The ${NAME[e]} pupil ${r === 'slow' ? 'narrows slowly' : 'narrows'} from ${mm(p[0])} to ${mm(lit(f, s)[e])}`; }; return [`You shine a light in the ${S} eye`, `${d(s)}. ${d(o)}.`]; }
      case 'turn': { if (f.look) return ['You turn the head to the right, then to the left', 'The eyes stay on your face as the head turns. An awake person can also do this by looking, so it does not test the reflex alone.']; const l = driven(f, 'l'), r = driven(f, 'r'), A = pair(l, 'both eyes swing fully to the left', 'the eyes ride along with the head'), B = pair(r, 'both eyes swing fully to the right', 'the eyes ride along with the head'); return ['You turn the head to the right, then to the left', `Head right: ${A[0].toLowerCase() + A.slice(1).replace(/\.$/, '')}. Head left: ${B[0].toLowerCase() + B.slice(1).replace(/\.$/, '')}.`]; }
      case 'nod': { if (f.look) return ['You tip the head back, then forward', 'The eyes stay on your face. An awake person can also do this by looking.']; const u = driven(f, 'u'), d = driven(f, 'd'), A = pair(d, 'both eyes swing down', 'the eyes ride along with the head'), B = pair(u, 'both eyes swing up', 'the eyes ride along with the head'), z = q => q[0].toLowerCase() + q.slice(1).replace(/\.$/, ''); return ['You tip the head back, then forward', `Head back: ${z(A)}. Head forward: ${z(B)}.`]; }
      case 'cold': { const g = driven(f, s === 'L' ? 'l' : 'r'); if (up) return [`Cold water runs into the ${S} ear`, `The eyes drift toward the ${S} ear and flick back, again and again. It makes an awake person very dizzy and is shown only for comparison.`]; if (f.aware && !g.L && !g.R) return [`Cold water runs into the ${S} ear`, 'After a minute the eyes have not moved sideways.']; return [`Cold water runs into the ${S} ear`, pair(g, `Both eyes drift slowly to the ${S} and stay there. No quick flicks back.`, 'After a minute the eyes have not moved.')]; }
      case 'cornea': { const a = f.v5[s], l = f.v7.L && a, r = f.v7.R && a; return [`You touch the ${S} cornea`, l && r ? 'Both eyes blink.' : l ? 'Only the left eye blinks.' : r ? 'Only the right eye blinks.' : 'No blink on either side.']; }
      case 'cough': return f.look ? ['You ask for a cough', 'A strong cough.'] : f.tube ? f.cough == null ? ['You plan to pass a suction catheter down the breathing tube', NO_COUGH] : ['You pass a suction catheter down the breathing tube', f.cough ? 'A cough.' : 'No cough.'] : ['You look for a breathing tube', NO_TUBE];
      case 'neck': return ['You check whether the neck is safe to move', f.neck === 'clear' ? (f.neckSay || 'No fall or injury, and no sign of a skull base fracture. The head can be turned.') : 'The collar is on and the neck scan has not been read. Do not move the head. These tests cannot be done yet.'];
      case 'ears': { const bad = f.ears.L ? f.ears.R ? '' : 'R' : 'L'; if (!f.ears.L && !f.ears.R) return ['You look in both ears', 'Blood behind both eardrums, which can mean a skull base fracture. Do not put water in either ear.']; return ['You look in both ears', bad ? `Blood behind the ${NAME[bad]} eardrum, which can mean a skull base fracture. Do not put water in that ear. The ${NAME[other(bad)]} ear is clear and its eardrum is intact.` : 'Both canals are clear and both eardrums are intact.']; }
    }
  }

  /* ---------- scores ---------- */
  function gcs(f) {
    const best = Math.max(f.arm.L, f.arm.R), E = f.nt.E ? 'NT' : { open: 4, voice: 3, pain: 2, none: 1 }[f.wake], V = f.tube || f.nt.V ? 'NT' : f.verbal, M = f.nt.M ? 'NT' : best;
    return { E, V, M, total: [E, V, M].includes('NT') ? null : E + V + M }; // no total when a part cannot be tested
  }
  const blinkWord = b => b.L && b.R ? 'both eyes blink' : b.L ? 'only the left blinks' : b.R ? 'only the right blinks' : 'no blink';
  function four(f) {
    const best = Math.max(f.arm.L, f.arm.R), E = f.wake === 'open' ? (f.track ? 4 : 3) : f.wake === 'voice' ? 2 : f.wake === 'pain' ? 1 : 0;
    const M = best === 6 ? 4 : best === 5 ? 3 : best > 2 ? 2 : best === 2 ? 1 : 0;
    const lr = f.pup.L[1] > 0, rr = f.pup.R[1] > 0, touch = s => ({ L: f.v5[s] && f.v7.L, R: f.v5[s] && f.v7.R }), blinks = [touch('L').L, touch('L').R, touch('R').L, touch('R').R], cor = blinks.some(Boolean), wide = (!lr && f.pup.L[0] >= 6) !== (!rr && f.pup.R[0] >= 6);
    const cough = f.look ? 1 : !f.tube || f.cough == null ? null : f.cough ? 1 : 0; // 1 present, 0 absent, null not tested
    // The NT here is this page's own rule, not part of the published scale. The scale has no grade for one fixed pupil that is not wide, or for a blink missing on one side only. Those get NT and the findings in words, never a normal-looking number. A cough that could not be tested never counts as absent.
    const odd = lr !== rr && !wide || cor && !blinks.every(Boolean);
    const B = odd ? 'NT' : !lr && !rr ? (cor ? 2 : cough === null ? 'NT' : cough) : !cor ? 2 : wide && (!lr || !rr) ? 3 : 4;
    const Rr = f.tube ? (f.breath === 'vent' ? 0 : 1) : f.breath === 'cs' ? 3 : f.breath === 'ataxic' || f.breath === 'apneustic' ? 2 : 4;
    return { E, M, B, R: Rr, total: B === 'NT' || f.nt.E || f.nt.M ? null : E + M + B + Rr, note: B === 'NT' ? `Brainstem part not graded. Writing NT here is this page\'s own rule, because the FOUR scale does not grade this pattern. Right pupil ${rr ? 'reacts' : 'fixed'}, left pupil ${lr ? 'reacts' : 'fixed'}. Touching the right cornea: ${blinkWord(touch('R'))}. Touching the left cornea: ${blinkWord(touch('L'))}.${cough === null ? ' Cough not tested.' : ''}` : '' };
  }
  const api = { base, AWAKE, BREATH, LEVELS, ULEVELS, central, uncal, see, blocked, gcs, four, after, lit, react, grimace, driven, other, NAME, mm };
  if (typeof module !== 'undefined') module.exports = api; else root.Coma = api;
})(typeof window === 'undefined' ? globalThis : window);
