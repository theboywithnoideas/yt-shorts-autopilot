import json, sys, pathlib, re, math, numpy as np, wave, subprocess
FPS, SR = 30, 48000
def kw(L, word, after=0):
    for l in L:
        for w, s, e in l['words']:
            if s >= after and re.sub(r'[^a-z0-9]', '', w.lower()).startswith(word): return s
    raise SystemExit('no word ' + word)
def battery(L, dur):
    ex = 1.1; P = dict(title='Everything inside a AA battery', axis='x', explodeAt=ex, labelTop=0.24, labelBot=0.84, rest=0.12,
        cam=dict(tx=2, ty0=0, ty1=3, d0=210, d1=430, el=0.2, creep=1.2), parts=[])
    sl = lambda i: 66 - i * 19.5
    def add(name, sub, shape, x0, x1, key, **p):
        c = (x0 + x1) / 2; P['parts'].append(dict(name=name, sub=sub, shape=shape, off=[x0, 0, 0], y0=0, y1=sl(len(P['parts'])), ex=-14 - c, anchor=[x1 - 1, 0, 0], c=[c, 0, 0], size=max(x1 - x0, 2 * p.get('r', p.get('ro', 7)), 9), at=kw(L, key, ex) - 0.1, **p))
    add('Positive cap (+)', 'steel button', 'lathe', 24.3, 26.2, 'positive', profile=[[0.001, 0], [5, 0], [5, 0.4], [2.9, 0.7], [2.7, 1.8], [0.001, 1.9]], color='#c4c8ce', metal=1, rough=0.2)
    add('Steel can', 'with printed label', 'can', -24.2, 24.3, 'steel', r=7.25, h=48.5, label=['#141414', '#141414', '#b8862c', '#e8c060'], text='AA', text2='1.5V', metal=0.3, rough=0.25, clearcoat=1)
    add('Cathode ring', 'manganese dioxide + graphite', 'tube', -21.5, 21.5, 'manganese', ro=6.85, ri=4.4, h=43, color='#1e1e20', rough=0.9)
    add('Paper separator', 'keeps the halves apart', 'tube', -22, 22, 'separator', ro=4.4, ri=4.15, h=44, color='#ece6d6', rough=0.95)
    add('Zinc anode gel', 'zinc powder + potassium hydroxide', 'bumpyCyl', -21, 21, 'zinc', r=4.1, h=42, color='#8d9096', rough=0.55, metal=0.4)
    add('Brass collector nail', 'carries the electrons out', 'nail', -24, 14, 'brass', r=0.7, h=38, head=2.2, rot=[0, 0, math.pi / 2], noflip=1)
    add('Plastic seal', 'locks the gel in', 'lathe', -24.6, -22.1, 'plastic', profile=[[1.2, 0], [7, 0], [7, 2.5], [1.2, 2.5], [1.2, 0]], color='#3a6ad0', rough=0.35, clearcoat=0.6)
    add('Negative cap (−)', 'flat steel end', 'cyl', -25.3, -24.7, 'negative', r=6.6, h=0.6, bevel=0.15, color='#c4c8ce', metal=1, rough=0.2)
    nail = P['parts'][5]; nail['off'] = [14, 0, 0]; nail['anchor'] = [13, 0, 0]; nail['c'] = [-5, 0, 0]; nail['ex'] = -14 + 5
    P['end'] = dict(at=kw(L, 'one', L[4]['start'] + 2), text='= 1.5 volts')
    order = sorted(range(len(P['parts'])), key=lambda i: P['parts'][i]['at']); P['focus'] = [dict(i=i, from_=P['parts'][i]['at'] - 0.1) for i in order]; P['overviewAt'] = P['end']['at'] - 0.5; return P
def T_dur(L): return L[-1]['end'] + 1.0
def smoke(L, dur):
    ex = 1.1; P = dict(title='Everything inside a smoke detector', axis='y', explodeAt=ex, labelTop=0.24, labelBot=0.84, rest=0.35,
        cam=dict(tx=25, tx0=0, ty0=14, ty1=40, d0=540, d1=980, el=0.42, creep=2.0), parts=[])
    sl = [178, 122, 94, 62, 28, -42, -100]
    def add(name, sub, shape, y0, key, anchor, ex_=-30, **p):
        P['parts'].append(dict(name=name, sub=sub, shape=shape, off=[0, 0, 0], y0=y0, y1=sl[len(P['parts'])], ex=ex_, anchor=anchor, c=[0, p.get('h', 2) / 2, 0], size=max(2 * p.get('r', 0), p.get('h', 0), p.get('w', 0), 8), at=kw(L, key, ex) - 0.1, **p))
    add('Vented cover', 'lets smoke drift in', 'grilleDome', 6, 'cover', [60, 10, 0], r=65, h=28, color='#d6d6d2', rough=0.5, clearcoat=0.4)
    add('Ionization chamber', 'metal can, open to the air', 'can', 10, 'chamber', [12, 12, 0], r=12, h=14, color='#b8bec6', metal=1, rough=0.3)
    add('Americium-241 source', 'about 0.9 microcuries', 'cyl', 12, 'americium', [3, 0.5, 0], r=3, h=0.6, bevel=0.1, color='#d8c070', metal=1, rough=0.2, em='#6aff8a', ei=0.25)
    add('Circuit board', 'watches the tiny current', 'pcb', 8, 'circuit', [55, 0, 0], r=55, chips=[[14, 10, 3, '#151515'], [8, 6, 2, '#151515'], [6, 4, 4, '#c0c4c8'], [4, 4, 6, '#2a5ad0'], [10, 5, 3, '#151515'], [4, 8, 5, '#d02020']])
    add('Piezo horn', '85 decibels', 'driver', 10, 'horn', [20, 0.5, 0], r=20)
    add('9-volt battery', 'powers everything', 'box', -56, 'nine', [13, 25, 0], w=26.5, h=48.5, d=17.5, color='#151515', rough=0.4, text='9V', snaps=[[-6, 0], [6, 1]], ex_=-10, hide0=1)
    add('Mounting base', 'screws to the ceiling', 'cyl', 0, 'cover', [65, 3, 0], r=65, h=6, bevel=1, color='#c8c8c4', rough=0.55)
    P['parts'][-1]['at'] = P['parts'][0]['at'] + 0.4
    P['end'] = dict(at=kw(L, '85', L[4]['start']), text='85 dB')
    a = lambda i: P['parts'][i]['at']
    P['focus'] = [dict(i=2, from_=kw(L, 'radioactive') - 0.1), dict(i=0, from_=a(0)), dict(i=1, from_=a(1)), dict(i=2, from_=a(2)), dict(i=1, from_=L[2]['start'] + 0.6), dict(i=0, from_=L[3]['start']), dict(i=3, from_=a(3)), dict(i=4, from_=a(4)), dict(i=5, from_=a(5))]
    P['overviewAt'] = min(T_dur(L) - 2.2, a(5) + 1.3); return P
def mix(out, dur, P):
    with wave.open(str(out / 'voice.wav')) as w: v = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float32) / 32767
    n = len(v); t = np.arange(n) / SR; m = v.copy()
    pad = sum(np.sin(2 * np.pi * f * t) * a for f, a in [(65.4, 1), (98, .5), (130.8, .3), (196, .12)]) * (0.8 + 0.2 * np.sin(2 * np.pi * t / 5))
    m += pad * 0.025 * np.clip(t, 0, 1) * np.clip((dur - t) / 0.6, 0, 1)
    S = pathlib.Path('/home/user/yt-shorts-autopilot/assets/sfx')
    def load(name):
        p = next(q for q in list(S.glob(f'kenney/*/*{name}*')) + list(S.glob(f'**/{name}*.wav')))
        return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32)
    def put(x, at, g): i = int(at * SR); x = x[:max(0, n - i)]; m[i:i + len(x)] += x * g
    put(load('air-02'), P['explodeAt'] - 0.1, 0.35); put(load('impactMetal_medium_000'), P['explodeAt'] + 1.2, 0.12)
    tick = load('card-slide-1')
    for p in P['parts']: put(tick, p['at'], 0.18)
    put(load('jingles_HIT00'), P['end']['at'], 0.2)
    m /= max(1.0, np.abs(m).max() / 0.95)
    with wave.open(str(out / 'mix.wav'), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((m * 32767).astype('<i2').tobytes())
for name in sys.argv[1:]:
    out = pathlib.Path('out') / name; T = json.load(open(out / 'timing.json')); P = {'battery': battery, 'smoke': smoke}[name](T['lines'], T['dur'])
    P['focusK'] = 4.6; fl = P['focus']
    for j, fo in enumerate(fl): fo['from'] = fo.pop('from_'); 
    for j, fo in enumerate(fl): fo['to'] = fl[j + 1]['from'] if j + 1 < len(fl) else P['overviewAt']
    P['fps'] = FPS; P['frames'] = int(T['dur'] * FPS); json.dump(P, open(out / 'plan.json', 'w')); mix(out, T['dur'], P); print(name, P['frames'], [(p['name'], round(p['at'], 2)) for p in P['parts']])
