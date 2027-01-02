# Rebuild
npm i three@0.180; copy three.module.js, three.core.js and the postprocessing/shaders addons into lib/ (see sea.js imports).
python3 build_tl.py 1,1,1,1,1,1,1,1,1,1,1 1.75; python3 mix.py; 4x node render.js <frames> 30 <end> <worker> 4; ffmpeg.
sea.js = sunset sea, rower, boat, rope. ink.js = stick-figure part. film.html = shots.

## Episodes 2-4 (film2.html?ep=fog|wind|climb)
sh eps.sh (timelines), python3 mix2.py <ep>, bash runall.sh (frames in /tmp/fr_<ep>), ffmpeg. scenes.js = lighthouse shore, beach candle/bonfire, cliff. ink2.js = stick-figure parts. bash sheet.sh 'film2.html?ep=fog' A 8 230 <times> = contact sheet /tmp/A.png.
