-- Migration: 20261211000008_stories_hardening.sql
--
-- Stories ("Updates" in the product: 24-hour posts in public.updates, views in public.update_views,
-- media in the updates-media bucket) were readable only while live, but:
--   1. the owner could UPDATE expires_at (or INSERT any expires_at), so a story could live forever;
--   2. the updates-media bucket was PUBLIC: any media URL kept working for anyone, after expiry,
--      for blocked members and for private profiles;
--   3. stories could not be reported (content_reports had no 'update' target);
--   4. expired rows were never removed.
-- This migration fixes all four and adds profiles.appearance (theme preference shared by web and
-- mobile). Additive or tightening only: no rows are deleted by the migration itself, and no
-- policy is loosened. The one dropped policy (updates_media_select_visibility) is replaced in the
-- same transaction by a stricter version with the same name.

-- 0. Explicit acceptance of the Terms and Community Guidelines before posting stories -------------
-- (Google Play UGC policy: users must accept the terms before creating content, and it cannot be
-- skipped. Members record it themselves from the composer; it is their own row.)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS community_terms_accepted_at timestamptz;

CREATE OR REPLACE FUNCTION public.has_accepted_community_terms(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = p_user_id AND p.community_terms_accepted_at IS NOT NULL);
$$;
REVOKE EXECUTE ON FUNCTION public.has_accepted_community_terms(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_accepted_community_terms(uuid) TO authenticated;

-- 1. Lifetime is decided by the database, not the client ---------------------------------------
CREATE OR REPLACE FUNCTION public.updates_enforce_lifetime()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  -- Moderation tooling: the service role, or a database owner in the SQL editor. current_user (not
  -- session_user) so a member's request is never treated as trusted.
  v_trusted boolean := coalesce(auth.role(), '') = 'service_role' OR current_user IN ('postgres', 'supabase_admin');
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NOT v_trusted AND NOT public.has_accepted_community_terms(NEW.user_id) THEN
      RAISE EXCEPTION 'Accept the Terms and Community Guidelines before posting a story' USING ERRCODE = '42501', HINT = 'community_terms';
    END IF;
    NEW.created_at := now();
    NEW.expires_at := now() + interval '24 hours';
    -- Media must live in the author's own folder: updates/<user_id>/<update_id>/<file>.
    IF NEW.media_url IS NOT NULL AND position(('updates/' || NEW.user_id::text || '/') IN NEW.media_url) = 0 THEN
      RAISE EXCEPTION 'Story media must be uploaded by its author' USING ERRCODE = '42501';
    END IF;
  ELSE
    NEW.id := OLD.id;
    NEW.user_id := OLD.user_id;
    NEW.created_at := OLD.created_at;
    NEW.media_url := OLD.media_url;
    NEW.media_type := OLD.media_type;
    -- Moderation tooling may end a story early; nobody can extend one.
    IF NOT (v_trusted AND NEW.expires_at <= OLD.expires_at) THEN
      NEW.expires_at := OLD.expires_at;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS updates_enforce_lifetime ON public.updates;
CREATE TRIGGER updates_enforce_lifetime
  BEFORE INSERT OR UPDATE ON public.updates
  FOR EACH ROW EXECUTE FUNCTION public.updates_enforce_lifetime();

-- Captions stay short (the viewer shows them over the media). NOT VALID: existing rows untouched.
ALTER TABLE public.updates DROP CONSTRAINT IF EXISTS updates_content_length;
ALTER TABLE public.updates ADD CONSTRAINT updates_content_length CHECK (content IS NULL OR char_length(content) <= 500) NOT VALID;

CREATE INDEX IF NOT EXISTS updates_live_idx ON public.updates (expires_at DESC, user_id);

-- 2. Private media, readable only while the story is visible to you -----------------------------
UPDATE storage.buckets
SET public = false,
    file_size_limit = 52428800, -- 50 MB
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'video/mp4', 'video/quicktime', 'video/webm']
WHERE id = 'updates-media';

-- Object names are updates/<author_id>/<update_id>/<file>.
CREATE OR REPLACE FUNCTION public.can_view_update_media(p_name text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.updates u
    WHERE u.id::text = split_part(p_name, '/', 3)
      AND u.user_id::text = split_part(p_name, '/', 2)
      AND u.expires_at > now()
      AND public.can_view_user_content((SELECT auth.uid()), u.user_id)
  );
$$;
REVOKE EXECUTE ON FUNCTION public.can_view_update_media(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_view_update_media(text) TO authenticated;

DROP POLICY IF EXISTS updates_media_select_visibility ON storage.objects;
CREATE POLICY updates_media_select_visibility ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'updates-media'
    AND (
      (SELECT auth.uid())::text = (storage.foldername(name))[2] -- the author
      OR public.can_view_update_media(name)                   -- a live story you may see
    )
  );

-- 3. Stories can be reported ---------------------------------------------------------------------
ALTER TABLE public.content_reports DROP CONSTRAINT IF EXISTS content_reports_target_type_check;
ALTER TABLE public.content_reports ADD CONSTRAINT content_reports_target_type_check
  CHECK (target_type IN ('post', 'comment', 'profile', 'message', 'domain_message', 'update'));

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
  ELSIF NEW.target_type = 'update' THEN
    SELECT u.user_id, (u.expires_at > now() AND public.can_view_user_content(v_me, u.user_id))
    INTO v_owner, v_visible
    FROM public.updates u WHERE u.id = NEW.target_id;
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

-- 4. Expired stories are removed (kept while a report on them is still open) ----------------------
CREATE OR REPLACE FUNCTION public.purge_expired_updates()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_count integer;
BEGIN
  DELETE FROM public.updates u
  WHERE u.expires_at < now() - interval '1 day'
    AND NOT EXISTS (
      SELECT 1 FROM public.content_reports r
      WHERE r.target_type = 'update' AND r.target_id = u.id AND r.status IN ('open', 'reviewing')
    );
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.purge_expired_updates() FROM PUBLIC, anon, authenticated;

-- Hourly purge via pg_cron (available on Supabase; enabled here if it is not already).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_available_extensions WHERE name = 'pg_cron') THEN
    CREATE EXTENSION IF NOT EXISTS pg_cron;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.schedule('purge-expired-updates', '17 * * * *', 'SELECT public.purge_expired_updates()');
  END IF;
END;
$$;

-- 5. Theme preference shared by web and mobile ---------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS appearance text NOT NULL DEFAULT 'system';
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_appearance_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_appearance_check CHECK (appearance IN ('system', 'light', 'dark'));
