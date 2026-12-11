# SINC mobile app redesign (Expo, Android + iOS)

Scope: everything under `apps/mobile`. The web app (`src/`) was redesigned in a separate session and is not covered here.
Branch: `feat/mobile-redesign`.

## 1. Audit: what was wrong

Every screen was audited in a browser preview at phone and tablet widths, before and after. There are 17 routes:
- Sign in, sign up, forgot password.
- The 5 tabs: Home, Domains, Messages, Search, Profile.
- Post detail, member profile, conversation, domain, domain channel, compose, notifications, settings, edit profile and delete account.
- Not found.

| # | Category | Issue found | Fix |
|---|---|---|---|
| 1 | Branding | No brand in the app shell: Home's header was the plain word "Home" | Home header uses the official emblem + wordmark (`BrandMark`) |
| 2 | Branding | Emblem only on auth screens, small and flat | Auth screens: larger emblem with a soft "breathing" glow, brand wash, wordmark; emblem also on profile cover, Settings footer and 404 |
| 3 | Hierarchy | Every header was the same size; tabs looked identical | Large-title headers with subtitles and actions; Home is the only brand header |
| 4 | Mid-fidelity | Profile was a centred stack: no cover, no depth, stats floating | Gradient cover with emblem watermark, avatar overlapping the cover with a ring, stats bar, skills, segmented Posts / Saved |
| 5 | Mid-fidelity | Domains: a long single column of identical cards, descriptions cut to two lines | 2-column grid (3 on tablets), a distinct tone per community, 3-line descriptions, names wrap |
| 6 | Mid-fidelity | Settings: stacked buttons, floating "Privacy policy" link | Grouped list rows with icon tiles (iOS / Material pattern) |
| 7 | Mid-fidelity | Initials avatars all the same blue, so people were hard to tell apart | Deterministic tone per person from a six-tone palette per theme |
| 8 | Interaction | No press feedback beyond a background flash | Spring scale + tint on every pressable; like and save "pop"; haptics on like, send and tab change |
| 9 | Interaction | Loading states were a spinner | Skeletons shaped like the content (posts, rows, profile header) |
| 10 | Navigation | Default tab bar with 11 px labels, no current-tab emphasis | Custom tab bar: animated pill behind the active icon, bold active label, haptic on switch |
| 11 | Broken | Inbox always said "No messages yet" and sorted by conversation creation time: `conversations.last_message_id` is never set by the database | Read each conversation's newest message directly (batched); the inbox refreshes live through realtime |
| 12 | Broken | Profile lists always showed posts as not saved (`saved_by_me: false` was hard-coded) | Shared `decorate()` reads the viewer's real likes and saves |
| 13 | Broken | Likes and comments made on the phone never notified the post's author. The website writes these notifications; the app did not | The app writes the same `post_like` / `post_comment` notifications; the RLS policy and `is_valid_notification_event` still validate them |
| 14 | Broken | After posting or saving a profile, "back" failed when there was no previous screen (deep link) | Falls back to Home |
| 15 | Missing | Notifications listed a type and text, not who did it | Actor avatar + name with a small type badge; New / Earlier sections; rows open the post, profile or conversation |
| 16 | Missing | Chat had relative times only and no day structure | Day separators (Today / Yesterday / Mon 7 Dec), clock time inside each bubble, grouped consecutive bubbles |
| 17 | Responsive | On tablets (`supportsTablet: true`) cards stretched across the full width | 680 pt readable column, centred; Domains uses 3 columns ≥ 700 pt |
| 18 | Responsive | Composer prompt, domain names and roles truncated at 360–390 pt | Shorter copy, wrapping names |
| 19 | Accessibility | Several pressables without roles or counts in labels | Roles/labels/states on every control; unread counts in labels; segmented control exposes `tab` + `selected` |
| 20 | Motion | Reanimated layout animations (`entering=`) left some grid items at partial opacity when lists re-mounted | Replaced with explicit timed shared-value animations that always end fully visible |

## 2. Design system (native)

Source of truth stays `packages/shared/src/tokens` (colour, spacing, radius, type scale, motion), shared with the website. Shared token values were not changed. Native-only additions live in `apps/mobile/src/theme/index.ts` as `theme.x`:

- `accent`: the readable brand blue per theme (replaces scattered `dark ? brandBright : brand`).
- `hairline`: one edge colour for cards and separators.
- `heroGradient`, `glow`: brand gradients for the profile cover and auth screens, using the emblem's own hues.
- `chrome`: tab bar and composer background.
- `skeleton`: placeholder fill.
- `avatarTones`: six muted tones per theme for initials avatars and domain tiles.
- Shadows are tinted toward the brand navy in light mode instead of pure black.
- `contentFrame` / `CONTENT_MAX_WIDTH` (680): the tablet reading column.

Components (`apps/mobile/src/components/ui.tsx` unless noted):

| Component | Notes |
|---|---|
| `PressableScale` | Base of every tappable surface. Scale to 0.97 + background tint while held, spring back. |
| `Button` | primary / secondary / tonal / ghost / danger; sm / md / lg; loading and disabled states. |
| `IconButton` | 44 pt round button with optional unread `Badge`. |
| `Card` | raised / flat, optional press. |
| `Avatar` | photo or toned initials, optional ring. |
| `Chip`, `Tag` | filter chips (inverted when selected); static topic labels. |
| `SegmentedControl` | sliding indicator on a spring. |
| `ListGroup`, `ListRow` | grouped settings rows: chevron, external, check (radio). |
| `TextField`, `SearchField` (own file) | focus ring, icons, hints, inline errors. |
| `Skeleton`, `PostSkeleton`, `RowSkeleton` | pulsing placeholders. |
| `EmptyState`, `ErrorState`, `FormError` | layered icon, copy, action. |
| `EnterItem` | list entry motion. |
| `BrandMark` (own file) | official emblem, always square, + wordmark. |
| `TabBar` (own file) | custom bottom navigation. |
| `ScreenHeader`, `Composer`, `PostCard`, `ProfileView`, `AuthScaffold` | rebuilt on the kit. |

Motion standards:
- Press: 120 ms in, then a spring (damping 18, stiffness 320).
- List entry: 280 ms ease-out, 8 pt rise, 40 ms stagger, first 9 items only.
- Selection: spring.
- Like / save: scale pop.
- Auth glow: 2.8 s loop.
- Every animation checks `useReducedMotion()` and is skipped when the OS setting is on.
- Only `transform` and `opacity` are animated.

### Logo

The official mark is the transparent triadic emblem: `apps/mobile/assets/logo.png`. It is byte-identical to the web's `public/images/sinc-official-logo-transparent.png`, at 1254×1254 RGBA. It is always rendered in a square box with `contentFit="contain"`, so it is never stretched. `public/images/sinc-corporate-logo.png` (emblem + stacked wordmark) is square and too tall for a header, so the header lockup pairs the emblem with "SINC" set in the brand typeface, Plus Jakarta Sans ExtraBold.

## 3. New features

| Feature | User problem | How it works | Backend |
|---|---|---|---|
| **Saved posts** (Profile → Saved) | Bookmarking existed, but there was no way to see saved posts on the phone | Segmented Posts / Saved on your own profile. Unsaving from anywhere refetches the list. | `post_saves` (RLS: owner only) → `posts`, ordered by save time. `fetchSavedPosts` |
| **Unread notification badge** | No sign of new activity without opening Notifications | Count badge on the Home bell, live via realtime; cleared when the list is opened | `notifications` count `is_read=false`; realtime on `recipient_id` |
| **Actionable, attributed notifications** | "liked your post", but by whom, and where? | Actor avatar + name, type badge, New / Earlier; tap opens the post, profile or conversation | `notifications` + batched `profiles` lookup |
| **Author notifications from mobile** | Mobile likes and comments were invisible to authors | Same rows the website writes. Best effort: never blocks the like or comment. | `notifications` insert, validated by `notifications_insert_authenticated` + `is_valid_notification_event` |
| **Appearance setting** | Theme could only follow the OS | Settings → Appearance: Match device / Light / Dark, saved on the device and applied app-wide (including native alerts and keyboards via `Appearance.setColorScheme`) | Device only (SecureStore) |
| **Share a post** | No way to send a post to someone outside SINC | Share action on every post card: native share sheet with excerpt + web link (`EXPO_PUBLIC_WEB_URL/post/:id`) | none |
| **Conversation search** | Inbox could not be filtered | Filters by name, username or last message text | client-side over the loaded inbox |
| **New members on Search** | Search was blank until you typed | Shows recently joined members before typing | `profiles` ordered by `created_at` |
| **Profile strength** | Profiles stayed empty with no guidance | Card on your own profile: % of real fields filled (name, headline, bio, photo) with the next steps; tap opens Edit profile | `profiles` fields only. Nothing invented. |
| **Compose meter and topics** | No sense of length limit | Live character meter (turns red at 90 %), topic chips, "visible to the community" note | existing `posts` insert + shared `postSchema` |

## 4. Verification (actually run)

Run in an Expo web preview (`npm --prefix apps/mobile run web`, port 8090), against the local Supabase stack, with a local-only test account:

- Every route screenshotted at 390 pt in dark and light, Home / Profile at 360 pt, and Home / Domains / Profile at 768 pt.
- Horizontal overflow at 360 pt: none (`scrollWidth == innerWidth`).
- End to end against the database, each step confirmed in Postgres:
  - like → `post_likes` row
  - save → shown under Saved
  - publish a post with a topic → `posts` row with `domain=design`
  - open a DM and send two messages → inbox shows the last message
  - comment and like on another member's post → `notifications` rows inserted through RLS
  - unread badge shows 2 → open the list → the rows open the post
  - Appearance Light / Dark persists across reloads
- `npx tsc --noEmit`: 0 errors.
- `npm test`: 9/9, including 3 new date-helper tests.
- `npx expo export --platform android --platform ios`: both bundles built.
- `npx expo-doctor`: 20/20.
- `node tests/db/mobile_queries.mjs`: 30/30 mobile queries valid against the local schema.

## 5. Not verified / limitations

- **No physical device or simulator run.** The visual QA used Expo's web renderer (react-native-web). Native-only behaviour was not observed on a device:
  - haptics
  - the native share sheet
  - `Appearance.setColorScheme` on alerts and keyboards
  - safe-area insets on notched phones
  - keyboard avoidance
  - Android edge-to-edge

  Run `npx expo start` with Expo Go or a dev build before release.
- Not verified with a screen reader (VoiceOver / TalkBack).
- `react-dom`, `react-native-web` and `@expo/metro-runtime` were added so the design can be checked in a browser. The web build is a QA tool, not a shipped target.
- Profile photos still can't be changed in the app (Edit profile says so). That needs an image picker and a storage upload flow.
- The inbox fix reads messages client-side. A database trigger to maintain `conversations.last_message_id` would be cheaper, but it is a schema change for the owner to approve.
- Production Supabase was not touched.
