import React, { memo } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { categoryForDomainValue, compactNumber, relativeTime } from '@sinc/shared';
import { AppText, Avatar, Card } from './ui';
import { textStyle, useTheme } from '@/theme';
import { firstImage, type FeedPost } from '@/features/api';
import { useAuth } from '@/providers/AuthProvider';
import { useModeration } from '@/providers/ModerationProvider';

function Action({ icon, label, count, active, onPress, color }: { icon: keyof typeof Ionicons.glyphMap; label: string; count?: number; active?: boolean; onPress: () => void; color: string }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={count != null ? `${label}, ${count}` : label}
      accessibilityState={{ selected: !!active }}
      hitSlop={8}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: t.touch.min, paddingHorizontal: t.space[2], borderRadius: t.radius.sm, backgroundColor: pressed ? t.c.bgCardHover : 'transparent' })}
    >
      <Ionicons name={icon} size={20} color={color} />
      {count != null ? <AppText variant="footnote" style={{ color, fontFamily: textStyle('bodyStrong').fontFamily }}>{compactNumber(count)}</AppText> : null}
    </Pressable>
  );
}

export const PostCard = memo(function PostCard({ post, onToggleLike, onToggleSave }: { post: FeedPost; onToggleLike: (p: FeedPost) => void; onToggleSave: (p: FeedPost) => void }) {
  const t = useTheme();
  const category = categoryForDomainValue(post.domain);
  const image = firstImage(post.image_url);
  const brand = t.name === 'dark' ? t.c.brandBright : t.c.brand;
  const { user } = useAuth();
  const moderation = useModeration();
  const isMine = !!user && post.user_id === user.id;

  return (
    <Card style={{ gap: t.space[3] }}>
      <Pressable
        onPress={() => post.author && router.push({ pathname: '/user/[id]', params: { id: post.author.id } })}
        accessibilityRole="link"
        accessibilityLabel={`${post.author?.name ?? 'Member'}, ${relativeTime(post.created_at)} ago`}
        style={{ flexDirection: 'row', alignItems: 'center', gap: t.space[3] }}
      >
        <Avatar uri={post.author?.avatar_url} name={post.author?.name} size={42} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <AppText variant="bodyStrong" numberOfLines={1}>{post.author?.name ?? 'SINC member'}</AppText>
          <AppText variant="footnote" tone="muted" numberOfLines={1}>
            {[post.author?.role, relativeTime(post.created_at)].filter(Boolean).join(' · ')}
          </AppText>
        </View>
        {category ? (
          <View style={{ paddingHorizontal: t.space[2], paddingVertical: 3, borderRadius: t.radius.full, backgroundColor: t.c.brandSurface }}>
            <AppText variant="caption" tone="brand">{category.name}</AppText>
          </View>
        ) : null}
        {!isMine ? (
          <Pressable
            onPress={() => moderation.openMenu({ type: 'post', id: post.id, authorId: post.user_id, authorName: post.author?.name })}
            accessibilityRole="button"
            accessibilityLabel="Post options"
            hitSlop={8}
            style={{ minWidth: t.touch.min, minHeight: t.touch.min, alignItems: 'center', justifyContent: 'center', marginRight: -t.space[2] }}
          >
            <Ionicons name="ellipsis-horizontal" size={20} color={t.c.textMuted} />
          </Pressable>
        ) : null}
      </Pressable>

      <Pressable onPress={() => router.push({ pathname: '/post/[id]', params: { id: post.id } })} accessibilityRole="button" accessibilityHint="Opens the post and its comments">
        <AppText variant="body" numberOfLines={8}>{post.content}</AppText>
        {image ? (
          <Image source={{ uri: image }} style={{ marginTop: t.space[3], width: '100%', aspectRatio: 16 / 10, borderRadius: t.radius.md, backgroundColor: t.c.bgSurfaceSecondary }} contentFit="cover" transition={200} accessibilityLabel="Post image" />
        ) : null}
      </Pressable>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: -t.space[2] }}>
        <Action
          icon={post.liked_by_me ? 'heart' : 'heart-outline'}
          label={post.liked_by_me ? 'Unlike' : 'Like'}
          count={post.like_count}
          active={post.liked_by_me}
          color={post.liked_by_me ? t.c.danger : t.c.textSecondary}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            onToggleLike(post);
          }}
        />
        <Action icon="chatbubble-outline" label="Comments" count={post.comment_count} color={t.c.textSecondary} onPress={() => router.push({ pathname: '/post/[id]', params: { id: post.id } })} />
        <Action icon={post.saved_by_me ? 'bookmark' : 'bookmark-outline'} label={post.saved_by_me ? 'Remove from saved' : 'Save'} active={post.saved_by_me} color={post.saved_by_me ? brand : t.c.textSecondary} onPress={() => onToggleSave(post)} />
      </View>
    </Card>
  );
});
