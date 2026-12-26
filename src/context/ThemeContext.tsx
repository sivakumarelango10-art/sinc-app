'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

export type ThemeMode = 'light' | 'dark' | 'system';
export type EffectiveTheme = 'light' | 'dark';

export interface ThemeContextType {
  theme: ThemeMode;
  effectiveTheme: EffectiveTheme;
  resolvedTheme: EffectiveTheme;
  setTheme: (newTheme: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'dark',
  effectiveTheme: 'dark',
  resolvedTheme: 'dark',
  setTheme: () => {}
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('sinc_theme') as ThemeMode | null;
      if (saved && ['light', 'dark', 'system'].includes(saved)) {
        return saved;
      }
    }
    return 'dark'; // Midnight Navy is default
  });

  const [systemPreference, setSystemPreference] = useState<EffectiveTheme>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'dark';
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => {
      setSystemPreference(e.matches ? 'dark' : 'light');
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const effectiveTheme: EffectiveTheme = theme === 'system' ? systemPreference : theme;

  useEffect(() => {
    if (typeof document === 'undefined') return;

    const root = document.documentElement;
    root.setAttribute('data-theme', effectiveTheme);
    root.classList.remove('theme-light', 'theme-dark');
    root.classList.add(`theme-${effectiveTheme}`);
    // Native controls (date pickers, scrollbars, checkboxes) follow this, not data-theme.
    root.style.colorScheme = effectiveTheme;

    // Update meta theme-color for mobile browsers
    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', effectiveTheme === 'dark' ? '#0B1017' : '#F4F7FB');
    }
  }, [effectiveTheme]);

  // The choice follows the account (profiles.appearance), so web and the mobile app match.
  // On sign-in the saved account value wins; changes here are written back.
  const { user } = useAuth();
  const userId = (user as { id?: string } | null)?.id;
  useEffect(() => {
    if (!userId || !isSupabaseConfigured) return;
    let cancelled = false;
    supabase
      .from('profiles')
      .select('appearance')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => {
        const saved = (data as { appearance?: string } | null)?.appearance as ThemeMode | undefined;
        if (cancelled || !saved || !['light', 'dark', 'system'].includes(saved)) return;
        setThemeState(saved);
        try {
          localStorage.setItem('sinc_theme', saved);
        } catch {
          /* private mode */
        }
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const setTheme = (newTheme: ThemeMode) => {
    if (!['light', 'dark', 'system'].includes(newTheme)) return;
    setThemeState(newTheme);
    try {
      localStorage.setItem('sinc_theme', newTheme);
    } catch (e) {
      console.warn('Unable to persist theme to localStorage', e);
    }
    if (userId && isSupabaseConfigured) {
      supabase.from('profiles').update({ appearance: newTheme }).eq('id', userId).then(({ error }) => {
        if (error) console.warn('[Theme] could not save appearance to the account', error.message);
      });
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, effectiveTheme, resolvedTheme: effectiveTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextType {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
