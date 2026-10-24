-- RECONSTRUÇÃO: denúncia por RPC; tabelas não são expostas ao cliente.
BEGIN;
CREATE TABLE IF NOT EXISTS public.nexo_public_job_reports (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 post_id uuid NOT NULL REFERENCES public.nexo_public_job_posts(id) ON DELETE CASCADE,
 reporter_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 reason text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','reviewed','dismissed')),
 UNIQUE (post_id, reporter_id)
);
ALTER TABLE public.nexo_public_job_reports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.nexo_public_job_reports FROM PUBLIC, anon, authenticated;
CREATE OR REPLACE FUNCTION public.nexo_report_job_33_11(p_post_id uuid,p_reason text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE reporter uuid;
BEGIN
 IF auth.role() <> 'authenticated' THEN RAISE EXCEPTION 'authentication required' USING ERRCODE='42501'; END IF;
 reporter := (select auth.uid());
 IF reporter IS NULL OR length(trim(coalesce(p_reason,''))) NOT BETWEEN 3 AND 500 THEN
  RAISE EXCEPTION 'invalid report' USING ERRCODE='22023'; END IF;
 IF NOT EXISTS (SELECT 1 FROM public.nexo_public_job_posts p
  WHERE p.id=p_post_id AND p.owner_id <> reporter
    AND p.visibility = 'published' AND p.moderation_status = 'approved') THEN
  RAISE EXCEPTION 'ineligible post' USING ERRCODE='42501'; END IF;
 INSERT INTO public.nexo_public_job_reports(post_id,reporter_id,reason)
 VALUES (p_post_id,reporter,left(trim(p_reason),500))
 ON CONFLICT (post_id, reporter_id) DO NOTHING;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.nexo_report_job_33_11(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.nexo_report_job_33_11(uuid,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.nexo_review_report_33_11(p_id uuid,p_status text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE n integer;
BEGIN
 IF auth.role() <> 'service_role' THEN RAISE EXCEPTION 'service role only' USING ERRCODE='42501'; END IF;
 IF p_status NOT IN ('reviewed','dismissed') THEN RAISE EXCEPTION 'invalid status'; END IF;
 UPDATE public.nexo_public_job_reports SET status=p_status WHERE id=p_id AND status='pending';
 GET DIAGNOSTICS n = ROW_COUNT;
 RETURN n=1;
END $$;
REVOKE ALL ON FUNCTION public.nexo_review_report_33_11(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.nexo_review_report_33_11(uuid, text) TO service_role;
COMMIT;
