#!/bin/bash
o=/home/user/build/out/pilum; N=$(python3 -c "import json;print(json.load(open('$o/plan.json'))['frames'])")
cd /home/user/r3 && VW=1080 VH=1920 node render.js pilum.html $o/plan.json $o/frames 0 $N 2>&1 | grep -v "GPU stall" | head -5
ffmpeg -v error -y -framerate 30 -i $o/frames/%05d.jpg -i $o/mix.wav -map 0:v -map 1:a -vf scale=720:1280:flags=lanczos -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p -c:a aac -b:a 128k -af loudnorm=I=-14:TP=-1.5:LRA=7 -ar 48000 -shortest -movflags +faststart $o/pilum.mp4
ls -la $o/pilum.mp4
