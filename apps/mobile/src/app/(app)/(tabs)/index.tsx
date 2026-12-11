import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useInfiniteQuery } from '@tanstack/react-query';
import { FEED_CATEGORIES } from '@sinc/shared';
import { ScreenHeader } from '@/components/ScreenHeader';
import { PostCard } from '@/components/PostCard';
import { Button, Chip, EmptyState, ErrorState, LoadingState } from '@/components/ui';
import { fetchFeed, type FeedPost } from '@/features/api';
import { useAuth } from '@/providers/AuthProvider';
import { usePostMutations } from '@/hooks/usePostMutations';
import { friendlyError } from '@/lib/errors';
import { useTheme } from '@/theme';

export default function HomeFeed() {
  const t = useTheme();
  const { user } = useAuth();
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

  const renderItem = useCallback(({ item }: { item: FeedPost }) => <PostCard post={item} onToggleLike={toggleLike} onToggleSave={toggleSave} />, [toggleLike, toggleSave]);

  const iconButton = (name: keyof typeof Ionicons.glyphMap, label: string, onPress: () => void) => (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={6} style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? t.c.bgCardHover : t.c.bgCard, borderWidth: 1, borderColor: t.c.borderSubtle })}>
      <Ionicons name={name} size={20} color={t.c.textPrimary} />
    </Pressable>
  );

  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader
        title="Home"
        right={
          <View style={{ flexDirection: 'row', gap: t.space[2] }}>
            {iconButton('notifications-outline', 'Notifications', () => router.push('/notifications'))}
            {iconButton('create-outline', 'New post', () => router.push('/compose'))}
          </View>
        }
      />
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: t.space[4], paddingBottom: t.space[3], gap: t.space[2] }}>
          {FEED_CATEGORIES.map((c) => (
            <Chip key={c.id} label={c.name} selected={c.id === category} onPress={() => setCategory(c.id)} />
          ))}
        </ScrollView>
      </View>
      {feed.isPending ? (
        <LoadingState label="Loading feed" />
      ) : feed.isError ? (
        <ErrorState message={friendlyError(feed.error)} onRetry={() => feed.refetch()} />
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(p) => p.id}
          renderItem={renderItem}
          contentContainerStyle={{ padding: t.space[4], paddingTop: 0, gap: t.space[3], flexGrow: 1 }}
          refreshControl={<RefreshControl refreshing={feed.isRefetching && !feed.isFetchingNextPage} onRefresh={() => { void feed.refetch(); }} tintColor={t.c.brandBright} />}
          onEndReachedThreshold={0.4}
          onEndReached={() => feed.hasNextPage && !feed.isFetchingNextPage && feed.fetchNextPage()}
          ListFooterComponent={feed.isFetchingNextPage ? <LoadingState label="Loading more" /> : undefined}
          ListEmptyComponent={
            <EmptyState
              icon="newspaper-outline"
              title={category === 'all' ? 'Your feed is quiet' : 'Nothing in this category yet'}
              body="Be the first to share something with the community."
              action={<Button title="Write a post" icon="create-outline" onPress={() => router.push('/compose')} />}
            />
          }
          initialNumToRender={6}
          windowSize={7}
          removeClippedSubviews
        />
      )}
    </View>
  );
}
