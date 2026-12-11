# SINC: Society for Innovation, Network & Collaboration

A professional community for technology domains: a feed, domain channels, direct messages,
follow and privacy controls, notifications and rich profiles. It runs on the web and as native
Android and iOS apps, all on one Supabase backend.

| | Stack |
|---|---|
| Web | Next.js 16.5, React 19.3, TypeScript (strict), Tailwind 3.4 + design tokens, TanStack Query, Zustand |
| Mobile | Expo SDK 58, React Native 0.88 (New Architecture), Expo Router, SecureStore sessions |
| Shared | `packages/shared`: zod validation, domain catalog, design tokens, generated DB types |
| Backend | Supabase (Postgres 17 + RLS, Auth, Storage, Realtime, Edge Function), optional Socket.IO gateway |

## Quick start

```bash
npm ci
cp .env.example .env.local  # put in the local API URL and anon key from `npx supabase status`
npm run db:start && npm run db:seed   # local Supabase (ports 563xx) + sample accounts
npm run dev               # http://localhost:3000
```

Mobile:

```bash
cd apps/mobile && npm ci && cp .env.example .env && npx expo start
```

Full setup: [docs/DEVELOPMENT-GUIDE.md](docs/DEVELOPMENT-GUIDE.md).

## Checks

```bash
npm run check             # tokens, typecheck, lint, unit tests, production build
npm run test:db           # RLS regression tests + mobile query validation (local stack)
cd apps/mobile && npm run typecheck && npm test && npx expo-doctor
```

CI (`.github/workflows/ci.yml`) runs the web checks and build, plus the mobile typecheck, tests and bundle export.

## Repository layout

```
src/                 Web app (App Router in src/app, screens in src/views)
apps/mobile/         Expo app for Android and iOS
packages/shared/     Code shared by both apps
supabase/            Migrations (schema owner), config, Edge Functions
backend/             Socket.IO gateway (optional), legacy NestJS API (unused by clients)
tests/               unit, db, integration and e2e scripts
docs/                Documentation (below)
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Design system](docs/DESIGN-SYSTEM.md)
- [Database](docs/DATABASE.md)
- [Security audit](docs/SECURITY-AUDIT.md)
- [API](docs/API-DOCUMENTATION.md)
- [Development guide](docs/DEVELOPMENT-GUIDE.md)
- [Deployment guide](docs/DEPLOYMENT-GUIDE.md)
- [Mobile release checklist](docs/MOBILE-RELEASE-CHECKLIST.md)
- [Moderation and account deletion](docs/MODERATION.md)
- [Technical research](docs/TECHNICAL-RESEARCH.md)
- [Implementation report](docs/IMPLEMENTATION-REPORT.md): what was done, what was verified, and what remains

Older reports and audits are kept in `docs/architecture`, `docs/audit` and `docs/archive` for history.
