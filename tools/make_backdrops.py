"""Builds the painted backdrop library (assets/backdrops/<setting>_<light>.jpg) with a free AI image service.

Each backdrop is a wide painting of the distant horizon and sky only; the 3D toon world sits in front of it.
Run by .github/workflows/backdrops.yml. Requests are spaced out because the free service rate-limits.
"""
import io, os, pathlib, time, urllib.parse, urllib.request
from PIL import Image, ImageEnhance

OUT = pathlib.Path("assets/backdrops"); OUT.mkdir(parents=True, exist_ok=True)
STYLE = ("hand-drawn 2D cartoon background painting, flat cel-shaded colors, thin dark ink outlines, soft painterly brush texture, "
         "clean simple shapes, children's animation background art, wide panorama, distant horizon in the lower third, "
         "big open sky in the upper part, nothing in the foreground, no people, no animals, no text")
PLACES = {
    "countryside": "rolling green hills and far-off trees",
    "town": "distant rooftops of a small old town and hills",
    "coast": "calm sea meeting the horizon, distant cliffs",
    "desert": "sand dunes and far mesas",
    "snow": "snowy mountains and pine forest far away",
    "castle": "distant hills with a faraway medieval castle silhouette",
    "space": "starry deep space with a big planet and nebula",
}
LIGHTS = {"day": "bright clear daytime, saturated blue sky, a few fluffy clouds",
          "golden": "golden sunset, warm orange and pink sky",
          "night": "night, deep blue sky, big pale moon, stars"}
only = os.environ.get("ONLY", "")
for place, pd in PLACES.items():
    for light, ld in LIGHTS.items():
        name = f"{place}_{light}"
        if (only and name not in only.split(",")) or (OUT / f"{name}.jpg").exists() and not only: continue
        if place == "space" and light != "night": continue
        prompt = f"{STYLE}, {pd}, {ld}"
        url = "https://image.pollinations.ai/prompt/" + urllib.parse.quote(prompt) + f"?width=1536&height=768&seed={abs(hash(name)) % 9999}&nologo=true&model=flux"
        for attempt in range(6):
            try:
                data = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "shorts-bot"}), timeout=240).read()
                im = Image.open(io.BytesIO(data)).convert("RGB")
                w, h = im.size; im = im.crop((0, 0, w, int(h * 0.86)))  # drop the bottom strip (service watermark)
                im = ImageEnhance.Color(im).enhance(1.15).resize((2048, int(2048 * im.size[1] / w)), Image.LANCZOS)
                im.save(OUT / f"{name}.jpg", quality=88); print("ok", name, im.size); break
            except Exception as e:
                print("retry", name, e); time.sleep(30 + attempt * 20)
        time.sleep(25)
