/**
 * SINC native UI kit. Every component reads the shared design tokens through useTheme(),
 * so the app matches the website's color, type and spacing system.
 *
 * Motion rules (see docs/MOBILE-DESIGN-SYSTEM.md):
 * - Press feedback: spring scale to 0.97 + background tint, 120 ms in / spring out.
 * - List entry: fade + 8 px rise, 40 ms stagger, capped at the first 8 items.
 * - Selection: sliding indicator on a spring.
 * - Everything is skipped when the OS "Reduce motion" setting is on.
 */
import React, { forwardRef, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type LayoutChangeEvent,
  type PressableProps,
  type StyleProp,
  type TextInputInstance,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { initials } from '@sinc/shared';
import { fonts, textStyle, useTheme, type Theme } from '@/theme';

export type IconName = keyof typeof Ionicons.glyphMap;
type Variant = 'display' | 'title1' | 'title2' | 'title3' | 'callout' | 'body' | 'bodyStrong' | 'footnote' | 'caption' | 'overline';
type Tone = 'primary' | 'secondary' | 'muted' | 'brand' | 'danger' | 'success' | 'onBrand';

const SPRING = { damping: 18, stiffness: 320, mass: 0.6 } as const;

export function AppText({ variant = 'body', tone = 'primary', style, ...rest }: TextProps & { variant?: Variant; tone?: Tone }) {
  const t = useTheme();
  const color = {
    primary: t.c.textPrimary,
    secondary: t.c.textSecondary,
    muted: t.c.textMuted,
    brand: t.x.accent,
    danger: t.c.danger,
    success: t.c.success,
    onBrand: t.c.textOnBrand,
  }[tone];
  const base: TextStyle = { ...textStyle(variant), color, ...(variant === 'overline' ? { textTransform: 'uppercase' as const } : null) };
  return <Text maxFontSizeMultiplier={1.6} {...rest} style={[base, style]} />;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * Pressable with physical feedback: scales down slightly and tints its background while held.
 * `bg` / `pressedBg` are animated between, so there is no flash on release.
 */
export function PressableScale({
  bg = 'transparent',
  pressedBg,
  scaleTo = 0.97,
  style,
  children,
  onPressIn,
  onPressOut,
  ...rest
}: Omit<PressableProps, 'style' | 'children'> & { bg?: string; pressedBg?: string; scaleTo?: number; style?: StyleProp<ViewStyle>; children?: React.ReactNode }) {
  const reduce = useReducedMotion();
  const p = useSharedValue(0);
  const from = bg;
  const to = pressedBg ?? bg;
  const anim = useAnimatedStyle(() => ({
    backgroundColor: from === to ? from : interpolateColor(p.value, [0, 1], [from, to]),
    transform: [{ scale: reduce ? 1 : 1 - (1 - scaleTo) * p.value }],
  }));
  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(e) => {
        p.value = withTiming(1, { duration: 120 });
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        p.value = withSpring(0, SPRING);
        onPressOut?.(e);
      }}
      style={[style, anim]}
    >
      {children}
    </AnimatedPressable>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'tonal' | 'ghost' | 'danger';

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
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const t = useTheme();
  const palette = {
    primary: { bg: t.c.brand, pressed: t.c.brandHover, fg: t.c.textOnBrand, border: undefined },
    secondary: { bg: t.c.bgCard, pressed: t.c.bgCardHover, fg: t.c.textPrimary, border: t.c.border },
    tonal: { bg: t.c.brandSurface, pressed: t.c.brandSurfaceStrong, fg: t.x.accent, border: undefined },
    ghost: { bg: t.name === 'dark' ? 'rgba(0,0,0,0)' : 'rgba(255,255,255,0)', pressed: t.c.bgCardHover, fg: t.x.accent, border: undefined },
    danger: { bg: t.c.dangerSurface, pressed: t.c.dangerSurface, fg: t.c.danger, border: undefined },
  }[variant];
  const isDisabled = disabled || loading;
  const height = { sm: 36, md: t.touch.comfortable, lg: 54 }[size];
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      hitSlop={size === 'sm' ? 6 : 0}
      bg={palette.bg}
      pressedBg={palette.pressed}
      style={[
        {
          height,
          paddingHorizontal: size === 'sm' ? t.space[3] : t.space[5],
          borderRadius: size === 'sm' ? t.radius.sm + 2 : t.radius.md,
          borderWidth: palette.border ? 1 : 0,
          borderColor: palette.border,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: t.space[2],
          opacity: isDisabled ? 0.5 : 1,
        },
        variant === 'primary' && !isDisabled ? (t.shadow('sm') as ViewStyle) : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={size === 'sm' ? 16 : 18} color={palette.fg} /> : null}
          <Text numberOfLines={1} style={[textStyle(size === 'sm' ? 'footnote' : 'bodyStrong'), { color: palette.fg, fontFamily: fonts.semibold }]}>
            {title}
          </Text>
        </>
      )}
    </PressableScale>
  );
}

/** Count bubble for unread items. Hidden at 0; shows 99+ above 99. */
export function Badge({ count, style }: { count: number; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  if (!count) return null;
  const label = count > 99 ? '99+' : String(count);
  return (
    <View
      accessible={false}
      style={[
        { minWidth: 18, height: 18, paddingHorizontal: 5, borderRadius: 9, backgroundColor: t.c.danger, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: t.c.bgApp },
        style,
      ]}
    >
      <Text style={{ fontFamily: fonts.bold, fontSize: 10, lineHeight: 12, color: '#fff' }}>{label}</Text>
    </View>
  );
}

/** Round icon button (44 pt target). `badge` adds an unread count to the corner. */
export function IconButton({
  icon,
  label,
  onPress,
  badge = 0,
  variant = 'filled',
  color,
  size = 44,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  badge?: number;
  variant?: 'filled' | 'plain' | 'brand';
  color?: string;
  size?: number;
}) {
  const t = useTheme();
  const bg = variant === 'filled' ? t.c.bgCard : variant === 'brand' ? t.c.brand : 'rgba(0,0,0,0)';
  const pressed = variant === 'brand' ? t.c.brandHover : t.c.bgCardHover;
  const fg = color ?? (variant === 'brand' ? t.c.textOnBrand : t.c.textPrimary);
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={badge ? `${label}, ${badge} unread` : label}
      hitSlop={6}
      bg={bg}
      pressedBg={pressed}
      scaleTo={0.92}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: variant === 'filled' ? 1 : 0,
        borderColor: t.x.hairline,
      }}
    >
      <Ionicons name={icon} size={20} color={fg} />
      {badge ? <Badge count={badge} style={{ position: 'absolute', top: -2, right: -2 }} /> : null}
    </PressableScale>
  );
}

export const TextField = forwardRef<TextInputInstance, TextInputProps & { label: string; error?: string; hint?: string; secureToggle?: boolean; icon?: IconName }>(
  function TextField({ label, error, hint, secureToggle, secureTextEntry, style, icon, ...rest }, ref) {
    const t = useTheme();
    const [focused, setFocused] = useState(false);
    const [hidden, setHidden] = useState(Boolean(secureTextEntry));
    const borderColor = error ? t.c.danger : focused ? t.c.focusRing : t.c.border;
    return (
      <View style={{ gap: t.space[1.5] }}>
        <AppText variant="footnote" tone="secondary" style={{ fontFamily: fonts.semibold }}>
          {label}
        </AppText>
        <View
          style={{
            flexDirection: 'row',
            alignItems: rest.multiline ? 'flex-start' : 'center',
            gap: t.space[2],
            minHeight: t.touch.comfortable + 4,
            borderRadius: t.radius.md,
            borderWidth: focused || error ? 1.5 : 1,
            borderColor,
            backgroundColor: focused ? t.c.bgCard : t.c.bgInput,
            paddingHorizontal: t.space[4],
          }}
        >
          {icon ? <Ionicons name={icon} size={18} color={focused ? t.x.accent : t.c.textMuted} style={rest.multiline ? { marginTop: 14 } : undefined} /> : null}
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
            <Pressable accessibilityRole="button" accessibilityLabel={hidden ? 'Show password' : 'Hide password'} onPress={() => setHidden((h) => !h)} hitSlop={12}>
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

export function Card({
  children,
  style,
  onPress,
  accessibilityLabel,
  variant = 'raised',
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: PressableProps['onPress'];
  accessibilityLabel?: string;
  variant?: 'raised' | 'flat';
}) {
  const t = useTheme();
  const base: ViewStyle = {
    borderRadius: t.radius.xl,
    borderWidth: 1,
    borderColor: t.x.hairline,
    padding: t.space[4],
    ...(variant === 'raised' ? (t.shadow('sm') as ViewStyle) : null),
  };
  const bg = variant === 'raised' ? t.c.bgCard : t.c.bgSurfaceSecondary;
  if (!onPress) return <View style={[base, { backgroundColor: bg }, style]}>{children}</View>;
  return (
    <PressableScale accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} bg={bg} pressedBg={t.c.bgCardHover} scaleTo={0.985} style={[base, style]}>
      {children}
    </PressableScale>
  );
}

function hashName(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function Avatar({ uri, name, size = 40, ring = false }: { uri?: string | null; name?: string | null; size?: number; ring?: boolean }) {
  const t = useTheme();
  const common = { width: size, height: size, borderRadius: size / 2 };
  const ringStyle: ViewStyle | null = ring ? { borderWidth: Math.max(3, size * 0.04), borderColor: t.c.bgApp } : null;
  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={[common, { backgroundColor: t.c.brandSurface }, ringStyle as object]}
        contentFit="cover"
        transition={150}
        accessibilityIgnoresInvertColors
        accessible={false}
      />
    );
  }
  const tone = t.x.avatarTones[hashName(name ?? '?') % t.x.avatarTones.length];
  return (
    <View style={[common, { backgroundColor: tone.bg, alignItems: 'center', justifyContent: 'center' }, ringStyle]} accessible={false}>
      <Text style={{ fontFamily: fonts.bold, color: tone.fg, fontSize: size * 0.36, lineHeight: size * 0.46, letterSpacing: 0.3 }}>{initials(name)}</Text>
    </View>
  );
}

export function Divider({ inset = 0 }: { inset?: number }) {
  const t = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: t.c.border, marginLeft: inset }} />;
}

export function Chip({ label, selected, onPress, icon }: { label: string; selected?: boolean; onPress?: () => void; icon?: IconName }) {
  const t = useTheme();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ selected: Boolean(selected) }}
      onPress={onPress}
      hitSlop={4}
      bg={selected ? t.c.textPrimary : t.c.bgCard}
      pressedBg={selected ? t.c.textPrimary : t.c.bgCardHover}
      scaleTo={0.95}
      style={{
        height: 36,
        paddingHorizontal: t.space[4],
        borderRadius: t.radius.full,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        borderWidth: 1,
        borderColor: selected ? t.c.textPrimary : t.x.hairline,
      }}
    >
      {icon ? <Ionicons name={icon} size={14} color={selected ? t.c.bgApp : t.c.textSecondary} /> : null}
      <Text style={[textStyle('footnote'), { fontFamily: fonts.semibold, color: selected ? t.c.bgApp : t.c.textSecondary }]}>{label}</Text>
    </PressableScale>
  );
}

/** Small static label, e.g. a post's topic. */
export function Tag({ label, tone = 'brand' }: { label: string; tone?: 'brand' | 'neutral' }) {
  const t = useTheme();
  return (
    <View style={{ paddingHorizontal: t.space[2], paddingVertical: 3, borderRadius: t.radius.xs, backgroundColor: tone === 'brand' ? t.c.brandSurface : t.c.bgSurfaceSecondary }}>
      <Text style={[textStyle('caption'), { fontFamily: fonts.semibold, color: tone === 'brand' ? t.x.accent : t.c.textSecondary }]}>{label}</Text>
    </View>
  );
}

/** Two-to-four option switch with a sliding indicator. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: {
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (v: T) => void;
  accessibilityLabel: string;
}) {
  const t = useTheme();
  const reduce = useReducedMotion();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const segment = width ? (width - 8) / options.length : 0;
  const x = useSharedValue(index * segment);
  useEffect(() => {
    x.value = reduce ? index * segment : withSpring(index * segment, SPRING);
  }, [index, segment, reduce, x]);
  const indicator = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      style={{ flexDirection: 'row', padding: 4, borderRadius: t.radius.md, backgroundColor: t.c.bgSurfaceSecondary, borderWidth: 1, borderColor: t.x.hairline }}
    >
      {segment ? (
        <Animated.View
          style={[
            { position: 'absolute', top: 4, bottom: 4, left: 4, width: segment, borderRadius: t.radius.sm, backgroundColor: t.c.bgCard, ...(t.shadow('sm') as object) },
            indicator,
          ]}
        />
      ) : null}
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(o.value)}
            style={{ flex: 1, height: 36, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 }}
          >
            <Text style={[textStyle('footnote'), { fontFamily: fonts.semibold, color: selected ? t.c.textPrimary : t.c.textMuted }]}>{o.label}</Text>
            {o.count != null ? <Text style={[textStyle('caption'), { color: t.c.textMuted }]}>{o.count}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Settings-style grouped list. */
export function ListGroup({ title, children, footer }: { title?: string; children: React.ReactNode; footer?: string }) {
  const t = useTheme();
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={{ gap: t.space[2] }}>
      {title ? (
        <AppText variant="overline" tone="muted" style={{ paddingHorizontal: t.space[1] }}>
          {title}
        </AppText>
      ) : null}
      <View style={{ borderRadius: t.radius.xl, backgroundColor: t.c.bgCard, borderWidth: 1, borderColor: t.x.hairline, overflow: 'hidden' }}>
        {items.map((child, i) => (
          <React.Fragment key={i}>
            {i > 0 ? <Divider inset={60} /> : null}
            {child}
          </React.Fragment>
        ))}
      </View>
      {footer ? (
        <AppText variant="footnote" tone="muted" style={{ paddingHorizontal: t.space[1] }}>
          {footer}
        </AppText>
      ) : null}
    </View>
  );
}

export function ListRow({
  icon,
  iconColor,
  title,
  subtitle,
  value,
  onPress,
  destructive,
  accessory = onPress ? 'chevron' : 'none',
  selected,
}: {
  icon?: IconName;
  iconColor?: string;
  title: string;
  subtitle?: string;
  value?: string;
  onPress?: () => void;
  destructive?: boolean;
  accessory?: 'chevron' | 'external' | 'check' | 'none';
  selected?: boolean;
}) {
  const t = useTheme();
  const tint = destructive ? t.c.danger : iconColor ?? t.x.accent;
  const content = (
    <>
      {icon ? (
        <View style={{ width: 32, height: 32, borderRadius: t.radius.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: destructive ? t.c.dangerSurface : t.c.brandSurface }}>
          <Ionicons name={icon} size={17} color={tint} />
        </View>
      ) : null}
      <View style={{ flex: 1, minWidth: 0 }}>
        <AppText variant="bodyStrong" tone={destructive ? 'danger' : 'primary'} numberOfLines={1}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="footnote" tone="muted" numberOfLines={2}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {value ? (
        <AppText variant="footnote" tone="muted" numberOfLines={1}>
          {value}
        </AppText>
      ) : null}
      {accessory === 'chevron' ? <Ionicons name="chevron-forward" size={17} color={t.c.textMuted} /> : null}
      {accessory === 'external' ? <Ionicons name="open-outline" size={16} color={t.c.textMuted} /> : null}
      {accessory === 'check' && selected ? <Ionicons name="checkmark" size={20} color={t.x.accent} /> : null}
    </>
  );
  const rowStyle: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: t.space[3], minHeight: 56, paddingHorizontal: t.space[4], paddingVertical: t.space[3] };
  if (!onPress) return <View style={rowStyle}>{content}</View>;
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole={accessory === 'check' ? 'radio' : 'button'}
      accessibilityState={accessory === 'check' ? { checked: !!selected } : undefined}
      accessibilityLabel={[title, subtitle, value].filter(Boolean).join(', ')}
      bg={t.c.bgCard}
      pressedBg={t.c.bgCardHover}
      scaleTo={1}
      style={rowStyle}
    >
      {content}
    </PressableScale>
  );
}

/**
 * Fades and rises list items into place on first render (40 ms stagger, first 9 items only).
 * Driven by an explicit shared value rather than a layout animation, so the end state is
 * always fully visible even if the animation is interrupted or the list re-mounts.
 */
export function EnterItem({ index, children }: { index: number; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  const skip = reduce || index > 8;
  const v = useSharedValue(skip ? 1 : 0);
  useEffect(() => {
    if (!skip) v.value = withDelay(index * 40, withTiming(1, { duration: 280, easing: Easing.out(Easing.cubic) }));
  }, [index, skip, v]);
  const style = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ translateY: (1 - v.value) * 8 }] }));
  if (skip) return <>{children}</>;
  return <Animated.View style={style}>{children}</Animated.View>;
}

/** Pulsing placeholder block. */
export function Skeleton({ width, height, radius, style }: { width?: ViewStyle['width']; height: number; radius?: number; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  const reduce = useReducedMotion();
  const o = useSharedValue(1);
  useEffect(() => {
    if (!reduce) o.value = withRepeat(withSequence(withTiming(0.45, { duration: 700 }), withTiming(1, { duration: 700 })), -1);
  }, [o, reduce]);
  const anim = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[{ width: width ?? '100%', height, borderRadius: radius ?? t.radius.sm, backgroundColor: t.x.skeleton }, anim, style]} />;
}

export function PostSkeleton() {
  const t = useTheme();
  return (
    <Card style={{ gap: t.space[3] }}>
      <View style={{ flexDirection: 'row', gap: t.space[3], alignItems: 'center' }}>
        <Skeleton width={42} height={42} radius={21} />
        <View style={{ flex: 1, gap: 6 }}>
          <Skeleton width="45%" height={12} />
          <Skeleton width="30%" height={10} />
        </View>
      </View>
      <Skeleton height={12} />
      <Skeleton width="85%" height={12} />
      <Skeleton width="60%" height={12} />
    </Card>
  );
}

export function RowSkeleton({ count = 6 }: { count?: number }) {
  const t = useTheme();
  return (
    <View accessibilityRole="progressbar" accessibilityLabel="Loading" style={{ paddingHorizontal: t.space[4], gap: t.space[5], paddingTop: t.space[3] }}>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: t.space[3], alignItems: 'center' }}>
          <Skeleton width={48} height={48} radius={24} />
          <View style={{ flex: 1, gap: 8 }}>
            <Skeleton width="50%" height={12} />
            <Skeleton width="80%" height={10} />
          </View>
        </View>
      ))}
    </View>
  );
}

function StateBlock({ icon, title, body, action }: { icon: IconName; title: string; body?: string; action?: React.ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: t.space[12], paddingHorizontal: t.space[8], gap: t.space[3] }}>
      <View style={{ width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: t.c.brandSurface, marginBottom: t.space[2] }}>
        <View style={{ width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: t.c.brandSurfaceStrong }}>
          <Ionicons name={icon} size={28} color={t.x.accent} />
        </View>
      </View>
      <AppText variant="title3" style={{ textAlign: 'center' }}>
        {title}
      </AppText>
      {body ? (
        <AppText tone="secondary" style={{ textAlign: 'center', maxWidth: 300 }}>
          {body}
        </AppText>
      ) : null}
      {action ? <View style={{ marginTop: t.space[3] }}>{action}</View> : null}
    </View>
  );
}

export function EmptyState(props: { icon?: IconName; title: string; body?: string; action?: React.ReactNode }) {
  return <StateBlock icon={props.icon ?? 'sparkles-outline'} {...props} />;
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return <StateBlock icon="cloud-offline-outline" title="Couldn't load this" body={message} action={onRetry ? <Button title="Try again" variant="secondary" icon="refresh" onPress={onRetry} /> : undefined} />;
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
