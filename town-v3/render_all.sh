#!/bin/bash
# renders missing frames with 4 workers
cd "$(dirname "$0")"; E=$(python3 -c "import json;print(json.load(open('timeline.json'))['end'])")
for w in 0 1 2 3; do node render.js ${1:-frames} 30 $E $w 4 & done; wait; ls ${1:-frames} | wc -l
