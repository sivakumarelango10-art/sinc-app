/**
 * Splits large values across several keys of a small key-value store.
 * Dependency-free so it can be unit tested with plain Node.
 */
export interface KeyValueStore {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
}

export interface AuthStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

// SecureStore keys may only contain alphanumerics, ".", "-" and "_".
export const safeKey = (key: string) => key.replace(/[^A-Za-z0-9._-]/g, '_');

export function createChunkedStorage(store: KeyValueStore, chunkSize = 1800): AuthStorage {
  const countKey = (key: string) => `${safeKey(key)}.chunks`;
  const chunkKey = (key: string, i: number) => `${safeKey(key)}.${i}`;

  async function removeChunks(key: string): Promise<void> {
    const raw = await store.getItemAsync(countKey(key));
    const count = raw ? Number(raw) : 0;
    await Promise.all(Array.from({ length: count }, (_, i) => store.deleteItemAsync(chunkKey(key, i))));
    await store.deleteItemAsync(countKey(key));
  }

  return {
    async getItem(key) {
      const raw = await store.getItemAsync(countKey(key));
      if (!raw) return null;
      const count = Number(raw);
      if (!Number.isInteger(count) || count < 0) {
        await removeChunks(key);
        return null;
      }
      const parts = await Promise.all(Array.from({ length: count }, (_, i) => store.getItemAsync(chunkKey(key, i))));
      if (parts.some((p) => p == null)) {
        // Partial write (e.g. app killed mid-save): treat as signed out rather than crash.
        await removeChunks(key);
        return null;
      }
      return parts.join('');
    },
    async setItem(key, value) {
      await removeChunks(key);
      const chunks: string[] = [];
      for (let i = 0; i < value.length; i += chunkSize) chunks.push(value.slice(i, i + chunkSize));
      if (chunks.length === 0) chunks.push('');
      await Promise.all(chunks.map((c, i) => store.setItemAsync(chunkKey(key, i), c)));
      // The count is written last, so a reader never sees a count without its chunks.
      await store.setItemAsync(countKey(key), String(chunks.length));
    },
    async removeItem(key) {
      await removeChunks(key);
    },
  };
}
