import { Stack, router } from 'expo-router';
import { View } from 'react-native';
import { AppText, Button } from '@/components/ui';
import { BrandMark } from '@/components/BrandMark';
import { useTheme } from '@/theme';

export default function NotFound() {
  const t = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: t.space[4], backgroundColor: t.c.bgApp, padding: t.space[6] }}>
      <Stack.Screen options={{ title: 'Not found' }} />
      <BrandMark size={40} wordmark={false} />
      <View style={{ alignItems: 'center', gap: t.space[1] }}>
        <AppText variant="title2" style={{ textAlign: 'center' }}>
          This page doesn't exist
        </AppText>
        <AppText tone="secondary" style={{ textAlign: 'center' }}>
          The link may be old, or the content was removed.
        </AppText>
      </View>
      <Button title="Go to Home" icon="home-outline" onPress={() => router.replace('/')} />
    </View>
  );
}
