import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { relativeTime } from '@sinc/shared';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SearchField } from '@/components/SearchField';
import { AppText, Avatar, Button, Divider, EmptyState, EnterItem, ErrorState, IconButton, PressableScale, RowSkeleton } from '@/components/ui';
import { fetchConversations } from '@/features/messaging';
import { useAuth } from '@/providers/AuthProvider';
import { friendlyError } from '@/lib/errors';
import { useRealtimeInvalidate } from '@/hooks/useRealtimeInvalidate';
import { contentFrame, fonts, useTheme } from '@/theme';

export default function Messages() {
  const t = useTheme();
  const { user } = useAuth();
  const [filter, setFilter] = useState('');
  const q = useQuery({ queryKey: ['conversations', user?.id], queryFn: () => fetchConversations(user!.id), enabled: !!user });
  // New messages in any of the member's conversations (RLS limits delivery to those) refresh the inbox.
  useRealtimeInvalidate(`inbox:${user?.id}`, 'messages', undefined, ['conversations', user?.id], !!user);

  // Client-side filter over the loaded inbox: by name, username or the last message text.
  const rows = useMemo(() => {
    const term = filter.trim().toLowerCase();
    if (!term) return q.data ?? [];
    return (q.data ?? []).filter((c) => [c.other?.name, c.other?.username, c.lastMessage?.content].some((v) => v?.toLowerCase().includes(term)));
  }, [q.data, filter]);

  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title="Messages" right={<IconButton icon="create-outline" label="New message" onPress={() => router.push('/search')} />}>
        {q.data && q.data.length > 0 ? (
          <View style={{ paddingHorizontal: t.space[4], paddingBottom: t.space[3] }}>
            <SearchField value={filter} onChangeText={setFilter} placeholder="Search conversations" accessibilityLabel="Search conversations" />
          </View>
        ) : null}
      </ScreenHeader>
      {q.isPending ? (
        <RowSkeleton />
      ) : q.isError ? (
        <ErrorState message={friendlyError(q.error)} onRetry={() => q.refetch()} />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(c) => c.id}
          ItemSeparatorComponent={() => <Divider inset={80} />}
          refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} tintColor={t.c.brandBright} />}
          contentContainerStyle={{ ...contentFrame, flexGrow: 1, paddingBottom: t.space[6] }}
          keyboardDismissMode="on-drag"
          renderItem={({ item, index }) => {
            const mine = item.lastMessage?.sender_id === user?.id;
            return (
              <EnterItem index={index}>
                <PressableScale
                  onPress={() => router.push({ pathname: '/conversation/[id]', params: { id: item.id, name: item.other?.name ?? 'Conversation' } })}
                  accessibilityRole="button"
                  accessibilityLabel={`Conversation with ${item.other?.name ?? 'member'}. ${item.lastMessage ? `${mine ? 'You' : 'They'}: ${item.lastMessage.content}` : 'No messages yet'}`}
                  bg={t.c.bgApp}
                  pressedBg={t.c.bgCardHover}
                  scaleTo={1}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: t.space[3], paddingHorizontal: t.space[4], paddingVertical: t.space[3] }}
                >
                  <Avatar uri={item.other?.avatar_url} name={item.other?.name} size={52} />
                  <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: t.space[2] }}>
                      <AppText variant="bodyStrong" numberOfLines={1} style={{ flex: 1 }}>
                        {item.other?.name ?? 'SINC member'}
                      </AppText>
                      <AppText variant="caption" tone="muted">
                        {relativeTime(item.updated_at)}
                      </AppText>
                    </View>
                    <AppText variant="footnote" tone="secondary" numberOfLines={1}>
                      {item.lastMessage ? (
                        <>
                          {mine ? <AppText variant="footnote" tone="muted" style={{ fontFamily: fonts.semibold }}>You: </AppText> : null}
                          {item.lastMessage.content}
                        </>
                      ) : (
                        'No messages yet'
                      )}
                    </AppText>
                  </View>
                </PressableScale>
              </EnterItem>
            );
          }}
          ListEmptyComponent={
            filter ? (
              <EmptyState icon="search-outline" title="No matching conversations" body={`Nothing matches “${filter.trim()}”.`} />
            ) : (
              <EmptyState
                icon="chatbubbles-outline"
                title="No conversations yet"
                body="Find someone in Search and send them a message. Messages are private to the people in the conversation."
                action={<Button title="Find people" icon="search" variant="tonal" onPress={() => router.push('/search')} />}
              />
            )
          }
        />
      )}
    </View>
  );
}
