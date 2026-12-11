import { useColorScheme } from 'react-native';
import { designTokens } from '@sinc/shared';
import { useAppearance } from '@/providers/AppearanceProvider';

const { colors, spacing, radius, typeScale, touchTarget, motion } = designTokens;

export type Palette = designTokens.ColorTokens;
export type ThemeName = designTokens.ThemeName;

/** Font family names registered by expo-font in the root layout. */
export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
} as const;

const weightToFont: Record<string, string> = {
  '400': fonts.regular,
  '500': fonts.medium,
  '600': fonts.semibold,
  '700': fonts.bold,
  '800': fonts.extrabold,
};

type TypeKey = keyof typeof typeScale;

/** React Native text style for a type-scale step (same scale as the website). */
export function textStyle(key: TypeKey) {
  const t = typeScale[key];
  return {
    fontFamily: weightToFont[t.weight],
    fontSize: t.size,
    lineHeight: t.lineHeight,
    letterSpacing: t.letterSpacing * t.size,
  } as const;
}

/**
 * Native-only additions on top of the shared tokens. They are derived from the brand
 * palette, so web and mobile still read as one product.
 */
function nativeExtras(name: ThemeName) {
  const c = colors[name];
  const dark = name === 'dark';
  return {
    /** Accent for text, icons and selected states: the readable brand blue on each theme. */
    accent: dark ? c.brandBright : c.brand,
    /** Hairline used for card edges and separators. */
    hairline: dark ? 'rgba(170, 190, 220, 0.09)' : 'rgba(15, 40, 90, 0.08)',
    /** Brand gradient for hero areas (profile cover, auth backdrop). Same hues as the emblem. */
    heroGradient: dark ? (['#1B3566', '#162A4F', '#10161F'] as const) : (['#1F6BF0', '#3B82F6', '#9CC2FF'] as const),
    /** Soft glow behind the emblem on auth screens. */
    glow: dark ? 'rgba(77, 140, 245, 0.18)' : 'rgba(31, 107, 240, 0.14)',
    /** Frosted tab bar / header background. */
    chrome: dark ? 'rgba(16, 22, 31, 0.96)' : 'rgba(255, 255, 255, 0.96)',
    /** Skeleton placeholder fill. */
    skeleton: dark ? '#1A2230' : '#E6ECF5',
    /** Muted tones for initials avatars, so different people are told apart at a glance. */
    avatarTones: dark
      ? [
          { bg: '#1B2E4E', fg: '#A7C8FF' },
          { bg: '#272448', fg: '#C9BEFF' },
          { bg: '#14322F', fg: '#86DDCF' },
          { bg: '#342818', fg: '#F2C98A' },
          { bg: '#33202D', fg: '#F2AFD3' },
          { bg: '#1E2D1C', fg: '#ADDB98' },
        ]
      : [
          { bg: '#D6E6FF', fg: '#1650C4' },
          { bg: '#E7E1FF', fg: '#5B3CC4' },
          { bg: '#D3F2EE', fg: '#0F6B60' },
          { bg: '#FCE9CF', fg: '#8A4B07' },
          { bg: '#FBDDEE', fg: '#A3216A' },
          { bg: '#DFF3D6', fg: '#2F6B1C' },
        ],
  };
}

export interface Theme {
  name: ThemeName;
  c: Palette;
  x: ReturnType<typeof nativeExtras>;
  space: typeof spacing;
  radius: typeof radius;
  touch: typeof touchTarget;
  motion: typeof motion;
  /** Platform shadow for raised surfaces (cards, sheets). Tinted toward the brand navy, not pure black. */
  shadow: (level: 'sm' | 'md' | 'lg') => object;
}

export function buildTheme(name: ThemeName): Theme {
  const dark = name === 'dark';
  return {
    name,
    c: colors[name],
    x: nativeExtras(name),
    space: spacing,
    radius,
    touch: touchTarget,
    motion,
    shadow: (level) => {
      const map = { sm: [1, 3, 0.06, 1], md: [6, 16, 0.1, 4], lg: [14, 30, 0.16, 10] } as const;
      const [y, blur, opacity, elevation] = map[level];
      return {
        shadowColor: dark ? '#000000' : '#0B2A66',
        shadowOffset: { width: 0, height: y },
        shadowRadius: blur,
        shadowOpacity: dark ? opacity * 3 : opacity,
        elevation,
      };
    },
  };
}

const themes = { dark: buildTheme('dark'), light: buildTheme('light') };

/**
 * Follows the system appearance, or the user's choice in Settings → Appearance
 * (applied app-wide through Appearance.setColorScheme in AppearanceProvider).
 */
export function useTheme(): Theme {
  const scheme = useColorScheme();
  const { preference } = useAppearance();
  const resolved = preference === 'system' ? scheme : preference;
  return resolved === 'light' ? themes.light : themes.dark;
}

/**
 * Readable column for tablets (iPad, Android tablets): content stops at 680 pt and centres,
 * instead of stretching cards across the whole screen. On phones it is simply full width.
 */
export const CONTENT_MAX_WIDTH = 680;
export const contentFrame = { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center' } as const;
