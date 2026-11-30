-- Papibros production schema (Supabase Postgres).
-- Run once in Supabase SQL Editor before deploying the backend.
-- The backend connects with the Postgres role and bypasses RLS;
-- the frontend never talks to Supabase directly.

create table if not exists players (
  id serial primary key,
  username varchar(50) not null unique,
  email varchar(100) unique,
  password_hash varchar(255) not null,
  created_at timestamptz not null default now(),
  is_active boolean not null default true
);

create table if not exists levels (
  id serial primary key,
  code varchar(50) not null unique,
  name varchar(100) not null,
  is_published boolean not null default false,
  created_at timestamptz default now()
);

create table if not exists runs (
  id serial primary key,
  player_id integer not null references players(id),
  level_id integer not null references levels(id),
  status varchar(20) not null default 'active',
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  time_ms integer,
  coins integer not null default 0,
  score integer not null default 0,
  validated boolean not null default false
);

create index if not exists ix_runs_player_id on runs(player_id);
create index if not exists ix_runs_level_id on runs(level_id);

create table if not exists rooms (
  code varchar(6) primary key,
  host_username varchar(50) not null,
  stage integer not null default 1,
  status varchar(16) not null default 'waiting',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Defence in depth: no public REST access to game data.
alter table players enable row level security;
alter table levels enable row level security;
alter table runs enable row level security;
alter table rooms enable row level security;

insert into levels (code, name, is_published) values
  ('hutan-01', 'Hutan Tua', true),
  ('hutan-02', 'Rawa Bayang', true),
  ('hutan-03', 'Guha Raja', true)
on conflict (code) do nothing;
