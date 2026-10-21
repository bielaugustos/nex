-- Consultas apenas diagnósticas (SQL Editor / papel administrador).
-- Nenhuma delas substitui testes de duas contas via cliente autenticado.
select tablename, rowsecurity
from pg_tables
where schemaname = 'public' and tablename like 'nexo_%'
order by tablename;

select tablename, policyname, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public' and tablename like 'nexo_%'
order by tablename, policyname;

select table_name, grantee, privilege_type
from information_schema.table_privileges
where table_schema = 'public' and table_name like 'nexo_%'
  and grantee in ('anon', 'authenticated')
order by table_name, grantee, privilege_type;

-- A conta anon não deve obter rows de tabelas privadas.
-- Para validar isolamento, use dois clientes logados com suas respectivas JWTs.
