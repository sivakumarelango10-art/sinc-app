# Mobile release checklist

Status key: ✅ done in code · ⚠️ partly done · ❌ not done · 👤 owner must provide or decide

## Blockers for the first store submission

| # | Item | Status | Notes |
|---|---|---|---|
| 1 | **In-app account deletion** | ⚠️ | Built: Settings → Danger zone → Delete account (mobile) and Settings → Account & Security (web), backed by the `delete-account` Edge Function. **Owner:** deploy the function (`supabase functions deploy delete-account`) and give Play the web URL (sign-in page, then Settings) plus a contact for people who cannot sign in. See `MODERATION.md`. |
| 2 | Permanent bundle ID / package name | 👤 | Placeholders: `com.example.sinc.dev`. Set `SINC_IOS_BUNDLE_ID` and `SINC_ANDROID_PACKAGE`. |
| 3 | Apple Developer Program and Google Play Console accounts | 👤 | Paid accounts in the owner's or company's name. |
| 4 | Privacy policy URL | ⚠️ | `/privacy` page exists. Legal entity, contact, retention period and age limit are `[placeholders]` and need legal review. |
| 5 | Terms URL | ⚠️ | `/terms` exists with placeholders. |
| 6 | Report and block for user-generated content | ⚠️ | Built on web and mobile: report posts, comments, profiles and messages; block members. Reports land in `content_reports`. **Owner:** review the queue at least daily (SQL in `MODERATION.md`) and publish a support contact. There is no in-app moderator tool yet. |
| 7 | Production Supabase redirect URLs include `sinc://**` | 👤 | Needed for email confirmation and password-reset links that open the app. |

## Platform requirements (verified December 2026; see `TECHNICAL-RESEARCH.md`)

| Item | Status | Notes |
|---|---|---|
| Android target API 36 | ✅ | Expo SDK 58 targets API 36; Play requires it from 31 Aug 2026. |
| iOS built with Xcode 26 / iOS 26 SDK | ✅ | EAS default images for SDK 58. Required for uploads from 28 Apr 2026. |
| 64-bit, AAB | ✅ | EAS production profile builds an `app-bundle`. |
| Edge-to-edge (Android 15+) | ✅ | Always on; screens use safe-area insets. |
| Export compliance | ✅ | `ITSAppUsesNonExemptEncryption = false` (HTTPS only). Confirm if you add your own cryptography. |
| Privacy manifest (iOS) | ⚠️ | Expo generates required-reason API entries for its modules. Review the generated `PrivacyInfo.xcprivacy` after the first prebuild. |

## Permissions (declared vs used)

| Permission | Declared | Why |
|---|---|---|
| Photo library (iOS `NSPhotoLibraryUsageDescription`) | Yes | Choosing a profile photo or post image (expo-image-picker). |
| Camera / microphone | No | Disabled in the image-picker plugin; `RECORD_AUDIO` blocked on Android. |
| Location | No | The mobile app does not request location. |
| Notifications | No | Native push not implemented yet. |

## Store listing data you must provide 👤

- App name, subtitle and short description (80 characters on Play), full description, keywords (iOS), category (Social Networking).
- **Screenshots:**
  - iPhone 6.9" and 6.5".
  - iPad, only if `supportsTablet` stays true (it is true now; set it to false if you do not want to ship iPad screenshots).
  - Android phone; 7" and 10" tablets are optional.
- Feature graphic, 1024×500 (Play).
- Support URL and marketing URL.
- **Content rating questionnaires:** user-generated content and messaging mean users can interact. Declare it.
- **Apple App Privacy "nutrition label"** and the **Play Data safety form**. Base them on `/privacy`:
  name, email, user content, photos, user ID; no tracking; data linked to the user; deletion available (after blocker 1).
- A demo account for App Review (email and password) with sample content. Create it on production; never reuse a personal account.

## Pre-submission QA

- [ ] Sign up, confirm email (link opens the app), sign in, sign out, password reset.
- [ ] Feed loads, paginates, pull-to-refresh, like/save optimistic and rolls back offline.
- [ ] Compose post (text, length limit), comment, view post.
- [ ] Domains → channel messages send and arrive in realtime.
- [ ] Direct messages: open, send, receive.
- [ ] Profile view and edit.
- [ ] Airplane mode: cached content stays visible; actions show the offline message.
- [ ] Small phone (iPhone SE / 360-dp Android) and large text (accessibility sizes).
- [ ] VoiceOver and TalkBack: every control has a label, and focus order is logical.
- [ ] Dark and light system themes.
- [ ] Cold start under 3 s on a mid-range Android device (release build).

## Build and submit

See `DEPLOYMENT-GUIDE.md` §5. First Android uploads go to the **internal testing** track as a draft (configured in `eas.json`).
