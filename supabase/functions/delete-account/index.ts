// Supabase Edge Function: delete-account
//
// Permanently deletes the CALLER's account (App Store 5.1.1(v), Google Play account deletion).
//   1. Verifies the caller's access token; the user id comes only from the token.
//   2. Requires an explicit confirmation word in the body.
//   3. Removes the caller's Storage files (avatars, post media, update media).
//   4. Removes message_status rows (the only user table without a cascading FK).
//   5. Deletes the auth user. Every other user-owned row cascades from auth.users.
//
// Secrets: SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY are provided by the
// Supabase runtime. The service key never leaves this function.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CONFIRMATION_WORD = 'DELETE';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json(405, { error: 'Method not allowed' });

  const url = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !anonKey || !serviceKey) return json(500, { error: 'Account deletion is not configured' });

  const authHeader = req.headers.get('Authorization') ?? '';
  if (!/^Bearer\s+\S+/.test(authHeader)) return json(401, { error: 'Sign in again to delete your account' });

  let body: { confirm?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    // fall through: missing confirmation is reported below
  }
  if (body.confirm !== CONFIRMATION_WORD) {
    return json(400, { error: `Type ${CONFIRMATION_WORD} to confirm account deletion` });
  }

  // Identify the caller strictly from their token.
  const asCaller = createClient(url, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await asCaller.auth.getUser();
  const userId = userData?.user?.id;
  if (userError || !userId) return json(401, { error: 'Sign in again to delete your account' });

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  try {
    // Storage files: list through a service-role-only SQL helper, remove through the Storage API.
    const { data: objects, error: listError } = await admin.rpc('storage_objects_for_user', { p_user_id: userId });
    if (listError) throw new Error(`list storage: ${listError.message}`);
    const byBucket = new Map<string, string[]>();
    for (const o of (objects ?? []) as { bucket_id: string; name: string }[]) {
      byBucket.set(o.bucket_id, [...(byBucket.get(o.bucket_id) ?? []), o.name]);
    }
    let filesRemoved = 0;
    for (const [bucket, names] of byBucket) {
      for (let i = 0; i < names.length; i += 100) {
        const batch = names.slice(i, i + 100);
        const { error } = await admin.storage.from(bucket).remove(batch);
        if (error) throw new Error(`remove storage (${bucket}): ${error.message}`);
        filesRemoved += batch.length;
      }
    }

    const { error: statusError } = await admin.from('message_status').delete().eq('user_id', userId);
    if (statusError) throw new Error(`message_status: ${statusError.message}`);

    // Hard delete. Cascades to profiles and every user-owned table.
    const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
    if (deleteError) throw new Error(`delete user: ${deleteError.message}`);

    console.log(JSON.stringify({ event: 'account_deleted', user_id: userId, files_removed: filesRemoved }));
    return json(200, { deleted: true, filesRemoved });
  } catch (e) {
    console.error(JSON.stringify({ event: 'account_delete_failed', user_id: userId, error: String(e) }));
    return json(500, { error: 'We could not delete your account. Please try again, or contact support.' });
  }
});
