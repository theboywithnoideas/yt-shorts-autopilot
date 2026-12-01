"""Hands-free YouTube Shorts pipeline: idea -> voice -> 3D cartoon -> metadata -> upload.

python -m pipeline.run                 # full run (needs ANTHROPIC_API_KEY + YT_* secrets)
python -m pipeline.run --no-upload     # make the video only
python -m pipeline.run --topic "..."   # steer the idea agent
python -m pipeline.run --story runs/<id>/story.json --no-upload   # re-make from a saved story
"""
import argparse, datetime, os, shutil, sys
from .common import ROOT, RUNS_DIR, HISTORY, save_json, load_json, log
from .agents import idea, voice, maker, publisher
from . import stories


QUEUE = ROOT / "topics.txt"


def is_town(story):
    return story.get("look") == "blocky" or story["beats"][0]["text"].lower().startswith("in this town")


def _queue_lines():
    return QUEUE.read_text(encoding="utf-8").splitlines() if QUEUE.exists() else []


def next_topic():
    for ln in _queue_lines():
        if ln.strip() and not ln.lstrip().startswith("#"):
            return ln.strip()
    return None


def pop_topic(topic):
    lines = _queue_lines()
    for i, ln in enumerate(lines):
        if ln.strip() == topic:
            del lines[i]; break
    QUEUE.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--no-upload", action="store_true")
    ap.add_argument("--topic")
    ap.add_argument("--story", help="reuse a saved story.json instead of calling the idea agent")
    a = ap.parse_args()

    ready = None
    if not a.story and not a.topic and stories.pending():
        ready = stories.pending()[0]; a.story = str(ready); log("stories: next ready story ->", ready.name)
    if not a.story and not os.environ.get("ANTHROPIC_API_KEY"):
        sys.exit("MISSING SECRET: ANTHROPIC_API_KEY (see SETUP.md)")
    if not a.no_upload:
        missing = [k for k in ("YT_CLIENT_ID", "YT_CLIENT_SECRET", "YT_REFRESH_TOKEN") if not os.environ.get(k)]
        if missing: sys.exit("MISSING SECRETS: " + ", ".join(missing) + " (see SETUP.md)")
    run_id = datetime.datetime.utcnow().strftime("%Y%m%d-%H%M%S")
    run_dir = RUNS_DIR / run_id; run_dir.mkdir(parents=True, exist_ok=True)
    log(f"run {run_id}")

    # 1. idea agent (retry once if the plan fails validation). Queued topics from topics.txt go first.
    queued = None
    if not a.story and not a.topic:
        queued = next_topic()
        if queued: a.topic = queued; log("queue: next topic ->", queued)
    if a.story:
        story = stories.normalize(load_json(a.story))

    else:
        for attempt in range(2):
            story = idea.run(a.topic)
            errs = idea.validate(story)
            if not errs: break
            log("idea: plan problems, retrying:", errs)
    save_json(run_dir / "story.json", story)
    log("topic:", story["topic"])

    # 2. voice agent
    for k, v in (story.get("voice") or {}).items():  # per-story voice settings (e.g. expressive Chatterbox for every line)
        os.environ[k] = str(v)
    timings = voice.run(story["beats"], run_dir, story.get("cast", []), town=is_town(story))
    save_json(run_dir / "timings.json", timings)

    # 3. maker agent
    final = maker.run(story, timings, run_dir)
    log("video:", final)

    # 4. publisher agent
    try:
        meta = story.get("meta") or publisher.write_metadata(story)
    except Exception as e:  # no API key during an offline test
        if not a.no_upload: raise
        log("publisher: metadata skipped:", e)
        meta = {"title": story["topic"][:90] + " #Shorts", "description": "", "tags": []}
    try:
        from . import thumbnail
        meta["thumbnail"] = str(thumbnail.make(final, load_json(run_dir / "plan.json", {}), meta, run_dir / "thumbnail.jpg", town=is_town(story), thumb=(story or {}).get("thumb")))
        log("thumbnail:", meta["thumbnail"])
    except Exception as e:
        log("thumbnail: skipped:", e)
    save_json(run_dir / "metadata.json", meta)
    vid = None
    if not a.no_upload and os.environ.get("YT_REFRESH_TOKEN"):
        vid = publisher.upload(final, meta)
    elif not a.no_upload:
        log("publisher: YT_* secrets missing, skipping upload")

    hist = load_json(HISTORY, [])
    hist.append({"date": run_id, "topic": story["topic"], "title": meta["title"], "video_id": vid})
    save_json(HISTORY, hist)
    if queued: pop_topic(queued)
    if ready:
        if story.get("queue_topic"): pop_topic(story["queue_topic"])
        stories.POSTED.mkdir(exist_ok=True); ready.rename(stories.POSTED / ready.name)
    save_json(run_dir / "result.json", {"video_id": vid, "title": meta["title"], "topic": story["topic"]})
    for tmp in ("picture.mp4",):
        (run_dir / tmp).unlink(missing_ok=True)
    print(f"DONE {vid or '(not uploaded)'} :: {meta['title']}")


def requeue(topic):
    pop_topic(topic)
    with open(QUEUE, "a", encoding="utf-8") as f:
        f.write(topic + "\n")


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception:
        if not any(x.startswith("--") for x in sys.argv[1:]) and stories.pending():
            p = stories.pending()[0]; stories.FAILED.mkdir(exist_ok=True)
            log("stories: run failed, parking", p.name, "in stories/failed"); p.rename(stories.FAILED / p.name)
            raise
        t = next_topic() if not any(x.startswith("--") for x in sys.argv[1:]) else None
        if t:
            log("queue: run failed, moving topic to the back:", t); requeue(t)
        raise
