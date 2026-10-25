-- NEXO 35.03: verificacao somente leitura no SQL Editor.
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN (
    'nexo_job_view_receipts_35_03',
    'nexo_job_application_receipts_35_03'
  )
ORDER BY table_name;

SELECT
  p.proname,
  pg_get_function_identity_arguments(p.oid) AS args
FROM pg_proc AS p
JOIN pg_namespace AS n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname LIKE 'nexo_%_35_03'
ORDER BY p.proname;

SELECT policyname, cmd, permissive, roles
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN (
    'nexo_job_view_receipts_35_03',
    'nexo_job_application_receipts_35_03'
  );
