-- Execute AFTER 012 in STAGING first. Read-only per-user quota introspection.
-- SECURITY INVOKER ensures existing RLS policies continue to apply.
BEGIN;
CREATE OR REPLACE FUNCTION public.nexo_job_quota_34_19()
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE n integer; oldest timestamptz;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'authentication required' USING ERRCODE='42501';
  END IF;
  SELECT count(*), min(created_at) INTO n, oldest
    FROM public.nexo_public_job_posts
   WHERE owner_id = (SELECT auth.uid()) AND created_at > now() - interval '24 hours';
  RETURN jsonb_build_object(
    'used_24h', n,
    'daily_limit', 5,
    'next_available_at',
      CASE WHEN n >= 5 THEN oldest + interval '24 hours' ELSE NULL END
  );
END $$;
REVOKE ALL ON FUNCTION public.nexo_job_quota_34_19() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.nexo_job_quota_34_19() TO authenticated;
COMMIT;
