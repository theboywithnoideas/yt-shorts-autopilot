# Vendored: REV — Reverse Engineer Video

Source: https://github.com/Bajanpunkw/reverse-engineer-video @ 0ab3741 (MIT, see LICENSE).
Vendored here so any Claude Code session on this repo loads the skill from `.claude/skills/`.

Left out: `examples/*/preview.mp4` (37 MB). `node_modules/`, `.venv/`, `work/` are git-ignored.

## Local patch

`scripts/render.cjs`: three.js 0.170 does not export `three/package.json`, so the original lookup always failed,
the page could not import three, and every 3D render (and `doctor.sh`'s test frame) hung until a CDP timeout.
Now resolved from `require.resolve('three')`.

`scripts/render.cjs`: `protocolTimeout: 900000` on launch. On CPU WebGL with 3+ workers, a heavy page can take over
Puppeteer's default 180 s to become READY, which killed the first full render.

## Setup (once per machine or cloud session)

    cd .claude/skills/reverse-engineer-video
    bash scripts/setup.sh            # npm install + .venv, ends with doctor.sh → ALL GOOD

In a Claude Code cloud container Chrome's download is blocked: use the pre-installed browser instead:

    PUPPETEER_SKIP_DOWNLOAD=1 CHROME=$(ls /opt/pw-browsers/chromium-*/real/chrome-linux64/chrome | head -1) bash scripts/setup.sh

and keep `CHROME=...` set for every `render.cjs` call.

## Rules for this channel (override the skill where they differ)

- Copy the **style and pacing** of a reference reel, never its footage, frames, music or SFX.
- Music/SFX: real recorded CC0/Pixabay only, no copyrighted tracks (the skill's own rule agrees).
- Voices: use the pipeline's voices (fish.audio / Chatterbox / Kokoro), not edge-tts, unless asked.
- "In this town" / what-if stories keep the recurring blocky hero Max (`pipeline/characters.json`).
- Nothing is uploaded without ichi's approval of that specific video: show the preview first.
