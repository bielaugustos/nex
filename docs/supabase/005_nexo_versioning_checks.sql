-- Conferência de estrutura e privilégios. Executar após 004.
SELECT table_name, column_name, data_type, column_default
FROM information_schema.columns
WHERE table_schema='public' AND table_name IN ('nexo_sessions','nexo_diary_entries')
 AND column_name IN ('revision','deleted_at') ORDER BY table_name,column_name;

SELECT trigger_name,event_object_table FROM information_schema.triggers
WHERE event_object_schema='public' AND event_object_table IN ('nexo_sessions','nexo_diary_entries')
 AND trigger_name LIKE '%increment_revision%';

SELECT routine_name,security_type FROM information_schema.routines
WHERE routine_schema='public' AND routine_name IN
('nexo_update_diary_if_revision','nexo_update_session_if_revision','nexo_soft_delete_if_revision');

SELECT table_name,privilege_type FROM information_schema.role_table_grants
WHERE table_schema='public' AND grantee='authenticated'
  AND table_name IN ('nexo_sessions','nexo_diary_entries')
ORDER BY table_name,privilege_type;
