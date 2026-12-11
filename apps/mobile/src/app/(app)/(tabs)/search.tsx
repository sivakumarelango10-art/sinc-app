import React, { useEffect, useState } from 'react';
import { FlatList, Pressable, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { ScreenHeader } from '@/components/ScreenHeader';
import { AppText, Avatar, Divider, EmptyState, ErrorState, LoadingState } from '@/components/ui';
import { searchProfiles } from '@/features/api';
import { useAuth } from '@/providers/AuthProvider';
import { friendlyError } from '@/lib/errors';
import { textStyle, useTheme } from '@/theme';

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return v;
}

export default function Search() {
  const t = useTheme();
  const { user } = useAuth();
  const [term, setTerm] = useState('');
  const debounced = useDebounced(term.trim(), 300);
  const q = useQuery({ queryKey: ['search', debounced], queryFn: () => searchProfiles(debounced, user!.id), enabled: debounced.length >= 2 && !!user });

  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title="Search" />
      <View style={{ paddingHorizontal: t.space[4], paddingBottom: t.space[3] }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space[2], height: 46, borderRadius: t.radius.md, backgroundColor: t.c.bgInput, borderWidth: 1, borderColor: t.c.border, paddingHorizontal: t.space[3] }}>
          <Ionicons name="search" size={18} color={t.c.textMuted} />
          <TextInput
            value={term}
            onChangeText={setTerm}
            placeholder="Search people by name or username"
            placeholderTextColor={t.c.textMuted}
            accessibilityLabel="Search people"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            style={[textStyle('body'), { flex: 1, color: t.c.textPrimary }]}
          />
          {term ? (
            <Pressable onPress={() => setTerm('')} accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={10}>
              <Ionicons name="close-circle" size={18} color={t.c.textMuted} />
            </Pressable>
          ) : null}
        </View>
      </View>
      {debounced.length < 2 ? (
        <EmptyState icon="people-outline" title="Find your people" body="Search members by name or username." />
      ) : q.isPending ? (
        <LoadingState label="Searching" />
      ) : q.isError ? (
        <ErrorState message={friendlyError(q.error)} onRetry={() => q.refetch()} />
      ) : (
        <FlatList
          data={q.data}
          keyExtractor={(p) => p.id}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          ItemSeparatorComponent={() => <Divider inset={72} />}
          renderItem={({ item }) => (
            <Pressable onPress={() => router.push({ pathname: '/user/[id]', params: { id: item.id } })} accessibilityRole="link" accessibilityLabel={item.name} style={({ pressed }) => ({ flexDirection: 'row', gap: t.space[3], alignItems: 'center', paddingHorizontal: t.space[4], paddingVertical: t.space[3], backgroundColor: pressed ? t.c.bgCardHover : 'transparent' })}>
              <Avatar uri={item.avatar_url} name={item.name} size={44} />
              <View style={{ flex: 1 }}>
                <AppText variant="bodyStrong" numberOfLines={1}>{item.name}</AppText>
                <AppText variant="footnote" tone="muted" numberOfLines={1}>@{item.username}{item.role ? ` · ${item.role}` : ''}</AppText>
              </View>
            </Pressable>
          )}
          ListEmptyComponent={<EmptyState icon="search-outline" title="No matches" body={`Nobody matches “${debounced}”.`} />}
        />
      )}
    </View>
  );
}
