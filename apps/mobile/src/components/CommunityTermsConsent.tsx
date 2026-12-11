import React, { useEffect, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from './ui';
import { supabase } from '@/lib/supabase';
import { env } from '@/lib/env';
import { useAuth } from '@/providers/AuthProvider';
import { useTheme } from '@/theme';

/**
 * One-time, explicit acceptance of the Terms and Community Guidelines before a member can post
 * (Google Play UGC policy; Apple 1.2). Stored on the member's profile
 * (profiles.community_terms_accepted_at); the database also refuses stories without it.
 *
 * Returns `{ needed, checked, element, record }`: render `element` when `needed`, block posting
 * until `checked`, and call `record()` before the first post.
 */
export function useCommunityTerms() {
  const t = useTheme();
  const { user } = useAuth();
  const [needed, setNeeded] = useState<boolean | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase
      .from('profiles')
      .select('community_terms_accepted_at')
      .eq('id', user.id)
      .maybeSingle()
      // Column missing (migration not deployed yet): skip the client step; the database enforces it once deployed.
      .then(({ data, error }) => setNeeded(error ? false : !(data as { community_terms_accepted_at?: string | null } | null)?.community_terms_accepted_at), () => setNeeded(false));
  }, [user]);

  const record = async () => {
    if (!needed || !user) return;
    const { error } = await supabase.from('profiles').update({ community_terms_accepted_at: new Date().toISOString() }).eq('id', user.id);
    if (error) throw error;
    setNeeded(false);
  };

  const element = needed ? (
    <Pressable
      onPress={() => setChecked((c) => !c)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel="I agree to the SINC Terms and Community Guidelines"
      style={{ flexDirection: 'row', gap: t.space[3], alignItems: 'flex-start', padding: t.space[3], borderRadius: t.radius.md, borderWidth: 1, borderColor: checked ? t.c.brand : t.c.border, backgroundColor: checked ? t.c.brandSurface : t.c.bgCard }}
    >
      <Ionicons name={checked ? 'checkbox' : 'square-outline'} size={22} color={checked ? t.x.accent : t.c.textMuted} />
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="bodyStrong">I agree to the Terms and Community Guidelines</AppText>
        <AppText variant="footnote" tone="secondary">
          No harassment, hate, sexual content, violence or spam. Content that breaks the rules is removed and repeat offenders lose access.{' '}
          {env.webUrl ? (
            <AppText variant="footnote" tone="brand" onPress={() => Linking.openURL(`${env.webUrl}/terms`)}>
              Read the terms
            </AppText>
          ) : null}
        </AppText>
      </View>
    </Pressable>
  ) : null;

  return { needed: needed === true, loading: needed === null, checked, element, record };
}
