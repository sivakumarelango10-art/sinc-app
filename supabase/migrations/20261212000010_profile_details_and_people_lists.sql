-- Migration: 20261212000010_profile_details_and_people_lists.sql
--
-- 1. Profile details. The Android app's profile-strength checklist asks for location, profession,
--    and portfolio/links, and the website's setup wizard already sends these fields, but public.profiles
--    had no columns for them: the website's update failed with 42703 and fell back to saving only
--    name/role/bio/skills/domains, so the values were silently lost. These columns use the same names
--    the website already writes.
--
-- 2. People lists. follow_requests is readable only by the two members involved, so nobody could
--    list another member's followers or following, and follower counts for other members only
--    counted rows the viewer was part of. get_follow_counts / get_follow_list return accepted
--    follows only, respect blocks in both directions, and return no list for a private profile
--    the viewer cannot see (same rule as posts: public.can_view_user_content).
--
-- 3. Blocked accounts. profiles_select_unblocked hides the profiles of members you blocked, so the
--    app could not show who you blocked. get_blocked_accounts returns only the caller's own blocks.
--    Unblocking uses the existing blocked_users_delete_own policy.
--
-- Additive only: nullable columns, length checks on the new columns, new functions. No data,
-- existing policy or RLS changes.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS location text,
  ADD COLUMN IF NOT EXISTS location_city text,
  ADD COLUMN IF NOT EXISTS location_state text,
  ADD COLUMN IF NOT EXISTS location_country text,
  ADD COLUMN IF NOT EXISTS profession_type text,
  ADD COLUMN IF NOT EXISTS portfolio_url text,
  ADD COLUMN IF NOT EXISTS github_url text,
  ADD COLUMN IF NOT EXISTS linkedin_url text,
  ADD COLUMN IF NOT EXISTS other_links jsonb NOT NULL DEFAULT '[]'::jsonb;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_details_length_check') THEN
    ALTER TABLE public.profiles ADD CONSTRAINT profiles_details_length_check CHECK (
      coalesce(char_length(location), 0) <= 160
      AND coalesce(char_length(location_city), 0) <= 80
      AND coalesce(char_length(location_state), 0) <= 80
      AND coalesce(char_length(location_country), 0) <= 80
      AND coalesce(char_length(profession_type), 0) <= 40
      AND coalesce(char_length(portfolio_url), 0) <= 500
      AND coalesce(char_length(github_url), 0) <= 500
      AND coalesce(char_length(linkedin_url), 0) <= 500
      AND jsonb_typeof(other_links) = 'array'
      AND jsonb_array_length(other_links) <= 10
    );
  END IF;
END $$;

-- Follower / following counts for any member the caller is not blocked from.
CREATE OR REPLACE FUNCTION public.get_follow_counts(p_user_id uuid)
RETURNS TABLE (followers bigint, following bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    (SELECT count(*) FROM public.follow_requests f
      WHERE f.following_user_id = p_user_id AND f.status = 'accepted'
        AND NOT public.is_blocked((SELECT auth.uid()), f.follower_user_id)),
    (SELECT count(*) FROM public.follow_requests f
      WHERE f.follower_user_id = p_user_id AND f.status = 'accepted'
        AND NOT public.is_blocked((SELECT auth.uid()), f.following_user_id))
  WHERE (SELECT auth.uid()) IS NOT NULL
    AND NOT public.is_blocked((SELECT auth.uid()), p_user_id);
$$;

-- p_kind = 'followers' (who follows p_user_id) or 'following' (who p_user_id follows).
CREATE OR REPLACE FUNCTION public.get_follow_list(p_user_id uuid, p_kind text)
RETURNS TABLE (id uuid, name text, username text, role text, avatar_url text, followed_at timestamptz)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p.id, p.name, p.username, p.role, p.avatar_url, coalesce(f.accepted_at, f.created_at)
  FROM public.follow_requests f
  JOIN public.profiles p
    ON p.id = CASE WHEN p_kind = 'followers' THEN f.follower_user_id ELSE f.following_user_id END
  WHERE (SELECT auth.uid()) IS NOT NULL
    AND p_kind IN ('followers', 'following')
    AND f.status = 'accepted'
    AND CASE WHEN p_kind = 'followers' THEN f.following_user_id ELSE f.follower_user_id END = p_user_id
    AND public.can_view_user_content((SELECT auth.uid()), p_user_id)
    AND NOT public.is_blocked((SELECT auth.uid()), p.id)
  ORDER BY coalesce(f.accepted_at, f.created_at) DESC
  LIMIT 500;
$$;

-- The caller's own block list, with enough profile data to show and unblock each member.
CREATE OR REPLACE FUNCTION public.get_blocked_accounts()
RETURNS TABLE (id uuid, name text, username text, avatar_url text, blocked_at timestamptz)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p.id, p.name, p.username, p.avatar_url, b.created_at
  FROM public.blocked_users b
  JOIN public.profiles p ON p.id = b.blocked_user_id
  WHERE b.blocker_user_id = (SELECT auth.uid())
  ORDER BY b.created_at DESC;
$$;

REVOKE ALL ON FUNCTION public.get_follow_counts(uuid) FROM public, anon;
REVOKE ALL ON FUNCTION public.get_follow_list(uuid, text) FROM public, anon;
REVOKE ALL ON FUNCTION public.get_blocked_accounts() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_follow_counts(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_follow_list(uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_blocked_accounts() TO authenticated, service_role;
