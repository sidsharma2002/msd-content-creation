#!/usr/bin/env python3
"""resolve.py N  - spec.json + transcript.json -> script.txt + src/spec.resolved.json

The spec (episodes/dayN/spec.json) holds the whole episode: script text by role, node blocks, flow, cover.
Reveal times are written as cue phrases ("cue": "same key") taken from the SCRIPT; this aligns the script to the
word-level transcript (difflib) and turns every cue into a node-local time. Captions come from the script text
(correct spelling) with times from the transcript. Node starts are the first word of each node's script line.
"""
import copy, difflib, json, os, re, subprocess, sys

N = int(sys.argv[1])
W = os.path.abspath(os.environ.get("MSD_WORK", "msd-work"))
D = f"{W}/episodes/day{N}"
spec = json.load(open(f"{D}/spec.json"))
errors = []

ORD = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"]
ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()


def num2words(n):
    if n < 20: return ONES[n]
    if n < 100: return TENS[n // 10] + ("" if n % 10 == 0 else " " + ONES[n % 10])
    if n < 1000: return ONES[n // 100] + " hundred" + ("" if n % 100 == 0 else " " + num2words(n % 100))
    return num2words(n // 1000) + " thousand" + ("" if n % 1000 == 0 else " " + num2words(n % 1000))


def toks(text):
    out = []
    for m in re.finditer(r"[a-z0-9]+", text.lower()):
        w = m.group()
        out += num2words(int(w)).split() if w.isdigit() else [w]
    return out


# ---- script from roles
S = spec["script"]
steps = S["steps"]
n = len(steps)
lines = [("excited", S["hook"]), ("upbeat", S["question"]), ("confident", S["trap"]), ("confident", f"{ORD[n].capitalize()} steps.")]
step_line = []
for i, s in enumerate(steps):
    step_line.append(len(lines))
    lines.append(("confident", f"Step {ORD[i + 1]}. {s}"))
take_line = len(lines); lines.append(("excited", S["takeaway"]))
tease_line = len(lines); lines.append(("upbeat", S["teaser"]))
if S.get("cta"): lines.append(("upbeat", S["cta"]))
node_line = [0, 2] + step_line + [take_line, tease_line]
if len(spec["nodes"]) != len(node_line):
    sys.exit(f"spec has {len(spec['nodes'])} nodes, script implies {len(node_line)} (hook, trap, {n} steps, takeaway, teaser)")

style = spec.get("style", "Read as a confident senior mobile engineer teaching an interview answer: clear, energetic, brisk pace.")
script_txt = style + "\n\n" + "\n\n".join(f"<{t}> {x}" for t, x in lines) + "\n"
open(f"{D}/script.txt", "w").write(script_txt)
if "--script-only" in sys.argv:  # step 1 of the pipeline: script for TTS, no transcript needed yet
    print(f"script.txt: {sum(len(toks(x)) for _, x in lines)} words")
    sys.exit(0)

# ---- tokens + alignment to the transcript
S_tok, line_start = [], []
for _, x in lines:
    line_start.append(len(S_tok))
    S_tok += toks(x)
T_tok, T_s, T_e = [], [], []
for w in json.load(open(f"{D}/transcript.json")):
    parts = toks(w["text"]) or []
    for j, p in enumerate(parts):
        d = (w["end"] - w["start"]) / len(parts)
        T_tok.append(p); T_s.append(w["start"] + j * d); T_e.append(w["start"] + (j + 1) * d)
if not T_tok: sys.exit("transcript.json is empty")

sm = difflib.SequenceMatcher(None, S_tok, T_tok, autojunk=False)
s_start = [None] * len(S_tok)
s_end = [None] * len(S_tok)
matched = 0
for i, j, size in sm.get_matching_blocks():
    for k in range(size):
        s_start[i + k], s_end[i + k] = T_s[j + k], T_e[j + k]
        matched += 1
if matched < 0.75 * len(S_tok):
    errors.append(f"only {matched}/{len(S_tok)} script words matched the transcript: wrong wav, or the script changed after the voice was made")
i = 0
while i < len(S_tok):  # interpolate unmatched runs
    if s_start[i] is None:
        j = i
        while j < len(S_tok) and s_start[j] is None: j += 1
        a = s_end[i - 1] if i > 0 else 0.0
        b = s_start[j] if j < len(S_tok) else T_e[-1]
        m = j - i
        # ASR often drops the first word of a sentence ("Tomorrow:"): speech sits right before the next matched word, not after the previous one
        dur = min(b - a, 0.4 * m)
        begin = b - dur if i in line_start else a
        for k in range(m):
            s_start[i + k] = begin + dur * k / m
            s_end[i + k] = begin + dur * (k + 1) / m
        i = j
    else:
        i += 1

# ---- node starts / ranges
A = [spec.get("hookStart", 0.3)] + [round(s_start[line_start[node_line[k]]], 2) for k in range(1, len(node_line))]
rng = [(line_start[node_line[k]], line_start[node_line[k + 1]] if k + 1 < len(node_line) else len(S_tok)) for k in range(len(node_line))]


def find(cue, lo, hi, occ=0):
    ct = toks(cue)
    hits = [i for i in range(lo, hi - len(ct) + 1) if S_tok[i:i + len(ct)] == ct]
    return hits[occ] if len(hits) > occ else None


def walk(o, k):
    if isinstance(o, dict):
        if "cue" in o:
            lo, hi = rng[k]
            i = find(o["cue"], lo, hi, o.get("occ", 0))
            if i is None:
                errors.append(f"node {k}: cue \"{o['cue']}\" not found in this node's script: \"{' '.join(S_tok[lo:hi])}\"")
            else:
                o["at"] = round(max(0.0, s_start[i] - A[k] + o.get("dt", 0.0)), 2)
        for v in o.values(): walk(v, k)
    elif isinstance(o, list):
        for v in o: walk(v, k)


nodes = copy.deepcopy(spec["nodes"])
labels = ["INTERVIEW Q", "THE TRAP"] + [f"STEP {i + 1} / {n}" for i in range(n)] + ["TAKEAWAY", "NEXT"]
for k, nd in enumerate(nodes):
    if isinstance(nd["title"], list):
        nd["title"] = {"lines": nd["title"], "size": nd.get("titleSize")}
    nd["label"] = labels[k]
    walk(nd["blocks"], k)

# ---- captions: script sentences, transcript times
fixes = {"M S D": "MSD", **spec.get("captionFixes", {})}
caps, tok_i = [], 0
pending = None
for li, (_, x) in enumerate(lines):
    for sent in re.split(r"(?<=[.?!])\s+", x.strip()):
        nt = len(toks(sent))
        if nt == 0: continue
        a, b = s_start[tok_i], s_end[tok_i + nt - 1]
        tok_i += nt
        text = sent
        if pending:
            a, text, pending = pending[0], pending[1] + " " + sent, None
        if re.fullmatch(r"Step (one|two|three|four|five|six|seven|eight|nine|ten)\.", text):
            pending = (a, text)
            continue
        for old, new in fixes.items(): text = text.replace(old, new)
        caps.append([round(a, 2), round(b, 2), text])

wav = f"{D}/narration.wav"
if os.path.exists(wav):
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", wav]).decode())
else:
    dur = T_e[-1] + 0.5
res = {"day": N, "topic": spec["topic"], "tag": spec["tag"], "steps": n, "seconds": round(dur + 0.5, 1), "audio": f"msd_day{N}.wav",
       "starts": A, "nodes": nodes, "flow": spec["flow"], "cover": spec["cover"], "captions": caps}
os.makedirs(f"{D}/src", exist_ok=True)
json.dump(res, open(f"{D}/src/spec.resolved.json", "w"), indent=1)

print(f"script.txt: {len(S_tok)} words | matched {matched} | node starts {A} | {res['seconds']} s | {len(caps)} captions")
for e in errors: print("ERROR " + e)
sys.exit(1 if errors else 0)
