-- Migration 20261226000001: every account has notification switches, all on by default.
DO $$
DECLARE
  col record;
BEGIN
  SELECT data_type, is_nullable, column_default INTO col
  FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'user_private_details' AND column_name = 'notification_preferences';

  IF NOT FOUND THEN RAISE EXCEPTION 'notification_preferences column is missing'; END IF;
  IF col.data_type <> 'jsonb' OR col.is_nullable <> 'NO' THEN
    RAISE EXCEPTION 'notification_preferences should be NOT NULL jsonb, got % / %', col.data_type, col.is_nullable;
  END IF;
  IF split_part(col.column_default, '''', 2)::jsonb
     <> '{"direct_messages": true, "follow_requests": true, "interactions": true}'::jsonb THEN
    RAISE EXCEPTION 'unexpected default: %', col.column_default;
  END IF;
END $$;
