#!/bin/bash
# render_zach.sh <name>
n=$1; o=/home/user/build/out/$n; N=$(python3 -c "import json;print(json.load(open('$o/plan.json'))['frames'])")
cd /home/user/r3 && node render.js ${2:-macro.html} $o/plan.json $o/frames 0 $N 2>&1 | grep -v "GPU stall" | head -5
ffmpeg -v error -y -framerate 30 -i $o/frames/%05d.jpg -i $o/mix.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p -c:a aac -b:a 128k -af loudnorm=I=-14:TP=-1.5:LRA=7 -ar 48000 -shortest -movflags +faststart $o/$n.mp4
ls -la $o/$n.mp4
