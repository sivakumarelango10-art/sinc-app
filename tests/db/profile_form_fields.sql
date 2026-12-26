-- Migration 20261226000004: everything Edit Profile collects is stored; work details stay with the owner.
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

  UPDATE public.profiles SET
    first_name = 'Mary Ann', last_name = 'Smith', professional_photo_url = 'https://example.com/p.jpg',
    languages = '{English,Tamil}', profession_type = 'student',
    portfolio_url = 'https://example.com', other_links = '[{"title": "Blog", "url": "https://example.com/blog"}]',
    skills = '{React,Writing}', skills_technical = '{React}', skills_soft = '{Writing}', skills_languages = '{}',
    skills_tools = '{}', skills_technologies = '{}', skills_expertise = '{}',
    onboarding_completed = true, profile_setup_completed_steps = '{1,2,3}'
  WHERE id = a;
  INSERT INTO public.user_private_details (user_id, profession_details, preferred_work_location, preferences)
  VALUES (a, '{"institution": "Anna University"}', '{Remote}', '{"roleTypes": ["Full-time"]}')
  ON CONFLICT (user_id) DO UPDATE SET profession_details = excluded.profession_details,
    preferred_work_location = excluded.preferred_work_location, preferences = excluded.preferences;
  SELECT count(*) INTO n FROM public.user_private_details
  WHERE user_id = a AND profession_details->>'institution' = 'Anna University' AND preferred_work_location = '{Remote}';
  IF n <> 1 THEN RAISE EXCEPTION 'owner cannot read back work details'; END IF;

  BEGIN
    UPDATE public.profiles SET professional_photo_url = 'data:image/png;base64,' || repeat('A', 3000) WHERE id = a;
    RAISE EXCEPTION 'an image was stored in place of its link';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE public.user_private_details SET preferences = '[]' WHERE user_id = a;
    RAISE EXCEPTION 'preferences accepted a value that is not an object';
  EXCEPTION WHEN check_violation THEN NULL;
  END;

  PERFORM set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  PERFORM set_config('request.jwt.claim.sub', b::text, true);
  SELECT count(*) INTO n FROM public.profiles
  WHERE id = a AND languages = '{English,Tamil}' AND skills_technical = '{React}' AND profession_type = 'student';
  IF n <> 1 THEN RAISE EXCEPTION 'another member cannot see the public details'; END IF;
  SELECT count(*) INTO n FROM public.user_private_details WHERE user_id = a;
  IF n <> 0 THEN RAISE EXCEPTION 'another member can read work details'; END IF;
  UPDATE public.profiles SET first_name = 'Hacked' WHERE id = a;
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 0 THEN RAISE EXCEPTION 'another member can edit the details'; END IF;
  RESET ROLE;
END $$;
ROLLBACK;
