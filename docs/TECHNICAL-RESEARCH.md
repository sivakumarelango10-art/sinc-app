# SINC — Technical Research & Stack Decisions

_Researched 11 December 2026. Each claim is marked **Verified** (checked against official docs, the npm registry or a command run in this repo on that date) or **Assumption** (not independently confirmed; re-check before relying on it)._

---

## 1. Starting point (what the repo already had)

| Area | Found | Verdict |
| --- | --- | --- |
| Web | Next.js 14.2.35 App Router, React 18.3, TypeScript strict, Tailwind 3 + a 10k-line global stylesheet, TanStack Query 5, Zustand 5 | Keep the stack and upgrade the versions (below) |
| Backend | Supabase (Postgres + RLS, Auth, Storage, Realtime, one Edge Function); Next.js API routes for Web Push; a Socket.IO gateway for presence/typing; a NestJS + Prisma scaffold that the app does not call | Keep Supabase as the system of record. The NestJS scaffold stays as-is (documented, unused by clients) |
| Mobile | None | Add a native Expo app |
| Tooling | No git repo, no lint config (`ignoreDuringBuilds`), ad-hoc `.cjs` test scripts | Add git, ESLint 9, CI, unit tests |

## 2. Version decisions

| Package | Was | Now | Evidence |
| --- | --- | --- | --- |
| `next` | 14.2.35 | **16.5.1** | **Verified**: npm `latest` on 2026-12-11. The Next 16 upgrade guide requires Node ≥ 20.9 and TypeScript ≥ 5.1, and makes `params`/`cookies()`/`headers()` async-only. This app reads routes client-side (`window.location`) and uses none of those APIs, so the upgrade needed no codemods. `tsc` passes and `next build` passes for all 28 routes. |
| `react` / `react-dom` | 18.3.1 | **19.3.0** | **Verified**: the version pinned by Expo SDK 58 (`bundledNativeModules.json`), so web and mobile run the same React. Next 16 peers accept `^19`. |
| `zod` | — | **4.6.x** | **Verified**: npm `latest`. Used by `packages/shared` validation on both platforms. |
| `eslint` / `eslint-config-next` | none | **9.39 / 16.5.1** | **Verified**: Next 16 removed `next lint`; the docs recommend a flat `eslint.config.mjs` with `eslint-config-next/core-web-vitals` + `/typescript`. |
| `expo` | — | **~58.1.2** (SDK 58) | **Verified**: npm `latest` dist-tag. |
| `react-native` | — | **0.88.2** | **Verified**: SDK 58 `bundledNativeModules.json`. |
| Expo modules | — | via `npx expo install` | **Verified**: `expo install` resolves SDK-compatible versions (expo-router ~58.0.35, expo-secure-store ~58.0.4, reanimated 4.7.1, worklets 0.13.0, screens ~4.31, safe-area-context ~5.11). |
| `@supabase/supabase-js` | 2.112 | 2.112 (web) / 2.120 (mobile) | **Verified**: npm `latest` 2.120.0. Web left on its lockfile version to avoid an unrelated change; both are the same major. |
| `tailwindcss` | 3.4 | **3.4 (unchanged)** | Tailwind 4.3 is current (**Verified**), but v4 replaces the config file with CSS-first configuration. The app styles mostly through CSS variables, which the token pipeline now drives, so the migration buys little and touches every utility class. Deferred. |
| `typescript` | 5.9 | **5.9 (unchanged)** | TypeScript 7 (native compiler) is on npm (**Verified**), but Next 16 and Expo SDK 58 tooling target 5.x (**Assumption**: not tested with 7). |

## 3. Architecture decisions

### 3.1 One backend: Supabase for web, Android and iOS
**Decision.** Both clients talk to the same Supabase project with the public anon key. Authorization lives in Postgres Row Level Security, so every platform gets the same rules.
**Why.** The existing product already enforces access with RLS, and the web client already queries Supabase directly. A second API layer in front of it (the unused NestJS scaffold) would duplicate every rule without adding a capability. Server-only work (Web Push with VAPID keys, admin lookups) stays in Next.js route handlers and the Supabase Edge Function, which hold the service-role key server-side.

### 3.2 Shared code: a source-only package, not a full monorepo migration
**Decision.** `packages/shared` (TypeScript source, peer dependency `zod`) holds validation schemas, the domain/category catalog, formatting helpers, design tokens and generated database types. The web app consumes it through a `tsconfig` path alias plus `transpilePackages`. The mobile app consumes it through Metro `watchFolders` + `extraNodeModules` and a `tsconfig` path.
**Why not move the web app into `apps/web` with pnpm/Turborepo?** The web app works at the repository root, and Vercel config, test scripts and docs all assume that. Moving it is churn with no user-visible benefit. React versions now match, but the two apps keep separate `node_modules` on purpose: Metro resolves every dependency from `apps/mobile/node_modules` first, so the web toolchain can never leak into the native bundle. **Verified** against the Expo monorepo guide (`watchFolders`, `nodeModulesPaths`).

### 3.3 Native app: Expo + Expo Router, not a WebView
**Decision.** `apps/mobile` is a real React Native app: native navigation (stack + tabs), native inputs and keyboard handling, `FlatList` virtualization, pull-to-refresh, haptics and secure storage.
**Auth.** Expo Router `Stack.Protected` guards switch between the `(auth)` and `(app)` groups, the pattern in the Expo authentication guide (**Verified**). The splash screen stays up until the stored session has been read.
**Session storage.** The Expo Supabase guide's default persists sessions with `expo-sqlite/localStorage` (**Verified**). The requirement here is _secure_ native storage, so sessions go to the iOS Keychain / Android Keystore via `expo-secure-store`. SecureStore values are capped at about 2 KB (**Verified**: Expo docs) and a Supabase session is larger, so `src/lib/secureStorage.ts` splits the value into chunks. Every chunk stays in the secure store.
**Token refresh.** `startAutoRefresh`/`stopAutoRefresh` follow `AppState`, per the Expo and Supabase guidance (**Verified**). Auth uses `detectSessionInUrl: false` and PKCE.
**Offline.** TanStack Query's `onlineManager` is wired to `@react-native-community/netinfo`: queries pause offline and refetch on reconnect, and the app's foreground state maps to window focus.

### 3.4 Design tokens as the cross-platform contract
`packages/shared/src/tokens/tokens.ts` is the single source of truth. `scripts/generate-tokens.mjs` writes `src/styles/tokens.css`, keeping the legacy variable names so the existing 10k lines of CSS pick up the new palette unchanged, and **fails if any text/surface pair drops below WCAG AA 4.5:1**. The mobile theme reads the same object. The script runs with Node's built-in TypeScript type stripping (Node 22.18+/24). **Verified** on Node 24.14.

### 3.5 Fonts
Plus Jakarta Sans (the existing brand face) is self-hosted by `next/font` on the web, which removes the runtime request to Google Fonts and the layout shift, and loaded with `@expo-google-fonts/plus-jakarta-sans` on mobile.

## 4. Store and platform requirements

| Requirement | Status |
| --- | --- |
| **Google Play target API.** New apps and updates must target **Android 16 (API 36)** from **31 Aug 2026**. | **Verified**: [Play Console Help: target API level requirements](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en). Expo SDK 58's default `targetSdkVersion` is **Assumption: ≥ 36**; confirm with `npx expo config --type introspect` before the first production build. |
| **Apple.** Uploads must be built with **Xcode 26 / iOS 26 SDK** from **28 Apr 2026**. | **Verified**: [Apple: upcoming requirements](https://developer.apple.com/news/upcoming-requirements/). EAS Build's default macOS image supplies this (**Assumption**: check the EAS build log). |
| Android App Bundle for Play | Configured: `eas.json` production uses `buildType: app-bundle`. |
| Account deletion inside the app (Apple 5.1.1(v), Google Play data deletion policy) | **Not yet implemented.** Tracked as a release blocker in `MOBILE-RELEASE-CHECKLIST.md`. It needs a server-side function with the service-role key. |

## 5. Hosting & CI
- **Web:** Vercel (`vercel.json` exists, with security headers). Next 16 on Vercel needs no adapter.
- **Socket.IO gateway:** needs a long-running container (Render, Fly.io, Railway, ECS). Vercel functions cannot hold WebSockets. Supabase Realtime already covers messages; the gateway only adds typing and presence.
- **Mobile:** EAS Build profiles `development`, `preview` and `production`; store identifiers come from environment variables (`SINC_IOS_BUNDLE_ID`, `SINC_ANDROID_PACKAGE`), never hard-coded.
- **CI:** GitHub Actions runs the token check, type check, lint, unit tests and production build for the web, plus a type check and export bundle for mobile.

## 6. Open questions for the owner
1. Final bundle identifier / application ID and the legal entity for store listings.
2. Production domain (needed for `NEXT_PUBLIC_SITE_URL`, auth redirect URLs, CSP `connect-src` for the socket gateway).
3. Whether to keep the NestJS API scaffold (currently unused by both clients) or remove it.
4. Privacy policy and terms text. The repo has placeholders only; both stores require a public URL.
