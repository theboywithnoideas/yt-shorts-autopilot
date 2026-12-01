import os
"""Ready-written stories (stories/*.json) are made before anything else and need no Claude API key.

Each file is a story in the idea agent's format plus optional "meta": {title, description, tags} and "queue_topic"
(the topics.txt line it covers). Beat and actor fields may be left out; normalize() fills the defaults."""
import json, re
from .common import ROOT

DIR = ROOT / "stories"
POSTED = DIR / "posted"
FAILED = DIR / "failed"


def _town(p):
    import json
    try:
        s = json.loads(p.read_text())
        return s.get("look") == "blocky" or s["beats"][0]["text"].lower().startswith("in this town")
    except Exception:
        return False


def pending():
    """Ready stories; "In this town" ones first (TOWN_FIRST=0 turns that off)."""
    files = sorted(p for p in DIR.glob("*.json")) if DIR.exists() else []
    if os.environ.get("HOLD_TOWN", "0") == "1":  # "In this town" videos on hold
        files = [p for p in files if not _town(p)]
    elif os.environ.get("TOWN_FIRST", "1") != "0":
        files.sort(key=lambda p: not _town(p))
    return files


def normalize(story):
    first_actor = {}
    for c in story.get("cast", []):
        for k, v in {"skin": "#f4efe6", "pants": "#3b3346", "hair": "#2a2230", "hat": "none", "hatColor": "#3b3346",
                     "height": 1.7, "beard": False, "glasses": False, "dress": False}.items():
            c.setdefault(k, v)
    for b in story["beats"]:
        b.setdefault("speaker", "narrator")
        for k in ("setting", "light", "prop_state"):
            b.setdefault(k, None)
        b.setdefault("crowd", 0); b.setdefault("fx", []); b.setdefault("actors", [])
        cam = b.setdefault("camera", {})
        cam.setdefault("type", "medium"); cam.setdefault("target", "prop" if story["prop"]["kind"] != "none" else "group")
        for k, v in {"side": 0, "push": 0.2, "roll": 0, "glide": False}.items():
            cam.setdefault(k, v)
        for a in b["actors"]:
            prev = first_actor.get(a["id"], {})
            for k, v in {"x": prev.get("x", 0), "z": prev.get("z", 3), "action": "idle", "face": "neutral",
                         "facing": prev.get("facing", 1), "face2": None, "face2_on_word": None}.items():
                a.setdefault(k, v)
            first_actor[a["id"]] = a
        for f in b["fx"]:
            f.setdefault("target", "")
    story.setdefault("facts", [])
    return story


def check(story):
    """Problems that would make the renderer miss a cue."""
    errs = []
    for i, b in enumerate(story["beats"]):
        words = {w.lower() for w in re.findall(r"[A-Za-z0-9'’\-]+", b["text"])}
        cues = [f["on_word"] for f in b["fx"]] + ([b["prop_state"]["on_word"]] if b["prop_state"] else [])
        cues += [a["face2_on_word"] for a in b["actors"] if a.get("face2")]
        for c in cues:
            if c and c.lower().strip(".,!?") not in words:
                errs.append(f"beat {i}: cue word '{c}' not in line")
    return errs
