#!/usr/bin/env bash
# usage: setup.sh      (run once per chat/sandbox)
# Creates the work dir ($MSD_WORK, default ./msd-work), copies templates + SFX, installs Remotion,
# downloads the headless browser, and reports what is missing.
set -uo pipefail
S="$(cd "$(dirname "$0")/.." && pwd)"
W="${MSD_WORK:-$PWD/msd-work}"
mkdir -p "$W/episodes" "$W/public"
cp -n "$S/package.json" "$W/"
cp -Rn "$S/public/." "$W/public/"
mkdir -p "$W/lib"
cp -R "$S/lib/." "$W/lib/"   # always refresh: lib is shared code, not per-episode
cp -f "$S/scripts/preview.mjs" "$W/preview.mjs"
cd "$W"

ok=1
for t in node npm ffmpeg ffprobe python3; do
  command -v $t >/dev/null || { echo "MISSING: $t"; ok=0; }
done
[ $ok = 1 ] || { echo "install the missing tools first, then re-run"; exit 1; }

[ -x node_modules/.bin/remotion ] || npm install --no-audit --no-fund --loglevel=error || { echo "FAILED: npm install (network to npm blocked?)"; exit 1; }
./node_modules/.bin/remotion browser ensure 2>&1 | tail -3 || echo "FAILED: remotion browser ensure (chromium download blocked?)"

echo "--- fonts (comps ask for Inter / SF Pro / Helvetica Neue / Arial and SF Mono / Menlo)"
if command -v fc-match >/dev/null; then
  echo "sans -> $(fc-match 'Helvetica Neue')   mono -> $(fc-match 'Menlo')"
else
  echo "fc-match not found, cannot check fonts"
fi
echo "--- transcription"
if command -v hyperframes >/dev/null; then echo "hyperframes: yes"
elif python3 -c "import faster_whisper" 2>/dev/null; then echo "faster-whisper: yes"
else echo "none (try: pip install faster-whisper). Needed for captions."; fi
if [ -n "${GEMINI_API_KEY:-}" ] || [ -s "$S/gemini_key.txt" ]; then echo "Gemini key: present (tts.py can run)"; else echo "Gemini key: missing (put it in gemini_key.txt, or the user supplies a wav)"; fi
echo "work dir: $W"
