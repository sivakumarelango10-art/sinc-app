import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { BIO_MAX_LENGTH, fieldErrors, profileBasicsSchema } from '@sinc/shared';
import { AppText, Avatar, Button, FormError, TextField } from '@/components/ui';
import { updateProfileBasics } from '@/features/api';
import { useAuth } from '@/providers/AuthProvider';
import { friendlyError } from '@/lib/errors';
import { contentFrame, useTheme } from '@/theme';

export default function EditProfile() {
  const t = useTheme();
  const { user, profile, refreshProfile } = useAuth();
  const qc = useQueryClient();
  const [form, setForm] = useState({ name: profile?.name ?? '', headline: profile?.role ?? '', bio: profile?.bio ?? '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useMutation({
    mutationFn: () => updateProfileBasics(user!.id, { name: form.name.trim(), role: form.headline.trim() || null, bio: form.bio.trim() || null }),
    onSuccess: async () => {
      await refreshProfile();
      qc.invalidateQueries({ queryKey: ['profile', user!.id] });
      if (router.canGoBack()) router.back();
      else router.replace('/');
    },
  });
  const submit = () => {
    const parsed = profileBasicsSchema.safeParse(form);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    save.mutate();
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ ...contentFrame, padding: t.space[4], gap: t.space[5], paddingBottom: t.space[10] }}>
        {/* Live preview of how the profile header will read. */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space[3], padding: t.space[4], borderRadius: t.radius.xl, backgroundColor: t.c.bgCard, borderWidth: 1, borderColor: t.x.hairline }}>
          <Avatar uri={profile?.avatar_url} name={form.name || profile?.name} size={56} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <AppText variant="title3" numberOfLines={1}>
              {form.name.trim() || 'Your name'}
            </AppText>
            <AppText variant="footnote" tone="secondary" numberOfLines={1}>
              {form.headline.trim() || 'Your headline'}
            </AppText>
            <AppText variant="caption" tone="muted">
              Profile photos are managed on the SINC website.
            </AppText>
          </View>
        </View>
        <FormError message={save.isError ? friendlyError(save.error) : null} />
        <TextField label="Name" icon="person-outline" value={form.name} onChangeText={(name) => setForm((f) => ({ ...f, name }))} error={errors.name} autoComplete="name" />
        <TextField
          label="Headline"
          icon="briefcase-outline"
          value={form.headline}
          onChangeText={(headline) => setForm((f) => ({ ...f, headline }))}
          error={errors.headline}
          placeholder="e.g. Product designer at Kestrel Labs"
          hint="One line about what you do."
        />
        <TextField
          label="Bio"
          value={form.bio}
          onChangeText={(bio) => setForm((f) => ({ ...f, bio }))}
          error={errors.bio}
          multiline
          maxLength={BIO_MAX_LENGTH}
          hint={`${form.bio.length} / ${BIO_MAX_LENGTH}`}
          placeholder="What are you working on, and what would you like to talk about?"
          style={{ minHeight: 120, textAlignVertical: 'top' }}
        />
        <Button title="Save changes" size="lg" onPress={submit} loading={save.isPending} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
