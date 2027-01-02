"""Lists Fish's own library voices (same author as Adrian) and saves one test line per English voice."""
import json, os, pathlib, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
H = {"Authorization": "Bearer " + os.environ["FISH_API_KEY"]}; OUT = pathlib.Path("samples"); OUT.mkdir(exist_ok=True)
get = lambda u: json.load(urllib.request.urlopen(urllib.request.Request(u, headers=H), timeout=60))
a = get("https://api.fish.audio/model/bf322df2096a46f18c579d0baa36f41d")["author"]; print(a)
items = []
for p in range(1, 6):
    d = get("https://api.fish.audio/model?" + urllib.parse.urlencode({"author_id": a["_id"], "page_size": 50, "page_number": p}))["items"]; items += d
    if len(d) < 50: break
rows = [[m["_id"], m["title"], m.get("languages"), m.get("tags"), (m.get("description") or "")[:200]] for m in items]; (OUT / "official.json").write_text(json.dumps(rows, indent=0)); print(len(rows))
en = [r for r in rows if "en" in (r[2] or []) and "male" in [x.lower() for x in (r[3] or [])]][:24]; print(len(en), flush=True)
def one(r):
    q = urllib.request.Request("https://api.fish.audio/v1/tts", data=json.dumps({"text": "No, I can't do it! I know you'd never let me. Maybe I could break the glass with this chair.", "reference_id": r[0], "format": "mp3"}).encode(), headers={**H, "Content-Type": "application/json", "model": "s3-pro-free"})
    try: (OUT / f"o_{r[0]}.mp3").write_bytes(urllib.request.urlopen(q, timeout=40).read()); print(r[1], flush=True)
    except Exception as e: print(r[1], e)
with ThreadPoolExecutor(6) as ex: list(ex.map(one, en))
