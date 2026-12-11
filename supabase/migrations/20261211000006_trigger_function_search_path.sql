-- Migration: 20261211000006_trigger_function_search_path.sql
--
-- Security advisor 0011 (function_search_path_mutable): two trigger functions ran with the
-- caller's search_path. Pin it to an empty path. Both bodies only use NEW/OLD and now()
-- (pg_catalog is always searched), so behaviour is unchanged.
--
-- No table, row or policy is changed.

ALTER FUNCTION public.update_posts_updated_at() SET search_path = '';
ALTER FUNCTION public.set_follow_request_accepted_at() SET search_path = '';
