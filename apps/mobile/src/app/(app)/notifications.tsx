import React, { useEffect } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { relativeTime } from '@sinc/shared';
import { AppText, Divider, EmptyState, ErrorState, LoadingState } from '@/components/ui';
import { fetchNotifications, markAllNotificationsRead } from '@/features/messaging';
import { useAuth } from '@/providers/AuthProvider';
import { useRealtimeInvalidate } from '@/hooks/useRealtimeInvalidate';
import { friendlyError } from '@/lib/errors';
import { useTheme } from '@/theme';

const iconFor = (type: string): keyof typeof Ionicons.glyphMap =>
  type.includes('like') ? 'heart' : type.includes('comment') ? 'chatbubble' : type.includes('follow') ? 'person-add' : type.includes('message') ? 'paper-plane' : 'notifications';

export default function Notifications() {
  const t = useTheme();
  const { user } = useAuth();
  const qc = useQueryClient();
  const key = ['notifications', user?.id];
  const q = useQuery({ queryKey: key, queryFn: () => fetchNotifications(user!.id), enabled: !!user });
  useRealtimeInvalidate(`notif:${user?.id}`, 'notifications', `recipient_id=eq.${user?.id}`, key, !!user);

  // Opening the list marks everything read (same behaviour as the website).
  useEffect(() => {
    if (q.data?.some((n) => !n.is_read)) markAllNotificationsRead(user!.id).then(() => qc.invalidateQueries({ queryKey: key })).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.data]);

  if (q.isPending) return <LoadingState />;
  if (q.isError) return <ErrorState message={friendlyError(q.error)} onRetry={() => q.refetch()} />;
  const brand = t.name === 'dark' ? t.c.brandBright : t.c.brand;
  return (
    <FlatList
      data={q.data}
      keyExtractor={(n) => n.id}
      ItemSeparatorComponent={() => <Divider inset={68} />}
      contentContainerStyle={{ flexGrow: 1 }}
      refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => { void q.refetch(); }} tintColor={t.c.brandBright} />}
      renderItem={({ item }) => (
        <View style={{ flexDirection: 'row', gap: t.space[3], padding: t.space[4], backgroundColor: item.is_read ? 'transparent' : t.c.brandSurface }} accessible accessibilityLabel={`${item.title}. ${item.message}. ${relativeTime(item.created_at)}`}>
          <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: t.c.bgCard, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name={iconFor(item.type)} size={18} color={brand} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="bodyStrong">{item.title}</AppText>
            <AppText variant="footnote" tone="secondary">{item.message}</AppText>
            <AppText variant="caption" tone="muted">{relativeTime(item.created_at)}</AppText>
          </View>
        </View>
      )}
      ListEmptyComponent={<EmptyState icon="notifications-outline" title="You're all caught up" body="Likes, comments, follows and messages will show up here." />}
    />
  );
}
