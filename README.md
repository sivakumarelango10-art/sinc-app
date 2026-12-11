<p align="center">
  <img src="brand/source/sinc-emblem.png" alt="SINC logo" width="120" height="120" />
</p>

<h1 align="center">SINC</h1>
<p align="center"><strong>Society for Innovation, Network &amp; Collaboration</strong><br/>Where ambition finds its people.</p>

<p align="center">
  Web · Android · iOS &nbsp;|&nbsp; Next.js · Expo · Supabase
</p>

---

## 1. Who we are

SINC is a professional community platform. People share their work, follow people whose work they respect, talk in focused domain communities, and collaborate directly. It is one product on the web and as native apps for Android and iPhone, built on a single secure backend.

> **Company details to add:** legal entity name `[Company legal name]`, founding date `[year]`, founders `[names]`, location `[city, country]`. These are left as placeholders on purpose; nothing about the company's history has been invented here.

## 2. Our story

SINC was built around a simple observation: ambitious people do their best work when they are surrounded by others who care about the same craft. General-purpose social networks reward reach and noise. Professional networks reward polish. Neither is a good place to show work in progress, ask a real question, or find the three people in your field you should be talking to.

SINC is our answer: a network organised around **what you do** (technology, design, AI, research, business and more) rather than around who you already know. The fuller narrative is in [docs/COMPANY-STORY.md](docs/COMPANY-STORY.md).

`[Founding story: when and why the founders started SINC. Owner to write.]`

## 3. Vision

A world where anyone building something meaningful can find the people, knowledge and opportunities to move it forward, whatever their title or network today.

## 4. Mission

Give builders, designers, researchers and professionals a trusted place to share their work, learn from each other in focused communities, and turn conversations into collaboration.

## 5. The problem

- **Signal is buried.** Useful professional conversation is scattered across feeds optimised for engagement, not expertise.
- **Communities are either too broad or too closed.** Large networks lack focus; private groups are hard to discover and join.
- **Work in progress has no home.** People share finished achievements, not the projects, questions and short updates that actually lead to collaboration.
- **Trust and safety are an afterthought.** Members have little control over who sees their content, and abuse is slow to be handled.

## 6. Our solution

SINC brings the pieces professionals need into one focused, safe product:

- A **feed** of posts filtered by topic, so you see work in your field.
- **Domains**: communities for Tech, Design, AI, Machine Learning, Cybersecurity, Business, Finance, Research and more, each with General, Doubts and Work & Jobs channels.
- **Updates** (stories): short posts that last 24 hours, for what you are working on right now.
- **Rich profiles**: experience, education, projects, certifications, achievements and skills.
- **Direct messages** and real-time notifications.
- **Privacy and safety by design**: private profiles, follow approval, blocking, reporting, content filtering and in-app account deletion.

## 7. What makes SINC different

| | |
|---|---|
| **Organised by craft** | Domains and topics come first; the network forms around the work. |
| **Built for work in progress** | 24-hour Updates and domain channels make it normal to share early and ask questions. |
| **Private by default where it matters** | Visibility rules are enforced in the database (row-level security), not just hidden in the interface. |
| **One account, every platform** | The website and the Android and iOS apps share the same data, design system and preferences, including your light or dark theme. |
| **Safety is a feature** | Reporting, blocking, a server-side content filter, terms acceptance before posting, and account deletion are built in. |

## 8. Product overview

| Area | What members can do |
|---|---|
| Home feed | Read and filter posts by topic; like, comment, save and share; create posts with images, video, links or code |
| Updates | Post photo, video or text stories for 24 hours; see who viewed yours; report or block |
| Domains | Join topic communities and talk in their channels |
| Messages | Private one-to-one conversations with real-time delivery |
| Profiles | Showcase experience, education, projects, certifications, achievements and skills; public or private |
| Search | Find members by name or username |
| Notifications | Likes, comments, follows and messages, in real time |
| Settings | Appearance (light, dark, system), privacy, account deletion |

## 9. Key features

- Real-time messaging, notifications and Updates (Supabase Realtime)
- Private profiles with follow approval; blocking that hides content both ways
- 24-hour Updates with private media storage and viewer lists
- Report any post, comment, message, profile or Update; moderation console for the team
- Server-side filter for spam, scams and explicit language
- Saved posts, profile strength guidance, shareable post links
- Light, dark and system themes, synchronised across web and mobile
- Accessible, responsive web interface and native mobile apps

## 10. Website and mobile apps

| Platform | Technology | Where |
|---|---|---|
| Website | Next.js 16 (App Router), React 19 | `src/` · production: `[custom domain]` (currently deployed on Vercel) |
| Android | Expo SDK 58, React Native 0.88 | `apps/mobile/` · Google Play: `[listing pending]` |
| iOS | Expo SDK 58, React Native 0.88 | `apps/mobile/` · App Store: `[listing pending]` |

The website is a responsive web application; the mobile apps are native (Expo Router screens, native navigation, gestures and system pickers), not a wrapped website. Both use the same backend, validation rules and design tokens from `packages/shared`.

## 11. Technology stack

| Layer | Technology |
|---|---|
| Web | Next.js 16.5, React 19.3, TypeScript (strict), Tailwind CSS 3.4, TanStack Query, Zustand |
| Mobile | Expo SDK 58, React Native 0.88 (New Architecture), Expo Router, Reanimated 4, Gesture Handler 3, expo-video, expo-image-picker |
| Shared | `@sinc/shared`: brand configuration, design tokens with a contrast check, zod validation, domain and story catalogs, generated database types |
| Backend | Supabase: Postgres 17 with row-level security, Auth (PKCE), Storage, Realtime, Edge Functions (Deno), pg_cron |
| Optional | Socket.IO gateway (`backend/socket-gateway`) for presence |
| Delivery | GitHub Actions CI, Vercel (web), EAS Build (mobile, not yet configured) |

## 12. Architecture

```
Web (Next.js)  ─┐                     ┌─ Postgres 17 + RLS (all authorization)
Android (Expo) ─┼─ supabase-js (anon) ─┼─ Auth · Storage (private story media) · Realtime
iOS (Expo)     ─┘   + @sinc/shared     └─ Edge Functions: delete-account, send-web-push
```

Every client talks to Supabase with the public key only; what a member may read or write is decided by database policies. Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## 13. Security and privacy

- Authorization in the database (row-level security), with regression tests in `tests/db/`
- Sessions in the iOS Keychain and Android Keystore; PKCE sign-in
- Story media in a private bucket, served through short-lived signed links only while visible
- No advertising trackers; minimal mobile permissions (no camera, microphone, location or contacts)
- Reporting, blocking, content filtering, a moderation console, and in-app account deletion

See [docs/SECURITY-AUDIT.md](docs/SECURITY-AUDIT.md), [docs/STORE-COMPLIANCE.md](docs/STORE-COMPLIANCE.md) and the in-app [Privacy Policy](src/app/privacy/page.tsx) and [Child Safety Standards](src/app/child-safety/page.tsx).

## 14. Development philosophy

- **Security lives in the database.** Interfaces can be bypassed; policies cannot.
- **One source of truth.** Tokens, validation, brand and types live in `packages/shared` and are used by every app.
- **Native where it matters.** Mobile screens are built for touch, not shrunk from desktop.
- **Honest software.** No placeholder data in production paths; nothing is reported as tested unless it ran.
- **Accessible by default.** Contrast-checked colours, labelled controls, reduced-motion support.

## 15. Future direction

Planned or open work, from the current documentation:

- Image and video moderation for uploaded media
- App Store and Google Play release (store listings, signing, review)
- Custom domain and production email for support and privacy requests
- Moderation dashboard in the web app (today: `scripts/moderation.mjs`)

`[Roadmap beyond these items: owner to add.]`

## 16. Install and develop

Requirements: Node.js 24, Docker (for local Supabase), and for mobile the Android SDK or Xcode.

```bash
npm ci
cp .env.example .env.local      # local API URL and key from `npx supabase status`
npm run db:start                # local Supabase (ports 563xx)
npm run db:seed                 # sample accounts and posts
npm run dev                     # http://localhost:3000
```

Mobile:

```bash
cd apps/mobile && npm ci && cp .env.example .env
npx expo start                  # Expo Go, a simulator or an emulator
```

Android emulator on this machine: the AVD `SINC_Pixel_API_36` stores its disk on `F:\Android\AVD` (see [docs/DEVELOPMENT-GUIDE.md](docs/DEVELOPMENT-GUIDE.md)).

Checks:

```bash
npm run check                   # tokens + contrast, types, lint, unit tests, production build
npm run test:db                 # row-level security and query tests (local Supabase)
cd apps/mobile && npm run typecheck && npm test && npx expo-doctor
```

Brand assets (logo, icons, splash) for web and mobile are generated from one file: `npm run brand`. See [docs/LOGO-ASSET-GUIDE.md](docs/LOGO-ASSET-GUIDE.md).

## 17. Deployment

- **Web:** pushes to `main` deploy to Vercel production.
- **Database:** `supabase/migrations` applied with `supabase db push` (always dry-run first).
- **Edge Functions:** `supabase functions deploy`.
- **Mobile:** EAS Build and store submission (owner setup pending).

Step by step: [docs/DEPLOYMENT-GUIDE.md](docs/DEPLOYMENT-GUIDE.md).

## 18. Contributing

1. Work on a branch or directly on `main` as agreed with the team; keep commits focused, with clear messages.
2. Run `npm run check` (and the mobile checks when touching `apps/mobile`) before pushing; CI must pass.
3. Database changes go in a new migration, never by editing an applied one; add a test in `tests/db/`.
4. Never commit secrets: `.env`, `.env.local` and signing files are ignored.
5. Use the shared tokens, validation and `BrandLogo` component instead of local copies.

## 19. Contact

| | |
|---|---|
| General | `[contact email]` |
| Support | `[support email]` |
| Privacy | `[privacy contact email]` |
| Child safety | `[child safety contact email]` |
| Website | `[custom domain]` |

## Repository layout

```
src/                 Website (App Router in src/app, screens in src/views)
apps/mobile/         Android and iOS app (Expo)
packages/shared/     Brand, design tokens, validation, catalogs, DB types (used by both apps)
brand/source/        Official logo master and supplied originals
supabase/            Migrations, Edge Functions, local config
backend/             Socket.IO presence gateway; legacy NestJS API (not used by the apps)
scripts/             Brand assets, tokens, local seed, moderation console
tests/               Unit, database, integration, visual and legacy e2e scripts
docs/                Product, engineering and compliance documentation
```

## Documentation

[Company story](docs/COMPANY-STORY.md) · [Architecture](docs/ARCHITECTURE.md) · [Brand guidelines](docs/BRAND-GUIDELINES.md) · [Logo assets](docs/LOGO-ASSET-GUIDE.md) · [Design system](docs/DESIGN-SYSTEM.md) · [Database](docs/DATABASE.md) · [API](docs/API-DOCUMENTATION.md) · [Development](docs/DEVELOPMENT-GUIDE.md) · [Deployment](docs/DEPLOYMENT-GUIDE.md) · [Security](docs/SECURITY-AUDIT.md) · [Store compliance](docs/STORE-COMPLIANCE.md) · [Moderation](docs/MODERATION.md) · [Stories](docs/STORIES-IMPLEMENTATION.md) · [Theme](docs/THEME-REDESIGN.md) · [Codebase audit](docs/CODEBASE-AUDIT.md)

---

© `[year]` `[Company legal name]`. All rights reserved.
