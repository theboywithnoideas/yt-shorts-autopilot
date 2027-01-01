"""film.html sets + lying/shots.js + film.html captions/renderer -> lying.html (run from town-v3)"""
s = open('film.html').read(); CUT = 'let capY = 212; const SHOTS = [];'
head, rest = s.split(CUT); tail = rest[rest.index('const PH = []'):]
tail = tail.replace('...dust, ', '...dust, ...D2, ...ropes, ').replace("snow.visible = fx !== RX && fx !== BX", "snow.visible = false").replace("(fx === TX ? TWH : 0)", "0").replace("HIDE.forEach(o => o.visible = false);", "HIDE.forEach(o => o.visible = false); hall.visible = parapet.visible = true; hall.position.set(TX, 0, 0); hall.rotation.z = 0; desk.rotation.z = 0; loaf.scale.setScalar(1.25);").replace("[donut, ", "[donut, hole, cake, stall, ").replace("i === 2 ? cam.position.z - 13 : 0", "0")
i = head.index("{ const BC = ["); j = head.index('\n', i); head = head[:i] + head[j:]                    # no string lights: they crossed the signs
head = head.replace("fetch('timeline.json')", "fetch('lying/timeline.json')")
open('lying.html', 'w').write(head + CUT + "\nconst add = (t0, focus, fn) => SHOTS.push({ t0, focus, fn });\n" + open('lying/shots.js').read() + open('lying/tail.js').read() + tail)
