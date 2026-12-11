-- Migration: 20261211000005_realtime_publication.sql
--
-- The web and mobile apps subscribe to Postgres changes (supabase.channel(...).on('postgres_changes'))
-- on the tables below, but no migration added them to the `supabase_realtime` publication. On a
-- database built only from these migrations no change events were delivered, so feeds, DMs,
-- domain channels and notifications did not update live.
--
-- Realtime checks each subscriber's RLS SELECT policies before delivering a row, so publishing a
-- table does not widen who can read it.
--
-- Additive and idempotent: tables already in the publication are skipped. No data or policy changes.

DO $$
DECLARE
  t text;
  realtime_tables text[] := ARRAY[
    'posts',
    'post_likes',
    'post_comments',
    'post_shares',
    'post_saves',
    'messages',
    'domain_messages',
    'notifications',
    'follow_requests',
    'updates'
  ];
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    CREATE PUBLICATION supabase_realtime;
  END IF;

  FOREACH t IN ARRAY realtime_tables LOOP
    IF to_regclass(format('public.%I', t)) IS NOT NULL
       AND NOT EXISTS (
         SELECT 1 FROM pg_publication_tables
         WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = t
       ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
    END IF;
  END LOOP;
END
$$;
