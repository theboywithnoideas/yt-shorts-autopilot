"""Fish.audio expressiveness test: the Romans lines with emotion tags, two tag styles, plus a plain baseline.
Writes samples/<style>_<i>.mp3 so delivery (pitch range, pace) can be compared."""
import json, os, pathlib, time, urllib.request, urllib.error
OUT = pathlib.Path("samples"); OUT.mkdir(exist_ok=True)
V = {"narrator": "bf322df2096a46f18c579d0baa36f41d", "cent": "536d3a5e000945adb7038665781a4aca", "sarge": "274434b3256f4e4cb35f8fc9fd54c1b8"}
LINES = [
 ("narrator", "excited", "Ten thousand Roman legionaries. Forty modern Marines. Unlimited ammo. Who wins?"),
 ("cent", "confident", "Ten thousand of us. Forty of them. This will take five minutes."),
 ("narrator", "serious", "But those forty Marines carry rifles that hit targets over half a kilometre away."),
 ("narrator", "sarcastic", "The Romans' best ranged weapon? A javelin you can throw about thirty metres."),
 ("narrator", "worried", "That's a five hundred metre walk, straight into gunfire."),
 ("cent", "shouting", "Testudo! Shields up!"),
 ("narrator", "excited", "The famous shield turtle stopped arrows and rocks. Against rifle rounds? It's wood and leather."),
 ("sarge", "nervous", "Sir... they're still coming."),
 ("narrator", "impressed", "Because legionaries were absolute machines. They marched thirty kilometres in five hours, in armour."),
 ("narrator", "excited", "And here's the twist. The ammo is unlimited. The Marines are not."),
 ("narrator", "serious", "You see, ten thousand men don't need to win one fight. They just need to keep coming, all night long."),
 ("narrator", "confident", "So the Marines do what soldiers have done for thousands of years. They dig in, behind a wall."),
 ("narrator", "excited", "Rifles beat shields. Walls beat tired legs."),
 ("narrator", "relieved", "By sunrise, the legion has had enough, and it marches home."),
 ("cent", "sighing", "Fine. You win. So how do I join your legion?"),
 ("sarge", "amused", "Easy. Do you like crayons?"),
]
def tts(text, ref, extra):
    body = {"text": text, "reference_id": ref, "format": "mp3", "latency": "normal", **extra}
    req = urllib.request.Request("https://api.fish.audio/v1/tts", data=json.dumps(body).encode(),
        headers={"Authorization": f"Bearer {os.environ['FISH_API_KEY']}", "Content-Type": "application/json", "model": os.environ.get("FISH_MODEL", "s2.1-pro-free")})
    for k in range(4):
        try:
            with urllib.request.urlopen(req, timeout=180) as r: return r.read()
        except urllib.error.HTTPError as e:
            print("HTTP", e.code, e.read()[:200]); time.sleep(5 * (k + 1))
styles = {"plain": lambda e, t: t, "paren": lambda e, t: f"({e}) {t}", "brack": lambda e, t: f"[{e}] {t}"}
for name, fmt in styles.items():
    for i, (who, emo, text) in enumerate(LINES):
        extra = {"temperature": 0.9, "top_p": 0.9} if name != "plain" else {}
        d = tts(fmt(emo, text), V[who], extra)
        if d: (OUT / f"{name}_{i:02d}.mp3").write_bytes(d); print(name, i, len(d))
