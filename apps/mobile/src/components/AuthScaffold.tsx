import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from './ui';
import { useTheme } from '@/theme';

export function AuthScaffold({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.c.bgApp }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          paddingTop: insets.top + t.space[8],
          paddingBottom: insets.bottom + t.space[8],
          paddingHorizontal: t.space[6],
        }}
      >
        <View style={{ width: '100%', maxWidth: 440, alignSelf: 'center', gap: t.space[6] }}>
          <View style={{ alignItems: 'center', gap: t.space[3] }}>
            <Image source={require('../../assets/logo.png')} style={{ width: 72, height: 72 }} contentFit="contain" accessibilityLabel="SINC" />
            <View style={{ alignItems: 'center', gap: t.space[1] }}>
              <AppText variant="title1" accessibilityRole="header">
                {title}
              </AppText>
              {subtitle ? (
                <AppText tone="secondary" style={{ textAlign: 'center' }}>
                  {subtitle}
                </AppText>
              ) : null}
            </View>
          </View>
          <View style={{ gap: t.space[4] }}>{children}</View>
          {footer ? <View style={{ alignItems: 'center' }}>{footer}</View> : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
