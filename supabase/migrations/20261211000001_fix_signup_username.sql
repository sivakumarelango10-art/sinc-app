-- Migration: 20261211000001_fix_signup_username.sql
-- Fixes two bugs in public.handle_new_user() (from 20261026000004):
--
-- 1. Uppercase letters were stripped from usernames: the old code ran
--    REGEXP_REPLACE('[^a-z0-9_]') BEFORE LOWER(), so "John.Smith@x.com" became
--    "ohnmith_ab12". LOWER() now runs first.
-- 2. A username collision (same email prefix + same 4-char id prefix) raised a
--    unique violation and failed the whole sign-up. The suffix now grows until it
--    is unique.
--
-- Also reads the display name from `full_name` (Google OAuth and the mobile app
-- send it) before falling back to `name` and the email prefix.
--
-- Additive and idempotent: CREATE OR REPLACE only. No data is changed; existing
-- usernames are left as they are. Not yet applied to production.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  raw_name TEXT;
  base_username TEXT;
  candidate TEXT;
  suffix_len INT := 4;
BEGIN
  raw_name := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data->>'name'), ''),
    SPLIT_PART(NEW.email, '@', 1)
  );

  base_username := REGEXP_REPLACE(LOWER(SPLIT_PART(COALESCE(NEW.email, ''), '@', 1)), '[^a-z0-9_]', '', 'g');
  IF base_username IS NULL OR base_username = '' THEN
    base_username := 'user';
  END IF;
  base_username := LEFT(base_username, 24);

  LOOP
    candidate := base_username || '_' || SUBSTRING(REPLACE(NEW.id::text, '-', '') FROM 1 FOR suffix_len);
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.username = candidate);
    suffix_len := suffix_len + 4;
    IF suffix_len > 32 THEN
      -- The full id is unique by construction; this cannot loop forever.
      candidate := base_username || '_' || REPLACE(NEW.id::text, '-', '');
      EXIT;
    END IF;
  END LOOP;

  INSERT INTO public.profiles (id, name, username, role)
  VALUES (NEW.id, raw_name, candidate, 'Member')
  ON CONFLICT (id) DO NOTHING;

  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'user_private_details'
  ) THEN
    INSERT INTO public.user_private_details (user_id, email, created_at, updated_at)
    VALUES (NEW.id, NEW.email, NOW(), NOW())
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO postgres, supabase_auth_admin, service_role;
