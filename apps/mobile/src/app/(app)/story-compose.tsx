import React, { useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, ScrollView, TextInput, View } from 'react-native';
import { Stack, router } from 'expo-router';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useQueryClient } from '@tanstack/react-query';
import { STORY_CAPTION_MAX_LENGTH, STORY_CATEGORIES, STORY_MAX_VIDEO_SECONDS, validateStoryMedia } from '@sinc/shared';
import { AppText, Button, Chip, FormError, PressableScale } from '@/components/ui';
import { STORIES_KEY } from '@/components/StoriesTray';
import { createStory, type PickedMedia } from '@/features/stories';
import { useAuth } from '@/providers/AuthProvider';
import { useCommunityTerms } from '@/components/CommunityTermsConsent';
import { env } from '@/lib/env';
import { friendlyError } from '@/lib/errors';
import { contentFrame, fonts, textStyle, useTheme } from '@/theme';

function VideoPreview({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });
  return <VideoView player={player} style={{ width: '100%', height: '100%' }} contentFit="cover" nativeControls={false} />;
}

/**
 * Create a story. Photos and videos come from the system picker (PHPicker on iOS, the Android
 * Photo Picker), which needs no photo-library permission. Images are re-encoded at 80 % quality
 * (smaller upload, camera metadata such as location dropped); videos are capped at 60 s.
 */
export default function StoryCompose() {
  const t = useTheme();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [media, setMedia] = useState<PickedMedia | null>(null);
  const [caption, setCaption] = useState('');
  const [category, setCategory] = useState<string>('tech');
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busy = progress != null;
  const terms = useCommunityTerms();

  const pick = async () => {
    setError(null);
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      quality: 0.8,
      exif: false,
      videoMaxDuration: STORY_MAX_VIDEO_SECONDS,
      allowsMultipleSelection: false,
    });
    if (res.canceled || !res.assets?.[0]) return;
    const a = res.assets[0];
    const kind = a.type === 'video' ? 'video' : 'image';
    const mimeType = a.mimeType ?? (kind === 'video' ? 'video/mp4' : 'image/jpeg');
    const problem = validateStoryMedia({ type: mimeType, size: a.fileSize ?? null, durationMs: a.duration ?? null });
    if (problem) return setError(problem);
    const ext = mimeType.split('/')[1]?.replace('quicktime', 'mov') ?? (kind === 'video' ? 'mp4' : 'jpg');
    setMedia({ uri: a.uri, mimeType, kind, fileName: a.fileName ?? `story-${Date.now()}.${ext}` });
    Haptics.selectionAsync().catch(() => {});
  };

  const publish = async () => {
    if (!user || (!caption.trim() && !media)) return;
    setError(null);
    setProgress(0);
    try {
      await terms.record();
      await createStory({ userId: user.id, categoryId: category, caption, media, onProgress: setProgress });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      qc.invalidateQueries({ queryKey: STORIES_KEY });
      if (router.canGoBack()) router.back();
      else router.replace('/');
    } catch (e) {
      setProgress(null);
      setError(friendlyError(e));
    }
  };

  const canPost = !busy && !terms.loading && (!terms.needed || terms.checked) && (!!caption.trim() || !!media);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.c.bgApp }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: 'New story', headerRight: () => <Button title={busy ? 'Posting…' : 'Share'} size="sm" onPress={publish} disabled={!canPost} /> }} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ ...contentFrame, padding: t.space[4], gap: t.space[5], paddingBottom: t.space[10] }}>
        <FormError message={error} />

        {/* Preview: a 9:16 frame shows the story as people will see it. */}
        <View style={{ alignSelf: 'center', width: '72%', maxWidth: 300, aspectRatio: 9 / 16, borderRadius: t.radius.xl, overflow: 'hidden', backgroundColor: t.c.bgSurfaceSecondary, borderWidth: 1, borderColor: t.x.hairline }}>
          {media ? (
            <>
              {media.kind === 'video' ? <VideoPreview uri={media.uri} /> : <Image source={{ uri: media.uri }} style={{ width: '100%', height: '100%' }} contentFit="cover" />}
              {caption.trim() ? (
                <View style={{ position: 'absolute', left: 10, right: 10, bottom: 14, padding: 8, borderRadius: 10, backgroundColor: 'rgba(5,8,13,0.62)' }}>
                  <AppText variant="footnote" style={{ color: '#fff' }} numberOfLines={4}>
                    {caption}
                  </AppText>
                </View>
              ) : null}
              {!busy ? (
                <PressableScale
                  onPress={() => setMedia(null)}
                  accessibilityRole="button"
                  accessibilityLabel="Remove media"
                  bg="rgba(5,8,13,0.7)"
                  style={{ position: 'absolute', top: 10, right: 10, width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Ionicons name="close" size={18} color="#fff" />
                </PressableScale>
              ) : null}
            </>
          ) : (
            <PressableScale onPress={pick} accessibilityRole="button" accessibilityLabel="Choose a photo or video" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: t.space[2], padding: t.space[5] }}>
              <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: t.c.brandSurface, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="images-outline" size={26} color={t.x.accent} />
              </View>
              <AppText variant="bodyStrong" style={{ textAlign: 'center' }}>
                Choose a photo or video
              </AppText>
              <AppText variant="caption" tone="muted" style={{ textAlign: 'center' }}>
                Up to 50 MB · videos up to {STORY_MAX_VIDEO_SECONDS} s{'\n'}Or post text only
              </AppText>
            </PressableScale>
          )}
          {busy ? (
            <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 4, backgroundColor: 'rgba(255,255,255,0.25)' }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round((progress ?? 0) * 100) }}>
              <View style={{ width: `${Math.round((progress ?? 0) * 100)}%`, height: '100%', backgroundColor: t.c.brandBright }} />
            </View>
          ) : null}
        </View>
        {busy ? (
          <AppText variant="footnote" tone="muted" style={{ textAlign: 'center' }}>
            {media ? `Uploading… ${Math.round((progress ?? 0) * 100)}%` : 'Posting…'}
          </AppText>
        ) : null}

        <View style={{ gap: t.space[2] }}>
          <AppText variant="bodyStrong">Caption</AppText>
          <TextInput
            value={caption}
            onChangeText={setCaption}
            placeholder={media ? 'Add a caption (optional)' : 'Write a text story'}
            placeholderTextColor={t.c.textMuted}
            accessibilityLabel="Caption"
            multiline
            editable={!busy}
            maxLength={STORY_CAPTION_MAX_LENGTH}
            style={[textStyle('callout'), { fontFamily: fonts.regular, minHeight: 96, color: t.c.textPrimary, textAlignVertical: 'top', padding: t.space[3], borderRadius: t.radius.md, backgroundColor: t.c.bgInput, borderWidth: 1, borderColor: t.c.border }]}
          />
          <AppText variant="caption" tone="muted" style={{ alignSelf: 'flex-end' }}>
            {caption.length} / {STORY_CAPTION_MAX_LENGTH}
          </AppText>
        </View>

        <View style={{ gap: t.space[2] }}>
          <AppText variant="bodyStrong">Topic</AppText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.space[2] }}>
            {STORY_CATEGORIES.map((c) => (
              <Chip key={c.id} label={c.name} selected={category === c.id} onPress={() => !busy && setCategory(c.id)} />
            ))}
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: t.space[2], padding: t.space[3], borderRadius: t.radius.md, backgroundColor: t.c.bgSurfaceSecondary }}>
          <Ionicons name="shield-checkmark-outline" size={18} color={t.c.textMuted} />
          <AppText variant="caption" tone="muted" style={{ flex: 1 }}>
            Visible for 24 hours to people who can see your profile. Stories must follow the{' '}
            <AppText variant="caption" tone="brand" onPress={() => env.webUrl && Linking.openURL(`${env.webUrl}/terms`)}>
              Terms and Community Guidelines
            </AppText>
            . Anyone can report a story; reported stories are reviewed and removed if they break the rules.
          </AppText>
        </View>

        {terms.element}

        {media ? <Button title="Choose a different photo or video" variant="secondary" icon="images-outline" onPress={pick} disabled={busy} /> : null}
        <Button title={busy ? 'Posting…' : 'Share to your story'} size="lg" onPress={publish} loading={busy} disabled={!canPost} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
