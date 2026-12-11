// Runs every `.from('table') … .select('…')` found in the mobile data layer against the LOCAL
// Supabase stack as a freshly signed-up test user, so a wrong column or FK embed name fails here
// instead of in the app. Usage: npm run test:db  (requires `npm run db:start`).
import { readFileSync } from 'node:fs';
import { adminClient, ensureUser, getLocalStack, signedInClient } from '../../scripts/local-supabase.mjs';

const stack = getLocalStack();

const files = ['apps/mobile/src/features/api.ts', 'apps/mobile/src/features/messaging.ts', 'apps/mobile/src/providers/AuthProvider.tsx'];
const queries = [];
for (const f of files) {
  const src = readFileSync(f, 'utf8');
  // Resolve simple string constants such as `const AUTHOR = '…'` used inside template selects.
  const consts = Object.fromEntries([...src.matchAll(/const ([A-Z_]+) = '([^']+)'/g)].map((m) => [m[1], m[2]]));
  const re = /\.from\('([a-z_]+)'\)\s*\.select\(\s*(?:'([^']+)'|`([^`]+)`)/g;
  for (const m of src.matchAll(re)) {
    const select = m[2] ?? m[3].replace(/\$\{([A-Z_]+)\}/g, (_, k) => consts[k] ?? `<unresolved ${k}>`);
    queries.push({ file: f, table: m[1], select });
  }
}

// One local QA account; its password is random on every run and never stored.
const qa = await ensureUser(adminClient(stack), 'qa-queries@sinc.test', 'QA Query Check');
const supabase = await signedInClient(stack, 'qa-queries@sinc.test', qa.password);

let failed = 0;
for (const q of queries) {
  const { error } = await supabase.from(q.table).select(q.select).limit(1);
  if (error) {
    failed++;
    console.log(`FAIL ${q.table}: ${q.select}\n     ${error.message} (${q.file})`);
  } else {
    console.log(`PASS ${q.table}: ${q.select.slice(0, 90)}`);
  }
}
// Writes used by apps/mobile/src/features/moderation.ts (same columns), then cleaned up.
{
  const admin = adminClient(stack);
  const { data: me } = await supabase.auth.getUser();
  const { data: target } = await admin.from('posts').select('id, user_id').neq('user_id', me.user.id).limit(1).maybeSingle();
  if (target) {
    const rep = await supabase.from('content_reports').insert({ target_type: 'post', target_id: target.id, reason: 'spam', details: null });
    const blk = await supabase.from('blocked_users').insert({ blocker_user_id: me.user.id, blocked_user_id: target.user_id });
    for (const [name, res] of [['content_reports insert', rep], ['blocked_users insert', blk]]) {
      if (res.error && res.error.code !== '23505') { failed++; console.log(`FAIL ${name}: ${res.error.message}`); }
      else console.log(`PASS ${name}`);
    }
    await admin.from('content_reports').delete().eq('reporter_id', me.user.id);
    await admin.from('blocked_users').delete().eq('blocker_user_id', me.user.id);
    queries.push({}, {});
  } else {
    console.log('SKIP moderation writes: no post by another member (run npm run db:seed)');
  }
}
console.log(`${queries.length - failed}/${queries.length} mobile queries valid against the local schema`);
process.exit(failed ? 1 : 0);
