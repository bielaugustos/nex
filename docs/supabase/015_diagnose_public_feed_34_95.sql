-- CONSULTAS SOMENTE LEITURA: rode no SQL Editor do mesmo projeto usado pelo NEXO.
-- Não prova a visibilidade pelo cliente anon; verifique também o Network do navegador.
SELECT policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public' AND tablename = 'nexo_public_job_posts'
ORDER BY cmd, permissive, policyname;

SELECT grantee, privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public' AND table_name = 'nexo_public_job_posts'
  AND grantee IN ('anon', 'authenticated')
ORDER BY grantee, privilege_type;

SELECT id, title, visibility, moderation_status, published_at,
       length(trim(coalesce(title, ''))) AS title_length,
       length(trim(coalesce(company_name, ''))) AS company_length
FROM public.nexo_public_job_posts
WHERE id = '9e8a7e3c-a94d-423b-a4f0-97d49bc98a51';
