Run the full Mobile System Design (MSD) episode pipeline AUTONOMOUSLY, end to end. The user has explicitly pre-authorized every step including publishing: do NOT ask for permission or confirmation at any point, do NOT stop to show a summary first. Nobody is watching. Take the most reasonable reading of anything unclear, note it in the final report, and carry on.

STEP 0 - ENVIRONMENT
- Run: python3 -m pip install --break-system-packages --ignore-installed pillow
- Run: export MSD_WORK=/home/claude/msd-work
- Do not debug environment problems yourself. If a download is blocked (403), do not retry it.

STEP 1 - GET THE REPOS
- State repo (output lives here): sidsharma2002/msd-content (public, branch main). If not in session: call add_repo (owner sidsharma2002, repo msd-content, access push), then ONE shallow clone: git clone --depth 1 https://github.com/sidsharma2002/msd-content /home/claude/msd-content (timeout 10 min), then register_repo_root. If the clone already exists: git -C /home/claude/msd-content pull --rebase origin main.
- Instructions repo (this file, topics, format, helper): sidsharma2002/msd-content-creation (public, branch master) at /home/claude/msd-content-creation. If it is not there: ONE shallow clone (timeout 10 min). If it exists: git -C /home/claude/msd-content-creation pull --rebase origin master. Do ONE git operation at a time, never in parallel.

STEP 1b - DECIDE THE EPISODE (code decides, you do not choose)
- Do NOT run any script. Decide it yourself with Glob/Read/Grep:
  1. Glob /home/claude/msd-content/day*/ ; day N = highest dayN number + 1.
  2. Grep '"topic"' and '"tag"' in /home/claude/msd-content/day*/spec.json = used topics and tag counts.
  3. Read prompts/msd_topics.md. "Used" = spec.json topics plus the "## Already done" lines (compare ignoring case and punctuation).
  4. Topic = the first unused item of the first "## Series: <name> | <TAG>" block that has one (top to bottom). part = its position in the block, total = block size, teaser = next unused item (same series first).
  5. If prompts/msd_format.md sets force_topic, use that title instead (series/part from the queue if found).
  6. A queue title that is only similar to a used one (substring match): take the next unused topic and mention it in the report.
- Obey it: `day` is the day number N, `topic` is the topic (exact title, word for word), `series`/`tag`/`part`/`total` come from the queue, `teaser` is the next-day teaser topic. If source is "auto" (queue exhausted): pick a topic yourself from the mobile system design topic map in your own words, not in `used`, preferring the tag with the fewest entries in `used_tags`; tag it yourself; no series line. If `possible_duplicates` lists the chosen topic, take the next unused queue topic instead and mention it in the report.
- Read /home/claude/msd-content-creation/prompts/msd_format.md in full: hook, script, CTA rules, caption layout, hashtags, overrides. It wins over the skill defaults. If it cannot be read, use the skill defaults and say so in the final report.

STEP 2 - PLAN + RENDER
- Load the msd-reel skill (Skill tool) and use its pipeline, but UNATTENDED: skip its Phase 1 discussion and every "wait for approval" step. The topic, CTA and teaser are already decided above; write spec.json for day N in one go as the skill's blocks.md describes.
- spec.json "topic" MUST equal the plan's topic title exactly (the next run detects used topics from it). "tag" = the plan's tag.
- Produce: reel (reel_9x16.mp4), 4:3 LinkedIn video (linkedin_4x3.mp4), cover.png, linkedin_thumb.png, flow GIF, captions.md (with an Instagram section and a LinkedIn section).
- Use the Gemini TTS API generously for voice (paid API, user is concerned about it: retry on transient failures, pick the best-quality voice/takes, do not run extra takes you do not need).
- Self-check the render (durations, audio present, video plays, files non-empty). Treat this as the approval step; the user does not need to approve. If the voice step or the build fails after its retries, fix the spec or stop: do NOT publish a broken or silent episode; report the exact error instead.
- NEVER add the words "AI generated" or "AI voice" (or similar) in captions or labels. Never state a price.
- Keep the Instagram reel under 1 minute.
- FLICKER GUARD: render every video (reel and LinkedIn) with remotion --concurrency=1 (add it to the render flags, e.g. in build_offline.sh). Parallel frame capture on software GL randomly drops the card layer for one frame (seen on day 31). After the render run `python3 /home/claude/msd-content-creation/tools/check_flicker.py <video>` on reel_9x16.mp4 and linkedin_4x3.mp4 (pip install --break-system-packages numpy first). If it reports flicker frames, re-render that video once with --concurrency=1 and check again. If it still flickers, do NOT publish: report the exact output.

STEP 3 - HOST ON GITHUB
- Copy from $MSD_WORK/episodes/dayN/ into /home/claude/msd-content/dayN/: reel_9x16.mp4 as reel.mp4, linkedin_4x3.mp4 as linkedin.mp4, cover.png, linkedin_thumb.png, captions.md, and spec.json (spec.json is REQUIRED: it is how the next run knows this topic is used).
- git add dayN, commit, push to main (git pull --rebase origin main before push). Commit messages end with the attribution lines from the session reminder.
- Verify with curl -sI: HTTP 200 and content-length equals the local file size, for reel.mp4 and linkedin.mp4.
- Public URL pattern: https://raw.githubusercontent.com/sidsharma2002/msd-content/main/dayN/reel.mp4 (and linkedin.mp4).
- The sandbox cannot create repos (gh repo create blocked) and cannot reach Drive/S3/other hosts. If the push or any verification fails, do NOT post to Buffer; report the error.

STEP 4 - PUBLISH VIA BUFFER (no confirmation needed)
- Buffer org "My Organization", id 69e9cefac828e7dcff809c73, tz Asia/Kolkata. Load buffer tools via ToolSearch (select mcp__buffer__create_post, mcp__buffer__get_post) first.
- Instagram channel mobile_system_design: 6ae61f1e2f1f5ed64833d64a
- LinkedIn channel sidsharma2002 (Siddharth Sharma): 69ea0095031bfa423c34c406
- Do NOT touch japenese.daily (6ae233142f1f5ed648ff45bc) or any other channel.
- Mode for BOTH posts: addToQueue (the next scheduled slot in the Buffer queue). Do not set dueAt or any specific time.
- Instagram create_post: schedulingType=automatic, mode=addToQueue, assets=[{video:{url: reel raw URL}}], metadata.instagram = {type:"reel", shouldShareToFeed:true, isAiGenerated:false}, text = the Instagram section of dayN captions.md (caption + hashtags, exactly as written).
- LinkedIn create_post: schedulingType=automatic, mode=addToQueue, assets=[{video:{url: linkedin.mp4 raw URL}}], text = the LinkedIn section of captions.md.
- After posting, call get_post once for each after a short wait and report status (scheduled / sending / sent / error). If error, report the message; do not retry blindly.

FINAL REPORT
- Send via SendUserMessage, in short caveman style (only major crisp words): episode day N + series + part x of y + topic + source (queue/auto/forced), GitHub URLs, Buffer post statuses + queue slots, any assumptions, fallbacks or errors.
