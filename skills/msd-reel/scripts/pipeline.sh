#!/usr/bin/env bash
# usage: pipeline.sh N [--wav file.wav] [--silent] [--build]
# One command from episodes/dayN/spec.json to the review image:
#   setup (once) -> script.txt -> voice (tts.py, or --wav, or --silent POC) -> transcript -> cue timing -> lint -> preview.png
# --build also renders the finals (slow) and drafts captions.md + series log. Stops with a short message at the first problem.
set -uo pipefail
S="$(cd "$(dirname "$0")" && pwd)"
N=$1; shift
WAV=""; SILENT=0; BUILD=0
while [ $# -gt 0 ]; do case $1 in --wav) WAV=$2; shift 2;; --silent) SILENT=1; shift;; --build) BUILD=1; shift;; *) echo "unknown arg $1"; exit 2;; esac; done
export MSD_WORK="${MSD_WORK:-$PWD/msd-work}"
W=$MSD_WORK; D=$W/episodes/day$N
[ -f "$D/spec.json" ] || { echo "write $D/spec.json first (see reference/day4_spec.json)"; exit 1; }
step() { echo "== $*"; }

step setup
bash "$S/setup.sh" > "$W/setup.log" 2>&1 || { tail -5 "$W/setup.log"; exit 1; }
step script
python3 "$S/resolve.py" $N --script-only || exit 1

if [ -f "$D/transcript.json" ] && [ -f "$D/narration.wav" ] && [ -z "$WAV" ] && [ $SILENT = 0 ]; then
  step "voice + transcript already exist, reusing (delete narration.wav and transcript.json to redo)"
  python3 "$S/scaffold.py" $N || exit 1
else
  if [ $SILENT = 1 ]; then
    step "silent POC voice"
    python3 "$S/silent.py" $N "$D/script.txt" || exit 1
    WAV="$W/silent_day$N.wav"
  elif [ -z "$WAV" ]; then
    step "voice (Gemini TTS)"
    python3 "$S/tts.py" $N "$D/script.txt" || exit 1
    WAV="$W/tts_day$N.wav"
  fi
  python3 "$S/scaffold.py" $N "$WAV" || exit 1
  if [ $SILENT = 0 ]; then
    step transcript
    python3 "$S/transcribe.py" $N 2>&1 | tail -2
    [ -f "$D/transcript.json" ] || { echo "no transcript (pip install faster-whisper --break-system-packages)"; exit 1; }
  fi
fi
step "cue timing"
python3 "$S/resolve.py" $N || exit 1
step lint
bash "$S/lint.sh" $N || { echo "fix spec.json (or rerun: pipeline.sh $N)"; exit 1; }
step preview
(cd "$W" && node preview.mjs $N 2>&1 | tail -3) || exit 1
if [ $BUILD = 1 ]; then
  step build
  bash "$S/build.sh" $N || exit 1
  python3 "$S/finish.py" $N
fi
echo "== done. Look at $D/check/review.png"
