/**
 * SINC brand configuration: the one place that names the company and points at its logo assets.
 * Web (src/components/brand/BrandLogo.tsx) and mobile (apps/mobile/src/components/BrandLogo.tsx)
 * both render from this. Asset files are generated from brand/source/sinc-emblem.png by
 * `npm run brand` (see docs/LOGO-ASSET-GUIDE.md); never reference logo files directly elsewhere.
 *
 * Values in [brackets] are owner information that has not been supplied yet. Do not invent them.
 */
export const BRAND = {
  /** Short name used in the UI and the wordmark. */
  name: 'SINC',
  /** Expanded name, as used in the site title. */
  fullName: 'Society for Innovation, Network & Collaboration',
  /** Product tagline (sign-up screen). */
  tagline: 'Where ambition finds its people',
  /** One-line description (site metadata). */
  description:
    'SINC is the Society for Innovation, Network & Collaboration: a professional network where builders, designers and researchers share work, join domain communities and message each other.',
  legalName: '[Company legal name]',
  supportEmail: '[support email]',
  privacyEmail: '[privacy contact email]',
  childSafetyEmail: '[child safety contact email]',

  /**
   * Wordmark. No official wordmark artwork has been supplied, so "SINC" is set in the brand
   * typeface. To use artwork instead, add it to brand/source and switch BrandLogo to an image.
   */
  wordmark: { text: 'SINC', fontWeight: 800, letterSpacingEm: 0.02 },

  /** Logo mark (emblem) asset paths for the website (served from /public). */
  web: {
    markSizes: [64, 128, 256, 512] as const,
    mark: (size: 64 | 128 | 256 | 512, format: 'png' | 'webp' = 'png') => `/brand/logo-mark-${size}.${format}`,
    favicon32: '/brand/favicon-32.png',
    favicon48: '/brand/favicon-48.png',
    appleTouchIcon: '/brand/apple-touch-icon.png',
    icon192: '/brand/icon-192.png',
    icon512: '/brand/icon-512.png',
    iconMaskable512: '/brand/icon-maskable-512.png',
    ogImage: { url: '/brand/og-image.png', width: 1200, height: 630 },
  },
} as const;

/** Picks the smallest generated mark that stays sharp at `px` CSS pixels on a 2x screen. */
export function brandMarkSize(px: number): 64 | 128 | 256 | 512 {
  const need = px * 2;
  return need <= 64 ? 64 : need <= 128 ? 128 : need <= 256 ? 256 : 512;
}
