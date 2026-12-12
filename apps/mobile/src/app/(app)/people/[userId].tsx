import React from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { AppText, Avatar, EmptyState, ErrorState, PressableScale, RowSkeleton, SegmentedControl } from '@/components/ui';
import { fetchFollowList } from '@/features/api';
import { useAuth } from '@/providers/AuthProvider';
import { friendlyError } from '@/lib/errors';
import { contentFrame, useTheme } from '@/theme';

type Kind = 'followers' | 'following';

/** Followers / following of a member. Each row opens that member's profile. */
export default function People() {
  const t = useTheme();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ userId: string; kind?: Kind; name?: string }>();
  const kind: Kind = params.kind === 'following' ? 'following' : 'followers';
  const isMe = user?.id === params.userId;
  const list = useQuery({ queryKey: ['people', params.userId, kind], queryFn: () => fetchFollowList(params.userId, kind) });

  const switchTo = (k: Kind) => router.setParams({ kind: k });

  return (
    <>
      <Stack.Screen options={{ title: isMe ? 'Your network' : params.name ?? 'People' }} />
      <FlatList
        data={list.data ?? []}
        keyExtractor={(x) => x.id}
        refreshControl={<RefreshControl refreshing={list.isRefetching} onRefresh={() => void list.refetch()} tintColor={t.c.brandBright} />}
        contentContainerStyle={{ ...contentFrame, padding: t.space[4], gap: t.space[2], paddingBottom: t.space[10] }}
        ListHeaderComponent={
          <View style={{ marginBottom: t.space[3] }}>
            <SegmentedControl
              accessibilityLabel="Show followers or following"
              value={kind}
              onChange={switchTo}
              options={[
                { value: 'followers', label: 'Followers' },
                { value: 'following', label: 'Following' },
              ]}
            />
          </View>
        }
        renderItem={({ item }) => (
          <PressableScale
            onPress={() => (item.id === user?.id ? router.push('/profile') : router.push({ pathname: '/user/[id]', params: { id: item.id } }))}
            accessibilityRole="button"
            accessibilityLabel={`${item.name}, @${item.username}. Open profile`}
            bg={t.c.bgCard}
            pressedBg={t.c.bgCardHover}
            scaleTo={0.985}
            style={{ flexDirection: 'row', alignItems: 'center', gap: t.space[3], padding: t.space[3], borderRadius: t.radius.lg, borderWidth: 1, borderColor: t.x.hairline }}
          >
            <Avatar uri={item.avatar_url} name={item.name} size={44} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <AppText variant="bodyStrong" numberOfLines={1}>
                {item.name}
              </AppText>
              <AppText variant="footnote" tone="muted" numberOfLines={1}>
                @{item.username}
                {item.role && item.role !== 'Member' ? ` · ${item.role}` : ''}
              </AppText>
            </View>
            <Ionicons name="chevron-forward" size={18} color={t.c.textMuted} />
          </PressableScale>
        )}
        ListEmptyComponent={
          list.isPending ? (
            <RowSkeleton count={6} />
          ) : list.isError ? (
            <ErrorState message={friendlyError(list.error)} onRetry={() => list.refetch()} />
          ) : (
            <EmptyState
              icon="people-outline"
              title={kind === 'followers' ? 'No followers to show' : 'Not following anyone yet'}
              body={
                isMe
                  ? kind === 'followers'
                    ? 'When people follow you, they show up here.'
                    : 'People you follow show up here.'
                  : 'Nothing to show. If this profile is private, only its approved followers can see this list.'
              }
            />
          )
        }
      />
    </>
  );
}
