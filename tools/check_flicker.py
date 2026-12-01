#!/usr/bin/env python3
"""Detect single-frame drops (A-B-A flicker) in a rendered MSD video.
usage: python3 check_flicker.py video.mp4   (exit 1 if any flicker found)
Needs ffmpeg + numpy (python3 -m pip install --break-system-packages numpy)."""
import subprocess, sys
import numpy as np

def probe(path):
    out = subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries",
                                   "stream=width,height,r_frame_rate", "-of", "csv=p=0", path], text=True).strip().split(",")
    w, h = int(out[0]), int(out[1]); n, d = out[2].split("/")
    return w, h, float(n) / float(d)

path = sys.argv[1]
w, h, fps = probe(path)
s = 480 / min(w, h) if w < h else 270 / h
sw, sh = int(round(w * s)), int(round(h * s))
raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={sw}:{sh},format=gray", "-f", "rawvideo", "-"])
a = np.frombuffer(raw, dtype=np.uint8).reshape(-1, sh, sw).astype(float)
bad = []
for i in range(1, len(a) - 1):
    ab = np.abs(a[i] - a[i - 1]).mean(); bc = np.abs(a[i + 1] - a[i]).mean(); ac = np.abs(a[i + 1] - a[i - 1]).mean()
    if ab > 0.8 and bc > 0.8 and ac < 0.4 * min(ab, bc):
        bad.append(round(i / fps, 2))
print(f"{path}: {len(a)} frames, {len(bad)} flicker frames {bad}")
sys.exit(1 if bad else 0)
