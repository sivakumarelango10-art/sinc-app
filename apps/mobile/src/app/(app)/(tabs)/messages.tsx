import React from 'react';
import { FlatList, RefreshControl, View, Pressable } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { relativeTime } from '@sinc/shared';
import { ScreenHeader } from '@/components/ScreenHeader';
import { AppText, Avatar, Button, Divider, EmptyState, ErrorState, LoadingState } from '@/components/ui';
import { fetchConversations } from '@/features/messaging';
import { useAuth } from '@/providers/AuthProvider';
import { friendlyError } from '@/lib/errors';
import { useTheme } from '@/theme';

export default function Messages() {
  const t = useTheme();
  const { user } = useAuth();
  const q = useQuery({ queryKey: ['conversations', user?.id], queryFn: () => fetchConversations(user!.id), enabled: !!user });

  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title="Messages" />
      {q.isPending ? (
        <LoadingState />
      ) : q.isError ? (
        <ErrorState message={friendlyError(q.error)} onRetry={() => q.refetch()} />
      ) : (
        <FlatList
          data={q.data}
          keyExtractor={(c) => c.id}
          ItemSeparatorComponent={() => <Divider inset={76} />}
          refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => { void q.refetch(); }} tintColor={t.c.brandBright} />}
          contentContainerStyle={{ flexGrow: 1 }}
          renderItem={({ item }) => {
            const mine = item.lastMessage?.sender_id === user?.id;
            return (
              <Pressable
                onPress={() => router.push({ pathname: '/conversation/[id]', params: { id: item.id, name: item.other?.name ?? 'Conversation' } })}
                accessibilityRole="button"
                accessibilityLabel={`Conversation with ${item.other?.name ?? 'member'}`}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: t.space[3], paddingHorizontal: t.space[4], paddingVertical: t.space[3], backgroundColor: pressed ? t.c.bgCardHover : 'transparent' })}
              >
                <Avatar uri={item.other?.avatar_url} name={item.other?.name} size={48} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: t.space[2] }}>
                    <AppText variant="bodyStrong" numberOfLines={1} style={{ flex: 1 }}>{item.other?.name ?? 'SINC member'}</AppText>
                    <AppText variant="caption" tone="muted">{relativeTime(item.updated_at)}</AppText>
                  </View>
                  <AppText variant="footnote" tone="secondary" numberOfLines={1}>
                    {item.lastMessage ? `${mine ? 'You: ' : ''}${item.lastMessage.content}` : 'No messages yet'}
                  </AppText>
                </View>
              </Pressable>
            );
          }}
          ListEmptyComponent={<EmptyState icon="paper-plane-outline" title="No conversations yet" body="Find someone in Search and send them a message." action={<Button title="Find people" variant="secondary" onPress={() => router.push('/search')} />} />}
        />
      )}
    </View>
  );
}
