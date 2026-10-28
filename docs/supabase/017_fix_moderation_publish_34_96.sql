-- 34.96: execute APENAS após backup e revisão em staging.
-- Corrige o fluxo administrativo: approved => published; rejected => draft.
-- Não modifica publicações antigas automaticamente.
BEGIN;
DROP FUNCTION IF EXISTS public.nexo_review_job_33_9(uuid,text,text);
CREATE OR REPLACE FUNCTION public.nexo_review_job_33_9(p_id uuid, p_decision text, p_note text DEFAULT NULL)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $function$
DECLARE changed integer;
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role' THEN
    RAISE EXCEPTION 'service role only' USING ERRCODE = '42501';
  END IF;
  IF p_decision NOT IN ('approved','rejected') THEN
    RAISE EXCEPTION 'invalid decision' USING ERRCODE = '22023';
  END IF;
  UPDATE public.nexo_public_job_posts
     SET moderation_status = p_decision,
         visibility = CASE WHEN p_decision = 'approved' THEN 'published' ELSE 'draft' END,
         published_at = CASE WHEN p_decision = 'approved' THEN now() ELSE NULL END
   WHERE id = p_id AND moderation_status = 'pending' AND visibility = 'draft';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RETURN false; END IF;
  INSERT INTO public.nexo_public_job_moderation_log(post_id,decision,note)
  VALUES (p_id,p_decision,p_note);
  RETURN true;
END;
$function$;
REVOKE ALL ON FUNCTION public.nexo_review_job_33_9(uuid,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.nexo_review_job_33_9(uuid,text,text) TO service_role;
COMMIT;
