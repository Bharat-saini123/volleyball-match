-- ============================================================
-- RESET / CLEANUP SCRIPT
-- Ye sab tables, functions, aur storage bucket delete kar dega
-- taaki tum schema.sql + schema_v2.sql fresh se run kar sako.
--
-- WARNING: Ye sab data permanently delete kar dega. Confirm karo
-- ki tumhe purana data (players, matches) rakhna nahi hai.
-- ============================================================

-- 1. Drop tables (order matters because of foreign keys)
drop table if exists public.match_players cascade;
drop table if exists public.matches cascade;
drop table if exists public.teams cascade;
drop table if exists public.profiles cascade;

-- 2. Drop functions
drop function if exists public.record_match(date, uuid, uuid, int, int, int, uuid, uuid, text, text, jsonb, jsonb);
drop function if exists public.delete_match(uuid);
drop function if exists public.is_admin(uuid);
drop function if exists public.set_updated_at();

-- 3. Remove storage policies (avatars bucket policies)
drop policy if exists "avatar_public_read" on storage.objects;
drop policy if exists "avatar_upload_auth" on storage.objects;
drop policy if exists "avatar_update_own" on storage.objects;
drop policy if exists "avatar_delete_own" on storage.objects;

-- NOTE: Supabase blocks direct DELETE on storage.objects / storage.buckets
-- from SQL (safety feature). That's fine - the 'avatars' bucket itself can
-- stay as-is; schema.sql re-creates it with "on conflict do nothing" so
-- re-running it won't error. If you want to fully empty the avatars bucket,
-- do it from Dashboard -> Storage -> avatars -> select all -> delete.

-- Done! Ab schema.sql, fir schema_v2.sql run karo (fresh).
-- Uske baad seed.sql aur seed_v2.sql (optional).
