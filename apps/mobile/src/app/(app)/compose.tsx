import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from 'react-native';
import { Stack, router } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { FEED_CATEGORIES, POST_MAX_LENGTH, fieldErrors, postSchema } from '@sinc/shared';
import { AppText, Button, Chip, FormError } from '@/components/ui';
import { createPost } from '@/features/api';
import { useAuth } from '@/providers/AuthProvider';
import { friendlyError } from '@/lib/errors';
import { textStyle, useTheme } from '@/theme';

export default function Compose() {
  const t = useTheme();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [content, setContent] = useState('');
  const [domain, setDomain] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);

  const publish = useMutation({
    mutationFn: () => createPost(user!.id, content.trim(), domain),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['posts'] });
      router.back();
    },
    onError: (e) => setError(friendlyError(e)),
  });

  const submit = () => {
    setError(null);
    const parsed = postSchema.safeParse({ content, domain });
    if (!parsed.success) return setError(Object.values(fieldErrors(parsed.error))[0] ?? 'Check your post');
    publish.mutate();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.c.bgApp }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ headerRight: () => <Button title="Post" size="sm" onPress={submit} loading={publish.isPending} disabled={!content.trim()} /> }} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: t.space[4], gap: t.space[4] }}>
        <FormError message={error} />
        <TextInput
          value={content}
          onChangeText={setContent}
          placeholder="Share an idea, a project or a question…"
          placeholderTextColor={t.c.textMuted}
          accessibilityLabel="Post content"
          multiline
          autoFocus
          maxLength={POST_MAX_LENGTH}
          style={[textStyle('callout'), { minHeight: 160, color: t.c.textPrimary, textAlignVertical: 'top' }]}
        />
        <AppText variant="caption" tone="muted" style={{ alignSelf: 'flex-end' }}>{content.length} / {POST_MAX_LENGTH}</AppText>
        <View style={{ gap: t.space[2] }}>
          <AppText variant="overline" tone="muted">Topic</AppText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.space[2] }}>
            {FEED_CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
              <Chip key={c.id} label={c.name} selected={domain === c.id} onPress={() => setDomain(domain === c.id ? undefined : c.id)} />
            ))}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
