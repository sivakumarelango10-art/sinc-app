-- Migration 20261226000003: "Who can see my location" is enforced by the database.
BEGIN;
CREATE FUNCTION pg_temp.act_as(u uuid) RETURNS void LANGUAGE sql AS $$
  SELECT set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true),
         set_config('request.jwt.claim.sub', u::text, true);
$$;
-- What a member sees through the two ways in: the profile row and the function
CREATE FUNCTION pg_temp.seen(viewer uuid, owner uuid) RETURNS text LANGUAGE plpgsql AS $$
DECLARE pub text; fn text;
BEGIN
  PERFORM pg_temp.act_as(viewer);
  SET LOCAL ROLE authenticated;
  SELECT location_city INTO pub FROM public.profiles WHERE id = owner;
  SELECT location_city INTO fn FROM public.get_profile_location(owner);
  RESET ROLE;
  RETURN coalesce(pub, '-') || '/' || coalesce(fn, '-');
END $$;
CREATE FUNCTION pg_temp.expect(label text, got text, want text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF got IS DISTINCT FROM want THEN RAISE EXCEPTION '%: got %, want %', label, got, want; END IF; END $$;

DO $$
DECLARE
  o uuid := gen_random_uuid();  -- owner
  f uuid := gen_random_uuid();  -- approved follower
  s uuid := gen_random_uuid();  -- stranger
  u uuid;
  city text;
BEGIN
  FOREACH u IN ARRAY ARRAY[o, f, s] LOOP
    INSERT INTO auth.users (id, email) VALUES (u, u || '@example.test');
    INSERT INTO public.profiles (id, name, username) VALUES (u, 'T', 't_' || left(u::text, 8)) ON CONFLICT (id) DO NOTHING;
  END LOOP;
  INSERT INTO public.follow_requests (follower_user_id, following_user_id, status) VALUES (f, o, 'accepted');

  -- Saved the way older apps do it, with no choice made: followers only
  PERFORM pg_temp.act_as(o);
  SET LOCAL ROLE authenticated;
  UPDATE public.profiles SET location = 'Chennai, India', location_city = 'Chennai', location_country = 'India' WHERE id = o;
  RESET ROLE;
  PERFORM pg_temp.expect('default, owner', pg_temp.seen(o, o), '-/Chennai');
  PERFORM pg_temp.expect('default, follower', pg_temp.seen(f, o), '-/Chennai');
  PERFORM pg_temp.expect('default, stranger', pg_temp.seen(s, o), '-/-');

  -- Everyone
  PERFORM pg_temp.act_as(o);
  SET LOCAL ROLE authenticated;
  UPDATE public.user_private_details SET privacy_settings = '{"location_visibility": "everyone"}' WHERE user_id = o;
  RESET ROLE;
  PERFORM pg_temp.expect('everyone, stranger', pg_temp.seen(s, o), 'Chennai/Chennai');

  -- Private account: "everyone" means followers; public again brings it back
  UPDATE public.profiles SET is_private = true WHERE id = o;
  PERFORM pg_temp.expect('private account, stranger', pg_temp.seen(s, o), '-/-');
  PERFORM pg_temp.expect('private account, follower', pg_temp.seen(f, o), '-/Chennai');
  UPDATE public.profiles SET is_private = false WHERE id = o;
  PERFORM pg_temp.expect('public account again', pg_temp.seen(s, o), 'Chennai/Chennai');

  -- Saved the new way, straight to the private table
  PERFORM pg_temp.act_as(o);
  SET LOCAL ROLE authenticated;
  UPDATE public.user_private_details SET location_city = 'Madurai', location = 'Madurai, India' WHERE user_id = o;
  RESET ROLE;
  PERFORM pg_temp.expect('new city, stranger', pg_temp.seen(s, o), 'Madurai/Madurai');

  -- Only me
  UPDATE public.user_private_details SET privacy_settings = '{"location_visibility": "only_me"}' WHERE user_id = o;
  PERFORM pg_temp.expect('only me, owner', pg_temp.seen(o, o), '-/Madurai');
  PERFORM pg_temp.expect('only me, follower', pg_temp.seen(f, o), '-/-');
  PERFORM pg_temp.expect('only me, stranger', pg_temp.seen(s, o), '-/-');

  -- An older app writing while hidden neither exposes nor erases it
  UPDATE public.profiles SET location = 'Salem, India', location_city = 'Salem', location_country = 'India' WHERE id = o;
  PERFORM pg_temp.expect('older app write stays hidden', pg_temp.seen(f, o), '-/-');
  UPDATE public.profiles SET location = '', location_city = '', location_country = '', bio = 'x' WHERE id = o;
  SELECT location_city INTO city FROM public.user_private_details WHERE user_id = o;
  PERFORM pg_temp.expect('blank write keeps the location', city, 'Salem');

  -- The owner can clear it
  UPDATE public.user_private_details
  SET location = NULL, location_city = NULL, location_country = NULL, privacy_settings = '{"location_visibility": "everyone"}'
  WHERE user_id = o;
  PERFORM pg_temp.expect('cleared', pg_temp.seen(s, o), '-/-');

  -- Blocked members see nothing
  UPDATE public.user_private_details SET location_city = 'Chennai', privacy_settings = '{"location_visibility": "followers"}' WHERE user_id = o;
  PERFORM pg_temp.expect('follower before block', pg_temp.seen(f, o), '-/Chennai');
  INSERT INTO public.blocked_users (blocker_user_id, blocked_user_id) VALUES (o, f);
  PERFORM pg_temp.expect('blocked follower', pg_temp.seen(f, o), '-/-');

  -- Nobody signed in, and account deletion still works
  PERFORM set_config('request.jwt.claims', '', true), set_config('request.jwt.claim.sub', '', true);
  IF EXISTS (SELECT 1 FROM public.get_profile_location(o)) THEN RAISE EXCEPTION 'location returned without a signed-in member'; END IF;
  DELETE FROM public.profiles WHERE id = o;
  IF EXISTS (SELECT 1 FROM public.user_private_details WHERE user_id = o) THEN RAISE EXCEPTION 'private row left after deletion'; END IF;
END $$;
ROLLBACK;
