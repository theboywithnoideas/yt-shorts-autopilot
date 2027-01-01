"""Search OpenGameArt for CC0 music (args = search words) and save up to 8 tracks + info into samples/."""
import json, pathlib, re, sys, urllib.parse, urllib.request
OUT = pathlib.Path("samples"); OUT.mkdir(exist_ok=True); UA = {"User-Agent": "Mozilla/5.0"}
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read()
info, seen = [], set()
for q in sys.argv[1:]:
    u = "https://opengameart.org/art-search-advanced?" + urllib.parse.urlencode({"keys": q, "field_art_type_tid[]": 12, "field_art_licenses_tid[]": 4, "sort_by": "count", "sort_order": "DESC"})
    try: html = get(u).decode("utf8", "ignore")
    except Exception as e: print("search failed", q, e); continue
    slugs = [s for s in dict.fromkeys(re.findall(r'href="/content/([a-z0-9\-]+)"', html)) if s not in seen and s not in ("faq",)][:5]; print(q, slugs)
    for s in slugs:
        seen.add(s)
        try:
            p = get(f"https://opengameart.org/content/{s}").decode("utf8", "ignore"); lic = sorted(set(re.findall(r'licenses/([a-z0-9\-.]+)', p)) | set(re.findall(r'publicdomain/([a-z]+)', p)))
            names = sorted(set(re.findall(r"license-name'?\"?>([^<]+)<", p))); print(s, lic, names)
            if names != ["CC0"]: continue
            fs = [f for f in sorted(set(re.findall(r'https://opengameart\.org/sites/default/files/[^"\']+\.(?:ogg|mp3)', p))) if "preview" not in f][:2]
            for f in fs:
                b = get(f)
                if len(b) < 9e6: n = s + "__" + urllib.parse.unquote(f.split("/")[-1]).replace(" ", "_"); (OUT / n).write_bytes(b); info.append([n, s, names])
        except Exception as e: print("skip", s, e)
        if len(info) >= 10: break
(OUT / "music.json").write_text(json.dumps(info, indent=1))
