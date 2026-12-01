"""Private style study of a reference Short: motion numbers in the clear, frames only encrypted to Claude's key.
python tools/ref_study.py <url> <pubkey_b64>   -> samples/report.json, samples/frames.enc, samples/key.enc"""
import base64, json, pathlib, subprocess, sys, tempfile
import cv2, numpy as np
url, pub = sys.argv[1], base64.b64decode(sys.argv[2])
OUT = pathlib.Path("samples"); OUT.mkdir(exist_ok=True)
tmp = pathlib.Path(tempfile.mkdtemp()); vid = tmp / "v.mp4"
subprocess.run(["yt-dlp", "-f", "bv*[height<=1920]+ba/b", "--merge-output-format", "mp4", "-o", str(vid), url], check=True)
cap = cv2.VideoCapture(str(vid)); fps = cap.get(cv2.CAP_PROP_FPS) or 30
frames, prev, rows, hist_prev = tmp / "frames", None, [], None; frames.mkdir()
orb = cv2.ORB_create(1500); i = 0
while True:
    ok, fr = cap.read()
    if not ok: break
    small = cv2.resize(fr, (360, 640)); gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
    h = cv2.calcHist([cv2.cvtColor(small, cv2.COLOR_BGR2HSV)], [0, 1], None, [32, 16], [0, 180, 0, 256]); cv2.normalize(h, h)
    cut = hist_prev is not None and cv2.compareHist(hist_prev, h, cv2.HISTCMP_BHATTACHARYYA) > 0.35
    hist_prev = h
    m = {"f": i, "t": round(i / fps, 3), "cut": bool(cut)}
    if prev is not None and not cut:
        k1, d1 = orb.detectAndCompute(prev, None); k2, d2 = orb.detectAndCompute(gray, None)
        if d1 is not None and d2 is not None and len(k1) > 20 and len(k2) > 20:
            mt = sorted(cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True).match(d1, d2), key=lambda x: x.distance)[:400]
            if len(mt) > 15:
                A, _ = cv2.estimateAffinePartial2D(np.float32([k1[x.queryIdx].pt for x in mt]), np.float32([k2[x.trainIdx].pt for x in mt]), method=cv2.RANSAC)
                if A is not None:
                    sc = float(np.hypot(A[0, 0], A[1, 0])); m.update(dx=round(float(A[0, 2]) * 3, 2), dy=round(float(A[1, 2]) * 3, 2), zoom=round(sc - 1, 5), rot=round(float(np.degrees(np.arctan2(A[1, 0], A[0, 0]))), 3))
    hsv = cv2.cvtColor(small, cv2.COLOR_BGR2HSV); m.update(luma=round(float(gray.mean() / 255), 3), sat=round(float(hsv[..., 1].mean() / 255), 3))
    rows.append(m); prev = gray
    if i % 3 == 0: cv2.imwrite(str(frames / f"{i:05d}.jpg"), cv2.resize(fr, (540, 960)), [cv2.IMWRITE_JPEG_QUALITY, 80])
    i += 1
cuts = [r["t"] for r in rows if r["cut"]]
json.dump({"fps": fps, "frames": i, "cuts": cuts, "rows": rows}, open(OUT / "report.json", "w"))
subprocess.run(["ffmpeg", "-v", "error", "-i", str(vid), "-vn", "-ac", "1", "-ar", "24000", "-b:a", "64k", str(frames / "audio.mp3")], check=True)
subprocess.run(f"tar czf {tmp}/f.tgz -C {frames} .", shell=True, check=True)
(tmp / "pub.pem").write_bytes(pub)
subprocess.run(f"openssl rand -hex 32 > {tmp}/k && openssl enc -aes-256-cbc -pbkdf2 -in {tmp}/f.tgz -out {OUT}/frames.enc -pass file:{tmp}/k && openssl pkeyutl -encrypt -pubin -inkey {tmp}/pub.pem -in {tmp}/k -out {OUT}/key.enc", shell=True, check=True)
print("cuts", len(cuts), "frames", i)
