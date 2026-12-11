# Updates: implementation

## What "Updates" is

On the website, **Updates** is the "Live for 24 hours" section at the top of Home: short posts (text, photo or video) that disappear after 24 hours, filterable by topic, shown as a tray of people. It is the Stories feature. All details are in [STORIES-IMPLEMENTATION.md](STORIES-IMPLEMENTATION.md).

There is also a separate, older concept, **profile item updates** (`public.profile_item_updates`, web route `/profile/item-updates`): notes attached to a profile's experience or projects. That is a profile-section feature, not the Updates feed, and it was not changed here.

## Before this work

- **Website:** working but basic.
  - Inline form instead of a composer; no preview, consent or upload progress.
  - Media served by public URL.
  - Viewer without pause, mute, viewer list or report.
- **Mobile:** **no Updates at all.** No tray, viewer or composer.
- **Backend:** expiry relied only on read filters. The owner could extend `expires_at`, media was public, and stories could not be reported.

## After

| Requirement | Web | Mobile |
|---|---|---|
| Updates in navigation | Tray at the top of Home | Tray at the top of the Home tab |
| Listing | People with live stories, unseen first, topic filter | Same order (yours, unseen, seen) |
| Detail | Full-screen viewer | Full-screen native viewer |
| Read / unread | `update_views`, gradient ring = unseen | Same table, so the same state |
| Read state synced across platforms | Yes (verified: viewed on mobile, shown seen on web) | Yes |
| Create | Dialog composer | Native composer (system photo picker) |
| Delete own | Viewer menu | Viewer owner bar |
| Viewers of your story | Viewer, "Viewers" | Viewer, "Viewers" sheet |
| Report / block | Viewer menu | Viewer "…" (native action sheet) |
| Loading / error / empty | Skeleton bubbles, retry, empty line | Skeleton bubbles, empty tray |
| Real-time | Realtime on `updates`, refresh at next expiry | Realtime on `updates` |
| Pagination | Not needed: live stories are bounded to 24 h (query capped at 300) | Same |

Both platforms read the same rows through the same RLS policies. There is no demo data in the product code; local seed accounts exist only for development (`scripts/seed-local.mjs`).
