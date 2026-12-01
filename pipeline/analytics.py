"""Post-upload analytics: pull views/likes/comments of posted Shorts and feed the winners back into topic research.

Needs a YouTube token with read access (youtube.readonly). With an upload-only token this logs once and does nothing.
"""
import os
from .common import ROOT, HISTORY, load_json, save_json, log

FILE = ROOT / "analytics.json"


def refresh():
    hist = [h for h in load_json(HISTORY, []) if h.get("video_id")]
    if not hist or not os.environ.get("YT_REFRESH_TOKEN"): return load_json(FILE, {})
    try:
        from google.oauth2.credentials import Credentials
        from googleapiclient.discovery import build
        creds = Credentials(None, refresh_token=os.environ["YT_REFRESH_TOKEN"], client_id=os.environ["YT_CLIENT_ID"],
                            client_secret=os.environ["YT_CLIENT_SECRET"], token_uri="https://oauth2.googleapis.com/token")
        yt = build("youtube", "v3", credentials=creds, cache_discovery=False)
        stats = load_json(FILE, {})
        ids = [h["video_id"] for h in hist[-150:]]
        for i in range(0, len(ids), 50):
            for it in yt.videos().list(part="statistics", id=",".join(ids[i:i + 50])).execute().get("items", []):
                s = it["statistics"]; stats[it["id"]] = {k: int(s.get(k, 0)) for k in ("viewCount", "likeCount", "commentCount")}
        save_json(FILE, stats); log(f"analytics: stats for {len(stats)} videos")
        return stats
    except Exception as e:
        log("analytics: skipped (token needs youtube.readonly):", str(e)[:160])
        return load_json(FILE, {})


def summary(stats=None):
    """Best and worst performers as text for the idea agent."""
    stats = stats if stats is not None else load_json(FILE, {})
    rows = [(stats[h["video_id"]]["viewCount"], h["title"]) for h in load_json(HISTORY, []) if h.get("video_id") in stats]
    if len(rows) < 4: return ""
    rows.sort(reverse=True)
    top = "\n".join(f"- {v} views: {t}" for v, t in rows[:5]); low = "\n".join(f"- {v} views: {t}" for v, t in rows[-3:])
    return f"What worked on this channel (lean into these topics, hooks and title styles):\n{top}\nWhat flopped (avoid):\n{low}\n\n"
