# render the three episodes, 4 workers
for ep in climb fog wind; do E=$(python3 -c "import json;print(json.load(open('$ep/timeline.json'))['end'])"); for w in 0 1 2 3; do PAGE="film2.html?ep=$ep" node render.js /tmp/fr_$ep 30 $E $w 4 & done; wait; echo "finished $ep"; done
