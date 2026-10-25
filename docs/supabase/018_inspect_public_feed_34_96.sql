-- Somente leitura: diagnosticar políticas reais e estados das vagas.
SELECT policyname, permissive, roles, cmd, qual, with_check
  FROM pg_policies
 WHERE schemaname = 'public' AND tablename = 'nexo_public_job_posts'
 ORDER BY cmd, policyname;

SELECT visibility, moderation_status, count(*) AS total
  FROM public.nexo_public_job_posts
 GROUP BY 1, 2
 ORDER BY 1, 2;

SELECT id, title, visibility, moderation_status, published_at
  FROM public.nexo_public_job_posts
 ORDER BY created_at DESC
 LIMIT 25;
