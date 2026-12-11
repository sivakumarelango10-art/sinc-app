import React, { useRef, useState } from 'react';
import { View, type TextInputInstance } from 'react-native';
import { Link } from 'expo-router';
import { fieldErrors, signInSchema } from '@sinc/shared';
import { AuthScaffold } from '@/components/AuthScaffold';
import { AppText, Button, FormError, TextField } from '@/components/ui';
import { useAuth } from '@/providers/AuthProvider';
import { friendlyError } from '@/lib/errors';

export default function SignIn() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const passwordRef = useRef<TextInputInstance>(null);

  async function submit() {
    setFormError(null);
    const parsed = signInSchema.safeParse({ email, password });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setLoading(true);
    try {
      await signIn(parsed.data.email, parsed.data.password);
      // Navigation happens automatically: the protected (app) group becomes available.
    } catch (e) {
      setFormError(friendlyError(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthScaffold
      title="Welcome back"
      subtitle="Sign in to your SINC account"
      footer={
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <AppText tone="secondary">New to SINC?</AppText>
          <Link href="/sign-up" replace>
            <AppText tone="brand" variant="bodyStrong">Create an account</AppText>
          </Link>
        </View>
      }
    >
      <FormError message={formError} />
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        placeholder="you@example.com"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <TextField
        ref={passwordRef}
        label="Password"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        placeholder="Your password"
        secureTextEntry
        secureToggle
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      <Link href="/forgot-password" style={{ alignSelf: 'flex-end' }}>
        <AppText tone="brand" variant="footnote">Forgot password?</AppText>
      </Link>
      <Button title="Sign in" onPress={submit} loading={loading} />
    </AuthScaffold>
  );
}
