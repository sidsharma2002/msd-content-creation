#!/usr/bin/env python3
"""finish.py N - draft captions.md from the spec (edit if needed) and add the day to reference/series_log.md.

Uses spec.script (hook, question, trap, steps, takeaway, teaser) and spec.social
{insta_cta, linkedin_cta, hashtags_insta, hashtags_linkedin, topic_line, teaser_line}. Never overwrites an existing captions.md.
"""
import json, os, re, sys

N = int(sys.argv[1])
W = os.path.abspath(os.environ.get("MSD_WORK", "msd-work"))
D = f"{W}/episodes/day{N}"
spec = json.load(open(f"{D}/spec.json"))
S, so = spec["script"], spec.get("social", {})
steps = S["steps"]
n = len(steps)
plain = lambda s: re.sub(r"\s+", " ", s).strip()
teaser = so.get("teaser_line") or re.sub(r"^Tomorrow:?\s*", "", S["teaser"]).rstrip(".")
insta_cta = so.get("insta_cta", "Save this reel for your next interview.")
li_cta = so.get("linkedin_cta", "Save this post for your next interview.")
trap = re.sub(r"^The trap:?\s*", "", S["trap"])

out = f"# Day {N} captions (DRAFT from the script: check wording, then post)\n\n## Instagram (reel_9x16.mp4, cover.png)\n\n{S['hook']}\n\n{S['question']} The trap: {trap}\nHere is the {n} step version:\n\n"
out += "\n".join(f"{i + 1}. {plain(x)}" for i, x in enumerate(steps))
out += f"\n\n{S['takeaway']}\n\nTomorrow: {teaser}.\n\n{insta_cta}\n\nAI voice used.\n\n{so.get('hashtags_insta', '#mobilesystemdesign #systemdesign #androiddev #iosdev #mobiledev #techinterview #softwareengineer #interviewprep')}\n\n"
out += f"## LinkedIn (linkedin_4x3.mp4, linkedin_thumb.png, flow_4x3.gif)\n\nInterview question: {S['question'][0].lower() + S['question'][1:]}\n\nThe common first answer: {trap}\n\nThe version that holds up has {n} steps:\n\n"
out += "\n".join(f"{i + 1}. {plain(x)}" for i, x in enumerate(steps))
out += f"\n\nThe line to say out loud in the interview: {S['takeaway'][0].lower() + S['takeaway'][1:]}\n\nTomorrow I will cover {teaser}.\n\n{li_cta}\n\nI am posting one mobile system design concept every day.\n\n{so.get('hashtags_linkedin', '#MobileSystemDesign #SystemDesign #AndroidDev #iOSDev #SoftwareEngineering #TechInterviews')}\n"
p = f"{D}/captions.md"
if os.path.exists(p):
    print("captions.md exists, left as is")
else:
    open(p, "w").write(out)
    print("wrote captions.md (draft)")

log = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "reference", "series_log.md")
try:
    s = open(log).read()
    if not re.search(rf"^\| {N} \|", s, re.M):
        row = f"| {N} | {spec['topic']} | {spec['tag']} | {teaser} |\n"
        s = re.sub(r"\n\nNext up:.*\n?$", "\n", s.rstrip("\n") + "\n") if "Next up:" in s else s
        s = s.rstrip("\n") + "\n" + row + f"\nNext up: Day {N + 1}, {teaser}.\n"
        open(log, "w").write(s)
        print("series_log.md updated")
except OSError as e:
    print(f"series_log.md not writable ({e}); add this line yourself: | {N} | {spec['topic']} | {spec['tag']} | {teaser} |")
