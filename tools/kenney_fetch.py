"""Download Kenney CC0 packs (names as argv) into samples/<pack>/ for review."""
import re, sys, io, zipfile, pathlib, urllib.request
OUT = pathlib.Path("samples"); OUT.mkdir(exist_ok=True)
UA = {"User-Agent": "Mozilla/5.0"}
for pack in sys.argv[1:]:
    html = urllib.request.urlopen(urllib.request.Request(f"https://kenney.nl/assets/{pack}", headers=UA), timeout=60).read().decode("utf8", "ignore")
    m = ["https://kenney.nl" + x if x.startswith("/") else x for x in re.findall(r'(?:https://kenney\.nl)?/?media/[^"\'\s>]+\.zip', html)]
    m = [x if x.startswith("http") else "https://kenney.nl/" + x for x in m]
    if not m: print(pack, "no zip; links:", re.findall(r'href="([^"]+)"', html)[:60])
    print(pack, m[:2])
    if not m: continue
    z = zipfile.ZipFile(io.BytesIO(urllib.request.urlopen(urllib.request.Request(m[0], headers=UA), timeout=120).read()))
    for n in z.namelist():
        if n.lower().endswith((".ogg", ".wav", ".mp3", ".txt")):
            p = OUT / pack / pathlib.Path(n).name; p.parent.mkdir(parents=True, exist_ok=True); p.write_bytes(z.read(n))
    print(pack, len(list((OUT / pack).iterdir())))
