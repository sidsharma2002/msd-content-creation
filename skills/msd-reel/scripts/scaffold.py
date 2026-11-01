#!/usr/bin/env python3
"""scaffold.py N [narration.wav]  - prepare episodes/dayN for the spec-driven comps (idempotent).

Creates episodes/dayN/src/entry.tsx (three tiny compositions that read src/spec.resolved.json through lib/),
copies the wav to episodes/dayN/narration.wav and public/msd_dayN.wav. The episode itself is episodes/dayN/spec.json.
"""
import os, shutil, sys

N = int(sys.argv[1])
WAV = os.path.expanduser(sys.argv[2]) if len(sys.argv) > 2 else None
W = os.path.abspath(os.environ.get("MSD_WORK", "msd-work"))
D = f"{W}/episodes/day{N}"
if N < 2:
    sys.exit("N must be >= 2 (day 1 predates the spec format)")
if not os.path.isdir(f"{W}/lib"):
    sys.exit(f"{W}/lib missing, run scripts/setup.sh first")
os.makedirs(f"{D}/src", exist_ok=True)
os.makedirs(f"{D}/check", exist_ok=True)
if WAV:
    shutil.copy(WAV, f"{D}/narration.wav")
    shutil.copy(WAV, f"{W}/public/msd_day{N}.wav")
open(f"{D}/src/entry.tsx", "w").write(f'''import React from "react";
import {{ Composition, registerRoot }} from "remotion";
import {{ Episode }} from "../../../lib/Episode";
import {{ Flow, FLOW_SECONDS }} from "../../../lib/Flow";
import {{ Cover }} from "../../../lib/Cover";
import spec from "./spec.resolved.json";

const Ep: React.FC = () => <Episode spec={{spec}} />;
const Fl: React.FC = () => <Flow spec={{spec}} />;
const Cv: React.FC = () => <Cover spec={{spec}} />;
const frames = Math.round(spec.seconds * 30);

registerRoot(() => (
  <>
    <Composition id="Msd-D{N}-Tall" component={{Ep}} width={{1080}} height={{1920}} fps={{30}} durationInFrames={{frames}} />
    <Composition id="Msd-D{N}-Wide" component={{Ep}} width={{1440}} height={{1080}} fps={{30}} durationInFrames={{frames}} />
    <Composition id="Msd-D{N}-Flow" component={{Fl}} width={{1440}} height={{1080}} fps={{30}} durationInFrames={{Math.round(FLOW_SECONDS * 30)}} />
    <Composition id="Msd-D{N}-Cover" component={{Cv}} width={{1080}} height={{1920}} fps={{30}} durationInFrames={{1}} />
  </>
));
''')
print(f"scaffolded {D} (entry.tsx" + (", narration.wav" if WAV else "") + ")")
