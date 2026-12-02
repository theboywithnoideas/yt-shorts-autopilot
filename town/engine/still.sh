#!/bin/bash
# still.sh plan.json outdir  -> montage m.jpg
rm -rf $2; N=$(python3 -c "import json;print(json.load(open('$1'))['frames'])")
VW=720 VH=1280 node render.js town.html $1 $2 0 $N 2>&1 | grep -v "GPU stall" | tail -3
python3 -c "
from PIL import Image;import glob
f=sorted(glob.glob('$2/0*.jpg'));W=Image.new('RGB',(300*len(f),533))
for i,p in enumerate(f): W.paste(Image.open(p).resize((300,533)),(i*300,0))
W.save('$2/m.jpg')"
