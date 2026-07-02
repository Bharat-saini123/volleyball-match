-- ============================================================
-- MIGRATION V2 — Teams, Matches, Player Stats
-- Run this in Supabase SQL Editor AFTER schema.sql
-- ============================================================

-- 1. TEAMS
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  logo_url text,
  created_at timestamptz not null default now()
);

alter table public.teams enable row level security;

drop policy if exists "teams_select_all" on public.teams;
create policy "teams_select_all" on public.teams for select using (true);

drop policy if exists "teams_admin_write" on public.teams;
create policy "teams_admin_write" on public.teams for all
using (public.is_admin(auth.uid()))
with check (public.is_admin(auth.uid()));

-- 2. EXTEND PROFILES with team + stats
alter table public.profiles
  add column if not exists team_id uuid references public.teams(id) on delete set null,
  add column if not exists matches_played int not null default 0,
  add column if not exists matches_won int not null default 0,
  add column if not exists blocks_count int not null default 0;

-- 3. MATCHES
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  match_date date not null default current_date,
  team_a_id uuid not null references public.teams(id),
  team_b_id uuid not null references public.teams(id),
  team_a_score int not null default 0,
  team_b_score int not null default 0,
  points_target int default 25,
  captain_a_id uuid references public.profiles(id),
  captain_b_id uuid references public.profiles(id),
  winner_team_id uuid references public.teams(id),
  status text not null default 'completed', -- upcoming, live, completed
  notes text,
  created_at timestamptz not null default now()
);

alter table public.matches enable row level security;

drop policy if exists "matches_select_all" on public.matches;
create policy "matches_select_all" on public.matches for select using (true);

drop policy if exists "matches_admin_write" on public.matches;
create policy "matches_admin_write" on public.matches for all
using (public.is_admin(auth.uid()))
with check (public.is_admin(auth.uid()));

-- 4. MATCH_PLAYERS (who played on which side, with blocks in that match)
create table if not exists public.match_players (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  team_side text not null check (team_side in ('A','B')),
  blocks int not null default 0
);

alter table public.match_players enable row level security;

drop policy if exists "match_players_select_all" on public.match_players;
create policy "match_players_select_all" on public.match_players for select using (true);

drop policy if exists "match_players_admin_write" on public.match_players;
create policy "match_players_admin_write" on public.match_players for all
using (public.is_admin(auth.uid()))
with check (public.is_admin(auth.uid()));

-- 5. FUNCTION: record_match
-- Creates a match + match_players rows, and automatically updates
-- matches_played / matches_won / blocks_count on profiles.
-- p_team_a_players / p_team_b_players are jsonb arrays like:
--   [{"profile_id": "uuid...", "blocks": 3}, ...]
create or replace function public.record_match(
  p_match_date date,
  p_team_a_id uuid,
  p_team_b_id uuid,
  p_team_a_score int,
  p_team_b_score int,
  p_points_target int,
  p_captain_a_id uuid,
  p_captain_b_id uuid,
  p_status text,
  p_notes text,
  p_team_a_players jsonb,
  p_team_b_players jsonb
) returns uuid as $$
declare
  v_match_id uuid;
  v_winner_team_id uuid;
  v_player jsonb;
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'Only admin can record matches';
  end if;

  if p_status = 'completed' then
    if p_team_a_score > p_team_b_score then
      v_winner_team_id := p_team_a_id;
    elsif p_team_b_score > p_team_a_score then
      v_winner_team_id := p_team_b_id;
    else
      v_winner_team_id := null; -- tie
    end if;
  else
    v_winner_team_id := null;
  end if;

  insert into public.matches
    (match_date, team_a_id, team_b_id, team_a_score, team_b_score,
     points_target, captain_a_id, captain_b_id, winner_team_id, status, notes)
  values
    (p_match_date, p_team_a_id, p_team_b_id, p_team_a_score, p_team_b_score,
     p_points_target, p_captain_a_id, p_captain_b_id, v_winner_team_id, p_status, p_notes)
  returning id into v_match_id;

  -- Team A players
  for v_player in select * from jsonb_array_elements(coalesce(p_team_a_players, '[]'::jsonb))
  loop
    insert into public.match_players (match_id, profile_id, team_side, blocks)
    values (v_match_id, (v_player->>'profile_id')::uuid, 'A', coalesce((v_player->>'blocks')::int, 0));

    if p_status = 'completed' then
      update public.profiles
      set matches_played = matches_played + 1,
          blocks_count = blocks_count + coalesce((v_player->>'blocks')::int, 0),
          matches_won = matches_won + case when v_winner_team_id = p_team_a_id then 1 else 0 end
      where id = (v_player->>'profile_id')::uuid;
    end if;
  end loop;

  -- Team B players
  for v_player in select * from jsonb_array_elements(coalesce(p_team_b_players, '[]'::jsonb))
  loop
    insert into public.match_players (match_id, profile_id, team_side, blocks)
    values (v_match_id, (v_player->>'profile_id')::uuid, 'B', coalesce((v_player->>'blocks')::int, 0));

    if p_status = 'completed' then
      update public.profiles
      set matches_played = matches_played + 1,
          blocks_count = blocks_count + coalesce((v_player->>'blocks')::int, 0),
          matches_won = matches_won + case when v_winner_team_id = p_team_b_id then 1 else 0 end
      where id = (v_player->>'profile_id')::uuid;
    end if;
  end loop;

  return v_match_id;
end;
$$ language plpgsql security definer;

-- 6. FUNCTION: delete_match (reverses stats before deleting)
create or replace function public.delete_match(p_match_id uuid)
returns void as $$
declare
  v_match record;
  v_mp record;
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'Only admin can delete matches';
  end if;

  select * into v_match from public.matches where id = p_match_id;
  if v_match is null then
    return;
  end if;

  if v_match.status = 'completed' then
    for v_mp in select * from public.match_players where match_id = p_match_id
    loop
      update public.profiles
      set matches_played = greatest(matches_played - 1, 0),
          blocks_count = greatest(blocks_count - v_mp.blocks, 0),
          matches_won = greatest(
            matches_won - case
              when (v_mp.team_side = 'A' and v_match.winner_team_id = v_match.team_a_id) then 1
              when (v_mp.team_side = 'B' and v_match.winner_team_id = v_match.team_b_id) then 1
              else 0
            end, 0)
      where id = v_mp.profile_id;
    end loop;
  end if;

  delete from public.matches where id = p_match_id; -- cascades to match_players
end;
$$ language plpgsql security definer;
