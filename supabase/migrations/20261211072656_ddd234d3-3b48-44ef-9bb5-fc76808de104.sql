DO $$ DECLARE chosen_id uuid; BEGIN
 SELECT id INTO chosen_id FROM auth.users WHERE lower(email) = 'tech.popwale@gmail.com' AND email_confirmed_at IS NOT NULL;
 IF chosen_id IS NULL THEN RAISE EXCEPTION 'Chosen superadmin account must exist and have a confirmed email'; END IF;
 INSERT INTO public.user_roles(user_id, role) VALUES (chosen_id, 'superadmin') ON CONFLICT (user_id) DO UPDATE SET role = excluded.role;
END $$;