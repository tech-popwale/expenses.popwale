-- Read-only guard checks: no real accounts or data are removed.
DO $$
DECLARE super_id uuid; previous_claim text;
BEGIN
 IF has_function_privilege('anon', 'public.delete_user_account(uuid)', 'EXECUTE') THEN
  RAISE EXCEPTION 'Anonymous account deletion must be denied';
 END IF;
 SELECT user_id INTO super_id FROM public.user_roles WHERE role = 'superadmin' LIMIT 1;
 IF super_id IS NULL THEN RAISE EXCEPTION 'A superadmin is required for guard checks'; END IF;
 previous_claim := current_setting('request.jwt.claim.sub', true);
 PERFORM set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000000', true);
 BEGIN
  PERFORM public.delete_user_account(super_id);
  RAISE EXCEPTION 'Non-superadmin deletion was allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 PERFORM set_config('request.jwt.claim.sub', super_id::text, true);
 BEGIN
  PERFORM public.delete_user_account(super_id);
  RAISE EXCEPTION 'Self-deletion was allowed';
 EXCEPTION WHEN raise_exception THEN
  IF SQLERRM != 'You cannot delete your own account' THEN RAISE; END IF;
 END;
 BEGIN
  PERFORM public.delete_user_account('00000000-0000-0000-0000-000000000000');
  RAISE EXCEPTION 'A missing account was reported as deleted';
 EXCEPTION WHEN raise_exception THEN
  IF SQLERRM != 'This account was already deleted. Refresh the list' THEN RAISE; END IF;
 END;
 PERFORM set_config('request.jwt.claim.sub', coalesce(previous_claim, ''), true);
END;
$$;