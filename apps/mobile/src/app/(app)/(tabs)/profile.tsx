import React from 'react';
import { View } from 'react-native';
import { ScreenHeader } from '@/components/ScreenHeader';
import { ProfileView } from '@/components/ProfileView';
import { useAuth } from '@/providers/AuthProvider';

export default function MyProfile() {
  const { user } = useAuth();
  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title="Profile" />
      {user ? <ProfileView userId={user.id} /> : null}
    </View>
  );
}
