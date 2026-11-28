// Sounds for the browser demo: the same original, synthesised clips the Mac app ships with (web/sounds,
// made by scripts/make-sounds.py: oud, qanun, darbuka, daf, ney, a dhow horn, a finjan clink, the iftar cannon).
// Browsers only allow sound after you interact with the page, so the first key or click unlocks it.
// The Mac app plays its own sounds, so this stays silent inside the app.

const NAMES = ['done', 'waiting', 'error-1', 'error-2', 'error-3', 'error-long', 'streak-broken', 'git-commit', 'feed',
  'iftar-cannon', 'whale-shark', 'falcon', 'flamingos', 'fireworks'];
let ctx = null;
const buffers = new Map();
let muted = false;
try { muted = localStorage.getItem('khor-muted') === '1'; } catch { /* private mode */ }

function audio() {
  if (!ctx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    ctx = new Ctx();
    for (const name of NAMES) { // load once, quietly; a missing file just stays silent
      fetch(`./sounds/${name}.wav`).then((r) => (r.ok ? r.arrayBuffer() : null))
        .then((b) => b && ctx.decodeAudioData(b)).then((buf) => buf && buffers.set(name, buf)).catch(() => {});
    }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function play(name, gain = 0.8) {
  const a = audio();
  if (!a || muted) return;
  const buf = buffers.get(name);
  if (!buf) return;
  const src = a.createBufferSource(), amp = a.createGain();
  src.buffer = buf; amp.gain.value = gain;
  src.connect(amp).connect(a.destination);
  src.start();
}

export const sfx = {
  unlock() { audio(); },
  get muted() { return muted; },
  toggleMute() {
    muted = !muted;
    try { localStorage.setItem('khor-muted', muted ? '1' : '0'); } catch { /* private mode */ }
    if (!muted) play('feed', 0.5);
    return muted;
  },
  play,
  done() { play('done'); },
  waiting() { play('waiting'); },
  error(step) { play(`error-${Math.min(Math.max(step, 1), 3)}`); },
  long() { play('error-long'); },
  streakBroken() { play('streak-broken'); },
  commit() { play('git-commit'); },
  feed() { play('feed', 0.6); },
  iftar() { play('iftar-cannon'); },
};
