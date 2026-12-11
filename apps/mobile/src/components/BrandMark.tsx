import React from 'react';
import { Text, View } from 'react-native';
import { Image } from 'expo-image';
import { fonts, useTheme } from '@/theme';

/**
 * The official SINC emblem (assets/logo.png, the same transparent 1254×1254 file as the
 * website's public/images/sinc-official-logo-transparent.png), always square so it is never
 * stretched, optionally followed by the wordmark set in the brand typeface.
 */
export function BrandMark({ size = 32, wordmark = true }: { size?: number; wordmark?: boolean }) {
  const t = useTheme();
  return (
    <View accessible accessibilityRole="header" accessibilityLabel="SINC" style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.28 }}>
      <Image source={require('../../assets/logo.png')} style={{ width: size, height: size }} contentFit="contain" accessible={false} />
      {wordmark ? (
        <Text style={{ fontFamily: fonts.extrabold, fontSize: size * 0.72, lineHeight: size * 0.9, letterSpacing: size * 0.04, color: t.c.textPrimary }}>SINC</Text>
      ) : null}
    </View>
  );
}
