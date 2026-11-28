# MSD topic queue (you edit this file)

How it works (details in README.md):
- Series run one at a time, top to bottom. The first series with an unused topic is the active series; its first unused topic is made next.
- A topic counts as used when a dayN/spec.json in the msd-content repo has the same title (the task writes the title here verbatim). Nothing in this file is ever edited by the task.
- When every series is finished, the task picks a topic itself (source "auto") from the mobile system design topic map, in its own words.
- Header format:  ## Series: <series name> | <TAG>   (TAG is the chip on the cover, short, capitals, hyphens)
- Topic lines: "1. Title". Anything after " | " on a line is a note and is ignored.
- To add a series: paste a new block at the bottom. To run it first: move it to the top.
- Want a used topic again? Give it a new title (add the new angle), do not reuse the same title.

## Series: Chat system design | CHAT
1. Message delivery and ordering
2. Typing indicators and presence
3. Read receipts and delivery status
4. Local message storage and search
5. Media upload in chat
6. Group chat fan-out
7. End-to-end encryption on mobile
8. Reconnect and catch-up sync after offline
9. Chat list pagination and unread counts
10. Notification dedupe and badge counts

## Series: Analytics | ANALYTICS
1. Event schema and naming
2. Batching and flushing events
3. Offline event queue
4. Session and identity stitching
5. Sampling and rate limits
6. Consent and PII handling
7. Crash reporting pipeline
8. Funnels and attribution events
9. Experiment exposure logging
10. Analytics SDK performance cost

## Series: Downloader and uploader | FILES
1. Resumable downloads
2. Download queue and priorities
3. Background transfers on mobile
4. Chunked uploads
5. Resumable uploads
6. Progress, pause and cancel
7. Retries and backoff for transfers
8. Network and battery constraints
9. Integrity and security of transfers
10. Storage and cleanup of partial files

## Already done
<!-- Days without a spec.json in msd-content. Days with a spec.json are detected automatically. -->
Why does Like work offline
Sync engine for the offline pending queue
Pagination with a local DB
Image loading library
GraphQL vs REST vs gRPC
Realtime updates for a mobile app
