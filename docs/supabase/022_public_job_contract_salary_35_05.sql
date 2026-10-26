-- Persist contract model and salary so approved community opportunities keep all card metadata.
ALTER TABLE public.nexo_public_job_posts
  ADD COLUMN IF NOT EXISTS contract_type text,
  ADD COLUMN IF NOT EXISTS salary text;

CREATE OR REPLACE FUNCTION public.nexo_jobs_moderation_guard_33_7()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  recent_count integer;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF auth.role() <> 'authenticated' OR NEW.owner_id IS DISTINCT FROM auth.uid() THEN
      RAISE EXCEPTION 'Only authenticated owners may submit posts' USING ERRCODE='42501';
    END IF;
    SELECT count(*) INTO recent_count
      FROM public.nexo_public_job_posts
      WHERE owner_id = NEW.owner_id AND created_at > now() - interval '24 hours';
    IF recent_count >= 5 THEN
      RAISE EXCEPTION 'Daily submission limit' USING ERRCODE='23514';
    END IF;
    IF NEW.moderation_status <> 'pending' THEN
      RAISE EXCEPTION 'Only moderators can change moderation status' USING ERRCODE='42501';
    END IF;
    IF NEW.visibility <> 'draft' THEN
      RAISE EXCEPTION 'Moderator approval required to publish' USING ERRCODE='42501';
    END IF;
    RETURN NEW;
  END IF;

  IF auth.role() = 'authenticated' THEN
    IF NEW.owner_id IS DISTINCT FROM OLD.owner_id OR OLD.owner_id IS DISTINCT FROM auth.uid() THEN
      RAISE EXCEPTION 'owner locked' USING ERRCODE='42501';
    END IF;
    IF NEW.moderation_status IS DISTINCT FROM OLD.moderation_status THEN
      RAISE EXCEPTION 'Only moderators can change moderation status' USING ERRCODE='42501';
    END IF;
    IF ROW(NEW.title, NEW.company_name, NEW.location_label, NEW.area, NEW.modality, NEW.contract_type, NEW.salary, NEW.description, NEW.application_url)
        IS DISTINCT FROM ROW(OLD.title, OLD.company_name, OLD.location_label, OLD.area, OLD.modality, OLD.contract_type, OLD.salary, OLD.description, OLD.application_url) THEN
      NEW.moderation_status := 'pending';
      NEW.visibility := 'draft';
      NEW.published_at := NULL;
    ELSIF NEW.visibility = 'published' AND OLD.visibility <> 'published' THEN
      IF OLD.moderation_status <> 'approved' THEN
        RAISE EXCEPTION 'Moderator approval required to publish' USING ERRCODE='42501';
      END IF;
      NEW.published_at := COALESCE(NEW.published_at, now());
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
