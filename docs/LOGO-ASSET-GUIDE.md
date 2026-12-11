# Logo asset guide

**To change the SINC logo everywhere** (website, favicons, PWA icons, social preview, Android and iOS icons, splash screen, in-app logos):

1. Replace **`brand/source/sinc-emblem.png`** with the new official mark.
2. Run **`npm run brand`** at the repo root.
3. Commit `brand/source/`, `public/brand/` and `apps/mobile/assets/`.

No component needs editing: every logo in both apps is rendered by `BrandLogo`, which reads `BRAND` in `packages/shared/src/brand.ts`.

## Master file requirements

| | |
|---|---|
| Format | PNG with a **transparent** background (no white box) |
| Size | At least 1024 × 1024 px; 1254 × 1254 today |
| Shape | The mark alone (no wordmark), roughly square; the generator trims and pads it to a square, so proportions are never changed |
| Colour | Full-colour artwork; it must read on white (app icons, light theme) and on `#0B1017` (dark theme, social preview) |

If the supplied file has a white background (like `brand/source/sinc-emblem-official-supplied.webp`), remove the background first. Otherwise every icon shows a white square.

## What the generator produces

| File | Used for |
|---|---|
| `public/brand/logo-mark-{64,128,256,512}.png/.webp` | Website logo (`BrandLogo`) |
| `public/brand/favicon-32.png`, `favicon-48.png` | Browser tab |
| `public/brand/apple-touch-icon.png` (180) | iPhone/iPad home screen |
| `public/brand/icon-192.png`, `icon-512.png`, `icon-maskable-512.png` | PWA install (`public/manifest.webmanifest`), push notification icon |
| `public/brand/og-image.png` (1200 × 630) | Link previews (site metadata) |
| `apps/mobile/assets/logo.png` (512) | Mobile in-app logo (`BrandLogo`, auth screens, profile cover) |
| `apps/mobile/assets/icon.png` (1024, opaque white plate) | iOS and Android app icon |
| `apps/mobile/assets/adaptive-icon.png` (1024, 66 % safe zone) | Android adaptive icon foreground; background `#FFFFFF` in `app.config.ts` |
| `apps/mobile/assets/splash-icon.png` (1024) | Splash screen; background `#F4F7FB` light / `#0B1017` dark in `app.config.ts` |
| `apps/mobile/assets/favicon.png` (196) | Expo web build |

## Where the brand is configured

| What | Where |
|---|---|
| Name, full name, tagline, contact placeholders, asset paths | `packages/shared/src/brand.ts` (`BRAND`) |
| Website logo component | `src/components/brand/BrandLogo.tsx` (`variant="mark"` or `"lockup"`) |
| Mobile logo component | `apps/mobile/src/components/BrandLogo.tsx`; asset map `apps/mobile/src/brand.ts` |
| Site metadata (title, icons, social image) | `src/app/layout.tsx` (reads `BRAND`) |
| PWA manifest | `public/manifest.webmanifest` (static; points at `/brand/…`) |
| Service worker notification icons | `public/sw.js`, `src/lib/serverPushDispatcher.cjs` (static; point at `/brand/…`) |
| App icon, splash, adaptive icon | `apps/mobile/app.config.ts` |
| Colours | `packages/shared/src/tokens/tokens.ts` (`brand`, `brandBright`, …) |

## Wordmark

No official wordmark artwork has been supplied. The lockup sets **"SINC"** in Plus Jakarta Sans ExtraBold (800, +0.02 em) in the theme's text colour, so it is crisp in light and dark. To use artwork instead, add `brand/source/sinc-wordmark.svg` (or a transparent PNG) and switch the wordmark `<span>`/`<Text>` in the two `BrandLogo` components to an image.

## Other brand imagery

- `public/sinc-intro/sinc-piece-{1..6}.webp`: pieces of the emblem used by the sign-in intro animation (`src/lib/sinc-intro.ts`). They are cut from the same emblem. **If the mark changes, these need to be re-cut by hand**; the generator does not produce them.
- `brand/source/legacy/sinc-corporate-lockup.png`: an earlier "corporate" artwork (a different emblem drawing, with a SINC wordmark). Until 11 Dec 2026 it was the source of the website's header logo, favicons and PWA icons. That is why the website and the apps looked different. It is kept for reference only and is not used anywhere.
- `docs/design/branding/`: original files as first supplied.

## Do not

- Do not reference logo files directly in components; use `BrandLogo` or `BRAND.web.*`.
- Do not stretch the mark. Always give it equal width and height (`contentFit="contain"` / square box).
- Do not recolour, outline or add effects to the emblem.
- Do not use another company's logo as a placeholder.
