-- ============================================================
-- MIGRATION V3 — Team captain
-- Run this in Supabase SQL Editor AFTER schema_v2.sql
-- ============================================================

alter table public.teams
  add column if not exists captain_id uuid references public.profiles(id) on delete set null;
