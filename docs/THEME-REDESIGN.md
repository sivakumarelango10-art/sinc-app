# Theme redesign (dark, light, system)

## Problem

The old dark theme was a blue-black (`#070C15`) with strongly blue-tinted surfaces and borders (`#223350`). Surfaces sat too close together, so cards barely separated from the page, and saturated blue borders read as glow. Some screens hard-coded the old navy (`#080E18`).

## Approach

Dark mode is designed as its own palette in the single source of truth, `packages/shared/src/tokens/tokens.ts`. Both apps read it:
- The web gets CSS variables via `npm run tokens`, which generates `src/styles/tokens.css`.
- Mobile reads it through `apps/mobile/src/theme`.

The contrast gate (`npm run tokens:check`, also run in CI) checks every text/background pair against WCAG AA.

| Token | Old dark | New dark | Why |
|---|---|---|---|
| `bgApp` | `#070C15` | `#0B1017` | Off-black graphite-navy; less blue, less "void" |
| `bgSurface` | `#0B1321` | `#10161F` | One clear step above the page |
| `bgCard` | `#111C2E` | `#131A24` | Cards separate from the page by lightness, not glow |
| `bgElevated` | `#182840` | `#1D2634` | Menus and dialogs sit visibly highest |
| `bgInput` | `#0D1727` | `#0F151E` | Inputs recessed below cards |
| `border` / `borderSubtle` | `#223350` / `#19273D` | `#263142` / `#1C2533` | Neutral hairlines instead of blue outlines |
| `textSecondary` / `textMuted` | `#A9B6CA` / `#8291A8` | `#AFBACB` / `#8A96A8` | Muted text lifted for readability (AA) |
| `brand` | `#2470F0` | `#2E6AE6` | Buttons keep ≥ 4.5 : 1 with white text |
| `brandBright` | `#5B9BFF` | `#7DB0FF` | Softer link/accent colour that doesn't buzz on dark |
| `success` / `danger` | `#34D399` / `#F87171` | `#45D3A0` / `#FF8A8A` | Tuned for the new surfaces |

Light mode values are unchanged; they were already balanced.

## Theme system

- **Three modes:** Light, Dark, System.
  - Web: Settings → Appearance.
  - Mobile: Settings → Appearance (Match device, Light, Dark).
- **Saved to the account** in `profiles.appearance` (migration 20261211000008), so web and mobile follow the same choice. On sign-in, the account's value wins; a change on either platform is written back. Verified: Light chosen on the web made the mobile app switch to light after its next start.
- **Also saved locally:** web `localStorage` (`sinc_theme`); mobile SecureStore. The app opens in the right theme before the account is read.
- **No flash on the web.** An inline script in `<head>` sets `data-theme` and `color-scheme` from the saved choice before first paint (`src/app/layout.tsx`).
- **Mobile native controls follow too:** `Appearance.setColorScheme` switches alerts, keyboards and the status bar.
- **Mobile-only derived colours** live in `theme.x` and were retuned for the new palette: hairline, hero gradient, chrome, skeleton and avatar tones.

## Verified

- `npm run tokens:check`: contrast checks pass.
- Rendered at 1440 and 390 pt in a browser: web Home in dark and light; mobile sign-in, Home, Story viewer, Story composer and Settings in dark, and Home in light.

## Not verified

- **Not every route in both themes.** Many older web views still use legacy CSS (`src/index.css`, ~10,000 lines). It mostly reads the generated variables, but has not been audited line by line.
- Not tested on physical iOS or Android devices.
