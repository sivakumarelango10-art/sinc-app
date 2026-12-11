# SINC architecture

SINC is a professional community for technology domains. One Supabase project serves
three clients: the web app, the Android app and the iOS app.

```
                ┌──────────────────────────┐
                │  packages/shared          │  validation (zod), domain catalog,
                │  @sinc/shared             │  format helpers, design tokens, DB types
                └─────────┬────────┬────────┘
                          │        │
         ┌────────────────▼─┐   ┌──▼─────────────────────┐
         │ Web (Next.js 16) │   │ Mobile (Expo SDK 58)    │
         │ repo root, src/  │   │ apps/mobile             │
         └──┬────────┬──────┘   └──┬──────────────────────┘
            │        │ /api/*-web-push (server routes)
            │        ▼             │
            │  Node runtime on     │
            │  Vercel (service key │
            │  server-side only)   │
            ▼                      ▼
     ┌──────────────────────────────────────┐      ┌────────────────────┐
     │ Supabase: Postgres + RLS, Auth,      │◄─────┤ Socket gateway     │
     │ Storage, Realtime, Edge Function     │      │ backend/socket-    │
     │ send-web-push                         │      │ gateway (optional) │
     └──────────────────────────────────────┘      └────────────────────┘
```

## Repository layout

| Path | What it is |
|---|---|
| `src/` | Web app (Next.js App Router). |
| `src/app/` | Routes. Most `page.tsx` files render the shared shell `MainAppContent` from `src/App.tsx`. `privacy` and `terms` are standalone server pages. `api/` holds the three web-push routes. |
| `src/views/` | Screen components (Feed, Profile, Messages, Search, Settings, …). |
| `src/components/` | Shared UI. `legal/` serves the public pages. |
| `src/lib/` | Supabase client, services (posts, social, location, push), `serverAuth.ts` (server-only). |
| `src/messaging/`, `src/notifications/` | Feature modules: hooks plus services. |
| `src/styles/tokens.css` | Generated from `packages/shared`. Do not edit by hand. |
| `src/styles/refinements.css` | Base rendering, focus ring, empty and loading states, public-page styles. |
| `apps/mobile/` | Expo Router app for Android and iOS. |
| `packages/shared/` | Source-only TypeScript package that both apps consume. |
| `supabase/` | CLI config (`config.jsonc`), SQL migrations (the only schema owner), Edge Function. |
| `backend/socket-gateway/` | Optional Socket.IO relay for typing and presence. |
| `backend/api/` | Earlier NestJS + Prisma API. Not used by either client. Prisma migrations are deliberately disabled; SQL migrations own the schema. |
| `tests/` | Unit tests (`node:test` plus legacy runners), integration and e2e scripts. |
| `scripts/generate-tokens.mjs` | Token → CSS generator with a WCAG AA contrast gate. |

## Web app

- **Framework:** Next.js 16.5, React 19.3, TypeScript strict, Tailwind 3.4 plus CSS variables.
- **Routing:** URLs exist as App Router pages for deep links and SEO metadata. Inside the
  signed-in shell, `src/App.tsx` switches views from route state (`src/lib/routeUtils.ts`).
  This SPA-in-Next pattern predates this work. Moving each view to true route segments is
  the main web tech-debt item (see `IMPLEMENTATION-REPORT.md`).
- **Data:** the browser talks to Supabase directly with the publishable (anon) key. RLS is
  the security boundary. TanStack Query caches server state; Zustand holds UI state.
- **Server code:** only the `/api/*-web-push` routes run on the server. They verify the caller's
  Supabase JWT and use `SUPABASE_SECRET_KEY` (server-only, never `NEXT_PUBLIC_`).
- **Fonts:** Plus Jakarta Sans through `next/font` (self-hosted at build time, no runtime Google request).
- **SEO:** metadata in `layout.tsx`, `robots.ts`, `sitemap.ts`, web manifest. Signed-in areas are disallowed in robots.

## Mobile app

- **Framework:** Expo SDK 58, React Native 0.88, React 19.3, New Architecture, Expo Router (file routes in `apps/mobile/src/app`).
- **Navigation:** root `Stack` with `Stack.Protected` guards. Signed-out users see `(auth)`;
  signed-in users see `(app)`, which holds a tab bar (Feed, Domains, Messages, Search, Profile)
  plus stack screens (post, user, conversation, domain channel, notifications, settings) and
  modals (compose, edit profile).
- **Session:** `@supabase/supabase-js` with a SecureStore adapter that splits the session into
  chunks under the roughly 2 KB per-item limit, PKCE flow, and token refresh tied to AppState.
- **Server state:** TanStack Query. `onlineManager` follows NetInfo; focus follows AppState.
  Like and save are optimistic with rollback. Realtime inserts invalidate the related queries.
- **Shared code:** Metro `watchFolders` plus `extraNodeModules` resolve `@sinc/shared` from `packages/shared/src`.

## Shared package

`@sinc/shared` ships TypeScript source and has no build step. Both bundlers transpile it.

- `validation/`: auth and content schemas (password policy, length limits). Use them on both clients so the rules cannot drift.
- `catalog/domains.ts`: the 12 domains, 3 channels, feed categories and label helpers.
- `tokens/`: colors (dark and light), spacing, radius, type scale, elevation, motion, breakpoints, touch target.
- `types/database.ts`: currently a placeholder (`any`). Run `npm run db:types` against a local stack to generate real types.

## Realtime

- **Supabase Realtime:** postgres change streams for messages, domain messages and notifications. Both clients use it.
- **Socket gateway:** typing indicators and presence only. Every handshake must carry a valid
  Supabase JWT (ES256 through JWKS, HS256 fallback). Conversation rooms check membership.

## Notifications

- Rows in `notifications` are written by the app and delivered in-app through Realtime.
- **Web push:** a service worker (`public/sw.js`), VAPID keys and the `/api/send-web-push`
  route. Delivery includes authorization, block and visibility checks, plus an idempotency store.
- **Native push:** not implemented yet. It needs `expo-notifications`, FCM and APNs credentials, and a
  `device_tokens` table. See `MOBILE-RELEASE-CHECKLIST.md`.
