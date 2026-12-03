"""plan.json + mix.wav for the memory-money town sample (needs /home/user/build/mem/timing.json, voice.wav)"""
import json, subprocess, pathlib, wave, numpy as np, re
SR, FPS = 48000, 30; out = pathlib.Path('/home/user/build/mem2'); A = pathlib.Path('/home/user/assets/assets')
T = json.load(open(out / 'timing.json')); L, dur = T['lines'], T['dur']; N = int(dur * FPS)
SHOT = ['intro', 'lulu', 'dave', 'maxIntro', 'grocerCU', 'maxPay', 'pop', ('montage', {'n': 2, 'k0': 0}), ('montage', {'n': 3, 'k0': 2}), 'lastMemory', 'loop', 'wave', 'confused']
shots = []
for i, s in enumerate(SHOT):
    sc, p = (s if isinstance(s, tuple) else (s, {}))
    a = 0 if i == 0 else int(round((L[i]['start'] - 0.06) * FPS))
    if shots: shots[-1]['to'] = a
    shots.append({'scene': sc, 'p': p, 'from': a, 'to': N + 1})
shots[0]['fadeIn'] = 8
# maxPay: marble leaves after the line ends
mp = shots[5]; mp['p']['t0'] = (L[5]['end'] - 0.25 - L[5]['start']) / ((mp['to'] - mp['from']) / FPS)
caps = []
for l in L:
    ws = l['words']; chunk = []
    for j, w in enumerate(ws):
        chunk.append(w)
        if len(chunk) == 3 or re.search(r'[.,?!]$', w[0]) or j == len(ws) - 1:
            nxt = ws[j + 1][1] if j + 1 < len(ws) else l['end'] + 0.1
            caps.append({'from': int(chunk[0][1] * FPS), 'to': int(nxt * FPS), 'words': [[x[0].strip(), x[1], x[2]] for x in chunk], 'y': 0.73, 'hl': '#ffd83a' if l['who'] == 'narrator' else '#7ff0ff'}); chunk = []
json.dump({'fps': FPS, 'frames': N, 'shots': shots, 'caps': caps, 'lines': [{'who': l['who'], 'start': l['start'], 'end': l['end'], 'words': l['words']} for l in L]}, open(out / 'plan.json', 'w'))
# ---- audio ----
def load(p):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()
def sfx(name): return load(next(A.glob(f'sfx/**/*{name}*')))
with wave.open(str(out / 'voice.wav')) as w: v = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float32) / 32767
n = len(v); t = np.arange(n) / SR; mix = v.copy()
mus = load(A / 'music/final-level.mp3'); mus = np.tile(mus, 1 + n // len(mus))[:n]
# music gain: bed under voice, dips for the sad part, gone for the punchline
g = np.full(n, 0.10)
s7, s11 = L[7]['start'], L[11]['start']
g = np.where(t > s7, 0.10 * np.clip(1 - (t - s7) / 1.5, 0.35, 1), g)
g = np.where(t > L[10]['start'], 0.10 * 0.35 * np.clip(1 - (t - L[10]['start']) / 3, 0, 1), g)
g = np.where(t > s11, 0.0, g)
mix += mus * g * np.clip(t / 0.6, 0, 1)
def put(x, at, gain):
    i = int(at * SR); x = x[: max(0, n - i)]; mix[i:i + len(x)] += x * gain
fr = lambda f: f / FPS
sh = {s['scene'] + (str(s['p'].get('k0', '')) if s['scene'] == 'montage' else ''): s for s in shots}
def at(name, ph): s = sh[name]; return fr(s['from'] + ph * (s['to'] - s['from']))
K = pathlib.Path('/home/user/sfx2/interface-sounds')
def ks(n):
    x = load(K / f'{n}.ogg'); return x / max(1e-6, np.abs(x).max())
rise, clink, clink2, drop, bong, ques = ks('maximize_006'), ks('glass_002'), ks('glass_004'), ks('drop_002'), ks('bong_001'), ks('question_001')
for nm, ph_out, ph_in, gg in [('lulu', 0.22, 0.57, 0.6), ('dave', 0.2, 0.55, 1.0)]:
    put(rise, at(nm, ph_out), 0.18 * gg); put(clink, at(nm, ph_in), 0.3 * gg)
put(ks('confirmation_002'), at('dave', 0.6), 0.15)
mp = sh['maxPay']; t0 = mp['p']['t0']; put(rise, at('maxPay', t0), 0.2)
put(drop, fr(sh['pop']['from']) + 0.02, 0.35); put(clink2, fr(sh['pop']['from']) + 0.08, 0.3)
for k0, nn in (('0', 2), ('2', 3)):
    for k in range(nn): put(rise, at('montage' + k0, (k + 0.15) / nn), 0.14); put(clink, at('montage' + k0, (k + 0.65) / nn), 0.2)
steps = [sfx('concrete-000'), sfx('concrete-002')]
for k in range(6): s0 = steps[k % 2]; put(s0 / max(1e-6, np.abs(s0).max()), at('maxIntro', 0.02 + k * 0.08), 0.12)
put(rise, at('loop', 0.35), 0.15); put(clink, at('loop', 0.65), 0.22)
put(bong, L[10]['end'] - 0.05, 0.25)
put(ques, L[12]['end'] + 0.1, 0.25)
mix /= max(1.0, np.abs(mix).max() / 0.95)
with wave.open(str(out / 'mix.wav'), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype('<i2').tobytes())
print(N, [(s['scene'], s['from'], s['to']) for s in shots])
