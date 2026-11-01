# Day 2 captions

## Instagram (reel_9x16.mp4, cover.png)

Ten offline taps. Ten duplicates on the server. Interviewers love this bug.

Design the sync for an offline queue. The trap is "replay everything and retry blindly". It duplicates actions, hammers the server and breaks the order. Here is the 4 step version:

1. Drain in order, per entity. User actions jump ahead of background sync. The OS scheduler batches the work to save battery. Items created offline have temp IDs, so remap them to server IDs in every queued action.
2. Idempotency key. Create it when you enqueue, not when you send, so a crash can never mint a second key. Send it as the Idempotency-Key header. The server remembers it and replays the stored response.
3. Retry with exponential backoff and full jitter, so a million phones do not stampede the server. Honor Retry-After. Retry only timeouts, rate limits and server errors. Anything else rolls back.
4. The server resolves conflicts, not the phone. Clocks lie and client authority is insecure. Send the record version, merge or ask on conflict, and show a pending badge for unsynced items.

Retry is easy. Safe retry is the design.

Tomorrow: pagination with a local database. Cursor vs offset, remote mediator, gaps.

Save this reel for your next interview.

AI voice used.

#mobilesystemdesign #systemdesign #androiddev #iosdev #mobiledev #techinterview #softwareengineer #offlinefirst #interviewprep #idempotency

## LinkedIn (linkedin_4x3.mp4, linkedin_thumb.png, flow_4x3.gif)

Interview question: the user did ten actions in airplane mode and the network just came back. Design the sync.

The common first answer is "replay the queue and retry on failure". It breaks three ways: a timed out request may have succeeded so the retry duplicates it, tight retries hammer a struggling server, and parallel replay breaks ordering (an edit landing before its create).

The version that holds up has 4 steps:

1. Drain in order, per entity. Different entities can run in parallel. User-initiated actions get priority over background sync, and the OS scheduler (WorkManager on Android, BGTaskScheduler on iOS) batches the work to save battery. Items created offline carry a temporary local ID; when the create succeeds, remap it to the server ID in every queued action that references it.
2. Idempotency key. Generate it at enqueue time and persist it with the action. If you generate it at send time, a crash between send and acknowledge produces a new key and the duplicate happens anyway. Send it as the Idempotency-Key header. The server stores processed keys for a window (about a day) and replays the stored response on a repeat.
3. Retry with exponential backoff and full jitter, so devices that reconnect together do not hit the server at the same second. Honor Retry-After. Retry only transient failures: timeouts, 429 and 5xx. A permanent 4xx rejection drops the action and rolls back local state.
4. Server-side conflict resolution. Last-write-wins on device timestamps breaks on clock skew, and giving the client authority is insecure and means shipping an app update for every rule change. Send the record version with the request, let the server return a conflict, then merge or ask the user. Show a pending badge so users can see what is still unsynced.

The line to say out loud in the interview: retry is easy, safe retry is the design.

Tomorrow I will cover pagination with a local database: cursor vs offset, remote mediator and gaps.

I am posting one mobile system design concept every day. Save this post for your next interview.

#MobileSystemDesign #SystemDesign #AndroidDev #iOSDev #OfflineFirst #SoftwareEngineering #TechInterviews
