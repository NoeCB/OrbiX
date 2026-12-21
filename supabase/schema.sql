-- =============================================================================
-- ASTRO-ESO · Schema de Supabase (PostgreSQL + Realtime)
-- Copia y pega este script completo en el SQL Editor de tu proyecto Supabase.
-- =============================================================================

create extension if not exists "pgcrypto";

-- 1. Salas (configuración global controlada por la profesora)
create table if not exists public.rooms (
  code text primary key check (char_length(code) between 2 and 24),
  status text not null default 'active'
    check (status in ('waiting', 'active', 'paused', 'finished')),
  active_level text not null default 'mix'
    check (active_level in ('1', '2', '3', '4', 'mix')),
  created_at timestamptz not null default now()
);

-- 2. Equipos / grupos conectados a cada sala
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  room_code text not null references public.rooms(code) on delete cascade,
  name text not null check (char_length(name) between 1 and 32),
  rocket_skin text not null default 'boy'
    check (rocket_skin in ('boy', 'girl', 'cat', 'retro', 'alien', 'pixel', 'neon')),
  trail_color text not null default 'fire'
    check (trail_color in ('fire', 'plasma', 'rainbow', 'toxic', 'nebula')),
  current_node integer not null default 0 check (current_node between 0 and 10),
  score integer not null default 0 check (score >= 0),
  powerups jsonb not null default '{"freeze":0,"asteroids":0,"gravity":0,"hyperspace":0,"shield":0}'::jsonb,
  active_effect jsonb default null,
  shield_active boolean not null default false,
  errors_count integer not null default 0 check (errors_count >= 0),
  total_answer_ms bigint not null default 0 check (total_answer_ms >= 0),
  answered_count integer not null default 0 check (answered_count >= 0),
  updated_at timestamptz not null default now()
);

create index if not exists idx_teams_room_code on public.teams(room_code);
create index if not exists idx_teams_score on public.teams(room_code, score desc);

-- 3. Feed de eventos en tiempo real (sabotajes, escudos, victorias, pausas)
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  room_code text not null references public.rooms(code) on delete cascade,
  type text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_events_room_created on public.events(room_code, created_at desc);

-- Trigger automático para updated_at en teams
create or replace function public.handle_teams_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_teams_updated_at on public.teams;
create trigger trg_teams_updated_at
  before update on public.teams
  for each row
  execute function public.handle_teams_updated_at();

-- =============================================================================
-- Row Level Security (RLS)
-- Políticas abiertas de aula para uso con clave anon pública y código de sala.
-- Si añades autenticación más adelante, restringe las políticas a auth.uid().
-- =============================================================================

alter table public.rooms enable row level security;
alter table public.teams enable row level security;
alter table public.events enable row level security;

drop policy if exists "rooms_select_all" on public.rooms;
drop policy if exists "rooms_insert_all" on public.rooms;
drop policy if exists "rooms_update_all" on public.rooms;
drop policy if exists "rooms_delete_all" on public.rooms;

create policy "rooms_select_all" on public.rooms for select using (true);
create policy "rooms_insert_all" on public.rooms for insert with check (true);
create policy "rooms_update_all" on public.rooms for update using (true) with check (true);
create policy "rooms_delete_all" on public.rooms for delete using (true);

drop policy if exists "teams_select_all" on public.teams;
drop policy if exists "teams_insert_all" on public.teams;
drop policy if exists "teams_update_all" on public.teams;
drop policy if exists "teams_delete_all" on public.teams;

create policy "teams_select_all" on public.teams for select using (true);
create policy "teams_insert_all" on public.teams for insert with check (true);
create policy "teams_update_all" on public.teams for update using (true) with check (true);
create policy "teams_delete_all" on public.teams for delete using (true);

drop policy if exists "events_select_all" on public.events;
drop policy if exists "events_insert_all" on public.events;
drop policy if exists "events_delete_all" on public.events;

create policy "events_select_all" on public.events for select using (true);
create policy "events_insert_all" on public.events for insert with check (true);
create policy "events_delete_all" on public.events for delete using (true);

-- =============================================================================
-- Activación de Supabase Realtime (Postgres Changes)
-- =============================================================================

alter table public.rooms replica identity full;
alter table public.teams replica identity full;
alter table public.events replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'rooms'
  ) then
    alter publication supabase_realtime add table public.rooms;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'teams'
  ) then
    alter publication supabase_realtime add table public.teams;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'events'
  ) then
    alter publication supabase_realtime add table public.events;
  end if;
end;
$$;
