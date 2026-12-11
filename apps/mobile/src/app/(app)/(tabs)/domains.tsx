import React from 'react';
import { FlatList, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { DOMAINS } from '@sinc/shared';
import { domainIcon } from '@/components/domainIcon';
import { ScreenHeader } from '@/components/ScreenHeader';
import { AppText, Card } from '@/components/ui';
import { useTheme } from '@/theme';



export default function Domains() {
  const t = useTheme();
  const brand = t.name === 'dark' ? t.c.brandBright : t.c.brand;
  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title="Domains" subtitle="Communities organised around what you do" />
      <FlatList
        data={DOMAINS}
        keyExtractor={(d) => d.id}
        contentContainerStyle={{ padding: t.space[4], paddingTop: 0, gap: t.space[3] }}
        renderItem={({ item }) => (
          <Card onPress={() => router.push({ pathname: '/domain/[domainId]', params: { domainId: item.id } })} accessibilityLabel={`${item.name}. ${item.description}`} style={{ flexDirection: 'row', gap: t.space[4], alignItems: 'center' }}>
            <View style={{ width: 48, height: 48, borderRadius: t.radius.md, backgroundColor: t.c.brandSurface, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name={domainIcon[item.iconType]} size={24} color={brand} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="bodyStrong">{item.name}</AppText>
              <AppText variant="footnote" tone="secondary" numberOfLines={2}>{item.description}</AppText>
            </View>
            <Ionicons name="chevron-forward" size={18} color={t.c.textMuted} />
          </Card>
        )}
      />
    </View>
  );
}
