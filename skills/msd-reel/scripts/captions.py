#!/usr/bin/env python3
"""Sentence captions for an MSD episode.

usage: captions.py N      reads episodes/dayN/transcript.json  ([{text,start,end}, ...], from transcribe.py)
writes episodes/dayN/src/captions.json  ([[start, end, text], ...])
prints the numbered sentences so node start times (A in Ep.tsx) can be picked from them.
A bare "Step 3." sentence is merged into the sentence after it.
"""
import json, os, re, sys

N = int(sys.argv[1])
D = os.path.abspath(os.environ.get("MSD_WORK", "msd-work")) + f"/episodes/day{N}"


def from_transcript():
    words = json.load(open(f"{D}/transcript.json"))
    segs, cur = [], []
    for w in words:
        cur.append(w)
        if re.search(r"[.?!]$", w["text"]):
            segs.append(cur)
            cur = []
    if cur:
        segs.append(cur)
    return [(s[0]["start"], s[-1]["end"], " ".join(w["text"] for w in s)) for s in segs]


segs = from_transcript()

out, pending = [], None
for start, end, text in segs:
    if pending:
        start, text, pending = pending[0], pending[1] + " " + text, None
    if re.fullmatch(r"Step (\d+|one|two|three|four|five|six)\.", text, re.I):
        pending = (start, text)
        continue
    out.append([round(start, 2), round(end, 2), text])

os.makedirs(f"{D}/src", exist_ok=True)
json.dump(out, open(f"{D}/src/captions.json", "w"), indent=0)
for i, (a, b, t) in enumerate(out):
    print(f"{i:2d}  {a:6.2f}-{b:6.2f}  {t}")
print(f"{len(out)} captions, last end {out[-1][1]}")
