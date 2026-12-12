import React from 'react';
import { Alert, Linking, ScrollView, View } from 'react-native';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { AppText, Avatar, ListGroup, ListRow } from '@/components/ui';
import { BrandLogo } from '@/components/BrandLogo';
import { useAuth } from '@/providers/AuthProvider';
import { useAppearance, type AppearancePreference } from '@/providers/AppearanceProvider';
import { env } from '@/lib/env';
import { contentFrame, useTheme } from '@/theme';

const APPEARANCE: { value: AppearancePreference; label: string; icon: 'phone-portrait-outline' | 'sunny-outline' | 'moon-outline'; hint: string }[] = [
  { value: 'system', label: 'Match device', icon: 'phone-portrait-outline', hint: 'Follows your phone’s light or dark setting' },
  { value: 'light', label: 'Light', icon: 'sunny-outline', hint: 'Always light' },
  { value: 'dark', label: 'Dark', icon: 'moon-outline', hint: 'Always dark' },
];

export default function Settings() {
  const t = useTheme();
  const { user, profile, signOut } = useAuth();
  const { preference, setPreference } = useAppearance();
  const confirmSignOut = () =>
    Alert.alert('Sign out?', 'You will need to sign in again to use SINC on this device.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => signOut() },
    ]);
  const web = (path: string) => () => Linking.openURL(`${env.webUrl}${path}`);

  return (
    <ScrollView contentContainerStyle={{ ...contentFrame, padding: t.space[4], gap: t.space[6], paddingBottom: t.space[12] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space[3], padding: t.space[4], borderRadius: t.radius.xl, backgroundColor: t.c.bgCard, borderWidth: 1, borderColor: t.x.hairline }}>
        <Avatar uri={profile?.avatar_url} name={profile?.name} size={52} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <AppText variant="title3" numberOfLines={1}>
            {profile?.name ?? 'Your account'}
          </AppText>
          <AppText variant="footnote" tone="muted" numberOfLines={1}>
            {user?.email}
          </AppText>
        </View>
      </View>

      <ListGroup title="Account">
        <ListRow icon="person-outline" title="Edit profile" subtitle="Profession, location, skills, domains and links" onPress={() => router.push('/edit-profile')} />
        <ListRow icon="bookmark-outline" title="Saved posts" subtitle="Posts you bookmarked" onPress={() => router.push('/saved')} />
        <ListRow icon="people-outline" title="Followers & following" onPress={() => user && router.push({ pathname: '/people/[userId]', params: { userId: user.id, kind: 'followers' } })} />
        <ListRow icon="notifications-outline" title="Notifications" subtitle="Likes, comments, follows and messages" onPress={() => router.push('/notifications')} />
      </ListGroup>

      <ListGroup title="Privacy & visibility" footer="Blocked members cannot see your profile or posts, follow you or message you.">
        <ListRow icon="ban-outline" title="Blocked accounts" subtitle="See and unblock members you blocked" onPress={() => router.push('/blocked')} />
        {env.webUrl ? <ListRow icon="eye-outline" title="Profile visibility" subtitle="Public or private profile, on the SINC website" accessory="external" onPress={web('/settings')} /> : null}
      </ListGroup>

      <ListGroup title="Appearance" footer="Saved to your account, so the SINC website uses it too.">
        {APPEARANCE.map((a) => (
          <ListRow key={a.value} icon={a.icon} title={a.label} subtitle={a.hint} accessory="check" selected={preference === a.value} onPress={() => setPreference(a.value)} />
        ))}
      </ListGroup>

      {env.webUrl ? (
        <ListGroup title="On the web" footer="Notification and security settings are managed on the SINC website.">
          <ListRow icon="globe-outline" title="Account settings" accessory="external" onPress={web('/settings')} />
          <ListRow icon="shield-checkmark-outline" title="Privacy policy" accessory="external" onPress={web('/privacy')} />
          <ListRow icon="document-text-outline" title="Terms of service" accessory="external" onPress={web('/terms')} />
        </ListGroup>
      ) : null}

      <ListGroup>
        <ListRow icon="log-out-outline" title="Sign out" onPress={confirmSignOut} accessory="none" />
      </ListGroup>

      <ListGroup title="Danger zone" footer="Deleting your account removes your profile, posts, comments and messages. This cannot be undone.">
        <ListRow icon="trash-outline" title="Delete account" destructive onPress={() => router.push('/delete-account')} />
      </ListGroup>

      <View style={{ alignItems: 'center', gap: t.space[2], opacity: 0.8 }}>
        <BrandLogo size={22} />
        <AppText variant="caption" tone="muted">
          Version {Constants.expoConfig?.version ?? '—'}
        </AppText>
      </View>
    </ScrollView>
  );
}
