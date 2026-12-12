import React from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Button, EmptyState, EnterItem, ErrorState, PostSkeleton } from '@/components/ui';
import { PostCard } from '@/components/PostCard';
import { fetchSavedPosts } from '@/features/api';
import { useAuth } from '@/providers/AuthProvider';
import { usePostMutations } from '@/hooks/usePostMutations';
import { friendlyError } from '@/lib/errors';
import { contentFrame, useTheme } from '@/theme';

/** Posts you bookmarked. Only you can see this list. */
export default function SavedPosts() {
  const t = useTheme();
  const { user } = useAuth();
  const { toggleLike, toggleSave } = usePostMutations();
  const saved = useQuery({ queryKey: ['posts', 'saved', user?.id], queryFn: () => fetchSavedPosts(user!.id), enabled: !!user });

  return (
    <FlatList
      data={saved.data ?? []}
      keyExtractor={(x) => x.id}
      refreshControl={<RefreshControl refreshing={saved.isRefetching} onRefresh={() => void saved.refetch()} tintColor={t.c.brandBright} />}
      contentContainerStyle={{ ...contentFrame, padding: t.space[4], gap: t.space[3], paddingBottom: t.space[10] }}
      renderItem={({ item, index }) => (
        <EnterItem index={index}>
          <PostCard post={item} onToggleLike={toggleLike} onToggleSave={toggleSave} />
        </EnterItem>
      )}
      ListEmptyComponent={
        saved.isPending ? (
          <View style={{ gap: t.space[3] }}>
            <PostSkeleton />
            <PostSkeleton />
          </View>
        ) : saved.isError ? (
          <ErrorState message={friendlyError(saved.error)} onRetry={() => saved.refetch()} />
        ) : (
          <EmptyState
            icon="bookmark-outline"
            title="Nothing saved yet"
            body="Tap the bookmark on any post to keep it here. Only you can see your saved posts."
            action={<Button title="Browse the feed" variant="secondary" icon="home-outline" onPress={() => router.navigate('/')} />}
          />
        )
      }
    />
  );
}
