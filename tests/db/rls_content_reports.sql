-- RLS regression test: content reports are validated, private and write-once.
\set ON_ERROR_STOP on
begin;
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at) values
 ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000000000','authenticated','authenticated','alice@example.test','{}',now(),now()),
 ('00000000-0000-0000-0000-0000000000b2','00000000-0000-0000-0000-000000000000','authenticated','authenticated','bob@example.test','{}',now(),now()),
 ('00000000-0000-0000-0000-0000000000c3','00000000-0000-0000-0000-000000000000','authenticated','authenticated','carol@example.test','{}',now(),now());
insert into public.posts (id, user_id, content) values ('22222222-2222-2222-2222-222222222222','00000000-0000-0000-0000-0000000000b2','public post');
update public.profiles set is_private = true where id = '00000000-0000-0000-0000-0000000000c3';
insert into public.posts (id, user_id, content) values ('33333333-3333-3333-3333-333333333333','00000000-0000-0000-0000-0000000000c3','private post');

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}',true);

-- A valid report: the trigger forces reporter, status and the content owner.
insert into public.content_reports (target_type, target_id, reason, details, reporter_id, status, target_user_id)
values ('post', '22222222-2222-2222-2222-222222222222', 'spam', '  selling followers  ',
        '00000000-0000-0000-0000-0000000000c3', 'actioned', '00000000-0000-0000-0000-0000000000a1');
do $$
declare r record; denied boolean;
begin
  select * into r from public.content_reports;
  assert r.reporter_id = '00000000-0000-0000-0000-0000000000a1', 'reporter is always the caller';
  assert r.status = 'open', 'status always starts open';
  assert r.target_user_id = '00000000-0000-0000-0000-0000000000b2', 'owner is resolved server-side';
  assert r.details = 'selling followers', 'details are trimmed';

  denied := false;
  begin insert into public.content_reports (target_type, target_id, reason) values ('post','22222222-2222-2222-2222-222222222222','spam');
  exception when unique_violation then denied := true; end;
  assert denied, 'one report per member per target';

  denied := false;
  begin insert into public.content_reports (target_type, target_id, reason) values ('post','33333333-3333-3333-3333-333333333333','spam');
  exception when no_data_found then denied := true; end;
  assert denied, 'cannot report content you cannot see';

  denied := false;
  begin insert into public.content_reports (target_type, target_id, reason) values ('post','44444444-4444-4444-4444-444444444444','spam');
  exception when no_data_found then denied := true; end;
  assert denied, 'cannot report something that does not exist';

  denied := false;
  begin insert into public.content_reports (target_type, target_id, reason) values ('profile','00000000-0000-0000-0000-0000000000a1','spam');
  exception when invalid_parameter_value then denied := true; end;
  assert denied, 'cannot report yourself';

  denied := false;
  begin insert into public.content_reports (target_type, target_id, reason) values ('profile','00000000-0000-0000-0000-0000000000b2','not-a-reason');
  exception when check_violation then denied := true; end;
  assert denied, 'reason must be from the allowed list';

  update public.content_reports set status = 'dismissed';
  assert (select status from public.content_reports limit 1) = 'open', 'reporter cannot change a report';
  delete from public.content_reports;
  assert (select count(*) from public.content_reports) = 1, 'reporter cannot delete a report';
end $$;

-- Another member cannot read Alice's report.
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}',true);
do $$ begin
  assert (select count(*) from public.content_reports) = 0, 'reports are private to the reporter';
end $$;

-- The storage listing helper is not callable by members.
do $$
declare denied boolean := false;
begin
  begin perform public.storage_objects_for_user('00000000-0000-0000-0000-0000000000b2');
  exception when insufficient_privilege then denied := true; end;
  assert denied, 'storage_objects_for_user is service-role only';
end $$;
select 'rls_content_reports: all assertions passed';
rollback;
