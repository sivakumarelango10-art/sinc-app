// Runs with plain Node (>= 22.18) via built-in TypeScript type stripping.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createChunkedStorage, safeKey } from '../src/lib/chunkedStorage.ts';
import { friendlyError } from '../src/lib/errors.ts';

function memoryStore() {
  const map = new Map();
  return {
    map,
    async getItemAsync(k) { return map.has(k) ? map.get(k) : null; },
    async setItemAsync(k, v) {
      assert.match(k, /^[A-Za-z0-9._-]+$/, `invalid SecureStore key: ${k}`);
      assert.ok(v.length <= 1800, 'chunk exceeds limit');
      map.set(k, v);
    },
    async deleteItemAsync(k) { map.delete(k); },
  };
}

test('round-trips a session larger than one chunk', async () => {
  const store = memoryStore();
  const s = createChunkedStorage(store);
  const session = JSON.stringify({ access_token: 'a'.repeat(3000), refresh_token: 'r'.repeat(500), user: { id: 'u' } });
  await s.setItem('sb-abc-auth-token', session);
  assert.equal(await s.getItem('sb-abc-auth-token'), session);
  assert.equal(store.map.get('sb-abc-auth-token.chunks'), String(Math.ceil(session.length / 1800)));
});

test('overwriting with a shorter value removes stale chunks', async () => {
  const store = memoryStore();
  const s = createChunkedStorage(store);
  await s.setItem('k', 'x'.repeat(5000));
  await s.setItem('k', 'short');
  assert.equal(await s.getItem('k'), 'short');
  assert.deepEqual([...store.map.keys()].sort(), ['k.0', 'k.chunks']);
});

test('a missing chunk is treated as signed out and cleaned up', async () => {
  const store = memoryStore();
  const s = createChunkedStorage(store);
  await s.setItem('k', 'y'.repeat(4000));
  store.map.delete('k.1');
  assert.equal(await s.getItem('k'), null);
  assert.equal(store.map.size, 0);
});

test('removeItem deletes every chunk; unknown keys return null', async () => {
  const store = memoryStore();
  const s = createChunkedStorage(store);
  await s.setItem('k', 'z'.repeat(2000));
  await s.removeItem('k');
  assert.equal(store.map.size, 0);
  assert.equal(await s.getItem('nope'), null);
});

test('keys are sanitised for SecureStore', () => {
  assert.equal(safeKey('sb-x:auth/token'), 'sb-x_auth_token');
});

test('friendlyError maps common Supabase errors to plain language', () => {
  assert.match(friendlyError({ message: 'Invalid login credentials' }), /do not match/);
  assert.match(friendlyError({ message: 'TypeError: Network request failed' }), /offline/);
  assert.match(friendlyError({ message: 'new row violates row-level security policy' }), /permission/);
  assert.equal(friendlyError(null), 'Something went wrong. Please try again.');
  assert.equal(friendlyError({ message: 'x'.repeat(200) }, 'fallback'), 'fallback');
});
