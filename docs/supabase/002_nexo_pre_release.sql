-- NEXO 32.1: migração complementar ao 001_nexo_schema.sql
-- Executar SOMENTE após 001, em projeto Supabase de desenvolvimento.
-- Não publica vagas e não importa dados locais automaticamente.

begin;

-- Eventos de interação, SEM PII e SEM declaração de candidatura.
create table if not exists public.nexo_job_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  job_id text not null,
  event_type text not null check (event_type in (
    'job_created', 'job_updated', 'job_published_locally',
    'job_details_opened', 'job_share_invoked',
    'job_external_link_clicked', 'job_archived'
  )),
  happened_at timestamptz not null default now(),
  source text not null default 'client' check (source in ('client', 'server')),
  constraint nexo_job_events_job_id_nonempty check (char_length(job_id) between 1 and 128)
);

create index if not exists nexo_job_events_owner_time_idx
  on public.nexo_job_events (user_id, happened_at desc);
create index if not exists nexo_job_events_owner_job_idx
  on public.nexo_job_events (user_id, job_id, happened_at desc);

alter table public.nexo_job_events enable row level security;

-- Eventos associados apenas a vagas pertencentes ao mesmo usuário.
-- Não aceita gravação direta pelo cliente como 'server': os eventos são indicadores locais.
drop policy if exists nexo_job_events_select_own on public.nexo_job_events;
create policy nexo_job_events_select_own on public.nexo_job_events
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists nexo_job_events_insert_own on public.nexo_job_events;
create policy nexo_job_events_insert_own on public.nexo_job_events
  for insert to authenticated with check (
    user_id = (select auth.uid()) and source = 'client'
    and exists (
      select 1 from public.nexo_jobs j
      where j.user_id = (select auth.uid()) and j.id = job_id
    )
  );

-- Eventos são imutáveis para o cliente (sem UPDATE/DELETE).
-- Limite de retenção e rate limiting dependem de serviço agendado / API.

-- A migração 001 criou políticas de proprietário; reforçar grants do projeto
-- sem assumir que políticas RLS, sozinhas, concedem privilégios SQL.
grant usage on schema public to authenticated;

-- Corrigir privilégios excessivos em todas as tabelas privadas NEXO, sem
-- tocar tabelas de outros produtos no mesmo projeto.
do $$
declare tab text;
begin
  foreach tab in array array[
    'nexo_questionnaire_responses','nexo_rules','nexo_rule_events',
    'nexo_sessions','nexo_jobs','nexo_saved_jobs','nexo_singletons',
    'nexo_cycle_history','nexo_custom_routines','nexo_focus_goals',
    'nexo_focus_modes','nexo_plan_items','nexo_diary_entries',
    'nexo_period_reviews','nexo_job_events'
  ] loop
    execute format('revoke all privileges on table public.%I from anon', tab);
    execute format('revoke all privileges on table public.%I from authenticated', tab);
    execute format('grant select, insert, update, delete on table public.%I to authenticated', tab);
  end loop;
end $$;

-- Evento imutável e somente selecionável/inserível pelo navegador.
revoke update, delete on public.nexo_job_events from authenticated;

commit;
