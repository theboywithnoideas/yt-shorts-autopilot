# YT Shorts Autopilot

Four agents make and post one cartoon YouTube Short a day, in the cloud (GitHub Actions). Your laptop can stay off.

| Agent | File | What it does |
|---|---|---|
| Idea | `pipeline/agents/idea.py` | Claude researches a surprising true story on the web, then writes the script (hook, escalation, snap, "Luckily/Unluckily", analogy, twist) and directs every shot. |
| Voice | `pipeline/agents/voice.py` | Narrates each line with Kokoro-82M (free, open source, runs on CPU) and records exact word timings. `VOICE_ENGINE=voxcpm` switches to VoxCPM2, the engine inside the Freeelevenlabs app (needs a GPU). |
| Maker | `pipeline/agents/maker.py` + `video/` | Turns the plan into a 3D toon world (three.js + Remotion): bean-head characters, ink outlines, hero prop that wobbles/collapses/launches, camera moves and effects timed to words, original music and SFX, final 1080x1920 mp4. |
| Publisher | `pipeline/agents/publisher.py` | Claude writes title, description (with sources) and tags, then uploads through the YouTube Data API. |

**Topic queue:** put ideas in `topics.txt` (one per line, top first). The idea agent uses them before inventing its own.

**Schedule** (`.github/workflows/daily-short.yml`): checks every hour. While the queue has topics it posts back to back, up to 6 a day (YouTube's default API quota). When the queue is empty it posts 1 a day from its own ideas. Change with repo variables `MAX_PER_DAY` / `OWN_PER_DAY`. Run it any time from the **Actions** tab → *Shorts* → *Run workflow* (you can give a topic, or untick upload for a test). Every video is also kept as a downloadable artifact for 14 days. `history.json` stops topics repeating.

See **SETUP.md** for the one-time keys.

## Local use
```
pip install -r requirements.txt && (cd video && npm ci)
python -m pipeline.run --no-upload            # make one video
python -m pipeline.run --topic "the Great Emu War"
cd video && npx remotion studio               # preview the 3D renderer
```

## Knobs (repo Settings → Secrets and variables → Actions → Variables)
- `YT_PRIVACY`: `public` (default), `unlisted` or `private`
- `VOICE`: Kokoro voice, e.g. `am_michael` (default), `bm_george`, `af_heart`, `bf_emma`
