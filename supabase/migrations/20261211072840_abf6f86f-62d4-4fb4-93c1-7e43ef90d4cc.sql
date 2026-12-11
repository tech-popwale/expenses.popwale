DROP FUNCTION public.assign_user_role(uuid, public.app_role, public.app_role);
CREATE FUNCTION public.assign_user_role(_user_id uuid, _role text, _expected_role text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$ DECLARE current_role public.app_role; new_role public.app_role; BEGIN
 PERFORM pg_advisory_xact_lock(8240724);
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'superadmin') THEN RAISE EXCEPTION 'Only a superadmin can change roles' USING ERRCODE='42501'; END IF;
 IF _role IS NULL OR _role NOT IN ('pending','admin','superadmin') OR _expected_role IS NULL OR _expected_role NOT IN ('pending','admin','superadmin') THEN RAISE EXCEPTION 'Invalid role'; END IF;
 IF _role != 'pending' THEN new_role := _role::public.app_role; END IF;
 IF _user_id = auth.uid() THEN RAISE EXCEPTION 'You cannot change your own role'; END IF;
 IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id=_user_id AND email_confirmed_at IS NOT NULL) THEN RAISE EXCEPTION 'This account must confirm its email before approval'; END IF;
 SELECT role INTO current_role FROM public.user_roles WHERE user_id=_user_id FOR UPDATE;
 IF coalesce(current_role::text,'pending') != _expected_role THEN RAISE EXCEPTION 'This role changed. Refresh the list and try again'; END IF;
 IF current_role='superadmin' AND new_role IS DISTINCT FROM 'superadmin' AND (SELECT count(*) FROM public.user_roles WHERE role='superadmin') <= 1 THEN RAISE EXCEPTION 'The last superadmin cannot be removed'; END IF;
 IF new_role IS NULL THEN DELETE FROM public.user_roles WHERE user_id=_user_id;
 ELSE INSERT INTO public.user_roles(user_id,role) VALUES (_user_id,new_role) ON CONFLICT(user_id) DO UPDATE SET role=excluded.role; END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.assign_user_role(uuid,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.assign_user_role(uuid,text,text) TO authenticated;