# @sinc/shared

Pure TypeScript shared by `apps/mobile` (Expo) and the web app (Next.js, repo root).

Rules for this package:

- **No platform APIs.** No DOM, no React Native, no Node built-ins. Only `zod` as a peer dependency.
- **Source-only.** It is consumed as TypeScript source through path aliases
  (`@sinc/shared` → `packages/shared/src`), so there is no build step.
- Anything that touches the network or storage belongs in the app, not here.

| Module | What it holds |
| --- | --- |
| `validation/` | zod schemas for auth, profile and post input. Same rules on every platform. |
| `tokens/` | Design tokens (color, type, spacing, radius, elevation, motion). Web CSS variables are generated from these (`npm run tokens`). |
| `catalog/` | Product configuration: domain catalog, feed categories, domain channels. |
| `types/` | `database.ts` is generated from the Supabase schema (`npm run db:types`). |
