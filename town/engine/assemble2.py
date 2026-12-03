"""Per-video: pick takes, join voice, write plan.json (+ voice.wav, sfx list).  python assemble.py <video_id>"""
import json, sys, subprocess, difflib, re, pathlib
import numpy as np
SR, FPS, GAP, LEAD, TAIL = 48000, 30, 0.08, 0.1, 1.2
PAUSE = {3: 0.1, 5: 0.25, 8: 0.15, 9: 0.25, 10: 0.2, 11: 0.15}
VO = pathlib.Path('/home/user/vo2'); LINES = json.load(open('/home/user/yt-shorts-autopilot/town/memory-lines-v2.json'))['lines']; WORDS = json.load(open(VO / 'words.json'))
def norm(s): return re.sub(r"[^a-z0-9 ]", "", s.lower().replace('-', ' ')).split()
def pick(i):
    best = None
    for k in (1, 2, 0):
        f = f't{k}_{i:02d}.mp3'
        if f not in WORDS: continue
        sc = difflib.SequenceMatcher(None, norm(' '.join(w[0] for w in WORDS[f])), norm(LINES[i][2])).ratio()
        if best is None or sc > best[0] + 0.02: best = (sc, f)
    return best
def decode(p):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.float32).copy(); nz = np.where(np.abs(a) > 0.012)[0]; s0 = max(0, nz[0] - 600); e0 = min(len(a), nz[-1] + 2400)
    return a[s0:e0], s0 / SR
def build(idx, out):
    out = pathlib.Path(out); out.mkdir(parents=True, exist_ok=True)
    parts, t, lines = [], LEAD, []
    parts.append(np.zeros(int(LEAD * SR), np.float32))
    for i in idx:
        sc, f = pick(i); a, off = decode(VO / f)
        words = [[w, round(t + s - off, 3), round(t + e - off, 3)] for w, s, e in WORDS[f]]
        lines.append({'i': i, 'who': LINES[i][0], 'take': f, 'score': round(sc, 2), 'start': round(t, 3), 'end': round(t + len(a) / SR, 3), 'words': words})
        g = GAP + PAUSE.get(i, 0); parts += [a, np.zeros(int(g * SR), np.float32)]; t += len(a) / SR + g
    parts.append(np.zeros(int(TAIL * SR), np.float32)); v = np.concatenate(parts); v *= 0.9 / max(1e-6, np.abs(v).max())
    import wave
    with wave.open(str(out / 'voice.wav'), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((v * 32767).astype('<i2').tobytes())
    dur = len(v) / SR; json.dump({'dur': dur, 'lines': lines}, open(out / 'timing.json', 'w'), indent=1); return dur, lines
if __name__ == '__main__':
    a, b, out = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
    d, L = build(range(a, b), out); print(round(d, 2)); [print(l['i'], l['take'], l['score'], l['start'], l['end']) for l in L]
