"""Runs inside the Chatterbox venv: python -m pipeline.chatterbox_tts job.json -> <out>/<i>.wav (one per line)."""
import json, os, sys, pathlib
import torch, torchaudio, perth

if getattr(perth, "PerthImplicitWatermarker", None) is None:  # native watermarker missing on CPU runners
    class _NoMark:
        def apply_watermark(self, wav, sample_rate=None, **k): return wav
    perth.PerthImplicitWatermarker = getattr(perth, "DummyWatermarker", None) or _NoMark

job = json.loads(pathlib.Path(sys.argv[1]).read_text())
torch.set_num_threads(os.cpu_count())
from chatterbox.tts_turbo import ChatterboxTurboTTS
m = ChatterboxTurboTTS.from_pretrained(device="cpu")
kw = {"audio_prompt_path": job["ref"]} if job.get("ref") else {}
for i, text in enumerate(job["lines"]):
    torchaudio.save(str(pathlib.Path(job["out"]) / f"{i}.wav"), m.generate(text, **kw), m.sr)
