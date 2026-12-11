import { AppState, Platform } from 'react-native';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@sinc/shared';
import { env } from './env';
import { secureSessionStorage } from './secureStorage';

/**
 * The same Supabase project (auth, Postgres + RLS, storage, realtime) as the website.
 * Only the public anon key ships in the app; all authorization is enforced by RLS.
 */
export const supabase = createClient<Database>(
  env.supabaseUrl || 'https://not-configured.invalid',
  env.supabaseAnonKey || 'not-configured',
  {
    auth: {
      storage: Platform.OS === 'web' ? undefined : secureSessionStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
      flowType: 'pkce',
    },
  },
);

// Refresh tokens only while the app is in the foreground (Supabase + Expo guidance).
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
