-- Migration: 20261226000003_location_visibility.sql
--
-- "Who can see my location" was only a label: city and country sat in public.profiles, which every
-- signed-in member can read. Now:
--
--   * public.user_private_details (owner-only) holds the member's location.
--   * public.profiles keeps a copy only while the choice is "everyone" and the account is public.
--   * public.get_profile_location() gives it to the owner, and to approved followers when allowed.
--
-- Triggers keep the copy right whichever client writes, so app versions that still save the
-- location to public.profiles keep working and cannot expose it.
--
-- No choice made means "followers", which is what Settings has always shown. Existing locations are
-- moved, not deleted.

ALTER TABLE public.user_private_details
  ADD COLUMN IF NOT EXISTS location text,
  ADD COLUMN IF NOT EXISTS location_place_name text,
  ADD COLUMN IF NOT EXISTS location_city text,
  ADD COLUMN IF NOT EXISTS location_state text,
  ADD COLUMN IF NOT EXISTS location_country text;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_private_details_location_check') THEN
    ALTER TABLE public.user_private_details ADD CONSTRAINT user_private_details_location_check CHECK (
      -- Same limits as profiles_details_length_check, because the copy has to fit there
      coalesce(char_length(location), 0) <= 160
      AND coalesce(char_length(location_place_name), 0) <= 200
      AND coalesce(char_length(location_city), 0) <= 80
      AND coalesce(char_length(location_state), 0) <= 80
      AND coalesce(char_length(location_country), 0) <= 80
    );
  END IF;
END $$;

-- Who may see it: 'everyone', 'followers' or 'only_me'. A private account never shows it to everyone.
CREATE OR REPLACE FUNCTION public.effective_location_visibility(p_settings jsonb, p_is_private boolean)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT CASE coalesce(p_settings->>'location_visibility', 'followers')
    WHEN 'everyone' THEN CASE WHEN coalesce(p_is_private, false) THEN 'followers' ELSE 'everyone' END
    WHEN 'followers' THEN 'followers'
    ELSE 'only_me'
  END;
$$;

-- profiles: move a newly written location to the private table, then keep or clear the public copy.
CREATE OR REPLACE FUNCTION public.profiles_apply_location_visibility()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  d public.user_private_details%ROWTYPE;
BEGIN
  -- Written by user_private_details_sync_location, which has already applied the choice
  IF pg_trigger_depth() > 1 THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE'
     AND (NEW.location, NEW.location_city, NEW.location_state, NEW.location_country)
         IS DISTINCT FROM (OLD.location, OLD.location_city, OLD.location_state, OLD.location_country)
     -- An older app that can't see a hidden location sends blanks: that is not a request to erase it
     AND coalesce(nullif(btrim(NEW.location), ''), nullif(btrim(NEW.location_city), ''),
                  nullif(btrim(NEW.location_state), ''), nullif(btrim(NEW.location_country), '')) IS NOT NULL
  THEN
    INSERT INTO public.user_private_details AS upd (user_id, location, location_city, location_state, location_country)
    VALUES (NEW.id, NEW.location, NEW.location_city, NEW.location_state, NEW.location_country)
    ON CONFLICT (user_id) DO UPDATE SET
      location = excluded.location,
      location_city = excluded.location_city,
      location_state = excluded.location_state,
      location_country = excluded.location_country,
      updated_at = now();
  END IF;

  SELECT * INTO d FROM public.user_private_details WHERE user_id = NEW.id;

  IF public.effective_location_visibility(d.privacy_settings, NEW.is_private) = 'everyone' THEN
    NEW.location := d.location;
    NEW.location_city := d.location_city;
    NEW.location_state := d.location_state;
    NEW.location_country := d.location_country;
  ELSE
    NEW.location := NULL;
    NEW.location_city := NULL;
    NEW.location_state := NULL;
    NEW.location_country := NULL;
  END IF;
  RETURN NEW;
END;
$$;

-- user_private_details: a changed location or choice updates the public copy.
CREATE OR REPLACE FUNCTION public.user_private_details_sync_location()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  -- Written by profiles_apply_location_visibility, which sets the public copy itself
  IF pg_trigger_depth() > 1 THEN
    RETURN NULL;
  END IF;

  IF TG_OP = 'DELETE' THEN
    UPDATE public.profiles
    SET location = NULL, location_city = NULL, location_state = NULL, location_country = NULL
    WHERE id = OLD.user_id;
    RETURN NULL;
  END IF;

  UPDATE public.profiles p
  SET location = CASE WHEN v.show THEN NEW.location END,
      location_city = CASE WHEN v.show THEN NEW.location_city END,
      location_state = CASE WHEN v.show THEN NEW.location_state END,
      location_country = CASE WHEN v.show THEN NEW.location_country END
  FROM (
    SELECT q.id, public.effective_location_visibility(NEW.privacy_settings, q.is_private) = 'everyone' AS show
    FROM public.profiles q WHERE q.id = NEW.user_id
  ) v
  WHERE p.id = v.id;
  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.profiles_apply_location_visibility() FROM public;
REVOKE ALL ON FUNCTION public.user_private_details_sync_location() FROM public;

-- Move what is already stored, before the triggers exist.
INSERT INTO public.user_private_details AS upd (user_id, location, location_city, location_state, location_country)
SELECT p.id, p.location, p.location_city, p.location_state, p.location_country
FROM public.profiles p
WHERE coalesce(p.location, p.location_city, p.location_state, p.location_country) IS NOT NULL
ON CONFLICT (user_id) DO UPDATE SET
  location = coalesce(upd.location, excluded.location),
  location_city = coalesce(upd.location_city, excluded.location_city),
  location_state = coalesce(upd.location_state, excluded.location_state),
  location_country = coalesce(upd.location_country, excluded.location_country);

DROP TRIGGER IF EXISTS profiles_location_visibility ON public.profiles;
CREATE TRIGGER profiles_location_visibility
  BEFORE INSERT OR UPDATE OF location, location_city, location_state, location_country, is_private
  ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.profiles_apply_location_visibility();

DROP TRIGGER IF EXISTS user_private_details_location_visibility ON public.user_private_details;
CREATE TRIGGER user_private_details_location_visibility
  AFTER INSERT OR DELETE OR UPDATE OF location, location_city, location_state, location_country, privacy_settings
  ON public.user_private_details
  FOR EACH ROW EXECUTE FUNCTION public.user_private_details_sync_location();

-- Clear the public copies that should not be there (the trigger above decides).
UPDATE public.profiles SET is_private = is_private
WHERE coalesce(location, location_city, location_state, location_country) IS NOT NULL;

-- A member's location, if the caller may see it; no row otherwise.
CREATE OR REPLACE FUNCTION public.get_profile_location(p_user_id uuid)
RETURNS TABLE (location text, location_city text, location_state text, location_country text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT d.location, d.location_city, d.location_state, d.location_country
  FROM public.user_private_details d
  JOIN public.profiles p ON p.id = d.user_id
  CROSS JOIN LATERAL (SELECT public.effective_location_visibility(d.privacy_settings, p.is_private) AS who) v
  WHERE d.user_id = p_user_id
    AND (SELECT auth.uid()) IS NOT NULL
    AND (
      d.user_id = (SELECT auth.uid())
      OR (
        NOT public.is_blocked((SELECT auth.uid()), d.user_id)
        AND (
          v.who = 'everyone'
          OR (v.who = 'followers' AND EXISTS (
            SELECT 1 FROM public.follow_requests f
            WHERE f.follower_user_id = (SELECT auth.uid())
              AND f.following_user_id = d.user_id
              AND f.status = 'accepted'
          ))
        )
      )
    );
$$;

REVOKE ALL ON FUNCTION public.get_profile_location(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_profile_location(uuid) TO authenticated, service_role;

NOTIFY pgrst, 'reload schema';
