import React, { useState } from 'react';
import { View } from 'react-native';
import { Link, router } from 'expo-router';
import { PASSWORD_POLICY_HINT, fieldErrors, signUpSchema } from '@sinc/shared';
import { AuthScaffold } from '@/components/AuthScaffold';
import { AppText, Button, FormError, TextField } from '@/components/ui';
import { useAuth } from '@/providers/AuthProvider';
import { friendlyError } from '@/lib/errors';

export default function SignUp() {
  const { signUp } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function submit() {
    setFormError(null);
    const parsed = signUpSchema.safeParse(form);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setLoading(true);
    try {
      const { needsConfirmation } = await signUp(parsed.data.name, parsed.data.email, parsed.data.password);
      if (needsConfirmation) setSentTo(parsed.data.email);
    } catch (e) {
      setFormError(friendlyError(e));
    } finally {
      setLoading(false);
    }
  }

  if (sentTo) {
    return (
      <AuthScaffold title="Check your inbox" subtitle={`We sent a confirmation link to ${sentTo}. Open it on this device, then sign in.`}>
        <Button title="Back to sign in" onPress={() => router.replace('/sign-in')} />
      </AuthScaffold>
    );
  }

  return (
    <AuthScaffold
      title="Join SINC"
      subtitle="Where ambition finds its people"
      footer={
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <AppText tone="secondary">Already a member?</AppText>
          <Link href="/sign-in" replace>
            <AppText tone="brand" variant="bodyStrong">Sign in</AppText>
          </Link>
        </View>
      }
    >
      <FormError message={formError} />
      <TextField label="Full name" value={form.name} onChangeText={set('name')} error={errors.name} autoComplete="name" textContentType="name" placeholder="Your name" />
      <TextField label="Email" value={form.email} onChangeText={set('email')} error={errors.email} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" placeholder="you@example.com" />
      <TextField label="Password" value={form.password} onChangeText={set('password')} error={errors.password} hint={PASSWORD_POLICY_HINT} secureTextEntry secureToggle autoComplete="new-password" textContentType="newPassword" />
      <TextField label="Confirm password" value={form.confirmPassword} onChangeText={set('confirmPassword')} error={errors.confirmPassword} secureTextEntry autoComplete="new-password" textContentType="newPassword" />
      <Button title="Create account" onPress={submit} loading={loading} />
      <AppText variant="caption" tone="muted" style={{ textAlign: 'center' }}>
        By creating an account you agree to the SINC Terms and Privacy Policy.
      </AppText>
    </AuthScaffold>
  );
}
