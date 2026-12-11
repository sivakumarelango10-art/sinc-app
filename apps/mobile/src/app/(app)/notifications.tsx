import React, { useEffect, useRef } from 'react';
import { RefreshControl, SectionList, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { relativeTime } from '@sinc/shared';
import { AppText, Avatar, Divider, EmptyState, ErrorState, PressableScale, RowSkeleton, type IconName } from '@/components/ui';
import { fetchNotifications, markAllNotificationsRead, type NotificationItem } from '@/features/messaging';
import { useAuth } from '@/providers/AuthProvider';
import { useRealtimeInvalidate } from '@/hooks/useRealtimeInvalidate';
import { friendlyError } from '@/lib/errors';
import { contentFrame, useTheme, type Theme } from '@/theme';

function look(type: string, t: Theme): { icon: IconName; bg: string; fg: string } {
  const tones = t.x.avatarTones;
  if (type.includes('like')) return { icon: 'heart', bg: tones[4].bg, fg: tones[4].fg };
  if (type.includes('comment')) return { icon: 'chatbubble', bg: tones[0].bg, fg: tones[0].fg };
  if (type.includes('follow')) return { icon: 'person-add', bg: tones[2].bg, fg: tones[2].fg };
  if (type.includes('message')) return { icon: 'paper-plane', bg: tones[1].bg, fg: tones[1].fg };
  return { icon: 'notifications', bg: tones[3].bg, fg: tones[3].fg };
}

/** Where a notification leads. Only routes that exist in the app; anything else stays put. */
function destination(n: NotificationItem): (() => void) | undefined {
  const entity = n.entity_type?.toLowerCase() ?? '';
  if (n.entity_id && (entity.includes('post') || entity.includes('comment'))) return () => router.push({ pathname: '/post/[id]', params: { id: n.entity_id! } });
  if (n.entity_id && entity.includes('conversation')) return () => router.push({ pathname: '/conversation/[id]', params: { id: n.entity_id! } });
  if (n.actor_id && (n.type.includes('follow') || entity.includes('profile') || entity.includes('user'))) return () => router.push({ pathname: '/user/[id]', params: { id: n.actor_id } });
  return undefined;
}

export default function Notifications() {
  const t = useTheme();
  const { user } = useAuth();
  const qc = useQueryClient();
  const key = ['notifications', user?.id];
  const q = useQuery({ queryKey: key, queryFn: () => fetchNotifications(user!.id), enabled: !!user });
  useRealtimeInvalidate(`notif:${user?.id}`, 'notifications', `recipient_id=eq.${user?.id}`, key, !!user);

  // Remember which items were unread when the screen opened, so they stay highlighted as "New"
  // after the list is marked read in the background (same behaviour as the website).
  const unreadAtOpen = useRef<Set<string> | null>(null);
  if (q.data && !unreadAtOpen.current) unreadAtOpen.current = new Set(q.data.filter((n) => !n.is_read).map((n) => n.id));
  useEffect(() => {
    if (q.data?.some((n) => !n.is_read))
      markAllNotificationsRead(user!.id)
        .then(() => {
          qc.invalidateQueries({ queryKey: key });
          qc.invalidateQueries({ queryKey: ['notifications', 'unread'] });
        })
        .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.data]);

  if (q.isPending) return <RowSkeleton />;
  if (q.isError) return <ErrorState message={friendlyError(q.error)} onRetry={() => q.refetch()} />;

  const fresh = unreadAtOpen.current ?? new Set<string>();
  const sections = [
    { title: 'New', data: q.data.filter((n) => fresh.has(n.id)) },
    { title: 'Earlier', data: q.data.filter((n) => !fresh.has(n.id)) },
  ].filter((s) => s.data.length);

  return (
    <SectionList
      sections={sections}
      keyExtractor={(n) => n.id}
      stickySectionHeadersEnabled={false}
      ItemSeparatorComponent={() => <Divider inset={72} />}
      contentContainerStyle={{ ...contentFrame, flexGrow: 1, paddingBottom: t.space[8] }}
      refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} tintColor={t.c.brandBright} />}
      renderSectionHeader={({ section }) => (
        <AppText variant="overline" tone="muted" style={{ paddingHorizontal: t.space[4], paddingTop: t.space[5], paddingBottom: t.space[2] }}>
          {section.title}
        </AppText>
      )}
      renderItem={({ item }) => {
        const l = look(item.type, t);
        const go = destination(item);
        const isNew = fresh.has(item.id);
        const body = (
          <>
            {/* Who acted, with a small badge for what they did. */}
            <View style={{ width: 44, height: 44 }}>
              {item.actor ? (
                <Avatar uri={item.actor.avatar_url} name={item.actor.name} size={44} />
              ) : (
                <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: l.bg, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={l.icon} size={18} color={l.fg} />
                </View>
              )}
              {item.actor ? (
                <View style={{ position: 'absolute', right: -3, bottom: -3, width: 22, height: 22, borderRadius: 11, backgroundColor: l.bg, borderWidth: 2, borderColor: isNew ? t.c.brandSurface : t.c.bgApp, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={l.icon} size={11} color={l.fg} />
                </View>
              ) : null}
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              {item.actor ? (
                <AppText>
                  <AppText variant="bodyStrong">{item.actor.name}</AppText> {item.message}
                </AppText>
              ) : (
                <>
                  <AppText variant="bodyStrong">{item.title}</AppText>
                  {item.message ? (
                    <AppText variant="footnote" tone="secondary" numberOfLines={3}>
                      {item.message}
                    </AppText>
                  ) : null}
                </>
              )}
              <AppText variant="caption" tone="muted">
                {relativeTime(item.created_at)}
              </AppText>
            </View>
            {isNew ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: t.c.brand, marginTop: 6 }} accessibilityLabel="New" /> : null}
            {go ? <Ionicons name="chevron-forward" size={16} color={t.c.textMuted} style={{ marginTop: 10 }} /> : null}
          </>
        );
        const row = { flexDirection: 'row' as const, gap: t.space[3], paddingHorizontal: t.space[4], paddingVertical: t.space[3] };
        const label = `${isNew ? 'New. ' : ''}${item.actor ? `${item.actor.name} ${item.message}` : `${item.title}. ${item.message}`}. ${relativeTime(item.created_at)}`;
        return go ? (
          <PressableScale onPress={go} accessibilityRole="button" accessibilityLabel={label} bg={isNew ? t.c.brandSurface : t.c.bgApp} pressedBg={t.c.bgCardHover} scaleTo={1} style={row}>
            {body}
          </PressableScale>
        ) : (
          <View accessible accessibilityLabel={label} style={[row, { backgroundColor: isNew ? t.c.brandSurface : 'transparent' }]}>
            {body}
          </View>
        );
      }}
      ListEmptyComponent={<EmptyState icon="notifications-outline" title="You're all caught up" body="Likes, comments, follows and messages will show up here." />}
    />
  );
}
