import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Appearance, Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { supabase } from '@/lib/supabase';

export type AppearancePreference = 'system' | 'light' | 'dark';
const KEY = 'sinc.appearance';

/** Device-local preference store. Not secret, but SecureStore is already a dependency and works offline. */
const store = {
  get: async (): Promise<string | null> => {
    if (Platform.OS === 'web') return typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY);
    return SecureStore.getItemAsync(KEY);
  },
  set: async (v: string) => {
    if (Platform.OS === 'web') return void (typeof localStorage !== 'undefined' && localStorage.setItem(KEY, v));
    await SecureStore.setItemAsync(KEY, v);
  },
};

type Api = {
  preference: AppearancePreference;
  setPreference: (p: AppearancePreference) => void;
  /** Called by AppearanceSync when the signed-in account changes. */
  bindAccount: (userId: string | null) => void;
};
const Ctx = createContext<Api>({ preference: 'system', setPreference: () => {}, bindAccount: () => {} });
const isPref = (v: unknown): v is AppearancePreference => v === 'system' || v === 'light' || v === 'dark';

/**
 * Lets members pick Light, Dark or System in Settings. The choice is saved on the device
 * and applied with Appearance.setColorScheme, so native controls (alerts, keyboards,
 * the status bar) switch with the app.
 */
export function AppearanceProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPref] = useState<AppearancePreference>('system');

  useEffect(() => {
    store
      .get()
      .then((v) => {
        if (v === 'light' || v === 'dark') {
          setPref(v);
          Appearance.setColorScheme?.(v);
        }
      })
      .catch(() => {});
  }, []);

  const account = React.useRef<string | null>(null);

  const apply = useCallback((p: AppearancePreference) => {
    setPref(p);
    Appearance.setColorScheme?.(p === 'system' ? 'auto' : p);
    store.set(p).catch(() => {});
  }, []);

  // A change made here is also saved to the account (profiles.appearance), so the website follows.
  const setPreference = useCallback(
    (p: AppearancePreference) => {
      apply(p);
      if (account.current) supabase.from('profiles').update({ appearance: p }).eq('id', account.current).then(() => undefined, () => undefined);
    },
    [apply],
  );

  // On sign-in the account's saved choice wins (it may have been changed on the website).
  const bindAccount = useCallback(
    (userId: string | null) => {
      account.current = userId;
      if (!userId) return;
      supabase
        .from('profiles')
        .select('appearance')
        .eq('id', userId)
        .maybeSingle()
        .then(({ data }) => {
          const saved = (data as { appearance?: unknown } | null)?.appearance;
          if (isPref(saved)) apply(saved);
        }, () => undefined);
    },
    [apply],
  );

  const value = useMemo(() => ({ preference, setPreference, bindAccount }), [preference, setPreference, bindAccount]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useAppearance = () => useContext(Ctx);

/** Mount inside AuthProvider: links the theme preference to the signed-in account. */
export function AppearanceSync({ userId }: { userId: string | null }) {
  const { bindAccount } = useAppearance();
  useEffect(() => {
    bindAccount(userId);
  }, [userId, bindAccount]);
  return null;
}
