import * as SecureStore from 'expo-secure-store';

/**
 * Supabase auth storage backed by the iOS Keychain / Android Keystore.
 *
 * SecureStore values are limited to ~2 KB, and a Supabase session (access + refresh
 * token + user) is larger, so values are split into chunks. Every chunk lives in
 * secure storage; nothing about the session is written to plain AsyncStorage.
 */
const CHUNK_SIZE = 1800;
const OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

// SecureStore keys may only contain alphanumerics, ".", "-" and "_".
const safeKey = (key: string) => key.replace(/[^A-Za-z0-9._-]/g, '_');
const countKey = (key: string) => `${safeKey(key)}.chunks`;
const chunkKey = (key: string, i: number) => `${safeKey(key)}.${i}`;

async function removeChunks(key: string): Promise<void> {
  const raw = await SecureStore.getItemAsync(countKey(key), OPTIONS);
  const count = raw ? Number(raw) : 0;
  await Promise.all(Array.from({ length: count }, (_, i) => SecureStore.deleteItemAsync(chunkKey(key, i), OPTIONS)));
  await SecureStore.deleteItemAsync(countKey(key), OPTIONS);
}

export const secureSessionStorage = {
  async getItem(key: string): Promise<string | null> {
    const raw = await SecureStore.getItemAsync(countKey(key), OPTIONS);
    if (!raw) return null;
    const count = Number(raw);
    const parts = await Promise.all(Array.from({ length: count }, (_, i) => SecureStore.getItemAsync(chunkKey(key, i), OPTIONS)));
    if (parts.some((p) => p == null)) {
      // Partial write (e.g. app killed mid-save): treat as signed out rather than crash.
      await removeChunks(key);
      return null;
    }
    return parts.join('');
  },
  async setItem(key: string, value: string): Promise<void> {
    await removeChunks(key);
    const chunks = value.match(new RegExp(`[\\s\\S]{1,${CHUNK_SIZE}}`, 'g')) ?? [''];
    await Promise.all(chunks.map((c, i) => SecureStore.setItemAsync(chunkKey(key, i), c, OPTIONS)));
    await SecureStore.setItemAsync(countKey(key), String(chunks.length), OPTIONS);
  },
  async removeItem(key: string): Promise<void> {
    await removeChunks(key);
  },
};
