"""film.html sets + slipper/shots.js + motion blur -> slipper.html (run from town-v3)"""
s = open('film.html').read(); CUT = 'let capY = 212; const SHOTS = [];'
head, rest = s.split(CUT); tail = rest[rest.index('const PH = []'):]
i = head.index("{ const BC = ["); j = head.index('\n', i); head = head[:i] + head[j:]
head = head.replace("fetch('timeline.json')", "fetch('slipper/timeline.json')").replace("import { makeCrown,", "import { makeFamily, makeSlipper } from './slipper/family.js';\nimport { makeCrown,")
head = head.replace('<canvas id="hud"', '<canvas id="acc" width="1080" height="1920"></canvas><canvas id="hud"')
tail = tail.replace('window.renderFrame = t =>', 'const draw = t =>').replace("snow.visible = fx !== RX && fx !== BX", "snow.visible = false").replace("i === 2 ? cam.position.z - 13 : 0", "key.userData.z || 0")
tail = tail.replace('key.userData.y = 0;', 'key.userData.y = key.userData.z = 0; OVER = null; HID.forEach(o => o.visible = false);').replace('clouds.position.x = fx;', 'clouds.position.set(fx, 0, key.userData.z || 0);').replace(' caption(t); r.getContext().finish(); };', ''' };
// real motion blur: average several moments inside the shutter (BLUR gives its length), captions stay sharp
const acc = document.getElementById('acc').getContext('2d'), gl = document.getElementById('gl');
window.renderFrame = t => { const [sh, n] = BLUR(t); for (let k = 0; k < n; k++) { draw(Math.max(0, t) + (n > 1 ? sh * (k + .5) / n : 0)); r.getContext().finish(); acc.globalAlpha = 1 / (k + 1); acc.drawImage(gl, 0, 0, 1080, 1920); } caption(t); if (OVER) OVER(hud, t); };''')
assert 'BLUR(t)' in tail
open('slipper.html', 'w').write(head + CUT + "\nconst add = (t0, focus, fn) => SHOTS.push({ t0, focus, fn });\n" + open('slipper/shots.js').read() + open('slipper/rest.js').read() + tail)
