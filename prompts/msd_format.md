# MSD content format (you edit this file)

The MSD task (`prompts/msd_task.md`) reads this file every run, after `tools/used_topics.py`, before writing `spec.json`.
Change hooks, script tone, steps, CTA rules, caption layout and hashtags HERE. No change to the task prompt or the skill needed.

## Precedence
1. "Locked" section always wins.
2. This file wins over skill defaults (`skills/msd-reel/SKILL.md`) wherever they differ, including the skill's "discuss with the user / wait for approval" steps: runs are unattended, decide using this file.
3. Empty or deleted line = skill default.

## Overrides (quick switches, empty = normal)
- force_topic:          <!-- exact title; makes this topic now. Remove after one run, or it repeats -->
- force_cta:            <!-- comment-msd | save | follow | comment-question | none -->
- extra_instructions:   <!-- one-off note, e.g. "mention Android and iOS differences in step 3" -->

## Hook (first spoken line)
- One sentence, an interview question: "Design X that ..." or a concrete pain a user feels.
- States the payoff in under 18 words. No bait, no "In this video", no "Hey guys".

## Script
- Structure: hook, the trap (the common shallow answer and why it fails), 3-5 steps (default 4), one quotable takeaway, next-day teaser, CTA.
- Tradeoff (every episode): the takeaway IS the tradeoff, one spoken line: "<choice> buys you <benefit>, and costs you <cost>." Replace the generic takeaway, do not add words. Takeaway node shows two chips: "Buys" (green) and "Costs" (red). Topics titled "X vs Y" are built around that decision: the trap is picking one side blindly, the steps say when to pick each.
- Steps: each has one visual and one flow arrow. Short sentences.
- Length: whatever the skill's `blocks.md` says (150-190 words); the Instagram reel must stay under 60 s. Cut words, not steps, if over.
- Tone: calm, direct senior-engineer voice. No sycophancy, no hype.
- Voice: skill default in `tts_settings.json`. Style line (put into spec.json if the skill supports a style field):
  "Calm, clear, confident, like a senior engineer explaining to a colleague. Steady pace."
- Series: when the plan has a series, the next-day teaser is the plan's `teaser` topic with 3 chips. No `teaser` in the plan = pick the natural next topic yourself.

## CTA rules (one primary ask per output, decided here, nobody to discuss with)
- Instagram reel (spoken and on-screen): cheat-sheet style episodes -> "Comment MSD for the free cheatsheet." Episodes with two defensible answers -> a comment question. Cliffhanger endings -> Follow.
- Instagram caption: same ask as the reel. Say it once.
- LinkedIn video: no spoken CTA unless force_cta says otherwise.
- LinkedIn text, last line: a specific question about this topic ("what is the most confusing X bug you have chased?"). Never the same wording as the previous episode.
- `spec.json` `social.insta_cta` and `social.linkedin_cta` carry these.

## Captions
- Instagram: line 1 restates the hook. Then the key content compactly (the steps). Then a "Tradeoff: ..." line. Then the single CTA. Then hashtags. Under 2200 characters.
- If the plan has a series: the LAST line before hashtags is "Part <part> of <total>: <series>".
- LinkedIn: hook line, 4-step summary, a "Tradeoff: ..." line, the CTA question (prefer asking which side the reader would pick), hashtags. Same series line.
- Hashtags (spec `social.hashtags_insta` / `hashtags_linkedin`): the fixed set below plus 3-5 topic tags.
  - Insta fixed: #mobilesystemdesign #systemdesign #androiddev #iosdev #mobiledev #techinterview
  - LinkedIn fixed: #MobileSystemDesign #SystemDesign #AndroidDev #iOSDev #SoftwareEngineering #TechInterviews

## Locked (do not edit)
- Render every video (reel and LinkedIn) with remotion --concurrency=1, mandatory, never higher (parallel frame capture drops frames and flickers). build.sh sets it; keep it.
- Plain hyphens, straight quotes, no em dashes, no emojis, no sycophancy. Numbers as words in anything spoken.
- Never state a price. Never write "AI generated", "AI voice" or similar in captions, labels or script.
- Own words only. github.com/weeeBox/mobile-system-design is All Rights Reserved: topic map only, never copy its text, diagrams or structure.
- Reel text inside the Instagram safe zone (x 65-1015, y 270-1248 on 1080x1920).
- Instagram reel under 60 s.
- Never print, echo or copy `gemini_key.txt`.
