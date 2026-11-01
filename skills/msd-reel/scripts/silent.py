#!/usr/bin/env python3
"""POC mode, no voice: build a silent wav and a synthetic transcript from the TTS script.

usage: silent.py N /path/script.txt [words_per_second=2.8]
writes $MSD_WORK/silent_dayN.wav and $MSD_WORK/episodes/dayN/transcript.json
then run as usual: scaffold.py N $MSD_WORK/silent_dayN.wav script.txt ; captions.py N ; edit ; build.sh N
The reel keeps its SFX but has no speech. Timing is paced by word count (about 2.8 words/s plus 0.3 s per
sentence, fits the Day 2 Gemini voice: 83.8 s real vs about 83 s here), so captions and nodes are only as realistic as that pace.
"""
import json, os, re, subprocess, sys

N = int(sys.argv[1])
SCRIPT = os.path.expanduser(sys.argv[2])
WPS = float(sys.argv[3]) if len(sys.argv) > 3 else 2.8
W = os.path.abspath(os.environ.get("MSD_WORK", "msd-work"))
D = f"{W}/episodes/day{N}"
os.makedirs(D, exist_ok=True)

lines = [l for l in open(SCRIPT).read().splitlines() if l.strip()]
body = re.sub(r"<[a-z_ ]+>", "", " ".join(lines[1:]))  # line 0 = style line
sents = [s.strip() for s in re.split(r"(?<=[.?!])\s+", body) if s.strip()]

t, words = 0.3, []
for s in sents:
    ws = s.split()
    d = len(ws) / WPS
    for i, w in enumerate(ws):
        words.append({"text": w, "start": round(t + d * i / len(ws), 2), "end": round(t + d * (i + 1) / len(ws), 2)})
    t += d + 0.3  # pause after every sentence

json.dump(words, open(f"{D}/transcript.json", "w"), indent=0)
out = f"{W}/silent_day{N}.wav"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono",
                "-t", f"{t:.2f}", out], check=True)
print(f"{len(sents)} sentences, {len(words)} words, {t:.1f}s -> {out}")
