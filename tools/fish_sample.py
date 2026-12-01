"""Tries fish.audio models (free first) for the town voice and writes samples/fish_<model>.mp3."""
import json, os, pathlib, urllib.request, urllib.error
OUT = pathlib.Path("samples"); OUT.mkdir(exist_ok=True)
TEXT = "In this town, nobody is allowed to sleep. Ever."
for model in os.environ.get("FISH_MODELS", "s2.1-pro-free,s2-pro-free,s1").split(","):
    req = urllib.request.Request("https://api.fish.audio/v1/tts",
        data=json.dumps({"text": TEXT, "reference_id": "5355e61fa47849b4bac5a3417837eb58", "format": "mp3"}).encode(),
        headers={"Authorization": f"Bearer {os.environ['FISH_API_KEY']}", "Content-Type": "application/json", "model": model})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            data = r.read()
        print(model, "OK", len(data), "bytes")
        (OUT / f"fish_{model}.mp3").write_bytes(data)
        break
    except urllib.error.HTTPError as e:
        print(model, "HTTP", e.code, e.read()[:300])
