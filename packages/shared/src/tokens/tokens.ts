/**
 * SINC design tokens: the single source of truth for both platforms.
 *
 * Web: `npm run tokens` writes these into `src/styles/tokens.css` as CSS custom
 * properties, so existing `var(--bg-app)` style usage across the web app picks them up.
 * Mobile: imported directly as JS values by `apps/mobile/src/theme`.
 *
 * Brand: the SINC emblem is a glossy electric blue triad on midnight navy. Blue is the
 * only brand hue. Violet is a quiet secondary accent for highlights, never for actions.
 *
 * This file must stay dependency-free with no extensionless imports: the generator runs
 * it directly with Node's built-in TypeScript type stripping.
 */

export type ThemeName = 'dark' | 'light';

export interface ColorTokens {
  bgApp: string;
  bgSurface: string;
  bgSurfaceSecondary: string;
  bgCard: string;
  bgCardHover: string;
  bgElevated: string;
  bgInput: string;
  bgOverlay: string;

  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textOnBrand: string;

  border: string;
  borderSubtle: string;
  borderStrong: string;
  focusRing: string;

  brand: string;
  brandHover: string;
  brandBright: string;
  brandSurface: string;
  brandSurfaceStrong: string;

  accent: string;
  success: string;
  successSurface: string;
  warning: string;
  warningSurface: string;
  danger: string;
  dangerSurface: string;
}

export const colors: Record<ThemeName, ColorTokens> = {
  // Dark theme, redesigned (THEME-REDESIGN.md): graphite-navy surfaces with low saturation, one
  // clear lightness step per elevation level (app < surface < card < elevated), hairline borders
  // instead of glowing ones, and a softer brand blue for text so links don't buzz.
  dark: {
    bgApp: '#0B1017',
    bgSurface: '#10161F',
    bgSurfaceSecondary: '#151C27',
    bgCard: '#131A24',
    bgCardHover: '#19212D',
    bgElevated: '#1D2634',
    bgInput: '#0F151E',
    bgOverlay: 'rgba(4, 7, 12, 0.74)',

    textPrimary: '#ECF1F8',
    textSecondary: '#AFBACB',
    textMuted: '#8A96A8',
    textOnBrand: '#FFFFFF',

    border: '#263142',
    borderSubtle: '#1C2533',
    borderStrong: '#344257',
    focusRing: '#6EA8FF',

    brand: '#2E6AE6',
    brandHover: '#3B78F0',
    brandBright: '#7DB0FF',
    brandSurface: '#14223A',
    brandSurfaceStrong: '#1B2E4E',

    accent: '#A99BFF',
    success: '#45D3A0',
    successSurface: '#0F261F',
    warning: '#F2C14E',
    warningSurface: '#28210F',
    danger: '#FF8A8A',
    dangerSurface: '#2B1619',
  },
  light: {
    bgApp: '#F4F7FB',
    bgSurface: '#FFFFFF',
    bgSurfaceSecondary: '#EEF3F9',
    bgCard: '#FFFFFF',
    bgCardHover: '#F7F9FC',
    bgElevated: '#FFFFFF',
    bgInput: '#F7F9FC',
    bgOverlay: 'rgba(11, 20, 38, 0.45)',

    textPrimary: '#0B1426',
    textSecondary: '#43516A',
    textMuted: '#5F6D84',
    textOnBrand: '#FFFFFF',

    border: '#DDE5F0',
    borderSubtle: '#E8EEF6',
    borderStrong: '#C3CFDF',
    focusRing: '#1F6BF0',

    brand: '#1F6BF0',
    brandHover: '#1858CC',
    brandBright: '#3B82F6',
    brandSurface: '#EAF2FF',
    brandSurfaceStrong: '#D6E6FF',

    accent: '#6D5BEF',
    success: '#047857',
    successSurface: '#E7F7F0',
    warning: '#B45309',
    warningSurface: '#FEF5E6',
    danger: '#C62828',
    dangerSurface: '#FDECEC',
  },
};

/** 4-point spacing scale (px). */
export const spacing = {
  0: 0,
  0.5: 2,
  1: 4,
  1.5: 6,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
} as const;

export const radius = {
  xs: 6,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 28,
  full: 9999,
} as const;

export const fontFamily = {
  /** Brand typeface (already used across the product). Loaded via next/font on web and expo-font on mobile. */
  sans: 'Plus Jakarta Sans',
  fallback: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
  mono: "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, monospace",
} as const;

export const fontWeight = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  extrabold: '800',
} as const;

/**
 * Type scale. size / lineHeight in px, letterSpacing in em.
 * Sizes are deliberately restrained: the hierarchy comes from weight and color more than size.
 */
export const typeScale = {
  caption: { size: 12, lineHeight: 16, letterSpacing: 0.01, weight: fontWeight.medium },
  footnote: { size: 13, lineHeight: 18, letterSpacing: 0, weight: fontWeight.regular },
  body: { size: 15, lineHeight: 22, letterSpacing: 0, weight: fontWeight.regular },
  bodyStrong: { size: 15, lineHeight: 22, letterSpacing: 0, weight: fontWeight.semibold },
  callout: { size: 16, lineHeight: 24, letterSpacing: -0.005, weight: fontWeight.medium },
  title3: { size: 18, lineHeight: 24, letterSpacing: -0.01, weight: fontWeight.semibold },
  title2: { size: 22, lineHeight: 28, letterSpacing: -0.015, weight: fontWeight.bold },
  title1: { size: 28, lineHeight: 34, letterSpacing: -0.02, weight: fontWeight.bold },
  display: { size: 36, lineHeight: 42, letterSpacing: -0.025, weight: fontWeight.extrabold },
  overline: { size: 11, lineHeight: 14, letterSpacing: 0.08, weight: fontWeight.bold },
} as const;

/** Elevation: CSS box-shadow strings for web; React Native maps the same intent to its shadow and elevation props. */
export const elevation: Record<ThemeName, Record<'sm' | 'md' | 'lg' | 'focus', string>> = {
  dark: {
    sm: '0 1px 2px rgba(0, 0, 0, 0.35)',
    md: '0 6px 18px -6px rgba(0, 0, 0, 0.55), 0 1px 2px rgba(0, 0, 0, 0.3)',
    lg: '0 24px 48px -16px rgba(0, 0, 0, 0.7), 0 2px 6px rgba(0, 0, 0, 0.35)',
    focus: '0 0 0 3px rgba(91, 155, 255, 0.45)',
  },
  light: {
    sm: '0 1px 2px rgba(15, 30, 60, 0.06)',
    md: '0 6px 16px -6px rgba(15, 30, 60, 0.14), 0 1px 2px rgba(15, 30, 60, 0.06)',
    lg: '0 24px 48px -18px rgba(15, 30, 60, 0.22), 0 2px 6px rgba(15, 30, 60, 0.06)',
    focus: '0 0 0 3px rgba(31, 107, 240, 0.32)',
  },
};

export const motion = {
  durationFast: 120,
  durationNormal: 200,
  durationSlow: 320,
  easeStandard: 'cubic-bezier(0.2, 0, 0, 1)',
  easeOut: 'cubic-bezier(0, 0, 0.2, 1)',
  easeSpring: 'cubic-bezier(0.16, 1, 0.3, 1)',
} as const;

/** Responsive breakpoints (min-width, px). Matches the web CSS media queries. */
export const breakpoints = {
  sm: 480,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
} as const;

/** Minimum touch target (WCAG 2.2 2.5.8 is 24px; platform guidance is 44pt iOS / 48dp Android). */
export const touchTarget = { min: 44, comfortable: 48 } as const;

export const tokens = { colors, spacing, radius, fontFamily, fontWeight, typeScale, elevation, motion, breakpoints, touchTarget };
export default tokens;
