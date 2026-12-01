"""Original SFX + drum bed for the 10 s gorilla vs T. rex samples."""
import numpy as np, soundfile as sf, sys
SR = 48000; D = 10.0; N = int(SR * D); rng = np.random.default_rng(3)
out = np.zeros(N)


def add(x, t, g=1.0):
    i = int(t * SR); j = min(N, i + len(x)); out[i:j] += x[: j - i] * g


def env(n, a=0.005, r=0.2):
    t = np.arange(n) / SR; return np.minimum(1, t / a) * np.exp(-t / r)


def lp(x, k):
    y = np.zeros_like(x); acc = 0.0
    for i, v in enumerate(x): acc += k * (v - acc); y[i] = acc
    return y


def thud(f=55, d=0.35):
    n = int(SR * d); t = np.arange(n) / SR
    return np.sin(2 * np.pi * f * t * (1 - 0.5 * t / d)) * env(n, 0.002, d / 3) + lp(rng.normal(0, 1, n), 0.05) * env(n, 0.001, 0.04)


def roar(d=1.4):
    n = int(SR * d); t = np.arange(n) / SR; f = 70 + 25 * np.sin(2 * np.pi * 3 * t)
    saw = 2 * ((np.cumsum(f) / SR) % 1) - 1; grit = lp(rng.normal(0, 1, n), 0.12)
    shape = np.minimum(1, t / 0.15) * np.minimum(1, (d - t) / 0.4)
    return np.tanh((saw * 0.7 + grit * 1.3) * 2.5) * shape * (0.8 + 0.2 * np.sin(2 * np.pi * 11 * t))


def whoosh(d=0.8):
    n = int(SR * d); t = np.arange(n) / SR; x = rng.normal(0, 1, n); k = 0.02 + 0.25 * np.sin(np.pi * t / d)
    y = np.zeros(n); acc = 0.0
    for i in range(n): acc += k[i] * (x[i] - acc); y[i] = acc
    return y * np.sin(np.pi * t / d) * 1.5


def crack(d=0.25):
    n = int(SR * d); return rng.normal(0, 1, n) * env(n, 0.0005, 0.03) + thud(80, d) * 0.9


def hum(d, f0=110, f1=330):
    n = int(SR * d); t = np.arange(n) / SR; f = f0 + (f1 - f0) * t / d; ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) + 0.3 * np.sin(2 * ph)) * np.minimum(1, t / 0.1) * 0.5


def sting():
    n = int(SR * 1.3); t = np.arange(n) / SR
    return sum(np.sin(2 * np.pi * f * t) for f in (220, 277, 330, 440)) / 3 * env(n, 0.01, 0.6)


for k in range(5): add(thud(48, 0.4), 0.25 + k * 0.45, 0.9)       # T. rex steps
for k in range(6): add(thud(90, 0.2), 0.35 + k * 0.33, 0.35)      # gorilla knuckles
add(roar(1.45), 2.45, 0.8); add(whoosh(0.9), 4.2, 0.7); add(crack(), 5.25, 1.0); add(crack(0.3), 6.45, 0.9)
add(whoosh(0.5), 6.5, 0.5); add(thud(40, 0.6), 7.15, 1.2); add(hum(1.4), 8.5, 0.35); add(sting(), 8.7, 0.5)
for b in range(20):  # drum bed, 120 bpm
    t0 = b * 0.5
    add(thud(60, 0.25) * 0.5, t0, 0.35)
    if b % 2: n = int(SR * 0.15); add(rng.normal(0, 1, n) * env(n, 0.001, 0.05), t0, 0.18)
    n = int(SR * 0.05); add(rng.normal(0, 1, n) * env(n, 0.001, 0.01), t0 + 0.25, 0.08)
out = out / (np.max(np.abs(out)) + 1e-9) * 0.9
sf.write(sys.argv[1], np.stack([out, out], 1).astype(np.float32), SR)
