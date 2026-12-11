import React from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from '@react-navigation/elements';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DOMAIN_CHANNELS, MESSAGE_MAX_LENGTH, getDomain, relativeTime } from '@sinc/shared';
import { AppText, Avatar, EmptyState, ErrorState, RowSkeleton } from '@/components/ui';
import { Composer } from '@/components/Composer';
import { fetchDomainMessages, sendDomainMessage } from '@/features/messaging';
import { useAuth } from '@/providers/AuthProvider';
import { useModeration } from '@/providers/ModerationProvider';
import { useRealtimeInvalidate } from '@/hooks/useRealtimeInvalidate';
import { friendlyError } from '@/lib/errors';
import { useTheme } from '@/theme';

export default function DomainChannel() {
  const t = useTheme();
  const { domainId, channelId } = useLocalSearchParams<{ domainId: string; channelId: string }>();
  const { user } = useAuth();
  const moderation = useModeration();
  const qc = useQueryClient();
  const headerHeight = useHeaderHeight();
  const key = ['domain-messages', domainId, channelId];
  const domain = getDomain(domainId);
  const channel = DOMAIN_CHANNELS.find((c) => c.id === channelId);
  const q = useQuery({ queryKey: key, queryFn: () => fetchDomainMessages(domainId, channelId) });
  useRealtimeInvalidate(`domain:${domainId}:${channelId}`, 'domain_messages', `domain_id=eq.${domainId}`, key);
  const send = useMutation({ mutationFn: (c: string) => sendDomainMessage(domainId, channelId, user!.id, c), onSettled: () => qc.invalidateQueries({ queryKey: key }) });

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={headerHeight}>
      <Stack.Screen options={{ title: `${channel?.title ?? 'Channel'} · ${domain?.name ?? ''}` }} />
      {q.isPending ? (
        <RowSkeleton count={5} />
      ) : q.isError ? (
        <ErrorState message={friendlyError(q.error)} onRetry={() => q.refetch()} />
      ) : (
        <FlatList
          inverted
          data={q.data}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: t.space[4], gap: t.space[4], flexGrow: 1 }}
          renderItem={({ item }) => {
            const canModerate = item.user_id !== user?.id;
            const menu = () => moderation.openMenu({ type: 'domain_message', id: item.id, authorId: item.user_id, authorName: item.author?.name });
            return (
            <Pressable
              onLongPress={canModerate ? menu : undefined}
              delayLongPress={350}
              accessibilityActions={canModerate ? [{ name: 'moderate', label: 'Report or block' }] : undefined}
              onAccessibilityAction={canModerate ? (e) => e.nativeEvent.actionName === 'moderate' && menu() : undefined}
              style={{ flexDirection: 'row', gap: t.space[3] }}
            >
              <Avatar uri={item.author?.avatar_url} name={item.author?.name} size={36} />
              <View style={{ flex: 1, gap: 4, backgroundColor: t.c.bgCard, borderRadius: t.radius.lg, borderTopLeftRadius: 6, padding: t.space[3], borderWidth: 1, borderColor: t.x.hairline }}>
                <View style={{ flexDirection: 'row', gap: t.space[2], alignItems: 'baseline' }}>
                  <AppText variant="bodyStrong" numberOfLines={1} style={{ flexShrink: 1 }}>{item.author?.name ?? 'Member'}</AppText>
                  <AppText variant="caption" tone="muted">{relativeTime(item.created_at)}</AppText>
                </View>
                <AppText>{item.content}</AppText>
              </View>
            </Pressable>
            );
          }}
          ListEmptyComponent={<View style={{ transform: [{ scaleY: -1 }] }}><EmptyState icon="chatbubbles-outline" title="Start the conversation" body={channel?.description} /></View>}
        />
      )}
      {send.isError ? <AppText tone="danger" variant="footnote" style={{ paddingHorizontal: t.space[4] }}>{friendlyError(send.error)}</AppText> : null}
      <Composer placeholder={`Message ${channel?.title ?? ''}`} maxLength={MESSAGE_MAX_LENGTH} onSend={(c) => send.mutateAsync(c)} sending={send.isPending} />
    </KeyboardAvoidingView>
  );
}
