# SINC brand guidelines

How the SINC identity is used across the website and the Android and iOS apps. Asset files and how to replace the logo: [LOGO-ASSET-GUIDE.md](LOGO-ASSET-GUIDE.md). Tokens: [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md) and [THEME-REDESIGN.md](THEME-REDESIGN.md).

## Name

- **SINC** in product UI, in capitals. Never "Sinc" or "S.I.N.C."
- **Society for Innovation, Network & Collaboration** in the site title, legal pages and first mentions in long-form writing.
- Tagline: **Where ambition finds its people.**

## Logo

The official mark is the **triadic emblem**: three figures joined in a blue swirl (`brand/source/sinc-emblem.png`, confirmed against the artwork the owner supplied on 11 Dec 2026).

| Variant | When | Component |
|---|---|---|
| Mark | App icons, favicons, small spaces, auth screens, avatars of the brand | `BrandLogo` `variant="mark"` (web) / `wordmark={false}` (mobile) |
| Lockup (mark + "SINC") | Headers, legal pages, settings footer | `BrandLogo` `variant="lockup"` (web) / default (mobile) |

Rules:
- Always square, never stretched; minimum mark size 20 px on screen and 16 px for favicons.
- Clear space around the mark: at least 25 % of its height.
- On light backgrounds use the full-colour mark. On dark backgrounds use the same full-colour mark; do not invert it. The wordmark takes the theme's primary text colour.
- App icons put the mark on a white plate (`#FFFFFF`); the social preview uses the dark background `#0B1017`.
- Do not recolour, rotate, add shadows or outlines, or place the mark on busy photos without a solid plate.

## Colour

From `packages/shared/src/tokens/tokens.ts`; both apps use these exact values.

| Role | Light | Dark |
|---|---|---|
| Brand (buttons, key actions) | `#1F6BF0` | `#2E6AE6` |
| Brand accent (links, selected) | `#3B82F6` | `#7DB0FF` |
| App background | `#F4F7FB` | `#0B1017` |
| Card | `#FFFFFF` | `#131A24` |
| Primary text | `#0B1426` | `#ECF1F8` |
| Secondary text | `#43516A` | `#AFBACB` |
| Danger | `#C62828` | `#FF8A8A` |

One brand hue (blue). The violet `accent` is a quiet secondary highlight, never used for actions. Story rings use a gradient of the emblem's own blues (`#38BDF8 → #2563EB → #5B4BDB`).

## Typography

**Plus Jakarta Sans**, on the web via `next/font` and on mobile via `@expo-google-fonts/plus-jakarta-sans`. The type scale is shared (`typeScale` in tokens): caption 12, footnote 13, body 15, callout 16, title3 18, title2 22, title1 28, display 36. The wordmark uses weight 800.

## Icons

Line icons with a 1.75–2 px stroke: Lucide on the web, Ionicons (outline / filled for selected) on mobile. Domain glyphs come from one mapping per platform (`DomainGlyph` web, `domainIcon` mobile).

## Voice

Plain, specific and calm. Sentence case for headings and buttons. No exclamation marks in confirmations; errors say what happened and what to do next.

## Consistency checklist (web and mobile)

| Element | Web | Mobile |
|---|---|---|
| Logo | `BrandLogo` (generated `logo-mark-*`) | `BrandLogo` (generated `logo.png`) |
| Wordmark | "SINC", Plus Jakarta 800 | same |
| Colours, type scale, radii, spacing | `tokens.css`, generated from shared tokens | `theme/index.ts`, from shared tokens |
| Light / dark / system | Settings → Appearance; saved to the account | Settings → Appearance; same account setting |
| App / site icons | `public/brand/*` | `apps/mobile/assets/*`, same generator |
| Story rings, Updates, notifications | Shared colours and story catalog | same |
