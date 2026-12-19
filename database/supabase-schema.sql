-- DAFZZ BOT V4 schema. Jalankan melalui Supabase SQL Editor.
-- Tabel operasional hanya untuk backend; anon hanya membaca view yang disanitasi.
create extension if not exists pgcrypto;

create table if not exists public.bot_status (
  id uuid primary key default gen_random_uuid(),
  bot_type text not null check (bot_type in ('whatsapp','telegram')),
  status text not null default 'disconnected' check (status in ('disconnected','connecting','connected','error')),
  phone_number text,
  username text,
  last_connected_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (bot_type)
);

create table if not exists public.bot_logs (
  id bigint generated always as identity primary key,
  bot_type text not null check (bot_type in ('whatsapp','telegram','system')),
  level text not null check (level in ('info','error','system','connection')),
  message text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.bot_config (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.bot_sessions (
  id uuid primary key default gen_random_uuid(),
  bot_type text not null check (bot_type in ('whatsapp','telegram')),
  session_data text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.bot_stats (
  id bigint generated always as identity primary key,
  date date not null unique default current_date,
  total_messages integer not null default 0 check (total_messages >= 0),
  total_commands integer not null default 0 check (total_commands >= 0),
  total_users integer not null default 0 check (total_users >= 0)
);

create or replace function public.dafzz_set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

drop trigger if exists bot_status_updated_at on public.bot_status;
create trigger bot_status_updated_at before update on public.bot_status
for each row execute function public.dafzz_set_updated_at();
drop trigger if exists bot_config_updated_at on public.bot_config;
create trigger bot_config_updated_at before update on public.bot_config
for each row execute function public.dafzz_set_updated_at();
drop trigger if exists bot_sessions_updated_at on public.bot_sessions;
create trigger bot_sessions_updated_at before update on public.bot_sessions
for each row execute function public.dafzz_set_updated_at();

alter table public.bot_status enable row level security;
alter table public.bot_logs enable row level security;
alter table public.bot_config enable row level security;
alter table public.bot_sessions enable row level security;
alter table public.bot_stats enable row level security;

-- Hapus hak akses langsung yang mungkin pernah diberikan sebelumnya.
revoke all on public.bot_status, public.bot_logs, public.bot_config, public.bot_sessions, public.bot_stats from anon, authenticated;
revoke all on sequence public.bot_logs_id_seq, public.bot_stats_id_seq from anon, authenticated;

-- View hanya menampilkan status yang tidak memuat nomor, username, maupun error internal.
create or replace view public.bot_status_public as
select bot_type, status, last_connected_at, updated_at from public.bot_status;
create or replace view public.bot_logs_public as
select id, bot_type, level, left(message, 300) as message, created_at
from public.bot_logs where level <> 'error';
create or replace view public.bot_stats_public as
select date, total_messages, total_commands, total_users from public.bot_stats;

grant select on public.bot_status_public, public.bot_logs_public, public.bot_stats_public to anon, authenticated;
-- Backend Service Role bypasses RLS. Keep its key ONLY in server environment variables.
-- Do not add policies that permit anon/authenticated writes to the base tables.
