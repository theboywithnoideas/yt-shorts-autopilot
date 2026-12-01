"""Random original block-avatar characters (fresh looks and names for each video)."""
SKIN = ["#f2d7b6", "#f6e0c8", "#e8c39e", "#d9a77c", "#b9835a", "#8a5a3c", "#6b4430"]
HAIR = ["#2a1d17", "#141414", "#5a3a22", "#7a4a22", "#c98a3a", "#f2d35b", "#ff8a1f", "#b03a2e", "#8a8a8a", "#e8e8e8", "#5a7ad6", "#d65ab0"]
COL = ["#e23b3b", "#2f6fd6", "#3fa34d", "#f3c623", "#8a5aa8", "#e07b39", "#1e2433", "#f3a6d0", "#5ec4c4", "#2a2f3a", "#ffffff", "#b33a6b", "#6b8e23", "#e8364a", "#b23ac9"]
PANTS = ["#1d2a4a", "#2b2f3a", "#151515", "#3f5f8a", "#5a4a3a", "#7a6a55", "#2a3f2a"]
SHOES = ["#151515", "#f4f4f4", "#5a3a22", "#e23b3b", None]
OUTFITS = ["plain", "stripes", "trim", "jacket", "twotone", "plaid", "floral", "hoodie", "overalls", "plain", "jacket", "robe"]
NAMES_M = ("Theo Finn Omar Raj Hugo Ben Eli Jay Noah Tomas Dante Milo Ezra Owen Ivan Felix Arlo Jonah Marco Pablo Rex Otis Gus Cal "
           "Dex Rory Nico Zane Kenji Luca Abe Moe Ned Wes Bo Cole Ari Jude Remy Sid").split()
NAMES_F = ("Mia Zoe Ava Lily Nina Ada Isla Maya Jade Lena Iris Rosa Kira Amy Tess Nora Elle Pia Suki Gwen Hana Lucy Opal Vera "
           "Bea Cleo Dot Fay Gia Ivy June Lux Mae Nell Rae Sky Una Wren Yara Zia").split()


def generate(rng, female=False, used_names=()):
    c = dict(female=female, skin=rng.choice(SKIN), shirt=rng.choice(COL), outfit=rng.choice(OUTFITS),
             sleeves=rng.choice(["long", "long", "short"]), pants=rng.choice(PANTS), hair=rng.choice(HAIR),
             hairStyle=rng.choice(["long", "long", "swoop", "curly", "messy", "spiky"] if female else ["messy", "swoop", "slick", "spiky", "curly"]),
             shoes=rng.choice(SHOES), hat="none", hatColor="#333333", style="blocky", height=round(1.62 + rng.random() * 0.16, 2))
    c["shirt2"] = rng.choice([x for x in COL + ["#f4f4f4", "#151515"] if x != c["shirt"]])
    names = [n for n in (NAMES_F if female else NAMES_M) if n not in used_names] or (NAMES_F if female else NAMES_M)
    c["name"] = rng.choice(names)
    r = rng.random()
    if r < 0.12: c.update(acc="shades", accColor=rng.choice(["#e0457b", "#222222", "#3a7ad6", "#f2a33a"]))
    elif r < 0.2: c.update(acc="headphones", accColor=rng.choice(["#222222", "#e23b3b", "#ffffff"]))
    elif r < 0.3: c.update(acc="bag", accColor=rng.choice(["#8a5a32", "#2a2a2a", "#3fa34d"]))
    elif r < 0.33: c.update(acc="crown")
    if rng.random() < 0.12: c["glasses"] = True
    if not female and rng.random() < 0.12: c["beard"] = True
    if rng.random() < 0.12: c.update(hat=rng.choice(["cap", "hood"]), hatColor=rng.choice(COL))
    return c
