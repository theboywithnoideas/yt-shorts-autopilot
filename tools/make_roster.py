"""Builds pipeline/characters.json: the cast roster for block-avatar ("In this town") videos. Re-run to regenerate."""
import json, random, pathlib
R = random.Random(7)
SKIN = ["#f2d7b6", "#f6e0c8", "#e8c39e", "#d9a77c", "#b9835a", "#8a5a3c", "#6b4430"]
HAIR = ["#2a1d17", "#141414", "#5a3a22", "#7a4a22", "#c98a3a", "#f2d35b", "#ff8a1f", "#b03a2e", "#8a8a8a", "#e8e8e8", "#5a7ad6", "#d65ab0"]
COL = ["#e23b3b", "#2f6fd6", "#3fa34d", "#f3c623", "#8a5aa8", "#e07b39", "#1e2433", "#f3a6d0", "#5ec4c4", "#2a2f3a", "#ffffff", "#b33a6b", "#6b8e23"]
PANTS = ["#1d2a4a", "#2b2f3a", "#151515", "#3f5f8a", "#5a4a3a", "#7a6a55", "#2a3f2a"]
SHOES = ["#151515", "#f4f4f4", "#5a3a22", "#e23b3b", None]
NAMES_M = "Theo Finn Omar Raj Hugo Ben Eli Jay Noah Tomas Dante Milo Ezra Owen Ivan Felix Arlo Jonah Marco Pablo Rex Otis Gus Cal".split()
NAMES_F = "Mia Zoe Ava Lily Nina Ada Isla Maya Jade Lena Iris Rosa Kira Amy Tess Nora Elle Pia Suki Gwen Hana Lucy Opal Vera".split()
# hand-picked looks matching the references
cast = [
    dict(name="Max", hero=True, skin="#f2d7b6", shirt="#e23b3b", shirt2="#f4f4f4", outfit="stripes", pants="#151515", hair="#ff8a1f", hairStyle="messy", shoes="#151515"),
    dict(name="Leo", skin="#f2d7b6", shirt="#e8364a", shirt2="#ffffff", outfit="floral", sleeves="short", pants="#1d2a4a", hair="#5a3a22", hairStyle="messy", shoes="#f4f4f4", acc="shades", accColor="#e0457b"),
    dict(name="Sam", skin="#f2d7b6", shirt="#d92b2b", outfit="plain", pants="#2b2f3a", hair="#5a3a22", hairStyle="spiky", shoes="#f4f4f4"),
    dict(name="Duke", skin="#f6e0c8", shirt="#b23ac9", shirt2="#ffffff", outfit="robe", pants="#b23ac9", hair="#5a3a22", hairStyle="spiky", shoes="#3a1d4a", acc="crown", accColor="#d65ab0"),
    dict(name="Ruby", female=True, skin="#f2d7b6", shirt="#f3a6d0", shirt2="#2b2b6e", outfit="trim", pants="#f3a6d0", hair="#141414", hairStyle="long", shoes="#2b2b6e"),
    dict(name="Ravi", skin="#8a5a3c", shirt="#e9e9e9", shirt2="#9a9a9a", outfit="stripes", pants="#3f5f8a", hair="#141414", hairStyle="swoop", glasses=True, acc="bag", accColor="#2a2a2a"),
    dict(name="Kai", skin="#f2d7b6", shirt="#1e2433", shirt2="#c9d3e0", outfit="twotone", pants="#a9b6c6", hair="#6b4a3a", hairStyle="swoop", shoes="#151515"),
    dict(name="Bruno", skin="#f2d7b6", shirt="#2a2f3a", shirt2="#e8e8e8", outfit="jacket", pants="#2a2f3a", hair="#141414", hairStyle="slick", beard=True, shoes="#151515"),
]
used = {c["name"] for c in cast}
outfits = ["plain", "stripes", "trim", "jacket", "twotone", "plaid", "floral", "hoodie", "overalls", "plain", "jacket"]
for i in range(40):
    female = i % 2 == 1
    name = next(n for n in R.sample(NAMES_F if female else NAMES_M, k=len(NAMES_F if female else NAMES_M)) if n not in used); used.add(name)
    o = R.choice(outfits)
    c = dict(name=name, female=female, skin=R.choice(SKIN), shirt=R.choice(COL), shirt2=R.choice(COL + ["#f4f4f4", "#151515"]), outfit=o,
             sleeves=R.choice(["long", "long", "short"]), pants=R.choice(PANTS), hair=R.choice(HAIR),
             hairStyle=R.choice(["long", "long", "swoop", "curly", "messy", "spiky"] if female else ["messy", "swoop", "slick", "spiky", "curly"]),
             shoes=R.choice(SHOES))
    if c["shirt2"] == c["shirt"]: c["shirt2"] = "#f4f4f4"
    r = R.random()
    if r < 0.12: c.update(acc="shades", accColor=R.choice(["#e0457b", "#222222", "#3a7ad6", "#f2a33a"]))
    elif r < 0.2: c.update(acc="headphones", accColor=R.choice(["#222222", "#e23b3b", "#ffffff"]))
    elif r < 0.3: c.update(acc="bag", accColor=R.choice(["#8a5a32", "#2a2a2a", "#3fa34d"]))
    elif r < 0.33: c.update(acc="crown")
    if R.random() < 0.12: c["glasses"] = True
    if not female and R.random() < 0.12: c["beard"] = True
    if R.random() < 0.12: c.update(hat=R.choice(["cap", "hood"]), hatColor=R.choice(COL))
    cast.append(c)
for c in cast:
    c.setdefault("female", False); c.setdefault("hat", "none"); c.setdefault("hatColor", "#333333")
    c.update(style="blocky", height=round(1.62 + R.random() * 0.16, 2))
pathlib.Path("pipeline/characters.json").write_text(json.dumps(cast, indent=1))
print(len(cast), "characters")
