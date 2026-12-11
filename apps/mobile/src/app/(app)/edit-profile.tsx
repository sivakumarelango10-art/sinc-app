import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { BIO_MAX_LENGTH, fieldErrors, profileBasicsSchema } from '@sinc/shared';
import { Button, FormError, TextField } from '@/components/ui';
import { updateProfileBasics } from '@/features/api';
import { useAuth } from '@/providers/AuthProvider';
import { friendlyError } from '@/lib/errors';
import { useTheme } from '@/theme';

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
      router.back();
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
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: t.space[4], gap: t.space[4] }}>
        <FormError message={save.isError ? friendlyError(save.error) : null} />
        <TextField label="Name" value={form.name} onChangeText={(name) => setForm((f) => ({ ...f, name }))} error={errors.name} autoComplete="name" />
        <TextField label="Headline" value={form.headline} onChangeText={(headline) => setForm((f) => ({ ...f, headline }))} error={errors.headline} placeholder="e.g. Product designer at Acme" />
        <TextField label="Bio" value={form.bio} onChangeText={(bio) => setForm((f) => ({ ...f, bio }))} error={errors.bio} multiline maxLength={BIO_MAX_LENGTH} hint={`${form.bio.length} / ${BIO_MAX_LENGTH}`} style={{ minHeight: 110, textAlignVertical: 'top' }} />
        <Button title="Save changes" onPress={submit} loading={save.isPending} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
