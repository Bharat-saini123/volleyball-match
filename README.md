# 🏐 Volleyball Team App (Next.js + Supabase)

Full player registration, public roster with status badges, team & match tracking with auto-updated player stats, and a full admin panel.

## Setup Steps

### 1. Create a Supabase project
- Go to https://supabase.com and create a new project
- From **Settings → API**, copy the `Project URL` and the `anon / publishable key`

### 2. Run the database schema
In Supabase Dashboard → **SQL Editor**, run these files **in order**:
1. `supabase/schema.sql` — core `profiles` table, RLS policies, `avatars` storage bucket
2. `supabase/schema_v2.sql` — `teams`, `matches`, `match_players` tables + auto stat-update functions (`record_match`, `delete_match`)
3. `supabase/schema_v3.sql` — adds `captain_id` to `teams` (team captain support)

### 3. (Optional) Seed some test data
1. `supabase/seed.sql` — 5 dummy players with photos
2. `supabase/seed_v2.sql` — 2 sample teams and assigns the dummy players to them

### 4. Set environment variables
```
cp .env.local.example .env.local
```
Fill in your Supabase URL and anon/publishable key in `.env.local`.

### 5. Install & run
```
npm install
npm run dev
```
App runs at `http://localhost:3000`.

### 6. Create your admin account
1. Sign up in the app at `/signup`
2. In Supabase SQL Editor, run:
```sql
update public.profiles set is_admin = true where email = 'YOUR_EMAIL_HERE';
```
3. Open `/admin` — full control unlocked (edit/delete any player, manage teams, record matches).

## Pages
- `/` — public player roster with status badges, team name, wins & blocks
- `/signup`, `/login` — player registration & login
- `/profile` — edit your own profile, upload avatar, pick your team, view your stats
- `/matches` — public match results: scores, winner, captains, and player list per team
- `/admin` — admin panel: edit/delete any player, assign teams, insert random test data
- `/admin/matches` — record a new match result (auto-updates matches_played / matches_won / blocks_count for every player involved)

## Creating a team (Admin)
From `/admin`, click **+ New Team**:
1. Enter a team name
2. Check the players who belong to this team
3. Pick the captain from the checked players
4. Click **Create Team** — the team is created, selected players get assigned to it, and the captain is set

All create/update/delete actions across the app show toast notifications (via `react-toastify`).

## How match stats work
When an admin records a **completed** match:
- The winning team is decided automatically from the scores
- Every selected player's `matches_played` goes up by 1
- Players on the winning team get `matches_won` +1
- Each player's `blocks_count` increases by the blocks you entered for them in that match

Deleting a match automatically reverses those stat changes.

## Status Types
`Active`, `Injured`, `On Leave`, `Inactive`, `Star Player` — each with its own gradient color + glow animation (`components/StatusBadge.js`).

## Notes
- The 5 seed players are for display/testing only (no login account) — delete them anytime from `/admin`.
- Player photos use `i.pravatar.cc` in seed data; real users upload their own photo to the Supabase `avatars` storage bucket.
- Team rosters are based on each player's `team_id` — assign players to a team from `/profile` (self) or `/admin` (any player) before recording a match.
