-- Migration: 20261211000002_secure_conversation_membership.sql
--
-- SECURITY FIX: any signed-in user could join any conversation and read its messages.
--
-- Cause (verified on a fresh local database built from these migrations):
--   * "conversation_members_insert_authenticated" allows INSERT WITH CHECK (auth.uid() IS NOT NULL),
--     i.e. any membership row at all.
--   * "conversation_members_insert_members" calls public.is_member_of(auth.uid(), conversation_id)
--     with its arguments swapped (the signature is is_member_of(_conversation_id, _user_id)),
--     so its second branch is always false and it reduces to "you may insert yourself".
--   Permissive policies are OR-ed, so a user could insert themselves into a conversation they
--   were not part of, after which messages_select_member let them read every message.
--
-- Fix:
--   1. Conversations and memberships are created only through
--      public.get_or_create_direct_conversation(p_other_user_id), a SECURITY DEFINER function
--      that checks the caller, the other user, and blocks, and reuses an existing DM.
--   2. The two INSERT policies above, and "conversations_insert_authenticated"
--      (WITH CHECK (true), only needed by the old client-side flow), are dropped. With no
--      INSERT policy, RLS denies direct inserts into these tables.
--
-- Clients: the web (src/messaging/services/conversationService.ts) and the mobile app
-- (apps/mobile/src/features/messaging.ts) call the RPC instead of inserting rows directly.
-- Deploy this migration together with, or before, those client changes.
--
-- Not changed: the policies with swapped is_member_of arguments that remain
-- (conversations_select_members, conversation_members_select_members, messages_select_members,
-- messages_insert_sender, message_status_select_members) always evaluate to false. They grant
-- nothing, and their correctly written twins provide access, so they are left in place and
-- listed in docs/SECURITY-AUDIT.md for a later cleanup.
--
-- Production: NOT applied. Dropping policies requires the owner's approval.

CREATE OR REPLACE FUNCTION public.get_or_create_direct_conversation(p_other_user_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_me uuid := auth.uid();
  v_conversation_id uuid;
BEGIN
  IF v_me IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;
  IF p_other_user_id IS NULL OR p_other_user_id = v_me THEN
    RAISE EXCEPTION 'Choose another member to message' USING ERRCODE = '22023';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_other_user_id) THEN
    RAISE EXCEPTION 'That member does not exist' USING ERRCODE = 'P0002';
  END IF;
  IF public.is_blocked(v_me, p_other_user_id) THEN
    RAISE EXCEPTION 'You cannot message this member' USING ERRCODE = '42501';
  END IF;

  -- Serialize concurrent creation for the same pair so two taps cannot create two DMs.
  PERFORM pg_advisory_xact_lock(
    hashtextextended(LEAST(v_me, p_other_user_id)::text || GREATEST(v_me, p_other_user_id)::text, 0)
  );

  -- Reuse an existing one-to-one conversation between the two users.
  SELECT cm1.conversation_id INTO v_conversation_id
  FROM public.conversation_members cm1
  JOIN public.conversation_members cm2
    ON cm2.conversation_id = cm1.conversation_id AND cm2.user_id = p_other_user_id
  WHERE cm1.user_id = v_me
    AND (SELECT count(*) FROM public.conversation_members c WHERE c.conversation_id = cm1.conversation_id) = 2
  ORDER BY cm1.created_at
  LIMIT 1;

  IF v_conversation_id IS NOT NULL THEN
    RETURN v_conversation_id;
  END IF;

  INSERT INTO public.conversations DEFAULT VALUES RETURNING id INTO v_conversation_id;
  INSERT INTO public.conversation_members (conversation_id, user_id)
  VALUES (v_conversation_id, v_me), (v_conversation_id, p_other_user_id);

  RETURN v_conversation_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_or_create_direct_conversation(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_or_create_direct_conversation(uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS "conversation_members_insert_authenticated" ON public.conversation_members;
DROP POLICY IF EXISTS "conversation_members_insert_members" ON public.conversation_members;
DROP POLICY IF EXISTS "conversations_insert_authenticated" ON public.conversations;
