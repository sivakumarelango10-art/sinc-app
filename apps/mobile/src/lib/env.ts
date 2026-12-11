/** Public runtime configuration. EXPO_PUBLIC_* values are inlined at build time. */
const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
// Publishable key (sb_publishable_...) or legacy anon key; both are public and RLS protects the data.
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

export const env = {
  supabaseUrl: url,
  supabaseAnonKey: anonKey,
  webUrl: process.env.EXPO_PUBLIC_WEB_URL ?? '',
  isConfigured: Boolean(url && anonKey),
};
