"""Decide whether this scheduled run should make a video (prints go=true/false for GitHub Actions).

YouTube's default API quota is 10,000 units/day and one upload costs 1,600, so at most 6 uploads per 24 h.
While topics.txt has topics, post up to MAX_PER_DAY (default 6) back to back; when it's empty, post OWN_PER_DAY (default 1)."""
import datetime, json, os, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
hist = json.loads((ROOT / "history.json").read_text() or "[]")
now = datetime.datetime.utcnow()
recent = 0
for h in hist:
    try:
        t = datetime.datetime.strptime(h["date"], "%Y%m%d-%H%M%S")
    except Exception:
        continue
    if now - t < datetime.timedelta(hours=24):
        recent += 1
queue = [l for l in (ROOT / "topics.txt").read_text(encoding="utf-8").splitlines() if l.strip() and not l.lstrip().startswith("#")] if (ROOT / "topics.txt").exists() else []
ready = list((ROOT / "stories").glob("*.json")) if (ROOT / "stories").exists() else []
if not ready and not os.environ.get("ANTHROPIC_API_KEY"):
    queue = []
    print("no ready stories and no ANTHROPIC_API_KEY -> skip")
    out = os.environ.get("GITHUB_OUTPUT")
    if out:
        with open(out, "a") as f: f.write("go=false\n")
    raise SystemExit(0)
queue = queue + ready
cap = int(os.environ.get("MAX_PER_DAY", 6)) if queue else int(os.environ.get("OWN_PER_DAY", 1))
go = recent < cap
print(f"videos in last 24h: {recent}, queue: {len(queue)}, cap: {cap} -> {'GO' if go else 'skip'}")
out = os.environ.get("GITHUB_OUTPUT")
if out:
    with open(out, "a") as f: f.write(f"go={'true' if go else 'false'}\n")
