// Local development seed: three clearly labelled sample accounts plus sample posts.
// Usage: npm run db:seed   (local stack only; refuses any non-local URL)
//
// Each run sets a NEW random password for the sample accounts and writes it to the
// gitignored .env.local as SINC_SEED_PASSWORD, so no password lives in the repository.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { adminClient, getLocalStack, randomPassword } from './local-supabase.mjs';

const stack = getLocalStack();
const admin = adminClient(stack);
const password = randomPassword();

const people = [
  { email: 'ada@sinc.test', name: 'Ada Sample', role: 'Sample · Platform engineer', domains: ['tech', 'ai'] },
  { email: 'grace@sinc.test', name: 'Grace Sample', role: 'Sample · Product designer', domains: ['design'] },
  { email: 'linus@sinc.test', name: 'Linus Sample', role: 'Sample · Security analyst', domains: ['cybersecurity'] },
];

const { data: list, error: listError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
if (listError) throw listError;

const ids = {};
for (const p of people) {
  const existing = list.users.find((u) => u.email === p.email);
  if (existing) {
    const { error } = await admin.auth.admin.updateUserById(existing.id, { password });
    if (error) throw error;
    ids[p.email] = existing.id;
  } else {
    const { data, error } = await admin.auth.admin.createUser({ email: p.email, password, email_confirm: true, user_metadata: { full_name: p.name } });
    if (error) throw error;
    ids[p.email] = data.user.id;
  }
  const { error } = await admin
    .from('profiles')
    .update({ role: p.role, bio: 'Local seed account for UI testing.', domains: p.domains })
    .eq('id', ids[p.email]);
  if (error) throw error;
}

const [ada, grace, linus] = people.map((p) => ids[p.email]);
const { count } = await admin.from('posts').select('id', { count: 'exact', head: true }).in('user_id', [ada, grace, linus]);
if (!count) {
  const hours = (h) => new Date(Date.now() - h * 3600_000).toISOString();
  const { error } = await admin.from('posts').insert([
    { user_id: ada, domain: 'tech', created_at: hours(2), content: '[Sample] Shipping a shared design-token package across web and mobile. Tokens, contrast checks and one source of truth.' },
    { user_id: grace, domain: 'design', created_at: hours(5), content: '[Sample] Empty states deserve as much design attention as the happy path. What does your app show on day one?' },
    { user_id: linus, domain: 'cybersecurity', created_at: hours(24), content: '[Sample] Reminder: permissive RLS policies are OR-ed. One loose policy undoes every strict one on the same table.' },
    { user_id: ada, domain: 'ai', created_at: hours(72), content: '[Sample] Evaluating small on-device models for offline summarisation. Notes to follow.' },
    { user_id: grace, domain: 'design', created_at: hours(216), content: '[Sample] A 44px touch target is a floor, not a goal.' },
  ]);
  if (error) throw error;
  const { error: followError } = await admin.from('follow_requests').insert([
    { follower_user_id: ada, following_user_id: grace, status: 'accepted' },
    { follower_user_id: linus, following_user_id: ada, status: 'accepted' },
  ]);
  if (followError) throw followError;
}

// Store the password only in the gitignored .env.local.
const envPath = '.env.local';
const lines = existsSync(envPath) ? readFileSync(envPath, 'utf8').split(/\r?\n/).filter((l) => !l.startsWith('SINC_SEED_PASSWORD=')) : [];
while (lines.length && lines[lines.length - 1] === '') lines.pop();
lines.push(`SINC_SEED_PASSWORD=${password}`, '');
writeFileSync(envPath, lines.join('\n'));

console.log(`Seeded ${people.length} sample accounts (${people.map((p) => p.email).join(', ')}).`);
console.log('Their password was written to .env.local as SINC_SEED_PASSWORD.');
