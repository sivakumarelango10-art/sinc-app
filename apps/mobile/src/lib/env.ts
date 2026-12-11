/** Public runtime configuration. EXPO_PUBLIC_* values are inlined at build time. */
const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const env = {
  supabaseUrl: url,
  supabaseAnonKey: anonKey,
  webUrl: process.env.EXPO_PUBLIC_WEB_URL ?? '',
  isConfigured: Boolean(url && anonKey),
};
