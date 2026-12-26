-- Migration: 20261226000002_private_profile_fields.sql
--
-- The website sends date of birth, gender, exact address and privacy choices to
-- public.user_private_details, but the table had no columns for them, so they were never stored.
-- The names match what the website already sends.
--
-- Additive only: nullable columns and checks on them. The table's owner-only access rules
-- already cover new columns, so nobody but the owner can read these values.

ALTER TABLE public.user_private_details
  ADD COLUMN IF NOT EXISTS date_of_birth date,
  ADD COLUMN IF NOT EXISTS gender text,
  ADD COLUMN IF NOT EXISTS gender_custom text,
  ADD COLUMN IF NOT EXISTS location_address text,
  ADD COLUMN IF NOT EXISTS location_area text,
  ADD COLUMN IF NOT EXISTS location_landmark text,
  ADD COLUMN IF NOT EXISTS location_pincode text,
  ADD COLUMN IF NOT EXISTS location_latitude double precision,
  ADD COLUMN IF NOT EXISTS location_longitude double precision,
  ADD COLUMN IF NOT EXISTS privacy_settings jsonb;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_private_details_fields_check') THEN
    ALTER TABLE public.user_private_details ADD CONSTRAINT user_private_details_fields_check CHECK (
      coalesce(char_length(gender), 0) <= 40
      AND coalesce(char_length(gender_custom), 0) <= 80
      AND coalesce(char_length(location_address), 0) <= 500
      AND coalesce(char_length(location_area), 0) <= 200
      AND coalesce(char_length(location_landmark), 0) <= 200
      AND coalesce(char_length(location_pincode), 0) <= 20
      AND (privacy_settings IS NULL OR jsonb_typeof(privacy_settings) = 'object')
    );
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
