import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from './ui';
import { BrandLogo } from './BrandLogo';
import { contentFrame, useTheme } from '@/theme';

/**
 * Top-of-tab header. `brand` replaces the title with the SINC lockup (Home only);
 * every other tab shows a large title with an optional subtitle and actions.
 */
export function ScreenHeader({ title, subtitle, right, brand = false, children }: { title: string; subtitle?: string; right?: React.ReactNode; brand?: boolean; children?: React.ReactNode }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top + t.space[2], backgroundColor: t.c.bgApp }}>
      <View style={{ ...contentFrame, paddingHorizontal: t.space[4], paddingBottom: t.space[3], minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: t.space[3] }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          {brand ? (
            <BrandLogo size={30} />
          ) : (
            <>
              <AppText variant="title1" accessibilityRole="header" numberOfLines={1}>
                {title}
              </AppText>
              {subtitle ? (
                <AppText variant="footnote" tone="muted" numberOfLines={1}>
                  {subtitle}
                </AppText>
              ) : null}
            </>
          )}
        </View>
        {right ? <View style={{ flexDirection: 'row', gap: t.space[2] }}>{right}</View> : null}
      </View>
      <View style={contentFrame}>{children}</View>
    </View>
  );
}
