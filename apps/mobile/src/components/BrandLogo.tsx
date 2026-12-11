import React from 'react';
import { Text, View } from 'react-native';
import { Image } from 'expo-image';
import { BRAND, brandMark } from '@/brand';
import { fonts, useTheme } from '@/theme';

/**
 * The SINC logo: the official emblem (always square, never stretched), optionally followed by the
 * wordmark set in the brand typeface. The only component that renders the company logo in the app.
 * Same artwork and wordmark as the website's BrandLogo.
 */
export function BrandLogo({ size = 32, wordmark = true, decorative = false }: { size?: number; wordmark?: boolean; decorative?: boolean }) {
  const t = useTheme();
  return (
    <View
      accessible={!decorative}
      accessibilityRole={decorative ? undefined : 'image'}
      accessibilityLabel={decorative ? undefined : BRAND.name}
      style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.26 }}
    >
      <Image source={brandMark} style={{ width: size, height: size }} contentFit="contain" accessible={false} />
      {wordmark ? (
        <Text style={{ fontFamily: fonts.extrabold, fontSize: size * 0.62, lineHeight: size * 0.8, letterSpacing: size * 0.62 * BRAND.wordmark.letterSpacingEm, color: t.c.textPrimary }}>
          {BRAND.wordmark.text}
        </Text>
      ) : null}
    </View>
  );
}
