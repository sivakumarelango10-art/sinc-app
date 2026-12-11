-- RLS regression test: stories (public.updates) expire on the database, their media is private,
-- they can be reported, and expired rows are purged.
\set ON_ERROR_STOP on
begin;
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at) values
 ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000000000','authenticated','authenticated','alice@example.test','{}',now(),now()),
 ('00000000-0000-0000-0000-0000000000b2','00000000-0000-0000-0000-000000000000','authenticated','authenticated','bob@example.test','{}',now(),now()),
 ('00000000-0000-0000-0000-0000000000c3','00000000-0000-0000-0000-000000000000','authenticated','authenticated','carol@example.test','{}',now(),now());

-- Alice and Bob have accepted the community terms; Carol has not.
update public.profiles set community_terms_accepted_at = now() where id in ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000b2');

-- Bob blocks Carol.
insert into public.blocked_users (blocker_user_id, blocked_user_id) values ('00000000-0000-0000-0000-0000000000b2','00000000-0000-0000-0000-0000000000c3');

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}',true);

-- Bob posts a story and tries to make it last a year.
insert into public.updates (id, user_id, category_id, content, media_url, media_type, expires_at, created_at)
values ('55555555-5555-5555-5555-555555555555','00000000-0000-0000-0000-0000000000b2','tech','hello',
        'updates/00000000-0000-0000-0000-0000000000b2/55555555-5555-5555-5555-555555555555/photo.jpg','image',
        now() + interval '365 days', now() - interval '10 days');
do $$
declare r record; denied boolean;
begin
  select * into r from public.updates where id = '55555555-5555-5555-5555-555555555555';
  assert r.expires_at <= now() + interval '24 hours' and r.expires_at > now() + interval '23 hours', 'expiry is always 24 h after posting';
  assert r.created_at >= now() - interval '1 minute', 'created_at is set by the server';

  update public.updates set expires_at = now() + interval '30 days' where id = '55555555-5555-5555-5555-555555555555';
  select * into r from public.updates where id = '55555555-5555-5555-5555-555555555555';
  assert r.expires_at <= now() + interval '24 hours', 'the owner cannot extend a story';

  denied := false;
  begin
    insert into public.updates (user_id, category_id, media_url, media_type)
    values ('00000000-0000-0000-0000-0000000000b2','tech','updates/00000000-0000-0000-0000-0000000000a1/x/stolen.jpg','image');
  exception when insufficient_privilege then denied := true; end;
  assert denied, 'a story cannot point at someone else''s media';

  denied := false;
  begin
    insert into public.updates (user_id, category_id, content) values ('00000000-0000-0000-0000-0000000000b2','tech', repeat('x', 501));
  exception when check_violation then denied := true; end;
  assert denied, 'captions are limited to 500 characters';
end $$;

-- Media visibility through the storage policy helper.
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}',true);
do $$
begin
  assert public.can_view_update_media('updates/00000000-0000-0000-0000-0000000000b2/55555555-5555-5555-5555-555555555555/photo.jpg'),
    'a member who can see the live story can read its media';
  assert not public.can_view_update_media('updates/00000000-0000-0000-0000-0000000000a1/55555555-5555-5555-5555-555555555555/photo.jpg'),
    'the path must match the story''s real author';
end $$;

-- Alice reports Bob's story.
insert into public.content_reports (target_type, target_id, reason) values ('update','55555555-5555-5555-5555-555555555555','spam');
do $$
declare r record;
begin
  select * into r from public.content_reports where target_type = 'update';
  assert r.target_user_id = '00000000-0000-0000-0000-0000000000b2', 'story owner is resolved server-side';
end $$;

select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}',true);
do $$
declare denied boolean;
begin
  assert not public.can_view_update_media('updates/00000000-0000-0000-0000-0000000000b2/55555555-5555-5555-5555-555555555555/photo.jpg'),
    'a blocked member cannot read the media';
  assert (select count(*) from public.updates where id = '55555555-5555-5555-5555-555555555555') = 0, 'a blocked member cannot see the story';
  denied := false;
  begin insert into public.content_reports (target_type, target_id, reason) values ('update','55555555-5555-5555-5555-555555555555','spam');
  exception when no_data_found then denied := true; end;
  assert denied, 'cannot report a story you cannot see';
end $$;

-- Carol has not accepted the terms, so she cannot post a story.
do $$
declare denied boolean := false;
begin
  begin insert into public.updates (user_id, category_id, content) values ('00000000-0000-0000-0000-0000000000c3','tech','hi');
  exception when insufficient_privilege then denied := true; end;
  assert denied, 'stories require accepting the community terms first';
end $$;

-- Expiry, as moderation tooling would end it, then the purge.
reset role;
update public.updates set expires_at = now() - interval '2 days' where id = '55555555-5555-5555-5555-555555555555';
insert into public.updates (id, user_id, category_id, content) values ('66666666-6666-6666-6666-666666666666','00000000-0000-0000-0000-0000000000b2','tech','old, unreported');
update public.updates set expires_at = now() - interval '2 days' where id = '66666666-6666-6666-6666-666666666666';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}',true);
do $$
begin
  assert (select count(*) from public.updates where id = '55555555-5555-5555-5555-555555555555') = 0, 'expired stories are hidden';
  assert not public.can_view_update_media('updates/00000000-0000-0000-0000-0000000000b2/55555555-5555-5555-5555-555555555555/photo.jpg'),
    'expired story media is no longer readable';
end $$;
reset role;
select public.purge_expired_updates();
do $$
begin
  assert (select count(*) from public.updates where id = '66666666-6666-6666-6666-666666666666') = 0, 'expired stories are purged';
  assert (select count(*) from public.updates where id = '55555555-5555-5555-5555-555555555555') = 1, 'a story under an open report is kept as evidence';
  assert (select public from storage.buckets where id = 'updates-media') = false, 'story media bucket is private';
end $$;

-- Appearance preference is constrained.
do $$
declare denied boolean := false;
begin
  begin update public.profiles set appearance = 'neon' where id = '00000000-0000-0000-0000-0000000000a1';
  exception when check_violation then denied := true; end;
  assert denied, 'appearance accepts only system, light or dark';
end $$;

rollback;
\echo 'PASS rls_stories'
