-- RECONSTRUÇÃO: revisão via service_role e trilha de auditoria.
BEGIN;
CREATE TABLE IF NOT EXISTS public.nexo_public_job_moderation_log (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), post_id uuid NOT NULL REFERENCES public.nexo_public_job_posts(id) ON DELETE CASCADE,
 decision text NOT NULL CHECK (decision IN ('approved','rejected')),
 decided_at timestamptz NOT NULL DEFAULT now(), note text
);
ALTER TABLE public.nexo_public_job_moderation_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.nexo_public_job_moderation_log FROM PUBLIC, anon, authenticated;
DROP FUNCTION IF EXISTS public.nexo_review_job_33_9(uuid,text,text);
CREATE OR REPLACE FUNCTION public.nexo_review_job_33_9(p_id uuid,p_decision text,p_note text DEFAULT NULL)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE changed integer;
BEGIN
 IF auth.role() <> 'service_role' THEN RAISE EXCEPTION 'service role only' USING ERRCODE='42501'; END IF;
 IF p_decision NOT IN ('approved','rejected') THEN RAISE EXCEPTION 'invalid decision'; END IF;
 UPDATE public.nexo_public_job_posts
 SET moderation_status = p_decision, visibility = 'draft', published_at = NULL
 WHERE id = p_id AND moderation_status = 'pending' AND visibility = 'draft';
 GET DIAGNOSTICS changed = ROW_COUNT;
 IF changed <> 1 THEN RETURN false; END IF;
 INSERT INTO public.nexo_public_job_moderation_log(post_id,decision,note) VALUES(p_id,p_decision,p_note);
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.nexo_review_job_33_9(uuid,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.nexo_review_job_33_9(uuid,text,text) TO service_role;
COMMIT;
