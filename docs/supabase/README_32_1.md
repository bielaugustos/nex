# NEXO 32.1 — Fundação Supabase (sem ativação de nuvem)

## Situação atual

O schema base está em `001_nexo_schema.sql`, com tabelas e RLS de proprietário. O `002_nexo_pre_release.sql` é complementar: cria eventos privados de vagas, índices, isolamento via RLS e grants explícitos para as tabelas NEXO.

## Aplicação

1. Crie um projeto Supabase de desenvolvimento e habilite autenticação por email para testes na dashboard.
2. Faça backup do banco se já executou migrações anteriores. Confirme se `001_nexo_schema.sql` foi aplicado inteiro e sem erros. Se não, execute primeiro o `001` existente.
3. Execute `002_nexo_pre_release.sql` no SQL Editor uma única vez; verifique divergências manuais existentes antes de reexecutar.
4. Confirme políticas e grants com `003_nexo_security_checks.sql` no SQL Editor.
5. Antes do beta, teste isolamento usando dois usuários autenticados distintos. Usuário B não pode ler ou escrever registros do usuário A; cliente anônimo não pode ler tabelas privadas.

## Limites e decisões

- Nenhuma integração React/Supabase Auth foi instalada nesta etapa. Não adicione chaves ao frontend nem substitua `localStorage` ainda.
- `nexo_jobs` continua privada por proprietário. Compartilhamento local não equivale a publicação pública.
- `nexo_job_events` armazena apenas metadados técnicos e não representa métricas públicas confiáveis nem candidaturas efetuadas.
- Não armazenar currículo, dados pessoais de candidatos, endpoints Push ou identificadores de IP na observabilidade.
- Não existe cobrança real, entitlements server-side ou limite de assinatura nesta etapa.
- A propriedade deve ser derivada de `auth.uid()`; o cliente não pode definir `user_id` de outro usuário.
- Exporte os dados locais antes de qualquer migração e planeje importação idempotente, conflitos, progresso e rollback.
- O Node/Web Push e SQLite continuam no estado atual. O Supabase não executa automaticamente o agendador Node.
- Não envie `server/.env`, `.nexo-push-data`, token administrativo, VAPID privado ou backups para a nuvem ou para o repositório.

## Próximos ciclos

32.2: Supabase Auth, identidade estável, RLS testada em dois usuários e importação local segura.  
32.3: publicação controlada de vagas, observabilidade remota verificada e Push hospedado.  
32.4: homologação multiusuário.
