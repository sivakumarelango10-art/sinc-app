import { Stack } from 'expo-router';
import { textStyle, useTheme } from '@/theme';

export default function AppLayout() {
  const t = useTheme();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: t.c.bgApp },
        headerTintColor: t.x.accent,
        headerTitleStyle: { ...textStyle('title3'), color: t.c.textPrimary },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: t.c.bgApp },
        headerBackButtonDisplayMode: 'minimal',
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="compose" options={{ presentation: 'modal', title: 'New post' }} />
      <Stack.Screen name="post/[id]" options={{ title: 'Post' }} />
      <Stack.Screen name="user/[id]" options={{ title: 'Profile' }} />
      <Stack.Screen name="conversation/[id]" options={{ title: 'Messages' }} />
      <Stack.Screen name="domain/[domainId]/index" options={{ title: 'Domain' }} />
      <Stack.Screen name="domain/[domainId]/[channelId]" options={{ title: 'Channel' }} />
      <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
      <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      <Stack.Screen name="delete-account" options={{ title: 'Delete account' }} />
      <Stack.Screen name="story-compose" options={{ presentation: 'modal', title: 'New story' }} />
      <Stack.Screen name="stories/[userId]" options={{ headerShown: false, presentation: 'fullScreenModal', animation: 'fade' }} />
      <Stack.Screen name="edit-profile" options={{ presentation: 'modal', title: 'Edit profile' }} />
      <Stack.Screen name="people/[userId]" options={{ title: 'People' }} />
      <Stack.Screen name="blocked" options={{ title: 'Blocked accounts' }} />
      <Stack.Screen name="saved" options={{ title: 'Saved posts' }} />
    </Stack>
  );
}
