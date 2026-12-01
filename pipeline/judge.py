"""Quality judge: free, automatic checks on the finished video before it can go anywhere.

Scores five areas (0-10) and lists problems. A video that fails is re-rendered (capped) or held back.
Claude also reviews frames + audio of each preview before ichi sees it; this stage catches the mechanical problems.
"""
import json, pathlib, re, subprocess
from .common import log

PASS = 7.0  # every area must reach this


def _ff(args):
    p = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", *args, "-f", "null", "-"], capture_output=True, text=True)
    return p.stderr


def _probe(video):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,width,height,r_frame_rate:format=duration",
                          "-of", "json", str(video)], capture_output=True, text=True).stdout
    return json.loads(out)


def run(video, story, timings, plan, run_dir):
    probs, score = [], {"hook": 10.0, "pacing": 10.0, "audio": 10.0, "picture": 10.0, "captions": 10.0}
    def hit(area, pts, why): score[area] = max(0.0, score[area] - pts); probs.append(f"{area}: {why}")

    pr = _probe(video); v = next(s for s in pr["streams"] if s["codec_type"] == "video"); dur = float(pr["format"]["duration"])
    if (v["width"], v["height"]) != (1080, 1920): hit("picture", 4, f"size {v['width']}x{v['height']}, want 1080x1920")
    num, den = map(int, v["r_frame_rate"].split("/"))
    if num / den < 29: hit("picture", 3, f"{num/den:.0f} fps, want 30")
    if not any(s["codec_type"] == "audio" for s in pr["streams"]): hit("audio", 10, "no audio track")

    # Hook: voice starts at once, first line is short and punchy, first cut comes fast.
    lines = timings.get("lines", [])
    if lines:
        if lines[0]["start"] > 0.6: hit("hook", 3, f"first word at {lines[0]['start']:.1f}s (want < 0.6s)")
        n = len(lines[0]["text"].split())
        if n > 14: hit("hook", 3, f"opening line is {n} words (want <= 14)")
    shots = plan.get("shots", [])
    if len(shots) > 1 and shots[1]["from"] / plan.get("fps", 30) > 2.5: hit("hook", 2, "first cut after 2.5s")

    # Pacing: Shorts length, shot length, words per second.
    if dur > 90: hit("pacing", 4, f"{dur:.0f}s long (want <= 90s)")
    if dur < 15: hit("pacing", 3, f"{dur:.0f}s long (want >= 15s)")
    if shots:
        lens = [(s["to"] - s["from"]) / plan.get("fps", 30) for s in shots]
        if max(lens) > 6: hit("pacing", 2, f"a {max(lens):.1f}s shot drags")
        if sum(lens) / len(lens) > 3.5: hit("pacing", 2, f"average shot {sum(lens)/len(lens):.1f}s (want <= 3.5s)")
    words = sum(len(l["text"].split()) for l in lines)
    if dur and words / dur < 1.8: hit("pacing", 2, f"{words/dur:.1f} words/s, narration too slow")

    # Audio: loudness near -14 LUFS, no clipping, no long dead air.
    e = _ff(["-i", str(video), "-af", "ebur128=peak=true", "-vn"])
    m = re.findall(r"I:\s+(-?[\d.]+) LUFS", e); pk = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", e)
    if m and abs(float(m[-1]) + 14) > 3: hit("audio", 3, f"loudness {m[-1]} LUFS (want about -14)")
    if pk and float(pk[-1]) > -0.1: hit("audio", 3, "clipping")
    sil = re.findall(r"silence_duration: ([\d.]+)", _ff(["-i", str(video), "-af", "silencedetect=n=-45dB:d=1.2", "-vn"]))
    if sil: hit("audio", 2 * min(3, len(sil)), f"{len(sil)} silent gap(s) over 1.2s")
    if story.get("voice", {}).get("FISH_CAST") and not (run_dir / "fish_used").exists():
        hit("audio", 4, "fish.audio voices were requested but not used (fallback voice)")

    # Picture: no black or frozen stretches.
    bl = re.findall(r"black_duration:([\d.]+)", _ff(["-i", str(video), "-vf", "blackdetect=d=0.4:pix_th=0.08", "-an"]))
    if bl: hit("picture", 3, f"{len(bl)} black stretch(es)")
    fr = re.findall(r"freeze_duration: ([\d.]+)", _ff(["-i", str(video), "-vf", "freezedetect=n=0.002:d=1.5", "-an"]))
    if fr: hit("picture", 2 * min(3, len(fr)), f"{len(fr)} frozen stretch(es) over 1.5s")

    # Captions on every spoken line.
    caps = plan.get("captions", [])
    if not caps: hit("captions", 10, "no captions")
    elif words and len(caps) * 3 < words * 0.8: hit("captions", 3, "captions miss part of the narration")

    ok = all(s >= PASS for s in score.values())
    res = {"pass": ok, "score": score, "overall": round(sum(score.values()) / len(score), 1), "problems": probs}
    (run_dir / "judge.json").write_text(json.dumps(res, indent=1))
    log(f"judge: {'PASS' if ok else 'FAIL'} {res['overall']}/10", score, probs)
    return res
