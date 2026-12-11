import React, { useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { brandMark } from '@/brand';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery } from '@tanstack/react-query';
import { compactNumber } from '@sinc/shared';
import { AppText, Avatar, Button, EmptyState, EnterItem, ErrorState, IconButton, PostSkeleton, PressableScale, SegmentedControl, Skeleton } from './ui';
import { PostCard } from './PostCard';
import { fetchFollowCounts, fetchProfile, fetchSavedPosts, fetchUserPosts } from '@/features/api';
import { getOrCreateDirectConversation } from '@/features/messaging';
import { useAuth } from '@/providers/AuthProvider';
import { useModeration } from '@/providers/ModerationProvider';
import { usePostMutations } from '@/hooks/usePostMutations';
import { friendlyError } from '@/lib/errors';
import { contentFrame, fonts, useTheme } from '@/theme';

type Profile = NonNullable<Awaited<ReturnType<typeof fetchProfile>>>;

/** Real fields only: each step is something the member can fill in from Edit profile. */
export function profileStrength(p: Profile) {
  const steps = [
    { key: 'name', label: 'Add your name', done: !!p.name?.trim() },
    { key: 'headline', label: 'Write a headline', done: !!p.role?.trim() && p.role !== 'Member' },
    { key: 'bio', label: 'Add a short bio', done: !!p.bio?.trim() },
    { key: 'photo', label: 'Add a profile photo (on the web)', done: !!p.avatar_url },
  ];
  const done = steps.filter((s) => s.done).length;
  return { steps, done, total: steps.length, pct: Math.round((done / steps.length) * 100) };
}

function StrengthCard({ p }: { p: Profile }) {
  const t = useTheme();
  const s = profileStrength(p);
  if (s.done === s.total) return null;
  const next = s.steps.filter((x) => !x.done);
  return (
    <PressableScale
      onPress={() => router.push('/edit-profile')}
      accessibilityRole="button"
      accessibilityLabel={`Profile ${s.pct} percent complete. Next: ${next[0].label}`}
      bg={t.c.bgCard}
      pressedBg={t.c.bgCardHover}
      scaleTo={0.985}
      style={{ padding: t.space[4], borderRadius: t.radius.xl, borderWidth: 1, borderColor: t.x.hairline, gap: t.space[3] }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space[2] }}>
          <Ionicons name="sparkles" size={16} color={t.x.accent} />
          <AppText variant="bodyStrong">Profile strength</AppText>
        </View>
        <AppText variant="bodyStrong" tone="brand" style={{ fontVariant: ['tabular-nums'] }}>
          {s.pct}%
        </AppText>
      </View>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: t.c.bgSurfaceSecondary, overflow: 'hidden' }}>
        <View style={{ width: `${s.pct}%`, height: '100%', borderRadius: 3, backgroundColor: t.c.brand }} />
      </View>
      <View style={{ gap: 6 }}>
        {next.slice(0, 2).map((x) => (
          <View key={x.key} style={{ flexDirection: 'row', alignItems: 'center', gap: t.space[2] }}>
            <Ionicons name="ellipse-outline" size={14} color={t.c.textMuted} />
            <AppText variant="footnote" tone="secondary">
              {x.label}
            </AppText>
          </View>
        ))}
      </View>
    </PressableScale>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', paddingVertical: t.space[3] }} accessible accessibilityLabel={`${value} ${label}`}>
      <AppText variant="title2" style={{ fontVariant: ['tabular-nums'] }}>
        {compactNumber(value)}
      </AppText>
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
    </View>
  );
}

function HeaderSkeleton() {
  const t = useTheme();
  return (
    <View style={{ gap: t.space[4] }}>
      <Skeleton height={140} radius={0} />
      <View style={{ paddingHorizontal: t.space[4], gap: t.space[3] }}>
        <Skeleton width={96} height={96} radius={48} style={{ marginTop: -60 }} />
        <Skeleton width="50%" height={20} />
        <Skeleton width="30%" height={14} />
        <Skeleton height={64} radius={16} />
      </View>
    </View>
  );
}

export function ProfileView({ userId, coverActions, topInset = 0 }: { userId: string; coverActions?: React.ReactNode; topInset?: number }) {
  const t = useTheme();
  const { user } = useAuth();
  const isMe = user?.id === userId;
  const moderation = useModeration();
  const { toggleLike, toggleSave } = usePostMutations();
  const [tab, setTab] = useState<'posts' | 'saved'>('posts');

  const profile = useQuery({ queryKey: ['profile', userId], queryFn: () => fetchProfile(userId) });
  const counts = useQuery({ queryKey: ['follow-counts', userId], queryFn: () => fetchFollowCounts(userId) });
  const posts = useQuery({ queryKey: ['posts', 'user', userId], queryFn: () => fetchUserPosts(userId, user!.id), enabled: !!user });
  const saved = useQuery({ queryKey: ['posts', 'saved', userId], queryFn: () => fetchSavedPosts(userId), enabled: isMe && tab === 'saved' });

  const message = useMutation({
    mutationFn: () => getOrCreateDirectConversation(userId),
    onSuccess: (id) => router.push({ pathname: '/conversation/[id]', params: { id, name: profile.data?.name ?? 'Messages' } }),
  });

  if (profile.isPending) return <HeaderSkeleton />;
  if (profile.isError) return <ErrorState message={friendlyError(profile.error)} onRetry={() => profile.refetch()} />;
  const p = profile.data;
  if (!p) return <EmptyState icon="person-outline" title="Profile not found" body="This account may have been removed." />;

  const list = tab === 'saved' ? saved : posts;
  const data = list.data ?? [];

  const header = (
    <View style={{ marginBottom: t.space[3] }}>
      <LinearGradient colors={t.x.heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 150 + topInset, justifyContent: 'flex-end', overflow: 'hidden' }}>
        {/* Official emblem as a faint watermark: square box, contentFit contain, so it is never stretched. */}
        <Image source={brandMark} contentFit="contain" accessible={false} pointerEvents="none" style={{ position: 'absolute', right: -36, bottom: -44, width: 190, height: 190, opacity: 0.16 }} />
        {coverActions ? <View style={{ position: 'absolute', top: topInset + t.space[3], right: t.space[4], flexDirection: 'row', gap: t.space[2] }}>{coverActions}</View> : null}
      </LinearGradient>

      <View style={{ ...contentFrame, paddingHorizontal: t.space[4], gap: t.space[4] }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: -48 }}>
          <Avatar uri={p.avatar_url} name={p.name} size={96} ring />
          <View style={{ flexDirection: 'row', gap: t.space[2], paddingBottom: t.space[1] }}>
            {isMe ? (
              <Button title="Edit profile" size="sm" variant="secondary" icon="create-outline" onPress={() => router.push('/edit-profile')} />
            ) : (
              <>
                <IconButton icon="flag-outline" label={`Report ${p.name ?? 'this member'}`} onPress={() => moderation.report({ type: 'profile', id: userId, authorId: userId, authorName: p.name })} size={36} />
                <IconButton icon="ban-outline" label={`Block ${p.name ?? 'this member'}`} onPress={() => moderation.block(userId, p.name)} size={36} />
              </>
            )}
          </View>
        </View>

        <View style={{ gap: 2 }}>
          <AppText variant="title1" accessibilityRole="header">
            {p.name}
          </AppText>
          <AppText tone="muted">@{p.username}</AppText>
          {p.role ? (
            <AppText variant="callout" tone="secondary" style={{ marginTop: t.space[2], fontFamily: fonts.medium }}>
              {p.role}
            </AppText>
          ) : null}
          {p.bio ? (
            <AppText tone="secondary" style={{ marginTop: t.space[2] }}>
              {p.bio}
            </AppText>
          ) : null}
        </View>

        {!isMe ? (
          <Button title="Message" icon="chatbubble-ellipses-outline" loading={message.isPending} onPress={() => message.mutate()} />
        ) : null}
        {message.isError ? (
          <AppText tone="danger" variant="footnote">
            {friendlyError(message.error)}
          </AppText>
        ) : null}

        <View style={{ flexDirection: 'row', borderRadius: t.radius.xl, backgroundColor: t.c.bgCard, borderWidth: 1, borderColor: t.x.hairline }}>
          <Stat value={posts.data?.length ?? 0} label="Posts" />
          <View style={{ width: 1, marginVertical: t.space[3], backgroundColor: t.x.hairline }} />
          <Stat value={counts.data?.followers ?? 0} label="Followers" />
          <View style={{ width: 1, marginVertical: t.space[3], backgroundColor: t.x.hairline }} />
          <Stat value={counts.data?.following ?? 0} label="Following" />
        </View>

        {isMe ? <StrengthCard p={p} /> : null}

        {p.skills && p.skills.length ? (
          <View style={{ gap: t.space[2] }}>
            <AppText variant="overline" tone="muted">
              Skills
            </AppText>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.space[2] }}>
              {p.skills.slice(0, 12).map((s) => (
                <View key={s} style={{ paddingHorizontal: t.space[3], paddingVertical: 6, borderRadius: t.radius.full, backgroundColor: t.c.bgSurfaceSecondary }}>
                  <AppText variant="caption" tone="secondary">
                    {s}
                  </AppText>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {isMe ? (
          <SegmentedControl
            accessibilityLabel="Show your posts or your saved posts"
            value={tab}
            onChange={setTab}
            options={[
              { value: 'posts', label: 'Posts' },
              { value: 'saved', label: 'Saved' },
            ]}
          />
        ) : (
          <AppText variant="overline" tone="muted">
            Posts
          </AppText>
        )}
      </View>
    </View>
  );

  return (
    <FlatList
      data={data}
      keyExtractor={(x) => x.id}
      refreshControl={
        <RefreshControl
          refreshing={profile.isRefetching || list.isRefetching}
          onRefresh={() => {
            profile.refetch();
            list.refetch();
            counts.refetch();
          }}
          tintColor={t.c.brandBright}
        />
      }
      contentContainerStyle={{ paddingBottom: t.space[8] }}
      ListHeaderComponent={header}
      renderItem={({ item, index }) => (
        <View style={{ ...contentFrame, paddingHorizontal: t.space[4], paddingBottom: t.space[3] }}>
          <EnterItem index={index}>
            <PostCard post={item} onToggleLike={toggleLike} onToggleSave={toggleSave} />
          </EnterItem>
        </View>
      )}
      ListEmptyComponent={
        list.isPending ? (
          <View style={{ paddingHorizontal: t.space[4], gap: t.space[3] }}>
            <PostSkeleton />
          </View>
        ) : list.isError ? (
          <ErrorState message={friendlyError(list.error)} onRetry={() => list.refetch()} />
        ) : tab === 'saved' ? (
          <EmptyState icon="bookmark-outline" title="Nothing saved yet" body="Tap the bookmark on any post to keep it here. Only you can see your saved posts." />
        ) : (
          <EmptyState
            icon="document-text-outline"
            title={isMe ? 'You have not posted yet' : 'No posts yet'}
            body={isMe ? 'Share what you are working on. It shows up here and in the feed.' : undefined}
            action={isMe ? <Button title="Write your first post" icon="create-outline" onPress={() => router.push('/compose')} /> : undefined}
          />
        )
      }
    />
  );
}

