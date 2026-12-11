# Store compliance: App Store and Google Play

Status as of 11 Dec 2026. Requirements were re-checked against Apple's App Review Guidelines and Google Play's user-generated content policy on the same date (sources at the end). **This document does not guarantee approval.** Reviewers apply judgement, and several owner-only items below are still open.

Legend: ✅ done and verified · ⚠️ built, needs owner action or a device test · ❌ not done

## User-generated content (posts, comments, messages, stories)

| Requirement | Source | Status | Evidence |
|---|---|---|---|
| Users accept terms before creating UGC; the step can't be skipped | Google Play UGC | ✅ | One-time agreement before the first post or story: web Create Post and Profile composer (`useCommunityTermsGate`), web story composer, both mobile composers. `profiles.community_terms_accepted_at`; the database refuses stories without it (verified on production) |
| In-app reporting of content and users | Apple 1.2, Google | ✅ | Report on posts, comments, profiles, DMs, domain messages, **stories** (`content_reports`, `docs/MODERATION.md`) |
| Block abusive users | Apple 1.2, Google | ✅ | Block from profile, post menu, message menu, **story viewer**. Blocking hides stories and media in both directions (RLS) |
| Filter objectionable material | Apple 1.2 | ⚠️ | Server-side phrase filter on posts, comments, stories and channel messages (migration 0009; verified on production). Images and videos are not scanned: add an image moderation service |
| Timely response to reports | Apple 1.2 (reviewers have asked for 24 h) | ⚠️ | `scripts/moderation.mjs` lists reports (flags > 24 h), removes content, suspends authors, extends the filter. The owner still needs to run it on a routine |
| Remove violating content | Apple, Google | ✅ (tooling) / ⚠️ (process) | Service-role tooling can delete or end stories early; the purge keeps reported stories as evidence |
| Published contact information | Apple 1.2 | ❌ | Privacy page and Terms show `[privacy contact email]` placeholders. **Owner must supply a real address** |
| Child safety standards | Google (social apps) | ⚠️ | Published at `/child-safety` (prohibited content, reporting, enforcement). The contact email, age and hotline are `[placeholders]`; the owner must fill them in and register the contact in Play Console |

## Privacy and permissions

| Requirement | Status | Evidence |
|---|---|---|
| Minimal permissions | ✅ | No camera, microphone, location or contacts. The photo picker uses PHPicker / Android Photo Picker (no library permission). `cameraPermission: false`, `microphonePermission: false`, `RECORD_AUDIO` blocked. **Verified on Android 16 (emulator):** the system picker opened with no permission prompt and stated that the app only gets the photos the member selects |
| Permission purpose strings | ✅ | `photosPermission` text explains the story use (`app.config.ts`) |
| Secure media | ✅ | Private bucket + per-story storage policy + signed URLs (migration 0008, applied to the hosted project on 11 Dec 2026) |
| Secure token storage | ✅ | Sessions in iOS Keychain / Android Keystore (chunked SecureStore), PKCE |
| Account deletion in the app | ✅ | Settings → Delete account calls the `delete-account` Edge Function, deployed to production and verified (401 without token, 200 deletes the account, rows and files) |
| Account deletion from the web | ✅ | Web Settings → Delete account (same function). The privacy policy describes it |
| Data retention | ✅ | Stories auto-expire at 24 h and rows are purged after a day (unless under report). Deletion removes the profile, posts, comments, messages and storage |
| Privacy policy accuracy | ⚠️ | Covers stories (audience, viewer lists, private media, 24 h retention), moderation and the filter, the appearance setting, and deletion. The owner's legal name, address and contact are still `[placeholders]` |
| Apple privacy nutrition label / Play Data safety | ❌ | Owner fills these in App Store Connect / Play Console. Data collected: account info, user content (posts, stories, messages), identifiers (user id), usage (views of stories). No tracking, no ads SDKs |

## Platform and technical

| Requirement | Status | Evidence |
|---|---|---|
| Target API level (Play: API 36 for new apps/updates from 31 Aug 2026) | ✅ | Expo SDK 58 / React Native 0.88 target Android 16 (API 36); `expo-doctor` 20/20 |
| Xcode 26 SDK (Apple, from 28 Apr 2026) | ⚠️ | Expo SDK 58 builds with Xcode 26 on EAS. Not built yet |
| App completeness (no placeholders, working login) | ⚠️ | Bundle IDs are placeholders (`com.example.sinc.dev`). The reviewer demo account and notes are needed |
| Native experience (not a web wrapper) | ✅ | Native screens, native navigation, gestures, haptics, system pickers |
| Closed testing (Play: new personal accounts need 12 testers for 14 days) | ❌ | Owner action |
| Content rating questionnaire | ❌ | Owner action. Expect "users interact" + UGC flags |

## Owner actions before submitting

1. ~~Deploy the Edge Functions and apply migrations~~ (done: migrations 0008 and 0009, `delete-account`, `send-web-push`).
2. Publish a real support / privacy contact email. Replace the placeholders in the privacy policy and terms.
3. Set a moderation routine (target: act on reports within 24 h) and decide on automated filtering.
4. Fill in the placeholders on `/child-safety` and set the Play child-safety contact.
5. Set real bundle identifiers, the EAS project, signing, and the reviewer demo account.
6. Fill in the App Privacy label, the Play Data safety form and content ratings.
7. Run the app on a physical iPhone and an Android phone (see MOBILE-RELEASE-CHECKLIST.md). Done so far: Android 16 emulator (`SINC_Pixel_API_36`, stored on F:) running in Expo Go. Covered: sign-in, Home, stories (view, swipe-to-close, seen state), dark mode, the system photo picker, and native story upload with progress. iOS has not been run (needs a Mac or EAS).

## Sources

- [Apple App Review Guidelines (1.2 User-Generated Content, 5.1.1(v) account deletion)](https://developer.apple.com/app-store/review/guidelines/)
- [Developer forum: reviewers asking for 24 h action on reports (anecdotal)](https://developer.apple.com/forums/thread/807358)
- [Google Play: User Generated Content policy](https://support.google.com/googleplay/android-developer/answer/9876937)
- [Google Play: UGC best practices](https://support.google.com/googleplay/android-developer/answer/12923286)
