import React, { memo } from 'react';
import { Share, View } from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { categoryForDomainValue, compactNumber, relativeTime } from '@sinc/shared';
import { AppText, Avatar, Card, PressableScale, Tag, type IconName } from './ui';
import { fonts, useTheme } from '@/theme';
import { firstImage, type FeedPost } from '@/features/api';
import { useAuth } from '@/providers/AuthProvider';
import { useModeration } from '@/providers/ModerationProvider';
import { env } from '@/lib/env';

function Action({
  icon,
  label,
  count,
  active,
  onPress,
  color,
  pop,
}: {
  icon: IconName;
  label: string;
  count?: number;
  active?: boolean;
  onPress: () => void;
  color: string;
  pop?: boolean;
}) {
  const t = useTheme();
  const reduce = useReducedMotion();
  const s = useSharedValue(1);
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <PressableScale
      onPress={() => {
        if (pop && !reduce) s.value = withSequence(withTiming(1.3, { duration: 110 }), withSpring(1, { damping: 8, stiffness: 300 }));
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={count != null ? `${label}, ${count}` : label}
      accessibilityState={{ selected: !!active }}
      hitSlop={6}
      bg="rgba(0,0,0,0)"
      pressedBg={t.c.bgCardHover}
      scaleTo={0.94}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: t.touch.min, paddingHorizontal: t.space[3], borderRadius: t.radius.full }}
    >
      <Animated.View style={iconStyle}>
        <Ionicons name={icon} size={20} color={color} />
      </Animated.View>
      {count != null ? (
        <AppText variant="footnote" style={{ color, fontFamily: fonts.semibold, fontVariant: ['tabular-nums'] }}>
          {compactNumber(count)}
        </AppText>
      ) : null}
    </PressableScale>
  );
}

export const PostCard = memo(function PostCard({ post, onToggleLike, onToggleSave }: { post: FeedPost; onToggleLike: (p: FeedPost) => void; onToggleSave: (p: FeedPost) => void }) {
  const t = useTheme();
  const category = categoryForDomainValue(post.domain);
  const image = firstImage(post.image_url);
  const { user } = useAuth();
  const moderation = useModeration();
  const isMine = !!user && post.user_id === user.id;
  const openPost = () => router.push({ pathname: '/post/[id]', params: { id: post.id } });

  const share = () => {
    const link = env.webUrl ? `${env.webUrl}/post/${post.id}` : undefined;
    const excerpt = post.content.length > 140 ? `${post.content.slice(0, 137)}…` : post.content;
    Share.share({ message: link ? `${excerpt}\n\n${link}` : excerpt, url: link, title: `${post.author?.name ?? 'A SINC member'} on SINC` }).catch(() => {});
  };

  return (
    <Card style={{ paddingBottom: t.space[2], gap: t.space[3] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space[3] }}>
        <PressableScale
          onPress={() => post.author && router.push({ pathname: '/user/[id]', params: { id: post.author.id } })}
          accessibilityRole="link"
          accessibilityLabel={`${post.author?.name ?? 'Member'}, posted ${relativeTime(post.created_at)} ago. Open profile`}
          scaleTo={0.98}
          style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: t.space[3] }}
        >
          <Avatar uri={post.author?.avatar_url} name={post.author?.name} size={42} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <AppText variant="bodyStrong" numberOfLines={1}>
              {post.author?.name ?? 'SINC member'}
            </AppText>
            <AppText variant="footnote" tone="muted" numberOfLines={1}>
              {post.author?.role ? `${post.author.role} · ` : ''}
              {relativeTime(post.created_at)}
            </AppText>
          </View>
        </PressableScale>
        {category ? <Tag label={category.name} /> : null}
        {!isMine ? (
          <PressableScale
            onPress={() => moderation.openMenu({ type: 'post', id: post.id, authorId: post.user_id, authorName: post.author?.name })}
            accessibilityRole="button"
            accessibilityLabel="Post options"
            hitSlop={8}
            bg="rgba(0,0,0,0)"
            pressedBg={t.c.bgCardHover}
            style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginRight: -t.space[2] }}
          >
            <Ionicons name="ellipsis-horizontal" size={18} color={t.c.textMuted} />
          </PressableScale>
        ) : null}
      </View>

      <PressableScale onPress={openPost} scaleTo={0.99} accessibilityRole="button" accessibilityHint="Opens the post and its comments">
        <AppText variant="callout" style={{ fontFamily: fonts.regular, lineHeight: 24 }} numberOfLines={8}>
          {post.content}
        </AppText>
        {image ? (
          <Image
            source={{ uri: image }}
            style={{ marginTop: t.space[3], width: '100%', aspectRatio: 16 / 10, borderRadius: t.radius.lg, backgroundColor: t.c.bgSurfaceSecondary }}
            contentFit="cover"
            transition={200}
            accessibilityLabel="Post image"
          />
        ) : null}
      </PressableScale>

      <View style={{ flexDirection: 'row', alignItems: 'center', marginHorizontal: -t.space[3], borderTopWidth: 1, borderTopColor: t.x.hairline, paddingTop: t.space[1] }}>
        <Action
          icon={post.liked_by_me ? 'heart' : 'heart-outline'}
          label={post.liked_by_me ? 'Unlike' : 'Like'}
          count={post.like_count}
          active={post.liked_by_me}
          pop
          color={post.liked_by_me ? t.c.danger : t.c.textSecondary}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            onToggleLike(post);
          }}
        />
        <Action icon="chatbubble-outline" label="Comments" count={post.comment_count} color={t.c.textSecondary} onPress={openPost} />
        <Action icon="arrow-redo-outline" label="Share" color={t.c.textSecondary} onPress={share} />
        <View style={{ flex: 1 }} />
        <Action
          icon={post.saved_by_me ? 'bookmark' : 'bookmark-outline'}
          label={post.saved_by_me ? 'Remove from saved' : 'Save'}
          active={post.saved_by_me}
          pop
          color={post.saved_by_me ? t.x.accent : t.c.textSecondary}
          onPress={() => onToggleSave(post)}
        />
      </View>
    </Card>
  );
});
