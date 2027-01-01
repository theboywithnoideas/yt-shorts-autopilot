"""Download CC0 audio packs from OpenGameArt content pages (slugs as argv) into samples/<slug>/."""
import re, sys, io, zipfile, pathlib, urllib.request
OUT = pathlib.Path("samples"); OUT.mkdir(exist_ok=True); UA = {"User-Agent": "Mozilla/5.0"}
for slug in sys.argv[1:]:
    html = urllib.request.urlopen(urllib.request.Request(f"https://opengameart.org/content/{slug}", headers=UA), timeout=60).read().decode("utf8", "ignore")
    lic = re.findall(r'licenses/([a-z0-9\-.]+)', html); print(slug, "licence", sorted(set(lic))[:4])
    files = sorted(set(re.findall(r'https://opengameart\.org/sites/default/files/[^"\']+\.(?:zip|ogg|wav|mp3)', html))); print(slug, files[:10])
    d = OUT / slug; d.mkdir(parents=True, exist_ok=True)
    zips = [f for f in files if f.endswith('.zip')]
    for f in (zips or [f for f in files if 'preview' not in f])[:12]:
        try: b = urllib.request.urlopen(urllib.request.Request(f, headers=UA), timeout=120).read()
        except Exception as e: print('skip', f, e); continue
        if f.endswith(".zip"):
            z = zipfile.ZipFile(io.BytesIO(b))
            for n in z.namelist():
                if n.lower().endswith((".ogg", ".wav", ".mp3")): (d / pathlib.Path(n).name).write_bytes(z.read(n))
        else: (d / pathlib.Path(f).name).write_bytes(b)
    print(slug, len(list(d.iterdir())))
