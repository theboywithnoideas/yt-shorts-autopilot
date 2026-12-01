"""Original score + synthesized SFX, timed to the plan's events, ducked under the voice. Pure numpy, no samples."""
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly

SR = 48000


def _t(d): return np.arange(int(d * SR)) / SR
def _env(n, a=0.005, r=0.3):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / max(r, 1e-4))
def _lp(x, f): return sosfilt(butter(2, min(f, SR / 2 - 100), "low", fs=SR, output="sos"), x)
def _hp(x, f): return sosfilt(butter(2, f, "high", fs=SR, output="sos"), x)
def _bp(x, lo, hi): return sosfilt(butter(2, [lo, hi], "band", fs=SR, output="sos"), x)
def _add(buf, sig, at, gain=1.0):
    i = int(at * SR)
    if i >= len(buf) or i + len(sig) <= 0: return
    if i < 0: sig, i = sig[-i:], 0
    n = min(len(sig), len(buf) - i); buf[i:i + n] += sig[:n] * gain
def _sum(*xs):
    out = np.zeros(max(len(x) for x in xs))
    for x in xs: out[:len(x)] += x
    return out
def hz(m): return 440 * 2 ** ((m - 69) / 12)


# ---------------- instruments ----------------
def pluck(f, d=0.6, bright=1.0):
    t = _t(d); s = np.zeros_like(t)
    for k, a in ((1, 1), (2, .45 * bright), (3, .22 * bright), (4, .12 * bright)):
        s += a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * (3 + k * 2.5))
    return s * _env(len(t), 0.003, 0.5)
def marimba(f, d=0.5):
    t = _t(d); return (np.sin(2 * np.pi * f * t) + .3 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 30)) * _env(len(t), .002, .25)
def bass(f, d):
    t = _t(d); return (np.sin(2 * np.pi * f * t) + .25 * np.sin(4 * np.pi * f * t)) * np.minimum(1, t / .01) * np.exp(-t / (d * .9))
def pad(fs, d):
    t = _t(d); s = np.zeros_like(t)
    for f in fs:
        for det in (-0.12, 0.0, 0.12):
            ff = f * 2 ** (det / 12)
            for k in range(1, 6): s += np.sin(2 * np.pi * ff * k * t + k) / k ** 1.6
    env = np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.4).clip(0)
    return _lp(s * env / (len(fs) * 3), 1800)
def shaker(d=0.07):
    n = int(d * SR); return _hp(np.random.randn(n), 6000) * _env(n, .002, .02)
def kick():
    t = _t(0.25); f = 110 * np.exp(-t * 22) + 45
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 14)


def score(dur, rng, silence=()):
    out = np.zeros(int(dur * SR) + SR)
    bpm = rng.choice([96, 104, 112, 120]); beat = 60 / bpm
    root = 48 + rng.choice([0, 2, 5, 7, 9])
    major = [0, 2, 4, 5, 7, 9, 11]
    progs = [[0, 4, 5, 3], [0, 5, 3, 4], [0, 3, 4, 4], [5, 3, 0, 4]]
    prog = progs[rng.integers(len(progs))]
    arp = rng.choice([[0, 2, 4, 2], [0, 4, 2, 4], [0, 2, 4, 7], [4, 2, 0, 2]])
    inst = pluck if rng.random() < 0.6 else marimba
    bar, b = 4 * beat, 0
    while b * bar < dur:
        deg = prog[b % 4]; t0 = b * bar
        chord = [root + 12 + major[(deg + i) % 7] + 12 * ((deg + i) // 7) for i in (0, 2, 4)]
        _add(out, pad([hz(m) for m in chord], bar + 0.3), t0, 0.16)
        _add(out, bass(hz(root - 12 + major[deg % 7]), beat * 1.8), t0, 0.5)
        _add(out, bass(hz(root - 12 + major[deg % 7]), beat * 1.8), t0 + 2 * beat, 0.4)
        for i in range(8):  # eighth-note arpeggio
            st = arp[i % 4]; m = root + 24 + major[(deg + st) % 7] + 12 * ((deg + st) // 7)
            if rng.random() < 0.85: _add(out, inst(hz(m)), t0 + i * beat / 2, 0.22 if i % 2 == 0 else 0.15)
            _add(out, shaker(), t0 + i * beat / 2, 0.05 if i % 2 else 0.03)
        if b >= 1:
            for k in (0, 2): _add(out, kick(), t0 + k * beat, 0.35)
        b += 1
    g = np.ones_like(out)
    for s, e in silence:  # comic silence after the snap
        i, j = int(s * SR), int(e * SR); g[i:j] = 0
        r = int(0.4 * SR); g[j:j + r] = np.linspace(0, 1, len(g[j:j + r]))
    out *= _lp(g, 30) if len(silence) else 1
    out[:int(0.8 * SR)] *= np.linspace(0, 1, int(0.8 * SR))
    fade = int(1.2 * SR); n = int(dur * SR)
    out = out[:n]; out[-fade:] *= np.linspace(1, 0, fade)
    return out / (np.max(np.abs(out)) or 1)


def bell(f, d=1.4):
    t = _t(d); return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)) * np.exp(-t * 2.2) * np.minimum(1, t / .003)
def pizz(f, d=0.35):
    t = _t(d); return _lp(sum(np.sin(2 * np.pi * f * k * t) / k for k in range(1, 7)) * np.exp(-t * 14) * np.minimum(1, t / .002), 3500)
def tick(hi=True):
    n = int(0.04 * SR); return _bp(np.random.randn(n), 2500 if hi else 1600, 6000 if hi else 3500) * _env(n, .001, .015)


def town_score(dur, rng, silence=()):
    """Original mysterious-but-playful loop for "In this town" videos: pizzicato bass walk, music-box melody,
    clock ticks and a soft minor pad (harmonic minor, ~100 bpm)."""
    out = np.zeros(int(dur * SR) + SR)
    bpm = rng.choice([92, 98, 104]); beat = 60 / bpm
    root = 45 + rng.choice([0, 2, 5])            # A, B or D minor
    hm = [0, 2, 3, 5, 7, 8, 11]
    prog = [0, 5, 3, 4] if rng.random() < 0.5 else [0, 3, 5, 4]
    motif = [rng.choice([0, 2, 4, 7]) for _ in range(6)]
    bar, b = 4 * beat, 0
    while b * bar < dur:
        deg = prog[b % 4]; t0 = b * bar
        chord = [root + 12 + hm[(deg + i) % 7] + 12 * ((deg + i) // 7) for i in (0, 2, 4)]
        _add(out, pad([hz(m) for m in chord], bar + 0.3), t0, 0.1)
        for k in range(4):  # staccato bass walk on every beat
            m = root - 12 + hm[(deg + (0, 4, 2, 4)[k]) % 7]
            _add(out, pizz(hz(m)), t0 + k * beat, 0.55)
        for k in range(8):  # clock ticks
            _add(out, tick(k % 2 == 0), t0 + k * beat / 2, 0.05)
        if b >= 1:  # music-box melody, sparse
            for i, st in enumerate(motif):
                if (b + i) % 3 == 2 and rng.random() < 0.5: continue
                m = root + 36 + hm[(deg + st) % 7] + 12 * ((deg + st) // 7)
                _add(out, bell(hz(m)), t0 + i * beat * 2 / 3, 0.16)
        b += 1
    g = np.ones_like(out)
    for s_, e in silence:
        i, j = int(s_ * SR), int(e * SR); g[i:j] = 0
        r = int(0.4 * SR); g[j:j + r] = np.linspace(0, 1, len(g[j:j + r]))
    out *= _lp(g, 30) if len(silence) else 1
    out[:int(0.5 * SR)] *= np.linspace(0, 1, int(0.5 * SR))
    fade = int(1.2 * SR); n = int(dur * SR)
    out = out[:n]; out[-fade:] *= np.linspace(1, 0, fade)
    return out / (np.max(np.abs(out)) or 1)


def music_file(path, dur):
    """A licensed track the owner dropped in assets/music/ (looped and faded to the video length)."""
    import subprocess
    pcm = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(path), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                         check=True, capture_output=True).stdout
    a = np.frombuffer(pcm, dtype=np.float32); n = int(dur * SR)
    a = np.tile(a, n // max(1, len(a)) + 1)[:n].astype(np.float64)
    fade = int(1.2 * SR); a[-fade:] *= np.linspace(1, 0, fade)
    return a / (np.max(np.abs(a)) or 1)


# ---------------- sfx ----------------
def noise(d): return np.random.randn(int(d * SR))
def whoosh(d=0.35):
    n = int(d * SR); x = noise(d); env = np.sin(np.linspace(0, np.pi, n)) ** 2
    return _bp(x, 400, 3000) * env * 0.6
def thud():
    t = _t(0.5); f = 90 * np.exp(-t * 9) + 35
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7) + _lp(noise(0.5), 600) * np.exp(-t * 12) * .5
def crash(d=1.6):
    t = _t(d); x = noise(d) * np.exp(-t * 2.2)
    s = _lp(x, 2500) * .7 + _hp(x, 3000) * .25 * np.exp(-t * 4)
    for k in range(6):  # wood/iron clunks
        st = np.random.uniform(0, d * .6); _add(s, thud() * .5, st, np.random.uniform(.3, .7))
    return s
def boom():
    t = _t(2.0); f = 60 * np.exp(-t * 2) + 28
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2) + _lp(noise(2.0), 900) * np.exp(-t * 3) * .9
def pop():
    t = _t(0.12); f = 900 * np.exp(-t * 30) + 300
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 35)
def boing():
    t = _t(0.45); f = 220 + 140 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 4)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5)
def blip(up=True):
    t = _t(0.18); f = (500 + 900 * t / .18) if up else (1200 - 700 * t / .18)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * _env(len(t), .005, .08)
def twinkle():
    s = np.zeros(int(0.7 * SR))
    for i, m in enumerate((84, 88, 91, 96)): _add(s, marimba(hz(m), .4), i * .07, .5)
    return s
def splash():
    t = _t(0.9); return _bp(noise(0.9), 800, 6000) * np.exp(-t * 4) + _lp(noise(.9), 400) * np.exp(-t * 8)
def creak():
    t = _t(0.8); f = 140 + 40 * np.sin(2 * np.pi * 3 * t)
    saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
    return _bp(saw, 300, 2000) * np.sin(np.linspace(0, np.pi, len(t))) * .6
def rumble(d=2.5):
    t = _t(d); return _sum(_lp(noise(d), 180) * np.minimum(1, t / .3) * 1.5, whoosh(d) * .3)
def riser(d=1.2):
    t = _t(d); f = 200 * 2 ** (t / d * 3)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / .1) * np.minimum(1, (d - t) / .1) * .5
def bubbles():
    s = np.zeros(int(1.2 * SR))
    for i in range(9): _add(s, blip(True) * .6, i * .12 + np.random.rand() * .05, .5)
    return s
def step():
    t = _t(0.08); return _lp(noise(0.08), 1200) * np.exp(-t * 60)

FX_SFX = {"shake": lambda: thud(), "bang": lambda: _sum(boom() * .6, pop()), "exclaim": lambda: blip(True), "question": lambda: blip(False),
          "stars": twinkle, "dust": lambda: _lp(noise(.5), 800) * np.exp(-_t(.5) * 8), "sweat": lambda: pop() * .5,
          "hearts": twinkle, "zzz": lambda: _lp(noise(.8), 300) * np.sin(np.linspace(0, np.pi, int(.8 * SR))), "splash": splash,
          "smoke": lambda: _hp(noise(1.0), 2000) * np.exp(-_t(1.0) * 3) * .4, "lines": whoosh, "flash": lambda: _sum(twinkle() * .6, whoosh(.5) * .5)}
PROP_SFX = {"collapse": crash, "explode": boom, "launch": rumble, "sink": lambda: _sum(splash(), bubbles()), "wobble": creak,
            "grow": riser, "spin": lambda: whoosh(.8), "glow": twinkle}


def make(plan, voice, out_dir):
    fps = plan["fps"]; dur = plan["durationInFrames"] / fps
    rng = np.random.default_rng(plan["seed"]); np.random.seed(plan["seed"])
    v, vsr = sf.read(out_dir / "voice.wav", dtype="float32")
    v = resample_poly(v, SR, vsr).astype(np.float32) if vsr != SR else v
    n = int(dur * SR); voice_t = np.zeros(n); voice_t[:min(n, len(v))] = v[:n]

    sfx = np.zeros(n); silence = []
    for i, sh in enumerate(plan["shots"]):
        if i > 0 and sh["camera"]["type"] != plan["shots"][i - 1]["camera"]["type"] and not sh["camera"].get("glide"):
            _add(sfx, whoosh(0.3), sh["from"] / fps - 0.12, 0.18)
        for fx in sh.get("fx", []):
            if fx["kind"] in FX_SFX: _add(sfx, FX_SFX[fx["kind"]](), fx["at"] / fps, 0.7)
        if sh.get("prop") and sh["prop"]["state"] in PROP_SFX:
            at = sh["prop"]["at"] / fps; _add(sfx, PROP_SFX[sh["prop"]["state"]](), at, 0.9)
            if sh["prop"]["state"] in ("collapse", "explode", "sink") and not silence: silence.append((at, at + 1.6))
        marchers = [a for a in sh["actors"] if a["action"] in ("march", "walk", "run")]
        if marchers:
            rate = {"march": 7 / np.pi, "walk": 6.5 / np.pi, "run": 11 / np.pi}[marchers[0]["action"]]
            t = sh["from"] / fps
            while t < sh["to"] / fps:
                _add(sfx, step(), t, 0.25 if marchers[0]["action"] == "march" else 0.12); t += 1 / rate
    town = plan.get("town")
    if town:  # snappy explainer-style SFX: a pop on every new shot, a ding on the hook
        _add(sfx, twinkle(), 0.15, 0.5)
        for i, sh in enumerate(plan["shots"][1:], 1):
            _add(sfx, pop(), sh["from"] / fps, 0.35)
    import pathlib
    track = pathlib.Path(__file__).resolve().parent.parent.parent / "assets" / "music" / ("town.mp3" if town else "default.mp3")
    from ..clearance import check as _clear
    if track.exists() and track.name not in _clear():
        music = music_file(track, dur)
    else:
        music = town_score(dur, rng, silence) if town else score(dur, rng, silence)

    # sidechain duck under the voice
    envv = np.abs(voice_t); k = int(0.08 * SR)
    envv = np.convolve(envv, np.ones(k) / k, mode="same"); envv /= (envv.max() or 1)
    duck = 1 - 0.45 * np.clip(envv * 3, 0, 1)
    MUSIC_DB, SFX_DB = -19 + 3, -6 - 2  # standard mix: music +3 dB, SFX -6 dB, voice unchanged
    mix = voice_t + music * duck * 10 ** (MUSIC_DB / 20) + sfx / (np.max(np.abs(sfx)) or 1) * 10 ** (SFX_DB / 20)
    mix = np.tanh(mix * 1.1) / np.tanh(1.1)  # soft limiter
    mix = mix / (np.max(np.abs(mix)) or 1) * 0.95
    sf.write(out_dir / "mix.wav", np.stack([mix, mix], 1).astype(np.float32), SR, subtype="PCM_16")
    sf.write(out_dir / "music.wav", music.astype(np.float32), SR, subtype="PCM_16")
