import * as SecureStore from 'expo-secure-store';
import { createChunkedStorage } from './chunkedStorage';

/**
 * Supabase auth storage backed by the iOS Keychain / Android Keystore.
 *
 * SecureStore values are limited to ~2 KB, and a Supabase session (access + refresh
 * token + user) is larger, so values are split into chunks. Every chunk lives in
 * secure storage; nothing about the session is written to plain AsyncStorage.
 */
const OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

export const secureSessionStorage = createChunkedStorage({
  getItemAsync: (key) => SecureStore.getItemAsync(key, OPTIONS),
  setItemAsync: (key, value) => SecureStore.setItemAsync(key, value, OPTIONS),
  deleteItemAsync: (key) => SecureStore.deleteItemAsync(key, OPTIONS),
});
