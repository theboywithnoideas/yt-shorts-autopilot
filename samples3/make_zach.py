"""python make_zach.py <name>  -> out/<name>/plan.json + mix.wav (needs out/<name>/timing.json, voice.wav)"""
import json, sys, subprocess, pathlib, numpy as np, wave
SR, FPS = 48000, 30; SFX = pathlib.Path('/home/user/yt-shorts-autopilot/assets/sfx')
K = SFX / 'kenney/impact'
V = {
 'gum': dict(shots=[([0, 1], 'throat', {'obj': 'gum'}), ([2], 'stomach', {'obj': 'gum', 'fade': '#d9c9cc'}), ([3, 4], 'gut', {'glow': '#ff9ac0'})],
   caps=['', 'Your throat squeezes it down', 'Acid strips the sugar, not the gum base', '20 feet of intestine', ''], answer='Gone in days, not 7 years', beat=1,
   sfx=[('throat', 0.05, 'impactSoft_medium_000', 0.5), ('stomach', 0.0, 'plop', 0.6)]),
 'seed': dict(shots=[([0, 1], 'throat', {'obj': 'seed'}), ([2], 'stomach', {'obj': 'seed'}), ([3, 4], 'gut', {'glow': '#ffd27a'})],
   caps=['', 'One smooth squeeze', 'Acid. No light. No soil.', 'It just rides along', ''], answer="Seeds can't sprout in you", beat=1,
   sfx=[('throat', 0.05, 'impactSoft_medium_000', 0.5), ('stomach', 0.0, 'plop', 0.6)]),
 'mosquito': dict(shots=[([0], 'landing', {}), ([1], 'stylets', {}), ([2], 'section', {'phase': 'saw'}), ([3], 'section', {'phase': 'drink'}, 0.55), ([3], 'landing', {'swell': 1}, 0.45), ([4], 'section', {'phase': 'itch'})],
   caps=['', 'Not one needle. Six.', 'Two saw, one hunts for blood', 'Spit in, blood out', ''], answer='The itch is your own immune system', beat=0,
   sfx=[('landing', 0.5, 'impactSoft_medium_000', 0.3), ('section', 0.0, 'plop', 0.4)]),
 'knuckles': dict(shots=[([0], 'joint', {'phase': 'idle', 'ang': 0.3}), ([1], 'joint', {'phase': 'idle', 'ang': 1.6}), ([2], 'joint', {'phase': 'pop'}), ([3], 'joint', {'phase': 'dissolve'}), ([4], 'joint', {'phase': 'idle', 'ang': 3.0})],
   caps=['', 'A capsule of slippery fluid', 'Pressure drops. A gas bubble pops.', 'About 20 minutes to dissolve', ''], answer='No link to arthritis found', beat=0,
   sfx=[('pop', 0.42, 'impactWood_medium_000', 1.0), ('pop', 0.42, 'plop', 0.6)]),
 'brainfreeze': dict(shots=[([0, 1], 'palate', {'phase': 'touch'}), ([2], 'palate', {'phase': 'clamp'}), ([3], 'palate', {'phase': 'fire'}), ([4], 'palate', {'phase': 'fix'})],
   caps=['', 'Cold hits the roof of your mouth', 'Vessels clamp, then swell', 'A nerve fires. Your forehead hurts.', ''], answer='Tongue to the roof = instant fix', beat=0,
   sfx=[('touch', 0.45, 'impactGlass_heavy_000', 0.5), ('fire', 0.25, 'lowFrequency_explosion_000', 0.5)]),
}
def load(name):
    p = next((q for q in list(SFX.glob(f'kenney/*/*{name}*')) + list(SFX.glob(f'**/{name}*.wav'))), None)
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)
def main(name):
    cfg, out = V[name], pathlib.Path('out') / name; T = json.load(open(out / 'timing.json')); L, dur = T['lines'], T['dur']; N = int(dur * FPS)
    shots, caps, f0 = [], [], 0
    for sh in cfg['shots']:
        ln, scene, p = sh[0], sh[1], sh[2]; frac = sh[3] if len(sh) > 3 else None
        a, b = L[ln[0]]['start'], (L[ln[-1] + 1]['start'] if ln[-1] + 1 < len(L) else dur)
        if frac is not None:  # split one line between shots
            prev = [s for s in shots if s.get('_ln') == ln]; a = a + sum(s['_frac'] for s in prev) * (b - a); b = a + frac * (L[ln[0]]['end'] - L[ln[0]]['start'] + 0.16)
        fa, fb = (0 if not shots else int(round(a * FPS))), int(round(b * FPS))
        if shots: shots[-1]['to'] = fa
        shots.append({'scene': scene, 'p': p, 'from': fa, 'to': fb, '_ln': ln, '_frac': frac or 0})
    shots[-1]['to'] = N + 1; shots[0]['fadeIn'] = 6
    ansF = N - int(1.9 * FPS)
    caps.append({'from': 0, 'to': int(L[0]['end'] * FPS) + 8, 'text': json.load(open('/home/user/yt-shorts-autopilot/samples3/lines.json'))['lines'][L[0]['i']][2], 'kind': 'q'})
    for i, c in enumerate(cfg['caps']):
        if c: caps.append({'from': int(L[i]['start'] * FPS), 'to': min(ansF, int((L[i + 1]['start'] if i + 1 < len(L) else dur) * FPS)), 'text': c, 'kind': 'c'})
    caps.append({'from': ansF, 'to': N + 1, 'text': cfg['answer'], 'kind': 'a'})
    for s in shots: s.pop('_ln'); s.pop('_frac')
    json.dump({'fps': FPS, 'frames': N, 'shots': shots, 'caps': caps}, open(out / 'plan.json', 'w'))
    # ---- audio: voice + dark pad + heartbeat + sfx ----
    with wave.open(str(out / 'voice.wav')) as w: v = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float32) / 32767
    n = len(v); t = np.arange(n) / SR; mix = v * 1.0
    pad = sum(np.sin(2 * np.pi * f * t + ph) * a for f, ph, a in [(55, 0, 1), (82.4, 1, .6), (110, 2, .35), (164.8, .5, .15)]) * (0.75 + 0.25 * np.sin(2 * np.pi * t / 7))
    rngn = np.random.default_rng(1).standard_normal(n).astype(np.float32); k = np.exp(-np.arange(400) / 60.0); noise = np.convolve(rngn, k / k.sum(), 'same')
    bed = (pad * 0.03 + noise * 0.05) * np.clip(t / 1.0, 0, 1) * np.clip((dur - t) / 0.6, 0, 1); mix += bed
    def put(x, at, g):
        i = int(at * SR); x = x[: max(0, n - i)]; mix[i:i + len(x)] += x * g
    if cfg['beat']:
        thump = load('impactPunch_medium_000'); kk = np.exp(-np.arange(300) / 80.0); thump = np.convolve(thump, kk / kk.sum(), 'same') * 3
        for b in np.arange(0.3, dur - 0.5, 0.82): put(thump, b, 0.16); put(thump, b + 0.22, 0.1)
    swish = load('air-01')
    for s in shots[1:]: put(swish, max(0, s['from'] / FPS - 0.15), 0.18)
    for scene, kk, snd, g in cfg['sfx']:
        for s in shots:
            if s['scene'] == scene or s['p'].get('phase') == scene: put(load(snd), (s['from'] + kk * (s['to'] - s['from'])) / FPS, g * 0.5); break
    put(load('jingles_HIT00'), ansF / FPS, 0.25)
    mix /= max(1.0, np.abs(mix).max() / 0.95)
    with wave.open(str(out / 'mix.wav'), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype('<i2').tobytes())
    print(name, N, [(s['scene'], s['from'], s['to']) for s in shots])
for nm in sys.argv[1:]: main(nm)
