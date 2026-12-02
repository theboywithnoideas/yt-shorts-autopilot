"""Real-recorded SFX bed for a 2D toon plan: python mix_sfx.py plan.json voice.wav out.wav
Every sound comes from assets/sfx (CC0 recordings, see SOURCES.md). Nothing here is synthesized."""
import json, sys, pathlib
import numpy as np, soundfile as sf

SR = 48000
LIB = pathlib.Path(__file__).resolve().parent.parent / "assets" / "sfx"
rng = np.random.default_rng(7)
_cache = {}


def load(name):
    if name not in _cache:
        a, sr = sf.read(LIB / f"{name}.wav", dtype="float32", always_2d=True)
        a = a.mean(1)
        if sr != SR: a = np.interp(np.arange(int(len(a) * SR / sr)) * sr / SR, np.arange(len(a)), a).astype(np.float32)
        _cache[name] = a
    return _cache[name]


def lowpass(x, k):  # one-pole, k in (0,1]: smaller = duller (distance)
    from scipy.signal import lfilter
    return lfilter([k], [1, k - 1], x).astype(np.float32)


def pitch(x, r):  # resample: r > 1 higher/shorter
    n = int(len(x) / r); return np.interp(np.arange(n) * r, np.arange(len(x)), x).astype(np.float32)


def main(plan_p, voice_p, out_p):
    P = json.load(open(plan_p)); fps = P["fps"]; N = int(P["durationInFrames"] / fps * SR) + SR
    bed = np.zeros(N, np.float32)

    def add(name, t, g=1.0, r=1.0, far=None):
        x = load(name)
        if r != 1.0: x = pitch(x, r)
        if far: x = lowpass(x, far)
        i = int(t * SR)
        if i >= N or i < 0: return
        j = min(N, i + len(x)); bed[i:j] += x[: j - i] * g

    shots = P["shots"]
    R = next(a for a in P["armies"] if a["side"] == "roman"); M = next(a for a in P["armies"] if a["side"] == "marine")
    inw = lambda w, f: any(a <= f < b for a, b in w)
    def path(f):
        p = R["path"]
        for i in range(1, len(p)):
            if f <= p[i][0]: return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * (f - p[i - 1][0]) / max(1, p[i][0] - p[i - 1][0])
        return p[-1][1]

    for si, s in enumerate(shots):
        t0, t1 = s["from"] / fps, s["to"] / fps; tgt = s["camera"].get("target") or ""; typ = s["camera"]["type"]
        close = tgt.startswith("cast:")
        # a soft swish on every cut
        if si: add(f"whoosh/swish-{1 + si % 8}", t0 - 0.05, 0.16, r=0.8)  # soft swish under each dissolve
        # marching: many feet on grass, slightly out of step, louder when the Romans fill the shot
        f = s["from"]
        moving = abs(path(f + 15) - path(f)) > 0.01
        if moving and not tgt.startswith("army:marine") and tgt != "prop":
            g = 0.10 if close else (0.32 if typ in ("medium", "low", "wide") else 0.2)
            step = 0.5
            t = t0
            while t < t1:
                for k in range(5):  # a body of men: several steps smeared over ~80 ms
                    add(f"footsteps/grass-00{rng.integers(0, 5)}", t + rng.uniform(0, 0.09), g * rng.uniform(0.5, 1.0), r=rng.uniform(0.85, 1.05), far=0.5 if typ in ("aerial", "top") else None)
                if not close and rng.random() < 0.5: add(f"foley/cloth-1", t + 0.05, g * 0.5)  # armour and kit rattle
                t += step
        # gunfire in the Marine fire windows; distant and dull unless the shot is on the Marines
        t = t0
        while t < t1:
            fr = int(t * fps)
            if inw(M.get("fire", []), fr):
                near = tgt.startswith("army:marine") or (tgt == "cast:sarge" and typ == "low")
                g = 0.55 if near else (0.12 if close else 0.3)
                add(["explosion/shot-01", "explosion/shot-01-2", "explosion/shot-02", "explosion/shot-02-2", "explosion/shot-03"][rng.integers(0, 5)], t, g, r=rng.uniform(0.92, 1.08), far=None if near else 0.35)
                if not close and not near and rng.random() < 0.35:  # rounds pinging off shields at the Roman end
                    add(f"impact/metal-light-00{rng.integers(0, 3)}", t + 0.25, 0.25, r=rng.uniform(1.0, 1.3))
                t += rng.uniform(0.12, 0.35)
            else:
                t += 0.1
        # digging in: shovels and stones
        if tgt == "prop":
            t = t0 + 0.2
            while t < t1:
                add(f"impact/mining-00{rng.integers(0, 3)}", t, 0.35, r=rng.uniform(0.8, 1.0)); add("foley/stones-0" + str(rng.integers(1, 3)), t + 0.15, 0.25)
                t += rng.uniform(0.45, 0.75)
        for e in s.get("fx", []):
            ta = e["at"] / fps; k = e["kind"]
            if k == "flash": add("explosion/cannon-01", ta, 0.6); add("whoosh/air-01", ta - 0.4, 0.4)
            elif k == "bang": add("impact/metal-heavy-000", ta, 0.8); add("impact/plank-medium-000", ta + 0.02, 0.6); add("explosion/shot-01", ta - 0.03, 0.5)
            elif k == "exclaim": add("foley/draw-knife-1", ta, 0.6)
            elif k == "question": add("pop/plop-01", ta, 0.45)
            elif k == "dust": add("break/rock-falling-01", ta, 0.5)
            elif k == "zzz": add("misc/spring-01", ta, 0.15, r=0.6)
            elif k == "shake": add("impact/hit-05", ta, 0.5)
            elif k in ("ring", "rays"):  # power moment: rising whoosh into a heavy hit on the frame
                add("whoosh/air-01", ta - 0.55, 0.5, r=0.8); add("impact/punch-heavy-000", ta, 0.9); add("explosion/cannon-01", ta, 0.35 if k == "ring" else 0.0)
            elif k == "sweat": add("pop/plop-01", ta, 0.25, r=1.4)
    # testudo: shields slam into place, a ripple of wooden hits
    for a, b in R.get("testudo", []):
        ta = (a + 25) / fps
        for k in range(14): add(f"impact/plank-medium-00{k % 2}", ta + k * 0.045 + rng.uniform(0, 0.02), 0.35 * rng.uniform(0.6, 1), r=rng.uniform(0.85, 1.15))
    # opening slam with the title
    add("impact/punch-heavy-000", 0.05, 0.5)
    # duck the bed under the voice
    v, vsr = sf.read(voice_p, dtype="float32", always_2d=True); v = v.mean(1)
    if vsr != SR: v = np.interp(np.arange(int(len(v) * SR / vsr)) * vsr / SR, np.arange(len(v)), v).astype(np.float32)
    v = np.pad(v, (0, max(0, N - len(v))))[:N]
    env = np.convolve(np.abs(v), np.ones(4800) / 4800, "same"); duck = 1 - 0.3 * np.clip(env / (env.max() * 0.25 + 1e-9), 0, 1)
    mix = v * 1.0 + bed * duck * 1.3
    mix /= max(1.0, np.abs(mix).max() / 0.95)
    sf.write(out_p, np.stack([mix, mix], 1), SR)


if __name__ == "__main__":
    main(*sys.argv[1:4])
