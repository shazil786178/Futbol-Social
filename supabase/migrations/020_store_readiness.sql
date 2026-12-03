-- Store readiness: push tokens, content reports, and user blocks.
-- Run in the Supabase SQL editor after 018_the_pitch.sql.
-- If 019_dead_ball_arena.sql is already applied, run this file after that one.

create table if not exists public.push_tokens (
  user_id uuid not null references auth.users (id) on delete cascade,
  token text not null,
  platform text not null check (platform in ('ios', 'android', 'web')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, token)
);

create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users (id) on delete cascade,
  target_type text not null check (target_type in ('user', 'message', 'clip', 'post', 'other')),
  target_id text,
  reason text not null check (char_length(reason) between 3 and 80),
  details text check (details is null or char_length(details) <= 1000),
  created_at timestamptz not null default now()
);

create index if not exists content_reports_created_idx
  on public.content_reports (created_at desc);

create table if not exists public.user_blocks (
  blocker_id uuid not null references auth.users (id) on delete cascade,
  blocked_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

alter table public.push_tokens enable row level security;
alter table public.content_reports enable row level security;
alter table public.user_blocks enable row level security;

drop policy if exists "Push tokens own read" on public.push_tokens;
create policy "Push tokens own read" on public.push_tokens for select using (auth.uid() = user_id);
drop policy if exists "Push tokens own insert" on public.push_tokens;
create policy "Push tokens own insert" on public.push_tokens for insert with check (auth.uid() = user_id);
drop policy if exists "Push tokens own update" on public.push_tokens;
create policy "Push tokens own update" on public.push_tokens for update using (auth.uid() = user_id);

drop policy if exists "Reports own insert" on public.content_reports;
create policy "Reports own insert" on public.content_reports for insert with check (auth.uid() = reporter_id);
drop policy if exists "Reports own read" on public.content_reports;
create policy "Reports own read" on public.content_reports for select using (auth.uid() = reporter_id);

drop policy if exists "Blocks own read" on public.user_blocks;
create policy "Blocks own read" on public.user_blocks for select using (auth.uid() = blocker_id);
drop policy if exists "Blocks own insert" on public.user_blocks;
create policy "Blocks own insert" on public.user_blocks for insert with check (auth.uid() = blocker_id);
drop policy if exists "Blocks own delete" on public.user_blocks;
create policy "Blocks own delete" on public.user_blocks for delete using (auth.uid() = blocker_id);
