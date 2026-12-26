-- Migration 20261226000002: private profile fields are stored, and only their owner can read them.
BEGIN;
DO $$
DECLARE
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  n int;
BEGIN
  INSERT INTO auth.users (id, email) VALUES (a, a || '@example.test'), (b, b || '@example.test');
  INSERT INTO public.profiles (id, name, username) VALUES
    (a, 'A', 'a_' || left(a::text, 8)), (b, 'B', 'b_' || left(b::text, 8)) ON CONFLICT (id) DO NOTHING;

  PERFORM set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  PERFORM set_config('request.jwt.claim.sub', a::text, true);
  SET LOCAL ROLE authenticated;
  INSERT INTO public.user_private_details (user_id, date_of_birth, gender, location_pincode, location_latitude, privacy_settings)
  VALUES (a, '2000-01-31', 'female', '600001', 13.08, '{"dob_visibility": "only_me"}')
  ON CONFLICT (user_id) DO UPDATE SET
    date_of_birth = excluded.date_of_birth, gender = excluded.gender, location_pincode = excluded.location_pincode,
    location_latitude = excluded.location_latitude, privacy_settings = excluded.privacy_settings;
  SELECT count(*) INTO n FROM public.user_private_details
  WHERE user_id = a AND date_of_birth = '2000-01-31' AND privacy_settings->>'dob_visibility' = 'only_me';
  IF n <> 1 THEN RAISE EXCEPTION 'owner cannot read back private fields'; END IF;

  BEGIN
    UPDATE public.user_private_details SET privacy_settings = '"everyone"' WHERE user_id = a;
    RAISE EXCEPTION 'privacy_settings accepted a value that is not an object';
  EXCEPTION WHEN check_violation THEN NULL;
  END;

  PERFORM set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  PERFORM set_config('request.jwt.claim.sub', b::text, true);
  SELECT count(*) INTO n FROM public.user_private_details WHERE user_id = a;
  IF n <> 0 THEN RAISE EXCEPTION 'another member can read private fields'; END IF;
  RESET ROLE;
END $$;
ROLLBACK;
