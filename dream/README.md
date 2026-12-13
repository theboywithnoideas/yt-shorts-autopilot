# Dream town (Max) — preview v1
- engine/video.html: three.js scenes (renderFrame(t), READY); needs node_modules/three@0.170, Montserrat.ttf, timeline.json, vo/ next to it, served over http.
- tools/build_tl.py: fish takes (branch dream-voice) -> seg wavs, voice.wav, timeline.json. tools/mix.py: CC0 SFX (toon-engine assets/sfx) + CC0 music "Dreams" by HoliznaCC0 (alvana-audio mirror), -14 LUFS.
- tools/render.js: node render.js video.html frames 30 <end> <worker> <n> (4 workers ~6 min for 58 s).
