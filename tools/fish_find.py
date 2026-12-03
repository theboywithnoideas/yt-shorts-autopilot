"""Searches fish.audio for named voices, prints details, writes a short sample of the top hits."""
import json, os, sys, pathlib, urllib.request, urllib.parse, urllib.error
OUT = pathlib.Path("samples"); OUT.mkdir(exist_ok=True)
KEY = os.environ["FISH_API_KEY"]; H = {"Authorization": f"Bearer {KEY}"}
TEXT = "In this town, groceries don't cost money. They cost memories. A boring Tuesday? That buys you milk."
found = {}
for name in (sys.argv[1] if len(sys.argv) > 1 else "Adrian,Ethan,Caleb").split(","):
    url = "https://api.fish.audio/model?" + urllib.parse.urlencode({"title": name, "page_size": 6, "language": "en", "sort_by": "score"})
    d = json.load(urllib.request.urlopen(urllib.request.Request(url, headers=H), timeout=60))
    print(f"== {name}: {d.get('total')} results")
    hits = []
    for m in d.get("items", []):
        row = {k: m.get(k) for k in ("_id", "title", "visibility", "like_count", "task_count", "tags", "languages", "train_mode")}
        row["author"] = (m.get("author") or {}).get("nickname"); row["desc"] = (m.get("description") or "")[:160]
        print(json.dumps(row)); hits.append(row)
    found[name] = hits
    for i, m in enumerate(hits[:3]):
        req = urllib.request.Request("https://api.fish.audio/v1/tts",
            data=json.dumps({"text": TEXT, "reference_id": m["_id"], "format": "mp3"}).encode(),
            headers={**H, "Content-Type": "application/json", "model": "s2.1-pro-free"})
        try:
            (OUT / f"{name}_{i}_{m['_id'][:8]}.mp3").write_bytes(urllib.request.urlopen(req, timeout=120).read()); print("  sample ok", m["_id"])
        except urllib.error.HTTPError as e:
            print("  sample HTTP", e.code, e.read()[:200])
(OUT / "found.json").write_text(json.dumps(found, indent=1))
