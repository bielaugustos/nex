-- RECONSTRUÇÃO: política conservadora; staging obrigatório.
BEGIN;
CREATE TABLE IF NOT EXISTS public.nexo_public_job_posts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 title text NOT NULL, company_name text NOT NULL,
 location_label text, description text, application_url text,
 visibility text NOT NULL DEFAULT 'draft' CHECK (visibility IN ('draft','published','archived')),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 published_at timestamptz
);
ALTER TABLE public.nexo_public_job_posts ADD COLUMN IF NOT EXISTS moderation_status text NOT NULL DEFAULT 'pending';
-- Despublica conteúdo pré-existente para revisão antes de ativar o fluxo.
UPDATE public.nexo_public_job_posts SET visibility = 'draft', published_at = NULL
 WHERE visibility = 'published' AND moderation_status <> 'approved';
CREATE OR REPLACE FUNCTION public.nexo_jobs_moderation_guard_33_7()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE recent_count integer;
BEGIN
 IF TG_OP = 'INSERT' THEN
  IF auth.role() <> 'authenticated' OR NEW.owner_id IS DISTINCT FROM auth.uid() THEN
   RAISE EXCEPTION 'Only authenticated owners may submit posts' USING ERRCODE='42501';
  END IF;
  SELECT count(*) INTO recent_count FROM public.nexo_public_job_posts
   WHERE owner_id=NEW.owner_id AND created_at>now()-interval '24 hours';
  IF recent_count >= 5 THEN RAISE EXCEPTION 'Daily submission limit' USING ERRCODE='23514'; END IF;
  IF NEW.moderation_status <> 'pending' THEN RAISE EXCEPTION 'Only moderators can change moderation status' USING ERRCODE='42501'; END IF;
  IF NEW.visibility <> 'draft' THEN RAISE EXCEPTION 'Moderator approval required to publish' USING ERRCODE='42501'; END IF;
  RETURN NEW;
 END IF;
 IF auth.role() = 'authenticated' THEN
  IF NEW.owner_id IS DISTINCT FROM OLD.owner_id OR OLD.owner_id IS DISTINCT FROM auth.uid() THEN
   RAISE EXCEPTION 'owner locked' USING ERRCODE='42501'; END IF;
  IF NEW.moderation_status IS DISTINCT FROM OLD.moderation_status THEN
   RAISE EXCEPTION 'Only moderators can change moderation status' USING ERRCODE='42501'; END IF;
  IF ROW(NEW.title,NEW.company_name,NEW.description,NEW.application_url)
      IS DISTINCT FROM ROW(OLD.title,OLD.company_name,OLD.description,OLD.application_url) THEN
    NEW.moderation_status := 'pending'; NEW.visibility := 'draft'; NEW.published_at := NULL;
  ELSIF NEW.visibility = 'published' AND OLD.visibility <> 'published' THEN
    IF OLD.moderation_status <> 'approved' THEN
      RAISE EXCEPTION 'Moderator approval required to publish' USING ERRCODE='42501'; END IF;
    NEW.published_at := COALESCE(NEW.published_at, now());
  END IF;
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS nexo_jobs_moderation_guard_33_7 ON public.nexo_public_job_posts;
CREATE TRIGGER nexo_jobs_moderation_guard_33_7 BEFORE INSERT OR UPDATE ON public.nexo_public_job_posts
 FOR EACH ROW EXECUTE FUNCTION public.nexo_jobs_moderation_guard_33_7();
ALTER TABLE public.nexo_public_job_posts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS nexo_jobs_owner_modify_33_7 ON public.nexo_public_job_posts;
CREATE POLICY nexo_jobs_owner_modify_33_7 ON public.nexo_public_job_posts
 AS RESTRICTIVE FOR UPDATE TO authenticated USING (owner_id=auth.uid()) WITH CHECK (owner_id=auth.uid());
DROP POLICY IF EXISTS nexo_jobs_owner_insert_33_7 ON public.nexo_public_job_posts;
CREATE POLICY nexo_jobs_owner_insert_33_7 ON public.nexo_public_job_posts
 AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (owner_id=auth.uid());
DROP POLICY IF EXISTS nexo_jobs_public_select_33_7 ON public.nexo_public_job_posts;
CREATE POLICY nexo_jobs_public_select_33_7 ON public.nexo_public_job_posts
 AS RESTRICTIVE FOR SELECT TO PUBLIC USING ((visibility='published' AND moderation_status='approved') OR owner_id=auth.uid());
-- Restrictive policies MUST coexist with permissive policies; inspect existing grants/policies.
COMMIT;
