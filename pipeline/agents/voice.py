"""Voice agent: narrates each beat with an open-source TTS and records exact line + word timings.

Default engine: Kokoro-82M (Apache-2.0, runs on CPU, no account or API key).
Optional: VOICE_ENGINE=voxcpm uses OpenBMB VoxCPM (the engine inside the 'Freeelevenlabs' desktop app) when a GPU is available.
"""
import os, re
import numpy as np
import soundfile as sf
from ..common import log

SR = 24000
GAP = 0.22  # seconds of silence between lines
LEAD = 0.35  # silence before the first line


def _norm_words(text):
    return [w for w in re.findall(r"[A-Za-z0-9'’\-]+", text)]


def _kokoro(lines, voice, speed):
    from kokoro import KPipeline
    pipe = KPipeline(lang_code=voice[0] if voice[0] in "ab" else "a")
    out = []
    for text in lines:
        chunks, toks, t0 = [], [], 0.0
        for res in pipe(text, voice=voice, speed=speed):
            audio = res.audio.cpu().numpy() if hasattr(res.audio, "cpu") else np.asarray(res.audio)
            for tk in (getattr(res, "tokens", None) or []):
                if getattr(tk, "start_ts", None) is not None and re.search(r"[A-Za-z0-9]", tk.text or ""):
                    toks.append((tk.text, t0 + tk.start_ts, t0 + (tk.end_ts or tk.start_ts + 0.2)))
            chunks.append(audio); t0 += len(audio) / SR
        out.append((np.concatenate(chunks).astype(np.float32), toks))
    return out


def _voxcpm(lines, voice, speed):
    from voxcpm import VoxCPM  # pip install voxcpm (GPU strongly recommended)
    model = VoxCPM.from_pretrained(os.environ.get("VOXCPM_MODEL", "openbmb/VoxCPM2"))
    out = []
    for text in lines:
        wav = model.generate(text=text, cfg_value=2.0, inference_timesteps=10)
        sr = getattr(model, "sample_rate", 16000)
        wav = np.asarray(wav, dtype=np.float32)
        if sr != SR:
            from scipy.signal import resample_poly
            wav = resample_poly(wav, SR, sr).astype(np.float32)
        out.append((wav, []))
    return out


def _test(lines, voice, speed):
    """Offline stand-in (no model download): syllable-shaped babble at 3.7 words/s so timing and mixing can be tested."""
    out, rng = [], np.random.default_rng(1)
    for text in lines:
        n = len(_norm_words(text)); d = n / 3.7; t = np.arange(int(d * SR)) / SR
        f0 = 120 + 15 * np.sin(2 * np.pi * 0.7 * t)
        syl = (0.5 + 0.5 * np.sin(2 * np.pi * 4.5 * t)) ** 2
        a = sum(np.sin(2 * np.pi * f0 * k * t) / k for k in range(1, 6)) * syl * 0.3
        out.append((a.astype(np.float32), []))
    return out


def _trim(a, thr=0.008):
    idx = np.where(np.abs(a) > thr)[0]
    if len(idx) == 0:
        return a, 0.0
    s, e = max(0, idx[0] - int(0.03 * SR)), min(len(a), idx[-1] + int(0.06 * SR))
    return a[s:e], s / SR


def run(beats, out_dir):
    engine = os.environ.get("VOICE_ENGINE", "kokoro")
    voice = os.environ.get("VOICE", "am_michael")
    speed = float(os.environ.get("VOICE_SPEED", "1.08"))
    lines = [b["text"] for b in beats]
    log(f"voice: {engine} ({voice}) for {len(lines)} lines")
    clips = {"voxcpm": _voxcpm, "test": _test}.get(engine, _kokoro)(lines, voice, speed)
    pieces, timings, t = [np.zeros(int(LEAD * SR), np.float32)], [], LEAD
    for (audio, toks), text in zip(clips, lines):
        audio, cut = _trim(audio)
        dur = len(audio) / SR
        words = _norm_words(text)
        wt = []
        if toks and len(toks) >= len(words) * 0.6:
            for w, s, e in toks:
                wt.append({"w": w, "s": round(t + max(0, s - cut), 3), "e": round(t + max(0, e - cut), 3)})
        else:  # proportional fallback by character length
            total = sum(len(w) + 1 for w in words) or 1; acc = 0
            for w in words:
                s = t + dur * acc / total; acc += len(w) + 1
                wt.append({"w": w, "s": round(s, 3), "e": round(t + dur * acc / total, 3)})
        timings.append({"text": text, "start": round(t, 3), "end": round(t + dur, 3), "words": wt})
        pieces += [audio, np.zeros(int(GAP * SR), np.float32)]
        t += dur + GAP
    pieces.append(np.zeros(int(0.9 * SR), np.float32))  # tail for the final button
    wav = np.concatenate(pieces)
    peak = np.max(np.abs(wav)) or 1
    wav = wav / peak * 0.89
    sf.write(out_dir / "voice.wav", wav, SR)
    return {"sr": SR, "duration": len(wav) / SR, "lines": timings}
