#!/usr/bin/env python3
"""Scaffold a new MSD episode from the Day 1 comps.

usage: scaffold.py N /path/to/narration.wav [/path/to/script.txt]

Work dir: $MSD_WORK (default ./msd-work, created by setup.sh).
Creates  episodes/dayN/{narration.wav, script.txt, src/{Ep,Flow,Cover,entry}.tsx, src/captions.json}
and copies the wav to public/msd_dayN.wav (the comps read it with staticFile).
"""
import os, shutil, subprocess, sys

N = int(sys.argv[1])
WAV = os.path.expanduser(sys.argv[2])
SCRIPT = os.path.expanduser(sys.argv[3]) if len(sys.argv) > 3 else None
if N < 2:
    sys.exit("N must be >= 2 (day 1 is the template, kept as-is)")

W = os.path.abspath(os.environ.get("MSD_WORK", "msd-work"))
T = f"{W}/templates"
D = f"{W}/episodes/day{N}"
SRC = f"{D}/src"
if not os.path.isdir(T):
    sys.exit(f"{T} missing, run scripts/setup.sh first")
if os.path.exists(SRC):
    sys.exit(f"{SRC} exists, refusing to overwrite")
os.makedirs(SRC)

dur = float(subprocess.check_output(
    ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", WAV]).decode())
secs = round(dur + 0.5, 1)

shutil.copy(WAV, f"{D}/narration.wav")
shutil.copy(WAV, f"{W}/public/msd_day{N}.wav")
if SCRIPT:
    shutil.copy(SCRIPT, f"{D}/script.txt")

def sub(text, pairs):
    for old, new in pairs:
        if old not in text:
            sys.exit(f"template changed, pattern missing: {old}")
        text = text.replace(old, new)
    return text

ep = open(f"{T}/MsdEp.tsx").read()
ep = sub(ep, [
    ('"./day1_captions.json"', '"./captions.json"'),
    ('"msd_day1.wav"', f'"msd_day{N}.wav"'),
    ("REEL_SECONDS = 67.4", f"REEL_SECONDS = {secs}"),
])
open(f"{SRC}/Ep.tsx", "w").write(ep)

shutil.copy(f"{T}/MsdFlow.tsx", f"{SRC}/Flow.tsx")

cv = open(f"{T}/MsdCover.tsx").read()
cv = sub(cv, [('day = "DAY 01"', f'day = "DAY {N:02d}"')])
open(f"{SRC}/Cover.tsx", "w").write(cv)

open(f"{SRC}/captions.json", "w").write("[]\n")

open(f"{SRC}/entry.tsx", "w").write(f'''import React from "react";
import {{ Composition, registerRoot }} from "remotion";
import {{ MsdEp, REEL_SECONDS }} from "./Ep";
import {{ MsdCover }} from "./Cover";
import {{ MsdFlow, FLOW_SECONDS }} from "./Flow";

registerRoot(() => (
  <>
    <Composition id="Msd-D{N}-Tall" component={{MsdEp}} width={{1080}} height={{1920}} fps={{30}} durationInFrames={{Math.round(REEL_SECONDS * 30)}} />
    <Composition id="Msd-D{N}-Wide" component={{MsdEp}} width={{1440}} height={{1080}} fps={{30}} durationInFrames={{Math.round(REEL_SECONDS * 30)}} />
    <Composition id="Msd-D{N}-Flow" component={{MsdFlow}} width={{1440}} height={{1080}} fps={{30}} durationInFrames={{Math.round(FLOW_SECONDS * 30)}} />
    <Composition id="Msd-D{N}-Cover" component={{MsdCover}} width={{1080}} height={{1920}} fps={{30}} durationInFrames={{1}} />
  </>
));
''')

print(f"wav {dur:.2f}s -> REEL_SECONDS {secs}")
print(f"created {SRC}: Ep.tsx Flow.tsx Cover.tsx entry.tsx captions.json")
print(f"next: transcribe.py {N} (or skip), captions.py {N}, then edit Ep.tsx (A, nodes, SFX), Flow.tsx, Cover.tsx")
