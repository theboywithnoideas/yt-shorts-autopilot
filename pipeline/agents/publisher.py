import pathlib
"""Publisher agent: writes title / description / tags with Claude and uploads to YouTube via the Data API v3."""
import os
from ..common import ask_json, log

SYSTEM = """You write YouTube Shorts metadata for a deadpan cartoon history/science channel.
Title: max 60 characters in the style "Why Sailors Carried Storm Oil", "How One Cart Stopped an Entire Army", "The Burglar Who Only Moved Furniture": a curiosity gap built on the true fact, Title Case, no ALL CAPS, no emojis, no false claims.
Description: 2-3 short punchy sentences that add one bonus true fact, then a blank line, then "Sources:" and the source URLs
(one per line), then a blank line and 3-5 relevant hashtags. Tags: 10-15 search phrases, total under 400 characters.
Never mention any other channel, and never name real people, streamers or franchise characters (use the story's own stand-in names). Topics may be explainers, what-ifs, fictional "In this town" premises or versus battles: write the title in the matching style ("What If...", "X vs Y", "The Town Where..."). English only."""

SCHEMA = {"type": "object", "additionalProperties": False, "required": ["title", "description", "tags"],
          "properties": {"title": {"type": "string"}, "description": {"type": "string"},
                         "tags": {"type": "array", "items": {"type": "string"}}}}


def write_metadata(story):
    script = "\n".join(b["text"] for b in story["beats"])
    facts = "\n".join(f"- {f['claim']} ({f['source']})" for f in story["facts"])
    meta = ask_json(SYSTEM, f"Topic: {story['topic']}\n\nScript:\n{script}\n\nFacts:\n{facts}", SCHEMA, effort="medium")
    meta["title"] = meta["title"][:100]
    tags, total = [], 0
    for t in meta["tags"]:
        if total + len(t) + 2 > 450: break
        tags.append(t); total += len(t) + 2
    meta["tags"] = tags
    return meta


def upload(video_path, meta):
    # Hard gate: nothing reaches YouTube unless ichi approved this exact video. Only publish-preview.yml sets this,
    # and only when its 'approved' input was typed by hand. Scheduled and pipeline runs can never upload.
    if os.environ.get("ICHI_APPROVED") != "yes":
        log("publisher: upload blocked, no approval from ichi for this video")
        return None
    from google.oauth2.credentials import Credentials
    from googleapiclient.discovery import build
    from googleapiclient.http import MediaFileUpload

    creds = Credentials(None, refresh_token=os.environ["YT_REFRESH_TOKEN"], client_id=os.environ["YT_CLIENT_ID"],
                        client_secret=os.environ["YT_CLIENT_SECRET"], token_uri="https://oauth2.googleapis.com/token",
                        scopes=["https://www.googleapis.com/auth/youtube.upload"])
    yt = build("youtube", "v3", credentials=creds, cache_discovery=False)
    body = {
        "snippet": {"title": meta["title"], "description": meta["description"], "tags": meta["tags"],
                    "categoryId": os.environ.get("YT_CATEGORY", "27"), "defaultLanguage": "en", "defaultAudioLanguage": "en"},
        "status": {"privacyStatus": os.environ.get("YT_PRIVACY", "public"), "selfDeclaredMadeForKids": False,
                   "containsSyntheticMedia": True},
    }
    req = yt.videos().insert(part="snippet,status", body=body,
                             media_body=MediaFileUpload(str(video_path), mimetype="video/mp4", chunksize=8 * 1024 * 1024, resumable=True))
    resp = None
    while resp is None:
        status, resp = req.next_chunk()
        if status: log(f"publisher: upload {int(status.progress() * 100)}%")
    vid = resp["id"]
    log(f"publisher: live at https://youtube.com/shorts/{vid}")
    thumb = meta.get("thumbnail")
    if thumb and pathlib.Path(thumb).exists():
        try:  # custom thumbnails need a phone-verified channel; skip quietly if not allowed
            yt.thumbnails().set(videoId=vid, media_body=MediaFileUpload(str(thumb), mimetype="image/jpeg")).execute()
            log("publisher: thumbnail set")
        except Exception as e:
            log("publisher: thumbnail not set:", str(e)[:200])
    return vid
