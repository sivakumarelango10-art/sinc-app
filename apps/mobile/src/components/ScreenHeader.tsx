import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from './ui';
import { useTheme } from '@/theme';

export function ScreenHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top + t.space[3], paddingHorizontal: t.space[4], paddingBottom: t.space[3], flexDirection: 'row', alignItems: 'center', gap: t.space[3], backgroundColor: t.c.bgApp }}>
      <View style={{ flex: 1 }}>
        <AppText variant="title1" accessibilityRole="header">{title}</AppText>
        {subtitle ? <AppText variant="footnote" tone="muted">{subtitle}</AppText> : null}
      </View>
      {right}
    </View>
  );
}
