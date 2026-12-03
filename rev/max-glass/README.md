# Max: sand → glass (REV sample, review only)

Built with `.claude/skills/reverse-engineer-video` from ichi's reference reel (backyard-workbench process style).
Breakdown: project file `rev/sapphire-reel-breakdown.md`.

- `video.html`: three.js page (REV contract: `renderFrame(t)`, `READY`). Needs `chars.js` from branch
  `claude/project-thread-ma8vjm` (`town/engine/chars.js`) and `fonts/Montserrat.ttf` (OFL) next to it.
- Voice: `rev/max-glass-lines.json` → fish-sample.yml (`voice_takes.py`, branch `rev-max-voice2`), narrator "Hyper" x1.15.
- `build_tl.py`: cuts the chosen takes, makes `timeline.json` (shots + word timings). `mix.py`: voice + CC0 SFX + CC0 music, -14 LUFS.
- Render: `node .claude/skills/reverse-engineer-video/scripts/render.cjs <src> video-full.mp4 --end 14.96 --workers 3`, then `scripts/mux.sh`.
