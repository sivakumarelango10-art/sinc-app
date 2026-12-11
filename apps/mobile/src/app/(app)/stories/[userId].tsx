import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { type SharedValue, Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { GestureDetector, useCompetingGestures, useLongPressGesture, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import { useQueryClient } from '@tanstack/react-query';
import { STORY_IMAGE_DURATION_MS, relativeTime, storyCategoryLabel, storyTimeLeft } from '@sinc/shared';
import { Avatar } from '@/components/ui';
import { STORIES_KEY, useStoryGroups } from '@/components/StoriesTray';
import { deleteStory, fetchStoryViewers, markStorySeen, signStoryMedia, type Story, type StoryViewer } from '@/features/stories';
import { useAuth } from '@/providers/AuthProvider';
import { useModeration } from '@/providers/ModerationProvider';
import { fonts } from '@/theme';

function ProgressBar({ state, progress }: { state: 'done' | 'active' | 'todo'; progress: SharedValue<number> }) {
  const fill = useAnimatedStyle(() => ({ width: `${(state === 'done' ? 1 : state === 'todo' ? 0 : progress.value) * 100}%` }));
  return (
    <View style={styles.track}>
      <Animated.View style={[styles.fill, fill]} />
    </View>
  );
}

/** Video story: drives the shared progress value from playback, reports readiness and the end. */
function StoryVideo({ uri, paused, muted, progress, onReady, onEnd, onError }: { uri: string; paused: boolean; muted: boolean; progress: SharedValue<number>; onReady: () => void; onEnd: () => void; onError: () => void }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = false;
    p.muted = muted;
    p.timeUpdateEventInterval = 0.1;
  });
  useEffect(() => {
    const subs = [
      player.addListener('timeUpdate', ({ currentTime }) => {
        if (player.duration > 0) progress.value = Math.min(1, currentTime / player.duration);
      }),
      player.addListener('playToEnd', onEnd),
      player.addListener('statusChange', ({ status }) => {
        if (status === 'readyToPlay') onReady();
        if (status === 'error') onError();
      }),
    ];
    return () => subs.forEach((s) => s.remove());
  }, [player, progress, onEnd, onReady, onError]);
  useEffect(() => {
    player.muted = muted;
  }, [player, muted]);
  useEffect(() => {
    if (paused) player.pause();
    else player.play();
  }, [player, paused]);
  return <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="contain" nativeControls={false} />;
}

/**
 * Full-screen story viewer. Tap right / left to move, hold to pause, swipe down to close,
 * swipe sideways to jump between people. Views are recorded once per story; authors see viewers.
 */
export default function StoryViewerScreen() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const { user } = useAuth();
  const moderation = useModeration();
  const qc = useQueryClient();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const groupsQuery = useStoryGroups();
  // Freeze the order for this viewing session so realtime refreshes don't reshuffle under the finger.
  const [groups, setGroups] = useState(groupsQuery.data ?? []);
  useEffect(() => {
    if (!groups.length && groupsQuery.data?.length) setGroups(groupsQuery.data);
  }, [groupsQuery.data, groups.length]);

  const [gi, setGi] = useState(-1);
  const [si, setSi] = useState(0);
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const [urls, setUrls] = useState<Record<string, string> | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [held, setHeld] = useState(false);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [viewers, setViewers] = useState<StoryViewer[] | null>(null);
  const [viewersOpen, setViewersOpen] = useState(false);
  const progress = useSharedValue(0);
  const dragY = useSharedValue(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startedAt = useRef(0);
  const elapsed = useRef(0);

  useEffect(() => {
    if (gi === -1 && groups.length) setGi(Math.max(0, groups.findIndex((g) => g.userId === userId)));
  }, [groups, gi, userId]);
  useEffect(() => {
    if (groups.length) signStoryMedia(groups.flatMap((g) => g.stories.map((s) => s.media_url))).then(setUrls);
  }, [groups]);

  const group = gi >= 0 ? groups[gi] : undefined;
  const stories: Story[] = useMemo(() => (group?.stories ?? []).filter((s) => !removed.has(s.id)), [group, removed]);
  const story = stories[si];
  const isOwn = !!story && story.user_id === user?.id;
  const name = group?.author?.name ?? 'Member';
  const src = story?.media_url ? urls?.[story.media_url] : undefined;
  const isPaused = held || paused || viewersOpen || !ready;

  const close = useCallback(() => {
    qc.invalidateQueries({ queryKey: STORIES_KEY });
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, [qc]);

  const next = useCallback(() => {
    if (si < stories.length - 1) return setSi((i) => i + 1);
    if (gi < groups.length - 1) {
      setGi((g) => g + 1);
      return setSi(0);
    }
    close();
  }, [si, stories.length, gi, groups.length, close]);
  const prev = useCallback(() => {
    if (si > 0) return setSi((i) => i - 1);
    if (gi > 0) {
      setGi((g) => g - 1);
      setSi(0);
    }
  }, [si, gi]);
  const jumpGroup = useCallback(
    (dir: 1 | -1) => {
      const target = gi + dir;
      if (target < 0) return;
      if (target >= groups.length) return close();
      setGi(target);
      setSi(0);
    },
    [gi, groups.length, close],
  );

  // New story: reset progress, mark seen, decide readiness for text stories.
  useEffect(() => {
    if (!story) return;
    cancelAnimation(progress);
    progress.value = 0;
    elapsed.current = 0;
    setFailed(false);
    setReady(!story.media_url);
    setViewers(null);
    if (!isOwn && user) markStorySeen(story.id, user.id).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story?.id]);

  // Image / text timing. Videos are driven by playback instead.
  useEffect(() => {
    if (!story || story.media_type === 'video' || isPaused) return;
    const remaining = Math.max(0, STORY_IMAGE_DURATION_MS - elapsed.current);
    startedAt.current = Date.now();
    progress.value = withTiming(1, { duration: remaining, easing: Easing.linear });
    timer.current = setTimeout(next, remaining);
    return () => {
      if (timer.current) clearTimeout(timer.current);
      cancelAnimation(progress);
      elapsed.current += Date.now() - startedAt.current;
    };
  }, [story, isPaused, next, progress]);

  // Gestures (run on the JS thread: they only change React state).
  const tap = useTapGesture({
    runOnJS: true,
    onDeactivate: (e) => {
      if (e.canceled) return;
      const x = (e as unknown as { x: number }).x;
      if (x < 110) prev();
      else next();
    },
  });
  const hold = useLongPressGesture({
    runOnJS: true,
    minDuration: 200,
    onActivate: () => setHeld(true),
    onFinalize: () => setHeld(false),
  });
  const pan = usePanGesture({
    runOnJS: true,
    activeOffsetY: [-12, 12],
    activeOffsetX: [-24, 24],
    onUpdate: (e) => {
      const ty = (e as unknown as { translationY: number }).translationY;
      dragY.value = Math.max(0, ty);
    },
    onDeactivate: (e) => {
      const { translationX, translationY } = e as unknown as { translationX: number; translationY: number };
      if (translationY > 120) close();
      else if (Math.abs(translationX) > 80 && Math.abs(translationX) > Math.abs(translationY)) jumpGroup(translationX < 0 ? 1 : -1);
      dragY.value = withSpring(0);
    },
  });
  const gesture = useCompetingGestures(pan, hold, tap);
  const dragStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: dragY.value }, { scale: 1 - Math.min(0.12, dragY.value / (height * 3)) }],
    borderRadius: dragY.value > 0 ? 24 : 0,
  }));

  useEffect(() => {
    if (viewersOpen && story && isOwn) fetchStoryViewers(story.id).then(setViewers).catch(() => setViewers([]));
  }, [viewersOpen, story, isOwn]);

  const confirmDelete = () => {
    if (!story || !user) return;
    setPaused(true);
    Alert.alert('Delete this story?', 'It disappears for everyone straight away.', [
      { text: 'Cancel', style: 'cancel', onPress: () => setPaused(false) },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteStory(story.id, user.id);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
            setRemoved((r) => new Set(r).add(story.id));
            setPaused(false);
            if (stories.length <= 1) close();
            else setSi((i) => Math.min(i, stories.length - 2));
          } catch {
            setPaused(false);
            Alert.alert('Could not delete', 'Check your connection and try again.');
          }
        },
      },
    ]);
  };

  const options = () => {
    if (!story) return;
    setPaused(true);
    moderation.openMenu({ type: 'update', id: story.id, authorId: story.user_id, authorName: name });
    // The menu is a native sheet; resume once it has been handled.
    setTimeout(() => setPaused(false), 400);
  };

  if (!groupsQuery.isPending && groups.length && gi >= 0 && !story) {
    return (
      <View style={[styles.root, styles.center]}>
        <Stack.Screen options={{ headerShown: false, animation: 'fade' }} />
        <Text style={styles.message}>This story is no longer available.</Text>
        <Pressable onPress={close} style={styles.pill} accessibilityRole="button">
          <Text style={styles.pillText}>Close</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ headerShown: false, animation: 'fade', presentation: 'fullScreenModal' }} />
      <StatusBar style="light" hidden={Platform.OS === 'ios'} />
      <Animated.View style={[styles.stage, dragStyle]}>
        {/* Gestures cover the media only, so the buttons layered above stay tappable. */}
        <GestureDetector gesture={gesture}>
        <View style={StyleSheet.absoluteFill} accessible accessibilityLabel={story ? `Story by ${name}. ${story.content ?? ''}` : 'Loading story'} accessibilityHint="Tap the right side for next, the left side for previous. Swipe down to close.">
          {!story ? (
            <ActivityIndicator color="#fff" style={StyleSheet.absoluteFill} />
          ) : story.media_type === 'image' && src ? (
            <View style={StyleSheet.absoluteFill}>
              <Image source={{ uri: src }} style={{ width: '100%', height: '100%' }} contentFit="contain" onLoad={() => setReady(true)} onError={() => setFailed(true)} accessibilityIgnoresInvertColors />
            </View>
          ) : story.media_type === 'video' && src ? (
            <StoryVideo key={story.id} uri={src} paused={isPaused} muted={muted} progress={progress} onReady={() => setReady(true)} onEnd={next} onError={() => setFailed(true)} />
          ) : !story.media_url ? (
            <LinearGradient colors={['#1A3F86', '#0E2147', '#0A1226']} start={{ x: 0, y: 0 }} end={{ x: 0.8, y: 1 }} style={[StyleSheet.absoluteFill, styles.center, { padding: 32 }]}>
              <Text style={styles.textStory} maxFontSizeMultiplier={1.4}>
                {story.content}
              </Text>
            </LinearGradient>
          ) : null}

          {story?.media_url && (failed || (urls && !src)) ? (
            <View style={[StyleSheet.absoluteFill, styles.center]}>
              <Ionicons name="image-outline" size={34} color="rgba(255,255,255,0.7)" />
              <Text style={styles.message}>This media is no longer available.</Text>
            </View>
          ) : story?.media_url && !ready ? (
            <ActivityIndicator color="#fff" style={StyleSheet.absoluteFill} />
          ) : null}

          {/* Caption + owner actions */}
          {story && (story.media_url ? !!story.content : false) ? (
            <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.7)']} style={[styles.bottomShade, { paddingBottom: insets.bottom + (isOwn ? 76 : 28) }]} pointerEvents="none">
              <Text style={styles.caption}>{story.content}</Text>
            </LinearGradient>
          ) : null}
          {held || paused ? (
            <View style={styles.pausedBadge} pointerEvents="none">
              <Text style={styles.pillText}>Paused</Text>
            </View>
          ) : null}
        </View>
        </GestureDetector>
          {/* Top chrome */}
          <LinearGradient colors={['rgba(0,0,0,0.55)', 'rgba(0,0,0,0)']} style={[styles.topShade, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
            <View style={styles.bars}>
              {stories.map((s, i) => (
                <ProgressBar key={s.id} state={i < si ? 'done' : i === si ? 'active' : 'todo'} progress={progress} />
              ))}
            </View>
            <View style={styles.header}>
              <Avatar uri={group?.author?.avatar_url} name={name} size={34} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.name} numberOfLines={1}>
                  {name}
                </Text>
                {story ? (
                  <Text style={styles.meta} numberOfLines={1}>
                    {relativeTime(story.created_at)} · {storyCategoryLabel(story.category_id)}
                    {isOwn ? ` · ${storyTimeLeft(story.expires_at)}` : ''}
                  </Text>
                ) : null}
              </View>
              {story?.media_type === 'video' ? (
                <Pressable onPress={() => setMuted((m) => !m)} hitSlop={8} style={styles.icon} accessibilityRole="button" accessibilityLabel={muted ? 'Unmute' : 'Mute'}>
                  <Ionicons name={muted ? 'volume-mute' : 'volume-high'} size={20} color="#fff" />
                </Pressable>
              ) : null}
              <Pressable onPress={() => setPaused((p) => !p)} hitSlop={8} style={styles.icon} accessibilityRole="button" accessibilityLabel={paused ? 'Play' : 'Pause'}>
                <Ionicons name={paused ? 'play' : 'pause'} size={19} color="#fff" />
              </Pressable>
              {story && !isOwn ? (
                <Pressable onPress={options} hitSlop={8} style={styles.icon} accessibilityRole="button" accessibilityLabel="Report or block">
                  <Ionicons name="ellipsis-horizontal" size={20} color="#fff" />
                </Pressable>
              ) : null}
              <Pressable onPress={close} hitSlop={8} style={styles.icon} accessibilityRole="button" accessibilityLabel="Close stories">
                <Ionicons name="close" size={24} color="#fff" />
              </Pressable>
            </View>
          </LinearGradient>

          {isOwn ? (
            <View style={[styles.ownerBar, { paddingBottom: insets.bottom + 14 }]}>
              <Pressable onPress={() => setViewersOpen(true)} style={styles.pill} accessibilityRole="button" accessibilityLabel="See who viewed this story">
                <Ionicons name="eye-outline" size={17} color="#fff" />
                <Text style={styles.pillText}>Viewers</Text>
              </Pressable>
              <Pressable onPress={confirmDelete} style={styles.pill} accessibilityRole="button" accessibilityLabel="Delete this story">
                <Ionicons name="trash-outline" size={17} color="#fff" />
                <Text style={styles.pillText}>Delete</Text>
              </Pressable>
            </View>
          ) : null}
      </Animated.View>

      <Modal visible={viewersOpen} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setViewersOpen(false)} transparent={Platform.OS === 'web'}>
        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>Viewers</Text>
            <Pressable onPress={() => setViewersOpen(false)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close viewers">
              <Ionicons name="close" size={24} color="#ECF1F8" />
            </Pressable>
          </View>
          <Text style={styles.sheetNote}>Only you can see who viewed your story.</Text>
          {viewers == null ? (
            <ActivityIndicator color="#7DB0FF" style={{ marginTop: 24 }} />
          ) : viewers.length === 0 ? (
            <Text style={[styles.sheetNote, { marginTop: 24, textAlign: 'center' }]}>No views yet.</Text>
          ) : (
            <ScrollView contentContainerStyle={{ gap: 14, paddingVertical: 12 }}>
              {viewers.map((v) => (
                <View key={v.viewer_id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Avatar uri={v.profile?.avatar_url} name={v.profile?.name} size={42} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.viewerName}>{v.profile?.name ?? 'Member'}</Text>
                    <Text style={styles.sheetNote}>{relativeTime(v.viewed_at)} ago</Text>
                  </View>
                </View>
              ))}
            </ScrollView>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  stage: { flex: 1, overflow: 'hidden', backgroundColor: '#05080D' },
  center: { alignItems: 'center', justifyContent: 'center', gap: 12 },
  track: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.3)', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: '#fff' },
  topShade: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: 10, paddingBottom: 26 },
  bars: { flexDirection: 'row', gap: 4 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12, paddingLeft: 4 },
  name: { color: '#fff', fontFamily: fonts.semibold, fontSize: 14 },
  meta: { color: 'rgba(255,255,255,0.78)', fontFamily: fonts.medium, fontSize: 12 },
  icon: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  bottomShade: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 18, paddingTop: 60 },
  caption: { color: '#fff', fontFamily: fonts.regular, fontSize: 16, lineHeight: 23 },
  textStory: { color: '#fff', fontFamily: fonts.bold, fontSize: 26, lineHeight: 34, textAlign: 'center' },
  ownerBar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', justifyContent: 'center', gap: 12 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.18)' },
  pillText: { color: '#fff', fontFamily: fonts.semibold, fontSize: 13 },
  pausedBadge: { position: 'absolute', alignSelf: 'center', top: '48%', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.55)' },
  message: { color: 'rgba(255,255,255,0.86)', fontFamily: fonts.medium, fontSize: 15, textAlign: 'center' },
  sheet: { flex: 1, backgroundColor: '#10161F', padding: 20, gap: 6 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetTitle: { color: '#ECF1F8', fontFamily: fonts.bold, fontSize: 20 },
  sheetNote: { color: '#8A96A8', fontFamily: fonts.regular, fontSize: 13 },
  viewerName: { color: '#ECF1F8', fontFamily: fonts.semibold, fontSize: 15 },
});
