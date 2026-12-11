import React, { useEffect } from 'react';
import { View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { AppText } from './ui';
import { useTheme } from '@/theme';

/** Shown instead of a broken app when the build has no Supabase configuration. */
export function ConfigMissing() {
  const t = useTheme();
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);
  return (
    <View style={{ flex: 1, backgroundColor: t.c.bgApp, justifyContent: 'center', padding: t.space[8], gap: t.space[3] }}>
      <AppText variant="title2">Configuration needed</AppText>
      <AppText tone="secondary">
        This build has no backend configured. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY (see apps/mobile/.env.example) and restart the bundler.
      </AppText>
    </View>
  );
}
