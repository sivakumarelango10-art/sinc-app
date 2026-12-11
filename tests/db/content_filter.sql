-- Regression test: the server-side phrase filter blocks public content, matches whole words only,
-- and leaves moderation tooling and the term list out of members' reach.
\set ON_ERROR_STOP on
begin;
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at) values
 ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000000000','authenticated','authenticated','alice@example.test','{}',now(),now());
update public.profiles set community_terms_accepted_at = now() where id = '00000000-0000-0000-0000-0000000000a1';

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}',true);

do $$
declare denied boolean;
begin
  denied := false;
  begin insert into public.posts (user_id, content) values ('00000000-0000-0000-0000-0000000000a1', 'Get FREE followers now!!');
  exception when raise_exception then denied := true; end;
  assert denied, 'a blocked phrase is rejected, case-insensitively';

  denied := false;
  begin insert into public.updates (user_id, category_id, content) values ('00000000-0000-0000-0000-0000000000a1', 'tech', 'crypto giveaway today');
  exception when raise_exception then denied := true; end;
  assert denied, 'stories are filtered';

  -- Whole words only: "porn" inside "pornography" and "xxx" inside "xxxl" are not matches.
  insert into public.posts (user_id, content) values ('00000000-0000-0000-0000-0000000000a1', 'Paper on pornography regulation and the Scunthorpe problem');
  insert into public.posts (user_id, content) values ('00000000-0000-0000-0000-0000000000a1', 'Our xxxl t-shirts are back');

  denied := false;
  begin perform 1 from public.moderation_blocked_terms;
  exception when insufficient_privilege then denied := true; end;
  assert denied, 'members cannot read the term list';
end $$;

reset role;
-- Moderation tooling is not filtered (e.g. restoring or quoting content during review).
insert into public.posts (user_id, content) values ('00000000-0000-0000-0000-0000000000a1', 'buy followers (quoted by a moderator)');
rollback;
\echo 'PASS content_filter'
