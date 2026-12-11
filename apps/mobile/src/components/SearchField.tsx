import React, { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { textStyle, useTheme } from '@/theme';

export function SearchField({ value, onChangeText, placeholder, accessibilityLabel, autoFocus }: { value: string; onChangeText: (v: string) => void; placeholder: string; accessibilityLabel: string; autoFocus?: boolean }) {
  const t = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: t.space[2],
        height: 46,
        borderRadius: t.radius.md,
        backgroundColor: focused ? t.c.bgCard : t.c.bgSurfaceSecondary,
        borderWidth: 1,
        borderColor: focused ? t.c.focusRing : t.x.hairline,
        paddingHorizontal: t.space[3],
      }}
    >
      <Ionicons name="search" size={18} color={focused ? t.x.accent : t.c.textMuted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={t.c.textMuted}
        accessibilityLabel={accessibilityLabel}
        autoCapitalize="none"
        autoCorrect={false}
        autoFocus={autoFocus}
        returnKeyType="search"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[textStyle('body'), { flex: 1, color: t.c.textPrimary, height: '100%' }]}
      />
      {value ? (
        <Pressable onPress={() => onChangeText('')} accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={10}>
          <Ionicons name="close-circle" size={18} color={t.c.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}
