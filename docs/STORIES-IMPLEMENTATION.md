# Stories (Updates): implementation

In SINC, **Updates are the Stories feature**: 24-hour posts shown as a tray of avatars at the top of Home. The website already stored them in `public.updates`. This work completes the feature on web and builds it natively on mobile, on the same tables, rather than adding a second, overlapping feature. See also [UPDATES-IMPLEMENTATION.md](UPDATES-IMPLEMENTATION.md).

## Data model

| Object | Purpose |
|---|---|
| `public.updates` | One story: `user_id`, `category_id` (topic), `content` (caption, ≤ 500), `media_url` (storage path), `media_type` (`none`/`image`/`video`), `created_at`, `expires_at` |
| `public.update_views` | One row per viewer per story (`unique (update_id, viewer_id)`): seen state on every device, and the author's viewer list |
| `storage` bucket `updates-media` | **Private**. Objects at `updates/<author_id>/<story_id>/<file>`; 50 MB; JPEG/PNG/WebP/HEIC/MP4/MOV/WebM |
| `profiles.community_terms_accepted_at` | Explicit acceptance of the Terms and Community Guidelines; required before posting |
| `content_reports` target `update` | Reporting a story |

## Rules enforced by the database (migration `20261211000008_stories_hardening.sql`)

- **24-hour lifetime.** A trigger sets `created_at = now()` and `expires_at = now() + 24 h` on insert, whatever the client sends. Updates cannot change `user_id`, `created_at`, media or `expires_at`; only moderation tooling (service role or a database owner) may end a story *early*.
- **Visibility.** RLS: a story is readable only while `expires_at > now()` and only if `can_view_user_content(viewer, author)` is true (author; not blocked either way; public profile or accepted follower).
- **Private media.** The bucket is private. A storage SELECT policy lets the author read their own folder, and others read an object only while the matching story is live and visible to them (`can_view_update_media`). Clients use short-lived signed URLs (1 h). Expired, blocked or private media can no longer be fetched, and public URLs return HTTP 400.
- **Ownership.** Insert, update and delete are restricted to the author. A story's `media_url` must point inside the author's own folder.
- **Terms first.** A member who has not accepted the community terms cannot insert a story.
- **Reporting.** `content_reports` accepts `target_type = 'update'`. The report trigger resolves the owner server-side and only allows reporting stories you can see.
- **Expiry cleanup.** `purge_expired_updates()` runs hourly via `pg_cron`. It deletes stories expired for more than a day, but keeps any under an open or reviewing report, as evidence.

Tests: `tests/db/rls_stories.sql` covers the following, and passes:
- clamped expiry and no extension
- foreign media path
- caption length
- media visibility for viewer, blocked member and expired story
- reporting
- terms requirement
- purge, with evidence kept
- private bucket

## Web

| Piece | File |
|---|---|
| Data, upload with progress, signed URLs, viewers | `src/lib/updatesService.ts` |
| Tray + composer | `src/components/UpdatesStories.tsx` |
| Full-screen viewer | `src/views/UpdateStoryViewer.tsx` |
| Styles | `src/styles/stories.css` |

**Tray.**
- "Your story" comes first: add, or view yours, with a separate + badge.
- Then people with unseen stories (brand gradient ring), then seen ones (quiet ring).
- Topic filter, skeletons while loading, horizontal scroll with snap.
- Refreshes live through realtime, and when the next story expires.

**Composer** (dialog):
- Pick a photo or video. It is validated for type, size, and video length (≤ 60 s).
- 9:16 preview with the caption over it; remove or replace the media.
- Topic, caption counter, and the terms checkbox the first time.
- Real upload progress via XHR upload events.
- If saving fails after upload, the uploaded media is removed again.

**Viewer:**
- Segmented progress bars.
- Click the left third to go back, anywhere else to go forward.
- Hold to pause; `←`/`→`, `Space` (pause), `M` (mute), `Esc` (close).
- Mute toggle for video; "Paused" indicator.
- Creator, time posted, topic and time left (for the author).
- Author: viewer list and delete (with confirmation). Others: report and block.
- Expired or unavailable media is handled with a message and Next.
- Scroll is locked while open; reduced-motion users get no entrance animation.

## Mobile (Expo, iOS + Android)

| Piece | File |
|---|---|
| Data, signing, seen state, viewers, delete, upload with progress | `apps/mobile/src/features/stories.ts` |
| Tray on Home | `apps/mobile/src/components/StoriesTray.tsx` |
| Viewer | `apps/mobile/src/app/(app)/stories/[userId].tsx` |
| Composer | `apps/mobile/src/app/(app)/story-compose.tsx` |
| Terms consent | `apps/mobile/src/components/CommunityTermsConsent.tsx` |

**Viewer:**
- Full-screen modal with a light status bar (hidden on iOS) and safe-area insets.
- Gestures (React Native Gesture Handler v3): tap right or left, hold to pause, swipe down to close (the card follows your finger and scales), swipe sideways to jump between people.
- Progress runs on Reanimated, timed for images and text, driven by playback for video (expo-video) with a mute toggle.
- The viewer order is frozen for the session, so realtime refreshes don't reshuffle it.

**Composer:**
- Uses the system photo picker (PHPicker on iOS, the Android Photo Picker). No photo-library, camera or microphone permission is requested. The camera and microphone permissions are explicitly removed in `app.config.ts`.
- Images are re-encoded at 80 % quality (smaller upload; camera metadata such as location is dropped). Videos are capped at 60 s.
- Upload sends the file by URI in multipart form data, so it is never read into JS memory, with real progress.

**Seen state** is the same `update_views` table, so a story viewed on the phone shows as seen on the website, and vice versa (verified).

## Verified (actually run)

All runs used the local Supabase stack.

**Web:** a production build served against the local database.
- Created an image story with a caption: row written with `expires_at − created_at = 24 h`, path stored, and the object in the private bucket.
- The viewer loads the image through a signed URL; progress, the "23h left" label and the Viewers button all appear.
- The public URL of the same object returns HTTP 400.

**Mobile:** Expo web preview at 390 pt.
- Tray shows "Your story" plus Grace with an unseen gradient ring.
- Opening Grace's text story records the view (row confirmed).
- Your own image story displays; the viewers sheet lists the real viewer.
- A text story posted from the composer was saved.
- The terms checkbox blocks Share until ticked; acceptance is then saved to the profile.

**Cross-platform:** Grace's story, viewed on mobile, shows as "seen" on the website.

## Not verified / limitations

- **Native device runs:** not done. Gestures, the native photo picker, video playback, haptics and the multipart upload by file URI were exercised only in the Expo **web** renderer, or not at all. The web preview uses a blob upload path, so the native upload path is untested.
- **Automated content filtering:** none. Stories rely on reporting, blocking, and human review (see [STORE-COMPLIANCE.md](STORE-COMPLIANCE.md)).
- **Expired media files:** they stay in storage (unreadable, because the policy requires a live story). Supabase disallows deleting storage objects from SQL, so removing them needs a scheduled Edge Function: follow-up.
- **Audience:** story audience follows the profile's privacy (public, or accepted followers). There is no per-story "close friends" list.
- **Hosted database:** migration 0008 is **not yet applied** to the hosted project; that needs owner approval (see the implementation report). Until it is, the hosted bucket stays public and expiry is enforced only by RLS reads.
