"""Word timings for audio files: python tools/transcribe.py <file>... -> samples/words.json {name: [[word, start, end], ...]}"""
import json, pathlib, subprocess, sys
import numpy as np
from faster_whisper import WhisperModel
OUT = pathlib.Path("samples"); OUT.mkdir(exist_ok=True)
m = WhisperModel("small.en", device="cpu", compute_type="int8"); words = {}
for f in sys.argv[1:]:
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    segs, _ = m.transcribe(np.frombuffer(raw, np.float32), word_timestamps=True, beam_size=5)
    words[pathlib.Path(f).name] = [[w.word.strip(), round(w.start, 3), round(w.end, 3)] for s in segs for w in s.words]
(OUT / "words.json").write_text(json.dumps(words, indent=0))
