-- ==========================================================================
-- REPUBLIC OF XYQELTH — 0006_migration.sql
-- One-time migration support for demonstration records from the original
-- localStorage application. Authorised administrators review and import:
--   • ministries (by title, duplicates skipped)
--   • announcements (by title, duplicates skipped)
--   • concluded demo elections as historical records
-- Demo accounts are NEVER turned into real citizens: they must register
-- through /join like everyone else. Demo vote counts are never imported —
-- only genuine ballots exist in the votes table.
-- ==========================================================================

create or replace function public.import_completed_election(
  p_title text,
  p_position text,
  p_ended_at timestamptz,
  p_winner_name text default null
) returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_winner uuid;
  v_id uuid;
begin
  if not public.is_administrator() then
    raise exception 'FORBIDDEN: authorised administration only';
  end if;

  -- Duplicate protection: the same demo election is never imported twice.
  if exists (select 1 from public.elections where title = p_title) then
    return 'SKIPPED_DUPLICATE';
  end if;

  -- Resolve the winner only if they have since become a real citizen.
  if p_winner_name is not null and length(trim(p_winner_name)) > 0 then
    select id into v_winner from public.citizens
    where lower(full_name) = lower(trim(p_winner_name))
       or lower(username) = lower(trim(p_winner_name))
    limit 1;
  end if;

  insert into public.elections (title, position, status, starts_at, ends_at, winner_id, created_by)
  values (
    p_title, p_position, 'Completed',
    coalesce(p_ended_at, now()) - interval '30 days',
    coalesce(p_ended_at, now()),
    v_winner,
    public.current_citizen_id()
  )
  returning id into v_id;

  perform public.log_national_activity('election', 'The historical record of “' || p_title || '” was entered into the national register.');
  return 'IMPORTED';
end;
$$;
