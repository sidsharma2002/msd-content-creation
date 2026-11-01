#!/usr/bin/env python3
"""Word-level transcript of episodes/dayN/narration.wav -> episodes/dayN/transcript.json
([{text,start,end}, ...], what captions.py reads).

usage: transcribe.py N
Uses `hyperframes transcribe` if installed, else faster-whisper (model $WHISPER_MODEL, default base.en).
If neither exists it exits 2.
"""
import json, os, shutil, subprocess, sys

N = int(sys.argv[1])
D = os.path.abspath(os.environ.get("MSD_WORK", "msd-work")) + f"/episodes/day{N}"

if shutil.which("hyperframes"):
    subprocess.run(["hyperframes", "transcribe", "narration.wav"], cwd=D, check=True)
else:
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        print("no hyperframes and no faster-whisper (pip install faster-whisper).")
        sys.exit(2)
    model = WhisperModel(os.environ.get("WHISPER_MODEL", "base.en"), compute_type="int8")
    import numpy as np  # decode with ffmpeg ourselves: faster-whisper's PyAV loader breaks on some Python/av combos
    pcm = subprocess.check_output(["ffmpeg", "-v", "error", "-i", f"{D}/narration.wav", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"])
    segs, _ = model.transcribe(np.frombuffer(pcm, dtype=np.float32), word_timestamps=True)
    words = [{"text": w.word.strip(), "start": round(w.start, 2), "end": round(w.end, 2)}
             for s in segs for w in s.words]
    json.dump(words, open(f"{D}/transcript.json", "w"), indent=0)
print(f"wrote {D}/transcript.json")
