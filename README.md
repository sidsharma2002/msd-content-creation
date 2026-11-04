# msd-content-creation

Instructions, topic queue and helper for the unattended Mobile System Design (MSD) scheduled task.
The `msd-reel` skill (in `skills/msd-reel`) renders the episode. Everything about WHAT to make and HOW to word it lives in `prompts/`.

## Two repos

| repo | branch | holds |
|---|---|---|
| `msd-content-creation` (this one) | `master` | skill, prompts, topic queue, helper. You edit it. |
| `msd-content` | `main` | output only: `dayN/reel.mp4`, `linkedin.mp4`, `cover.png`, `linkedin_thumb.png`, `captions.md`, `spec.json`. The task writes it. |

## Files you edit

| file | change it to |
|---|---|
| `prompts/msd_topics.md` | add topics or whole series, reorder, start a new series |
| `prompts/msd_format.md` | change hooks, script tone, number of steps, CTA rules, caption layout, hashtags, one-off overrides |
| `prompts/msd_task.md` | change the pipeline steps (hosting, Buffer channels, scheduling mode, report) |

Push to `master`. The next run picks it up. No scheduled task edit, no skill upload.

## How a run works

1. Task prompt (short pointer, see below) clones this repo and reads `prompts/msd_task.md`.
2. `tools/used_topics.py` reads `msd-content/dayN/spec.json` (every episode's `topic`) and `prompts/msd_topics.md`, then prints JSON: the day number, the topic, series, part x of y, the teaser.
3. Task reads `prompts/msd_format.md`, loads the `msd-reel` skill WITHOUT its interactive discussion steps, writes `spec.json`, renders with Gemini voice.
4. Task copies the files into `msd-content/dayN/` and pushes, verifies the URLs.
5. Task posts to Buffer: Instagram reel and LinkedIn video, both `addToQueue`, `isAiGenerated:false`.
6. Task reports in short caveman style.

## Topic queue (how "already made" is known)

- No marker, no state file. A topic is used when some `msd-content/dayN/spec.json` has the same `topic` title.
- The task writes the queue title into `spec.json` word for word, so the match is exact.
- Series run one at a time, top to bottom. First series with an unused topic is active; its first unused topic is next. Finished series are skipped automatically.
- The teaser of an episode is the next unused topic in the same series. Last topic of a series teases the first topic of the next series.
- "Part x of y" is the topic's position in its block.
- Queue empty: the task picks a topic itself (source `auto`), balanced by tag.
- Topics made before the state repo had spec files go under `## Already done` in `msd_topics.md`.
- Same topic again: give it a NEW title (new angle). Same title is treated as used.

### Add a series
Paste at the bottom of `prompts/msd_topics.md`:
```
## Series: Payments on mobile | PAYMENTS
1. Idempotent payment requests
2. Checkout state machine
```
Move it to the top to run it next.

### Run one topic now
In `msd_format.md` set `force_topic: <exact title>`. Remove it after one run, or it repeats.

### Pause
Disable the scheduled task. Nothing else needed.

## Scheduled task prompt (V2)

```
Unattended job, nobody is watching, never ask questions.
Get the instructions repo sidsharma2002/msd-content-creation (public, branch master): if it is not in the session, call add_repo (owner sidsharma2002, repo msd-content-creation, access read), then ONE shallow clone: git clone --depth 1 https://github.com/sidsharma2002/msd-content-creation /home/claude/msd-content-creation (timeout 10 min). If the clone already exists: git -C /home/claude/msd-content-creation pull --rebase origin master.
Then Read prompts/msd_task.md in full and execute it exactly, end to end, including publishing.
If the instructions repo cannot be fetched, stop and report the exact error.
```

The task needs the `msd-reel` skill available in the account and a Gemini key (env `GEMINI_API_KEY`; `skills/msd-reel/gemini_key.txt` in this repo is only a placeholder, never commit a real key).
Only run ONE MSD scheduled task. The old inline-prompt task and the V2 task both write `dayN` and post to the same channels.

## Helper: `tools/used_topics.py`

```
python3 -I tools/used_topics.py --state <msd-content clone> --topics prompts/msd_topics.md [--force "Exact title"]
```
Prints JSON: `day, source (queue|auto|forced), topic, series, tag, part, total, teaser, used, used_tags, possible_duplicates`.
`possible_duplicates` = queue titles that look like a used topic without matching exactly; the task skips those and says so in the report.

## Failure cases

- Push to `msd-content` worked but Buffer failed: the topic counts as used, nothing posted. Post `dayN` by hand, or delete the `dayN` folder in `msd-content` to redo the topic.
- A day without `spec.json` is not detected as used: add its title under `## Already done`.
- The skill's own `reference/series_log.md` is stale (stops at Day 4) and is NOT used any more.
- The skill `SKILL.md` still describes an interactive flow (discuss, approve). The task prompt overrides it. Edits to a synced skill copy inside a chat are not saved to the account.

## Differences from the Japanese pipeline (`japanese_content_creation`)

- No `plan_next.py` rotation code: rotation is the queue file plus `used_topics.py`.
- Two outputs per run (Instagram reel, LinkedIn video), both `addToQueue`.
- State repo is `msd-content` (branch `main`); instructions repo is this one (branch `master`).
