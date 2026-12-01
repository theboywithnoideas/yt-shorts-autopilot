"""Voice agent: narrates each beat with an open-source TTS and records exact line + word timings.

Default engine: Kokoro-82M (Apache-2.0, runs on CPU, no account or API key).
Optional: VOICE_ENGINE=voxcpm uses OpenBMB VoxCPM (the engine inside the 'Freeelevenlabs' desktop app) when a GPU is available.
"""
import os, pathlib, re
import numpy as np
import soundfile as sf
from ..common import log

SR = 24000
GAP = 0.22  # seconds of silence between lines
LEAD = 0.35  # silence before the first line


def _norm_words(text):
    return [w for w in re.findall(r"[A-Za-z0-9'’\-]+", text)]


_PIPES = {}


def _kpipe(lang):
    from kokoro import KPipeline
    if lang not in _PIPES:
        base = next(iter(_PIPES.values()), None)
        _PIPES[lang] = KPipeline(lang_code=lang, model=base.model if base else True)
    return _PIPES[lang]


def _kokoro(lines, voices, speeds):
    out = []
    for text, voice, speed in zip(lines, voices, speeds):
        pipe = _kpipe(voice[0] if voice[0] in "ab" else "a")
        chunks, toks, t0 = [], [], 0.0
        for res in pipe(text, voice=voice, speed=speed):
            audio = res.audio.cpu().numpy() if hasattr(res.audio, "cpu") else np.asarray(res.audio)
            for tk in (getattr(res, "tokens", None) or []):
                if getattr(tk, "start_ts", None) is not None and re.search(r"[A-Za-z0-9]", tk.text or ""):
                    toks.append((tk.text, t0 + tk.start_ts, t0 + (tk.end_ts or tk.start_ts + 0.2)))
            chunks.append(audio); t0 += len(audio) / SR
        out.append((np.concatenate(chunks).astype(np.float32), toks))
    return out


# ElevenLabs voices through Puter (https://docs.puter.com). Billed to the Puter account behind PUTER_AUTH_TOKEN.
EL_NARRATOR = os.environ.get("EL_VOICE", "nPczCjzI2devNBz1zQrb")  # Brian (ElevenLabs premade)
EL_MALE = ["pNInz6obpgDQGcFmaJgB", "ErXwobaYiN019PkySvjV", "TxGEqnHWrfWFTfGW9XjX", "VR6AewLTigWG4xSOukaG", "yoZ06aMxZJJ28mfd3POQ"]
EL_FEMALE = ["EXAVITQu4vr4xnAE8H7Q", "MF3mGyEYCl7XYWbV9V6O", "AZnzlk1XvdvUeBnXmlld"]


def _el_voice(kokoro_voice, table):
    if kokoro_voice == NARRATOR:
        return EL_NARRATOR
    if kokoro_voice not in table:
        pool = EL_FEMALE if kokoro_voice[1] == "f" else EL_MALE
        used = set(table.values())
        table[kokoro_voice] = next((v for v in pool if v not in used), pool[len(table) % len(pool)])
    return table[kokoro_voice]


def _puter(lines, voices, speeds):
    import json, subprocess, tempfile, urllib.request
    token = os.environ["PUTER_AUTH_TOKEN"]
    table, out = {}, []
    for text, v in zip(lines, voices):
        body = {"interface": "puter-tts", "driver": "ai-tts", "method": "synthesize", "auth_token": token,
                "test_mode": os.environ.get("PUTER_TEST") == "1",
                "args": {"text": text, "provider": "elevenlabs", "voice": _el_voice(v, table),
                         "model": os.environ.get("EL_MODEL", "eleven_multilingual_v2")}}
        req = urllib.request.Request("https://api.puter.com/drivers/call", data=json.dumps(body).encode(),
                                     headers={"Content-Type": "text/plain;actually=json"})
        with urllib.request.urlopen(req, timeout=120) as r:
            data, ctype = r.read(), r.headers.get("Content-Type", "")
        if "json" in ctype or data[:1] == b"{":
            raise RuntimeError(f"puter tts error: {data[:300]!r}")
        out.append((_decode(data), []))
    log(f"voice: puter/elevenlabs voices {table} narrator {EL_NARRATOR}")
    return out


def _decode(data):
    import subprocess, tempfile
    with tempfile.NamedTemporaryFile(suffix=".audio") as f:
        f.write(data); f.flush()
        pcm = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", f.name, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                             check=True, capture_output=True).stdout
    return np.frombuffer(pcm, dtype=np.float32).copy()


# fish.audio (pay-as-you-go API, https://fish.audio). Used for the narrator of "In this town" videos.
FISH_TOWN_VOICE = os.environ.get("FISH_TOWN_VOICE", "5355e61fa47849b4bac5a3417837eb58")


# Fish Official voices (licensed by fish.audio for use in generated content).
FISH_ADRIAN, FISH_ETHAN, FISH_CALEB = "bf322df2096a46f18c579d0baa36f41d", "536d3a5e000945adb7038665781a4aca", "274434b3256f4e4cb35f8fc9fd54c1b8"


def _fish_cast(who, cast, town):
    """Speaker id -> fish voice id. Narrator: Adrian (town keeps its own voice); male characters: Ethan, then Caleb.
    A story can set FISH_CAST='{"narrator": id, "<cast id>": id}'. FISH_VOICES=0 turns this off."""
    import json
    if not os.environ.get("FISH_API_KEY") or os.environ.get("FISH_VOICES") == "0":
        return {}
    if os.environ.get("FISH_CAST"):
        return json.loads(os.environ["FISH_CAST"])
    out = {} if town else {"narrator": FISH_ADRIAN}  # town narrator already uses fish above
    pool = [FISH_ETHAN, FISH_CALEB]
    for c in cast:
        if not c.get("dress") and pool and c["id"] in who:
            out[c["id"]] = pool.pop(0)
    return out


def _fish(text, ref=None):
    import json, urllib.request
    req = urllib.request.Request("https://api.fish.audio/v1/tts",
                                 data=json.dumps({"text": text, "reference_id": ref or FISH_TOWN_VOICE, "format": "mp3",
                                                  "latency": "normal"}).encode(),
                                 headers={"Authorization": f"Bearer {os.environ['FISH_API_KEY']}",
                                          "Content-Type": "application/json",
                                          "model": os.environ.get("FISH_MODEL", "s2.1-pro-free")})
    with urllib.request.urlopen(req, timeout=180) as r:
        data = r.read()
    if data[:1] == b"{":
        raise RuntimeError(f"fish tts error: {data[:300]!r}")
    return _decode(data)


def _chatterbox(lines, refs=None):
    """Chatterbox (MIT, CPU) in its own venv (CHATTERBOX_PY), because it pins an older torch.
    CHATTERBOX_MODEL=full gives more expressive, dramatic delivery (slower); refs clone a voice per line."""
    import json, subprocess, tempfile
    with tempfile.TemporaryDirectory() as d:
        job = pathlib.Path(d) / "job.json"
        job.write_text(json.dumps({"lines": lines, "out": d, "refs": refs or [os.environ.get("CHATTERBOX_REF", "")] * len(lines),
                                   "model": os.environ.get("CHATTERBOX_MODEL", "turbo"),
                                   "exaggeration": os.environ.get("CHATTERBOX_EXAGGERATION", "0.6"),
                                   "cfg": os.environ.get("CHATTERBOX_CFG", "0.4")}))
        subprocess.run([os.environ.get("CHATTERBOX_PY", "python"), "-m", "pipeline.chatterbox_tts", str(job)], check=True)
        return [_tempo(_decode(pathlib.Path(d, f"{i}.wav").read_bytes()), float(os.environ.get("NARR_TEMPO", "1.08")))
                for i in range(len(lines))]


def _tempo(a, k):
    """Speed up speech without changing pitch (ffmpeg atempo)."""
    if abs(k - 1) < 0.01: return a
    import subprocess
    out = subprocess.run(["ffmpeg", "-loglevel", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-filter:a", f"atempo={k}",
                          "-f", "f32le", "-ar", str(SR), "-ac", "1", "-"], input=a.astype(np.float32).tobytes(), check=True, capture_output=True).stdout
    return np.frombuffer(out, dtype=np.float32).copy()


def _char_refs(voices, out_dir):
    """A ~8 s Kokoro clip per character voice, used as the Chatterbox voice prompt so each character keeps their own voice."""
    text = "Alright, listen up. I have done this a hundred times, and trust me, today is going to be very different."
    refs = {}
    for v in set(voices):
        if v == NARRATOR: continue
        (audio, _), = _kokoro([text], [v], [1.0])
        p = pathlib.Path(out_dir) / f"ref_{v}.wav"; sf.write(p, audio, SR); refs[v] = str(p)
    return refs

def _voxcpm(lines, voices, speeds):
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


def _test(lines, voices, speeds):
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


NARRATOR = os.environ.get("VOICE", "am_puck")          # the one narrator voice used in every video
NARRATOR_SPEED = float(os.environ.get("VOICE_SPEED", "1.15"))
CHAR_SPEED = 1.1
POOL_M = ["am_adam", "am_eric", "bm_george", "am_onyx", "bm_lewis", "am_liam"]
POOL_F = ["af_bella", "bf_emma", "af_nicole", "af_sky", "bf_isabella", "af_nova"]


def cast_voices(cast):
    """Each cast member gets their own voice (never the narrator's, never shared)."""
    used, out = {NARRATOR}, {}
    for c in cast:
        v = c.get("voice")
        if not v or v in used:
            pool = POOL_F if c.get("dress") else POOL_M
            v = next((x for x in pool + POOL_M + POOL_F if x not in used), "am_michael")
        used.add(v); out[c["id"]] = v
    return out


def run(beats, out_dir, cast=(), town=False):
    engine = os.environ.get("VOICE_ENGINE") or "auto"
    if engine == "auto":
        engine = "puter" if os.environ.get("PUTER_AUTH_TOKEN") else "kokoro"
    cv = cast_voices(cast)
    lines = [b["text"] for b in beats]
    who = [b.get("speaker") or "narrator" for b in beats]
    voices = [cv.get(w, NARRATOR) for w in who]
    speeds = [NARRATOR_SPEED if v == NARRATOR else CHAR_SPEED for v in voices]
    log(f"voice: {engine}, narrator {NARRATOR}, cast {cv}, {len(lines)} lines")
    try:
        clips = {"voxcpm": _voxcpm, "test": _test, "puter": _puter}.get(engine, _kokoro)(lines, voices, speeds)
    except Exception as e:
        if engine != "puter": raise
        log("voice: puter failed, using the free voice instead:", e)
        clips = _kokoro(lines, voices, speeds)
    # Narrator upgrades: fish.audio voice for "In this town" videos, else Chatterbox when NARRATOR_ENGINE=chatterbox.
    narr = [i for i, v in enumerate(voices) if v == NARRATOR]
    alt = "fish" if town and os.environ.get("FISH_API_KEY") else ("" if engine == "puter" else os.environ.get("NARRATOR_ENGINE", ""))
    if engine != "test" and alt in ("fish", "chatterbox") and narr:
        try:
            if alt == "chatterbox" and os.environ.get("CHATTERBOX_ALL") == "1":  # every line, characters cloned from Kokoro refs
                refs = _char_refs(voices, out_dir)
                got = _chatterbox(lines, [refs.get(v, os.environ.get("CHATTERBOX_REF", "")) for v in voices])
                for i, a in enumerate(got): clips[i] = (a, [])
            else:
                got = [_fish(lines[i]) for i in narr] if alt == "fish" else _chatterbox([lines[i] for i in narr])
                for i, a in zip(narr, got):
                    clips[i] = (a, [])
            log(f"voice: narrator lines by {alt}")
        except Exception as e:
            log(f"voice: {alt} failed, keeping {engine} narrator:", e)
    fc = _fish_cast(who, cast, town) if engine != "test" else {}
    if fc:
        try:
            idx = [i for i, w in enumerate(who) if w in fc]
            got = [_fish(lines[i], fc[who[i]]) for i in idx]  # all or nothing, so voices never switch mid-video
            for i, a in zip(idx, got):
                clips[i] = (a, [])
            log(f"voice: {len(idx)} lines by fish.audio {fc}")
            (pathlib.Path(out_dir) / "fish_used").write_text("1")
        except Exception as e:  # keep whatever voice each line already has
            log("voice: fish.audio failed, keeping the other voices:", e)
    pieces, timings, t = [np.zeros(int(LEAD * SR), np.float32)], [], LEAD
    for (audio, toks), text, v in zip(clips, lines, voices):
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
        timings.append({"text": text, "voice": v, "start": round(t, 3), "end": round(t + dur, 3), "words": wt})
        pieces += [audio, np.zeros(int(GAP * SR), np.float32)]
        t += dur + GAP
    pieces.append(np.zeros(int(0.9 * SR), np.float32))  # tail for the final button
    wav = np.concatenate(pieces)
    peak = np.max(np.abs(wav)) or 1
    wav = wav / peak * 0.89
    sf.write(out_dir / "voice.wav", wav, SR)
    return {"sr": SR, "duration": len(wav) / SR, "lines": timings}
