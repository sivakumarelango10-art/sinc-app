import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { AppText, PressableScale } from './ui';
import { textStyle, useTheme } from '@/theme';

/** Bottom-docked message input used by DMs, domain channels and comments. */
export function Composer({ placeholder, maxLength, onSend, sending }: { placeholder: string; maxLength: number; onSend: (text: string) => Promise<unknown> | void; sending?: boolean }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const canSend = text.trim().length > 0 && !sending;
  const remaining = maxLength - text.length;
  const submit = async () => {
    if (!canSend) return;
    const value = text.trim();
    setText('');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    try {
      await onSend(value);
    } catch {
      setText(value); // keep the draft if sending failed
    }
  };
  return (
    <View style={{ paddingHorizontal: t.space[3], paddingTop: t.space[2], paddingBottom: Math.max(insets.bottom, t.space[2]), borderTopWidth: 1, borderTopColor: t.x.hairline, backgroundColor: t.x.chrome }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-end',
          gap: t.space[2],
          padding: 4,
          paddingLeft: t.space[4],
          borderRadius: 24,
          backgroundColor: focused ? t.c.bgCard : t.c.bgSurfaceSecondary,
          borderWidth: 1,
          borderColor: focused ? t.c.focusRing : t.x.hairline,
        }}
      >
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={placeholder}
          placeholderTextColor={t.c.textMuted}
          accessibilityLabel={placeholder}
          multiline
          maxLength={maxLength}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[textStyle('body'), { flex: 1, maxHeight: 120, minHeight: 40, color: t.c.textPrimary, paddingTop: 9, paddingBottom: 9 }]}
        />
        <PressableScale
          onPress={submit}
          disabled={!canSend}
          accessibilityRole="button"
          accessibilityLabel="Send"
          accessibilityState={{ disabled: !canSend }}
          bg={canSend ? t.c.brand : t.c.bgCardHover}
          pressedBg={t.c.brandHover}
          scaleTo={0.9}
          style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }}
        >
          <Ionicons name="arrow-up" size={20} color={canSend ? t.c.textOnBrand : t.c.textMuted} />
        </PressableScale>
      </View>
      {remaining <= 100 ? (
        <AppText variant="caption" tone={remaining <= 20 ? 'danger' : 'muted'} style={{ alignSelf: 'flex-end', marginTop: 4, marginRight: t.space[2] }}>
          {remaining} characters left
        </AppText>
      ) : null}
    </View>
  );
}
