#!/usr/bin/env python3
"""Decide the next MSD episode: day number, topic, series, part, teaser.

No state file is kept. History is derived from the state repo (msd-content):
every dayN/spec.json has a "topic". Topics without a spec.json (old days) go in the
"## Already done" section of prompts/msd_topics.md.

usage:
  python3 -I used_topics.py --state /home/claude/msd-content --topics /home/claude/msd-content-creation/prompts/msd_topics.md
  optional: --force "Exact topic title"   (use this topic now, ignoring the queue order; still reports series/part if found)

prints one JSON object. Fields:
  day            next day number (highest dayN folder in the state repo + 1)
  source         "queue" | "auto" | "forced"
  topic          exact title to write into spec.json "topic" (null when source is auto)
  series, tag, part, total   from the queue block (null when auto)
  teaser         next unused topic after this one (null if none: pick one yourself, from the topic map)
  used           every topic already made (spec.json topics + "Already done")
  used_tags      tag -> count, for balancing when source is auto
  possible_duplicates   queue titles that look like a used topic but are not an exact match: review these
"""
import argparse, glob, json, os, re, sys


def norm(s):
    return re.sub(r"[^a-z0-9]+", "", s.lower())


def read_state(state):
    days, used, tags = [], [], {}
    for p in glob.glob(os.path.join(state, "day*")):
        m = re.fullmatch(r"day(\d+)", os.path.basename(p))
        if m and os.path.isdir(p):
            days.append(int(m.group(1)))
            sp = os.path.join(p, "spec.json")
            if os.path.isfile(sp):
                try:
                    d = json.load(open(sp, encoding="utf-8"))
                except Exception:
                    continue
                if d.get("topic"):
                    used.append(d["topic"].strip())
                if d.get("tag"):
                    tags[d["tag"]] = tags.get(d["tag"], 0) + 1
    return max(days) if days else 0, used, tags


def parse_topics(path):
    """returns (series list [{name, tag, items[]}], done list)"""
    series, done, cur, mode = [], [], None, None
    for raw in open(path, encoding="utf-8").read().splitlines():
        line = raw.strip()
        if not line or line.startswith("<!--") or line.startswith(">") or line.startswith("#!"):
            continue
        h = re.match(r"^##\s+(.*)$", line)
        if h:
            title = h.group(1).strip()
            if title.lower().startswith("series:"):
                body = title.split(":", 1)[1]
                name, _, tag = (p.strip() for p in body.partition("|"))
                cur = {"name": name, "tag": tag or name.upper().replace(" ", "-"), "items": []}
                series.append(cur)
                mode = "series"
            elif title.lower().startswith("already done"):
                mode, cur = "done", None
            else:
                mode, cur = None, None
            continue
        if line.startswith("#"):
            continue
        item = re.sub(r"^(\d+[.)]|[-*])\s*", "", line).split(" | ")[0].strip()
        if not item:
            continue
        if mode == "series" and cur is not None:
            cur["items"].append(item)
        elif mode == "done":
            done.append(item)
    return series, done


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--state", required=True)
    ap.add_argument("--topics", required=True)
    ap.add_argument("--force")
    a = ap.parse_args()

    last_day, used_spec, tags = read_state(a.state)
    series, done = parse_topics(a.topics)
    used = used_spec + [d for d in done if norm(d) not in {norm(u) for u in used_spec}]
    used_n = {norm(u) for u in used}

    flat = [(s, i, t) for s in series for i, t in enumerate(s["items"])]
    unused = [(s, i, t) for s, i, t in flat if norm(t) not in used_n]

    dup = []
    for s, i, t in unused:
        n = norm(t)
        for u in used:
            un = norm(u)
            if n and un and (n in un or un in n):
                dup.append({"queue": t, "similar_to_used": u})
                break

    out = {"day": last_day + 1, "source": "auto", "topic": None, "series": None, "tag": None,
           "part": None, "total": None, "teaser": None, "used": used, "used_tags": tags,
           "possible_duplicates": dup}

    pick = None
    if a.force:
        out["source"], out["topic"] = "forced", a.force.strip()
        for s, i, t in flat:
            if norm(t) == norm(a.force):
                pick = (s, i, t)
                break
    elif unused:
        pick = unused[0]
        out["source"] = "queue"

    if pick:
        s, i, t = pick
        out.update({"topic": t, "series": s["name"], "tag": s["tag"], "part": i + 1, "total": len(s["items"])})
        rest = [x for x in unused if x[2] != t]
        after = [x for x in rest if (x[0] is s and x[1] > i)] or rest
        if after:
            out["teaser"] = after[0][2]

    json.dump(out, sys.stdout, indent=2)
    print()


if __name__ == "__main__":
    main()
