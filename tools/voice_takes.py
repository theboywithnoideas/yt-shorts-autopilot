"""Fish.audio takes for a lines file + word timings: python tools/voice_takes.py remakes/<x>-lines.json [takes]
Writes samples/t<k>_<NN>.mp3 and samples/words.json {file: [[word, start, end], ...]} (faster-whisper, base.en)."""
import json, os, pathlib, sys, time, urllib.request, urllib.error
spec = json.load(open(sys.argv[1])); TAKES = int(sys.argv[2]) if len(sys.argv) > 2 else 3
OUT = pathlib.Path("samples"); OUT.mkdir(exist_ok=True)
def tts(text, ref, speed, temp):
    body = {"text": text, "reference_id": ref, "format": "mp3", "latency": "normal", "temperature": temp, "top_p": 0.9, **({"mp3_bitrate": spec["bitrate"]} if spec.get("bitrate") else {}), **({} if speed == 1 else {"prosody": {"speed": speed, "volume": 0}})}
    req = urllib.request.Request("https://api.fish.audio/v1/tts", data=json.dumps(body).encode(),
        headers={"Authorization": f"Bearer {os.environ['FISH_API_KEY']}", "Content-Type": "application/json", "model": os.environ.get("FISH_MODEL") or spec.get("model", "s2.1-pro-free")})
    for k in range(5):
        try:
            with urllib.request.urlopen(req, timeout=90) as r: return r.read()
        except urllib.error.HTTPError as e:
            print("HTTP", e.code, e.read()[:200], flush=True)
            if e.code == 400: return
            time.sleep(6 * (k + 1))
import subprocess
if TAKES == 0:  # words only: reuse the takes already on the fish-samples branch
    subprocess.run(["git", "fetch", "-q", "origin", "fish-samples"], check=True)
    subprocess.run(["git", "--work-tree=samples", "checkout", "FETCH_HEAD", "--", "."], check=True)
from concurrent.futures import ThreadPoolExecutor
def one(ki):
    k, i = ki; who, emo, text = spec["lines"][i]; t0 = time.time()
    tagged = f"[{emo}] {text}" if spec.get("model") else (text if k == 0 else (f"({emo}) {text}" if k == 1 else f"[{emo}] {text}"))
    try: d = tts(tagged, spec["voices"][who], spec["speed"].get(who, 1.0), 0.8 + 0.1 * k)
    except Exception as e: print(k, i, "failed", e, flush=True); return
    if d: (OUT / f"t{k}_{i:02d}.mp3").write_bytes(d); print(k, i, len(d), f"{time.time()-t0:.0f}s", flush=True)
with ThreadPoolExecutor(4) as ex: list(ex.map(one, [(k, i) for k in range(TAKES) for i in range(len(spec["lines"]))]))
import subprocess, numpy as np
from faster_whisper import WhisperModel
m = WhisperModel("base.en", device="cpu", compute_type="int8"); words = {}
for f in sorted(OUT.glob("t*_*.mp3")):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    segs, _ = m.transcribe(np.frombuffer(raw, np.float32), word_timestamps=True, beam_size=5)
    words[f.name] = [[w.word.strip(), round(w.start, 3), round(w.end, 3)] for s in segs for w in s.words]
(OUT / "words.json").write_text(json.dumps(words))
