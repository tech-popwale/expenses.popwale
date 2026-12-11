-- Read-only assertions: no user or role rows are changed.
DO $$
DECLARE chosen_id uuid; previous_claim text;
BEGIN
  SELECT user_id INTO chosen_id FROM public.user_roles WHERE role = 'superadmin' LIMIT 1;
  IF chosen_id IS NULL THEN RAISE EXCEPTION 'A bootstrapped superadmin is required'; END IF;
  IF NOT public.has_role(chosen_id, 'superadmin') THEN RAISE EXCEPTION 'Superadmin role lookup failed'; END IF;
  IF public.has_role('00000000-0000-0000-0000-000000000000', 'admin') THEN RAISE EXCEPTION 'Unassigned user received admin access'; END IF;
  IF has_table_privilege('authenticated', 'public.user_roles', 'INSERT') OR has_table_privilege('authenticated', 'public.user_roles', 'UPDATE') OR has_table_privilege('authenticated', 'public.user_roles', 'DELETE') THEN RAISE EXCEPTION 'Direct role writes must be denied'; END IF;
  IF has_function_privilege('anon', 'public.assign_user_role(uuid,text,text)', 'EXECUTE') THEN RAISE EXCEPTION 'Anonymous role assignment must be denied'; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='projects' AND policyname='Approved users only' AND permissive='RESTRICTIVE') THEN RAISE EXCEPTION 'Pending project access must be restricted'; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='expenses' AND policyname='Approved users only' AND permissive='RESTRICTIVE') THEN RAISE EXCEPTION 'Pending expense access must be restricted'; END IF;
  previous_claim := current_setting('request.jwt.claim.sub', true);
  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000000', true);
  BEGIN
    PERFORM public.assign_user_role(chosen_id, 'admin', 'superadmin');
    RAISE EXCEPTION 'Unapproved user was allowed to assign roles';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  PERFORM set_config('request.jwt.claim.sub', chosen_id::text, true);
  BEGIN
    PERFORM public.assign_user_role(chosen_id, 'admin', 'superadmin');
    RAISE EXCEPTION 'Self-demotion was allowed';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM != 'You cannot change your own role' THEN RAISE; END IF;
  END;
  PERFORM set_config('request.jwt.claim.sub', coalesce(previous_claim, ''), true);
END;
$$;