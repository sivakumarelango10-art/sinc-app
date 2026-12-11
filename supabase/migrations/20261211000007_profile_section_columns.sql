-- Migration: 20261211000007_profile_section_columns.sql
--
-- The profile section forms (experience, education, certifications, achievements) collect fields
-- that had no column, so every insert failed with "column ... does not exist" (PostgREST 42703)
-- and members could not add any of these sections. Found by the visual test harness on
-- kxwggglfcjkkvrlcgvya; the same schema comes from the production baseline.
--
-- The services now write the existing canonical columns for renamed fields (job_title -> role,
-- title -> name, expiration_date -> expiry_date, start/end dates -> start_year/end_year,
-- achievement_date -> date). This migration adds only the fields that had nowhere to go.
--
-- Additive only: nullable columns or columns with defaults. No data, policy or constraint changes.

ALTER TABLE public.profile_experience
  ADD COLUMN IF NOT EXISTS employment_type text,
  ADD COLUMN IF NOT EXISTS skills text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS updated_at timestamptz;

ALTER TABLE public.profile_education
  ADD COLUMN IF NOT EXISTS is_current boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS activities text,
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS skills text[] NOT NULL DEFAULT '{}';

ALTER TABLE public.profile_certifications
  ADD COLUMN IF NOT EXISTS does_not_expire boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS media_url text,
  ADD COLUMN IF NOT EXISTS skills text[] NOT NULL DEFAULT '{}';

ALTER TABLE public.profile_achievements
  ADD COLUMN IF NOT EXISTS organization text,
  ADD COLUMN IF NOT EXISTS credential_id text,
  ADD COLUMN IF NOT EXISTS credential_url text,
  ADD COLUMN IF NOT EXISTS image_url text,
  ADD COLUMN IF NOT EXISTS skills text[] NOT NULL DEFAULT '{}';
