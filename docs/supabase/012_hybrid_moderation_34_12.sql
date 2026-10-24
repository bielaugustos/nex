-- RECONSTRUÇÃO: substitui guard 009 com fluxo híbrido conservador.
-- CUIDADO: reconstrução NÃO verificada contra regras existentes em produção.
BEGIN;
CREATE OR REPLACE FUNCTION public.nexo_jobs_moderation_guard_33_7()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE recent_count integer := 0; recent_auto integer := 0; safe_post boolean := false;
BEGIN
 IF auth.role() <> 'authenticated' THEN RETURN NEW; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
 IF TG_OP='INSERT' THEN
   IF NEW.owner_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'owner locked' USING ERRCODE='42501'; END IF;
   SELECT count(*) INTO recent_count FROM public.nexo_public_job_posts
     WHERE owner_id=NEW.owner_id AND created_at>now()-interval '24 hours';
   IF recent_count>=5 THEN RAISE EXCEPTION 'Daily submission limit' USING ERRCODE='23514'; END IF;
   IF NEW.moderation_status IS DISTINCT FROM 'pending' OR NEW.visibility IS DISTINCT FROM 'draft' THEN
     RAISE EXCEPTION 'Only trusted moderation can set review status' USING ERRCODE='42501'; END IF;
 ELSE
   IF NEW.owner_id IS DISTINCT FROM OLD.owner_id OR OLD.owner_id IS DISTINCT FROM auth.uid() THEN
     RAISE EXCEPTION 'owner locked' USING ERRCODE='42501'; END IF;
   IF NEW.moderation_status IS DISTINCT FROM OLD.moderation_status THEN
     RAISE EXCEPTION 'Only trusted moderation can set review status' USING ERRCODE='42501'; END IF;
   IF ROW(NEW.title,NEW.company_name,NEW.description,NEW.application_url)
     IS DISTINCT FROM ROW(OLD.title,OLD.company_name,OLD.description,OLD.application_url) THEN
       NEW.moderation_status:='pending'; NEW.visibility:='draft'; NEW.published_at:=NULL;
   END IF;
 END IF;
 -- Conservador: auto-aprovação desabilitada até existir motor antiabuso confiável.
 safe_post := false;
 SELECT count(*) INTO recent_auto FROM public.nexo_public_job_posts
   WHERE owner_id=NEW.owner_id AND moderation_status='approved'
     AND created_at>now()-interval '24 hours';
 IF safe_post AND recent_auto < 2 THEN
   NEW.moderation_status:='approved';
 END IF;
 -- Invariante testada: visibility='published' AND moderation_status='approved'
 IF NEW.visibility='published' AND NEW.moderation_status='approved' THEN
   NEW.published_at:=coalesce(NEW.published_at,now());
 ELSIF NEW.visibility='published' THEN
   RAISE EXCEPTION 'Moderator approval required to publish' USING ERRCODE='42501';
 END IF;
 RETURN NEW;
END $$;
COMMIT;
