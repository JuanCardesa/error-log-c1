"""Original soundtrack for the launch video, synthesised from scratch (numpy only).

120 BPM, 26 s. Times are in seconds and match the frame numbers in src/ (frame / 60).
"""
import sys
import wave

import numpy as np

SR = 48000
LEN = 26.0
N = int(SR * LEN)
rng = np.random.default_rng(7)
dry = np.zeros((N, 2))
wet = np.zeros((N, 2))
duck = np.ones(N)


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def tt(d):
    return np.arange(int(SR * d)) / SR


def add(sig, at, gain=1.0, pan=0.0, send=0.0):
    i = int(at * SR)
    if i >= N:
        return
    sig = sig[: N - i]
    st = np.stack([sig * np.cos((pan + 1) * np.pi / 4), sig * np.sin((pan + 1) * np.pi / 4)], 1) * gain
    dry[i : i + len(sig)] += st
    wet[i : i + len(sig)] += st * send


def lowpass(x, cut):
    X = np.fft.rfft(x)
    fr = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X / np.sqrt(1 + (fr / cut) ** 6), len(x))


def highpass(x, cut):
    return x - lowpass(x, cut)


def noise(d):
    return rng.standard_normal(int(SR * d))


def kick(at, g=0.9):
    t = tt(0.4)
    add(np.sin(2 * np.pi * (48 * t + 9 * (1 - np.exp(-t * 32)))) * np.exp(-t * 9), at, g)
    i = int(at * SR)
    n = min(int(0.32 * SR), N - i)
    duck[i : i + n] = np.minimum(duck[i : i + n], 0.35 + 0.65 * (np.arange(n) / (0.32 * SR)) ** 0.7)


def hat(at, g=0.1, d=0.05):
    add(highpass(noise(d * 3), 7000) * np.exp(-tt(d * 3) / d * 2), at, g, pan=0.25)


def clap(at, g=0.3):
    t = tt(0.25)
    add(highpass(lowpass(noise(0.25), 6000), 900) * np.exp(-t * 22), at, g, send=0.5)


def tick(at, g=0.25):
    t = tt(0.04)
    f = rng.uniform(1500, 2300)
    add((highpass(noise(0.04), 2500) * 0.5 + np.sin(2 * np.pi * f * t)) * np.exp(-t * 170), at, g, pan=rng.uniform(-0.3, 0.3), send=0.15)


def pluck(m, at, g=0.2, pan=0.0, d=1.1, send=0.5):
    t = tt(d)
    f = hz(m)
    s = sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * (4 + k * 2.6)) / k**1.15 for k in range(1, 9))
    add(s * np.minimum(1, t * 500), at, g, pan, send)


def pad(notes, at, d, g=0.05, cut=1500):
    t = tt(d)
    env = np.minimum(1, t / 0.35) * np.minimum(1, (d - t) / 0.4)
    for m in notes:
        for det, pan in ((-0.07, -0.7), (0.0, 0.0), (0.08, 0.7)):
            f = hz(m + det)
            s = sum(np.sin(2 * np.pi * f * k * t + rng.uniform(0, 6)) / k for k in range(1, 11))
            pads.append((lowpass(s, cut) * env * g, at, pan))


def bass(m, at, d=0.42, g=0.32):
    t = tt(d)
    f = hz(m)
    s = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) + 0.15 * np.sin(6 * np.pi * f * t)
    pads.append((np.tanh(s * 1.3) * np.minimum(1, t * 200) * np.minimum(1, (d - t) / 0.06) * g, at, 0.0))


def whoosh(at, d, g=0.25, up=True):
    """Noise sweep that peaks at `at + d` (up) or starts at `at` and dies (down)."""
    x = noise(d)
    n = len(x)
    out = np.zeros(n)
    bands = 14
    for b in range(bands):
        c = (b + 0.5) / bands
        pos = np.linspace(0, 1, n) if up else np.linspace(1, 0, n)
        lo = 250 * 2 ** (c * 5)
        out += (lowpass(x, lo * 1.5) - lowpass(x, lo)) * np.exp(-((pos - c) ** 2) / 0.018)
    env = np.linspace(0, 1, n) ** 2.2 if up else np.linspace(1, 0, n) ** 1.8
    add(out * env, at, g, send=0.3)


def boom(at, g=0.8):
    t = tt(1.8)
    add(np.sin(2 * np.pi * (36 * t + 14 * (1 - np.exp(-t * 14)))) * np.exp(-t * 2.6), at, g, send=0.25)
    add(lowpass(noise(0.5), 1800) * np.exp(-tt(0.5) * 13), at, g * 0.5, send=0.6)


def slash(at, g=0.4):
    t = tt(0.3)
    add(highpass(noise(0.3), 1800) * np.exp(-t * 20), at, g, send=0.5)


pads = []

# Hook: typing, the stroke, then the mistake multiplying on every beat.
for i in range(1, 14):
    tick((10 + i * 4) / 60)
slash(1.48, 0.5)
boom(1.5, 0.75)
for i, at in enumerate((2.0, 2.5, 3.0, 3.5)):
    boom(at, 0.38 + i * 0.06)
    pluck(57 + i, at, 0.24, d=0.8)
    pluck(63 + i, at, 0.18, d=0.8)
    for k in range(5 + i * 4):
        slash(at + rng.uniform(0.1, 0.4), 0.035)
        tick(at + rng.uniform(0, 0.38), 0.07)
whoosh(3.0, 1.0, 0.45)
boom(4.0, 1.0)
pad([33, 40, 45, 46], 4.0, 1.9, 0.045, 700)

# The turn: almost silent, one question.
whoosh(5.4, 0.9, 0.16, up=False)
pad([53, 57, 60, 64], 6.0, 2.0, 0.026, 900)
for m, at in ((72, 6.1), (76, 6.6), (79, 7.1), (84, 7.35)):
    pluck(m, at, 0.13, d=1.8, send=1.0)
whoosh(6.9, 1.1, 0.5)

# The lift: F G Am C, one chord per bar.
chords = [(41, [57, 60, 65, 69]), (43, [59, 62, 67, 71]), (45, [60, 64, 69, 72]), (48, [60, 64, 67, 72])]
for bar in range(6):
    at = 8.0 + bar * 2
    root, ch = chords[bar % 4]
    pad(ch, at, 2.15, 0.034, 1700 + bar * 250)
    for b in range(4):
        kick(at + b * 0.5)
        hat(at + b * 0.5 + 0.25, 0.11)
        if bar >= 2:
            hat(at + b * 0.5 + 0.125, 0.045)
            hat(at + b * 0.5 + 0.375, 0.045)
        if b % 2:
            clap(at + b * 0.5, 0.26)
        bass(root - (12 if root > 45 else 0), at + b * 0.5 + 0.25, 0.22)
        bass(root - (12 if root > 45 else 0), at + b * 0.5, 0.2, 0.2)
    pattern = [0, 2, 1, 3, 2, 1, 3, 2] * 2
    for s, k in enumerate(pattern):
        if bar == 0 and s % 2:
            continue
        pluck(ch[k] + 12, at + s * 0.125, 0.085 + 0.03 * (s % 4 == 0), pan=0.55 * (-1) ** s, d=0.8)
boom(8.0, 0.8)

# A saw layer under the bass gives the lift more edge.
for bar in range(6):
    root = chords[bar % 4][0]
    for s in range(16):
        if s % 4 == 0:
            continue
        t = tt(0.11)
        f = hz(root if root <= 45 else root - 12)
        saw = sum(np.sin(2 * np.pi * f * k * t) / k for k in range(1, 22))
        pads.append((lowpass(saw, 500 + 260 * bar + 500 * (s % 4 == 3)) * np.minimum(1, (0.11 - t) / 0.03) * np.minimum(1, t * 400) * 0.11, 8.0 + bar * 2 + s * 0.125, 0.0))

# The glitch on the headline.
for at in (4.0, 4.04, 4.09, 4.15, 4.76, 4.82, 5.36, 5.42):
    d = rng.uniform(0.02, 0.05)
    add(np.sign(np.sin(2 * np.pi * rng.uniform(180, 1500) * tt(d))) * rng.uniform(0.5, 1), at, 0.13, pan=rng.uniform(-0.8, 0.8), send=0.2)

# The scan across the columns, then the lock on the tallest one.
t = tt(1.65)
add(np.sin(2 * np.pi * (300 * t + 190 * t**2)) * np.sin(np.pi * t / 1.65) ** 2, 10.0, 0.05, send=0.5)
for at in (11.5, 11.6, 11.7):
    pluck(93, at, 0.12, d=0.25, send=0.3)

# Blocks landing, the other columns bursting, the slices turning, the cube closing.
for i in range(46):
    tick(8.45 + i * 0.026, 0.07)
for at in (14.0, 14.25, 14.5, 14.75):
    whoosh(at, 0.2, 0.16)
    slash(at + 0.2, 0.13)
    pluck(48, at + 0.2, 0.22, d=0.3, send=0.3)
boom(12.0, 0.6)
whoosh(12.0, 1.1, 0.3, up=False)
for i in range(16):
    tick(12.7 + i * 0.03, 0.09)
boom(15.23, 0.6)
whoosh(15.5, 0.8, 0.3)

# Card landings (frames 978, 1035, 1095, 1155).
for i, (fr, m) in enumerate(((978, 77), (1035, 79), (1095, 81), (1155, 84))):
    pluck(m, fr / 60, 0.26, d=1.5, send=0.9)
    if i:
        whoosh(fr / 60 - 0.62, 0.6, 0.16)
whoosh(19.3, 0.7, 0.4)

# Resolve: the opening again, then the logo.
pad([53, 57, 60, 64], 20.0, 2.6, 0.03, 1300)
for i in range(1, 21):
    tick((1204 + i * 3) / 60, 0.22)
for i, m in enumerate((72, 76, 79, 84)):
    pluck(m, 21.25 + i * 0.09, 0.17, d=2.0, send=0.9)
whoosh(21.9, 0.75, 0.3)
boom(22.65, 0.7)
pad([48, 55, 60, 64, 67, 71], 22.6, 3.3, 0.034, 2200)
bass(36, 22.65, 2.4, 0.3)
for i, m in enumerate((72, 79, 76, 84, 79, 88)):
    pluck(m, 22.75 + i * 0.25, 0.15, pan=0.5 * (-1) ** i, d=1.8, send=0.9)
kick(24.0, 0.6)
pluck(84, 24.0, 0.22, d=2.0, send=1.0)
pluck(91, 24.0, 0.12, d=2.0, send=1.0)

# Pads and bass duck under the kick.
bus = np.zeros((N, 2))
for sig, at, pan in pads:
    i = int(at * SR)
    sig = sig[: N - i]
    bus[i : i + len(sig)] += np.stack([sig * np.cos((pan + 1) * np.pi / 4), sig * np.sin((pan + 1) * np.pi / 4)], 1)
dry += bus * duck[:, None]
wet += bus * duck[:, None] * 0.35

# Convolution reverb with a synthetic hall.
ir_t = tt(2.4)
size = 1 << int(np.ceil(np.log2(N + len(ir_t))))
mix = dry.copy()
for ch in range(2):
    ir = highpass(lowpass(noise(2.4), 5200), 220) * np.exp(-ir_t * 2.7)
    ir /= np.sqrt(np.sum(ir**2))
    mix[:, ch] += 0.42 * np.fft.irfft(np.fft.rfft(wet[:, ch], size) * np.fft.rfft(ir, size), size)[:N]

mix = np.tanh(mix / np.percentile(np.abs(mix), 99.7) * 0.95)
fade = int(0.7 * SR)
mix[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 1.5
mix *= 0.8 / np.abs(mix).max()

with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype("<i2").tobytes())
