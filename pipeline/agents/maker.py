import pathlib
import json
"""Maker agent: turns story + voice timings into a frame-accurate shot plan, renders the 3D cartoon, mixes sound, muxes."""
import os, re, subprocess, random
from .. import charactergen
from ..common import VIDEO_DIR, FPS, save_json, log
from ..audio import sound

# Render size (GitHub's 2-core runner has no GPU): render 720x1280, upscale to 1080x1920 when muxing.
W, H = int(os.environ.get("VIDEO_W", 1080)), int(os.environ.get("VIDEO_H", 1920))  # native 1080p: crisp ink lines
OUT_W, OUT_H = 1080, 1920


def _clean(w):
    return re.sub(r"[^a-z0-9']", "", w.lower().replace("’", "'"))


def word_frame(line, word, default_frac=0.5):
    target = _clean(word.split()[0]) if word else ""
    for wt in line["words"]:
        if target and (_clean(wt["w"]) == target or _clean(wt["w"]).startswith(target)):
            return max(0, round(wt["s"] * FPS) - 2)  # reactions land 0-3 frames before the word
    return round((line["start"] + (line["end"] - line["start"]) * default_frac) * FPS)


def build_captions(story, voice, max_words=3):
    caps = []
    for b, ln in zip(story["beats"], voice["lines"]):
        hot = {_clean(f["on_word"]) for f in b.get("fx", [])} | ({_clean(b["prop_state"]["on_word"])} if b.get("prop_state") else set())
        words = ln["words"]; chunk = []
        for i, w in enumerate(words):
            chunk.append(w)
            punct = re.search(r"[.,!?;:]$", w["w"]) is not None
            if len(chunk) >= max_words or punct or i == len(words) - 1:
                text = " ".join(x["w"] for x in chunk).strip(" ,;:").upper()
                caps.append({"t": text, "from": round(chunk[0]["s"] * FPS), "to": None,
                             "hot": any(_clean(x["w"]) in hot or re.search(r"\d", x["w"]) for x in chunk)})
                chunk = []
        if caps: caps[-1]["end"] = round(ln["end"] * FPS) + 4
    for i, c in enumerate(caps):
        nxt = caps[i + 1]["from"] if i + 1 < len(caps) else c.get("end", c["from"] + 20)
        c["to"] = min(nxt, c.pop("end", nxt)) if "end" in c else nxt
        c["to"] = max(c["to"], c["from"] + 6)
    return caps


TIGHTER = {"top": "aerial", "wide": "medium", "aerial": "medium", "medium": "close", "low": "medium", "close": "medium", "insert": "medium", "ots": "close"}
MAX_SHOT = float(os.environ.get("MAX_SHOT_S", "2.4"))


def split_long(shots, lines, max_shot=MAX_SHOT):
    """Reference pacing: the camera is almost never still and rarely hard-cuts. A shot longer than MAX_SHOT seconds
    gets a second, tighter framing that the camera glides into (ease in-out) halfway through."""
    out = []
    for sh in shots:
        n = sh["to"] - sh["from"]
        if n <= max_shot * FPS or sh.get("_no_split"):
            out.append(sh); continue
        mid = sh["from"] + n // 2
        a, b = dict(sh), dict(sh)
        a["to"], b["from"] = mid, mid
        cam = dict(sh["camera"]); cam["type"] = TIGHTER.get(cam["type"], "medium")
        cam["side"] = -(cam.get("side") or 0.35) * 0.6; cam["glide"] = True; cam["roll"] = 0  # continuous move, not a cut
        b["camera"] = cam
        a["fx"] = [x for x in sh["fx"] if x["at"] < mid]; b["fx"] = [x for x in sh["fx"] if x["at"] >= mid]
        if sh.get("prop"):
            (a if sh["prop"]["at"] < mid else b)["prop"] = sh["prop"]
            (b if sh["prop"]["at"] < mid else a).pop("prop", None)
        out += [a, b]
    return out


# Recurring "In this town" hero: messy orange hair, red/white striped shirt, black trousers.
MAIN_CHARACTER = {"skin": "#f2d7b6", "shirt": "#e23b3b", "shirt2": "#f4f4f4", "outfit": "stripes", "pants": "#151515",
                  "hair": "#ff8a1f", "hairStyle": "messy", "hat": "none", "dress": False, "beard": False, "glasses": False}


ROSTER = json.loads((pathlib.Path(__file__).resolve().parent.parent / "characters.json").read_text())


def cast_from_roster(story, shots, rng, hero=True):
    """Town videos: the most on-screen cast member becomes Max (the recurring hero); the others take looks from the
    roster (gender kept); non-human members (very dark 'shadow' skins) keep their own look. Returns crowd extras."""
    seen = {}
    for sh in shots:
        for a in sh["actors"]:
            seen[a["id"]] = seen.get(a["id"], 0) + sh["to"] - sh["from"]
    cast = story["cast"]
    hero = max(cast, key=lambda c: seen.get(c["id"], 0)) if hero else None
    pool = [r for r in ROSTER if not r.get("hero")]
    rng.shuffle(pool)
    look = ("skin", "shirt", "shirt2", "outfit", "sleeves", "pants", "hair", "hairStyle", "shoes", "acc", "accColor",
            "glasses", "beard", "hat", "hatColor")
    for c in cast:
        if c is not hero and int(c.get("skin", "#fff")[1:3], 16) < 0x40:
            continue  # shadow / monster characters stay as written
        female = bool(c.get("dress")) or str(c.get("voice", ""))[1:2] == "f"
        used = {x.get("name") for x in cast}
        if c is hero:
            src = ROSTER[0]
        elif hero is not None and rng.random() < 0.65:  # town: mostly regulars from the roster, sometimes newcomers
            src = next((r for r in pool if r["female"] == female), pool[0]); pool.remove(src)
        else:
            src = charactergen.generate(rng, female, used)
        for k in look:
            c.pop(k, None)
            if k in src: c[k] = src[k]
        c["dress"] = False; c["name"] = src["name"]
    if hero is None:  # non-town block video: a crowd of brand-new faces
        return [dict(charactergen.generate(rng, i % 2 == 1), id="x%d" % i) for i in range(21)]
    crowd = pool[:14] + [charactergen.generate(rng, i % 2 == 1) for i in range(7)]
    return [dict(r, id="x%d" % i) for i, r in enumerate(crowd)]


def _army(a, beat_shots):
    """Story armies use beat indexes (4.5 = halfway through beat 4); convert them to frames."""
    def fr(b):
        i = min(int(b), len(beat_shots) - 1); sh = beat_shots[i]
        return round(sh["from"] + (b - int(b)) * (sh["to"] - sh["from"])) if b < len(beat_shots) else beat_shots[-1]["to"]
    out = dict(a)
    for k in ("path", "losses"):
        if k in a: out[k] = [[fr(b), v] for b, v in a[k]]
    for k in ("fire", "testudo"):
        if k in a: out[k] = [[fr(x), fr(y)] for x, y in a[k]]
    return out


def build_plan(story, voice):
    lines, total = voice["lines"], round(voice["duration"] * FPS)
    shots = []
    for i, (b, ln) in enumerate(zip(story["beats"], lines)):
        start = 0 if i == 0 else round(ln["start"] * FPS) - 3  # cut just before the line
        end = total if i == len(lines) - 1 else round(lines[i + 1]["start"] * FPS) - 3
        cam = dict(b["camera"])
        prevb = story["beats"][i - 1] if i else None
        same_place = prevb is not None and (b.get("setting") or story["setting"]) == (prevb.get("setting") or story["setting"]) \
            and (b.get("light") or story["light"]) == (prevb.get("light") or story["light"])
        # glide between beats that stay on the same subject in the same place, hard cut otherwise
        cam["glide"] = i > 0 and (bool(cam.get("glide")) or (same_place and cam.get("target") == prevb["camera"].get("target")))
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
    beat_shots = list(shots)
    shots = split_long(shots, lines, float(story.get("max_shot") or MAX_SHOT))
    town = story.get("look") == "blocky" or story["beats"][0]["text"].lower().startswith("in this town")
    custom = story.get("look") == "blocky-custom"  # block characters exactly as written (uniforms etc.), no roster
    vrng = random.Random(story.get("queue_topic") or story["beats"][0]["text"])
    # other videos: usually the cartoon style, sometimes block characters (BLOCKY_SHARE, default 30%)
    blocky = town or custom or vrng.random() < float(os.environ.get("BLOCKY_SHARE", "0.3"))
    for c in story["cast"]:
        c.setdefault("hatColor", "#3b3346")
        if blocky:
            c["style"] = "blocky"
    if town:  # busy town: background townsfolk in wider shots
        for sh in shots:
            if sh["camera"]["type"] in ("wide", "aerial"): sh["crowd"] = max(sh.get("crowd", 0), 12)
            elif sh["camera"]["type"] in ("medium", "low"): sh["crowd"] = max(sh.get("crowd", 0), 7)
    extras = []
    if blocky and story["cast"] and not custom:
        extras = cast_from_roster(story, shots, vrng, hero=town)
    return {"seed": random.randint(1, 10_000), "fps": FPS, "durationInFrames": total, "width": W, "height": H,
            "setting": story["setting"], "light": story["light"], "cast": story["cast"],
            "prop": story["prop"], "shots": shots, "extras": extras, "town": town,
            "armies": [_army(a, beat_shots) for a in story.get("armies", [])],
            "captions": build_captions(story, voice) if os.environ.get("CAPTIONS", "1") != "0" else []}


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
                    "-map", "0:v:0", "-map", "1:a:0", "-vf", f"scale={OUT_W}:{OUT_H}:flags=lanczos", "-c:v", "libx264", "-crf", "20", "-preset", "medium", "-pix_fmt", "yuv420p", "-af", "loudnorm=I=-14:TP=-1.0:LRA=11", "-ar", "48000", "-c:a", "aac", "-b:a", "192k",
                    "-shortest", "-movflags", "+faststart", str(out)], check=True)


def talk_track(story, voice, run_dir, fps):
    """Lip-sync data: who is speaking when, and voice loudness per frame (drives mouth flaps + talking gestures)."""
    import numpy as np, soundfile as sf
    wav_p = pathlib.Path(run_dir) / "voice.wav"
    segs = []
    for b, ln in zip(story["beats"], voice.get("lines", [])):
        if b.get("speaker") and b["speaker"] != "narrator":
            segs.append([b["speaker"], round(ln["start"] * fps), round(ln["end"] * fps)])
    if not segs or not wav_p.exists(): return segs, []
    a, sr = sf.read(str(wav_p), dtype="float32")
    if a.ndim > 1: a = a.mean(1)
    hop = sr // fps; n = len(a) // hop
    rms = np.sqrt((a[: n * hop].reshape(n, hop) ** 2).mean(1)); rms = rms / (np.percentile(rms, 95) or 1)
    return segs, [round(float(min(1, x)), 2) for x in rms]


def attach_backdrops(plan):
    """Painted AI horizons from assets/backdrops for every setting/light the video uses (BACKDROPS=0 turns off)."""
    if os.environ.get("BACKDROPS", "0") != "1": return {}  # experimental until the painted set is reviewed
    import shutil
    from PIL import Image
    src = pathlib.Path(VIDEO_DIR).parent / "assets" / "backdrops"; dst = pathlib.Path(VIDEO_DIR) / "public" / "backdrops"
    keys = {f"{sh.get('setting') or plan['setting']}_{sh.get('light') or plan['light']}" for sh in plan["shots"]}
    out = {}
    for k in sorted(keys):
        f = src / f"{k}.jpg"
        if not f.exists(): continue
        dst.mkdir(parents=True, exist_ok=True); shutil.copy(f, dst / f.name)
        im = Image.open(f).convert("RGB"); w, h = im.size
        r, g, b = im.crop((0, int(h * 0.92), w, h)).resize((1, 1), Image.BOX).getpixel((0, 0))
        tr, tg, tb = im.crop((0, 0, w, max(1, int(h * 0.04)))).resize((1, 1), Image.BOX).getpixel((0, 0))
        out[k] = {"file": f"backdrops/{f.name}", "fog": f"#{r:02x}{g:02x}{b:02x}", "sky": f"#{tr:02x}{tg:02x}{tb:02x}"}
    if out: log("maker: painted backdrops", list(out))
    return out


def run(story, voice, run_dir):
    plan = build_plan(story, voice)
    plan["backdrops"] = attach_backdrops(plan)
    try:
        plan["talk"], plan["amp"] = talk_track(story, voice, run_dir, plan["fps"])
    except Exception as e:
        log("maker: lip-sync skipped:", e)
    save_json(run_dir / "plan.json", plan)
    save_json(run_dir / "props.json", {"plan": plan})
    log("maker: sound design")
    sound.make(plan, voice, run_dir)
    render(run_dir / "props.json", run_dir / "picture.mp4")
    mux(run_dir / "picture.mp4", run_dir / "mix.wav", run_dir / "final.mp4")
    return run_dir / "final.mp4"
