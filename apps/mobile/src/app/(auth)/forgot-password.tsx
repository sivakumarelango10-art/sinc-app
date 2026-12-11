import React, { useState } from 'react';
import { router } from 'expo-router';
import { fieldErrors, forgotPasswordSchema } from '@sinc/shared';
import { AuthScaffold } from '@/components/AuthScaffold';
import { Button, FormError, TextField } from '@/components/ui';
import { useAuth } from '@/providers/AuthProvider';
import { friendlyError } from '@/lib/errors';

export default function ForgotPassword() {
  const { sendPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit() {
    setFormError(null);
    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) return setError(fieldErrors(parsed.error).email);
    setError(undefined);
    setLoading(true);
    try {
      await sendPasswordReset(parsed.data.email);
      setSent(true);
    } catch (e) {
      setFormError(friendlyError(e));
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <AuthScaffold title="Check your email" subtitle="If an account exists for that address, a reset link is on its way. The link opens the SINC website where you can choose a new password.">
        <Button title="Back to sign in" onPress={() => router.replace('/sign-in')} />
      </AuthScaffold>
    );
  }

  return (
    <AuthScaffold title="Reset password" subtitle="Enter the email you use for SINC and we'll send you a reset link.">
      <FormError message={formError} />
      <TextField label="Email" value={email} onChangeText={setEmail} error={error} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" placeholder="you@example.com" onSubmitEditing={submit} />
      <Button title="Send reset link" onPress={submit} loading={loading} />
      <Button title="Back to sign in" variant="ghost" onPress={() => router.back()} />
    </AuthScaffold>
  );
}
