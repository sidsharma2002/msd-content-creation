#!/usr/bin/env python3
"""Voiceover for an MSD episode with the Gemini TTS API.

usage: tts.py N /path/script.txt [--voice V] [--style S] [--model M]
key: env GEMINI_API_KEY, else the first line of gemini_key.txt next to SKILL.md (private skill only, never print the key)
reads defaults from tts_settings.json next to SKILL.md (model, voice, style); flags and env
GEMINI_TTS_VOICE / GEMINI_TTS_STYLE / GEMINI_TTS_MODEL override them.
writes $MSD_WORK/tts_dayN.wav (24 kHz mono wav), then: scaffold.py N $MSD_WORK/tts_dayN.wav script.txt

The script file is the Phase 1 TTS script. Its first line (style prose) and the emotion tags
(<confident>, <upbeat>, <excited>, ...) are NOT sent: Gemini 3.8 TTS reads the text verbatim, delivery comes
from the style setting, and only vocal-event tags (<breath>, <sigh>, <short pause>, ...) are kept.
"""
import base64, json, os, re, sys, time, urllib.error, urllib.request

SKILL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cfg = json.load(open(f"{SKILL}/tts_settings.json"))
args = sys.argv[1:]
N, SCRIPT = int(args[0]), os.path.expanduser(args[1])

def opt(flag, env, key):
    if flag in args:
        return args[args.index(flag) + 1]
    return os.environ.get(env) or cfg[key]

VOICE = opt("--voice", "GEMINI_TTS_VOICE", "voice")
STYLE = opt("--style", "GEMINI_TTS_STYLE", "style")
MODEL = opt("--model", "GEMINI_TTS_MODEL", "model")
KEY = os.environ.get("GEMINI_API_KEY")
if not KEY and os.path.exists(f"{SKILL}/gemini_key.txt"):
    KEY = open(f"{SKILL}/gemini_key.txt").read().strip()
if not KEY:
    sys.exit("No Gemini key: set GEMINI_API_KEY or put the key in gemini_key.txt next to SKILL.md.")

KEEP = {"breath", "sigh", "cough", "laugh", "throat-clearing", "short pause", "long pause", "gasp", "sniff"}
lines = [l.strip() for l in open(SCRIPT).read().splitlines() if l.strip()]
text = " ".join(lines[1:])  # line 0 = style prose
text = re.sub(r"<([^<>]+)>", lambda m: m.group(0) if m.group(1).lower() in KEEP else "", text)
text = re.sub(r"\s+", " ", text).strip()

body = {
    "model": MODEL,
    "input": [{"type": "user_input", "content": [{
        "type": "text", "text": text,
        "annotations": [{"type": "speech_metadata", "style": STYLE}]}]}],
    "response_format": {"type": "audio"},
    "generation_config": {"speech_config": [{"voice": VOICE}]},
}
req = urllib.request.Request("https://generativelanguage.googleapis.com/v1beta/interactions",
                             data=json.dumps(body).encode(),
                             headers={"x-goog-api-key": KEY, "Content-Type": "application/json"})
for attempt in range(3):
    try:
        d = json.load(urllib.request.urlopen(req, timeout=180))
        break
    except urllib.error.HTTPError as e:
        msg = e.read()[:400].decode(errors="replace")
        if e.code in (429, 500, 503) and attempt < 2:
            time.sleep(5 * (attempt + 1))
            continue
        if "No matching speaker voice" in msg:
            msg += f"\nvoice '{VOICE}' does not exist for this key. List voices: GET /v1beta/voices?search=<name>; set it in tts_settings.json."
        sys.exit(f"HTTP {e.code}: {msg}")

audio = [c for s in d.get("steps", []) if s.get("type") == "model_output"
         for c in s.get("content", []) if c.get("type") == "audio"]
if not audio:
    sys.exit("no audio block in response: " + json.dumps(d)[:400])

W = os.path.abspath(os.environ.get("MSD_WORK", "msd-work"))
os.makedirs(W, exist_ok=True)
out = f"{W}/tts_day{N}.wav"
open(out, "wb").write(base64.b64decode(audio[-1]["data"]))
print(f"{len(text.split())} words, voice={VOICE} style={STYLE} model={MODEL} -> {out}")
