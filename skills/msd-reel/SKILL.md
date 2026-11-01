---
name: msd-reel
description: "Plan and render Mobile System Design (MSD) Insta + LinkedIn episodes: spec.json, voice, 9:16 reel, cover, LinkedIn video, flow GIF, captions. Use for MSD, next episode, day N."
---

# msd - Mobile System Design reels (Insta + LinkedIn)

One episode = one file, `episodes/dayN/spec.json`. A script writes the voice, aligns timing, lints, previews and renders. Never render finals before the user approves Phase 1 and the preview image.

`S` = the folder holding this SKILL.md. `W` = work dir (`export MSD_WORK=$PWD/msd-work`).

## Hard rules
- Plain hyphens, straight quotes, no em dashes, no emojis, no sycophancy. Numbers as words in anything spoken.
- Content licence: github.com/weeeBox/mobile-system-design is All Rights Reserved. Use it only as a topic map. Write every episode in own words from general knowledge and public docs. Never copy its text, diagrams or structure.
- Reel text stays inside the Instagram safe zone: x 65-1015, y 270-1248 on 1080x1920 (lint enforces it).
- Never state a price anywhere.
- Never print, echo, copy or zip `gemini_key.txt`. `tts.py` reads it; nothing else touches it.

## Account facts
- Handle `@mobile_system_design`, brand mark "MSD", byline Siddharth Sharma, SSE @ Gojek. Palette: ink + blue #2b59ff + green + red. Format locked: camera flies down a graph-paper canvas, one node per spoken step, `STEP n / 4` chip, white cards with 5px ink border.
- Monetisation (decided 2026-10-31): the Instagram CTA is "Comment MSD for the free cheatsheet". The free first pages are a real standalone cheatsheet; a larger paid pack is on Topmate and opens around Day 30. Same funnel as the Japanese planner (comment keyword, DM link, Topmate).
- Series so far: `reference/series_log.md`. Read it first and honour the last teaser. Day 1 predates the spec format and is never re-rendered.

## Phase 1 - content discussion (no wav, no rendering)
1. **Pick the topic.** If missing, read `reference/series_log.md` and propose 3 (the last teaser is the default).
2. **Draft the outline** and discuss until approved, short, in this order: interview-question hook (one sentence, "Design X that ..."); the trap (common shallow answer and why it fails); 4 steps (3-5 allowed), each with one visual and one flow arrow; takeaway (one quotable line); flowchart (boxes, arrows, one red edge case); next-day teaser (topic plus 3 chips).
3. **Discuss CTAs per output, fresh every episode** and recommend one: reel spoken + on-screen element (Comment MSD chip, Save chip, Follow, none), LinkedIn video (spoken or none), LinkedIn text closing line, Insta caption. One primary ask per output. Cheat-sheet style -> Comment MSD or Save; two defensible answers -> comment question; cliffhanger -> Follow.
4. **After approval write `episodes/dayN/spec.json` in one go**, using `reference/blocks.md` (the whole API) and `reference/day4_spec.json` (a finished example). Read nothing else. The spec holds the script by role, the node blocks with `cue` phrases, the flow and the cover. Do not ask whether to generate the voice: the default is Gemini TTS; use a user wav only if they send one.

## Phase 2 - one command
```
export MSD_WORK=$PWD/msd-work
bash $S/scripts/pipeline.sh N                # voice via Gemini TTS (default), then preview
bash $S/scripts/pipeline.sh N --wav f.wav    # user's wav
bash $S/scripts/pipeline.sh N --silent       # POC, no voice (not publishable)
bash $S/scripts/pipeline.sh N --build        # also finals + captions.md draft + series log
```
It runs, stopping at the first problem with a short message: setup (once), `script.txt`, voice, word-level transcript, cue timing (`resolve.py`: aligns the script to the transcript, turns every `cue` into a time, captions come from the script text), lint (`lint.sh`: compile, safe zone, text overflow), preview (`preview.mjs`: ONE image, `check/review.png`).

1. Run `pipeline.sh N` (about 1 min). Look at `check/review.png` once: row 1 every scene settled (red lines = safe zone), row 2 cover, LinkedIn thumb, flow at 3 moments.
2. Fix problems by editing `spec.json` only, then rerun `pipeline.sh N` (it reuses the voice and transcript). Typical fixes: shorten text on a lint WARN, move a `cue`, change `dt`. If the script text changes, delete `narration.wav` and `transcript.json` to redo the voice.
3. Run `pipeline.sh N --build`. Finals are slow (about 12-15 min on 2 CPUs): run it in the background, tell the user the expected time up front, poll the log (one timestamped line per stage).
4. Edit the `captions.md` draft only if the wording is off. Check sizes: LinkedIn video must be 4-10 MB (over: add `--crf=26` to the Wide render in build.sh); GIF over about 5 MB: tell the user to check LinkedIn's limit (unconfirmed).
5. Send with SendUserFile: `reel_9x16.mp4`, `cover.png`, `linkedin_4x3.mp4`, `linkedin_thumb.png`, `flow_4x3.gif`, `captions.md`.
6. Report in a few lines: files and sizes, what was checked (stills only, never the full motion), anything outside spec.

## Output (in `W/episodes/dayN/`)
`reel_9x16.mp4` (Insta, with audio) | `cover.png` | `linkedin_4x3.mp4` (1440x1080, burned-in captions, 4-10 MB) | `linkedin_thumb.png` | `flow_4x3.gif` (1200x900, 20 fps, 12 s loop, no audio) + `flow_4x3.mp4` | `captions.md` | `spec.json` | `script.txt` | `narration.wav` | `check/`.

## Gotchas
- Fonts on Linux fall back to Arial-metric faces; trust `review.png` and leave slack in text boxes (lint warns on tight text).
- A silent POC is timed by word count; do not publish it.
- Voice error "No matching speaker voice": the voice name in `tts_settings.json` is wrong for that key.
- ASR drops or mangles words ("Tomorrow", "MSD"); that is why cues match the script, not the transcript. If `resolve.py` says few words matched, the wav does not belong to this script.
- This folder is a synced copy of the user's skill: edits made inside a chat are not saved to their account. Say so whenever you change it.
- Legacy, never read: `templates/`, `scaffold_v1_legacy.py`, `reference/day2_*`, `captions.py`. `transcribe.py`, `tts.py` and `silent.py` are still used.
