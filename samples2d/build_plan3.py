"""Romans v3 plan: shots cut on word boundaries (~2 s each), Ricks-style captions, punch zooms, army timeline.
python build_plan3.py lines.json takes_dir picks.json words.json out_dir
picks.json = ["t1_00.mp3", ...] (one take per line). Writes out_dir/voice.wav + plan.json."""
import json, sys, pathlib, re, subprocess, difflib
import numpy as np, soundfile as sf

SR, FPS, LEAD, GAP, TAIL = 48000, 30, 0.25, 0.18, 1.2

# Per line: shots in order. (type, target, extras)
C, S = "cast:cent", "cast:sarge"
SHOTS = [
    [("top", "army:roman", {"open": 1}), ("aerial", "army:roman", {}), ("low", "army:marine", {"fx": "flash@Unlimited"})],
    [("close", C, {}), ("medium", C, {"pose": {"arm": 1}, "roll": -4})],
    [("low", S, {"roll": 4}), ("aerial", "battle", {})],
    [("medium", C, {"pose": {"arm": 2, "pilum": 1}, "fx": "question@javelin|spear"}), ("wide", "army:roman", {})],
    [("aerial", "battle", {}), ("medium", "battle", {"roll": -3})],
    [("low", C, {"pose": {"shieldUp": 1, "brow": 1}, "fx": "exclaim@Testudo", "roll": 5})],
    [("wide", "army:roman", {}), ("top", "army:roman", {}), ("medium", "army:roman", {"fx": "bang@wood"})],
    [("close", S, {"fx": "sweat@still", "roll": 3})],
    [("aerial", "army:roman", {}), ("medium", "battle", {}), ("top", "army:roman", {})],
    [("medium", S, {}), ("close", S, {"fx": "zzz@not", "light": "dusk"})],
    [("aerial", "battle", {"light": "night"}), ("medium", "battle", {"light": "night", "roll": -3}), ("low", "army:marine", {"light": "night", "fx": "shake@coming"})],
    [("wide", "prop", {"light": "night"}), ("medium", "prop", {"light": "night", "fx": "dust@wall"})],
    [("low", "army:marine", {"light": "night", "fx": "shake@Rifles", "roll": 4}), ("medium", "army:marine", {"light": "night"})],
    [("top", "battle", {"light": "golden"}), ("aerial", "battle", {"light": "golden"})],
    [("close", C, {"light": "golden", "pose": {"worried": 1}}), ("medium", C, {"light": "golden", "pose": {"arm": 2}, "fx": "question@join"})],
    [("close", S, {"light": "golden"}), ("medium", S, {"light": "golden", "pose": {"crayon": 1}})],
]
KEY = re.compile(r"^([\d,]+|ten|thousand|forty|unlimited|ammo|who|wins|five|minutes|half|kilometre|thirty|spear|hundred|gunfire|testudo|shields|turtle|wood|leather|still|machines|armour|twist|not|keep|night|wall|rifles|walls|sunrise|home|win|crayons)$", re.I)


def decode(p):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.float32); nz = np.where(np.abs(a) > 0.01)[0]
    s0 = max(0, nz[0] - 480) if len(nz) else 0
    return a[s0: nz[-1] + 2400] if len(nz) else a, s0 / SR


def main(lines_p, takes, picks_p, words_p, out):
    spec, picks, W = json.load(open(lines_p)), json.load(open(picks_p)), json.load(open(words_p))
    for k, ws in W.items():  # whisper splits "10,000" into "10" ",000": glue such pieces back on
        m = []
        for w in ws:
            if m and re.match(r"^[,'.]?\d|^'|^-", w[0]) and re.search(r"\d$|\w$", m[-1][0]) and w[0][0] in ",'-": m[-1] = [m[-1][0] + w[0], m[-1][1], w[2]]
            else: m.append(list(w))
        W[k] = m
    out = pathlib.Path(out); out.mkdir(parents=True, exist_ok=True)
    pieces, t, L = [np.zeros(int(LEAD * SR), np.float32)], LEAD, []
    for i, (who, emo, text) in enumerate(spec["lines"]):
        a, trim = decode(pathlib.Path(takes) / picks[i])
        ws = [[w, max(0.0, s - trim) + t, max(0.0, e - trim) + t] for w, s, e in W[picks[i]]]
        toks, pos = re.findall(r"[\w'’-]+[,.?!…]*", text), 0  # spell-check whisper against the script, keep its digits
        for w in ws:
            if re.search(r"\d", w[0]): continue
            core = lambda x: re.sub(r"[^a-z']", "", x.lower())
            best = max(range(pos, min(len(toks), pos + 4)), key=lambda j: difflib.SequenceMatcher(None, core(w[0]), core(toks[j])).ratio(), default=None)
            if best is not None and difflib.SequenceMatcher(None, core(w[0]), core(toks[best])).ratio() > 0.55: w[0], pos = toks[best], best + 1
            else: w += ["?", pos]
        k = 0  # runs of words whisper misheard become the script word they stand for
        while k < len(ws):
            if len(ws[k]) > 3:
                j = k
                while j + 1 < len(ws) and len(ws[j + 1]) > 3: j += 1
                nums = {"one","two","three","four","five","ten","twenty","thirty","forty","fifty","hundred","thousand"}
                cand = [x for x in toks[ws[k][4]:] if x.lower().strip(",.?!") not in nums]
                ws[k:j + 1] = [[cand[0] if cand else ws[k][0], ws[k][1], ws[j][2]]]
            k += 1
        for w in ws: del w[3:]
        L.append({"who": who, "start": t, "end": t + len(a) / SR, "words": ws})
        pieces += [a, np.zeros(int(GAP * SR), np.float32)]; t += len(a) / SR + GAP
    total = t + TAIL
    voice = np.concatenate(pieces); voice = np.pad(voice, (0, int(total * SR) - len(voice))); voice *= 0.89 / np.abs(voice).max()
    sf.write(out / "voice.wav", voice, SR)
    F = lambda x: int(round(x * FPS))
    shots, captions, punch, talk = [], [], [], []
    for i, ln in enumerate(L):
        a = 0 if i == 0 else F(ln["start"] - 0.06); b = F(L[i + 1]["start"] - 0.06) if i + 1 < len(L) else F(total)
        n = len(SHOTS[i]); cuts = [a]
        for k in range(1, n):  # cut at the word boundary nearest an even split
            target = ln["start"] + (ln["end"] - ln["start"]) * k / n
            w = min(ln["words"], key=lambda w: abs(w[1] - target)) if ln["words"] else None
            cuts.append(F(w[1] - 0.03) if w else F(target))
        cuts.append(b)
        for k, (typ, tgt, ex) in enumerate(SHOTS[i]):
            s = {"from": cuts[k], "to": cuts[k + 1], "camera": {"type": typ, "target": tgt}, "fx": [], "line": i}
            for key in ("pose", "roll", "light", "open"):
                if key in ex: s[key] = ex[key]
            if "fx" in ex:
                kind, word = ex["fx"].split("@")
                hit = next((w for w in ln["words"] if re.search(word, w[0], re.I)), None)
                s["fx"].append({"kind": kind, "at": F(hit[1]) if hit else cuts[k] + 6, "target": tgt})
            shots.append(s)
        # Ricks captions: 1-3 words, break on punctuation, keywords yellow
        grp = []
        for j, (w, s0, e0) in enumerate(ln["words"]):
            if not grp: gs = s0
            grp.append([w.strip(",.?!…"), bool(KEY.match(re.sub(r"'?s?$", "", w.strip(",.?!…")) ) or KEY.match(w.strip(",.?!…")))])
            end = len(grp) >= 3 or re.search(r"[,.?!…]$", w) or j == len(ln["words"]) - 1
            if end:
                nxt = ln["words"][j + 1][1] if j + 1 < len(ln["words"]) else ln["end"] + 0.15
                captions.append({"from": F(gs), "to": F(nxt), "w": grp}); grp = []
            if KEY.match(re.sub(r"'?s?$", "", w.strip(",.?!…")) ) or KEY.match(w.strip(",.?!…")) and w.strip(",.?!…").isupper() is False: punch.append(F(s0))
        if ln["who"] != "narrator": talk.append([ln["who"], F(ln["start"]), F(ln["end"])])
    lt = "day"
    for s in shots:
        if "light" in s: lt = s["light"]
        else: s["light"] = lt if lt != "dusk" else "day"
    ls = lambda i: F(L[i]["start"])
    armies = [
        {"side": "roman", "path": [[0, -75], [ls(2), -75], [ls(5), -66], [ls(8), -55], [ls(10), -48], [ls(12), -30], [ls(13), -26], [ls(14), -32], [F(total), -60]],
         "losses": [[ls(6), 0], [ls(8), 0.12], [ls(11), 0.25], [ls(13), 0.42], [ls(14), 0.48]], "testudo": [[ls(5) + 12, ls(9)]]},
        {"side": "marine", "path": [[0, 10]], "fire": [[ls(2), ls(9)], [ls(10), ls(13)]]},
    ]
    hop = SR // FPS; n = F(total)
    amp = np.array([np.sqrt(np.mean(voice[k * hop:(k + 1) * hop] ** 2)) for k in range(n)])
    plan = {"fps": FPS, "durationInFrames": n, "width": 1080, "height": 1920, "shots": shots, "captions": captions, "punch": sorted(set(punch)),
            "talk": talk, "armies": armies, "wall": [ls(11) + 6, ls(12) - 6], "amp": (amp / (amp.max() + 1e-9)).round(3).tolist(), "lines": L}
    json.dump(plan, open(out / "plan.json", "w"))
    print(f"{total:.1f}s, {len(shots)} shots, avg {total / len(shots):.2f}s, {len(captions)} captions")


if __name__ == "__main__":
    main(*sys.argv[1:6])
