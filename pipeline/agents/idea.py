"""Idea agent: finds one surprising TRUE story, researches it, and writes the script + shot plan."""
import json
from ..common import ask_json, ask_text, load_json, HISTORY, log

SETTINGS = ["town", "countryside", "coast", "desert", "snow", "lab", "space", "castle"]
PROPS = ["bridge", "tower", "ship", "balloon", "rocket", "car", "cannon", "statue", "windmill", "lighthouse",
         "pyramid", "crates", "giant_tree", "machine", "clock_tower", "boat", "wall", "telescope", "none"]
PROP_STATES = ["intact", "wobble", "collapse", "explode", "launch", "sink", "spin", "grow", "glow"]
ACTIONS = ["idle", "walk", "run", "jump", "cheer", "point", "fall", "shiver", "panic", "think", "march"]
FACES = ["neutral", "happy", "shocked", "sad", "angry", "smug", "scared", "confused", "determined", "laughing"]
HATS = ["none", "top", "cap", "helmet", "crown", "bowler", "cowboy", "beanie", "chef", "military", "hood", "bun"]
CAMS = ["wide", "medium", "close", "aerial", "low", "ots", "insert"]
CHAR_VOICES = ["am_adam", "am_echo", "am_eric", "am_liam", "am_onyx", "am_michael", "bm_george", "bm_lewis", "bm_daniel",
               "af_bella", "af_nicole", "af_sarah", "af_sky", "af_nova", "af_river", "af_kore", "bf_emma", "bf_isabella", "bf_lily"]
FX = ["shake", "flash", "bang", "question", "exclaim", "stars", "dust", "sweat", "hearts", "zzz", "smoke", "splash", "lines"]

RESEARCH_SYSTEM = """You research YouTube Shorts topics for a cartoon explainer channel whose hits are titled like
"Why Sailors Carried X", "How One Y Stopped an Entire Army", "The Burglar Who Only Moved Furniture", "Why Perfect Z Don't Work",
"The Town Built Around a Button", "Levels of X", "An Unstoppable X vs an Unbreakable Y".
Find ONE true, well-documented story about a clever trick, loophole, hidden mechanism, odd job, or engineering reason
(history, science, everyday life). It must have a physical cause and effect that can be SHOWN (something expands, breaks,
flies, sinks, tips over, gets tricked...) and a simple everyday analogy that explains it.
Verify with web search: give 4-8 key facts, each with a source URL. Prefer stories most people have not heard.
Avoid tragedies with many deaths, gore, politics, religion and living people.
Return plain text: WORKING TITLE (in the style above), TOPIC, FACTS (one per line with source), ANALOGY, THE TWIST (the satisfying
"so that's why" payoff)."""

PLAN_SYSTEM = f"""You write and direct 45-60 second vertical cartoon Shorts (3D toon world, flat 2D bean-head characters).
Voice-over: ONE high-energy narrator (the same voice every video) who sounds genuinely hyped telling a mate a wild fact:
exclamations, quick rhetorical questions, dramatic pauses with "...", punchy reactions ("Yeah. That happened."). English,
~3.7 words per second (target 170-220 words). Short punchy sentences. Talk to the viewer ("you") where it fits.
CHARACTERS TALK TOO: 3-6 beats should be a character saying their own line out loud (speaker = their cast id), e.g. a
boast, a panicked shout, a deadpan reply. Character lines are short (3-12 words), in their own personality, and never
repeat what the narrator just said. Every other beat has speaker "narrator". Give each cast member a fitting voice from
{CHAR_VOICES} (af/bf = female, am/bm = male, bm/bf = British); no two cast members share a voice.
The first line must make the viewer NEED the answer within 2 seconds (a question or an impossible-sounding claim).

SCRIPT BEAT FORMULA (follow in order):
1 Hook: the absurd fact in ONE line. 2 Setting: year, place, pride. 3 Action: escalate over 3-4 beats, each a little bigger.
4 Snap: the moment it goes wrong. 5 Deadpan double line: "Luckily ... / Unluckily ...". 6 Explanation: one physics/science idea
through an everyday analogy. 7 Consequence: the rule or change it caused. 8 Callback twist ending that loops to the hook.
Jokes must come from REAL researched facts. Never describe on screen what the viewer already sees. No captions or on-screen text.
Characters and lines are your own original work.

YOU ALSO DIRECT. Each beat = one spoken line (narration 8-16 words, 2-5 s; character line 3-12 words) = one shot. 13-18 beats.
World rules (the renderer can ONLY do these):
- settings: {SETTINGS}; light: day | golden | night. Change setting/light only where the story jumps place/time.
- ONE hero prop for the whole video: {PROPS}. It stands at x=0,z=0 (ships/boats sit in the sea behind the beach at z=-8 on coast).
  prop states: {PROP_STATES}; a state starts on a word and persists into later shots until a beat sets 'intact' again.
- bridge: deck spans x -7..7 at z -1.6..1.6; anyone placed on it stands on the deck; a river runs under it, bystanders stand at |x|>7.
- cast: 1-3 recurring characters (+ optional crowd extras 0-14, generic). Ids are short lowercase words. colors are hex.
  Main characters read best with pale cream skin (#f4efe6) and a distinctive patterned-colour hat; vary shirts boldly.
  hats: {HATS}. actions: {ACTIONS}. faces: {FACES}.
- Coordinates in metres: x left/right (-8..8), z depth (-3..6), camera looks from +z toward -z. walk/run/march move along x by facing (+1 right, -1 left).
- camera types: {CAMS}. target: "prop", "group", or "cast:<id>". side -1..1 orbits around the target (0 = front).
  push 0.1-0.5 slow push-in, roll -5..5 degrees on tense beats, glide=true for a smooth move from the previous shot (same place only).
  Mix: open on the hook with a striking shot; close-ups for reactions; wides/aerials to show scale; low angles for pride/menace.
- fx: {FX}. 'shake' and 'bang' on impacts, 'flash' once right after the hook, emotion fx above characters (target cast:<id>).
- Every effect, face change and prop state is triggered by an exact word from that beat's line ('on_word'), so it lands on the word.
Make it visual and funny: escalating physical comedy, reactions, a clear before/after of the hero prop."""


def _schema():
    s = lambda **k: {"type": "string", **k}
    e = lambda vals: {"type": "string", "enum": vals}
    n = {"type": "number"}
    obj = lambda props, req=None: {"type": "object", "properties": props, "required": req or list(props), "additionalProperties": False}
    cast = obj({"id": s(), "skin": s(), "shirt": s(), "pants": s(), "hair": s(), "hat": e(HATS), "hatColor": s(),
                "height": n, "beard": {"type": "boolean"}, "glasses": {"type": "boolean"}, "dress": {"type": "boolean"}, "voice": e(CHAR_VOICES)})
    actor = obj({"id": s(), "x": n, "z": n, "action": e(ACTIONS), "face": e(FACES), "facing": {"type": "integer", "enum": [-1, 1]},
                 "face2": {"anyOf": [e(FACES), {"type": "null"}]}, "face2_on_word": {"anyOf": [s(), {"type": "null"}]}})
    beat = obj({
        "text": s(), "speaker": s(), "setting": {"anyOf": [e(SETTINGS), {"type": "null"}]}, "light": {"anyOf": [e(["day", "golden", "night"]), {"type": "null"}]},
        "camera": obj({"type": e(CAMS), "target": s(), "side": n, "push": n, "roll": n, "glide": {"type": "boolean"}}),
        "actors": {"type": "array", "items": actor}, "crowd": {"type": "integer"},
        "prop_state": {"anyOf": [obj({"state": e(PROP_STATES), "on_word": s()}), {"type": "null"}]},
        "fx": {"type": "array", "items": obj({"kind": e(FX), "on_word": s(), "target": s()})},
    })
    return obj({
        "topic": s(), "facts": {"type": "array", "items": obj({"claim": s(), "source": s()})},
        "setting": e(SETTINGS), "light": e(["day", "golden", "night"]),
        "prop": obj({"kind": e(PROPS), "color": s(), "color2": s()}),
        "cast": {"type": "array", "items": cast}, "beats": {"type": "array", "items": beat},
    })


QUEUED_RESEARCH = """You research a YouTube Shorts topic the channel owner picked. It is one of:
- an explainer ("How X works"): find the real mechanism, 5-8 verified facts with source URLs, and an everyday analogy;
- a what-if / survival scenario: find the real science that decides what would happen (numbers, timelines), with sources;
- a fictional "In this town..." premise: find 2-4 real facts or real-world parallels that make the premise feel grounded;
- a versus battle: find real capabilities of each side (range, armour, speed, numbers, history), with sources.
Real people, streamers and franchise characters must NOT appear: note an original stand-in for each
(e.g. a famous blocky-game PvP streamer -> "a sweaty block-game champion in a clown mask"; a superhero -> "a caped flying strongman").
Return plain text: TYPE, WORKING TITLE (Why/How/What if/X vs Y style, no trademarked names), FACTS (with sources), STAND-INS, ANGLE (the funny or surprising payoff)."""

IP_RULE = """
ORIGINALITY: never name or draw real people, streamers, celebrities or franchise characters (games, films, comics, brands).
Use original stand-ins with a different name and look (same vibe, not a copy). Fictional premises and what-ifs are fine:
they are stories, but every science or history claim inside them must be real and from the research notes."""


def run(topic_hint: str | None = None) -> dict:
    hist = load_json(HISTORY, [])
    used = "\n".join(f"- {h['topic']}" for h in hist[-200:]) or "(none yet)"
    from ..analytics import summary
    q = summary() + f"Already covered (do NOT repeat):\n{used}\n\n" + (f"TOPIC (use this, adapt it into the best Short you can): {topic_hint}\n" if topic_hint else "Pick a fresh topic.")
    log("idea: researching a topic")
    research = ask_text(QUEUED_RESEARCH if topic_hint else RESEARCH_SYSTEM, q, effort="medium",
                        tools=[{"type": "web_search_20260209", "name": "web_search", "max_uses": 8}])
    log("idea: writing script + shot plan")
    story = ask_json(PLAN_SYSTEM + IP_RULE, f"Research notes:\n{research}\n\nWrite the short. Use only facts from the notes.", _schema(), effort="high")
    story["research"] = research
    return story


def validate(story: dict) -> list[str]:
    errs = []
    words = sum(len(b["text"].split()) for b in story["beats"])
    if story["beats"] and len(story["beats"][0]["text"].split()) > 14:  # hook check: first ~2 seconds must grab
        errs.append("opening line is too long for a hook (want <= 14 words, ending on a surprise or question)")
    if not 140 <= words <= 260:
        errs.append(f"script is {words} words (want 170-220)")
    ids = {c["id"] for c in story["cast"]}
    if not any(b.get("speaker", "narrator") in ids for b in story["beats"]):
        errs.append("no character speaks: give 3-6 beats to cast members (speaker = cast id)")
    for i, b in enumerate(story["beats"]):
        if b.get("speaker", "narrator") not in ids | {"narrator"}:
            errs.append(f"beat {i}: unknown speaker {b['speaker']}")
        for a in b["actors"]:
            if a["id"] not in ids:
                errs.append(f"beat {i}: unknown actor {a['id']}")
    return errs
