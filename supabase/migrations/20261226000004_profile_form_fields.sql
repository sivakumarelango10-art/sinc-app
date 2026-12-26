-- Migration: 20261226000004_profile_form_fields.sql
--
-- Edit Profile and the setup wizard collect details that had no column, so the website dropped them
-- (and, with them, columns that did exist, such as profession and links).
--
--   * public.profiles: what the profile page shows to other members.
--   * public.user_private_details (owner-only): profession details and work preferences, which are not
--     shown to anyone else.
--
-- Additive only. NULL means the member has never saved that field.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS first_name text,
  ADD COLUMN IF NOT EXISTS last_name text,
  ADD COLUMN IF NOT EXISTS professional_photo_url text,
  ADD COLUMN IF NOT EXISTS languages text[],
  ADD COLUMN IF NOT EXISTS skills_technical text[],
  ADD COLUMN IF NOT EXISTS skills_soft text[],
  ADD COLUMN IF NOT EXISTS skills_languages text[],
  ADD COLUMN IF NOT EXISTS skills_tools text[],
  ADD COLUMN IF NOT EXISTS skills_technologies text[],
  ADD COLUMN IF NOT EXISTS skills_expertise text[],
  ADD COLUMN IF NOT EXISTS onboarding_completed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS profile_setup_completed_steps integer[] NOT NULL DEFAULT '{}';

ALTER TABLE public.user_private_details
  ADD COLUMN IF NOT EXISTS profession_details jsonb,
  ADD COLUMN IF NOT EXISTS preferred_work_location text[],
  ADD COLUMN IF NOT EXISTS preferences jsonb;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_form_fields_check') THEN
    ALTER TABLE public.profiles ADD CONSTRAINT profiles_form_fields_check CHECK (
      coalesce(char_length(first_name), 0) <= 120
      AND coalesce(char_length(last_name), 0) <= 120
      -- A link to the uploaded photo, never the image itself
      AND coalesce(char_length(professional_photo_url), 0) <= 2000
      AND coalesce(char_length(languages::text), 0) <= 4000
      AND coalesce(char_length(skills_technical::text), 0) <= 10000
      AND coalesce(char_length(skills_soft::text), 0) <= 10000
      AND coalesce(char_length(skills_languages::text), 0) <= 10000
      AND coalesce(char_length(skills_tools::text), 0) <= 10000
      AND coalesce(char_length(skills_technologies::text), 0) <= 10000
      AND coalesce(char_length(skills_expertise::text), 0) <= 10000
      AND cardinality(profile_setup_completed_steps) <= 20
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_private_details_form_fields_check') THEN
    ALTER TABLE public.user_private_details ADD CONSTRAINT user_private_details_form_fields_check CHECK (
      coalesce(jsonb_typeof(profession_details), 'object') = 'object'
      AND coalesce(jsonb_typeof(preferences), 'object') = 'object'
      AND coalesce(char_length(profession_details::text), 0) <= 20000
      AND coalesce(char_length(preferences::text), 0) <= 10000
      AND coalesce(char_length(preferred_work_location::text), 0) <= 1000
    );
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
