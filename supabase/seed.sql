-- LOCAL DEVELOPMENT SEED ONLY. Loaded by `supabase start` / `supabase db reset` on the local
-- stack. It is never pushed to a hosted project (`supabase db push` does not run seed files).
--
-- Test accounts (local only; the password is not used anywhere else):
--   ada@sinc.test, grace@sinc.test, linus@sinc.test   (password is set locally; none is stored in the repository)
--
-- The content below is clearly labelled sample data for exercising the UI locally.

create extension if not exists pgcrypto;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
                        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                        confirmation_token, recovery_token, email_change_token_new, email_change)
values
  ('5eed0000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'ada@sinc.test', crypt(gen_random_uuid()::text, gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Ada Sample"}', now() - interval '30 days', now(), '', '', '', ''),
  ('5eed0000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'grace@sinc.test', crypt(gen_random_uuid()::text, gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Grace Sample"}', now() - interval '20 days', now(), '', '', '', ''),
  ('5eed0000-0000-4000-8000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'linus@sinc.test', crypt(gen_random_uuid()::text, gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Linus Sample"}', now() - interval '10 days', now(), '', '', '', '')
on conflict (id) do nothing;

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text, jsonb_build_object('sub', u.id::text, 'email', u.email), 'email', now(), now(), now()
from auth.users u
where u.email like '%@sinc.test'
  and not exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'email');

update public.profiles set role = 'Sample · Platform engineer', bio = 'Local seed account for UI testing.', domains = array['tech','ai']
  where id = '5eed0000-0000-4000-8000-000000000001';
update public.profiles set role = 'Sample · Product designer', bio = 'Local seed account for UI testing.', domains = array['design']
  where id = '5eed0000-0000-4000-8000-000000000002';
update public.profiles set role = 'Sample · Security analyst', bio = 'Local seed account for UI testing.', domains = array['cybersecurity']
  where id = '5eed0000-0000-4000-8000-000000000003';

insert into public.posts (user_id, content, domain, created_at) values
  ('5eed0000-0000-4000-8000-000000000001', '[Sample] Shipping a shared design-token package across web and mobile. Tokens, contrast checks and one source of truth.', 'tech', now() - interval '2 hours'),
  ('5eed0000-0000-4000-8000-000000000002', '[Sample] Empty states deserve as much design attention as the happy path. What does your app show on day one?', 'design', now() - interval '5 hours'),
  ('5eed0000-0000-4000-8000-000000000003', '[Sample] Reminder: permissive RLS policies are OR-ed. One loose policy undoes every strict one on the same table.', 'cybersecurity', now() - interval '1 day'),
  ('5eed0000-0000-4000-8000-000000000001', '[Sample] Evaluating small on-device models for offline summarisation. Notes to follow.', 'ai', now() - interval '3 days'),
  ('5eed0000-0000-4000-8000-000000000002', '[Sample] A 44px touch target is a floor, not a goal.', 'design', now() - interval '9 days');

insert into public.follow_requests (follower_user_id, following_user_id, status) values
  ('5eed0000-0000-4000-8000-000000000001', '5eed0000-0000-4000-8000-000000000002', 'accepted'),
  ('5eed0000-0000-4000-8000-000000000003', '5eed0000-0000-4000-8000-000000000001', 'accepted')
on conflict do nothing;
