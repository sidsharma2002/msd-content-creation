# Day 1 captions

## Instagram (reel_9x16.mp4, cover.png)

Airplane mode on. You tap like and it just works. How?

A common first answer is "cache the API responses". That only covers reads. Here is the 4 step version that covers writes too:

1. The UI reads one source of truth: a local database. A repository sits between the DB and the network.
2. A tap writes to the DB first. The heart turns red instantly. That is optimistic UI.
3. The action goes into a pending queue stored on disk. Kill the app, nothing is lost.
4. Network back? Sync the queue. If the server says no, roll the local state back.

The database is the truth. The network is just a sync job.

Tomorrow: how that pending queue actually syncs. Retries, ordering, conflicts.

Follow for one mobile system design concept, every day.
Save this for your next interview.

AI voice used.

#mobilesystemdesign #systemdesign #androiddev #iosdev #mobiledev #techinterview #softwareengineer #offlinefirst #interviewprep #codinginterview

## LinkedIn (linkedin_4x3.mp4, linkedin_thumb.png)

Interview question: design a Twitter feed that still works in airplane mode.

A common first answer is "cache the API responses". That only covers reads. The user can still tap like, and that is a write.

The version that holds up has 4 steps:

1. UI reads from a local database, never from the network. A repository sits in between and decides when to fetch. The DB is the single source of truth.
2. Write first, ask later. A tap updates the DB immediately, so the heart turns red in zero milliseconds. This is optimistic UI.
3. Queue the action. Record it in a pending queue stored on disk, so killing the app or rebooting the phone loses nothing.
4. Sync when the network returns. Replay the queue in order. If the server rejects an action, roll the local state back and tell the user.

The line to say out loud in the interview: the database is the truth, and the network is just a sync job.

Tomorrow I will break down how the pending queue actually syncs: retries, ordering and conflicts.

I am posting one mobile system design concept every day, since there is very little free video content on this topic. Follow along, and tell me which part you want covered next.

Question for you: when a sync fails after the UI already showed success, do you roll back silently or tell the user? Why?

#MobileSystemDesign #SystemDesign #AndroidDev #iOSDev #OfflineFirst #SoftwareEngineering #TechInterviews
