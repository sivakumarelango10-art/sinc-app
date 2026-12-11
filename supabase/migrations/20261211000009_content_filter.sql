-- Migration: 20261211000009_content_filter.sql
--
-- Server-side filter for objectionable text in public user content (App Store guideline 1.2
-- "a method for filtering objectionable material"; Google Play UGC moderation). Members cannot
-- bypass it from any client because it runs as a BEFORE INSERT/UPDATE trigger.
--
-- Blocked phrases live in public.moderation_blocked_terms so moderators can extend the list
-- without a deploy (service role / SQL editor only; members cannot read or change it). Matching
-- is case-insensitive on whole words/phrases. The seed list is a starting point for spam, scams
-- and explicit content; the owner should extend it (see docs/MODERATION.md). Direct messages are
-- private conversations and are not filtered; they remain reportable.
--
-- Additive only.

CREATE TABLE IF NOT EXISTS public.moderation_blocked_terms (
  term text PRIMARY KEY CHECK (term = lower(btrim(term)) AND char_length(term) BETWEEN 2 AND 80),
  category text NOT NULL DEFAULT 'other' CHECK (category IN ('spam', 'scam', 'sexual', 'hate', 'violence', 'other')),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.moderation_blocked_terms ENABLE ROW LEVEL SECURITY;
-- No policies: only the service role and database owners can read or edit the list.
REVOKE ALL ON public.moderation_blocked_terms FROM anon, authenticated;

INSERT INTO public.moderation_blocked_terms (term, category) VALUES
  ('buy followers', 'spam'),
  ('free followers', 'spam'),
  ('cheap followers', 'spam'),
  ('click here to earn', 'spam'),
  ('work from home and earn', 'spam'),
  ('crypto giveaway', 'scam'),
  ('send me bitcoin', 'scam'),
  ('double your bitcoin', 'scam'),
  ('guaranteed returns', 'scam'),
  ('investment doubler', 'scam'),
  ('onlyfans', 'sexual'),
  ('porn', 'sexual'),
  ('nudes', 'sexual'),
  ('xxx', 'sexual'),
  ('sex chat', 'sexual')
ON CONFLICT (term) DO NOTHING;

-- True when the text contains a blocked phrase as a whole word or phrase.
CREATE OR REPLACE FUNCTION public.contains_blocked_terms(p_text text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p_text IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.moderation_blocked_terms t
    WHERE lower(p_text) ~ ('(^|[^[:alnum:]])' || regexp_replace(t.term, '([.^$|()\[\]{}*+?\\])', '\\\1', 'g') || '($|[^[:alnum:]])')
  );
$$;
REVOKE EXECUTE ON FUNCTION public.contains_blocked_terms(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.contains_blocked_terms(text) TO authenticated;

-- One trigger function for every filtered table; TG_ARGV[0] names the text column.
CREATE OR REPLACE FUNCTION public.reject_blocked_terms()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_text text := to_jsonb(NEW) ->> TG_ARGV[0];
BEGIN
  -- Moderation tooling (service role / database owner) is not filtered.
  IF coalesce(auth.role(), '') = 'service_role' OR current_user IN ('postgres', 'supabase_admin') THEN
    RETURN NEW;
  END IF;
  IF public.contains_blocked_terms(v_text) THEN
    RAISE EXCEPTION 'This contains language that is not allowed on SINC. Please edit it and try again.'
      USING ERRCODE = 'P0001', HINT = 'blocked_terms';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS posts_reject_blocked_terms ON public.posts;
CREATE TRIGGER posts_reject_blocked_terms BEFORE INSERT OR UPDATE OF content ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.reject_blocked_terms('content');

DROP TRIGGER IF EXISTS post_comments_reject_blocked_terms ON public.post_comments;
CREATE TRIGGER post_comments_reject_blocked_terms BEFORE INSERT OR UPDATE OF content ON public.post_comments
  FOR EACH ROW EXECUTE FUNCTION public.reject_blocked_terms('content');

DROP TRIGGER IF EXISTS updates_reject_blocked_terms ON public.updates;
CREATE TRIGGER updates_reject_blocked_terms BEFORE INSERT OR UPDATE OF content ON public.updates
  FOR EACH ROW EXECUTE FUNCTION public.reject_blocked_terms('content');

DROP TRIGGER IF EXISTS domain_messages_reject_blocked_terms ON public.domain_messages;
CREATE TRIGGER domain_messages_reject_blocked_terms BEFORE INSERT OR UPDATE OF content ON public.domain_messages
  FOR EACH ROW EXECUTE FUNCTION public.reject_blocked_terms('content');
