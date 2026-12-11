# Deployment guide

Nothing in this repository deploys automatically. Each step below is run by the owner.
Steps that change production or cost money are marked **[owner approval]**.

## Environments

| Environment | Web | Supabase | Mobile channel |
|---|---|---|---|
| Local | `npm run dev` | `npm run db:start` (Docker, ports 563xx) | Expo Go / dev build |
| Staging | Vercel preview deployments | A separate Supabase project (recommended) | EAS `preview` |
| Production | Vercel production | Project `kxwggglfcjkkvrlcgvya` (in use since 11 Dec 2026) | EAS `production` |

The earlier project `vctwzlsatqsuinmosnzo` is no longer used by the web or mobile apps.
`.env.local` and `apps/mobile/.env` (both gitignored) point at `kxwggglfcjkkvrlcgvya`.

## 1. Database migrations (Supabase)

The SQL files in `supabase/migrations` are the only source of schema changes.

```bash
npx supabase login                         # once
npx supabase link --project-ref <ref>      # staging first
npx supabase db push --dry-run             # review what would run
npx supabase db push                       # [owner approval] for production
```

Before pushing to production:

1. Take a backup or confirm point-in-time recovery is on (Dashboard → Database → Backups).
2. Run the same push against staging and smoke-test sign-up, posting and messaging.
3. Read every new migration. Migrations added in this work:
   - `20261211000001_fix_signup_username.sql`: replaces `handle_new_user()` (fixes username
     lowercasing and collisions). Additive; no data changes.
   - `20261211000002` and `20261211000003`: security fixes that drop and replace RLS policies (see `SECURITY-AUDIT.md`).
   - `20261211000004_content_reports_and_account_deletion.sql`: new table and functions. Additive.
   - `20261211000005_realtime_publication.sql`: adds the tables the apps subscribe to (posts,
     interactions, messages, domain messages, notifications, follow requests, updates) to the
     `supabase_realtime` publication. Without it no live updates are delivered. Additive.
   - `20261211000006_trigger_function_search_path.sql`: pins `search_path` on two trigger functions (security advisor). No policy changes.
4. Deploy the Edge Functions: `npx supabase functions deploy delete-account --project-ref kxwggglfcjkkvrlcgvya` (and `send-web-push` if used). **[owner approval]**

**Status on `kxwggglfcjkkvrlcgvya` (11 Dec 2026, evening):** all 16 migrations, up to and including
`20261211000008_stories_hardening.sql`, are applied (approved by the owner; verified: bucket private,
`purge-expired-updates` cron job scheduled, new columns, trigger and policy present, `db push --dry-run`
reports up to date). Migration 0008 made the `updates-media` bucket private, enforces
the 24-hour story lifetime and terms acceptance in the database, enables `pg_cron` with an hourly
purge, and adds `profiles.appearance` and `profiles.community_terms_accepted_at`. The web and
mobile code already deployed work both before and after it. The hosted project had no stories when
was applied, so no existing media links broke. **Update (later on 11 Dec 2026):** migration `20261211000009_content_filter.sql` is also applied
(17 migrations). Edge Functions `delete-account` and `send-web-push` are **deployed** (verify_jwt on).
Function secrets `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT` (the site URL) are set, and
the matching `NEXT_PUBLIC_VAPID_PUBLIC_KEY` is set in Vercel production. The private key exists only in
Supabase secrets. Rotate with `supabase secrets set` and update the Vercel public key together.
Production checks with throwaway accounts (all removed afterwards):
- account deletion: no token 401, wrong word 400, success 200, and every row and file gone
- story lifetime and media privacy
- reporting
- content filter
- push function rejects bad requests with 400 (keys loaded)

To apply future migrations:

```bash
npx supabase db push --db-url "$DIRECT_URL" --dry-run   # lists only the pending files
npx supabase db push --db-url "$DIRECT_URL"
```

**Never** run `supabase db reset` against a linked remote project.

## 2. Supabase project settings (Dashboard)

- **Auth → URL configuration:** Site URL = production web origin. Redirect URLs: the web origin
  plus `/**`, `sinc://**` (mobile deep link), and your Vercel preview pattern if used.
  **Owner step for `kxwggglfcjkkvrlcgvya` (not done yet):** Dashboard → Authentication → URL Configuration:
  Site URL = the production web origin (or `http://localhost:3100` until one exists). Redirect URLs:
  `http://localhost:3100/**`, `<production origin>/**`, `sinc://**`, and `exp://**` for Expo Go.
- **Auth → Providers:** Email (confirmations on). Google, if used, needs OAuth credentials in Google Cloud.
  On `kxwggglfcjkkvrlcgvya` only Email is enabled, and email confirmation is on (checked through
  `/auth/v1/settings` on 11 Dec 2026). The web login page shows "Continue with Google"; it fails until
  the Google provider is configured.
- **Auth → Passwords:** minimum length 8. Require lower, upper and digits to match `@sinc/shared` `passwordSchema`. Turn on leaked-password protection (Pro plan).
- **Auth → SMTP:** configure a custom SMTP provider before launch. The built-in mailer is rate-limited and meant for testing.
- **Edge Function secrets:** `npx supabase secrets set VAPID_PUBLIC_KEY=… VAPID_PRIVATE_KEY=… VAPID_SUBJECT=…`.
- **Database → Advisors:** run the Security and Performance advisors and resolve every warning.

## 3. Web (Vercel)

1. Import the GitHub repo in Vercel. Framework: Next.js. Root directory: repo root.
2. Node.js version: 24.x. Install: `npm ci`. Build: `npm run build`.
3. Set environment variables (Production and Preview separately) using the names in `.env.example`:
   - Public: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or the legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY`), `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `NEXT_PUBLIC_SOCKET_URL` (optional).
   - Server only: `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `PUSH_IDEMPOTENCY_STORE=postgres`.
4. Deploy a preview, check `/`, `/login`, `/privacy`, `/terms`, `/robots.txt`, `/sitemap.xml`, then promote. **[owner approval]**
5. Add the custom domain and update the Supabase Site URL to match.

**Current deployment (11 Dec 2026):** Vercel project `sinc-platform`, production URL
https://sinc-platform-sepia.vercel.app, deployed with the Vercel CLI from a clean export of `main`
(merge of PR #2, `256b34f`). Production env vars set: `NEXT_PUBLIC_SUPABASE_URL`,
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_URL`, `NEXT_PUBLIC_SITE_URL`. Not set:
`SUPABASE_SECRET_KEY`, the VAPID keys and `PUSH_IDEMPOTENCY_STORE`. Web push stays off until VAPID keys exist;
add those three together. The GitHub repo `sivakumarelango10-art/sinc-app` is connected (11 Dec 2026):
pushes to `main` deploy to production, and other branches and PRs get preview deployments. The older Vercel project `sincommunity` (www.sincommunity.in, Vite)
was not touched. Moving that domain to `sinc-platform` is an owner decision, because it serves the
older app on the old Supabase project.

**Owner step after any new web origin:** in Supabase → Authentication → URL Configuration, set the
Site URL to the production origin (now https://sinc-platform-sepia.vercel.app) and add
`https://sinc-platform-sepia.vercel.app/**` to the redirect URLs. Until then, confirmation and
password-reset emails link to the project's default Site URL.

**Security headers:** `poweredByHeader` is off. A Content-Security-Policy is not configured yet (see `SECURITY-AUDIT.md`). Add one after listing the image and connect origins in use.

## 4. Socket gateway (optional)

The web app works without it; typing and presence indicators are simply absent. To run it:
- Host `backend/socket-gateway/server.js` on any Node host that supports WebSockets (Render, Fly.io, Railway). Vercel functions cannot hold sockets.
- Env: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` (or `SUPABASE_ANON_KEY`), `SOCKET_CORS_ORIGIN=<web origin>` (never `*` in production), `SOCKET_PORT`.
- Set `NEXT_PUBLIC_SOCKET_URL` on Vercel to the gateway URL.

## 5. Mobile (EAS)

```bash
cd apps/mobile
npm i -g eas-cli
eas login                      # owner's Expo account
eas init                       # creates the project; put the id in EAS_PROJECT_ID
eas env:create …               # EXPO_PUBLIC_SUPABASE_URL / _PUBLISHABLE_KEY / EXPO_PUBLIC_WEB_URL per environment
```

Set the real identifiers (they are permanent once published):
- `SINC_IOS_BUNDLE_ID`, e.g. `com.<company>.sinc`
- `SINC_ANDROID_PACKAGE`, e.g. `com.<company>.sinc`

Builds:

```bash
eas build --profile preview --platform android     # internal APK for testers
eas build --profile production --platform all      # store builds [owner approval: uses build credits]
eas submit --profile production --platform android # Play internal track, draft [owner approval]
eas submit --profile production --platform ios     # TestFlight [owner approval]
```

See `MOBILE-RELEASE-CHECKLIST.md` before the first submission.

## 6. Rollback

- **Web:** in Vercel, promote the previous deployment.
- **Database:** write a forward migration that reverts the change. Do not delete migration files
  that have been applied. For data loss, restore with PITR.
- **Mobile:** ship a fixed build. With EAS Update configured, publish a JS-only fix to the affected channel.

## Brand assets

Logo, favicons, PWA icons, the social image, the app icon, the adaptive icon and the splash screen are all generated from `brand/source/sinc-emblem.png`:

```bash
npm run brand     # rewrites public/brand/* and apps/mobile/assets/*
```

Commit the generated files. The web deploy picks them up on the next push. App icons and the splash screen change in the next EAS build (store builds embed them). See [LOGO-ASSET-GUIDE.md](LOGO-ASSET-GUIDE.md).

## Verification run (12 Dec 2026)

Production checked from scratch, with throwaway accounts deleted afterwards:
- **Database:** `supabase db push --dry-run` reports up to date.
- **Edge Functions:** `delete-account` and `send-web-push` are active, with `verify_jwt` on and the VAPID secrets present.
- **Database rules:**
  - 0 public tables without RLS; 107 policies
  - `updates-media` private
  - `purge-expired-updates` scheduled
  - 15 blocked phrases; report queue empty
- **Stories:** the terms are required first; the owner can't extend the 24 h lifetime; the public URL returns 400, a viewer's signed URL 200; views and the viewer list work; reporting works.
- **Account deletion:** account, rows and files are removed.
- **Content filter:** refuses blocked phrases; members can't read the list.
- **Push function:** 401 without a token, 400 for a bad payload.
- **Website:** `main` deployed (Vercel success); `/`, `/login`, `/privacy`, `/terms`, `/child-safety`, the manifest and the icons return 200.
