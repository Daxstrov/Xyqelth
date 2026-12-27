-- ==========================================================================
-- REPUBLIC OF XYQELTH — 0002_rls.sql
-- Row Level Security on every sensitive table + explicit policies.
--
-- PUBLIC:      public citizen profiles, published announcements, leadership,
--              election and candidate info, aggregated vote results.
-- CITIZENS:    edit their own permitted profile fields, read/update their
--              own notification status, nominate, vote (via functions).
-- ADMINS:      only through security-definer functions that re-check
--              privileges server-side. No admin writes over direct grants.
--
-- The email column is NOT granted to anon/authenticated: it can only be
-- read back through get_own_citizen() by its owner. Role, citizen_number
-- and auth_user_id are likewise un-granted for UPDATE — a user can never
-- change their own role or number, even with a hand-crafted request.
-- ==========================================================================

-- ── Helper functions used by policies (defined before use; hardened below) ──
create or replace function public.current_citizen_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select c.id from public.citizens c where c.auth_user_id = auth.uid() limit 1;
$$;

create or replace function public.is_founder()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.citizens
    where auth_user_id = auth.uid() and role = 'Founder' and is_active
  );
$$;

create or replace function public.is_administrator()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.citizens
    where auth_user_id = auth.uid() and role in ('Founder', 'Administrator') and is_active
  );
$$;

-- ── Enable RLS everywhere ────────────────────────────────────────────────
alter table public.citizens            enable row level security;
alter table public.elections           enable row level security;
alter table public.candidates          enable row level security;
alter table public.votes               enable row level security;
alter table public.announcements       enable row level security;
alter table public.notification_reads  enable row level security;
alter table public.ministries          enable row level security;
alter table public.leadership_history  enable row level security;
alter table public.national_activity   enable row level security;

-- ── CITIZENS ─────────────────────────────────────────────────────────────
-- Column grants: public profile fields readable; only permitted profile
-- fields updatable by their owner. Email / role / citizen_number /
-- auth_user_id / is_active / created_at are server-managed.
revoke all on public.citizens from anon, authenticated;
grant select (
  id, citizen_number, full_name, username, role, title_badge, avatar_url,
  x_username, insta_username, bio, is_active, created_at, updated_at
) on public.citizens to anon, authenticated;
grant update (
  full_name, username, avatar_url, bio, x_username, insta_username
) on public.citizens to authenticated;

drop policy if exists citizens_public_select on public.citizens;
create policy citizens_public_select
  on public.citizens for select
  to anon, authenticated
  using (
    is_active
    or auth_user_id = auth.uid()
    or public.is_administrator()
  );

drop policy if exists citizens_own_update on public.citizens;
create policy citizens_own_update
  on public.citizens for update
  to authenticated
  using (auth_user_id = auth.uid() and is_active)
  with check (auth_user_id = auth.uid() and is_active);

-- ── ELECTIONS ────────────────────────────────────────────────────────────
grant select on public.elections to anon, authenticated;
drop policy if exists elections_public_select on public.elections;
create policy elections_public_select
  on public.elections for select
  to anon, authenticated
  using (true);

-- ── CANDIDATES ───────────────────────────────────────────────────────────
grant select on public.candidates to anon, authenticated;
drop policy if exists candidates_public_select on public.candidates;
create policy candidates_public_select
  on public.candidates for select
  to anon, authenticated
  using (true);

-- ── VOTES ────────────────────────────────────────────────────────────────
-- Individual ballots stay private; the public sees aggregated counts via
-- election_results(). Writes happen only through cast_vote().
revoke all on public.votes from anon, authenticated;
grant select on public.votes to authenticated;
drop policy if exists votes_own_select on public.votes;
create policy votes_own_select
  on public.votes for select
  to authenticated
  using (citizen_id = public.current_citizen_id());

-- ── ANNOUNCEMENTS ────────────────────────────────────────────────────────
grant select on public.announcements to anon, authenticated;
drop policy if exists announcements_public_select on public.announcements;
create policy announcements_public_select
  on public.announcements for select
  to anon, authenticated
  using (is_published or public.is_administrator());

-- ── NOTIFICATION READS ───────────────────────────────────────────────────
revoke all on public.notification_reads from anon, authenticated;
grant select on public.notification_reads to authenticated;
drop policy if exists notification_reads_own_select on public.notification_reads;
create policy notification_reads_own_select
  on public.notification_reads for select
  to authenticated
  using (citizen_id = public.current_citizen_id());
-- Inserts/deletes flow through mark_notices_read() and unread_count().

-- ── MINISTRIES ───────────────────────────────────────────────────────────
grant select on public.ministries to anon, authenticated;
drop policy if exists ministries_public_select on public.ministries;
create policy ministries_public_select
  on public.ministries for select
  to anon, authenticated
  using (true);

-- ── LEADERSHIP HISTORY ───────────────────────────────────────────────────
grant select on public.leadership_history to anon, authenticated;
drop policy if exists leadership_public_select on public.leadership_history;
create policy leadership_public_select
  on public.leadership_history for select
  to anon, authenticated
  using (true);

-- ── NATIONAL ACTIVITY ────────────────────────────────────────────────────
grant select on public.national_activity to anon, authenticated;
drop policy if exists activity_public_select on public.national_activity;
create policy activity_public_select
  on public.national_activity for select
  to anon, authenticated
  using (true);
