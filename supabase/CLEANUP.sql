-- ==========================================================================
-- REPUBLIC OF XYQELTH — CLEANUP.sql  (Supabase dashboard → SQL Editor)
--
-- Retires two database features that had no real job:
--   1. notification_reads — per-citizen read receipts for notices.
--      Removed: nobody needs a permanent record of who opened which notice.
--      The bell now simply lights while published notices exist, and the
--      Notices page shows the official record to every citizen equally.
--      The RPCs unread_notice_count() and mark_notices_read() are dropped.
--   2. national_activity — the "citizen joined / office changed" event log.
--      Removed: nothing reads it since the home feed was retired.
--      log_national_activity() becomes a harmless no-op so the ~20 RPCs
--      that call it internally keep working untouched.
--
-- NOT removed: public.sessions — it IS the login system. It stores only a
-- SHA-256 hash of each citizen's session token (never the token, never any
-- personal data) and it is fully invisible to clients. Without it no one
-- can stay signed in and every security-definer RPC loses its identity.
--
-- Safe to re-run. Run any time after ALL-IN-ONE.sql.
-- ==========================================================================

-- ── 1. Read-state retirement ──────────────────────────────────────────────
drop function if exists public.mark_notices_read(uuid[]);
drop function if exists public.unread_notice_count();
drop table if exists public.notification_reads;

-- ── 2. National activity retirement ───────────────────────────────────────
drop table if exists public.national_activity;

create or replace function public.log_national_activity(
  p_activity_type text,
  p_description text
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
begin
  -- The national activity feed has been retired; kept as a no-op so the
  -- RPCs that log events keep working without any bookkeeping table.
  return null;
end;
$$;

revoke all on function public.log_national_activity(text, text) from public, anon, authenticated;
