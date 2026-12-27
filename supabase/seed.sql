-- ==========================================================================
-- REPUBLIC OF XYQELTH — seed.sql (optional)
-- The founding ministries, exactly as established in the original demo.
-- Everything else (citizens, elections, announcements) is created through
-- the real application so it reflects genuine accounts and votes.
--
-- Run once after the migrations, in the Supabase SQL editor. Ministries
-- are admin data; a Founder/Administrator can also create these from the
-- Control Room afterwards — only run this seed if you want them at start.
-- ==========================================================================

insert into public.ministries (title)
values
  ('Foreign Affairs'),
  ('Defence'),
  ('Finance'),
  ('Internal Affairs'),
  ('Digital Affairs')
on conflict (title) do nothing;
