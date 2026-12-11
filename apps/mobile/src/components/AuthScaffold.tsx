import React, { useEffect } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Image } from 'expo-image';
import { brandMark } from '@/brand';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, EnterItem } from './ui';
import { fonts, useTheme } from '@/theme';

/** The emblem with a slow "breathing" glow behind it. Static when Reduce Motion is on. */
function Emblem() {
  const t = useTheme();
  const reduce = useReducedMotion();
  const g = useSharedValue(0);
  useEffect(() => {
    if (!reduce) g.value = withRepeat(withTiming(1, { duration: 2800, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [g, reduce]);
  const glow = useAnimatedStyle(() => ({
    opacity: 0.55 + 0.45 * g.value,
    transform: [{ scale: 0.92 + 0.12 * g.value }],
  }));
  return (
    <View
      style={{
        width: 112,
        height: 112,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Animated.View
        style={[
          {
            position: 'absolute',
            width: 112,
            height: 112,
            borderRadius: 56,
            backgroundColor: t.x.glow,
          },
          glow,
        ]}
      />
      <Image source={brandMark} style={{ width: 84, height: 84 }} contentFit="contain" accessibilityLabel="SINC logo" />
    </View>
  );
}

export function AuthScaffold({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.c.bgApp }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Brand wash at the top of the screen; fades into the app background. */}
      <LinearGradient
        colors={[t.name === 'dark' ? 'rgba(36,112,240,0.22)' : 'rgba(31,107,240,0.12)', 'rgba(0,0,0,0)']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        pointerEvents="none"
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 380 }}
      />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          paddingTop: insets.top + t.space[8],
          paddingBottom: insets.bottom + t.space[8],
          paddingHorizontal: t.space[5],
        }}
      >
        <View
          style={{
            width: '100%',
            maxWidth: 440,
            alignSelf: 'center',
            gap: t.space[6],
          }}
        >
          <EnterItem index={0}>
            <View style={{ alignItems: 'center', gap: t.space[2] }}>
              <Emblem />
              <AppText
                style={{
                  fontFamily: fonts.extrabold,
                  fontSize: 15,
                  letterSpacing: 4,
                  color: t.x.accent,
                }}
              >
                SINC
              </AppText>
              <View
                style={{
                  alignItems: 'center',
                  gap: t.space[1],
                  marginTop: t.space[2],
                }}
              >
                <AppText variant="title1" accessibilityRole="header" style={{ textAlign: 'center' }}>
                  {title}
                </AppText>
                {subtitle ? (
                  <AppText tone="secondary" style={{ textAlign: 'center', maxWidth: 320 }}>
                    {subtitle}
                  </AppText>
                ) : null}
              </View>
            </View>
          </EnterItem>
          <EnterItem index={2}>
            <View
              style={{
                gap: t.space[4],
                padding: t.space[5],
                borderRadius: t.radius['2xl'],
                backgroundColor: t.c.bgCard,
                borderWidth: 1,
                borderColor: t.x.hairline,
                ...(t.shadow('md') as object),
              }}
            >
              {children}
            </View>
          </EnterItem>
          {footer ? <View style={{ alignItems: 'center' }}>{footer}</View> : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
