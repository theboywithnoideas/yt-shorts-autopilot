"""Prints fish.audio voices for search words (no samples). python tools/fish_list.py "robot,old man" """
import json, os, pathlib, sys, urllib.parse, urllib.request
out = {}
for q in sys.argv[1].split(","):
    u = "https://api.fish.audio/model?" + urllib.parse.urlencode({"title": q, "page_size": 20, "sort_by": "score", "language": "en"})
    d = json.load(urllib.request.urlopen(urllib.request.Request(u, headers={"Authorization": "Bearer " + os.environ["FISH_API_KEY"]}), timeout=60))
    out[q] = [[m["_id"], m["title"], (m.get("author") or {}).get("nickname"), m.get("like_count"), m.get("tags"), (m.get("description") or "")[:140]] for m in d["items"]]
p = pathlib.Path("samples"); p.mkdir(exist_ok=True); (p / "list.json").write_text(json.dumps(out, indent=0))
