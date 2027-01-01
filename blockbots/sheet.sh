#!/bin/bash
# sheet.sh t1,t2,... cols rows -> /tmp/s/c.jpg
rm -f /tmp/s/*; node shot.js /tmp/s $1 2>&1 | cut -c1-900; cd /tmp/s; ffmpeg -v error -y -i %02d.png -vf scale=$((2000/$2)):-1,tile=$2x$3 -frames:v 1 c.jpg
