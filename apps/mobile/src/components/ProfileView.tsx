import React from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { compactNumber } from '@sinc/shared';
import { AppText, Avatar, Button, EmptyState, ErrorState, LoadingState } from './ui';
import { PostCard } from './PostCard';
import { fetchFollowCounts, fetchProfile, fetchUserPosts } from '@/features/api';
import { getOrCreateDirectConversation } from '@/features/messaging';
import { useAuth } from '@/providers/AuthProvider';
import { useModeration } from '@/providers/ModerationProvider';
import { usePostMutations } from '@/hooks/usePostMutations';
import { friendlyError } from '@/lib/errors';
import { useTheme } from '@/theme';

export function ProfileView({ userId, header }: { userId: string; header?: React.ReactNode }) {
  const t = useTheme();
  const { user } = useAuth();
  const isMe = user?.id === userId;
  const moderation = useModeration();
  const { toggleLike, toggleSave } = usePostMutations();

  const profile = useQuery({ queryKey: ['profile', userId], queryFn: () => fetchProfile(userId) });
  const counts = useQuery({ queryKey: ['follow-counts', userId], queryFn: () => fetchFollowCounts(userId) });
  const posts = useQuery({ queryKey: ['posts', 'user', userId], queryFn: () => fetchUserPosts(userId, user!.id), enabled: !!user });

  const message = useMutation({
    mutationFn: () => getOrCreateDirectConversation(userId),
    onSuccess: (id) => router.push({ pathname: '/conversation/[id]', params: { id, name: profile.data?.name ?? 'Messages' } }),
  });

  if (profile.isPending) return <LoadingState />;
  if (profile.isError) return <ErrorState message={friendlyError(profile.error)} onRetry={() => profile.refetch()} />;
  const p = profile.data;
  if (!p) return <EmptyState icon="person-outline" title="Profile not found" body="This account may have been removed." />;

  const stat = (value: number, label: string) => (
    <View style={{ alignItems: 'center', minWidth: 72 }} accessible accessibilityLabel={`${value} ${label}`}>
      <AppText variant="title3">{compactNumber(value)}</AppText>
      <AppText variant="caption" tone="muted">{label}</AppText>
    </View>
  );

  return (
    <FlatList
      data={posts.data ?? []}
      keyExtractor={(x) => x.id}
      refreshControl={<RefreshControl refreshing={profile.isRefetching || posts.isRefetching} onRefresh={() => { profile.refetch(); posts.refetch(); counts.refetch(); }} tintColor={t.c.brandBright} />}
      contentContainerStyle={{ padding: t.space[4], gap: t.space[3] }}
      ListHeaderComponent={
        <View style={{ gap: t.space[4], marginBottom: t.space[2] }}>
          {header}
          <View style={{ alignItems: 'center', gap: t.space[3] }}>
            <Avatar uri={p.avatar_url} name={p.name} size={96} />
            <View style={{ alignItems: 'center', gap: 2 }}>
              <AppText variant="title2" accessibilityRole="header">{p.name}</AppText>
              <AppText tone="muted">@{p.username}</AppText>
              {p.role ? <AppText tone="secondary" style={{ marginTop: t.space[1] }}>{p.role}</AppText> : null}
            </View>
            {p.bio ? <AppText tone="secondary" style={{ textAlign: 'center' }}>{p.bio}</AppText> : null}
            <View style={{ flexDirection: 'row', gap: t.space[6], marginTop: t.space[1] }}>
              {stat(posts.data?.length ?? 0, 'Posts')}
              {stat(counts.data?.followers ?? 0, 'Followers')}
              {stat(counts.data?.following ?? 0, 'Following')}
            </View>
          </View>
          {isMe ? (
            <View style={{ flexDirection: 'row', gap: t.space[3] }}>
              <Button title="Edit profile" variant="secondary" icon="create-outline" style={{ flex: 1 }} onPress={() => router.push('/edit-profile')} />
              <Button title="Settings" variant="secondary" icon="settings-outline" style={{ flex: 1 }} onPress={() => router.push('/settings')} />
            </View>
          ) : (
            <View style={{ flexDirection: 'row', gap: t.space[2] }}>
              <Button title="Message" icon="paper-plane-outline" loading={message.isPending} onPress={() => message.mutate()} style={{ flex: 1 }} />
              <Button title="Report" variant="secondary" icon="flag-outline" onPress={() => moderation.report({ type: 'profile', id: userId, authorId: userId, authorName: p.name })} accessibilityLabel={`Report ${p.name ?? 'this member'}`} />
              <Button title="Block" variant="secondary" icon="ban-outline" onPress={() => moderation.block(userId, p.name)} accessibilityLabel={`Block ${p.name ?? 'this member'}`} />
            </View>
          )}
          {message.isError ? <AppText tone="danger" variant="footnote">{friendlyError(message.error)}</AppText> : null}
          {p.skills && p.skills.length ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.space[2] }}>
              {p.skills.slice(0, 12).map((s) => (
                <View key={s} style={{ paddingHorizontal: t.space[3], paddingVertical: 6, borderRadius: t.radius.full, backgroundColor: t.c.bgCard, borderWidth: 1, borderColor: t.c.border }}>
                  <AppText variant="caption" tone="secondary">{s}</AppText>
                </View>
              ))}
            </View>
          ) : null}
          <AppText variant="overline" tone="muted" style={{ marginTop: t.space[2] }}>Posts</AppText>
        </View>
      }
      renderItem={({ item }) => <PostCard post={item} onToggleLike={toggleLike} onToggleSave={toggleSave} />}
      ListEmptyComponent={posts.isPending ? <LoadingState /> : <EmptyState icon="document-text-outline" title={isMe ? 'You have not posted yet' : 'No posts yet'} />}
    />
  );
}
