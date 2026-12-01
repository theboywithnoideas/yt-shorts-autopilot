"""Swap in new voice takes and stretch the plan to fit: python retime.py plan.json timings.json takes_dir prefix out_dir
takes_dir/<prefix>_NN.mp3 is line NN. Every frame time in the plan (shots, fx, captions, talk, army paths) is moved
with a piecewise-linear warp from the old line starts/ends to the new ones."""
import json, sys, pathlib, subprocess
import numpy as np, soundfile as sf

SR, LEAD, GAP = 48000, 0.35, 0.24


def decode(p):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.float32)
    nz = np.where(np.abs(a) > 0.01)[0]  # trim silence at the ends
    return a[max(0, nz[0] - 480): nz[-1] + 2400] if len(nz) else a


def main(plan_p, tim_p, takes, prefix, out):
    P, T = json.load(open(plan_p)), json.load(open(tim_p)); fps = P["fps"]; out = pathlib.Path(out); out.mkdir(parents=True, exist_ok=True)
    clips = [decode(pathlib.Path(takes) / f"{prefix}_{i:02d}.mp3") for i in range(len(T["lines"]))]
    old_total = P["durationInFrames"] / fps
    anchors_old, anchors_new, pieces, t = [0.0], [0.0], [np.zeros(int(LEAD * SR), np.float32)], LEAD
    for ln, c in zip(T["lines"], clips):
        anchors_old += [ln["start"], ln["end"]]; anchors_new += [t, t + len(c) / SR]
        pieces += [c, np.zeros(int(GAP * SR), np.float32)]; t += len(c) / SR + GAP
    tail = old_total - T["lines"][-1]["end"]; new_total = anchors_new[-1] + tail
    anchors_old.append(old_total); anchors_new.append(new_total)
    voice = np.concatenate(pieces); voice = np.pad(voice, (0, max(0, int(new_total * SR) - len(voice))))
    voice *= 0.89 / max(1e-6, np.abs(voice).max())
    sf.write(out / "voice.wav", voice, SR)
    W = lambda f: int(round(np.interp(f / fps, anchors_old, anchors_new) * fps))
    P["durationInFrames"] = int(round(new_total * fps))
    for s in P["shots"]:
        s["from"], s["to"] = W(s["from"]), W(s["to"])
        for e in s.get("fx", []): e["at"] = W(e["at"])
    P["shots"][-1]["to"] = P["durationInFrames"]
    for c in P.get("captions", []): c["from"], c["to"] = W(c["from"]), W(c["to"])
    # talk spans follow the new takes exactly: [speaker, first frame, last frame] of each cast line
    who = [b for b in json.load(open(pathlib.Path(plan_p).with_name("story.json")))["beats"]]
    P["talk"] = [[b["speaker"], int(anchors_new[1 + 2 * i] * fps), int(anchors_new[2 + 2 * i] * fps)] for i, b in enumerate(who) if b.get("speaker", "narrator") != "narrator"]
    for a in P["armies"]:
        for key in ("path", "losses"):
            if key in a: a[key] = [[W(f), v] for f, v in a[key]]
        for key in ("testudo", "fire"):
            if key in a: a[key] = [[W(x), W(y)] for x, y in a[key]]
    hop = SR // fps; n = P["durationInFrames"]
    amp = np.array([np.sqrt(np.mean(voice[i * hop:(i + 1) * hop] ** 2)) if i * hop < len(voice) else 0 for i in range(n)])
    P["amp"] = (amp / (amp.max() + 1e-9)).round(3).tolist()
    json.dump(P, open(out / "plan.json", "w"))
    print(f"old {old_total:.1f}s -> new {new_total:.1f}s")


if __name__ == "__main__":
    main(*sys.argv[1:6])
