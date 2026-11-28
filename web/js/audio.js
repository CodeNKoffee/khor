// Sound manager. For each event it first looks for a custom clip named
// <event>.mp3 / .m4a / .wav (served from the user's sounds folder by the
// Mac app). If none exists, it plays a synthesized placeholder.

const EXT = ['mp3', 'm4a', 'wav', 'aiff'];

// Placeholder recipes: [frequency Hz, start s, duration s, wave, gain].
// A frequency of 0 means a noise burst.
const RECIPES = {
  'claude-done':    [[523, 0, .12, 'triangle', .3], [659, .12, .12, 'triangle', .3], [784, .24, .3, 'triangle', .3]],
  'claude-waiting': [[880, 0, .1, 'sine', .25], [0, .12, .02, 'noise', .05], [880, .3, .1, 'sine', .25]],
  'error':          [[220, 0, .15, 'square', .12]],
  'streak-4':       [[330, 0, .12, 'sawtooth', .15], [262, .14, .25, 'sawtooth', .15]],
  'streak-5':       [[392, 0, .1, 'sawtooth', .18], [330, .12, .1, 'sawtooth', .18], [262, .24, .35, 'sawtooth', .18]],
  'streak-6':       [[466, 0, .1, 'square', .18], [392, .1, .1, 'square', .18], [311, .2, .1, 'square', .18], [233, .3, .5, 'square', .2]],
  'streak-7':       [[0, 0, .25, 'noise', .25], [196, .1, .2, 'sawtooth', .25], [147, .32, .2, 'sawtooth', .25], [98, .54, .8, 'sawtooth', .28]],
  'streak-broken':  [[392, 0, .1, 'triangle', .25], [523, .1, .1, 'triangle', .25], [659, .2, .1, 'triangle', .25], [1047, .3, .45, 'triangle', .22]],
  'git-commit':     [[660, 0, .08, 'sine', .2], [990, .08, .18, 'sine', .2]],
  'food-plop':      [[300, 0, .06, 'sine', .15]],
  'iftar-cannon':   [[0, 0, .6, 'noise', .5], [55, 0, .6, 'sine', .5]],
  'firework':       [[0, 0, .35, 'noise', .18]],
  'wake':           [[440, 0, .15, 'sine', .08], [554, .1, .2, 'sine', .08]],
};

export class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;      // user mute from the menu bar
    this.silent = false;     // call mood: nothing plays
    this.volume = 0.8;
    this.custom = new Map(); // event -> AudioBuffer | null
    this.allowCustom = true; // the Mac app serves ~/.khor/sounds; the web demo has none
  }

  ensureCtx() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  setVolume(v) { this.volume = v; if (this.master) this.master.gain.value = v; }

  async loadCustom(name) {
    if (!this.allowCustom) return null;
    if (this.custom.has(name)) return this.custom.get(name);
    this.custom.set(name, null);
    const ctx = this.ensureCtx();
    if (!ctx) return null;
    for (const ext of EXT) {
      try {
        const res = await fetch(`sounds/${name}.${ext}`, { cache: 'no-store' });
        if (!res.ok) continue;
        const buf = await ctx.decodeAudioData(await res.arrayBuffer());
        this.custom.set(name, buf);
        return buf;
      } catch (_) { /* not present, try next */ }
    }
    return null;
  }

  // Called when the user's sounds folder changes, so new clips are picked up.
  reloadCustom() { this.custom.clear(); }

  async play(name, gain = 1) {
    if (this.muted || this.silent) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const buf = await this.loadCustom(name);
    if (buf) {
      const src = ctx.createBufferSource();
      const g = ctx.createGain(); g.gain.value = gain;
      src.buffer = buf; src.connect(g).connect(this.master); src.start();
      return;
    }
    this.synth(RECIPES[name] || RECIPES['error'], gain);
  }

  synth(recipe, gain) {
    const ctx = this.ctx, now = ctx.currentTime + 0.01;
    for (const [f, t0, dur, type, g0] of recipe) {
      const g = ctx.createGain();
      const peak = g0 * gain;
      g.gain.setValueAtTime(0.0001, now + t0);
      g.gain.exponentialRampToValueAtTime(peak, now + t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + t0 + dur);
      g.connect(this.master);
      let src;
      if (type === 'noise') {
        const len = Math.ceil(ctx.sampleRate * dur);
        const b = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = b.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
        src = ctx.createBufferSource(); src.buffer = b;
      } else {
        src = ctx.createOscillator(); src.type = type; src.frequency.value = f;
      }
      src.connect(g); src.start(now + t0); src.stop(now + t0 + dur + 0.05);
    }
  }
}
