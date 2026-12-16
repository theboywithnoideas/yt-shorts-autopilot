"""A/B voice samples through a headless Voicebox server (github.com/jamiepine/voicebox).

Talks to Voicebox's OpenAI-compatible API (POST /v1/audio/speech). Renders the
dream-town script twice: A = Qwen VoiceDesign (a voice designed per character
from a text description), B = Qwen CustomVoice presets. Each line gets a
delivery instruction from its emotion tag. Writes per-line wavs, one stitched
wav per variant, and timings (realtime factor) to out/voicebox/.
"""
import io, json, sys, time, wave
from pathlib import Path
import os, urllib.request

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8000"
LINES = json.loads(Path(__file__).with_name("voicebox_lines.json").read_text())["lines"]
PICK = os.environ.get("VB_LINES")  # e.g. "0,4,5,8,11" for a quick probe
if PICK: LINES = [LINES[int(i)] for i in PICK.split(",")]
SIZE = os.environ.get("VB_SIZE", "1.7")
OUT = Path("out/voicebox"); OUT.mkdir(parents=True, exist_ok=True)

DESIGNS = {
    "max": "A 12-year-old boy, bright and curious, an expressive storyteller with quick comic timing and lots of energy.",
    "bruno": "A big jolly middle-aged baker with a loud booming voice who panics easily.",
    "leo": "A gentle shy 12-year-old boy with a soft, slightly breathy voice.",
    "lucid": "A weary old man with a deep gravelly voice, slow and theatrical, like a tired king.",
}
PRESETS = {"max": "Aiden", "bruno": "Ryan", "leo": "Dylan", "lucid": "Uncle_Fu"}

def call(method, path, body=None):
    req = urllib.request.Request(BASE + path, method=method,
        data=None if body is None else json.dumps(body).encode(),
        headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=1800) as r:
        return r.read()

def instruct(emotion):
    return f"Speak in a {emotion} tone. Very expressive and animated, like a cartoon storyteller, never flat."

models = json.loads(call("GET", "/v1/models"))
ids = [m["id"] for m in models["data"]]
print("models:", ids)
def pick(engine):
    if engine == "qwen_voice_design": return [i for i in ids if "voice-design" in i.replace("_","-")][0] if any("voice-design" in i.replace("_","-") for i in ids) else engine
    big = [i for i in ids if engine.replace("_", "-") in i.replace("_", "-") and SIZE in i]
    return big[0] if big else engine

for who, prompt in DESIGNS.items():
    try:
        call("POST", "/profiles", {"name": f"dt_{who}", "language": "en", "voice_type": "designed",
             "design_prompt": prompt, "default_engine": "qwen_voice_design"})
    except Exception as e:
        print("profile", who, e, getattr(e, "read", lambda: b"")()[:300])

variants = {
    "A_voicedesign": (pick("qwen_voice_design"), lambda w: f"dt_{w}"),
    "B_customvoice": (pick("qwen_custom_voice"), lambda w: f"qwen_custom_voice:{PRESETS[w]}"),
}
report = {}
for name, (model, voice) in variants.items():
    frames, rate, audio_s, wall = [], None, 0.0, 0.0
    for i, (who, emo, text) in enumerate(LINES):
        t = time.time()
        try:
            wav = call("POST", "/v1/audio/speech", {"model": model, "voice": voice(who), "input": text,
                       "instructions": instruct(emo), "response_format": "wav"})
        except Exception as e:
            print(name, i, "FAILED", e, getattr(e, "read", lambda: b"")()[:400]); continue
        dt = time.time() - t
        (OUT / f"{name}_{i:02d}_{who}.wav").write_bytes(wav)
        with wave.open(io.BytesIO(wav)) as w:
            rate = rate or w.getframerate(); params = w.getparams()
            data = w.readframes(w.getnframes()); dur = w.getnframes() / w.getframerate()
        frames.append(data); frames.append(b"\0" * int(rate * 0.35) * params.sampwidth * params.nchannels)
        audio_s += dur; wall += dt
        print(f"{name} {i:02d} {who:6s} {dur:5.1f}s audio in {dt:5.1f}s", flush=True)
    if frames:
        with wave.open(str(OUT / f"{name}_full.wav"), "wb") as w:
            w.setparams(params); w.writeframes(b"".join(frames))
    report[name] = {"model": model, "audio_s": round(audio_s, 1), "wall_s": round(wall, 1),
                    "x_realtime": round(wall / audio_s, 2) if audio_s else None}
(OUT / "report.json").write_text(json.dumps(report, indent=1))
print(json.dumps(report, indent=1))
