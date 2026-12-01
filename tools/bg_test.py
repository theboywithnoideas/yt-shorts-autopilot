"""Probe free AI image services for painted backgrounds; writes samples/bg_*.jpg."""
import pathlib, urllib.parse, urllib.request, time
OUT = pathlib.Path("samples"); OUT.mkdir(exist_ok=True)
P = ("hand-drawn 2D cartoon background painting, wide grassy battlefield plain, low stone wall, rolling green hills, "
     "clean bright blue sky with soft clouds, flat cel shaded colors, thin dark ink outlines, subtle painterly brush texture, "
     "no people, no text, children's animation style")
for i, (w, h, seed) in enumerate([(1536, 768, 1), (1536, 768, 7)]):
    url = "https://image.pollinations.ai/prompt/" + urllib.parse.quote(P) + f"?width={w}&height={h}&seed={seed}&nologo=true&model=flux"
    t = time.time()
    try:
        data = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "shorts-bot"}), timeout=180).read()
        (OUT / f"bg_{i}.jpg").write_bytes(data); print("pollinations ok", len(data), f"{time.time()-t:.0f}s")
    except Exception as e:
        print("pollinations fail", e)
