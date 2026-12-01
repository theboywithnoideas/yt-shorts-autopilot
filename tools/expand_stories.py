"""Expand compact hand-written stories (stories/src/*.json) into full ready stories (stories/NNN-slug.json) and check them.

Compact beat keys: t text, s speaker (default narrator), c "camtype target side push roll [g]",
a ["id x z action face facing [face2@word]"], cr crowd, p "state@word", fx ["kind@word[@target]"], set setting, l light.
"""
import json, re, sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
import jsonschema
from pipeline import stories
from pipeline.agents import idea

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "stories" / "src"


def beat(b):
    o = {"text": b["t"], "speaker": b.get("s", "narrator"), "setting": b.get("set"), "light": b.get("l"),
         "crowd": b.get("cr", 0), "prop_state": None, "fx": [], "actors": []}
    c = b.get("c", "medium prop 0 0.2 0").split()
    o["camera"] = {"type": c[0], "target": c[1], "side": float(c[2]), "push": float(c[3]), "roll": float(c[4]), "glide": len(c) > 5}
    if b.get("p"):
        st, w = b["p"].split("@"); o["prop_state"] = {"state": st, "on_word": w}
    for f in b.get("fx", []):
        k = f.split("@"); o["fx"].append({"kind": k[0], "on_word": k[1], "target": k[2] if len(k) > 2 else ""})
    for a in b.get("a", []):
        k = a.split()
        x = {"id": k[0], "x": float(k[1]), "z": float(k[2]), "action": k[3], "face": k[4], "facing": int(k[5]), "face2": None, "face2_on_word": None}
        if len(k) > 6:
            x["face2"], x["face2_on_word"] = k[6].split("@")
        o["actors"].append(x)
    return o


def expand(src):
    d = json.loads(src.read_text())
    st = {k: d[k] for k in ("topic", "facts", "setting", "light", "prop", "cast")}
    st["beats"] = [beat(b) for b in d["beats"]]
    st["meta"] = d["meta"]; st["queue_topic"] = d.get("queue_topic")
    st = stories.normalize(st)
    schema = idea._schema()
    core = {k: v for k, v in st.items() if k not in ("meta", "queue_topic")}
    errs = [e.message for e in jsonschema.Draft202012Validator(schema).iter_errors(core)][:5]
    errs += idea.validate(st) + stories.check(st)
    if len(st["meta"]["title"]) > 70: errs.append("title too long")
    words = sum(len(b["text"].split()) for b in st["beats"])
    return st, errs, words


if __name__ == "__main__":
    bad = 0
    for src in sorted(SRC.glob("*.json")):
        if (ROOT / "stories" / "posted" / src.name).exists() or (ROOT / "stories" / "failed" / src.name).exists():
            continue
        st, errs, words = expand(src)
        print(f"{src.name}: {words} words, {len(st['beats'])} beats", "OK" if not errs else errs)
        if errs: bad += 1; continue
        (ROOT / "stories" / src.name).write_text(json.dumps(st, ensure_ascii=False, indent=1))
    sys.exit(1 if bad else 0)
