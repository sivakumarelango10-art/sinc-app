import React, { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { Tabs } from 'expo-router';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { fonts, useTheme } from '@/theme';
import type { IconName } from './ui';

type TabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

export const TAB_ICONS: Record<string, [IconName, IconName]> = {
  index: ['home', 'home-outline'],
  domains: ['planet', 'planet-outline'],
  messages: ['chatbubbles', 'chatbubbles-outline'],
  search: ['search', 'search-outline'],
  profile: ['person-circle', 'person-circle-outline'],
};

function TabItem({ label, focused, icons, onPress, onLongPress, badge }: { label: string; focused: boolean; icons: [IconName, IconName]; onPress: () => void; onLongPress: () => void; badge?: number | string }) {
  const t = useTheme();
  const reduce = useReducedMotion();
  const v = useSharedValue(focused ? 1 : 0);
  useEffect(() => {
    v.value = reduce ? (focused ? 1 : 0) : focused ? withSpring(1, { damping: 16, stiffness: 260 }) : withTiming(0, { duration: 150 });
  }, [focused, reduce, v]);
  const pill = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ scaleX: 0.6 + 0.4 * v.value }] }));
  const color = focused ? t.x.accent : t.c.textMuted;
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={badge ? `${label}, ${badge} new` : label}
      onPress={onPress}
      onLongPress={onLongPress}
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 8, paddingBottom: 4, gap: 3, minHeight: 52 }}
    >
      <View style={{ width: 56, height: 30, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={[{ position: 'absolute', inset: 0, borderRadius: 15, backgroundColor: t.c.brandSurface }, pill]} />
        <Ionicons name={focused ? icons[0] : icons[1]} size={21} color={color} />
        {badge ? (
          <View style={{ position: 'absolute', top: 0, right: 10, minWidth: 16, height: 16, paddingHorizontal: 4, borderRadius: 8, backgroundColor: t.c.danger, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#fff', fontFamily: fonts.bold, fontSize: 9 }}>{badge}</Text>
          </View>
        ) : null}
      </View>
      <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={{ fontFamily: focused ? fonts.bold : fonts.medium, fontSize: 11, color }}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Bottom navigation: docked, frosted chrome, an animated pill marks the current tab. */
export function TabBar({ state, descriptors, emitter, navigateToTab }: TabBarProps) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: 'row',
        backgroundColor: t.x.chrome,
        borderTopWidth: 1,
        borderTopColor: t.x.hairline,
        paddingBottom: Math.max(insets.bottom, 8),
        paddingHorizontal: t.space[1],
      }}
    >
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const focused = state.index === index;
        const label = typeof options.title === 'string' ? options.title : route.name;
        return (
          <TabItem
            key={route.key}
            label={label}
            focused={focused}
            badge={options.tabBarBadge}
            icons={TAB_ICONS[route.name] ?? ['ellipse', 'ellipse-outline']}
            onPress={() => {
              const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) {
                Haptics.selectionAsync().catch(() => {});
                navigateToTab(route.key);
              }
            }}
            onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
          />
        );
      })}
    </View>
  );
}
