import React from 'react';
import { FlatList, Text, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { Avatar, PressableScale, Skeleton } from './ui';
import { fetchStoryGroups, type StoryGroup } from '@/features/stories';
import { useAuth } from '@/providers/AuthProvider';
import { useRealtimeInvalidate } from '@/hooks/useRealtimeInvalidate';
import { fonts, textStyle, useTheme } from '@/theme';

export const STORIES_KEY = ['stories'] as const;

/** Story groups for the signed-in member, kept live by realtime inserts and deletes on updates. */
export function useStoryGroups() {
  const { user } = useAuth();
  const q = useQuery({ queryKey: [...STORIES_KEY, user?.id], queryFn: () => fetchStoryGroups(user!.id), enabled: !!user, staleTime: 30_000 });
  useRealtimeInvalidate(`stories:${user?.id}`, 'updates', undefined, STORIES_KEY, !!user);
  return q;
}

const SIZE = 64;

function Ring({ unseen, children, dashed }: { unseen: boolean; children: React.ReactNode; dashed?: boolean }) {
  const t = useTheme();
  if (unseen) {
    return (
      <LinearGradient colors={['#38BDF8', '#2563EB', '#5B4BDB']} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={{ width: SIZE + 6, height: SIZE + 6, borderRadius: (SIZE + 6) / 2, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ padding: 2.5, borderRadius: SIZE, backgroundColor: t.c.bgApp }}>{children}</View>
      </LinearGradient>
    );
  }
  return (
    <View
      style={{
        width: SIZE + 6,
        height: SIZE + 6,
        borderRadius: (SIZE + 6) / 2,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1.5,
        borderStyle: dashed ? 'dashed' : 'solid',
        borderColor: dashed ? t.c.borderStrong : t.c.border,
      }}
    >
      {children}
    </View>
  );
}

/**
 * Horizontal stories row: "Your story" first (add, or view yours), then people with new stories
 * (gradient ring), then stories you have seen (quiet ring).
 */
export function StoriesTray() {
  const t = useTheme();
  const { user, profile } = useAuth();
  const q = useStoryGroups();
  const groups = q.data ?? [];
  const mine = groups.find((g) => g.userId === user?.id);
  const others = groups.filter((g) => g.userId !== user?.id);

  const label = (text: string, strong?: boolean) => (
    <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={[textStyle('caption'), { width: SIZE + 10, textAlign: 'center', color: strong ? t.c.textPrimary : t.c.textSecondary, fontFamily: strong ? fonts.semibold : fonts.medium }]}>
      {text}
    </Text>
  );

  const open = (g: StoryGroup) => router.push({ pathname: '/stories/[userId]', params: { userId: g.userId } });

  const yourStory = (
    <View style={{ alignItems: 'center', gap: 6 }}>
      <PressableScale
        onPress={() => (mine ? open(mine) : router.push('/story-compose'))}
        accessibilityRole="button"
        accessibilityLabel={mine ? `Your story, ${mine.stories.length} posted` : 'Add to your story'}
        scaleTo={0.94}
      >
        <Ring unseen={false} dashed={!mine}>
          <Avatar uri={profile?.avatar_url} name={profile?.name} size={SIZE} />
        </Ring>
      </PressableScale>
      <PressableScale
        onPress={() => router.push('/story-compose')}
        accessibilityRole="button"
        accessibilityLabel="Create a story"
        hitSlop={8}
        bg={t.c.brand}
        pressedBg={t.c.brandHover}
        scaleTo={0.9}
        style={{ position: 'absolute', top: SIZE - 16, left: SIZE - 14, width: 24, height: 24, borderRadius: 12, borderWidth: 2.5, borderColor: t.c.bgApp, alignItems: 'center', justifyContent: 'center' }}
      >
        <Ionicons name="add" size={15} color="#fff" />
      </PressableScale>
      {label('Your story', true)}
    </View>
  );

  return (
    <FlatList
      horizontal
      data={q.isPending ? [] : others}
      keyExtractor={(g) => g.userId}
      showsHorizontalScrollIndicator={false}
      accessibilityLabel="Stories"
      style={{ marginHorizontal: -t.space[4] }}
      contentContainerStyle={{ paddingHorizontal: t.space[4], gap: t.space[3] }}
      ListHeaderComponent={<View style={{ marginRight: t.space[3] }}>{yourStory}</View>}
      renderItem={({ item }) => (
        <View style={{ alignItems: 'center', gap: 6 }}>
          <PressableScale
            onPress={() => open(item)}
            accessibilityRole="button"
            accessibilityLabel={`${item.author?.name ?? 'Member'}, ${item.stories.length} ${item.stories.length === 1 ? 'story' : 'stories'}${item.unseen ? ', new' : ''}`}
            scaleTo={0.94}
          >
            <Ring unseen={item.unseen}>
              <Avatar uri={item.author?.avatar_url} name={item.author?.name} size={SIZE} />
            </Ring>
          </PressableScale>
          {label((item.author?.name ?? 'Member').split(' ')[0], item.unseen)}
        </View>
      )}
      ListEmptyComponent={
        q.isPending ? (
          <View style={{ flexDirection: 'row', gap: t.space[3] }}>
            {[0, 1, 2, 3].map((i) => (
              <View key={i} style={{ alignItems: 'center', gap: 6 }}>
                <Skeleton width={SIZE + 6} height={SIZE + 6} radius={(SIZE + 6) / 2} />
                <Skeleton width={44} height={9} />
              </View>
            ))}
          </View>
        ) : undefined
      }
    />
  );
}
