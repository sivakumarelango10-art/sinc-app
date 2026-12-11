# Codebase audit (12 Dec 2026)

A full pass over the repository: structure, duplication, dead code, dependencies, configuration, branding, tests and build. Changes were made only where they are safe and verified; anything valuable was archived rather than deleted.

## Repository layout (after cleanup)

```
src/                 Website (Next.js App Router)        181 tracked files
apps/mobile/         Android + iOS app (Expo)
packages/shared/     Brand, tokens, validation, catalogs, DB types
brand/source/        Logo master + supplied originals + legacy artwork
supabase/            17 migrations, 2 Edge Functions, local config
backend/             Socket.IO presence gateway; legacy NestJS API (not used by the apps)
scripts/             tokens, brand assets, local seed, moderation console, reset scripts
tests/               unit (CI), db (RLS), visual (Playwright), integration + e2e (manual, legacy)
docs/                Product, engineering, compliance docs; archive/ for history
.github/workflows/   CI: web (tokens, types, lint, unit, build) + mobile (types, tests, bundle)
```

## Findings and actions

| Area | Finding | Action |
|---|---|---|
| Branding | **Two different emblem drawings were in use.** Website header, favicons, PWA icons and the social image were cut from a "corporate" artwork; the mobile app used the triadic emblem the owner supplied on 11 Dec 2026 (pixel difference 48.9 vs 1.6 out of 255) | One master (`brand/source/sinc-emblem.png`), one generator (`npm run brand`), one `BrandLogo` per platform, one `BRAND` config. The corporate artwork moved to `brand/source/legacy/`, unused |
| Branding | Logo paths hard-coded in 8 files (header, auth screens, legal header, metadata, push dispatcher, mobile auth/profile/settings) | All go through `BrandLogo` / `BRAND` / `brandMark` |
| Branding | Push code fell back to an invented address `notifications@sinc.network` | Removed; subject comes from configuration |
| Duplicates | `CODEBASE_CLEANUP_FINAL_REPORT.md` and `CODEBASE_FILE_MANIFEST.json` at the root were byte-identical to `docs/cleanup/` copies | Root copies removed |
| Duplicates | `backend/database/rls-audit.sql` identical to `supabase/rls-audit.sql` | Backend copy removed; README pointer updated |
| Generated artifacts | `reports/` (57 files, 4.2 MB of old JSON/PNG verification output) and `tests/e2e/screenshots/` (20 files) were committed; `reports/visual/` held 183 untracked screenshots (15 MB) from capture runs | The 77 committed files moved to `docs/archive/reports/`; the untracked screenshots moved out of the repo to `F:\SINC-QA\`; `/reports/` and `/tests/e2e/screenshots/` are git-ignored |
| Dead code | `AuthenticatedIntroWatcher.tsx`, `ProfileAbout.tsx`, `ProfileSkills.tsx`, `stores/useModalStore.ts`: imported nowhere | Removed (recoverable from git history) |
| Dead code | Web wordmark images (`sinc-wordmark*.png/webp`) and old emblem sizes | Replaced by generated `logo-mark-*` and a typeset wordmark |
| Dependencies | `class-variance-authority` unused | Uninstalled |
| Dependencies | `dotenv` used by the socket gateway and reset scripts but not declared (worked only by accident through a transitive install) | Declared in `dependencies` |
| Dependencies | `depcheck` also flagged `socket.io` and `zod` | False positives: the gateway (`backend/`) and the shared package use them. Kept |
| Lint | ESLint crashed when a nested git worktree held its own config; two errors in the recovered web shell (`<a>` for internal navigation, component created during render) | Fixed on 11 Dec; `.worktrees/` ignored. Now 0 errors |
| Config | `.gitignore` had a broad `.env*` rule appended by `vercel link`, which would hide future `.env.example` files | Replaced with `.vercel/` |
| Config | Expo splash and adaptive-icon colours were the old navy `#070C15` | Splash follows tokens (light `#F4F7FB`, dark `#0B1017`); adaptive background `#FFFFFF` |
| Security | See [SECURITY-AUDIT.md](SECURITY-AUDIT.md) S11–S20 (stories hardening, content filter, terms gate, media cleanup, VAPID subject) | Fixed and verified on production |

## Kept on purpose

| Item | Why |
|---|---|
| `backend/api/` (NestJS + Prisma) | Not used by the apps, but `tests/unit/test_prisma_schema_owner.cjs` guards that Prisma never owns the schema, and it documents the earlier API. Candidate for removal once the owner agrees |
| `backend/socket-gateway/` + `docker-compose.yml` (Redis) | Optional presence/typing gateway, covered by `test_socket_gateway_security.cjs` (17/17) |
| `tests/e2e/`, `tests/integration/` (older `.cjs` scripts) | Some still run (`npm run test:legacy-e2e`); not part of CI. Their outputs are now ignored |
| `docs/archive/`, `docs/audit/`, `docs/migration/`, `docs/design/` | Project history and design references (about 20 MB). Not shipped |
| `src/index.css` (~10,000 lines) | Legacy styles still used by older views. It mostly reads token variables; splitting it is the largest remaining web tech-debt item |
| `src/App.tsx` view switching | The SPA-inside-Next pattern predates this work; moving views to real routes is a larger refactor |

## Large files worth splitting later

| File | Lines | Note |
|---|---|---|
| `src/index.css` | 9,966 | Split per feature, move to tokens |
| `src/views/Settings.tsx`, `src/views/Profile.tsx`, `src/App.tsx` | 1,280–1,390 each | Extract sections into components |
| `src/lib/profileService.ts`, `src/lib/socialService.ts` | 970–1,130 each | Split by concern (profile sections, follows, blocks) |

## Verification after the cleanup

- `npm run check`: tokens + contrast, `tsc`, ESLint (0 errors), unit tests, production build.
- Database suites (`tests/db/run.mjs`): 5/5.
- Mobile: `tsc`, `npm test`, `expo export` (Android + iOS), and a native run on the `SINC_Pixel_API_36` emulator (stored on F:):
  - sign-in
  - Home
  - stories: view, swipe to close, seen state
  - dark mode
  - system photo picker with no permission prompt
  - native story upload with progress, stored in the private bucket
- Web: Playwright capture of every route at 1440 and 390 px.

Results are recorded in the implementation report.
