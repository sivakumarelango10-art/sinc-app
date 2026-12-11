import React from 'react';
import { ScrollView, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { DOMAIN_CHANNELS, getDomain } from '@sinc/shared';
import { AppText, Card, EmptyState } from '@/components/ui';
import { domainIcon } from '@/components/domainIcon';
import { useTheme } from '@/theme';

const channelIcon = { general: 'chatbubbles-outline', doubt: 'help-circle-outline', work_job: 'briefcase-outline' } as const;

export default function DomainScreen() {
  const t = useTheme();
  const { domainId } = useLocalSearchParams<{ domainId: string }>();
  const domain = getDomain(domainId);
  const brand = t.name === 'dark' ? t.c.brandBright : t.c.brand;
  if (!domain) return <EmptyState icon="planet-outline" title="Domain not found" />;
  return (
    <ScrollView contentContainerStyle={{ padding: t.space[4], gap: t.space[4] }}>
      <Stack.Screen options={{ title: domain.name }} />
      <View style={{ flexDirection: 'row', gap: t.space[4], alignItems: 'center' }}>
        <View style={{ width: 64, height: 64, borderRadius: t.radius.lg, backgroundColor: t.c.brandSurface, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={domainIcon[domain.iconType]} size={30} color={brand} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <AppText variant="title2" accessibilityRole="header">{domain.name}</AppText>
          <AppText tone="secondary">{domain.description}</AppText>
        </View>
      </View>
      <AppText variant="overline" tone="muted">Channels</AppText>
      {DOMAIN_CHANNELS.map((c) => (
        <Card key={c.id} onPress={() => router.push({ pathname: '/domain/[domainId]/[channelId]', params: { domainId: domain.id, channelId: c.id } })} accessibilityLabel={`${c.title} channel. ${c.description}`} style={{ flexDirection: 'row', alignItems: 'center', gap: t.space[3] }}>
          <Ionicons name={channelIcon[c.id]} size={22} color={brand} />
          <View style={{ flex: 1 }}>
            <AppText variant="bodyStrong">{c.title}</AppText>
            <AppText variant="footnote" tone="secondary">{c.description}</AppText>
          </View>
          <Ionicons name="chevron-forward" size={18} color={t.c.textMuted} />
        </Card>
      ))}
    </ScrollView>
  );
}
