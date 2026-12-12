import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ProfileView } from '@/components/ProfileView';
import { IconButton } from '@/components/ui';
import { useAuth } from '@/providers/AuthProvider';

export default function MyProfile() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1 }}>
      {user ? (
        <ProfileView
          userId={user.id}
          topInset={insets.top}
          coverActions={
            <>
              <IconButton icon="bookmark-outline" label="Saved posts" variant="plain" color="#FFFFFF" onPress={() => router.push('/saved')} />
              <IconButton icon="settings-outline" label="Settings" variant="plain" color="#FFFFFF" onPress={() => router.push('/settings')} />
            </>
          }
        />
      ) : null}
    </View>
  );
}
