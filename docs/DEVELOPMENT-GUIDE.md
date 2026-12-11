# Development guide

## Prerequisites

- Node 24 LTS (the minimum is 20.9). The token generator uses Node's built-in TypeScript stripping, available in Node 22.18 and later.
- npm 11.
- Docker Desktop, for the local Supabase stack.
- For mobile: Expo Go, or a development build, on a device or emulator. Android Studio and/or Xcode 26 are needed for native builds.

## First run (web)

```bash
npm ci
cp .env.example .env.local          # fill in the values (see below)
npm run db:start                    # local Supabase on ports 563xx
npm run dev                         # http://localhost:3000
```

`npm run db:start` prints the local API URL and keys. Put the API URL into
`NEXT_PUBLIC_SUPABASE_URL` and the publishable (anon) key into `NEXT_PUBLIC_SUPABASE_ANON_KEY`
in `.env.local`. `.env.local` is gitignored. Never paste keys into tracked files, issues or chat.

The local stack uses ports 56320–56329 (Studio at http://127.0.0.1:56323, mail at
http://127.0.0.1:56324). These ports avoid clashing with other Supabase projects that use the
default 543xx ports, and skip the port ranges Windows reserves for Hyper-V (check with `netsh interface ipv4 show excludedportrange protocol=tcp`).

## First run (mobile)

```bash
cd apps/mobile
npm ci
cp .env.example .env                # EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY
npx expo start
```

A phone on your LAN cannot reach `127.0.0.1`. Use your computer's LAN IP in
`EXPO_PUBLIC_SUPABASE_URL` (for example `http://192.168.1.20:56321`), or point the app at a
hosted staging project. Without the two Supabase variables, the app shows a configuration
screen instead of crashing.

## Android emulator (Windows, storage on F:)

Drive C: has too little free space for an emulator (the data partition alone is 6–7 GB), so the AVD **`SINC_Pixel_API_36`** keeps its disk images on **`F:\Android\AVD\SINC_Pixel_API_36.avd`**:
- Pixel 7, Android 16 / API 36, Google Play image.
- Only the small pointer file `%USERPROFILE%\.android\avd\SINC_Pixel_API_36.ini` lives on C:.
- Android Studio's Device Manager lists it like any other device.
- No global environment variables were changed. The existing `Medium_Phone_API_36.0` AVD is untouched.

```powershell
& "$env:LOCALAPPDATA\Android\Sdk\emulator\emulator.exe" -avd SINC_Pixel_API_36
```

Run the app against the local Supabase stack. Inside the emulator the host machine is `10.0.2.2`:

```bash
cd apps/mobile
EXPO_PUBLIC_SUPABASE_URL=http://10.0.2.2:56321 npx expo start --max-workers 2
# then open exp://10.0.2.2:8081 in Expo Go on the emulator (adb shell am start -d exp://10.0.2.2:8081)
```

`--max-workers 2` keeps Metro's memory down. With Docker's WSL VM, the emulator and Metro together, this machine ran out of committed memory at the default worker count. Emulator QA screenshots are kept under `F:\Android\qa\` (outside the repo).

## Everyday commands (repo root)

| Command | What it does |
|---|---|
| `npm run dev` | Next dev server (Turbopack). |
| `npm run build` / `start` | Production build and serve. |
| `npm run typecheck` | `tsc --noEmit`. |
| `npm run lint` | ESLint 9 flat config (Next core-web-vitals plus TypeScript). |
| `npm run test:unit` | Shared-package tests, env guard, web-push security, Prisma ownership guard, socket gateway security. |
| `npm run check` | tokens:check, typecheck, lint, test:unit, then build. Run before pushing. |
| `npm run tokens` | Regenerate `src/styles/tokens.css` after editing tokens. |
| `npm run db:reset` | Recreate the local DB from `supabase/migrations`. Destroys local data only. |
| `npm run db:types` | Generate `packages/shared/src/types/database.ts` from the local DB. |
| `npm run gateway` | Run the Socket.IO gateway on port 3001. |
| `npm run mobile` | `expo start` in `apps/mobile`. |

Mobile: `npm run typecheck`, `npm test` and `npm run export:check` inside `apps/mobile`.

## Making changes

- **Schema:** add a new file in `supabase/migrations/` named `YYYYMMDDHHMMSS_description.sql`.
  Never edit a migration that production has applied. Prisma is not allowed to migrate.
  Test locally with `npm run db:reset`, then `npm run db:types`.
- **RLS:** every new table needs `ENABLE ROW LEVEL SECURITY` and explicit policies in the same
  migration. Never use `USING (true)` for user data. See `SECURITY-AUDIT.md`.
- **Validation:** put shared rules in `packages/shared/src/validation` and use them on both clients.
- **Styling:** use token variables (`var(--sinc-…)`), not hex values. Add component styles to
  `src/styles/refinements.css`, or to a component file; avoid `index.css`, which is legacy.
- **Data honesty:** no mock data in shipped screens. A view with no data shows an empty state.

## Branches and commits

- Work on a feature branch and open a PR to `main`. CI (`.github/workflows/ci.yml`) runs the web checks and build, plus the mobile typecheck, tests and export.
- Commit messages follow the Conventional Commits style (`feat:`, `fix:`, `docs:`, `chore:`).

## Troubleshooting

- **`Port … already allocated` on `db:start`:** another Supabase project is using that port.
  Stop it, or change ports in `supabase/config.jsonc`.
- **Expo cannot resolve `@sinc/shared`:** run `npx expo start -c` to clear Metro's cache. Check `metro.config.js`.
- **Next build fails on types:** the build runs `tsc` (no `ignoreBuildErrors`). Run `npm run typecheck` to see the errors.
