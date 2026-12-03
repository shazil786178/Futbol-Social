-- Dead Ball Arena, phase 1: one live corner battle per real corner.
-- Run in the Supabase SQL editor after 018_the_pitch.sql.

create table if not exists public.arena_rounds (
  id uuid primary key default gen_random_uuid(),
  match_id text not null references public.matches (id) on delete cascade,
  external_event_id text not null,
  minute integer,
  attacking_side text not null check (attacking_side in ('home', 'away')),
  corner_side text not null default 'right' check (corner_side in ('left', 'right')),
  status text not null default 'open' check (status in ('open', 'locked', 'resolved')),
  source text not null default 'espn' check (source in ('espn', 'demo')),
  opens_at timestamptz not null default now(),
  locks_at timestamptz not null,
  resolved_at timestamptz,
  headline_result text check (headline_result in ('goal', 'saved', 'cleared', 'wide')),
  commentary text,
  attack_count integer not null default 0,
  defense_count integer not null default 0,
  goal_count integer not null default 0,
  saved_count integer not null default 0,
  cleared_count integer not null default 0,
  wide_count integer not null default 0,
  created_at timestamptz not null default now(),
  unique (match_id, external_event_id)
);

create index if not exists arena_rounds_match_status_idx
  on public.arena_rounds (match_id, status, locks_at);

create table if not exists public.arena_picks (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.arena_rounds (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('attack', 'defense')),
  delivery text check (delivery in ('inswinger', 'outswinger', 'short', 'near_post')),
  target_zone text check (target_zone in ('near_post', 'far_post', 'penalty_spot', 'edge', 'short_run')),
  marking text check (marking in ('zonal', 'man')),
  keeper text check (keeper in ('near_post', 'centre', 'far_post')),
  created_at timestamptz not null default now(),
  unique (round_id, user_id),
  check (
    (
      role = 'attack'
      and delivery is not null
      and target_zone is not null
      and marking is null
      and keeper is null
    )
    or (
      role = 'defense'
      and marking is not null
      and keeper is not null
      and delivery is null
      and target_zone is null
    )
  )
);

create table if not exists public.arena_outcomes (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.arena_rounds (id) on delete cascade,
  match_id text not null references public.matches (id) on delete cascade,
  pair_index integer not null,
  attacking_side text not null check (attacking_side in ('home', 'away')),
  attack_user_id uuid references auth.users (id) on delete set null,
  defense_user_id uuid references auth.users (id) on delete set null,
  result text not null check (result in ('goal', 'saved', 'cleared', 'wide')),
  attack_points integer not null default 0,
  defense_points integer not null default 0,
  commentary text,
  delivery text,
  target_zone text,
  marking text,
  keeper text,
  created_at timestamptz not null default now(),
  unique (round_id, pair_index)
);

create index if not exists arena_outcomes_match_idx
  on public.arena_outcomes (match_id);

create table if not exists public.arena_fan_scores (
  match_id text primary key references public.matches (id) on delete cascade,
  home_points integer not null default 0,
  away_points integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.arena_rounds enable row level security;
alter table public.arena_picks enable row level security;
alter table public.arena_outcomes enable row level security;
alter table public.arena_fan_scores enable row level security;

drop policy if exists "Arena rounds public read" on public.arena_rounds;
create policy "Arena rounds public read"
  on public.arena_rounds for select using (true);

drop policy if exists "Arena picks public read" on public.arena_picks;
create policy "Arena picks public read"
  on public.arena_picks for select using (true);

drop policy if exists "Arena picks own insert" on public.arena_picks;
create policy "Arena picks own insert"
  on public.arena_picks for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.arena_rounds r
      where r.id = round_id
        and r.status = 'open'
        and r.locks_at > now()
    )
  );

drop policy if exists "Arena picks own update" on public.arena_picks;
create policy "Arena picks own update"
  on public.arena_picks for update
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.arena_rounds r
      where r.id = round_id
        and r.status = 'open'
        and r.locks_at > now()
    )
  );

drop policy if exists "Arena outcomes public read" on public.arena_outcomes;
create policy "Arena outcomes public read"
  on public.arena_outcomes for select using (true);

drop policy if exists "Arena fan scores public read" on public.arena_fan_scores;
create policy "Arena fan scores public read"
  on public.arena_fan_scores for select using (true);

do $$
begin
  alter publication supabase_realtime add table public.arena_rounds;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.arena_outcomes;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.arena_fan_scores;
exception when duplicate_object then null;
end $$;
