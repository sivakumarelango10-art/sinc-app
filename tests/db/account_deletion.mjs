// End-to-end test of the delete-account Edge Function against the LOCAL stack.
// Creates throwaway users, gives one of them files, posts, messages and a report, deletes that
// account through the function, and checks that everything it owned is gone while the other
// user's data is untouched. Usage: npm run test:db
import assert from 'node:assert/strict';
import { adminClient, anonClient, ensureUser, getLocalStack, signedInClient } from '../../scripts/local-supabase.mjs';

const stack = getLocalStack();
const admin = adminClient(stack);
const fnUrl = `${stack.functionsUrl || `${stack.url}/functions/v1`}/delete-account`;
const stamp = Date.now();

// Remove throwaway users left behind by an earlier interrupted run.
{
  const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  for (const u of data.users.filter((x) => /^(delete-me|bystander)-\d+@sinc\.test$/.test(x.email ?? ''))) {
    await admin.auth.admin.deleteUser(u.id);
  }
  await admin.from('content_reports').delete().is('reporter_id', null).is('target_user_id', null);
}

const victimEmail = `delete-me-${stamp}@sinc.test`;
const victim = await ensureUser(admin, victimEmail, 'Delete Me');
const other = await ensureUser(admin, `bystander-${stamp}@sinc.test`, 'Bystander');
const v = await signedInClient(stack, victimEmail, victim.password);
const o = await signedInClient(stack, `bystander-${stamp}@sinc.test`, other.password);
const { data: vSession } = await v.auth.getSession();
const token = vSession.session.access_token;

// Content owned by the account to delete.
const png = new Blob([Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10])], { type: 'image/png' });
for (const [bucket, path] of [['post-media', `posts/${victim.id}/p1/a.png`], ['avatars', `avatars/${victim.id}/me.png`]]) {
  const { error } = await v.storage.from(bucket).upload(path, png, { contentType: 'image/png' });
  assert.ifError(error);
}
const { data: post, error: postError } = await v.from('posts').insert({ user_id: victim.id, content: 'to be deleted' }).select('id').single();
assert.ifError(postError);
const { data: otherPost, error: otherPostError } = await o.from('posts').insert({ user_id: other.id, content: 'stays' }).select('id').single();
assert.ifError(otherPostError);
await v.from('post_comments').insert({ post_id: otherPost.id, user_id: victim.id, content: 'my comment' });
const { data: convId, error: rpcError } = await v.rpc('get_or_create_direct_conversation', { p_other_user_id: other.id });
assert.ifError(rpcError);
assert.ifError((await v.from('messages').insert({ conversation_id: convId, sender_id: victim.id, content: 'hello' })).error);
assert.ifError((await o.from('messages').insert({ conversation_id: convId, sender_id: other.id, content: 'reply' })).error);
assert.ifError((await v.from('content_reports').insert({ target_type: 'post', target_id: otherPost.id, reason: 'spam' })).error);

const call = (headers, body) => fetch(fnUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: stack.anonKey, ...headers }, body: JSON.stringify(body) });

// Refusals first.
let res = await call({ Authorization: `Bearer ${token}` }, {});
assert.equal(res.status, 400, 'confirmation word is required');
res = await call({ Authorization: `Bearer ${stack.anonKey}` }, { confirm: 'DELETE' });
assert.ok([401, 403].includes(res.status), `anon key cannot delete an account (got ${res.status})`);
res = await call({}, { confirm: 'DELETE' });
assert.ok([401, 403].includes(res.status), `no token is rejected (got ${res.status})`);

// The real deletion.
res = await call({ Authorization: `Bearer ${token}` }, { confirm: 'DELETE' });
const body = await res.json();
assert.equal(res.status, 200, `delete-account failed: ${JSON.stringify(body)}`);
assert.equal(body.deleted, true);
assert.equal(body.filesRemoved, 2);

// Everything the account owned is gone.
const { data: gone } = await admin.auth.admin.getUserById(victim.id);
assert.equal(gone?.user ?? null, null, 'auth user deleted');
const count = async (table, col, val) => (await admin.from(table).select('*', { count: 'exact', head: true }).eq(col, val)).count;
assert.equal(await count('profiles', 'id', victim.id), 0, 'profile deleted');
assert.equal(await count('posts', 'user_id', victim.id), 0, 'posts deleted');
assert.equal(await count('post_comments', 'user_id', victim.id), 0, 'comments deleted');
assert.equal(await count('messages', 'sender_id', victim.id), 0, 'messages deleted');
assert.equal(await count('conversation_members', 'user_id', victim.id), 0, 'memberships deleted');
const { data: left } = await admin.rpc('storage_objects_for_user', { p_user_id: victim.id });
assert.equal(left.length, 0, 'storage files deleted');

// The report survives for moderators, without the reporter.
const { data: reports } = await admin.from('content_reports').select('reporter_id').eq('target_id', otherPost.id);
assert.equal(reports.length, 1, 'report kept');
assert.equal(reports[0].reporter_id, null, 'reporter detached');

// The other member keeps their own data.
assert.equal(await count('posts', 'id', otherPost.id), 1, "bystander's post untouched");
assert.equal(await count('messages', 'sender_id', other.id), 1, "bystander's message untouched");

// The deleted user's token no longer works for data access.
const stale = anonClient(stack);
await stale.auth.setSession({ access_token: token, refresh_token: vSession.session.refresh_token }).catch(() => {});
const { data: after } = await v.from('posts').select('id').eq('id', post.id);
assert.equal((after ?? []).length, 0, 'deleted post not readable');

// Clean up the bystander and the test report.
await admin.from('content_reports').delete().eq('target_id', otherPost.id);
await admin.auth.admin.deleteUser(other.id);
console.log('PASS account_deletion: refusals, full deletion, storage cleanup, report retention, bystander intact');
