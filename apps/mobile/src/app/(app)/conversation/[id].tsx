import React from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MESSAGE_MAX_LENGTH } from '@sinc/shared';
import { AppText, EmptyState, ErrorState, RowSkeleton } from '@/components/ui';
import { clockTime, dayKey, dayLabel } from '@/lib/dates';
import { Composer } from '@/components/Composer';
import { fetchMessages, sendMessage, type ChatMessage } from '@/features/messaging';
import { useAuth } from '@/providers/AuthProvider';
import { useModeration } from '@/providers/ModerationProvider';
import { useRealtimeInvalidate } from '@/hooks/useRealtimeInvalidate';
import { friendlyError } from '@/lib/errors';
import { useTheme } from '@/theme';
import { useHeaderHeight } from '@react-navigation/elements';

export default function Conversation() {
  const t = useTheme();
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const { user } = useAuth();
  const moderation = useModeration();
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
        <RowSkeleton count={4} />
      ) : q.isError ? (
        <ErrorState message={friendlyError(q.error)} onRetry={() => q.refetch()} />
      ) : (
        <FlatList
          inverted
          data={q.data}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: t.space[4], gap: 4, flexGrow: 1 }}
          renderItem={({ item, index }) => {
            const mine = item.sender_id === user?.id;
            const canModerate = !mine && !item.pending;
            const menu = () => moderation.openMenu({ type: 'message', id: item.id, authorId: item.sender_id, authorName: name });
            // Inverted list: the next item is the older message. Show a day chip above the first message of each day.
            const older = q.data?.[index + 1];
            const showDay = !older || dayKey(older.created_at) !== dayKey(item.created_at);
            const groupedWithNewer = index > 0 && q.data?.[index - 1]?.sender_id === item.sender_id;
            return (
              <View>
                {showDay ? (
                  <View style={{ alignSelf: 'center', paddingHorizontal: t.space[3], paddingVertical: 4, borderRadius: t.radius.full, backgroundColor: t.c.bgSurfaceSecondary, marginVertical: t.space[3] }}>
                    <AppText variant="caption" tone="muted">{dayLabel(item.created_at)}</AppText>
                  </View>
                ) : null}
                <Pressable
                  onLongPress={canModerate ? menu : undefined}
                  delayLongPress={350}
                  accessibilityActions={canModerate ? [{ name: 'moderate', label: 'Report or block' }] : undefined}
                  onAccessibilityAction={canModerate ? (e) => e.nativeEvent.actionName === 'moderate' && menu() : undefined}
                  style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '80%', opacity: item.pending ? 0.6 : 1, marginBottom: groupedWithNewer ? 0 : t.space[2] }}
                  accessible
                  accessibilityLabel={`${mine ? 'You' : name ?? 'They'}: ${item.content}. ${item.pending ? 'Sending' : clockTime(item.created_at)}`}
                >
                  <View
                    style={{
                      backgroundColor: mine ? t.c.brand : t.c.bgCard,
                      borderRadius: 20,
                      borderBottomRightRadius: mine ? 6 : 20,
                      borderBottomLeftRadius: mine ? 20 : 6,
                      paddingHorizontal: t.space[4],
                      paddingTop: t.space[2],
                      paddingBottom: 6,
                      borderWidth: mine ? 0 : 1,
                      borderColor: t.x.hairline,
                    }}
                  >
                    <AppText tone={mine ? 'onBrand' : 'primary'}>{item.content}</AppText>
                    <AppText variant="caption" style={{ alignSelf: 'flex-end', marginTop: 2, color: mine ? 'rgba(255,255,255,0.75)' : t.c.textMuted }}>
                      {item.pending ? 'Sending…' : clockTime(item.created_at)}
                    </AppText>
                  </View>
                </Pressable>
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
