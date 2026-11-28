#!/usr/bin/env python3
"""Synthesises Khor's built-in sounds from scratch: no samples, no recordings, nothing copyrighted.

The palette is Gulf and Arabian: an oud and a qanun playing in maqam Hijaz, darbuka and daf drums,
a ney flute, a dhow horn, the clink of a finjan coffee cup, a falcon's cry and the Ramadan iftar cannon.

Writes web/sounds/*.wav (mono, 22.05 kHz, 16-bit). The Mac app and the website both use them; your own
clips in ~/Library/Application Support/Khor/sounds still take priority in the app.
Needs numpy. Run from the repo root: python3 scripts/make-sounds.py
"""
import os, wave
import numpy as np

SR = 22050
rng = np.random.default_rng(7)

# maqam Hijaz on D: D Eb F# G A Bb C D
D3 = 146.83
HIJAZ = [0, 1, 4, 5, 7, 8, 10, 12]
def note(step, octave=0, root=D3):
    semis = HIJAZ[step % 7] + 12 * (step // 7) + 12 * octave
    return root * 2 ** (semis / 12)

def t_(dur): return np.arange(int(SR * dur)) / SR
def env(n, a=0.005, d=None, curve=4.0):
    e = np.ones(n)
    na = max(1, int(a * SR)); e[:na] = np.linspace(0, 1, na)
    if d is not None:
        x = np.linspace(0, 1, n - na); e[na:] = np.exp(-curve * x)
    return e

def mix(*parts, length=None):
    """parts: (start_seconds, signal)"""
    end = max(int(s * SR) + len(x) for s, x in parts) if length is None else int(length * SR)
    out = np.zeros(end)
    for s, x in parts:
        i = int(s * SR); j = min(end, i + len(x)); out[i:j] += x[: j - i]
    return out

def lowpass(x, cutoff):
    a = np.exp(-2 * np.pi * cutoff / SR); y = np.zeros_like(x); prev = 0.0
    for i, v in enumerate(x): prev = (1 - a) * v + a * prev; y[i] = prev
    return y

def bandpass(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X[(f < lo) | (f > hi)] = 0
    return np.fft.irfft(X, len(x))

def reverb(x, seconds=1.2, wet=0.25, bright=4000):
    n = int(seconds * SR)
    ir = rng.standard_normal(n) * np.exp(-6 * np.arange(n) / n)
    ir = lowpass(ir, bright); ir /= np.abs(ir).sum() ** 0.5 * 4
    L = len(x) + n
    y = np.fft.irfft(np.fft.rfft(x, L) * np.fft.rfft(ir, L), L)
    return np.concatenate([x, np.zeros(n)]) * (1 - wet) + y * wet

# ---------- instruments ----------
def pluck(freq, dur=1.2, bright=0.5, body=True):
    """Karplus-Strong string: the oud (bright 0.4) or qanun (bright 0.8)."""
    n = int(SR * dur); p = max(2, int(SR / freq))
    buf = rng.uniform(-1, 1, p) * np.hanning(p) ** 0.2
    out = np.zeros(n); k = 0.5 + bright * 0.49
    for i in range(n):
        out[i] = buf[i % p]
        buf[i % p] = k * buf[i % p] + (1 - k) * buf[(i + 1) % p] if i >= p else buf[i % p]
        buf[i % p] *= 0.996
    if body:  # a wooden body resonance around 220 Hz gives the oud its warmth
        out += 0.25 * lowpass(out, 300)
    return out * env(n, 0.002)

def oud(f, dur=1.0): return pluck(f, dur, 0.38) * 0.8
def qanun(f, dur=0.8): return pluck(f * 2, dur, 0.85, body=False) * 0.55

def doum(dur=0.45, f0=120, f1=62, amp=1.0):
    """Darbuka doum: a deep membrane with a pitch drop."""
    t = t_(dur); f = f1 + (f0 - f1) * np.exp(-t * 18)
    ph = 2 * np.pi * np.cumsum(f) / SR
    thump = lowpass(rng.standard_normal(len(t)), 900) * np.exp(-t * 60) * 0.6
    return (np.sin(ph) * np.exp(-t * 7) + thump) * amp

def tek(dur=0.12, amp=0.6):
    """Darbuka tek: the sharp rim stroke."""
    x = rng.standard_normal(int(SR * dur))
    return bandpass(x, 1800, 6000) * np.exp(-t_(dur) * 55) * amp * 2.2

def daf(dur=0.6, amp=0.7):
    """Frame drum with jingles."""
    t = t_(dur)
    low = np.sin(2 * np.pi * 85 * t) * np.exp(-t * 9)
    jingles = bandpass(rng.standard_normal(len(t)), 5000, 10000) * np.exp(-t * 9) * 1.6
    return (low + jingles) * amp

def ney(f0, f1, dur=0.9, amp=0.4):
    """Breathy end-blown flute, gliding from f0 to f1, with vibrato."""
    t = t_(dur); f = f0 + (f1 - f0) * np.clip(t / (dur * 0.6), 0, 1) ** 2
    f = f * (1 + 0.012 * np.sin(2 * np.pi * 5.5 * t) * np.clip(t * 3, 0, 1))
    ph = 2 * np.pi * np.cumsum(f) / SR
    tone = np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.1 * np.sin(3 * ph)
    breath = bandpass(rng.standard_normal(len(t)), f0 * 0.8, f0 * 4) * 0.35
    e = np.clip(t / 0.12, 0, 1) * np.clip((dur - t) / 0.25, 0, 1)
    return (tone + breath) * e * amp

def horn(dur=2.0, f=73.4, amp=0.6):
    """A dhow's horn across the water: two detuned reedy tones, slow swell."""
    t = t_(dur)
    saw = lambda fr: 2 * ((t * fr) % 1) - 1
    x = saw(f) + saw(f * 1.006) + 0.5 * saw(f * 1.5)
    x = lowpass(x, 600)
    e = np.clip(t / 0.35, 0, 1) * np.clip((dur - t) / 0.6, 0, 1)
    return x * e * amp * 0.5

def finjan(amp=0.5):
    """The clink of a small coffee cup: inharmonic ringing partials."""
    t = t_(0.9); f = 2350
    x = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) for r, a, d in [(1, 1, 9), (2.76, 0.5, 14), (5.4, 0.3, 22), (8.93, 0.15, 30)])
    return x * amp

def pour(dur=0.6, amp=0.25):
    """Arabic coffee poured from the dallah: bubbling, rising."""
    t = t_(dur); out = np.zeros(len(t))
    for k in range(int(dur * 40)):
        s = rng.uniform(0, dur - 0.05); f = 500 + 900 * (s / dur) + rng.uniform(-80, 80)
        bt = t_(0.04); b = np.sin(2 * np.pi * (f + 2000 * bt) * bt) * np.exp(-bt * 90)
        i = int(s * SR); out[i:i + len(b)] += b[: len(out) - i]
    return out * amp

def plop(f=420, amp=0.5):
    t = t_(0.18); ph = 2 * np.pi * np.cumsum(f + 900 * t) / SR
    return np.sin(ph) * np.exp(-t * 28) * amp

def falcon(amp=0.45):
    """A falcon's 'kee-kee': short descending screeches."""
    parts = []
    for i in range(3):
        t = t_(0.24); f = 3100 - 900 * t / 0.24
        ph = 2 * np.pi * np.cumsum(f * (1 + 0.04 * np.sin(2 * np.pi * 60 * t))) / SR
        x = (np.sin(ph) + 0.4 * np.sin(2 * ph)) * np.sin(np.pi * t / 0.24) ** 0.6
        parts.append((i * 0.28, x * amp * (1 - i * 0.15)))
    return mix(*parts)

def honk(amp=0.35):
    """A flamingo's nasal honk."""
    t = t_(0.22); f = 520 - 80 * t / 0.22
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sign(np.sin(ph)) * 0.6 + np.sin(2 * ph) * 0.4
    return lowpass(x, 1800) * np.sin(np.pi * t / 0.22) * amp

def boom(dur=2.4, amp=1.0):
    """Cannon or firework boom: a crack, a deep drop and the rumble."""
    t = t_(dur)
    crack = rng.standard_normal(len(t)) * np.exp(-t * 40)
    ph = 2 * np.pi * np.cumsum(45 + 70 * np.exp(-t * 8)) / SR
    rumble = lowpass(rng.standard_normal(len(t)), 180) * np.exp(-t * 2.2) * 3
    return (crack * 0.5 + np.sin(ph) * np.exp(-t * 3) + rumble) * amp

def trill(dur=1.2, f=1250, amp=0.3):
    """A high, joyful tongue-trill, the sound of celebration at weddings and good news."""
    t = t_(dur); ph = 2 * np.pi * np.cumsum(f * (1 + 0.03 * np.sin(2 * np.pi * 3 * t))) / SR
    am = 0.55 + 0.45 * np.sign(np.sin(2 * np.pi * 11 * t))
    e = np.clip(t / 0.08, 0, 1) * np.clip((dur - t) / 0.2, 0, 1)
    return lowpass((np.sin(ph) + 0.25 * np.sin(2 * ph)) * am, 3500) * e * amp

# ---------- the cues ----------
def run(steps, start=0.0, gap=0.11, inst=oud, dur=0.9, octave=0):
    return [(start + i * gap, inst(note(s, octave), dur)) for i, s in enumerate(steps)]

SOUNDS = {
    # Claude Code finished: a rising oud phrase in Hijaz that lands on a daf hit and a qanun shimmer
    'done': lambda: reverb(mix(*run([0, 1, 2, 3, 4], 0, 0.1), (0.5, oud(note(7), 1.2)), (0.5, daf(0.6, 0.6)),
                               *[(0.62 + i * 0.045, qanun(note(7) * (1 if i % 2 else 1.0), 0.3) * 0.5) for i in range(8)]), 1.0, 0.22),
    # Claude Code needs you: a ney asks a rising question over two soft frame-drum taps
    'waiting': lambda: reverb(mix((0, ney(note(4, 1), note(5, 1), 0.55)), (0.62, ney(note(5, 1), note(7, 1), 0.7)),
                                  (0.0, daf(0.3, 0.25)), (0.62, daf(0.3, 0.2))), 1.0, 0.25),
    # errors grow: one doum, then two with a falling half-step, then a full falling Hijaz phrase
    'error-1': lambda: mix((0, doum()), (0.02, oud(note(0, -1), 0.6) * 0.6)),
    'error-2': lambda: mix((0, doum()), (0.22, doum(amp=0.9)), (0.02, oud(note(5), 0.4) * 0.6), (0.22, oud(note(4), 0.6) * 0.6)),
    'error-3': lambda: mix((0, doum()), (0.2, doum(amp=0.9)), (0.4, tek()), (0.52, doum(0.6, 130, 55)),
                           *[(0.04 + i * 0.13, oud(note(s), 0.5) * 0.55) for i, s in enumerate([6, 5, 4, 3])]),
    # the long one: a dhow horn swells, the darbuka rolls faster, the oud falls a full octave, one huge doum
    'error-long': lambda: reverb(mix((0, horn(3.6, 73.4, 0.55)),
                                     *[(0.3 + sum(0.22 * 0.88 ** k for k in range(i)), (tek() if i % 3 else doum(0.3, 110, 70, 0.7))) for i in range(18)],
                                     *[(1.4 + i * 0.16, oud(note(s), 0.6) * 0.6) for i, s in enumerate([7, 6, 5, 4, 3, 2, 1, 0])],
                                     (3.0, doum(1.4, 140, 45, 1.3)), (3.0, oud(note(0, -1), 1.5) * 0.8)), 1.8, 0.3),
    # a long streak finally broken: a joyful trill, daf and a racing qanun run
    'streak-broken': lambda: reverb(mix((0, trill(1.1)), (0, daf(0.6, 0.6)), (0.3, daf(0.5, 0.5)),
                                        *[(0.15 + i * 0.06, qanun(note(s), 0.4)) for i, s in enumerate(range(8))], (0.7, daf(0.6, 0.7))), 1.0, 0.2),
    # a git commit: Arabic coffee poured, and the finjan clinks
    'git-commit': lambda: mix((0, pour(0.45)), (0.4, finjan())),
    'feed': lambda: mix((0, plop(380, 0.45)), (0.09, plop(470, 0.35)), (0.16, plop(430, 0.3))),
    'iftar-cannon': lambda: reverb(boom(2.6, 1.0), 2.4, 0.35, 2500),
    'whale-shark': lambda: reverb(horn(1.8, 55, 0.6), 1.6, 0.3, 1500),
    'falcon': lambda: reverb(falcon(), 0.8, 0.2),
    'flamingos': lambda: mix((0, honk()), (0.3, honk(0.3)), (0.5, honk(0.25)), (0.9, honk(0.3))),
    'fireworks': lambda: mix((0, ney(900, 2600, 0.7, 0.18)), (0.7, boom(1.6, 0.7))),
}

def write(path, x):
    x = x / max(1e-9, np.abs(x).max()) * 0.89
    fade = int(0.01 * SR); x[-fade:] *= np.linspace(1, 0, fade)
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype('<i2').tobytes())

def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    out = os.path.join(root, 'web', 'sounds'); os.makedirs(out, exist_ok=True)
    for name, make in SOUNDS.items():
        x = make()
        # trim trailing silence from reverb tails
        nz = np.nonzero(np.abs(x) > np.abs(x).max() * 0.004)[0]
        x = x[: nz[-1] + 1] if len(nz) else x
        write(os.path.join(out, f'{name}.wav'), x)
        print(f'{name:14s} {len(x) / SR:4.1f}s')

if __name__ == '__main__':
    main()
