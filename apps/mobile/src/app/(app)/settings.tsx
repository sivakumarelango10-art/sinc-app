import React from 'react';
import { Alert, Linking, ScrollView, View } from 'react-native';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { AppText, Button, Card } from '@/components/ui';
import { useAuth } from '@/providers/AuthProvider';
import { env } from '@/lib/env';
import { useTheme } from '@/theme';

export default function Settings() {
  const t = useTheme();
  const { user, signOut } = useAuth();
  const confirmSignOut = () =>
    Alert.alert('Sign out?', 'You will need to sign in again to use SINC on this device.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => signOut() },
    ]);

  return (
    <ScrollView contentContainerStyle={{ padding: t.space[4], gap: t.space[4] }}>
      <Card style={{ gap: t.space[1] }}>
        <AppText variant="overline" tone="muted">Account</AppText>
        <AppText variant="bodyStrong">{user?.email}</AppText>
        <AppText variant="footnote" tone="secondary">Privacy, notifications and account details can also be managed on the SINC website.</AppText>
      </Card>
      {env.webUrl ? (
        <View style={{ gap: t.space[2] }}>
          <Button title="Account settings on the web" variant="secondary" icon="open-outline" onPress={() => Linking.openURL(`${env.webUrl}/settings`)} />
          <Button title="Privacy policy" variant="ghost" onPress={() => Linking.openURL(`${env.webUrl}/privacy`)} />
        </View>
      ) : null}
      <Button title="Sign out" variant="secondary" icon="log-out-outline" onPress={confirmSignOut} />
      <Card style={{ gap: t.space[2] }}>
        <AppText variant="overline" tone="muted">Danger zone</AppText>
        <AppText variant="footnote" tone="secondary">Permanently delete your account and everything in it.</AppText>
        <Button title="Delete account" variant="danger" icon="trash-outline" onPress={() => router.push('/delete-account')} />
      </Card>
      <AppText variant="caption" tone="muted" style={{ textAlign: 'center' }}>SINC {Constants.expoConfig?.version ?? ''}</AppText>
    </ScrollView>
  );
}
