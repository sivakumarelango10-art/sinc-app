import { Link, Stack } from 'expo-router';
import { View } from 'react-native';
import { AppText } from '@/components/ui';
import { useTheme } from '@/theme';

export default function NotFound() {
  const t = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: t.space[3], backgroundColor: t.c.bgApp, padding: t.space[6] }}>
      <Stack.Screen options={{ title: 'Not found' }} />
      <AppText variant="title2">This page doesn't exist</AppText>
      <Link href="/">
        <AppText tone="brand" variant="bodyStrong">Go home</AppText>
      </Link>
    </View>
  );
}
