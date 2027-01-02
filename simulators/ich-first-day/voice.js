/* The team's voices. Uses Claude's voices when the page runs on claude.ai and the browser's own voice elsewhere.
   Everything spoken is also written on the page, and the button on the monitor turns it off. */
const KEY = 'ich-first-day-voice';
const CLAUDE = { nurse: 'airy', pharm: 'rounded', rad: 'glassy', nsg: 'buttery', fam: 'airy' };
const PITCH = { nurse: 1.08, pharm: 0.92, rad: 0.82, nsg: 0.88, fam: 1.12 };

let on = true, tts = null, audio = null, queue = [], talking = false, changed = () => {};
const mute = window.Neurountangled?.sound; // the mute button in the bar on top, shared by all simulators
try { on = mute ? !mute.off : localStorage.getItem(KEY) !== 'off'; } catch { /* private mode */ }
const synth = window.speechSynthesis;
Promise.resolve(window.claude?.use?.('tts')).then(t => { tts = t || null; changed(); }).catch(() => {});

export const available = () => !!(tts || synth || window.AudioContext);
export const isOn = () => on;
export const onChange = f => { changed = f; };
export function toggle(v = !on) {
  if (mute) return mute.set(!v);
  try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch { /* private mode */ }
  turn(v);
}
function turn(v) {
  on = v;
  if (!on) hush();
  changed();
}
mute?.on(off => turn(!off));
export function ready() { try { audio ||= new AudioContext(); audio.resume(); } catch { /* no sound */ } }
export function hush() { queue = []; cut(); }
function cut() { try { tts?.stop()?.catch?.(() => {}); } catch { /* nothing playing */ } synth?.cancel(); }

/* Written forms a voice would read badly. */
export const spoken = t => t
  .replace(/(\d+)\/(\d+)/g, '$1 over $2')
  .replace(/(\d) mg\b/g, '$1 milligrams').replace(/(\d) g\b/g, '$1 grams')
  .replace(/(\d) mL\b/g, '$1 milliliters').replace(/(\d) mm\b/g, '$1 millimeters')
  .replace(/(\d) kg\b/g, '$1 kilos').replace(/units\/kg/g, 'units per kilo')
  .replace(/mmol\/L/g, 'millimoles per liter').replace(/g\/dL/g, 'grams per deciliter')
  .replace(/(\d+) h (\d+) min/g, '$1 hours $2 minutes').replace(/(\d) min\b/g, '$1 minutes')
  .replace(/°C/g, 'degrees').replace(/%/g, ' percent')
  .replace(/\bIV\b/g, 'I V').replace(/\bPCC\b/g, 'P C C').replace(/\bEVD\b/g, 'E V D')
  .replace(/\bCT\b/g, 'C T').replace(/\bINR\b/g, 'I N R').replace(/\bNIHSS\b/g, 'N I H S S');

export function speak(text, who = 'nurse', urgent = false) {
  if (!on) mute?.hint(true);
  if (!on || !text) return;
  const it = { text: spoken(text), who, urgent };
  if (urgent) { queue = queue.filter(q => q.urgent); queue.push(it); cut(); }
  else { queue.push(it); while (queue.length > 2) { const i = queue.findIndex(q => !q.urgent); if (i < 0) break; queue.splice(i, 1); } }
  pump();
}
async function pump() {
  if (talking) return;
  talking = true;
  while (queue.length) {
    const it = queue.shift();
    try { await Promise.race([utter(it), new Promise(r => setTimeout(r, 25000))]); }
    catch (e) { if (e?.code === 'not_granted') { tts = null; toggle(false); } }
  }
  talking = false;
}
function utter({ text, who }) {
  if (tts) return tts.speak(text, { voice: CLAUDE[who] || 'airy', language: 'en', rate: 1.15 });
  if (!synth) return Promise.resolve();
  return new Promise(r => {
    const u = new SpeechSynthesisUtterance(text), V = synth.getVoices().filter(v => /^en/i.test(v.lang));
    u.lang = 'en-US';
    if (V.length) u.voice = V[{ nurse: 0, pharm: 1, rad: 2, nsg: 3, fam: 4 }[who] % V.length];
    u.pitch = PITCH[who] || 1; u.rate = 1.1; u.onend = u.onerror = r;
    synth.speak(u);
  });
}
/* Three short tones, like a bedside monitor. */
export function alarm() {
  if (!on || !audio) return;
  const t = audio.currentTime + 0.02;
  for (let i = 0; i < 3; i++) {
    const o = audio.createOscillator(), g = audio.createGain(), a = t + i * 0.22;
    o.frequency.value = i === 1 ? 740 : 880;
    g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(0.12, a + 0.02);
    g.gain.setValueAtTime(0.12, a + 0.13); g.gain.linearRampToValueAtTime(0, a + 0.17);
    o.connect(g).connect(audio.destination); o.start(a); o.stop(a + 0.2);
  }
}
