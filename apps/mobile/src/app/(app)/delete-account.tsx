import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useHeaderHeight } from '@react-navigation/elements';
import { Ionicons } from '@expo/vector-icons';
import { ACCOUNT_DELETION_CONFIRM_WORD, ACCOUNT_DELETION_SUMMARY } from '@sinc/shared';
import { AppText, Button, Card, FormError, TextField } from '@/components/ui';
import { deleteMyAccount } from '@/features/moderation';
import { useAuth } from '@/providers/AuthProvider';
import { contentFrame, useTheme } from '@/theme';

/**
 * Permanently deletes the signed-in account (App Store 5.1.1(v), Google Play account deletion).
 * On success the local session is cleared and the auth guard returns to sign-in.
 */
export default function DeleteAccount() {
  const t = useTheme();
  const headerHeight = useHeaderHeight();
  const { user } = useAuth();
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = confirm.trim() === ACCOUNT_DELETION_CONFIRM_WORD;

  const submit = async () => {
    setBusy(true);
    setError(null);
    const res = await deleteMyAccount(confirm.trim());
    if (!res.ok) {
      setBusy(false);
      setError(res.error);
    }
    // On success the session is gone and the root navigator shows the sign-in screen.
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={headerHeight}>
      <ScrollView contentContainerStyle={{ ...contentFrame, padding: t.space[4], gap: t.space[4] }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'center', gap: t.space[3], paddingVertical: t.space[4] }}>
          <View style={{ width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: t.c.dangerSurface }}>
            <Ionicons name="warning-outline" size={30} color={t.c.danger} />
          </View>
          <AppText variant="title2" accessibilityRole="header" style={{ textAlign: 'center' }}>Delete your account</AppText>
        </View>
        <AppText variant="body" tone="secondary" style={{ textAlign: 'center' }}>
          This permanently deletes {user?.email ? <AppText variant="bodyStrong">{user.email}</AppText> : 'your account'} and cannot be undone.
        </AppText>
        <Card style={{ gap: t.space[2] }}>
          <AppText variant="overline" tone="muted">What gets deleted</AppText>
          {ACCOUNT_DELETION_SUMMARY.map((line) => (
            <View key={line} style={{ flexDirection: 'row', gap: t.space[2] }}>
              <AppText tone="muted">•</AppText>
              <AppText style={{ flex: 1 }}>{line}</AppText>
            </View>
          ))}
          <AppText variant="footnote" tone="muted" style={{ marginTop: t.space[1] }}>
            Reports you filed are kept without your name so our team can finish reviewing them.
          </AppText>
        </Card>
        <TextField
          label={`Type ${ACCOUNT_DELETION_CONFIRM_WORD} to confirm`}
          value={confirm}
          onChangeText={setConfirm}
          autoCapitalize="characters"
          autoCorrect={false}
          autoComplete="off"
          returnKeyType="done"
          onSubmitEditing={() => ready && !busy && submit()}
        />
        <FormError message={error} />
        <Button title="Delete permanently" variant="danger" icon="trash-outline" loading={busy} disabled={!ready || busy} onPress={submit} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
