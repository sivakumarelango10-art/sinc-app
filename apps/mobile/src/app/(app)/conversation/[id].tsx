import React from 'react';
import { FlatList, KeyboardAvoidingView, Platform, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MESSAGE_MAX_LENGTH, relativeTime } from '@sinc/shared';
import { AppText, EmptyState, ErrorState, LoadingState } from '@/components/ui';
import { Composer } from '@/components/Composer';
import { fetchMessages, sendMessage, type ChatMessage } from '@/features/messaging';
import { useAuth } from '@/providers/AuthProvider';
import { useRealtimeInvalidate } from '@/hooks/useRealtimeInvalidate';
import { friendlyError } from '@/lib/errors';
import { useTheme } from '@/theme';
import { useHeaderHeight } from '@react-navigation/elements';

export default function Conversation() {
  const t = useTheme();
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const { user } = useAuth();
  const qc = useQueryClient();
  const key = ['messages', id];
  const headerHeight = useHeaderHeight();
  const q = useQuery({ queryKey: key, queryFn: () => fetchMessages(id) });
  useRealtimeInvalidate(`dm:${id}`, 'messages', `conversation_id=eq.${id}`, key);

  const send = useMutation({
    mutationFn: (content: string) => sendMessage(id, user!.id, content),
    onMutate: async (content) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<ChatMessage[]>(key) ?? [];
      const temp: ChatMessage = { id: `temp-${Date.now()}`, sender_id: user!.id, content, created_at: new Date().toISOString(), pending: true };
      qc.setQueryData<ChatMessage[]>(key, [temp, ...prev]);
      return { prev };
    },
    onError: (_e, _v, ctx) => ctx && qc.setQueryData(key, ctx.prev),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: key });
      qc.invalidateQueries({ queryKey: ['conversations'] });
    },
  });

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={headerHeight}>
      <Stack.Screen options={{ title: name ?? 'Messages' }} />
      {q.isPending ? (
        <LoadingState />
      ) : q.isError ? (
        <ErrorState message={friendlyError(q.error)} onRetry={() => q.refetch()} />
      ) : (
        <FlatList
          inverted
          data={q.data}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: t.space[4], gap: t.space[2], flexGrow: 1 }}
          renderItem={({ item }) => {
            const mine = item.sender_id === user?.id;
            return (
              <View style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '82%', opacity: item.pending ? 0.6 : 1 }} accessible accessibilityLabel={`${mine ? 'You' : name ?? 'They'}: ${item.content}`}>
                <View style={{ backgroundColor: mine ? t.c.brand : t.c.bgCard, borderRadius: t.radius.lg, borderBottomRightRadius: mine ? t.radius.xs : t.radius.lg, borderBottomLeftRadius: mine ? t.radius.lg : t.radius.xs, paddingHorizontal: t.space[3], paddingVertical: t.space[2], borderWidth: mine ? 0 : 1, borderColor: t.c.borderSubtle }}>
                  <AppText tone={mine ? 'onBrand' : 'primary'}>{item.content}</AppText>
                </View>
                <AppText variant="caption" tone="muted" style={{ alignSelf: mine ? 'flex-end' : 'flex-start', marginTop: 2 }}>{item.pending ? 'Sending…' : relativeTime(item.created_at)}</AppText>
              </View>
            );
          }}
          ListEmptyComponent={<View style={{ transform: [{ scaleY: -1 }] }}><EmptyState icon="chatbubble-ellipses-outline" title="Say hello" body="Messages are private to the people in this conversation." /></View>}
        />
      )}
      {send.isError ? <AppText tone="danger" variant="footnote" style={{ paddingHorizontal: t.space[4] }}>{friendlyError(send.error)}</AppText> : null}
      <Composer placeholder="Message" maxLength={MESSAGE_MAX_LENGTH} onSend={(c) => send.mutateAsync(c)} sending={send.isPending} />
    </KeyboardAvoidingView>
  );
}
