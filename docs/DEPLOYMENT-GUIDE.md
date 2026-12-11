# Deployment guide

Nothing in this repository deploys automatically. Each step below is run by the owner.
Steps that change production or cost money are marked **[owner approval]**.

## Environments

| Environment | Web | Supabase | Mobile channel |
|---|---|---|---|
| Local | `npm run dev` | `npm run db:start` (Docker, ports 563xx) | Expo Go / dev build |
| Staging | Vercel preview deployments | A separate Supabase project (recommended) | EAS `preview` |
| Production | Vercel production | Project `vctwzlsatqsuinmosnzo` | EAS `production` |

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
4. Deploy the Edge Functions: `npx supabase functions deploy delete-account` (and `send-web-push` if used). **[owner approval]**

**Never** run `supabase db reset` against a linked remote project.

## 2. Supabase project settings (Dashboard)

- **Auth → URL configuration:** Site URL = production web origin. Redirect URLs: the web origin
  plus `/**`, `sinc://**` (mobile deep link), and your Vercel preview pattern if used.
- **Auth → Providers:** Email (confirmations on). Google, if used, needs OAuth credentials in Google Cloud.
- **Auth → Passwords:** minimum length 8. Require lower, upper and digits to match `@sinc/shared` `passwordSchema`. Turn on leaked-password protection (Pro plan).
- **Auth → SMTP:** configure a custom SMTP provider before launch. The built-in mailer is rate-limited and meant for testing.
- **Edge Function secrets:** `npx supabase secrets set VAPID_PUBLIC_KEY=… VAPID_PRIVATE_KEY=… VAPID_SUBJECT=…`.
- **Database → Advisors:** run the Security and Performance advisors and resolve every warning.

## 3. Web (Vercel)

1. Import the GitHub repo in Vercel. Framework: Next.js. Root directory: repo root.
2. Node.js version: 24.x. Install: `npm ci`. Build: `npm run build`.
3. Set environment variables (Production and Preview separately) using the names in `.env.example`:
   - Public: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `NEXT_PUBLIC_SOCKET_URL` (optional).
   - Server only: `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `PUSH_IDEMPOTENCY_STORE=postgres`.
4. Deploy a preview, check `/`, `/login`, `/privacy`, `/terms`, `/robots.txt`, `/sitemap.xml`, then promote. **[owner approval]**
5. Add the custom domain and update the Supabase Site URL to match.

**Security headers:** `poweredByHeader` is off. A Content-Security-Policy is not configured yet (see `SECURITY-AUDIT.md`). Add one after listing the image and connect origins in use.

## 4. Socket gateway (optional)

The web app works without it; typing and presence indicators are simply absent. To run it:
- Host `backend/socket-gateway/server.js` on any Node host that supports WebSockets (Render, Fly.io, Railway). Vercel functions cannot hold sockets.
- Env: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SOCKET_CORS_ORIGIN=<web origin>` (never `*` in production), `SOCKET_PORT`.
- Set `NEXT_PUBLIC_SOCKET_URL` on Vercel to the gateway URL.

## 5. Mobile (EAS)

```bash
cd apps/mobile
npm i -g eas-cli
eas login                      # owner's Expo account
eas init                       # creates the project; put the id in EAS_PROJECT_ID
eas env:create …               # EXPO_PUBLIC_SUPABASE_URL / _ANON_KEY / EXPO_PUBLIC_WEB_URL per environment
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
