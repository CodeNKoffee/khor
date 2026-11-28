// Sounds for the browser demo, synthesised with Web Audio (no files, nothing downloaded).
// Browsers only allow sound after you interact with the page, so the first key or click unlocks it.
// The Mac app plays its own sounds (your clips), so this stays silent inside the app.

let ctx = null;
let muted = false;
try { muted = localStorage.getItem('khor-muted') === '1'; } catch { /* private mode */ }

function audio() {
  if (!ctx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    ctx = new Ctx();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, at, dur, { type = 'sine', gain = 0.16, to = null, vibrato = 0 } = {}) {
  const a = audio();
  if (!a || muted) return;
  const t0 = a.currentTime + at;
  const osc = a.createOscillator();
  const amp = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  if (vibrato) {
    const lfo = a.createOscillator(), depth = a.createGain();
    lfo.frequency.value = 6; depth.gain.value = vibrato;
    lfo.connect(depth).connect(osc.frequency);
    lfo.start(t0); lfo.stop(t0 + dur);
  }
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(a.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(at, dur, { gain = 0.3, lowpass = 400 } = {}) {
  const a = audio();
  if (!a || muted) return;
  const t0 = a.currentTime + at;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
  const src = a.createBufferSource();
  const filter = a.createBiquadFilter();
  const amp = a.createGain();
  src.buffer = buf;
  filter.type = 'lowpass'; filter.frequency.value = lowpass;
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(a.destination);
  src.start(t0);
}

export const sfx = {
  unlock() { audio(); },
  get muted() { return muted; },
  toggleMute() {
    muted = !muted;
    try { localStorage.setItem('khor-muted', muted ? '1' : '0'); } catch { /* private mode */ }
    if (!muted) tone(880, 0, 0.12, { gain: 0.08 });
    return muted;
  },
  done() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.35, { type: 'triangle' })); },
  waiting() { tone(1175, 0, 0.25); tone(1175, 0.3, 0.25); },
  error(step) {
    const s = Math.min(step, 3);
    for (let i = 0; i < s; i++) tone(180 - i * 20, i * 0.22, 0.2, { type: 'square', gain: 0.07 });
  },
  long() { [392, 370, 349, 294].forEach((f, i) => tone(f, i * 0.42, i === 3 ? 1.3 : 0.4, { type: 'sawtooth', gain: 0.07, vibrato: i === 3 ? 9 : 0 })); },
  streakBroken() { [523, 784, 1047, 1568].forEach((f, i) => tone(f, i * 0.07, 0.4, { type: 'triangle', gain: 0.12 })); },
  commit() { tone(660, 0, 0.08, { to: 1320, gain: 0.1 }); },
  feed() { tone(420, 0, 0.12, { to: 180, gain: 0.08 }); },
  iftar() { noise(0, 1.6, { gain: 0.9, lowpass: 260 }); tone(55, 0, 1.4, { gain: 0.5, to: 35 }); },
  summon() { tone(740, 0, 0.18, { type: 'triangle', gain: 0.08 }); tone(988, 0.12, 0.25, { type: 'triangle', gain: 0.08 }); },
};
