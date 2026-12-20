"""Natural-voice A/B on 5 dream-town lines. Usage: natural_ab.py fish|voxcpm
fish:   Fish Audio drama-3 and s3-pro-free (same voice ids as the dream-town preview), bracket directions.
voxcpm: VoxCPM2 (Apache-2.0) voice design; first line per character is designed, later lines clone it.
Writes out/natural/<variant>_NN_<who>.wav|mp3 and <variant>_full.mp3."""
import json, os, subprocess, sys, urllib.request
from pathlib import Path
SRC = json.loads(Path(__file__).with_name("voicebox_lines.json").read_text())
LINES = [SRC["lines"][i] for i in (0, 4, 5, 8, 11)]
OUT = Path("out/natural"); OUT.mkdir(parents=True, exist_ok=True)
DIRECT = {"excited": "excited, grinning", "amused": "amused, holding back a laugh", "panicked": "panicking, shouting",
          "sad": "quiet, sad, close to tears", "tired": "tired, slow, bitter old man"}
DESIGN = {"max": "A 12-year-old boy, lively and natural, casual storyteller",
          "bruno": "A big middle-aged man, loud booming voice",
          "leo": "A shy 12-year-old boy, soft voice",
          "lucid": "An old man, deep gravelly weary voice, slow"}

def stitch(variant, files):
    lst = OUT / f"{variant}.txt"
    gap = OUT / "gap.wav"
    if not gap.exists():
        subprocess.run(["ffmpeg", "-loglevel", "error", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono", "-t", "0.35", str(gap)], check=True)
    norm = []
    for f in files:
        n = f.with_suffix(".n.wav")
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(f), "-ar", "44100", "-ac", "1", str(n)], check=True)
        norm += [n, gap]
    lst.write_text("".join(f"file '{p.resolve()}'\n" for p in norm))
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lst),
                    "-af", "loudnorm=I=-16", "-b:a", "160k", str(OUT / f"{variant}_full.mp3")], check=True)

def fish(model):
    files = []
    for i, (who, emo, text) in enumerate(LINES):
        body = {"text": f"[{DIRECT.get(emo, emo)}] {text}", "reference_id": SRC["voices"][who], "format": "mp3",
                "prosody": {"speed": SRC["speed"].get(who, 1.0)}}
        req = urllib.request.Request("https://api.fish.audio/v1/tts", data=json.dumps(body).encode(), headers={
            "Authorization": f"Bearer {os.environ['FISH_API_KEY']}", "Content-Type": "application/json", "model": model})
        try:
            with urllib.request.urlopen(req, timeout=180) as r: data = r.read()
        except urllib.error.HTTPError as e:
            print(model, "HTTP", e.code, e.read()[:300]); return
        if data[:1] == b"{": print(model, "error", data[:300]); return
        f = OUT / f"fish_{model}_{i:02d}_{who}.mp3"; f.write_bytes(data); files.append(f); print(model, i, len(data))
    stitch(f"fish_{model}", files)

def voxcpm():
    import time, soundfile as sf
    from voxcpm import VoxCPM
    m = VoxCPM.from_pretrained("openbmb/VoxCPM2", load_denoiser=False, device="cpu", optimize=False)
    sr, refs, files = m.tts_model.sample_rate, {}, []
    for i, (who, emo, text) in enumerate(LINES):
        t = time.time()
        style = f"({DESIGN[who]}, {DIRECT.get(emo, emo)})" if who not in refs else f"({DIRECT.get(emo, emo)})"
        kw = {"reference_wav_path": str(refs[who])} if who in refs else {}
        wav = m.generate(text=style + text, cfg_value=2.0, inference_timesteps=10, **kw)
        f = OUT / f"voxcpm2_{i:02d}_{who}.wav"; sf.write(f, wav, sr); files.append(f)
        refs.setdefault(who, f)
        print("voxcpm2", i, who, f"{len(wav)/sr:.1f}s audio in {time.time()-t:.0f}s", flush=True)
    stitch("voxcpm2", files)

if sys.argv[1] == "fish":
    for model in ("drama-3", "s3-pro-free", "s2.1-pro-free"): fish(model)
else:
    voxcpm()
