-- ==========================================================================
-- REPUBLIC OF XYQELTH — 0005_realtime.sql
-- Supabase Realtime for the tables whose changes matter to citizens:
-- new national announcements, leadership changes, live vote totals,
-- election status and ministry appointments. Clients subscribe narrowly
-- and clean up on unmount (see lib/realtime.ts).
-- ==========================================================================

do $$
begin
  -- announcements: new national notices
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'announcements'
  ) then
    alter publication supabase_realtime add table public.announcements;
  end if;

  -- votes: live election totals
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'votes'
  ) then
    alter publication supabase_realtime add table public.votes;
  end if;

  -- elections: status changes (activated / completed)
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'elections'
  ) then
    alter publication supabase_realtime add table public.elections;
  end if;

  -- leadership_history: appointments and vacancies
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'leadership_history'
  ) then
    alter publication supabase_realtime add table public.leadership_history;
  end if;

  -- ministries: cabinet changes
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'ministries'
  ) then
    alter publication supabase_realtime add table public.ministries;
  end if;

  -- national_activity: the home page activity feed
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'national_activity'
  ) then
    alter publication supabase_realtime add table public.national_activity;
  end if;
end
$$;
