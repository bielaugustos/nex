-- NEXO / Supabase
-- Execute no SQL Editor do Supabase.
-- Os dados ficam isolados por auth.uid(). O cliente deve enviar user_id
-- usando o usuário autenticado; não use a service_role key no navegador.

create extension if not exists pgcrypto;

create or replace function public.nexo_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table if not exists public.nexo_questionnaire_responses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  storage_key text not null,
  record_id text not null default '',
  question text not null,
  answer text,
  record_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, storage_key, record_id, question)
);

create table if not exists public.nexo_rules (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text not null default '',
  enabled boolean not null default true,
  icon text not null default 'bell',
  category text not null default 'Todas',
  trigger_type text not null,
  action_type text not null,
  after_minutes integer,
  after_focuses integer,
  record_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, id),
  check (trigger_type in ('manual', 'focus_start', 'focus_end', 'focus_elapsed', 'cycle_focus_count', 'break_end')),
  check (action_type in ('reminder', 'checklist')),
  check (after_minutes is null or after_minutes between 1 and 480),
  check (after_focuses is null or after_focuses between 1 and 12)
);

create table if not exists public.nexo_rule_events (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  rule_id text,
  rule_name text not null default '',
  event_type text not null,
  category text,
  action_type text not null,
  message text not null default '',
  status text not null default 'shown',
  created_at timestamptz not null,
  record_data jsonb not null default '{}'::jsonb,
  primary key (user_id, id),
  check (status in ('shown', 'confirmed', 'dismissed'))
);

create table if not exists public.nexo_sessions (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  happened_at timestamptz not null,
  title text not null,
  category text not null,
  note text not null default '',
  minutes numeric(10, 4) not null default 1,
  actual_seconds numeric(12, 3),
  rating smallint,
  focus_name text,
  focus_id text,
  plan_item_id text,
  record_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, id),
  check (minutes >= 0),
  check (actual_seconds is null or actual_seconds >= 0),
  check (rating is null or rating between 1 and 5)
);

create table if not exists public.nexo_jobs (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  company text not null,
  salary text,
  job_type text not null default 'Tempo Integral',
  location text not null default 'Remoto',
  category text not null default 'Tecnologia',
  verified boolean not null default false,
  record_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, id)
);

create table if not exists public.nexo_saved_jobs (
  user_id uuid not null references auth.users(id) on delete cascade,
  job_id text not null,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, job_id)
);

create table if not exists public.nexo_singletons (
  user_id uuid not null references auth.users(id) on delete cascade,
  storage_key text not null,
  singleton_id text not null default 'default',
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, storage_key, singleton_id)
);

create table if not exists public.nexo_cycle_history (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null,
  status text not null,
  actual_seconds integer not null default 0,
  planned_seconds integer not null default 0,
  routine_name text not null default 'Rotina',
  routine_id text,
  happened_at timestamptz not null,
  record_data jsonb not null default '{}'::jsonb,
  primary key (user_id, id),
  check (event_type in ('focus', 'break')),
  check (status in ('completed', 'interrupted')),
  check (actual_seconds >= 0),
  check (planned_seconds >= 0)
);

create table if not exists public.nexo_custom_routines (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  focus_minutes integer not null,
  short_break_minutes integer not null default 0,
  long_break_minutes integer not null default 0,
  focus_count integer not null,
  record_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, id),
  check (focus_minutes between 1 and 480),
  check (short_break_minutes between 0 and 60),
  check (long_break_minutes between 0 and 60),
  check (focus_count between 1 and 12)
);

create table if not exists public.nexo_focus_goals (
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  color text not null,
  record_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, name)
);

create table if not exists public.nexo_focus_modes (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  duration numeric,
  color text,
  icon text,
  record_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, id)
);

create table if not exists public.nexo_plan_items (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  plan_date date not null,
  target_minutes integer not null,
  priority text not null,
  completed boolean not null default false,
  record_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, id),
  check (target_minutes between 1 and 480),
  check (priority in ('alta', 'media', 'baixa'))
);

create table if not exists public.nexo_diary_entries (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  body text not null,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  record_data jsonb not null default '{}'::jsonb,
  primary key (user_id, id),
  check (char_length(title) between 1 and 120),
  check (char_length(body) between 1 and 10000)
);

create table if not exists public.nexo_period_reviews (
  user_id uuid not null references auth.users(id) on delete cascade,
  review_key text not null,
  review_type text not null,
  period_start timestamptz not null,
  worked text not null default '',
  challenges text not null default '',
  learned text not null default '',
  next_priorities text not null default '',
  record_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, review_key),
  check (review_type in ('week', 'month')),
  check (char_length(worked) <= 4000),
  check (char_length(challenges) <= 4000),
  check (char_length(learned) <= 4000),
  check (char_length(next_priorities) <= 4000)
);

create index if not exists nexo_sessions_user_happened_idx
  on public.nexo_sessions (user_id, happened_at desc);
create index if not exists nexo_diary_entries_user_updated_idx
  on public.nexo_diary_entries (user_id, updated_at desc);
create index if not exists nexo_cycle_history_user_happened_idx
  on public.nexo_cycle_history (user_id, happened_at desc);
create index if not exists nexo_questionnaire_user_record_idx
  on public.nexo_questionnaire_responses (user_id, storage_key, record_id);

drop trigger if exists nexo_rules_touch_updated_at on public.nexo_rules;
create trigger nexo_rules_touch_updated_at before update on public.nexo_rules
for each row execute function public.nexo_touch_updated_at();

drop trigger if exists nexo_sessions_touch_updated_at on public.nexo_sessions;
create trigger nexo_sessions_touch_updated_at before update on public.nexo_sessions
for each row execute function public.nexo_touch_updated_at();

drop trigger if exists nexo_jobs_touch_updated_at on public.nexo_jobs;
create trigger nexo_jobs_touch_updated_at before update on public.nexo_jobs
for each row execute function public.nexo_touch_updated_at();

drop trigger if exists nexo_singletons_touch_updated_at on public.nexo_singletons;
create trigger nexo_singletons_touch_updated_at before update on public.nexo_singletons
for each row execute function public.nexo_touch_updated_at();

drop trigger if exists nexo_custom_routines_touch_updated_at on public.nexo_custom_routines;
create trigger nexo_custom_routines_touch_updated_at before update on public.nexo_custom_routines
for each row execute function public.nexo_touch_updated_at();

drop trigger if exists nexo_focus_goals_touch_updated_at on public.nexo_focus_goals;
create trigger nexo_focus_goals_touch_updated_at before update on public.nexo_focus_goals
for each row execute function public.nexo_touch_updated_at();

drop trigger if exists nexo_focus_modes_touch_updated_at on public.nexo_focus_modes;
create trigger nexo_focus_modes_touch_updated_at before update on public.nexo_focus_modes
for each row execute function public.nexo_touch_updated_at();

drop trigger if exists nexo_plan_items_touch_updated_at on public.nexo_plan_items;
create trigger nexo_plan_items_touch_updated_at before update on public.nexo_plan_items
for each row execute function public.nexo_touch_updated_at();

drop trigger if exists nexo_diary_entries_touch_updated_at on public.nexo_diary_entries;
create trigger nexo_diary_entries_touch_updated_at before update on public.nexo_diary_entries
for each row execute function public.nexo_touch_updated_at();

drop trigger if exists nexo_period_reviews_touch_updated_at on public.nexo_period_reviews;
create trigger nexo_period_reviews_touch_updated_at before update on public.nexo_period_reviews
for each row execute function public.nexo_touch_updated_at();

alter table public.nexo_questionnaire_responses enable row level security;
alter table public.nexo_rules enable row level security;
alter table public.nexo_rule_events enable row level security;
alter table public.nexo_sessions enable row level security;
alter table public.nexo_jobs enable row level security;
alter table public.nexo_saved_jobs enable row level security;
alter table public.nexo_singletons enable row level security;
alter table public.nexo_cycle_history enable row level security;
alter table public.nexo_custom_routines enable row level security;
alter table public.nexo_focus_goals enable row level security;
alter table public.nexo_focus_modes enable row level security;
alter table public.nexo_plan_items enable row level security;
alter table public.nexo_diary_entries enable row level security;
alter table public.nexo_period_reviews enable row level security;

drop policy if exists nexo_questionnaire_owner on public.nexo_questionnaire_responses;
create policy nexo_questionnaire_owner on public.nexo_questionnaire_responses
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists nexo_rules_owner on public.nexo_rules;
create policy nexo_rules_owner on public.nexo_rules
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists nexo_rule_events_owner on public.nexo_rule_events;
create policy nexo_rule_events_owner on public.nexo_rule_events
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists nexo_sessions_owner on public.nexo_sessions;
create policy nexo_sessions_owner on public.nexo_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists nexo_jobs_owner on public.nexo_jobs;
create policy nexo_jobs_owner on public.nexo_jobs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists nexo_saved_jobs_owner on public.nexo_saved_jobs;
create policy nexo_saved_jobs_owner on public.nexo_saved_jobs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists nexo_singletons_owner on public.nexo_singletons;
create policy nexo_singletons_owner on public.nexo_singletons
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists nexo_cycle_history_owner on public.nexo_cycle_history;
create policy nexo_cycle_history_owner on public.nexo_cycle_history
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists nexo_custom_routines_owner on public.nexo_custom_routines;
create policy nexo_custom_routines_owner on public.nexo_custom_routines
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists nexo_focus_goals_owner on public.nexo_focus_goals;
create policy nexo_focus_goals_owner on public.nexo_focus_goals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists nexo_focus_modes_owner on public.nexo_focus_modes;
create policy nexo_focus_modes_owner on public.nexo_focus_modes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists nexo_plan_items_owner on public.nexo_plan_items;
create policy nexo_plan_items_owner on public.nexo_plan_items
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists nexo_diary_entries_owner on public.nexo_diary_entries;
create policy nexo_diary_entries_owner on public.nexo_diary_entries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists nexo_period_reviews_owner on public.nexo_period_reviews;
create policy nexo_period_reviews_owner on public.nexo_period_reviews
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
