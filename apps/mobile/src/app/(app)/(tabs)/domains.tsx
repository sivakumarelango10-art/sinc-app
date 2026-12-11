import React from 'react';
import { FlatList, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { DOMAINS } from '@sinc/shared';
import { domainIcon, domainTone } from '@/components/domainIcon';
import { ScreenHeader } from '@/components/ScreenHeader';
import { AppText, EnterItem, PressableScale } from '@/components/ui';
import { contentFrame, useTheme } from '@/theme';

export default function Domains() {
  const t = useTheme();
  const { width } = useWindowDimensions();
  const columns = width >= 700 ? 3 : 2;
  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title="Domains" subtitle="Communities organised around what you do" />
      <FlatList
        data={DOMAINS}
        keyExtractor={(d) => d.id}
        key={columns}
        numColumns={columns}
        columnWrapperStyle={{ gap: t.space[3] }}
        contentContainerStyle={{ ...contentFrame, maxWidth: 960, padding: t.space[4], paddingTop: t.space[1], gap: t.space[3], paddingBottom: t.space[8] }}
        renderItem={({ item, index }) => {
          const tone = domainTone(t, index);
          return (
            <View style={{ flex: 1 }}>
              <EnterItem index={index}>
                <PressableScale
                  onPress={() => router.push({ pathname: '/domain/[domainId]', params: { domainId: item.id } })}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.name}. ${item.description}`}
                  bg={t.c.bgCard}
                  pressedBg={t.c.bgCardHover}
                  scaleTo={0.97}
                  style={{ minHeight: 156, padding: t.space[4], borderRadius: t.radius.xl, borderWidth: 1, borderColor: t.x.hairline, gap: t.space[3], ...(t.shadow('sm') as object) }}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <View style={{ width: 44, height: 44, borderRadius: t.radius.md, backgroundColor: tone.bg, alignItems: 'center', justifyContent: 'center' }}>
                      <Ionicons name={domainIcon[item.iconType]} size={22} color={tone.fg} />
                    </View>
                    <Ionicons name="arrow-forward" size={16} color={t.c.textMuted} />
                  </View>
                  <View style={{ gap: 4 }}>
                    <AppText variant="bodyStrong" numberOfLines={2}>{item.name}</AppText>
                    <AppText variant="footnote" tone="secondary" numberOfLines={3}>{item.description}</AppText>
                  </View>
                </PressableScale>
              </EnterItem>
            </View>
          );
        }}
      />
    </View>
  );
}
