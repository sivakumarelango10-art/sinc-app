// Runs every `.from('table') … .select('…')` found in the mobile data layer against the LOCAL
// Supabase stack as a freshly signed-up test user, so a wrong column or FK embed name fails here
// instead of in the app. Usage: npm run test:db  (requires `npm run db:start`).
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { createClient } from '@supabase/supabase-js';

const status = JSON.parse(execSync('npx supabase status -o json', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
const url = status.API_URL;
const anon = status.ANON_KEY || status.PUBLISHABLE_KEY;
if (!url || !anon || !/127\.0\.0\.1|localhost/.test(url)) {
  console.error('Local Supabase stack not found; refusing to run against a non-local URL.');
  process.exit(1);
}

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

const supabase = createClient(url, anon, { auth: { persistSession: false } });
// One reusable local-only QA account (no accumulation of users across runs).
const email = 'qa-queries@sinc.test';
const password = crypto.randomUUID();
let { error: authError } = await supabase.auth.signInWithPassword({ email, password });
if (authError) ({ error: authError } = await supabase.auth.signUp({ email, password, options: { data: { full_name: 'QA Query Check' } } }));
if (authError) {
  console.error('Sign-in / sign-up on the local stack failed:', authError.message);
  process.exit(1);
}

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
console.log(`${queries.length - failed}/${queries.length} mobile queries valid against the local schema`);
process.exit(failed ? 1 : 0);
