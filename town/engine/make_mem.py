"""plan.json + mix.wav for the memory-money town sample (needs /home/user/build/mem/timing.json, voice.wav)"""
import json, subprocess, pathlib, wave, numpy as np, re
SR, FPS = 48000, 30; out = pathlib.Path('/home/user/build/mem'); A = pathlib.Path('/home/user/assets/assets')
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
g = np.full(n, 0.13)
s7, s11 = L[7]['start'], L[11]['start']
g = np.where(t > s7, 0.13 * np.clip(1 - (t - s7) / 1.5, 0.35, 1), g)
g = np.where(t > L[10]['start'], 0.13 * 0.35 * np.clip(1 - (t - L[10]['start']) / 3, 0, 1), g)
g = np.where(t > s11, 0.0, g)
mix += mus * g * np.clip(t / 0.6, 0, 1)
def put(x, at, gain):
    i = int(at * SR); x = x[: max(0, n - i)]; mix[i:i + len(x)] += x * gain
fr = lambda f: f / FPS
sh = {s['scene'] + (str(s['p'].get('k0', '')) if s['scene'] == 'montage' else ''): s for s in shots}
def at(name, ph): s = sh[name]; return fr(s['from'] + ph * (s['to'] - s['from']))
swish = sfx('swish-2'); plop = sfx('plop-01'); ding = sfx('impactMetal_light') if list(A.glob('sfx/**/*impactMetal_light*')) else sfx('metal-light-000')
for s in shots[1:]: put(sfx('air-01'), max(0, fr(s['from']) - 0.12), 0.12)
for nm, ph_out, ph_in, gg in [('lulu', 0.22, 0.57, 0.5), ('dave', 0.2, 0.55, 0.8)]:
    put(swish, at(nm, ph_out), 0.25 * gg); put(ding, at(nm, ph_in), 0.35 * gg)
put(sfx('jingles_HIT00'), at('dave', 0.55), 0.18)
mp = sh['maxPay']; t0 = mp['p']['t0']; put(swish, at('maxPay', t0 + 0.1), 0.3)
put(plop, fr(sh['pop']['from']) + 0.02, 0.7); put(ding, fr(sh['pop']['from']) + 0.05, 0.4)
for k0, nn in (('0', 2), ('2', 3)):
    for k in range(nn): put(swish, at('montage' + k0, (k + 0.15 + 0.5 * 0.3) / nn), 0.22); put(ding, at('montage' + k0, (k + 0.65) / nn), 0.25)
# footsteps for Max walking in
for k in range(6): put(sfx('concrete-00' + str(k % 3 * 2 if k % 3 < 2 else 0)) if False else sfx('concrete-000'), at('maxIntro', 0.02 + k * 0.09), 0.18)
put(swish, at('loop', 0.3), 0.2); put(ding, at('loop', 0.6), 0.25)
put(sfx('jingles_PIZZI04'), L[12]['end'] + 0.15, 0.3)
mix /= max(1.0, np.abs(mix).max() / 0.95)
with wave.open(str(out / 'mix.wav'), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype('<i2').tobytes())
print(N, [(s['scene'], s['from'], s['to']) for s in shots])
