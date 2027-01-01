#!/bin/bash
# film.html = sets from scene.html + shots.part.js
python3 - <<'P'
a=open('film.html').read().split('// ---- more sets ----')[0]
open('film.html','w').write(a+open('shots.part.js').read())
P
