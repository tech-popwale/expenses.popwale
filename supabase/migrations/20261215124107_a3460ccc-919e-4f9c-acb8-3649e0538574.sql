CREATE OR REPLACE FUNCTION public.delete_user_account(_user_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE target_role public.app_role;
BEGIN
 PERFORM pg_advisory_xact_lock(8240724);
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'superadmin') THEN
  RAISE EXCEPTION 'Only a superadmin can delete users' USING ERRCODE = '42501';
 END IF;
 IF _user_id = auth.uid() THEN RAISE EXCEPTION 'You cannot delete your own account'; END IF;
 IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = _user_id) THEN
  RAISE EXCEPTION 'This account was already deleted. Refresh the list';
 END IF;
 SELECT role INTO target_role FROM public.user_roles WHERE user_id = _user_id FOR UPDATE;
 IF target_role = 'superadmin' AND (SELECT count(*) FROM public.user_roles WHERE role = 'superadmin') <= 1 THEN
  RAISE EXCEPTION 'The last superadmin cannot be removed';
 END IF;
 DELETE FROM public.expenses WHERE user_id = _user_id OR project_id IN (SELECT id FROM public.projects WHERE user_id = _user_id);
 DELETE FROM public.projects WHERE user_id = _user_id;
 DELETE FROM auth.users WHERE id = _user_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.delete_user_account(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_user_account(uuid) TO authenticated;