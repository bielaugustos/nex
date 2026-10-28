-- NEXO 35.08: leitura individual de recibos; não altera as tabelas existentes.
-- Aplicar após 020_job_metrics_35_03.sql. Testar em staging primeiro.
BEGIN;

CREATE OR REPLACE FUNCTION public.nexo_my_job_receipt_35_08(p_post_id uuid)
RETURNS TABLE(viewed boolean, application_phase text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
  SELECT
    EXISTS (
      SELECT 1
      FROM public.nexo_job_view_receipts_35_03 AS v
      WHERE v.post_id = p_post_id
        AND v.viewer_id = (SELECT auth.uid())
    ) AS viewed,
    (
      SELECT a.phase
      FROM public.nexo_job_application_receipts_35_03 AS a
      WHERE a.post_id = p_post_id
        AND a.applicant_id = (SELECT auth.uid())
      LIMIT 1
    ) AS application_phase
  WHERE (SELECT auth.uid()) IS NOT NULL;
$function$;

REVOKE ALL ON FUNCTION public.nexo_my_job_receipt_35_08(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.nexo_my_job_receipt_35_08(uuid) TO authenticated;

COMMIT;
