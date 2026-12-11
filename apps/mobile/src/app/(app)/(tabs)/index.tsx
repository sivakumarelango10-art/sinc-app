import React, { useCallback, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useInfiniteQuery } from '@tanstack/react-query';
import { FEED_CATEGORIES } from '@sinc/shared';
import { ScreenHeader } from '@/components/ScreenHeader';
import { PostCard } from '@/components/PostCard';
import { StoriesTray } from '@/components/StoriesTray';
import { AppText, Avatar, Button, Chip, EmptyState, EnterItem, ErrorState, IconButton, LoadingState, PostSkeleton, PressableScale } from '@/components/ui';
import { fetchFeed, type FeedPost } from '@/features/api';
import { useAuth } from '@/providers/AuthProvider';
import { usePostMutations } from '@/hooks/usePostMutations';
import { useUnreadNotifications } from '@/hooks/useUnreadNotifications';
import { friendlyError } from '@/lib/errors';
import { contentFrame, useTheme } from '@/theme';

function greeting(d = new Date()) {
  const h = d.getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

/** "What's on your mind" entry point: opens the composer. */
function ComposePrompt() {
  const t = useTheme();
  const { profile } = useAuth();
  const first = profile?.name?.split(' ')[0];
  return (
    <PressableScale
      onPress={() => router.push('/compose')}
      accessibilityRole="button"
      accessibilityLabel="Write a post"
      bg={t.c.bgCard}
      pressedBg={t.c.bgCardHover}
      scaleTo={0.985}
      style={{ flexDirection: 'row', alignItems: 'center', gap: t.space[3], padding: t.space[3], paddingRight: t.space[4], borderRadius: t.radius.xl, borderWidth: 1, borderColor: t.x.hairline, ...(t.shadow('sm') as object) }}
    >
      <Avatar uri={profile?.avatar_url} name={profile?.name} size={40} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <AppText variant="footnote" tone="muted">
          {greeting()}
          {first ? `, ${first}` : ''}
        </AppText>
        <AppText variant="bodyStrong" tone="secondary" numberOfLines={1}>
          What are you working on?
        </AppText>
      </View>
      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: t.c.brand, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name="add" size={22} color={t.c.textOnBrand} />
      </View>
    </PressableScale>
  );
}

export default function HomeFeed() {
  const t = useTheme();
  const { user } = useAuth();
  const unread = useUnreadNotifications();
  const [category, setCategory] = useState('all');
  const { toggleLike, toggleSave } = usePostMutations();

  const feed = useInfiniteQuery({
    queryKey: ['posts', 'feed', category],
    queryFn: ({ pageParam }) => fetchFeed({ userId: user!.id, category, before: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => (last.length >= 20 ? last[last.length - 1].created_at : undefined),
    enabled: !!user,
  });
  const posts = feed.data?.pages.flat() ?? [];

  const renderItem = useCallback(
    ({ item, index }: { item: FeedPost; index: number }) => (
      <EnterItem index={index}>
        <PostCard post={item} onToggleLike={toggleLike} onToggleSave={toggleSave} />
      </EnterItem>
    ),
    [toggleLike, toggleSave],
  );

  const header = (
    <View style={{ gap: t.space[4], marginBottom: t.space[1] }}>
      <StoriesTray />
      <ComposePrompt />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -t.space[4] }}
        contentContainerStyle={{ paddingHorizontal: t.space[4], gap: t.space[2] }}
        accessibilityLabel="Filter the feed by topic"
      >
        {FEED_CATEGORIES.map((c) => (
          <Chip key={c.id} label={c.name} selected={c.id === category} onPress={() => setCategory(c.id)} />
        ))}
      </ScrollView>
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader
        title="Home"
        brand
        right={
          <>
            <IconButton icon="notifications-outline" label="Notifications" badge={unread} onPress={() => router.push('/notifications')} />
            <IconButton icon="create-outline" label="New post" variant="brand" onPress={() => router.push('/compose')} />
          </>
        }
      />
      {feed.isError ? (
        <ErrorState message={friendlyError(feed.error)} onRetry={() => feed.refetch()} />
      ) : (
        <FlatList
          data={feed.isPending ? [] : posts}
          keyExtractor={(p) => p.id}
          renderItem={renderItem}
          ListHeaderComponent={header}
          contentContainerStyle={{ ...contentFrame, padding: t.space[4], paddingTop: t.space[1], gap: t.space[3], flexGrow: 1 }}
          refreshControl={<RefreshControl refreshing={feed.isRefetching && !feed.isFetchingNextPage} onRefresh={() => void feed.refetch()} tintColor={t.c.brandBright} />}
          onEndReachedThreshold={0.4}
          onEndReached={() => feed.hasNextPage && !feed.isFetchingNextPage && feed.fetchNextPage()}
          ListFooterComponent={
            feed.isFetchingNextPage ? (
              <LoadingState label="Loading more" />
            ) : posts.length > 4 && !feed.hasNextPage ? (
              <AppText variant="footnote" tone="muted" style={{ textAlign: 'center', paddingVertical: t.space[6] }}>
                You're all caught up
              </AppText>
            ) : undefined
          }
          ListEmptyComponent={
            feed.isPending ? (
              <View style={{ gap: t.space[3] }} accessibilityRole="progressbar" accessibilityLabel="Loading feed">
                <PostSkeleton />
                <PostSkeleton />
                <PostSkeleton />
              </View>
            ) : (
              <EmptyState
                icon="newspaper-outline"
                title={category === 'all' ? 'Your feed is quiet' : 'Nothing in this topic yet'}
                body="Be the first to share something with the community."
                action={<Button title="Write a post" icon="create-outline" onPress={() => router.push('/compose')} />}
              />
            )
          }
          initialNumToRender={6}
          windowSize={7}
          removeClippedSubviews
        />
      )}
    </View>
  );
}
