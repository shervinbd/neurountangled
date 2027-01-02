/* The patient in the live lecture. lecture.js calls these through frame.contentWindow.Room:
   show(who, view), run(action, side), line(clip, who, text), hush(). Voices come from "Stroke or mimic?" (one file) and from "One stroke patient" (a file each). */
(() => {
  const $ = i => document.getElementById(i), S = Stage($('gl'), () => { $('load').hidden = false; $('load').textContent = 'The 3D view stopped. Reload the page to bring the patient back.'; });
  const from = id => { const c = CASES.find(c => c.id === id); return { ...c, f: c.f }; }, D = { id: 'dr', sex: 'm', skin: 2, hair: 2, gown: 0, sp: 'broca' }, hypo = from('hypo'), M = { sex: 'm', skin: 1, hair: 1, gown: 0, sp: 'umn' }, I = { sex: 'f', look: 2, skin: 0, hair: 2, gown: 1, sp: 'normal' };
  const WHO = {
    daniel: { ...D, f: { loc: 0, cmd: [1, 1], q: [0, 1], gaze: { dev: 'L', over: 1 }, face: { R: [0, .95] }, arm: { R: 3 }, leg: { R: 2 }, sens: { R: { f: 1, a: 1, t: 1, l: 1 } }, lang: 2, dys: 1 } },
    better: { ...D, f: { loc: 0, cmd: [1, 1], face: { R: [0, .42] }, arm: { R: 1 }, lang: 1, dys: 0 } },
    hypo, sweet: { ...hypo, f: { ...hypo.f, face: {}, arm: { R: 0 }, leg: { R: 0 }, dys: 0 } }, parietal: from('parietal'), pca: from('pca'), rmca: from('rmca'),
    ruth: { id: 'ruth', sex: 'f', look: 2, skin: 0, hair: 2, gown: 1, sp: 'umn', f: { loc: 0, cmd: [1, 1], gaze: { dev: 'R', over: 1 }, vf: ['UL', 'LL'], face: { L: [0, .95] }, arm: { L: 4 }, leg: { L: 4 }, sens: { L: { f: 1, a: 1, t: 1, l: 1 } }, ext: { tact: 'L', vis: 'L', hand: 1, space: 1 }, lang: 0, dys: 1 } },
    vera: { id: 'vera', sex: 'f', look: 1, skin: 1, hair: 2, gown: 0, sp: 'umn', f: { loc: 0, cmd: [1, 1], face: { R: [0, .85] }, arm: { R: 2 }, leg: { R: 1 }, sens: { R: { f: 0, a: 1, t: 1, l: 1 } }, lang: 1, dys: 1 } },
    smile: { id: 'smile', sex: 'm', skin: 0, hair: 2, gown: 1, sp: 'umn', f: { loc: 0, cmd: [1, 1], face: { R: [0, .42] }, sens: { R: { a: 1 } }, lang: 0, dys: 0 } },
    walk: { id: 'walk', sex: 'm', skin: 1, hair: 2, gown: 0, sp: 'umn', f: { loc: 0, cmd: [1, 1], leg: { R: 2 }, lang: 0, dys: 0 } },
    rosa: { id: 'rosa', sex: 'f', look: 2, skin: 1, hair: 2, gown: 0, sp: 'normal', f: { loc: 1, cmd: [1, 1], vf: ['UL', 'LL'], arm: { L: 2 }, leg: { L: 0 }, sens: { L: { a: 1 } }, ext: { tact: 'L', vis: 'L', hand: 1, space: 1 }, lang: 0, dys: 0 } },
    omar: { id: 'omar', sex: 'm', skin: 2, hair: 2, gown: 1, sp: 'umn', f: { loc: 0, cmd: [1, 1], gaze: { dev: 'R', over: 1 }, face: { L: [0, .6] }, arm: { L: 2 }, leg: { L: 2 }, ext: { vis: 'L', space: 1 }, lang: 0, dys: 0 } },
    nadia: { id: 'nadia', sex: 'f', look: 1, skin: 2, hair: 1, gown: 0, sp: 'umn', f: { loc: 0, cmd: [0, 1], q: [0, 0], gaze: { dev: 'L', over: 1 }, vf: ['UR', 'LR'], face: { R: [0, .95] }, arm: { R: 4 }, leg: { R: 3 }, sens: { R: { f: 1, a: 1, t: 1, l: 1 } }, lang: 2, dys: 1 } },
    paul: { id: 'paul', sex: 'm', skin: 0, hair: 1, gown: 1, sp: 'umn', f: { loc: 0, cmd: [1, 1], face: { R: [0, .42] }, arm: { R: 1 }, leg: { R: 0 }, lang: 1, dys: 1 } },
    marcus: { ...M, id: 'marcus', f: { loc: 0, cmd: [0, 1], q: [0, 0], gaze: { dev: 'L', over: 1 }, face: { R: [0, .95] }, arm: { R: 3 }, leg: { R: 2 }, sens: { R: { f: 1, a: 1, t: 1, l: 1 } }, lang: 2, dys: 1 } }, marcusLeg: { ...M, id: 'marcus', f: { loc: 0, cmd: [0, 1], q: [0, 0], gaze: { dev: 'L', over: 1 }, face: { R: [0, .95] }, arm: { R: 3 }, leg: { R: 4 }, sens: { R: { f: 1, a: 1, t: 1, l: 1 } }, lang: 2, dys: 1 } }, marcusSleepy: { ...M, id: 'marcus', f: { loc: 1, cmd: [0, 1], q: [0, 0], gaze: { dev: 'L', over: 1 }, face: { R: [0, .95] }, arm: { R: 4 }, leg: { R: 4 }, sens: { R: { f: 1, a: 1, t: 1, l: 1 } }, lang: 2, dys: 1 } },
    ines: { ...I, id: 'ines', f: { loc: 0, cmd: [1, 1], atx: { aL: 1, lL: 1 }, lang: 0, dys: 0 } }, inesSleepy: { ...I, id: 'ines', f: { loc: 1, cmd: [1, 1], atx: { aL: 1, lL: 1 }, lang: 0, dys: 0 } },
    stem: { id: 'stem', sex: 'm', skin: 1, hair: 1, gown: 1, sp: 'umn', f: { loc: 0, cmd: [1, 1], sens: { L: { f: 1 }, R: { a: 1, t: 1, l: 1 } }, lang: 0, dys: 1 } }
  };
  let old = {}, loud = {}; const au = new Audio(); let clip = '', at = 0, bytes, turn = 0, who = null, view = 'face', shown = '';
  const urls = {}, all = Object.values(VOICE_AT).reduce((n, r) => n + r[1], 0);
  const file = k => { if (!(k in VOICE_AT)) return `../one-patient/audio/${k}.mp3`; if (!bytes) return ''; const r = VOICE_AT[k], add = bytes.length - all, a = r[0] ? r[0] + add : 0; return urls[k] ||= URL.createObjectURL(new Blob([bytes.subarray(a, r[0] + add + r[1])], { type: 'audio/mpeg' })); };
  // the examiner is heard in one voice for Daniel and another for the others, as in the simulators they come from
  const level = k => k in old || !(k in VOICE) ? loud[k] || '' : VOICE[k], len = k => (level(k) || '').length / 20, wait = s => new Promise(r => setTimeout(r, s * 1000));
  S.mouth = () => { if (!clip || /^(doc|wf|nu|ph|ra|iv)-/.test(clip) || clip.includes('-w-')) return 0; const t = au.paused ? (performance.now() - at) / 1000 : au.currentTime; return +(level(clip)[Math.floor(t * 20)] || 0); };
  const bubble = (name, text, cls = '') => { const p = document.createElement('p'); if (cls) p.className = cls; if (name) { const b = document.createElement('b'); b.textContent = name; p.append(b); } p.append(text); $('say').append(p); while ($('say').children.length > 2) $('say').firstChild.remove(); };
  const quiet = () => { turn++; au.pause(); clip = ''; $('say').replaceChildren(); $('count').hidden = true; };
  function speak(k) { clip = k; at = performance.now(); const u = file(k); if (u) { au.src = u; au.play().catch(() => { /* a browser that blocks sound still shows the words */ }); } return len(k); }
  function counter(r) { const c = $('count'), t = turn; c.hidden = false; const tick = () => { if (t !== turn) return; if (S.act !== r) return; const h = S.clock - r.t0 - r.rel; c.textContent = h < 0 ? '' : String(Math.floor(Math.max(0, Math.min(r.fall, h)))); c.hidden = h < 0; const s = document.createElement('small'); s.textContent = h >= r.fall && r.fall < r.count ? 'on the bed' : 'seconds'; c.append(s); requestAnimationFrame(tick); }; tick(); }
  const Room = window.Room = {
    muted: v => { au.muted = v; }, hush: quiet, get who() { return shown; },
    show(k, v = 'face') { quiet(); shown = k; view = v; who = WHO[k]; $('r').textContent = who.sex === 'f' ? 'Her right' : 'His right'; $('l').textContent = who.sex === 'f' ? 'Her left' : 'His left'; if (S.alive) { S.stop(); S.patient(who); S.view(v); } },
    look(v) { if (S.alive) { S.stop(); S.view(v); } },
    // a: { do: ['arm', 'R'], ask: clip, asks: text, then: [[clip, name, text], ...], note: text shown at the end }
    async run(a) {
      quiet(); const t = turn; let r = null; if (a.do && S.alive) { r = S.run(...a.do); if (r.count) counter(r); } else if (a.view && S.alive) { S.stop(); S.view(a.view); }
      if (a.asks) bubble('', a.asks, 'doc'); if (a.ask) await wait(speak(a.ask) + .25); if (t !== turn) return false;
      if (r && a.then && r.at) await wait(Math.max(0, r.at + .5 - (S.clock - r.t0))); if (t !== turn) return false;
      for (const [k, name, text] of a.then || []) { bubble(name, text); if (k?.startsWith('pt-') || k && !/^(wf|nu|ph|ra|iv)-|-w-/.test(k)) { if (!r) S.alive && S.run('talk'); } await wait(k ? speak(k) + .35 : 1.6); if (t !== turn) return false; }
      if (r) await wait(Math.max(0, r.dur - (S.clock - r.t0))); return t === turn;
    }
  };
  let last = 0; const loop = n => { const dt = Math.min(.1, (n - last) / 1000 || .016); last = n; if (!Room.still && !document.hidden) S.frame(S.clock + dt, dt); requestAnimationFrame(loop); };
  Room.ready = Promise.all([S.load(() => { }), fetch('voice.mp3?v=261226k').then(r => r.arrayBuffer()).then(b => { bytes = new Uint8Array(b); }).catch(() => { }), import(new URL('../one-patient/voices.js', document.baseURI).href).then(m => { loud = m.LOUD; old = m.TEXT; }).catch(() => { })]).then(() => { $('load').hidden = true; if (who) { S.patient(who); S.view(view); } requestAnimationFrame(loop); }, e => { console.error(e); $('load').textContent = 'The 3D patient could not start in this browser. The findings can still be read beside it.'; });
})();
