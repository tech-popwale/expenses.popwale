-- Run against the connected database after account profile changes.
-- Only counts/booleans are returned; no personal details are exposed.
SELECT
  NOT EXISTS (
    SELECT 1 FROM auth.users u
    LEFT JOIN public.profiles p ON p.id = u.id
    WHERE p.id IS NULL OR p.email IS DISTINCT FROM u.email
      OR p.full_name IS DISTINCT FROM u.raw_user_meta_data->>'full_name'
  ) AS all_account_names_and_emails_saved,
  EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgrelid = 'auth.users'::regclass
      AND tgname = 'on_auth_user_created' AND tgenabled = 'O'
  ) AS signup_sync_enabled,
  EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgrelid = 'auth.users'::regclass
      AND tgname = 'on_auth_user_details_updated' AND tgenabled = 'O'
  ) AS account_update_sync_enabled;