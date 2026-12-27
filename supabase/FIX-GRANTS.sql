-- ==========================================================================
-- REPUBLIC OF XYQELTH — FIX-GRANTS.sql  (run in Supabase dashboard → SQL Editor)
--
-- WHY: the app server talks to Supabase with the PUBLISHABLE key, so every
-- request runs as the `anon` role. The registry file grants votes to
-- `authenticated` only — but this app never uses Supabase Auth JWTs;
-- identity travels in the x-xyq-session header and is resolved by
-- public.current_citizen_id(). So the app's own-row reads were failing
-- with "permission denied" and most RPCs had no execute grant.
--
-- This file aligns the privileges with the app's real runtime (anon role)
-- WITHOUT weakening the security model:
--   · votes stays RLS-locked to the session's citizen — the ballot remains
--     private; only your own rows are ever visible.
--   · every RPC is security-definer and re-checks role/authority inside.
--   · setup_founder stays service_role-only (never anon).
-- Safe to re-run: every statement is idempotent.
-- ==========================================================================

-- ── 1. Execute rights for all app RPCs (internal session checks hold) ─────
grant execute on all functions in schema public to anon;
revoke execute on function public.setup_founder(uuid) from anon;
revoke execute on function public.founder_email() from anon;

-- ── 2. Own-row reads for the app server (ballot stays private) ────────────
grant select on public.votes to anon;
drop policy if exists votes_own_select_anon on public.votes;
create policy votes_own_select_anon
  on public.votes for select to anon
  using (citizen_id = public.current_citizen_id());

-- ── 3. Realtime: live notices bell and live vote totals ───────────────────
do $$
begin
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public'
                   and tablename = 'announcements') then
    alter publication supabase_realtime add table public.announcements;
  end if;
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public'
                   and tablename = 'votes') then
    alter publication supabase_realtime add table public.votes;
  end if;
end $$;
