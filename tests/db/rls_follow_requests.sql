-- RLS regression test: a follower cannot grant themselves access to a private profile.
\set ON_ERROR_STOP on
begin;
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at) values
 ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000000000','authenticated','authenticated','alice@example.test','{}',now(),now()),
 ('00000000-0000-0000-0000-0000000000c3','00000000-0000-0000-0000-000000000000','authenticated','authenticated','carol@example.test','{}',now(),now());
update public.profiles set is_private = true where id='00000000-0000-0000-0000-0000000000a1';
insert into public.posts (user_id, content) values ('00000000-0000-0000-0000-0000000000a1','private post');

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}',true);
do $$
declare denied boolean := false;
begin
  assert (select count(*) from public.posts where user_id='00000000-0000-0000-0000-0000000000a1') = 0, 'private posts hidden from non-followers';
  begin
    insert into public.follow_requests (follower_user_id, following_user_id, status)
    values ('00000000-0000-0000-0000-0000000000c3','00000000-0000-0000-0000-0000000000a1','accepted');
  exception when insufficient_privilege then denied := true;
  end;
  assert denied, 'cannot insert an already-accepted follow request';
end $$;
insert into public.follow_requests (follower_user_id, following_user_id, status)
values ('00000000-0000-0000-0000-0000000000c3','00000000-0000-0000-0000-0000000000a1','pending');
do $$
declare denied boolean := false;
begin
  begin
    update public.follow_requests set status = 'accepted' where follower_user_id = '00000000-0000-0000-0000-0000000000c3';
  exception when insufficient_privilege then denied := true;
  end;
  assert denied, 'follower cannot accept their own request';
  assert (select count(*) from public.posts where user_id='00000000-0000-0000-0000-0000000000a1') = 0, 'still hidden';
end $$;

-- The profile owner accepts; now the follower can see the content.
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}',true);
update public.follow_requests set status = 'accepted' where following_user_id = '00000000-0000-0000-0000-0000000000a1';
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}',true);
do $$ begin
  assert (select count(*) from public.posts where user_id='00000000-0000-0000-0000-0000000000a1') = 1, 'accepted follower sees private posts';
end $$;
-- The follower may re-request (reset to pending).
update public.follow_requests set status = 'pending' where follower_user_id = '00000000-0000-0000-0000-0000000000c3';
select 'rls_follow_requests: all assertions passed';
rollback;
