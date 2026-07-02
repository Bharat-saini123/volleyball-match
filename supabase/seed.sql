-- ============================================================
-- 5 RANDOM DUMMY PLAYERS (test data)
-- Ye direct profiles table me insert honge, koi auth account
-- nahi banega inke liye — sirf display/testing ke liye.
-- Admin panel se inhe delete/edit kar sakte ho.
-- ============================================================

insert into public.profiles
  (full_name, email, phone, position, jersey_number, height_cm, status, bio, avatar_url, is_admin)
values
  ('Rohit Sharma', 'rohit.spike@example.com', '9876500001', 'Spiker', 7, 188, 'Star Player',
   'Team ka top scorer, jump serve specialist.', 'https://i.pravatar.cc/300?img=12', false),

  ('Ananya Verma', 'ananya.setter@example.com', '9876500002', 'Setter', 5, 172, 'Active',
   'Match reader, perfect tosses deti hai.', 'https://i.pravatar.cc/300?img=47', false),

  ('Karan Malhotra', 'karan.libero@example.com', '9876500003', 'Libero', 1, 175, 'Injured',
   'Defense wall, ankle recovery pe hai abhi.', 'https://i.pravatar.cc/300?img=33', false),

  ('Priya Nair', 'priya.blocker@example.com', '9876500004', 'Blocker', 9, 180, 'On Leave',
   'Net pe strong blocking, family trip pe gayi hai.', 'https://i.pravatar.cc/300?img=45', false),

  ('Devansh Rathore', 'devansh.server@example.com', '9876500005', 'Server', 3, 183, 'Inactive',
   'Naya join hua hai, practice shuru karega jald.', 'https://i.pravatar.cc/300?img=53', false);

-- Note: Apna admin banane ke liye:
-- 1) App me signup karo (email/password)
-- 2) Fir SQL editor me ye run karo (apna email daal ke):
--    update public.profiles set is_admin = true where email = 'YOUR_EMAIL_HERE';
