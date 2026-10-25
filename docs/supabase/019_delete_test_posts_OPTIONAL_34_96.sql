-- OPCIONAL e DESTRUTIVO: somente banco de teste e APÓS backup.
-- Exclusões em cascata atingem logs de moderação e denúncias. NÃO executar sem revisão.
-- Substitua explicitamente os UUIDs de teste na cláusula IN.
BEGIN;
SELECT count(*) AS total_antes FROM public.nexo_public_job_posts;
-- DELETE FROM public.nexo_public_job_posts WHERE id IN ('UUID_REAL_AQUI'::uuid);
SELECT count(*) AS total_depois FROM public.nexo_public_job_posts;
ROLLBACK; -- padrão: nunca apaga nada
