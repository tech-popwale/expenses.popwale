CREATE TYPE public.app_role AS ENUM ('superadmin', 'admin');
CREATE TABLE public.user_roles (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
 role public.app_role NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role); $$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
CREATE POLICY "Own roles or superadmin read" ON public.user_roles FOR SELECT TO authenticated
USING ((select auth.uid()) = user_id OR (select public.has_role((select auth.uid()), 'superadmin')));
CREATE TRIGGER user_roles_updated_at BEFORE UPDATE ON public.user_roles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
DROP POLICY "own profile read" ON public.profiles;
CREATE POLICY "Own profile or superadmin read" ON public.profiles FOR SELECT TO authenticated
USING ((select auth.uid()) = id OR (select public.has_role((select auth.uid()), 'superadmin')));
CREATE POLICY "Approved users only" ON public.projects AS RESTRICTIVE FOR ALL TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')) OR (select public.has_role((select auth.uid()), 'superadmin')))
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')) OR (select public.has_role((select auth.uid()), 'superadmin')));
CREATE POLICY "Approved users only" ON public.expenses AS RESTRICTIVE FOR ALL TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')) OR (select public.has_role((select auth.uid()), 'superadmin')))
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')) OR (select public.has_role((select auth.uid()), 'superadmin')));
CREATE INDEX IF NOT EXISTS projects_user_id_idx ON public.projects(user_id);
CREATE INDEX IF NOT EXISTS expenses_user_id_idx ON public.expenses(user_id);
CREATE INDEX IF NOT EXISTS expenses_project_id_idx ON public.expenses(project_id);
CREATE OR REPLACE FUNCTION public.assign_user_role(_user_id uuid, _role public.app_role, _expected_role public.app_role)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE current_role public.app_role;
BEGIN
 PERFORM pg_advisory_xact_lock(8240724);
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'superadmin') THEN
  RAISE EXCEPTION 'Only a superadmin can change roles' USING ERRCODE = '42501';
 END IF;
 IF _user_id = auth.uid() THEN RAISE EXCEPTION 'You cannot change your own role'; END IF;
 IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = _user_id AND email_confirmed_at IS NOT NULL) THEN
  RAISE EXCEPTION 'This account must confirm its email before approval';
 END IF;
 SELECT role INTO current_role FROM public.user_roles WHERE user_id = _user_id FOR UPDATE;
 IF current_role IS DISTINCT FROM _expected_role THEN RAISE EXCEPTION 'This role changed. Refresh the list and try again'; END IF;
 IF current_role = 'superadmin' AND _role IS DISTINCT FROM 'superadmin' AND (SELECT count(*) FROM public.user_roles WHERE role = 'superadmin') <= 1 THEN
  RAISE EXCEPTION 'The last superadmin cannot be removed';
 END IF;
 IF _role IS NULL THEN
  DELETE FROM public.user_roles WHERE user_id = _user_id;
 ELSE
  INSERT INTO public.user_roles(user_id,role) VALUES (_user_id,_role)
  ON CONFLICT (user_id) DO UPDATE SET role = excluded.role;
 END IF;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.assign_user_role(uuid, public.app_role, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.assign_user_role(uuid, public.app_role, public.app_role) TO authenticated;
DO $$ BEGIN
 IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND roles && array['public','anon']::name[] AND concat(qual,' ',with_check) ~ 'has_role') THEN
  RAISE EXCEPTION 'Role policies must be authenticated-only';
 END IF;
END $$;