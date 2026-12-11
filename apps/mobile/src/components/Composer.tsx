import React, { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { textStyle, useTheme } from '@/theme';

/** Bottom-docked message input used by DMs, domain channels and comments. */
export function Composer({ placeholder, maxLength, onSend, sending }: { placeholder: string; maxLength: number; onSend: (text: string) => Promise<unknown> | void; sending?: boolean }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const canSend = text.trim().length > 0 && !sending;
  const submit = async () => {
    if (!canSend) return;
    const value = text.trim();
    setText('');
    try {
      await onSend(value);
    } catch {
      setText(value); // keep the draft if sending failed
    }
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: t.space[2], paddingHorizontal: t.space[3], paddingTop: t.space[2], paddingBottom: Math.max(insets.bottom, t.space[2]), borderTopWidth: 1, borderTopColor: t.c.borderSubtle, backgroundColor: t.c.bgSurface }}>
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder={placeholder}
        placeholderTextColor={t.c.textMuted}
        accessibilityLabel={placeholder}
        multiline
        maxLength={maxLength}
        style={[textStyle('body'), { flex: 1, maxHeight: 120, minHeight: 44, color: t.c.textPrimary, backgroundColor: t.c.bgInput, borderRadius: t.radius.lg, borderWidth: 1, borderColor: t.c.border, paddingHorizontal: t.space[4], paddingTop: 11, paddingBottom: 11 }]}
      />
      <Pressable
        onPress={submit}
        disabled={!canSend}
        accessibilityRole="button"
        accessibilityLabel="Send"
        accessibilityState={{ disabled: !canSend }}
        style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: canSend ? (pressed ? t.c.brandHover : t.c.brand) : t.c.bgCard })}
      >
        <Ionicons name="arrow-up" size={20} color={canSend ? t.c.textOnBrand : t.c.textMuted} />
      </Pressable>
    </View>
  );
}
