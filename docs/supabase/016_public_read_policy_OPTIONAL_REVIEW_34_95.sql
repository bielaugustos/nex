-- OPCIONAL: use SOMENTE APÓS inspecionar a saída da consulta 015.
-- Esta política é PERMISSIVE, mas permite SOMENTE SELECT de vagas approved/published.
-- Não altera INSERT/UPDATE/DELETE, moderação ou RLS de dados privados.
-- Se já existir uma política PERMISSIVE equivalente, NÃO execute.
BEGIN;
ALTER TABLE public.nexo_public_job_posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY nexo_public_feed_read_34_95
  ON public.nexo_public_job_posts
  AS PERMISSIVE FOR SELECT TO anon, authenticated
  USING (visibility = 'published' AND moderation_status = 'approved');
COMMIT;
-- Nota: políticas RESTRICTIVE existentes ainda serão aplicadas (AND).
-- Verifique separadamente se há GRANT SELECT para anon/authenticated.
