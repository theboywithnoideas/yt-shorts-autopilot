"""Hands-free YouTube Shorts pipeline: idea -> voice -> 3D cartoon -> metadata -> upload.

python -m pipeline.run                 # full run (needs ANTHROPIC_API_KEY + YT_* secrets)
python -m pipeline.run --no-upload     # make the video only
python -m pipeline.run --topic "..."   # steer the idea agent
python -m pipeline.run --story runs/<id>/story.json --no-upload   # re-make from a saved story
"""
import argparse, datetime, os, shutil, sys
from .common import RUNS_DIR, HISTORY, save_json, load_json, log
from .agents import idea, voice, maker, publisher


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--no-upload", action="store_true")
    ap.add_argument("--topic")
    ap.add_argument("--story", help="reuse a saved story.json instead of calling the idea agent")
    a = ap.parse_args()

    run_id = datetime.datetime.utcnow().strftime("%Y%m%d-%H%M%S")
    run_dir = RUNS_DIR / run_id; run_dir.mkdir(parents=True, exist_ok=True)
    log(f"run {run_id}")

    # 1. idea agent (retry once if the plan fails validation)
    if a.story:
        story = load_json(a.story)
    else:
        for attempt in range(2):
            story = idea.run(a.topic)
            errs = idea.validate(story)
            if not errs: break
            log("idea: plan problems, retrying:", errs)
    save_json(run_dir / "story.json", story)
    log("topic:", story["topic"])

    # 2. voice agent
    timings = voice.run(story["beats"], run_dir)
    save_json(run_dir / "timings.json", timings)

    # 3. maker agent
    final = maker.run(story, timings, run_dir)
    log("video:", final)

    # 4. publisher agent
    try:
        meta = publisher.write_metadata(story)
    except Exception as e:  # no API key during an offline test
        if not a.no_upload: raise
        log("publisher: metadata skipped:", e)
        meta = {"title": story["topic"][:90] + " #Shorts", "description": "", "tags": []}
    save_json(run_dir / "metadata.json", meta)
    vid = None
    if not a.no_upload and os.environ.get("YT_REFRESH_TOKEN"):
        vid = publisher.upload(final, meta)
    elif not a.no_upload:
        log("publisher: YT_* secrets missing, skipping upload")

    hist = load_json(HISTORY, [])
    hist.append({"date": run_id, "topic": story["topic"], "title": meta["title"], "video_id": vid})
    save_json(HISTORY, hist)
    save_json(run_dir / "result.json", {"video_id": vid, "title": meta["title"], "topic": story["topic"]})
    for tmp in ("picture.mp4",):
        (run_dir / tmp).unlink(missing_ok=True)
    print(f"DONE {vid or '(not uploaded)'} :: {meta['title']}")


if __name__ == "__main__":
    sys.exit(main())
