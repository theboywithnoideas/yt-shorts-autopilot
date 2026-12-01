"""Voice sample: one short scene with the narrator and two characters, plus narrator alternatives. Writes samples/*.wav."""
import os, pathlib, numpy as np, soundfile as sf
from .agents import voice

OUT = pathlib.Path("samples"); OUT.mkdir(exist_ok=True)
cast = [{"id": "mayor", "voice": "bm_george"}, {"id": "kid", "voice": "af_nova", "dress": True}]
beats = [
    {"speaker": "narrator", "text": "In this town, every single person is born with a clock on their wrist... and it's counting DOWN!"},
    {"speaker": "mayor", "text": "Nothing to worry about, folks! Totally normal!"},
    {"speaker": "narrator", "text": "Spoiler: it was not totally normal."},
    {"speaker": "kid", "text": "Wait... why does mine say three seconds?!"},
    {"speaker": "narrator", "text": "And that is when things got really, REALLY weird."},
]
if os.environ.get("PUTER_AUTH_TOKEN"):
    voice.run.__globals__["os"].environ["VOICE_ENGINE"] = "puter"
    voice.run(beats, OUT, cast); os.replace(OUT / "voice.wav", OUT / "scene_elevenlabs.wav")
    os.environ["VOICE_ENGINE"] = "kokoro"
r = voice.run(beats, OUT, cast); os.replace(OUT / "voice.wav", OUT / "scene.wav")
for v in ["am_puck", "am_fenrir", "af_heart", "bm_fable"]:
    voice.NARRATOR = v
    voice.run([{"text": "Did you know a whole bridge once fell down because people marched across it... in step? Yeah. Really!"}], OUT)
    os.replace(OUT / "voice.wav", OUT / f"narrator_{v}.wav")
print("done", r["duration"])
