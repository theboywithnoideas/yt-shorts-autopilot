"""Thumbnail: a close-up frame from the video with big bold title text (town videos: "In this town.." with red "town")."""
import subprocess, pathlib
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

FONTS = ["/usr/share/fonts/truetype/montserrat/Montserrat-Black.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
         "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"]


def _font(size):
    for f in FONTS:
        if pathlib.Path(f).exists():
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()


def pick_frame(plan):
    hero = next((c["id"] for c in plan["cast"] if c.get("name") == "Max"), plan["cast"][0]["id"] if plan["cast"] else "")
    best = None
    for sh in plan["shots"]:
        cam = sh["camera"]; score = 0
        if cam["type"] in ("close", "medium"): score += 2 if cam["type"] == "close" else 1
        if cam.get("target", "").startswith("cast:"): score += 2
        if cam.get("target") == "cast:" + hero: score += 2
        if any(a.get("face") in ("shocked", "scared", "angry", "laughing") for a in sh["actors"]): score += 1
        if best is None or score > best[0]: best = (score, (sh["from"] + sh["to"]) // 2)
    return (best[1] if best else 30) / plan["fps"]


def _outlined(d, xy, text, font, fill, stroke=14):
    d.text(xy, text, font=font, fill=fill, stroke_width=stroke, stroke_fill="#000000")


def make(video, plan, meta, out, town=False):
    frame = pathlib.Path(out).with_suffix(".frame.png")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{pick_frame(plan):.2f}", "-i", str(video), "-frames:v", "1", str(frame)], check=True)
    im = Image.open(frame).convert("RGB").resize((1080, 1920))
    im = ImageEnhance.Color(im).enhance(1.25); im = ImageEnhance.Contrast(im).enhance(1.1)
    if town:  # moody: darken the edges and the top where the text sits
        im = ImageEnhance.Brightness(im).enhance(0.8)
    shade = Image.new("L", im.size, 0); sd = ImageDraw.Draw(shade)
    for y in range(700):
        sd.line([(0, y), (1080, y)], fill=int(200 * (1 - y / 700) ** 1.5))
    im = Image.composite(Image.new("RGB", im.size, "#000000"), im, shade)
    d = ImageDraw.Draw(im)
    if town:
        f = _font(190)
        _outlined(d, (70, 150), "In this", f, "#ffffff")
        _outlined(d, (70, 360), "town..", f, "#e8231f")
    else:
        words = meta["title"].replace("#Shorts", "").replace("?", "").split()[:9]
        for size in (140, 120, 100, 86):
            f = _font(size); lines, cur = [], ""
            for w in words:
                t = (cur + " " + w).strip().upper()
                if f.getlength(t) > 960 and cur: lines.append(cur.upper()); cur = w
                else: cur = (cur + " " + w).strip()
            lines.append(cur.upper())
            if len(lines) <= 4: break
        for i, ln in enumerate(lines):
            _outlined(d, (60, 120 + i * (f.size + 20)), ln, f, "#ffd21f" if i == len(lines) - 1 else "#ffffff", 12)
    im.save(out, "JPEG", quality=90)
    frame.unlink(missing_ok=True)
    return out
