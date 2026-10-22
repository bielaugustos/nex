-- NEXO 34.21: execute AFTER 013, in staging first.
BEGIN;

DO $$ BEGIN
  IF to_regclass('public.nexo_public_job_posts') IS NULL THEN
    RAISE EXCEPTION 'Missing public jobs migration';
  END IF;
END $$;

ALTER TABLE public.nexo_public_job_posts
  ADD COLUMN IF NOT EXISTS local_record_id uuid;

CREATE UNIQUE INDEX IF NOT EXISTS nexo_public_job_posts_owner_local_uidx
  ON public.nexo_public_job_posts (owner_id, local_record_id)
  WHERE local_record_id IS NOT NULL;

COMMIT;
