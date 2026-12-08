-- Verify persisted phone-number validation without accessing account data.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.projects'::regclass
      AND conname = 'projects_phone_ten_digits'
      AND pg_get_constraintdef(oid) LIKE '%^[0-9]{10}$%'
  ) THEN
    RAISE EXCEPTION 'Projects must enforce exactly 10 phone-number digits';
  END IF;
  IF NOT ('9876543210' ~ '^[0-9]{10}$')
    OR ('987654321' ~ '^[0-9]{10}$')
    OR ('98765432101' ~ '^[0-9]{10}$') THEN
    RAISE EXCEPTION 'Ten-digit phone-number rule is incorrect';
  END IF;
END $$;