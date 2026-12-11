-- Migration: 20261211000004_content_reports_and_account_deletion.sql
--
-- 1. Content reporting (App Store Guideline 1.2 / Google Play UGC policy).
--    Members can report posts, comments, profiles, direct messages and domain-channel messages.
--    Reports are write-once for members: they can file and read their own reports, never edit
--    or delete them. Moderators work through the service role (dashboard or admin tooling).
--
-- 2. Account deletion support (App Store Guideline 5.1.1(v) / Google Play account deletion).
--    Deleting the auth user already cascades to every user-owned table (verified: every FK to
--    auth.users / profiles is ON DELETE CASCADE). Two things do not cascade and are handled by
--    the `delete-account` Edge Function: Storage files (listed with storage_objects_for_user,
--    removed through the Storage API) and message_status rows (no user FK).
--
-- Additive only: no existing table, row or policy is changed. Not applied to production.

-- ---------------------------------------------------------------------------
-- Content reports
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.content_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- SET NULL keeps the report for moderators if the reporter deletes their account.
  reporter_id uuid REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  target_type text NOT NULL CHECK (target_type IN ('post', 'comment', 'profile', 'message', 'domain_message')),
  target_id uuid NOT NULL,
  -- Author of the reported content; filled in by the trigger, never by the client.
  target_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reason text NOT NULL CHECK (reason IN (
    'spam', 'harassment', 'hate', 'violence', 'sexual', 'self_harm',
    'misinformation', 'impersonation', 'intellectual_property', 'other'
  )),
  details text CHECK (details IS NULL OR char_length(details) <= 1000),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewing', 'actioned', 'dismissed')),
  resolution_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  CONSTRAINT content_reports_one_per_target UNIQUE (reporter_id, target_type, target_id)
);

CREATE INDEX IF NOT EXISTS content_reports_status_created_idx ON public.content_reports (status, created_at DESC);
CREATE INDEX IF NOT EXISTS content_reports_target_idx ON public.content_reports (target_type, target_id);
CREATE INDEX IF NOT EXISTS content_reports_target_user_idx ON public.content_reports (target_user_id);

COMMENT ON TABLE public.content_reports IS
  'User reports of objectionable content. Members insert and read their own; moderators use the service role.';

-- Validates and normalises every member-filed report:
--   * reporter is always the caller, status always starts as open;
--   * the target must exist and be visible to the reporter (no probing hidden content);
--   * no reporting yourself; at most 20 reports per hour per member.
CREATE OR REPLACE FUNCTION public.content_reports_before_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_me uuid := auth.uid();
  v_owner uuid;
  v_visible boolean := false;
BEGIN
  -- Service-role inserts (moderation tooling) are trusted as given.
  IF v_me IS NULL THEN
    IF coalesce(auth.role(), '') = 'service_role' OR session_user = 'postgres' THEN
      RETURN NEW;
    END IF;
    RAISE EXCEPTION 'Sign in to report content' USING ERRCODE = '42501';
  END IF;

  NEW.reporter_id := v_me;
  NEW.status := 'open';
  NEW.resolution_note := NULL;
  NEW.reviewed_at := NULL;
  NEW.created_at := now();
  NEW.details := NULLIF(btrim(NEW.details), '');

  IF NEW.target_type = 'post' THEN
    SELECT p.user_id INTO v_owner FROM public.posts p WHERE p.id = NEW.target_id;
    v_visible := v_owner IS NOT NULL AND public.can_view_post(v_me, NEW.target_id);
  ELSIF NEW.target_type = 'comment' THEN
    SELECT c.user_id, public.can_view_post(v_me, c.post_id) INTO v_owner, v_visible
    FROM public.post_comments c WHERE c.id = NEW.target_id;
  ELSIF NEW.target_type = 'profile' THEN
    SELECT pr.id INTO v_owner FROM public.profiles pr WHERE pr.id = NEW.target_id;
    v_visible := v_owner IS NOT NULL;
  ELSIF NEW.target_type = 'message' THEN
    SELECT m.sender_id, public.is_member_of(m.conversation_id, v_me) INTO v_owner, v_visible
    FROM public.messages m WHERE m.id = NEW.target_id;
  ELSIF NEW.target_type = 'domain_message' THEN
    SELECT d.user_id INTO v_owner FROM public.domain_messages d WHERE d.id = NEW.target_id;
    v_visible := v_owner IS NOT NULL;
  END IF;

  IF v_owner IS NULL OR NOT coalesce(v_visible, false) THEN
    RAISE EXCEPTION 'That content is not available to report' USING ERRCODE = 'P0002';
  END IF;
  IF v_owner = v_me THEN
    RAISE EXCEPTION 'You cannot report your own content' USING ERRCODE = '22023';
  END IF;
  IF (SELECT count(*) FROM public.content_reports r
      WHERE r.reporter_id = v_me AND r.created_at > now() - interval '1 hour') >= 20 THEN
    RAISE EXCEPTION 'Too many reports. Try again later.' USING ERRCODE = '54000';
  END IF;

  NEW.target_user_id := v_owner;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.content_reports_before_insert() FROM PUBLIC;

DROP TRIGGER IF EXISTS content_reports_before_insert ON public.content_reports;
CREATE TRIGGER content_reports_before_insert
  BEFORE INSERT ON public.content_reports
  FOR EACH ROW EXECUTE FUNCTION public.content_reports_before_insert();

ALTER TABLE public.content_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "content_reports_insert_own" ON public.content_reports;
CREATE POLICY "content_reports_insert_own" ON public.content_reports
  FOR INSERT TO authenticated
  WITH CHECK (reporter_id = (SELECT auth.uid()) AND status = 'open');

DROP POLICY IF EXISTS "content_reports_select_own" ON public.content_reports;
CREATE POLICY "content_reports_select_own" ON public.content_reports
  FOR SELECT TO authenticated
  USING (reporter_id = (SELECT auth.uid()));
-- No UPDATE or DELETE policy: members cannot change or withdraw a filed report.

GRANT SELECT, INSERT ON public.content_reports TO authenticated;

-- ---------------------------------------------------------------------------
-- Account deletion: list a user's Storage objects (service role only)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.storage_objects_for_user(p_user_id uuid)
RETURNS TABLE (bucket_id text, name text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT o.bucket_id, o.name
  FROM storage.objects o
  WHERE o.owner_id = p_user_id::text
     OR o.name LIKE p_user_id::text || '/%'
     OR o.name LIKE '%/' || p_user_id::text || '/%';
$$;

REVOKE EXECUTE ON FUNCTION public.storage_objects_for_user(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.storage_objects_for_user(uuid) TO service_role;
