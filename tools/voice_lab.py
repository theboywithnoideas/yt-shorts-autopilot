"""Voice lab: compares free voices on the same lines and times them on a GitHub CPU runner. Writes samples/*.wav."""
import os, sys, time, pathlib, numpy as np, soundfile as sf
OUT = pathlib.Path("samples"); OUT.mkdir(exist_ok=True)
LINES = [
    "In this town, everyone is born with a clock on their wrist... and it's counting DOWN!",
    "Spoiler: it was not totally normal.",
    "And that is when things got really, REALLY weird.",
]
CHAR = "Wait... why does mine say three seconds?!"
which = sys.argv[1]
t0 = time.time()
if which == "kokoro":
    from kokoro import KPipeline
    p = KPipeline(lang_code="a")
    for v, sp in [("af_heart", 1.0), ("am_fenrir", 1.05)]:
        audio = np.concatenate([np.concatenate([r.audio.numpy() for r in p(t, voice=v, speed=sp)]) for t in LINES])
        sf.write(OUT / f"kokoro_{v}.wav", audio, 24000)
    ref = np.concatenate([np.concatenate([r.audio.numpy() for r in p(t, voice="af_nova", speed=1.0)]) for t in LINES])
    sf.write(OUT / "ref_af_nova.wav", ref, 24000)
else:
    import torch, torchaudio, perth
    if getattr(perth, "PerthImplicitWatermarker", None) is None:  # optional native watermarker missing on CPU runners
        class _NoMark:
            def apply_watermark(self, wav, sample_rate=None, **k): return wav
        perth.PerthImplicitWatermarker = getattr(perth, "DummyWatermarker", None) or _NoMark
    torch.set_num_threads(os.cpu_count())
    if which == "turbo":
        from chatterbox.tts_turbo import ChatterboxTurboTTS as M
    else:
        from chatterbox.tts import ChatterboxTTS as M
    m = M.from_pretrained(device="cpu")
    print("load", round(time.time() - t0, 1)); t1 = time.time()
    kw = {} if which == "turbo" else {"exaggeration": 0.7, "cfg_weight": 0.4}
    wavs = [m.generate(t, **kw) for t in LINES]
    torchaudio.save(str(OUT / f"{which}_narrator.wav"), torch.cat(wavs, dim=1), m.sr)
    gen = time.time() - t1; dur = sum(w.shape[1] for w in wavs) / m.sr
    print(f"{which}: {dur:.1f}s audio in {gen:.1f}s (x{gen/dur:.2f} realtime)")
    ref = pathlib.Path("samples/ref_af_nova.wav")
    if ref.exists():
        w = m.generate(CHAR, audio_prompt_path=str(ref), **kw)
        torchaudio.save(str(OUT / f"{which}_character_from_kokoro_ref.wav"), w, m.sr)
print(which, "total", round(time.time() - t0, 1))
