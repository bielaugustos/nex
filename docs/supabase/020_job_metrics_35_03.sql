-- NEXO 35.03: metricas agregadas consentidas. Revisar e aplicar PRIMEIRO em staging.
-- Visualizacoes: somente usuario autenticado e opt-in explicito.
-- Candidatura: somente confirmacao explicita de "candidatura enviada".
-- Nenhuma funcao deste arquivo deve ser chamada automaticamente ao renderizar ou
-- pre-carregar cards.
BEGIN;

CREATE TABLE IF NOT EXISTS public.nexo_job_view_receipts_35_03 (
  post_id uuid NOT NULL REFERENCES public.nexo_public_job_posts(id) ON DELETE CASCADE,
  viewer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, viewer_id)
);

CREATE TABLE IF NOT EXISTS public.nexo_job_application_receipts_35_03 (
  post_id uuid NOT NULL REFERENCES public.nexo_public_job_posts(id) ON DELETE CASCADE,
  applicant_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  phase text NOT NULL DEFAULT 'submitted' CHECK (phase IN ('submitted', 'closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, applicant_id)
);

ALTER TABLE public.nexo_job_view_receipts_35_03 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nexo_job_application_receipts_35_03 ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.nexo_job_view_receipts_35_03 FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.nexo_job_application_receipts_35_03 FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.nexo_record_job_view_35_03(
  p_post_id uuid,
  p_consent boolean
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user uuid := (SELECT auth.uid());
BEGIN
  IF v_user IS NULL OR p_consent IS DISTINCT FROM TRUE THEN
    RETURN false;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.nexo_public_job_posts
    WHERE id = p_post_id
      AND visibility = 'published'
      AND moderation_status = 'approved'
      AND owner_id <> v_user
  ) THEN
    RETURN false;
  END IF;

  INSERT INTO public.nexo_job_view_receipts_35_03(post_id, viewer_id)
  VALUES (p_post_id, v_user)
  ON CONFLICT DO NOTHING;

  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.nexo_record_application_35_03(
  p_post_id uuid,
  p_phase text,
  p_consent boolean
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user uuid := (SELECT auth.uid());
BEGIN
  IF v_user IS NULL
     OR p_consent IS DISTINCT FROM TRUE
     OR p_phase NOT IN ('submitted', 'closed') THEN
    RETURN false;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.nexo_public_job_posts
    WHERE id = p_post_id
      AND visibility = 'published'
      AND moderation_status = 'approved'
      AND owner_id <> v_user
  ) THEN
    RETURN false;
  END IF;

  IF p_phase = 'closed' THEN
    UPDATE public.nexo_job_application_receipts_35_03
    SET phase = 'closed', updated_at = now()
    WHERE post_id = p_post_id
      AND applicant_id = v_user
      AND phase = 'submitted';
    RETURN FOUND;
  END IF;

  INSERT INTO public.nexo_job_application_receipts_35_03(
    post_id,
    applicant_id,
    phase
  )
  VALUES (p_post_id, v_user, 'submitted')
  ON CONFLICT (post_id, applicant_id) DO NOTHING;

  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.nexo_my_job_metrics_35_03()
RETURNS TABLE(
  post_id uuid,
  views bigint,
  candidates_in_process bigint,
  closed bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    p.id,
    (
      SELECT COUNT(*)
      FROM public.nexo_job_view_receipts_35_03 AS v
      WHERE v.post_id = p.id
    ),
    (
      SELECT COUNT(*)
      FROM public.nexo_job_application_receipts_35_03 AS a
      WHERE a.post_id = p.id
        AND a.phase = 'submitted'
    ),
    (
      SELECT COUNT(*)
      FROM public.nexo_job_application_receipts_35_03 AS a
      WHERE a.post_id = p.id
        AND a.phase = 'closed'
    )
  FROM public.nexo_public_job_posts AS p
  WHERE p.owner_id = (SELECT auth.uid());
$$;

REVOKE ALL ON FUNCTION public.nexo_record_job_view_35_03(uuid, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.nexo_record_application_35_03(uuid, text, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.nexo_my_job_metrics_35_03() FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.nexo_record_job_view_35_03(uuid, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.nexo_record_application_35_03(uuid, text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.nexo_my_job_metrics_35_03() TO authenticated;

COMMIT;
