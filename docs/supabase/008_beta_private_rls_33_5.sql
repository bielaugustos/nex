-- RECONSTRUÇÃO 2026-10-24 (não é migração histórica recuperada).
-- Homologar em staging e comparar com esquema ativo antes de executar.
BEGIN;
CREATE TABLE IF NOT EXISTS public.nexo_beta_cohort (
 user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 status text NOT NULL CHECK (status IN ('invited','active','paused','revoked')),
 joined_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.nexo_beta_cohort ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.nexo_beta_cohort FROM PUBLIC, anon, authenticated;
CREATE OR REPLACE FUNCTION public.nexo_is_beta_member_33_5()
RETURNS boolean LANGUAGE sql STABLE SET search_path = '' AS $$
 SELECT EXISTS (SELECT 1 FROM public.nexo_beta_cohort c
 WHERE c.user_id = (SELECT auth.uid()) AND c.status IN ('invited', 'active'));
$$;
REVOKE ALL ON FUNCTION public.nexo_is_beta_member_33_5() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.nexo_is_beta_member_33_5() TO authenticated;
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY[
 'nexo_questionnaire_responses','nexo_rules','nexo_rule_events',
 'nexo_sessions','nexo_jobs','nexo_saved_jobs','nexo_singletons',
 'nexo_cycle_history','nexo_custom_routines','nexo_focus_goals',
 'nexo_focus_modes','nexo_plan_items','nexo_diary_entries',
 'nexo_period_reviews','nexo_job_events'] LOOP
  IF to_regclass('public.'||t) IS NOT NULL THEN
   EXECUTE format('DROP POLICY IF EXISTS nexo_beta_gate_33_5 ON public.%I',t);
   EXECUTE format('CREATE POLICY nexo_beta_gate_33_5 ON public.%I AS RESTRICTIVE FOR ALL TO authenticated USING ((SELECT public.nexo_is_beta_member_33_5())) WITH CHECK ((SELECT public.nexo_is_beta_member_33_5()))',t);
  END IF;
 END LOOP;
END $$;
COMMIT;
