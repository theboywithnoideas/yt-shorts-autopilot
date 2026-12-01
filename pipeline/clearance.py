"""Copyright clearance: only original or licensed audio goes into a video."""
import pathlib
from .common import ROOT, log

MUSIC = ROOT / "assets" / "music"


def check():
    """Music files dropped in assets/music/ need a matching .license.txt (where it's from + the licence)."""
    bad = [p.name for p in MUSIC.glob("*.mp3") if not p.with_suffix(".license.txt").exists()]
    for b in bad:
        log(f"clearance: {b} has no licence note, using the original score instead")
    return {b for b in bad}
