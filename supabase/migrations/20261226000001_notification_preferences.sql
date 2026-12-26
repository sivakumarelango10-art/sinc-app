-- Migration: 20261226000001_notification_preferences.sql
--
-- The notification switches in Settings were kept only in the browser, so the server sent every
-- push regardless. This stores them on the account, where send-web-push already looks for them.
--
-- Additive only: one column with a default. The table's owner-only access rules already cover it.

ALTER TABLE public.user_private_details
  ADD COLUMN IF NOT EXISTS notification_preferences jsonb NOT NULL
  DEFAULT '{"direct_messages": true, "follow_requests": true, "interactions": true}'::jsonb;

NOTIFY pgrst, 'reload schema';
