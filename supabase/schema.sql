-- ============================================================
-- VOLLEYBALL TEAM APP — SUPABASE SCHEMA
-- Ise Supabase Dashboard -> SQL Editor me paste karke RUN karo
-- ============================================================

-- 1. PROFILES TABLE
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete cascade,
  full_name text not null,
  email text,
  phone text,
  position text default 'Spiker',        -- Setter, Spiker, Libero, Blocker, Server
  jersey_number int,
  height_cm int,
  status text not null default 'Active', -- Active, Injured, On Leave, Inactive, Star Player
  bio text,
  avatar_url text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Auto update updated_at
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- 2. HELPER: check karo current logged-in user admin hai ya nahi
create or replace function public.is_admin(uid uuid)
returns boolean as $$
  select exists (
    select 1 from public.profiles
    where auth_user_id = uid and is_admin = true
  );
$$ language sql stable security definer;

-- 3. ROW LEVEL SECURITY
alter table public.profiles enable row level security;

-- Sabko public list dikhni chahiye (read-only for everyone)
drop policy if exists "profiles_select_all" on public.profiles;
create policy "profiles_select_all"
on public.profiles for select
using (true);

-- User apni profile khud bana sake (signup ke baad)
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
on public.profiles for insert
with check (auth.uid() = auth_user_id or public.is_admin(auth.uid()));

-- User apni profile update kare, admin kisi ki bhi
drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin"
on public.profiles for update
using (auth.uid() = auth_user_id or public.is_admin(auth.uid()))
with check (auth.uid() = auth_user_id or public.is_admin(auth.uid()));

-- Sirf admin delete kar sake
drop policy if exists "profiles_delete_admin_only" on public.profiles;
create policy "profiles_delete_admin_only"
on public.profiles for delete
using (public.is_admin(auth.uid()));

-- 4. STORAGE BUCKET (avatars) — public read, authenticated upload
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

drop policy if exists "avatar_public_read" on storage.objects;
create policy "avatar_public_read"
on storage.objects for select
using (bucket_id = 'avatars');

drop policy if exists "avatar_upload_auth" on storage.objects;
create policy "avatar_upload_auth"
on storage.objects for insert
with check (bucket_id = 'avatars' and auth.role() = 'authenticated');

drop policy if exists "avatar_update_own" on storage.objects;
create policy "avatar_update_own"
on storage.objects for update
using (bucket_id = 'avatars' and auth.role() = 'authenticated');

drop policy if exists "avatar_delete_own" on storage.objects;
create policy "avatar_delete_own"
on storage.objects for delete
using (bucket_id = 'avatars' and auth.role() = 'authenticated');
