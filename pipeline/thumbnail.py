"""Thumbnail: a close-up frame from the video with big bold title text (town videos: "In this town.." with red "town")."""
import subprocess, pathlib
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

import glob
FONTS = glob.glob("/usr/share/fonts/**/Montserrat-Black.*", recursive=True) + glob.glob("/usr/share/fonts/**/Montserrat-ExtraBold.*", recursive=True) + [
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"]


def _font(size):
    for f in FONTS:
        if pathlib.Path(f).exists():
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()


def _grab(video, sec, path):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{sec:.2f}", "-i", str(video), "-frames:v", "1", str(path)], check=True)
    im = Image.open(path).convert("RGB").resize((1080, 1920)); pathlib.Path(path).unlink(missing_ok=True)
    return ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(1.3)).enhance(1.12)


def _best_close(plan, cid):
    """Middle of the closest, most expressive shot on one cast member (seconds), or None."""
    best = None
    for sh in plan["shots"]:
        cam = sh["camera"]
        if cam.get("target") != "cast:" + cid: continue
        sc = {"close": 3, "insert": 2, "medium": 1}.get(cam["type"], 0) + sum(a.get("face") in ("shocked", "scared", "angry", "laughing", "happy") for a in sh["actors"] if a.get("id") == cid)
        if best is None or sc > best[0]: best = (sc, (sh["from"] + sh["to"]) / 2 / plan["fps"])
    return best and best[1]


def _centered(d, y, text, font, fill, stroke):
    w = font.getlength(text); x = (1080 - w) / 2
    d.text((x + 8, y + 10), text, font=font, fill="#000000", stroke_width=stroke, stroke_fill="#000000")  # drop shadow
    d.text((x, y), text, font=font, fill=fill, stroke_width=stroke, stroke_fill="#000000")


def _fit(text, maxw, start):
    for size in range(start, 60, -6):
        f = _font(size)
        if f.getlength(text) <= maxw: return f
    return _font(60)


def make_versus(video, plan, lines, out):
    """Two characters face off, split diagonally, with a big VS and short outlined text."""
    ids = [c["id"] for c in plan["cast"]][:2]
    secs = [_best_close(plan, i) for i in ids]
    if len(ids) < 2 or None in secs: return None
    a, b = (_grab(video, s, pathlib.Path(out).with_suffix(f".{i}.png")) for i, s in enumerate(secs))
    top, bot = Image.new("RGB", (1080, 1920)), Image.new("RGB", (1080, 1920))
    top.paste(a.crop((0, 60, 1080, 1160)), (0, 0)); bot.paste(b.crop((0, 60, 1080, 1160)), (0, 820))  # faces sit in each frame's upper half
    mask = Image.new("L", (1080, 1920), 0); ImageDraw.Draw(mask).polygon([(0, 0), (1080, 0), (1080, 820), (0, 1100)], fill=255)
    im = Image.composite(top, bot, mask); d = ImageDraw.Draw(im)
    d.line([(0, 1100), (1080, 820)], fill="#000000", width=34); d.line([(0, 1100), (1080, 820)], fill="#ffffff", width=14)
    f = _font(230); _centered(d, 960 - 150, "VS", f, "#ffd21f", 16)
    ys = [70, 1560] if len(lines) > 1 else [70]
    for (txt, col), y in zip(lines, ys):
        _centered(d, y, txt, _fit(txt, 980, 190), col, 13)
    im.save(out, "JPEG", quality=92)
    return out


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


def make(video, plan, meta, out, town=False, thumb=None):
    if thumb and thumb.get("versus"):
        r = make_versus(video, plan, [tuple(x) for x in thumb.get("lines", [])], out)
        if r: return r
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
