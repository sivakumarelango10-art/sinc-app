-- RLS regression test: conversation membership cannot be self-granted.
-- Runs inside a transaction that is always rolled back. Requires the local stack.
\set ON_ERROR_STOP on
begin;
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at) values
 ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000000000','authenticated','authenticated','alice@example.test','{"full_name":"Alice Test"}',now(),now()),
 ('00000000-0000-0000-0000-0000000000b2','00000000-0000-0000-0000-000000000000','authenticated','authenticated','Bob.Smith@example.test','{}',now(),now()),
 ('00000000-0000-0000-0000-0000000000c3','00000000-0000-0000-0000-000000000000','authenticated','authenticated','carol@example.test','{}',now(),now());

do $$ begin
  assert (select username from public.profiles where id='00000000-0000-0000-0000-0000000000b2') like 'bobsmith\_%', 'signup trigger must keep uppercase letters (lowercased)';
  assert (select name from public.profiles where id='00000000-0000-0000-0000-0000000000a1') = 'Alice Test', 'signup trigger must read full_name';
end $$;

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}',true);
create temp table t_conv on commit drop as select public.get_or_create_direct_conversation('00000000-0000-0000-0000-0000000000b2') as id;
do $$ begin
  assert public.get_or_create_direct_conversation('00000000-0000-0000-0000-0000000000b2') = (select id from t_conv), 'RPC must reuse the existing DM';
  assert (select count(*) from public.conversation_members where conversation_id=(select id from t_conv)) = 2, 'members visible to a member';
end $$;
insert into public.messages (conversation_id, sender_id, content) select id, '00000000-0000-0000-0000-0000000000a1', 'private hello' from t_conv;

select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}',true);
do $$
declare denied boolean := false;
begin
  assert (select count(*) from public.messages) = 0, 'non-member must not see messages';
  begin
    insert into public.conversation_members (conversation_id, user_id) select id, '00000000-0000-0000-0000-0000000000c3' from t_conv;
  exception when insufficient_privilege then denied := true;
  end;
  assert denied, 'non-member must not be able to add themselves to a conversation';
  assert (select count(*) from public.messages) = 0, 'still no messages after the attempt';
  denied := false;
  begin
    perform public.get_or_create_direct_conversation('00000000-0000-0000-0000-0000000000c3');
  exception when others then denied := true;
  end;
  assert denied, 'cannot open a conversation with yourself';
end $$;
select 'rls_conversations: all assertions passed';
rollback;
