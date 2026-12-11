/**
 * SINC native UI kit. Every component reads the shared design tokens through useTheme(),
 * so the app matches the website's color, type and spacing system.
 */
import React, { forwardRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputInstance,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { initials } from '@sinc/shared';
import { textStyle, useTheme, type Theme } from '@/theme';

type Variant = 'display' | 'title1' | 'title2' | 'title3' | 'callout' | 'body' | 'bodyStrong' | 'footnote' | 'caption' | 'overline';
type Tone = 'primary' | 'secondary' | 'muted' | 'brand' | 'danger' | 'success' | 'onBrand';

export function AppText({
  variant = 'body',
  tone = 'primary',
  style,
  ...rest
}: TextProps & { variant?: Variant; tone?: Tone }) {
  const t = useTheme();
  const color = {
    primary: t.c.textPrimary,
    secondary: t.c.textSecondary,
    muted: t.c.textMuted,
    brand: t.name === 'dark' ? t.c.brandBright : t.c.brand,
    danger: t.c.danger,
    success: t.c.success,
    onBrand: t.c.textOnBrand,
  }[tone];
  const base: TextStyle = { ...textStyle(variant), color, ...(variant === 'overline' ? { textTransform: 'uppercase' as const } : null) };
  return <Text maxFontSizeMultiplier={1.6} {...rest} style={[base, style]} />;
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
  style,
  accessibilityLabel,
  size = 'md',
}: {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  size?: 'sm' | 'md';
}) {
  const t = useTheme();
  const palette = {
    primary: { bg: t.c.brand, pressed: t.c.brandHover, fg: t.c.textOnBrand, border: 'transparent' },
    secondary: { bg: t.c.bgCard, pressed: t.c.bgCardHover, fg: t.c.textPrimary, border: t.c.border },
    ghost: { bg: 'transparent', pressed: t.c.bgCardHover, fg: t.name === 'dark' ? t.c.brandBright : t.c.brand, border: 'transparent' },
    danger: { bg: t.c.dangerSurface, pressed: t.c.dangerSurface, fg: t.c.danger, border: 'transparent' },
  }[variant];
  const isDisabled = disabled || loading;
  const height = size === 'sm' ? 36 : t.touch.comfortable;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      hitSlop={size === 'sm' ? 6 : 0}
      style={({ pressed }) => [
        {
          height,
          paddingHorizontal: size === 'sm' ? t.space[3] : t.space[5],
          borderRadius: t.radius.md,
          backgroundColor: pressed ? palette.pressed : palette.bg,
          borderWidth: palette.border === 'transparent' ? 0 : StyleSheet.hairlineWidth * 2,
          borderColor: palette.border,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: t.space[2],
          opacity: isDisabled ? 0.55 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={size === 'sm' ? 16 : 18} color={palette.fg} /> : null}
          <Text style={[textStyle(size === 'sm' ? 'footnote' : 'bodyStrong'), { color: palette.fg, fontFamily: textStyle('bodyStrong').fontFamily }]}>
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}

export const TextField = forwardRef<TextInputInstance, TextInputProps & { label: string; error?: string; hint?: string; secureToggle?: boolean }>(
  function TextField({ label, error, hint, secureToggle, secureTextEntry, style, ...rest }, ref) {
    const t = useTheme();
    const [focused, setFocused] = useState(false);
    const [hidden, setHidden] = useState(Boolean(secureTextEntry));
    const borderColor = error ? t.c.danger : focused ? t.c.focusRing : t.c.border;
    return (
      <View style={{ gap: t.space[1.5] }}>
        <AppText variant="footnote" tone="secondary" style={{ fontFamily: textStyle('bodyStrong').fontFamily }}>
          {label}
        </AppText>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            minHeight: t.touch.comfortable,
            borderRadius: t.radius.md,
            borderWidth: 1.5,
            borderColor,
            backgroundColor: t.c.bgInput,
            paddingHorizontal: t.space[4],
          }}
        >
          <TextInput
            ref={ref}
            accessibilityLabel={label}
            accessibilityHint={hint}
            placeholderTextColor={t.c.textMuted}
            selectionColor={t.c.brandBright}
            secureTextEntry={hidden}
            onFocus={(e) => {
              setFocused(true);
              rest.onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              rest.onBlur?.(e);
            }}
            {...rest}
            style={[textStyle('body'), { flex: 1, color: t.c.textPrimary, paddingVertical: t.space[3] }, style]}
          />
          {secureToggle ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
              onPress={() => setHidden((h) => !h)}
              hitSlop={12}
            >
              <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={20} color={t.c.textMuted} />
            </Pressable>
          ) : null}
        </View>
        {error ? (
          <AppText variant="footnote" tone="danger" accessibilityLiveRegion="polite">
            {error}
          </AppText>
        ) : hint ? (
          <AppText variant="footnote" tone="muted">
            {hint}
          </AppText>
        ) : null}
      </View>
    );
  },
);

export function Card({ children, style, onPress, accessibilityLabel }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: PressableProps['onPress']; accessibilityLabel?: string }) {
  const t = useTheme();
  const base: ViewStyle = {
    backgroundColor: t.c.bgCard,
    borderRadius: t.radius.lg,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: t.c.borderSubtle,
    padding: t.space[4],
    ...(t.shadow('sm') as ViewStyle),
  };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={({ pressed }) => [base, pressed && { backgroundColor: t.c.bgCardHover }, style]}>
      {children}
    </Pressable>
  );
}

export function Avatar({ uri, name, size = 40 }: { uri?: string | null; name?: string | null; size?: number }) {
  const t = useTheme();
  const common = { width: size, height: size, borderRadius: size / 2 };
  if (uri) {
    return <Image source={{ uri }} style={[common, { backgroundColor: t.c.brandSurface }]} contentFit="cover" transition={150} accessibilityIgnoresInvertColors accessible={false} />;
  }
  return (
    <View style={[common, { backgroundColor: t.c.brandSurfaceStrong, alignItems: 'center', justifyContent: 'center' }]} accessible={false}>
      <Text style={[textStyle('bodyStrong'), { color: t.name === 'dark' ? t.c.brandBright : t.c.brand, fontSize: size * 0.38, lineHeight: size * 0.5 }]}>{initials(name)}</Text>
    </View>
  );
}

export function Divider({ inset = 0 }: { inset?: number }) {
  const t = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: t.c.border, marginLeft: inset }} />;
}

export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress?: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: Boolean(selected) }}
      onPress={onPress}
      hitSlop={4}
      style={{
        height: 34,
        paddingHorizontal: t.space[3],
        borderRadius: t.radius.full,
        justifyContent: 'center',
        backgroundColor: selected ? t.c.brandSurfaceStrong : t.c.bgCard,
        borderWidth: 1,
        borderColor: selected ? t.c.brand : t.c.border,
      }}
    >
      <AppText variant="footnote" tone={selected ? 'brand' : 'secondary'} style={{ fontFamily: textStyle('bodyStrong').fontFamily }}>
        {label}
      </AppText>
    </Pressable>
  );
}

function StateBlock({ icon, title, body, action }: { icon: keyof typeof Ionicons.glyphMap; title: string; body?: string; action?: React.ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: t.space[12], paddingHorizontal: t.space[8], gap: t.space[3] }}>
      <View style={{ width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: t.c.brandSurface }}>
        <Ionicons name={icon} size={26} color={t.name === 'dark' ? t.c.brandBright : t.c.brand} />
      </View>
      <AppText variant="title3" style={{ textAlign: 'center' }}>
        {title}
      </AppText>
      {body ? (
        <AppText tone="secondary" style={{ textAlign: 'center' }}>
          {body}
        </AppText>
      ) : null}
      {action ? <View style={{ marginTop: t.space[2] }}>{action}</View> : null}
    </View>
  );
}

export function EmptyState(props: { icon?: keyof typeof Ionicons.glyphMap; title: string; body?: string; action?: React.ReactNode }) {
  return <StateBlock icon={props.icon ?? 'sparkles-outline'} {...props} />;
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return <StateBlock icon="cloud-offline-outline" title="Couldn't load this" body={message} action={onRetry ? <Button title="Try again" variant="secondary" onPress={onRetry} /> : undefined} />;
}

export function LoadingState({ label = 'Loading' }: { label?: string }) {
  const t = useTheme();
  return (
    <View style={{ paddingVertical: t.space[12], alignItems: 'center', gap: t.space[3] }} accessibilityRole="progressbar" accessibilityLabel={label}>
      <ActivityIndicator color={t.c.brandBright} />
    </View>
  );
}

export function FormError({ message }: { message?: string | null }) {
  const t = useTheme();
  if (!message) return null;
  return (
    <View accessibilityLiveRegion="assertive" style={{ flexDirection: 'row', gap: t.space[2], alignItems: 'flex-start', backgroundColor: t.c.dangerSurface, borderRadius: t.radius.md, padding: t.space[3] }}>
      <Ionicons name="alert-circle" size={18} color={t.c.danger} />
      <AppText variant="footnote" tone="danger" style={{ flex: 1 }}>
        {message}
      </AppText>
    </View>
  );
}

export function useStyles<T>(factory: (t: Theme) => T): T {
  const t = useTheme();
  return React.useMemo(() => factory(t), [t, factory]);
}
