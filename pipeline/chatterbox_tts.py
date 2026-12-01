"""Runs inside the Chatterbox venv: python -m pipeline.chatterbox_tts job.json -> <out>/<i>.wav (one per line).
job: {"lines": [...], "refs": [path or "" per line], "out": dir, "model": "turbo"|"full", "exaggeration": 0.6, "cfg": 0.4}"""
import json, os, sys, pathlib
import torch, torchaudio, perth

if getattr(perth, "PerthImplicitWatermarker", None) is None:  # native watermarker missing on CPU runners
    class _NoMark:
        def apply_watermark(self, wav, sample_rate=None, **k): return wav
    perth.PerthImplicitWatermarker = getattr(perth, "DummyWatermarker", None) or _NoMark

job = json.loads(pathlib.Path(sys.argv[1]).read_text())
torch.set_num_threads(os.cpu_count())
if job.get("model") == "full":
    from chatterbox.tts import ChatterboxTTS as M
    kw = {"exaggeration": float(job.get("exaggeration", 0.6)), "cfg_weight": float(job.get("cfg", 0.4))}
else:
    from chatterbox.tts_turbo import ChatterboxTurboTTS as M
    kw = {}
m = M.from_pretrained(device="cpu")
refs = job.get("refs") or [job.get("ref", "")] * len(job["lines"])
for i, (text, ref) in enumerate(zip(job["lines"], refs)):
    extra = {"audio_prompt_path": ref} if ref else {}
    torchaudio.save(str(pathlib.Path(job["out"]) / f"{i}.wav"), m.generate(text, **extra, **kw), m.sr)
