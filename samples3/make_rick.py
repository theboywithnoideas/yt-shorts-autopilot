import json, re, wave, numpy as np, pathlib, subprocess
FPS, SR = 30, 48000; out = pathlib.Path('/home/user/build/out/pilum'); T = json.load(open(out / 'timing.json')); L = T['lines']; N = int(T['dur'] * FPS)
with wave.open(str(out / 'voice.wav')) as w: v = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float32) / 32767
hop = SR // FPS; amp = [float(np.sqrt(np.mean(v[i * hop:(i + 1) * hop] ** 2))) for i in range(N + 2)]; mx = np.percentile(amp, 95); amp = [round(min(1, a / mx), 3) if a == a else 0 for a in amp]
talk = [[l['who'], int(l['start'] * FPS), int(l['end'] * FPS)] for l in L if l['who'] != 'narrator']
KEY = re.compile(r"^(58|bc|bend|soft|iron|heavy|drop|thanks|catching|helvetian)$", re.I)
caps = []; words = [w for l in L for w in l['words']]
fixed = []
for w in words:
    if w[0].startswith('-') and fixed: fixed[-1] = ['Helvetian' if 'vision' in w[0] else fixed[-1][0] + w[0][1:], fixed[-1][1], w[2]]
    else: fixed.append(list(w))
words = fixed
i = 0
while i < len(words):
    grp = [words[i]]; i += 1
    while i < len(words) and len(grp) < 3 and len(re.sub(r'\W', '', grp[-1][0])) <= 3 and len(re.sub(r'\W', '', words[i][0])) <= 4 and words[i][1] - grp[-1][2] < 0.15: grp.append(words[i]); i += 1
    caps.append({'from': int(grp[0][1] * FPS), 'w': [[re.sub(r"[^\w'?!-]", '', g[0]), bool(KEY.match(re.sub(r'\W', '', g[0])))] for g in grp]})
for a, b in zip(caps, caps[1:]): a['to'] = min(b['from'], int(a['from'] + 1.2 * FPS) + 6)
caps[-1]['to'] = N + 1
json.dump({'frames': N, 'lines': L, 'amp': amp, 'talk': talk, 'captions': caps}, open(out / 'plan.json', 'w')); print(N, len(caps))
# ---- audio mix ----
S = pathlib.Path('/home/user/yt-shorts-autopilot/assets/sfx')
def dec(p): return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32)
def load(name): return dec(next(q for q in list(S.glob(f'kenney/*/*{name}*')) + list(S.glob(f'**/{name}*.wav'))))
n = len(v); m = v.copy()
mus = dec('/home/user/yt-shorts-autopilot/assets/music/final-level.mp3'); mus = np.tile(mus, 1 + n // len(mus))[:n]
env = np.convolve((np.abs(v) > 0.02).astype(np.float32), np.ones(2400) / 2400, 'same'); duck = 1 - 0.45 * np.clip(env * 3, 0, 1)
t = np.arange(n) / SR; m += mus * 0.22 * duck * np.clip(t / 0.5, 0, 1) * np.clip((T['dur'] - t) / 0.8, 0, 1)
def put(x, at, g):
    i = int(at * SR); x = x[:max(0, n - i)]; m[i:i + len(x)] += x * g
ls = [[round(l['start'] * FPS), round(l['end'] * FPS)] for l in L]
mid = round(ls[3][0] + (ls[3][1] - ls[3][0]) * 0.5); hitF = mid + 10
for i in range(5): put(load('swish-' + str(1 + i % 4)), (ls[3][0] + 6 + i * 3) / FPS, 0.35)
put(load('impactWood_heavy_000'), hitF / FPS, 0.9); put(load('impactPunch_heavy_000'), hitF / FPS, 0.5)
exF = round(ls[5][0] - 4 + (ls[6][0] - ls[5][0]) * 0.28); put(load('impactMetal_heavy_000'), exF / FPS, 0.5); put(load('creak1'), (exF + 4) / FPS, 0.6)
w7 = L[7]['words']; dF = next((w[1] for w in w7 if 'drop' in w[0].lower()), L[7]['start'] + 2)
for i in range(6): put(load('impactPlank_medium_000'), dF + i * 0.07, 0.35)
cF = next((w[1] for w in w7 if 'charge' in w[0].lower()), L[7]['end'] - 1) - 0.33
for i in range(10): put(load('grass-00' + str(i % 5)), cF + i * 0.16, 0.45)
put(load('drawKnife1'), L[8]['start'] - 0.2, 0.4); put(load('jingles_HIT00'), L[8]['start'], 0.25)
put(load('chop'), (ls[4][0] + 20) / FPS, 0.3); put(load('chop'), (ls[4][0] + 32) / FPS, 0.3)
m /= max(1.0, np.abs(m).max() / 0.95)
with wave.open(str(out / 'mix.wav'), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((m * 32767).astype('<i2').tobytes())
print('mix ok')
