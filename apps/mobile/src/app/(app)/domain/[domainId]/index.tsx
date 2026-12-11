import React from 'react';
import { ScrollView, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { DOMAINS, DOMAIN_CHANNELS, getDomain } from '@sinc/shared';
import { AppText, EmptyState, ListGroup, ListRow } from '@/components/ui';
import { domainIcon, domainTone } from '@/components/domainIcon';
import { contentFrame, useTheme } from '@/theme';

const channelIcon = { general: 'chatbubbles-outline', doubt: 'help-circle-outline', work_job: 'briefcase-outline' } as const;

export default function DomainScreen() {
  const t = useTheme();
  const { domainId } = useLocalSearchParams<{ domainId: string }>();
  const domain = getDomain(domainId);
  if (!domain) return <EmptyState icon="planet-outline" title="Domain not found" body="It may have been renamed or removed." />;
  const tone = domainTone(t, Math.max(0, DOMAINS.findIndex((d) => d.id === domain.id)));
  return (
    <ScrollView contentContainerStyle={{ ...contentFrame, padding: t.space[4], gap: t.space[6], paddingBottom: t.space[10] }}>
      <Stack.Screen options={{ title: domain.name }} />
      <View style={{ padding: t.space[5], borderRadius: t.radius['2xl'], backgroundColor: tone.bg, gap: t.space[4] }}>
        <View style={{ width: 56, height: 56, borderRadius: t.radius.lg, backgroundColor: t.c.bgCard, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={domainIcon[domain.iconType]} size={28} color={tone.fg} />
        </View>
        <View style={{ gap: 6 }}>
          <AppText variant="title1" accessibilityRole="header" style={{ color: tone.fg }}>{domain.name}</AppText>
          <AppText tone="primary" style={{ opacity: 0.85 }}>{domain.description}</AppText>
        </View>
      </View>
      <ListGroup title="Channels" footer="Channel messages are visible to members of this domain. Long-press a message to report it.">
        {DOMAIN_CHANNELS.map((c) => (
          <ListRow
            key={c.id}
            icon={channelIcon[c.id]}
            title={c.title}
            subtitle={c.description}
            onPress={() => router.push({ pathname: '/domain/[domainId]/[channelId]', params: { domainId: domain.id, channelId: c.id } })}
          />
        ))}
      </ListGroup>
    </ScrollView>
  );
}
