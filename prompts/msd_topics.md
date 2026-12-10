# MSD topic queue (you edit this file)

How it works (details in README.md):
- Series run one at a time, top to bottom. The first series with an unused topic is the active series; its first unused topic is made next.
- A topic counts as used when a dayN/spec.json in the msd-content repo has the same title (the task writes the title here verbatim). Nothing in this file is ever edited by the task.
- When every series is finished, the task picks a topic itself (source "auto") from the mobile system design topic map, in its own words.
- Header format:  ## Series: <series name> | <TAG>   (TAG is the chip on the cover, short, capitals, hyphens)
- Topic lines: "1. Title". Anything after " | " on a line is a note and is ignored.
- To add a series: paste a new block at the bottom. To run it first: move it to the top.
- Want a used topic again? Give it a new title (add the new angle), do not reuse the same title.
- Series of 2026-12: every episode carries a tradeoff beat (see msd_format.md). Titles with "vs" are built around the decision itself.

## Series: Design Twitter, offline-first | TWITTER
1. Twitter app architecture: local DB as the source of truth
2. Local data model for tweets, users and relations
3. Normalized cache vs denormalized timeline rows
4. Pull-based sync vs push-based sync
5. Network state and connectivity as app state
6. Home timeline: cursor pagination backed by the local DB
7. Timeline gaps: detecting and filling holes after a long absence
8. Pull to refresh and the new tweets pill without scroll jumps
9. Scroll position restore across restarts and process death
10. Ranked feed vs chronological feed offline
11. Stale data and TTL: when cached tweets expire
12. Eager prefetch vs battery and data cost
13. Compose tweet offline: drafts and the outbox queue
14. Optimistic like and retweet with rollback
15. Client-generated ids vs server ids for idempotent writes
16. Reply threads and conversation view offline
17. Delete and edit tweets: tombstones and conflicts
18. Follow and unfollow: eventual consistency of the graph
19. Image and video in tweets: upload queue and resumable media
20. Large media cache vs disk budget
21. Push vs polling vs websocket for live updates
22. Local search and recent searches offline
23. Notifications: push, in-app inbox and badge sync
24. Last-write-wins vs merge for multi-device conflicts
25. Offline-first Twitter end to end: the whole picture and its tradeoffs

## Already done
<!-- Days without a spec.json in msd-content. Days with a spec.json are detected automatically. -->
