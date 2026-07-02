-- ============================================================
-- SEED V2 — Sample teams + assign players + one sample match
-- Run AFTER schema_v2.sql (and after seed.sql players exist)
-- ============================================================

insert into public.teams (name) values
  ('Thunder Spikers'),
  ('Sand Warriors')
on conflict (name) do nothing;

-- Assign the 5 dummy players to teams (alternating)
update public.profiles set team_id = (select id from public.teams where name = 'Thunder Spikers')
where email in ('rohit.spike@example.com', 'ananya.setter@example.com', 'karan.libero@example.com');

update public.profiles set team_id = (select id from public.teams where name = 'Sand Warriors')
where email in ('priya.blocker@example.com', 'devansh.server@example.com');

-- Record one sample completed match using the record_match() function
-- NOTE: run this part manually from an admin-logged-in session, or via
-- the app's Admin -> Matches page, since record_match() checks is_admin(auth.uid()).
-- Example call (replace uuids with real profile ids from your table):
--
-- select public.record_match(
--   current_date,
--   (select id from public.teams where name = 'Thunder Spikers'),
--   (select id from public.teams where name = 'Sand Warriors'),
--   25, 21,
--   25,
--   (select id from public.profiles where email = 'rohit.spike@example.com'),
--   (select id from public.profiles where email = 'priya.blocker@example.com'),
--   'completed',
--   'Friendly practice match',
--   '[{"profile_id": "PUT_ROHIT_ID", "blocks": 4}, {"profile_id": "PUT_ANANYA_ID", "blocks": 1}]'::jsonb,
--   '[{"profile_id": "PUT_PRIYA_ID", "blocks": 2}, {"profile_id": "PUT_DEVANSH_ID", "blocks": 0}]'::jsonb
-- );
