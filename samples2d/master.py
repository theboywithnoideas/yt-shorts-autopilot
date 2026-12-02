"""Final RickClips-style master: python master.py plan.json mix.wav music.mp3 out.wav
Music bed 6-9 dB under the voice, drops out before each power moment and slams back on the hit; then compression."""
import json, sys, subprocess
import numpy as np, soundfile as sf
SR = 48000
P = json.load(open(sys.argv[1])); fps = P["fps"]
mix, _ = sf.read(sys.argv[2], dtype="float32"); N = len(mix)
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", sys.argv[3], "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
m = np.frombuffer(raw, np.float32).reshape(-1, 2)[:N].copy(); m = np.pad(m, ((0, N - len(m)), (0, 0)))
m *= 0.5 / (np.sqrt(np.mean(m ** 2)) * 4 + 1e-9)
g = np.ones(N, np.float32)
for s in P["shots"]:
    for e in s.get("fx", []):
        if e["kind"] in ("ring", "rays"):
            t = int(e["at"] / fps * SR); a, b = max(0, t - int(0.7 * SR)), t
            g[a:b] = np.minimum(g[a:b], np.linspace(1, 0.08, b - a)) if b > a else g[a:b]
g = np.convolve(g, np.ones(480) / 480, "same")  # 10 ms smoothing, fast recovery on the hit
fade = np.ones(N, np.float32); fl = int(0.4 * SR); fade[-fl:] = np.linspace(1, 0, fl)
out = mix + m * (g * fade)[:, None]
sf.write(sys.argv[4], (out / max(1, np.abs(out).max() / 0.95)).astype(np.float32), SR)
