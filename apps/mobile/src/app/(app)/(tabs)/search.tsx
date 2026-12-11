import React, { useEffect, useState } from 'react';
import { FlatList, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SearchField } from '@/components/SearchField';
import { AppText, Avatar, Divider, EmptyState, EnterItem, ErrorState, PressableScale, RowSkeleton } from '@/components/ui';
import { fetchNewMembers, searchProfiles, type Author } from '@/features/api';
import { useAuth } from '@/providers/AuthProvider';
import { friendlyError } from '@/lib/errors';
import { contentFrame, useTheme } from '@/theme';

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return v;
}

function PersonRow({ item, index }: { item: Author; index: number }) {
  const t = useTheme();
  return (
    <EnterItem index={index}>
      <PressableScale
        onPress={() => router.push({ pathname: '/user/[id]', params: { id: item.id } })}
        accessibilityRole="link"
        accessibilityLabel={`${item.name}, @${item.username}${item.role ? `, ${item.role}` : ''}`}
        bg={t.c.bgApp}
        pressedBg={t.c.bgCardHover}
        scaleTo={1}
        style={{ flexDirection: 'row', gap: t.space[3], alignItems: 'center', paddingHorizontal: t.space[4], paddingVertical: t.space[3] }}
      >
        <Avatar uri={item.avatar_url} name={item.name} size={46} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <AppText variant="bodyStrong" numberOfLines={1}>
            {item.name}
          </AppText>
          <AppText variant="footnote" tone="muted" numberOfLines={1}>
            @{item.username}
            {item.role ? ` · ${item.role}` : ''}
          </AppText>
        </View>
        <Ionicons name="chevron-forward" size={17} color={t.c.textMuted} />
      </PressableScale>
    </EnterItem>
  );
}

export default function Search() {
  const t = useTheme();
  const { user } = useAuth();
  const [term, setTerm] = useState('');
  const debounced = useDebounced(term.trim(), 300);
  const searching = debounced.length >= 2;
  const q = useQuery({ queryKey: ['search', debounced], queryFn: () => searchProfiles(debounced, user!.id), enabled: searching && !!user });
  const fresh = useQuery({ queryKey: ['members', 'new'], queryFn: () => fetchNewMembers(user!.id), enabled: !!user && !searching, staleTime: 60_000 });
  const active = searching ? q : fresh;

  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title="Search" subtitle="Find members by name or username">
        <View style={{ paddingHorizontal: t.space[4], paddingBottom: t.space[3] }}>
          <SearchField value={term} onChangeText={setTerm} placeholder="Search people" accessibilityLabel="Search people" />
        </View>
      </ScreenHeader>
      {active.isPending ? (
        <RowSkeleton count={5} />
      ) : active.isError ? (
        <ErrorState message={friendlyError(active.error)} onRetry={() => active.refetch()} />
      ) : (
        <FlatList
          data={active.data}
          keyExtractor={(p) => p.id}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={{ ...contentFrame, flexGrow: 1, paddingBottom: t.space[6] }}
          ItemSeparatorComponent={() => <Divider inset={74} />}
          ListHeaderComponent={
            <AppText variant="overline" tone="muted" style={{ paddingHorizontal: t.space[4], paddingTop: t.space[2], paddingBottom: t.space[1] }}>
              {searching ? `Results for “${debounced}”` : 'New to SINC'}
            </AppText>
          }
          renderItem={({ item, index }) => <PersonRow item={item} index={index} />}
          ListEmptyComponent={
            searching ? (
              <EmptyState icon="search-outline" title="No matches" body={`Nobody matches “${debounced}”. Try a shorter name or a username.`} />
            ) : (
              <EmptyState icon="people-outline" title="Find your people" body="Search members by name or username." />
            )
          }
        />
      )}
    </View>
  );
}
