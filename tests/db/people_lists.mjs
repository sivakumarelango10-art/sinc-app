// Checks migration 20261212000010 against the LOCAL Supabase stack: follower/following lists and
// counts, private-profile and block rules, the blocked-accounts list, unblock, and the new profile
// detail columns. Usage: npm run test:db  (requires `npm run db:start`).
import { adminClient, ensureUser, getLocalStack, signedInClient } from '../../scripts/local-supabase.mjs';

const stack = getLocalStack();
const admin = adminClient(stack);

// Local QA accounts; passwords are random on every run and never stored.
const a = await ensureUser(admin, 'qa-people-a@sinc.test', 'QA People A');
const b = await ensureUser(admin, 'qa-people-b@sinc.test', 'QA People B');
const c = await ensureUser(admin, 'qa-people-c@sinc.test', 'QA People C');
const p = await ensureUser(admin, 'qa-people-private@sinc.test', 'QA People Private');
const [ca, cb, cc] = await Promise.all([
  signedInClient(stack, 'qa-people-a@sinc.test', a.password),
  signedInClient(stack, 'qa-people-b@sinc.test', b.password),
  signedInClient(stack, 'qa-people-c@sinc.test', c.password),
]);
const ids = [a.id, b.id, c.id, p.id];

async function reset() {
  await admin.from('follow_requests').delete().or(`follower_user_id.in.(${ids}),following_user_id.in.(${ids})`);
  await admin.from('blocked_users').delete().or(`blocker_user_id.in.(${ids}),blocked_user_id.in.(${ids})`);
  await admin.from('profiles').update({ is_private: false }).in('id', ids);
}
const follow = (from, to) => admin.from('follow_requests').insert({ follower_user_id: from, following_user_id: to, status: 'accepted', accepted_at: new Date().toISOString() });

let failed = 0;
let total = 0;
function check(name, ok, detail = '') {
  total++;
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${!ok && detail ? `\n     ${detail}` : ''}`);
}
const list = async (client, user, kind) => {
  const { data, error } = await client.rpc('get_follow_list', { p_user_id: user, p_kind: kind });
  if (error) throw error;
  return data.map((r) => r.id);
};

await reset();
try {
  await follow(b.id, a.id); // B follows A
  await follow(a.id, c.id); // A follows C

  // A third member (C) can see A's followers and the right counts, though C is not in the B->A row.
  check("another member sees A's followers", (await list(cc, a.id, 'followers')).join() === b.id);
  check("another member sees A's following", (await list(cc, a.id, 'following')).join() === c.id);
  const { data: counts } = await cc.rpc('get_follow_counts', { p_user_id: a.id });
  check('counts are accepted follows for any viewer', counts?.[0]?.followers === 1 && counts?.[0]?.following === 1, JSON.stringify(counts));

  // Pending requests are not listed.
  await admin.from('follow_requests').insert({ follower_user_id: c.id, following_user_id: a.id, status: 'pending' });
  check('pending requests are not listed', (await list(cb, a.id, 'followers')).join() === b.id);

  // Private profile: only approved followers (and the owner) see its lists.
  await admin.from('profiles').update({ is_private: true }).eq('id', p.id);
  await follow(b.id, p.id);
  await follow(a.id, p.id);
  check('non-follower gets no list for a private profile', (await list(cc, p.id, 'followers')).length === 0);
  check('approved follower sees a private profile list', (await list(cb, p.id, 'followers')).length === 2);

  // Blocks: A blocks B. B disappears from A's view, B cannot see A's lists, A sees B in Blocked accounts.
  const blk = await ca.from('blocked_users').insert({ blocker_user_id: a.id, blocked_user_id: b.id });
  check('block insert', !blk.error, blk.error?.message);
  check('blocked member hidden from the blocker', !(await list(ca, a.id, 'followers')).includes(b.id));
  check('blocked member cannot list the blocker', (await list(cb, a.id, 'followers')).length === 0);
  const { data: blockedA } = await ca.rpc('get_blocked_accounts');
  check('blocker sees the blocked account with its name', blockedA?.length === 1 && blockedA[0].id === b.id && !!blockedA[0].name, JSON.stringify(blockedA));
  const { data: blockedB } = await cb.rpc('get_blocked_accounts');
  check('blocked member sees no one in their block list', blockedB?.length === 0);
  const unb = await ca.from('blocked_users').delete().eq('blocker_user_id', a.id).eq('blocked_user_id', b.id);
  const { data: afterUnblock } = await ca.rpc('get_blocked_accounts');
  check('unblock removes the block', !unb.error && afterUnblock?.length === 0, unb.error?.message);

  // Profile details: own row updates with the new columns; length check rejects oversized values.
  const upd = await ca
    .from('profiles')
    .update({ profession_type: 'student', location_city: 'Chennai', location_country: 'India', location: 'Chennai, India', portfolio_url: 'https://example.com', skills: ['a', 'b', 'c'], domains: ['tech'] })
    .eq('id', a.id)
    .select('profession_type, location_city, portfolio_url')
    .single();
  check('profile details save', !upd.error && upd.data?.profession_type === 'student', upd.error?.message);
  // Location is followers-only until the member chooses otherwise.
  check('location is kept off the public profile', upd.data?.location_city === null);
  const own = await ca.rpc('get_profile_location', { p_user_id: a.id });
  check('owner reads their own location', own.data?.[0]?.location_city === 'Chennai', own.error?.message);
  const stranger = await cc.rpc('get_profile_location', { p_user_id: a.id });
  check('non-follower gets no location', !stranger.error && stranger.data?.length === 0, stranger.error?.message);
  const big = await ca.from('profiles').update({ location_city: 'x'.repeat(81) }).eq('id', a.id);
  check('oversized city is rejected', big.error?.code === '23514', big.error?.message ?? 'no error');
  const other = await cb.from('profiles').update({ location_city: 'Hacked' }).eq('id', a.id).select('id');
  check("cannot edit another member's profile", !other.error && (other.data ?? []).length === 0, other.error?.message);

  // Anonymous callers cannot use the functions.
  const { createClient } = await import('@supabase/supabase-js');
  const anon = createClient(stack.url, stack.anonKey, { auth: { persistSession: false } });
  const an = await anon.rpc('get_follow_list', { p_user_id: a.id, p_kind: 'followers' });
  check('anonymous callers are refused', !!an.error);
} catch (e) {
  failed++;
  console.log(`FAIL unexpected error: ${e.message}`);
} finally {
  await reset();
  await admin.from('profiles').update({ profession_type: null, portfolio_url: null }).eq('id', a.id);
  await admin.from('user_private_details').update({ location_city: null, location_country: null, location: null }).eq('user_id', a.id);
}
console.log(`${total - failed}/${total} people-list checks passed`);
process.exit(failed ? 1 : 0);
