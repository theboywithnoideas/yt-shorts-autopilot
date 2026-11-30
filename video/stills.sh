#!/usr/bin/env bash
# usage: ./stills.sh props.json "40 110 200" out/sheet.png
set -e
B=${CHROME_BIN:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}
PROPS=$1; FRAMES=$2; OUT=$3; mkdir -p out/tmp
for fr in $FRAMES; do npx remotion still src/index.ts Short out/tmp/s_$fr.png --frame=$fr --scale=0.4 --gl=swangle --browser-executable=$B ${PROPS:+--props=$PROPS} --log=error; done
python3 - "$OUT" $FRAMES <<'PY'
import sys
from PIL import Image
out=sys.argv[1]; ims=[Image.open(f'out/tmp/s_{f}.png') for f in sys.argv[2:]]
o=Image.new('RGB',(sum(i.width for i in ims),ims[0].height)); x=0
for i in ims: o.paste(i,(x,0)); x+=i.width
o.save(out)
PY
