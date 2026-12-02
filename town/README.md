# Town hero engine (Max v2)
Original blocky plastic-toy avatars in three.js (no third-party assets). Recurring hero: **Max**.
- `engine/chars.js` avatars + face-swap expressions (smile, happy, shock, sad, confused, blank, smug, angry, worried, hungry) + lip flap from word timings
- `engine/world.js` market street set; `engine/shots.js` shot library; `engine/town.html` renderer (bloom, captions, 9:16)
- Build: serve a folder containing these files + node_modules/three@0.170 on :8123; `assemble.py 0 13 <out>` (Fish takes from branch town-voice) → `make_mem.py` → `node render.js town.html plan.json frames 0 N` → ffmpeg mux.
