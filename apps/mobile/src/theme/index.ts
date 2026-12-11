import { useColorScheme } from 'react-native';
import { designTokens } from '@sinc/shared';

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

export interface Theme {
  name: ThemeName;
  c: Palette;
  space: typeof spacing;
  radius: typeof radius;
  touch: typeof touchTarget;
  motion: typeof motion;
  /** Platform shadow for raised surfaces (cards, sheets). */
  shadow: (level: 'sm' | 'md' | 'lg') => object;
}

export function buildTheme(name: ThemeName): Theme {
  const dark = name === 'dark';
  return {
    name,
    c: colors[name],
    space: spacing,
    radius,
    touch: touchTarget,
    motion,
    shadow: (level) => {
      const map = { sm: [1, 2, 0.08, 1], md: [4, 12, 0.12, 4], lg: [12, 28, 0.18, 10] } as const;
      const [y, blur, opacity, elevation] = map[level];
      return {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: y },
        shadowRadius: blur,
        shadowOpacity: dark ? opacity * 2.5 : opacity,
        elevation,
      };
    },
  };
}

const themes = { dark: buildTheme('dark'), light: buildTheme('light') };

export function useTheme(): Theme {
  const scheme = useColorScheme();
  return scheme === 'light' ? themes.light : themes.dark;
}
