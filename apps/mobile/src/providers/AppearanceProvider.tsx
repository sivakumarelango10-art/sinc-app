import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Appearance, Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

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

const Ctx = createContext<{ preference: AppearancePreference; setPreference: (p: AppearancePreference) => void }>({
  preference: 'system',
  setPreference: () => {},
});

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

  const setPreference = useCallback((p: AppearancePreference) => {
    setPref(p);
    Appearance.setColorScheme?.(p === 'system' ? 'auto' : p);
    store.set(p).catch(() => {});
  }, []);

  const value = useMemo(() => ({ preference, setPreference }), [preference, setPreference]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useAppearance = () => useContext(Ctx);
