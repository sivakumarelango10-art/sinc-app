// Helpers for scripts and tests that talk to the LOCAL Supabase stack only.
// Keys are read from `supabase status` at runtime and never printed or written to tracked files.
import { execSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

export function getLocalStack() {
  let status;
  try {
    status = JSON.parse(execSync('npx supabase status -o json', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
  } catch {
    throw new Error('Local Supabase stack is not running. Start it with `npm run db:start`.');
  }
  const url = status.API_URL;
  if (!url || !/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(url)) {
    throw new Error('Refusing to run: the Supabase API URL is not a local address.');
  }
  return {
    url,
    anonKey: status.ANON_KEY || status.PUBLISHABLE_KEY,
    serviceKey: status.SERVICE_ROLE_KEY || status.SECRET_KEY,
    functionsUrl: status.FUNCTIONS_URL,
  };
}

export function adminClient(stack = getLocalStack()) {
  return createClient(stack.url, stack.serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
}

export function anonClient(stack = getLocalStack()) {
  return createClient(stack.url, stack.anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** A fresh random password for a local test account. */
export const randomPassword = () => `Lx-${randomBytes(18).toString('base64url')}9a`;

/**
 * Creates the user if missing, or resets its password, and returns { id, password }.
 * Passwords are random per call, so nothing reusable is ever stored in the repository.
 */
export async function ensureUser(admin, email, fullName) {
  const password = randomPassword();
  const { data: list, error: listError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (listError) throw listError;
  const existing = list.users.find((u) => u.email === email);
  if (existing) {
    const { error } = await admin.auth.admin.updateUserById(existing.id, { password });
    if (error) throw error;
    return { id: existing.id, password };
  }
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (error) throw error;
  return { id: data.user.id, password };
}

/** Signs in as a local test user and returns an authenticated client. */
export async function signedInClient(stack, email, password) {
  const client = anonClient(stack);
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return client;
}
