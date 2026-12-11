# Implementation report

**Branch:** `feat/high-fidelity-platform` (from `main`, which holds the untouched baseline import).
**Date:** 11 December 2026.

This report states only what was executed. "Not verified" means exactly that.

## 1. Summary

The existing SINC web app was upgraded, cleaned of fabricated data and hardened. A native
mobile app was added for Android and iOS, sharing validation, catalog, design tokens and DB types with the web.
Two serious access-control holes in the database rules were found, reproduced and fixed.
A full documentation set was written.

Nothing was deployed. Nothing was applied to the production database. No accounts were
created and no money was spent.

## 2. What changed

### Web
- **Platform upgrade:** Next.js 14.2 → 16.5.1, React 18.3 → 19.3, ESLint 9 flat config, strict TypeScript
  with build-time type checking (no `ignoreBuildErrors`), Plus Jakarta Sans via `next/font`, and
  metadata, robots, sitemap and manifest.
- **Data honesty:** fabricated content removed.
  - Fake trending percentages are now computed from real post counts.
  - Mock "who to follow", share targets and user lookups removed.
  - Placeholder job listings replaced by an honest empty state.
  - Truncated-content "titles" and the silent `'tech'` domain default removed.
  - Presence no longer reports unknown users as online.
- **Crash fixes:** three components called hooks conditionally (rules-of-hooks): profile item post and update modals, and message detail.
- **Design system:** shared tokens with an enforced WCAG AA contrast gate, generated into CSS
  and mapped onto the legacy variable names. 105 duplicate token declarations removed from
  `index.css`. New `refinements.css` adds focus ring, skip link, empty and skeleton states, and reduced motion.
- **Accessibility:** a single `<main>` per page, a skip link, labelled search inputs, and one `<h1>` per signed-in page.
- **Public pages:** `/privacy` and `/terms`. Text reflects what the code actually collects; legal entity and contact are `[placeholders]`.
- **Messaging:** conversations are created through the new secure RPC.

### Mobile (`apps/mobile`, new)
- **Platform:** Expo SDK 58, RN 0.88, Expo Router with protected route groups.
- **Screens:** sign-in, sign-up, forgot password, feed (infinite scroll, pull-to-refresh,
  category filter), post detail and comments, compose, domains and channel chat, direct messages,
  search, profiles, edit profile, notifications, settings.
- **Session and data:** Keychain / Keystore sessions (chunked), PKCE, refresh tied to app state,
  offline-aware query manager, optimistic like and save with rollback, realtime invalidation.
- **Release setup:** icons and splash generated from the SINC emblem; EAS build profiles with placeholder identifiers.

### Shared (`packages/shared`, new)
- Auth and content validation (zod 4), domain catalog, format helpers, tokens, contrast utility.
- `Database` types generated from the local schema.

### Database (3 new migrations, local only)
- `20261211000001`: signup trigger username fix.
- `20261211000002`: **Critical.** Users could join any conversation and read it.
- `20261211000003`: **High.** Followers could self-accept requests to private profiles.

### Backend
- **Socket gateway:** room joins verify membership; the arbitrary notification relay is off by default.

### Repo and tooling
- Git initialized. The baseline was pushed to `main` after scrubbing hardcoded test passwords and a key from 40 test files.
- `.gitignore` and `.gitattributes` hardened.
- Local Supabase on ports 563xx, so it does not collide with your other project or Windows reserved ports.
- Local seed accounts.
- CI workflow.
- `tests/db` added: SQL RLS regression tests plus validation of every mobile query against the real schema.

## 3. Verification actually performed

| Check | Result |
|---|---|
| `npm run tokens:check` | Pass (contrast AA in both themes) |
| `npm run typecheck` (web) | 0 errors |
| `npm run lint` | 0 errors, 920 warnings (advisory React Compiler and `any` rules, set to warn deliberately) |
| `npm run test:unit` | Pass: shared 6/6, env guard 9/9, web-push security 70/70, Prisma ownership, socket security 17/17 |
| `npm run build` | Pass: 30 routes |
| `npm run test:db` (local stack) | Pass: `rls_conversations`, `rls_follow_requests`, 21/21 mobile queries |
| All 12 migrations on a fresh local DB | Apply cleanly |
| Exploits S1 and S2 | Reproduced before the fix and blocked after it (transactions rolled back) |
| Mobile `tsc --noEmit` | 0 errors |
| Mobile `npm test` | 6/6 |
| `expo-doctor` | 20/20 |
| `expo export` (Android + iOS) | Both Hermes bundles built |
| Browser (local stack, seed account) | Sign-in, feed with real data, trending, profile, domains, search, settings, notifications, saved. DM creation via the RPC, sending a message, offline presence. No console errors on 8 screens. |
| Responsive | No horizontal overflow: 5 public pages × 9 widths (360–1920) and 7 signed-in pages × 5 widths (360, 390, 768, 1024, 1920). Visual checks at 375, 390, 1280 and 1440. |
| Accessibility scan | No unlabelled buttons, links or images on 6 signed-in pages after fixes. One `<main>` and one `<h1>` each. |

## 4. Not done or not verified

- **Mobile on a device or emulator:** not run. Bundling, types and logic tests pass, but no
  screen was rendered on Android or iOS. Run `npx expo start` and test on devices before any release.
- **Production database:** not inspected and not changed. It may differ from the migrations. See `SECURITY-AUDIT.md` → "Verify production".
- **Playwright end-to-end suite:** not set up. `@playwright/test` is not installed, and the dead
  `test:e2e` script was removed. The legacy scripts in `tests/e2e` were not run.
- **Lighthouse and Core Web Vitals:** not measured.
- **Screen reader passes** (VoiceOver, TalkBack, NVDA): not done. Only automated DOM checks ran.
- **Native push** (FCM / APNs): not implemented. Web push is unchanged.
- **Image upload on mobile:** not implemented. The unused image-picker permission was removed so the app declares nothing it does not use.
- **Account deletion and reporting on mobile:** built and type-checked, but never tapped through on a device. The web flows were tested in the browser.
- **Moderator tooling:** none in the apps. Reports are reviewed with SQL (`MODERATION.md`).
- **SPA-in-Next routing:** views are still switched inside `App.tsx`, not by real route
  segments. This is the largest web refactor left. It limits code-splitting and per-route loading states.
- **Design debt:** `index.css` is about 9k lines with duplicate selectors, the domain rail has no
  visible labels, chip styles are inconsistent, and the sidebar stays open as a drawer when the window shrinks from desktop to mobile width.
- **Conversation list:** does not refresh its last-message preview right after sending (correct after reload).
- **Open security items:** public storage buckets (private-profile media reachable by URL), no CSP or security
  headers, gateway CORS default `*`, and dead or duplicate policies. Details in `SECURITY-AUDIT.md`.

## 5. Owner actions required

1. **Rotate** the test-account passwords that were hardcoded in test files (removed before commit, but they existed in plaintext).
2. **Review and approve** applying migrations `20261211000001`–`…000004` to production. They drop and
   replace RLS policies. Run the "Verify production" queries first, including the check for rows that may have been created through the holes.
3. **Deploy web and mobile clients that use `get_or_create_direct_conversation`** in the same release
   as migration `…000002`. Older clients will fail to start new DMs once the INSERT policies are gone.
4. **Provide permanent identifiers and legal details:**
   - bundle ID and package name
   - Apple and Google developer accounts
   - legal entity, contact email, data-retention period and minimum age for `/privacy` and `/terms`
5. **Deploy the `delete-account` Edge Function** (`npx supabase functions deploy delete-account`) together with migration `…000004`.
6. **Set up a moderation routine.** Review `content_reports` at least daily (`MODERATION.md`), and publish a support contact.
7. **GitGuardian:** mark the two PR incidents as resolved / test credentials in the GitGuardian dashboard. The flagged values were local-only Docker test passwords, now removed from the code, but they remain in earlier commits on the branch. Alternatively, approve rewriting the branch history (a force-push).

## 6. Update: account deletion and content reporting (11 December 2026, later the same day)

**Built**
- **Database:** `content_reports` table with a validation trigger and RLS. Migration `20261211000004`.
- **Edge Function:** `delete-account`.
- **Shared:** report reasons, schema and error messages.
- **Web:**
  - an accessible dialog component
  - Report on posts, comments, profiles, direct and domain messages
  - Block, with confirmation, on profiles
  - Settings → Delete account
  - a confirmation on the sign-in page after deletion
- **Mobile:**
  - report sheet, plus a Report/Block menu on posts and long-press on comments and messages (with a screen-reader action)
  - Report and Block on profiles
  - Delete-account screen
- **Honesty fixes found along the way:**
  - the verified badge now shows only for `is_verified` profiles
  - sent DMs show "Sent" instead of an unconditional read tick
- **Privacy policy:** now describes in-app deletion and report review.

**CI fixes from PR #1**
- The mobile job could not resolve `zod` from shared code. The mobile tsconfig now maps it to the app's own packages.
- The GitGuardian findings were local-only test passwords. They are replaced by random per-run passwords created through the local admin API.

**Verified**
- `tests/db/rls_content_reports.sql`: forced reporter, owner and status; visibility; duplicates; self-report; allowed reasons; no edit or delete; privacy; storage helper locked to the service role.
- `tests/db/account_deletion.mjs`: refusals, full cascade, 2 storage files removed, report kept without reporter, bystander intact.
- 23/23 mobile queries and writes valid against the schema.
- **Web browser test on the local stack:** report filed (DB row checked), member blocked, account deleted through Settings (auth, profile and blocks gone), notice shown on sign-in.
- **Mobile:** `tsc`, tests 6/6, `expo export` for Android and iOS, `expo-doctor` 20/20.

**Not verified:** the mobile flows on a device.

## 6b. Update: hosted Supabase project `kxwggglfcjkkvrlcgvya` (11 December 2026, evening)

SINC now uses Supabase project `kxwggglfcjkkvrlcgvya`; `vctwzlsatqsuinmosnzo` is no longer used.
The repository was also moved by the owner from `F:\SINC-APP\SINC-platform-master` to `F:\SINC-APP`.

**Executed:**
- Read-only inspection first: the project had no public tables, no auth users, no buckets and no migration history.
- `supabase db push` applied the 12 existing migrations, then two new ones:
  `20261211000005_realtime_publication.sql` (the apps subscribed to tables that were never published,
  so no live updates arrived) and `20261211000006_trigger_function_search_path.sql` (security advisor).
- Verified read-only: 14 migrations recorded; 30/30 public tables with RLS on and policies present;
  the "Verify production" queries in `SECURITY-AUDIT.md` return the expected results; 10 tables in the realtime publication.
- Advisors: security clean; 65 performance warnings left (see `DATABASE.md` → Advisors).
- Types generated from the hosted schema match `packages/shared/src/types/database.ts` exactly.
- Web and mobile now also read the publishable-key variable names (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`,
  `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_PUBLISHABLE_KEY` for the gateway). The legacy anon names still work.
- `apps/mobile/.env` (gitignored) points at the project. `.claude/launch.json` no longer uses the old subfolder.
- Checks: web `tsc` pass, mobile `tsc` pass, lint 0 errors (921 warnings), web unit tests pass,
  mobile unit tests 6/6, token contrast check pass, `next build` pass.
- The web app ran on port 3100 against the hosted project: the login page loads with the backend configured,
  and anonymous REST reads return seeded `domains` while private tables return no rows.

**Hosted flow check (API level, owner-approved test accounts):** two confirmed test accounts were
created with the admin API (`sinc-test-1@example.com`, `sinc-test-2@example.com`; passwords only in the
gitignored `.env.local` as `SINC_TEST_PASSWORD` / `SINC_TEST_PASSWORD_2`). Sessions were issued through
the admin API (magic link + verify), then these checks passed against `kxwggglfcjkkvrlcgvya`:
profile row created by the sign-up trigger; user 1 cannot read user 2's private details; user 1 can post;
user 2 can read but not edit that post; `get_or_create_direct_conversation` returns the same conversation
from both sides; user 1 can send a message and user 2 receives it; a signed-out client cannot read it;
a direct insert into `conversation_members` is refused (42501); Realtime delivers the new message to user 2.
One test post and one test conversation remain on the project.

**Not done or not verified:**
- Sign-in through the web form against the hosted project: not run by the agent (it does not type
  passwords into sign-in forms). The owner can sign in with the test account below.
- Edge Functions `delete-account` and `send-web-push`: not deployed (no Supabase access token; the Supabase MCP server was not signed in).
- Auth URL configuration and the Google provider: owner steps in `DEPLOYMENT-GUIDE.md` §2.
- Mobile on a device or emulator: not run.

## 7. Recommended next steps (in order)

1. Private media buckets with signed URLs; security headers / CSP.
2. Run the mobile app on devices and fix what shows up. Add Maestro or Detox smoke flows.
3. Playwright smoke suite against the local stack (sign-in, post, DM) in CI with `supabase start`.
4. Move views to real App Router segments, one area at a time (Messages first).
5. A small moderator screen (web, role-gated) for the report queue.
6. Consolidate `index.css` onto the token layer.


## Update: Stories, Updates, theme and store readiness (11 Dec 2026)

**Git:** no open PRs existed (PR #5, the mobile redesign, was already merged), and `main` has no branch protection. Work was pushed directly to `main`:

| Commit | What |
|---|---|
| `1f72836` | Web shell redesign recovered from the stopped web session, plus the doubled-wordmark logo fix |
| `8d964f5` | Stories on web and mobile, stories backend hardening (migration 0008), redesigned dark theme, account theme sync, lint fixes |
| `b7f22d0` | Story posting keeps working before migration 0008 reaches a database |

Details:
- [STORIES-IMPLEMENTATION.md](STORIES-IMPLEMENTATION.md)
- [UPDATES-IMPLEMENTATION.md](UPDATES-IMPLEMENTATION.md)
- [THEME-REDESIGN.md](THEME-REDESIGN.md)
- [STORE-COMPLIANCE.md](STORE-COMPLIANCE.md)
- [SECURITY-AUDIT.md](SECURITY-AUDIT.md) S11–S17

**Checks run:**
- Web:
  - `npm run check` exits 0: tokens + contrast, tsc, ESLint 0 errors (942 legacy warnings), unit tests 11/11, production build.
  - Note: lint had been crashing on a nested worktree config; fixed.
- Database: 4/4 RLS suites, including the new `rls_stories.sql`; 30/30 mobile queries valid.
- Mobile: tsc clean, 9/9 tests, Android and iOS bundles exported, expo-doctor 20/20.
- Browser: stories, story media, seen-state sync and the theme were verified end to end against the local database (details in each document).

**Blockers / owner actions:**
1. ~~Apply migration 0008 to the hosted project~~ (done 11 Dec 2026, owner-approved, verified).
2. Deploy the `delete-account` Edge Function.
3. Supply a real contact email.
4. Set a moderation routine and decide on automated filtering.
5. Publish child-safety standards.
6. Set bundle IDs and signing.
7. Fill in the privacy labels and Data safety form.
8. Test on physical devices.

## Update: production rollout (11 Dec 2026, owner-approved)

- **Database:** migrations 0008 (stories hardening) and 0009 (content filter) are applied to `kxwggglfcjkkvrlcgvya`; 17 in total, and `db push --dry-run` reports up to date.
- **Edge Functions:** `delete-account` and `send-web-push` are deployed. VAPID keys were generated; the private key is only in Supabase secrets, and the public key is in Vercel production.
- **Verified on production** with throwaway accounts, all removed afterwards:
  - account deletion end to end (rows and media gone)
  - terms required before stories, 24 h lifetime that the owner cannot extend
  - private media (public URL 400, viewer signed URL 200), views and the viewer list
  - reporting with the owner resolved server-side
  - content filter (whole words only; members cannot read the list)
  - push function configured
- **Added:**
  - terms gate on web post creation
  - server-side content filter
  - moderation console (`scripts/moderation.mjs`)
  - child-safety standards page (`/child-safety`)
  - privacy policy sections for stories and moderation
  - story media removed when a story is deleted on the web
- **Not done:**
  - native device test: the emulator needs ~7.4 GB free on C:, and 5.7 GB was available
  - image and video moderation
  - owner-only items: legal names, contact emails, bundle IDs and signing, store forms

## Update: cleanup, company identity, branding and native testing (12 Dec 2026)

- **Branding:**
  - The owner-supplied logo matches the triadic emblem (`brand/source/`). The website had been using a different "corporate" emblem; that is now fixed.
  - One master file and one generator (`npm run brand`) produce every web and mobile logo asset; `BrandLogo` (web and mobile) and `BRAND` (`@sinc/shared`) are the only references.
  - Typeset "SINC" wordmark until official wordmark artwork exists.
  - See [BRAND-GUIDELINES.md](BRAND-GUIDELINES.md) and [LOGO-ASSET-GUIDE.md](LOGO-ASSET-GUIDE.md).
- **Company identity:** a new README with the company story, plus [COMPANY-STORY.md](COMPANY-STORY.md). Unknown company facts are placeholders.
- **Cleanup:**
  - exact duplicates removed
  - 77 committed report files and screenshots archived and git-ignored (183 untracked screenshots moved out to F:)
  - 4 dead source files removed
  - dependency fixes
  - See [CODEBASE-AUDIT.md](CODEBASE-AUDIT.md).
- **Storage:** a new Android emulator, `SINC_Pixel_API_36`, keeps its disk on `F:\Android\AVD`. QA artifacts are on `F:\Android\qa` and `F:\SINC-QA` (outside the repo).
- **Native testing (Android 16 emulator, Expo Go):**
  - sign-in, with errors shown correctly
  - Home: stories tray, feed, brand header
  - story viewer: progress, swipe down to close, seen state updated
  - Settings → Dark, picked up from the account and switched
  - Profile in dark mode
  - system photo picker with no permission prompt
  - story upload from a gallery file with real progress, stored as a JPEG in the private bucket
- **Not run:** iOS (needs a Mac or EAS); a physical Android phone.
- **Production:** re-verified from scratch (see DEPLOYMENT-GUIDE "Verification run").
