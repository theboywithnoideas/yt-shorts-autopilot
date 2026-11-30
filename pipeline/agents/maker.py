"""Maker agent: turns story + voice timings into a frame-accurate shot plan, renders the 3D cartoon, mixes sound, muxes."""
import os, re, subprocess, random
from ..common import VIDEO_DIR, FPS, save_json, log
from ..audio import sound

W, H = int(os.environ.get("VIDEO_W", 1080)), int(os.environ.get("VIDEO_H", 1920))


def _clean(w):
    return re.sub(r"[^a-z0-9']", "", w.lower().replace("’", "'"))


def word_frame(line, word, default_frac=0.5):
    target = _clean(word.split()[0]) if word else ""
    for wt in line["words"]:
        if target and (_clean(wt["w"]) == target or _clean(wt["w"]).startswith(target)):
            return max(0, round(wt["s"] * FPS) - 2)  # reactions land 0-3 frames before the word
    return round((line["start"] + (line["end"] - line["start"]) * default_frac) * FPS)


def build_plan(story, voice):
    lines, total = voice["lines"], round(voice["duration"] * FPS)
    shots = []
    for i, (b, ln) in enumerate(zip(story["beats"], lines)):
        start = 0 if i == 0 else round(ln["start"] * FPS) - 3  # cut just before the line
        end = total if i == len(lines) - 1 else round(lines[i + 1]["start"] * FPS) - 3
        cam = dict(b["camera"])
        cam["glide"] = bool(cam.get("glide")) and i > 0
        actors = []
        for a in b["actors"]:
            x = {k: a[k] for k in ("id", "x", "z", "action", "face", "facing")}
            if a.get("face2"):
                x["face2"] = a["face2"]; x["faceAt"] = word_frame(ln, a.get("face2_on_word") or "", 0.5)
            actors.append(x)
        shot = {"from": start, "to": max(start + 6, end), "camera": cam, "actors": actors, "crowd": int(b.get("crowd") or 0)}
        if b.get("setting"): shot["setting"] = b["setting"]
        if b.get("light"): shot["light"] = b["light"]
        if b.get("prop_state"):
            shot["prop"] = {"state": b["prop_state"]["state"], "at": word_frame(ln, b["prop_state"]["on_word"], 0.3)}
        shot["fx"] = [{"kind": f["kind"], "at": word_frame(ln, f["on_word"], 0.4), "target": f.get("target") or ""} for f in b.get("fx", [])]
        if i == 0 and not any(f["kind"] == "flash" for f in shot["fx"]):
            shot["fx"].append({"kind": "flash", "at": max(0, end - 6)})
        shots.append(shot)
    for c in story["cast"]:
        c.setdefault("hatColor", "#3b3346")
    return {"seed": random.randint(1, 10_000), "fps": FPS, "durationInFrames": total, "width": W, "height": H,
            "setting": story["setting"], "light": story["light"], "cast": story["cast"],
            "prop": story["prop"], "shots": shots}


def render(props_path, out_mp4):
    env = dict(os.environ)
    cmd = ["npx", "remotion", "render", "src/index.ts", "Short", str(out_mp4), f"--props={props_path}",
           "--gl=swangle", "--codec=h264", "--crf=17", "--log=info", f"--concurrency={os.environ.get('RENDER_CONCURRENCY', '100%')}"]
    if os.environ.get("CHROME_BIN"):
        cmd.append(f"--browser-executable={os.environ['CHROME_BIN']}")
    log("maker: rendering", " ".join(cmd[2:5]))
    subprocess.run(cmd, cwd=VIDEO_DIR, check=True, env=env)


def mux(video, audio, out):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(video), "-i", str(audio),
                    "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-af", "loudnorm=I=-14:TP=-1.0:LRA=11", "-ar", "48000", "-c:a", "aac", "-b:a", "192k",
                    "-shortest", "-movflags", "+faststart", str(out)], check=True)


def run(story, voice, run_dir):
    plan = build_plan(story, voice)
    save_json(run_dir / "plan.json", plan)
    save_json(run_dir / "props.json", {"plan": plan})
    log("maker: sound design")
    sound.make(plan, voice, run_dir)
    render(run_dir / "props.json", run_dir / "picture.mp4")
    mux(run_dir / "picture.mp4", run_dir / "mix.wav", run_dir / "final.mp4")
    return run_dir / "final.mp4"
