# SINC design system

One token source drives both platforms: `packages/shared/src/tokens/tokens.ts`.

- **Web:** `npm run tokens` generates `src/styles/tokens.css` (CSS custom properties). CI runs
  `npm run tokens:check`, which fails when the CSS is stale or a contrast pair drops below WCAG AA.
- **Mobile:** `apps/mobile/src/theme` imports the same values. `useTheme()` follows the system color scheme.

## Brand

The SINC emblem is a glossy electric-blue triad on midnight navy. Blue is the only action
color. Violet (`accent`) is a quiet highlight and never marks an action. Dark is the
default theme on web and native; light is fully supported.

## Color

| Role | Dark | Light | Use |
|---|---|---|---|
| `bgApp` | `#070C15` | `#F4F7FB` | Page background |
| `bgSurface` | `#0B1321` | `#FFFFFF` | Panels, nav |
| `bgCard` | `#111C2E` | `#FFFFFF` | Cards, list rows |
| `bgElevated` | `#182840` | `#FFFFFF` | Menus, sheets |
| `textPrimary` | `#EEF3FB` | `#0B1426` | Headings, body |
| `textSecondary` | `#A9B6CA` | `#43516A` | Supporting text |
| `textMuted` | `#8291A8` | `#5F6D84` | Meta, timestamps (still AA) |
| `brand` | `#2470F0` | `#1F6BF0` | Primary buttons, selected state |
| `brandBright` | `#5B9BFF` | `#3B82F6` | Links and icons on dark |
| `border` / `borderSubtle` | `#223350` / `#19273D` | `#DDE5F0` / `#E8EEF6` | Dividers |
| `success` / `warning` / `danger` | `#34D399` / `#FBBF24` / `#F87171` | `#047857` / `#B45309` / `#C62828` | Status |

**Contrast rule, enforced by the generator:** every text color has at least 4.5:1 contrast on every
surface it can sit on, in both themes. That includes white on brand and links on each surface.

**CSS names:** canonical variables are `--sinc-<role>` (for example `--sinc-text-primary`).
The generator also writes the legacy names the existing web CSS uses (`--bg-app`,
`--text-primary`, …), so older components pick up token changes without being rewritten.

## Typography

Plus Jakarta Sans, 400–800. Loaded with `next/font` on web and `expo-font` on mobile.

| Style | Size / line | Weight | Use |
|---|---|---|---|
| display | 36 / 42 | 800 | Marketing hero only |
| title1 | 28 / 34 | 700 | Page titles |
| title2 | 22 / 28 | 700 | Section titles |
| title3 | 18 / 24 | 600 | Card titles |
| callout | 16 / 24 | 500 | Lead text |
| body / bodyStrong | 15 / 22 | 400 / 600 | Default text |
| footnote | 13 / 18 | 400 | Meta |
| caption | 12 / 16 | 500 | Labels, badges |
| overline | 11 / 14 | 700, +0.08em | Section eyebrows |

Hierarchy comes mainly from weight and color, not size. Mobile `AppText` allows Dynamic Type
and Android font scaling up to 1.6× (`maxFontSizeMultiplier`), so layouts stay intact at large sizes.

## Space, shape, depth, motion

- **Spacing:** 4-point scale (2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64).
- **Radius:** xs 6, sm 8, md 12 (inputs, chips), lg 16 (cards), xl 20, 2xl 28 (sheets), full.
- **Elevation:** sm, md, lg and focus. Dark shadows are deeper; light shadows are tinted navy.
- **Motion:** 120 / 200 / 320 ms. Standard ease `cubic-bezier(0.2, 0, 0, 1)`. Respect
  `prefers-reduced-motion` (web) and Reduce Motion (native); `refinements.css` already disables shimmer and transitions.
- **Touch targets:** 44 px minimum, 48 comfortable.
- **Breakpoints:** sm 480, md 768, lg 1024, xl 1280, 2xl 1536.

## Components and states

Every data view has four states. Never show fake content in place of a real state.

| State | Web | Mobile |
|---|---|---|
| Loading | `.sinc-skeleton` shimmer blocks shaped like the content | `LoadingState`, skeleton rows |
| Empty | `.sinc-empty-state` (title, body, optional action) | `EmptyState` |
| Error | Inline message with a retry action | `ErrorState` with retry |
| Content | Real data only | Real data only |

Mobile primitives live in `apps/mobile/src/components/ui.tsx`: AppText, Button (primary,
secondary, ghost, danger; loading state), TextField (label, error, password toggle), Card,
Avatar (image or initials), Chip, Divider, EmptyState, ErrorState, LoadingState, FormError.

## Accessibility rules

- Visible focus ring on every interactive element (`:focus-visible`, 2 px brand ring plus offset).
- A skip link leads to `#sinc-main-content`, and there is exactly one `<main>` per page.
- Icon-only buttons carry `aria-label` (web) or `accessibilityLabel` (native).
- Toggle buttons expose `aria-pressed`, or `accessibilityState.selected` on native.
- Color is never the only signal: growth labels are text, and error fields have a message.
- Form errors are announced: `role="alert"` on web, `accessibilityLiveRegion` on Android.

## Known design debt

- `src/index.css` is about 9k lines with repeated definitions of the same selectors. The token
  layer now owns the values, but the selectors still need consolidating.
- The domain rail shows icons without visible labels (they have accessible names only).
- Chip styles differ between Feed, Search and Profile.
