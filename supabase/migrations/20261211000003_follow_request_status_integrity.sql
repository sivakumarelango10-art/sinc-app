-- Migration: 20261211000003_follow_request_status_integrity.sql
--
-- SECURITY FIX: a user could see a private profile's content without being accepted.
--
-- public.can_view_user_content() grants access to a private profile when a follow_requests row
-- (follower = viewer, following = author, status = 'accepted') exists. But:
--   * "follow_requests_insert_sender" did not constrain status, so the follower could INSERT
--     a request that was already 'accepted';
--   * "follow_requests_update_involved" / "follow_requests_update_target" let EITHER party
--     update the row, so the follower could UPDATE their own request to 'accepted'.
-- Verified on a fresh local database built from these migrations.
--
-- Fix (matches what the web client already does: it only ever inserts 'pending', and the
-- follower only ever resets a request to 'pending'):
--   * INSERT: only as the follower, only with status 'pending'.
--   * UPDATE by the profile owner (following_user_id): may accept or reject.
--   * UPDATE by the follower: may only set the status back to 'pending' (re-request).
--
-- Policies replaced: follow_requests_insert_sender, follow_requests_update_involved,
-- follow_requests_update_target. Not applied to production: requires the owner's approval.

DROP POLICY IF EXISTS "follow_requests_insert_sender" ON public.follow_requests;
CREATE POLICY "follow_requests_insert_sender" ON public.follow_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = follower_user_id
    AND follower_user_id <> following_user_id
    AND status = 'pending'
    AND NOT public.is_blocked((SELECT auth.uid()), following_user_id)
  );

DROP POLICY IF EXISTS "follow_requests_update_involved" ON public.follow_requests;
DROP POLICY IF EXISTS "follow_requests_update_target" ON public.follow_requests;

CREATE POLICY "follow_requests_update_by_target" ON public.follow_requests
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = following_user_id)
  WITH CHECK ((SELECT auth.uid()) = following_user_id);

CREATE POLICY "follow_requests_update_by_follower" ON public.follow_requests
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = follower_user_id)
  WITH CHECK ((SELECT auth.uid()) = follower_user_id AND status = 'pending');
