-- ==========================================================================
-- REPUBLIC OF XYQELTH — 0003_functions.sql
-- Security-definer functions: the ONLY write path for privileged data.
-- Every function re-validates permissions on the server and in the
-- database — frontend hiding is never trusted.
-- ==========================================================================

-- ── Registration: citizens row created automatically after signup ────────
-- Fires inside GoTrue's transaction: raising an exception here ABORTS the
-- signup, so invalid or duplicate usernames can never create an account.
-- Idempotent: re-running registration cannot create duplicate citizens.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_username text;
  v_full_name text;
begin
  v_username := lower(coalesce(new.raw_user_meta_data ->> 'username', ''));
  v_full_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 'Citizen of Xyqelth');

  if v_username is null or v_username !~ '^[a-z0-9_]{3,20}$' then
    raise exception 'INVALID_USERNAME: usernames must be 3-20 characters (lowercase letters, numbers, underscore)';
  end if;

  insert into public.citizens (
    id, auth_user_id, email, full_name, username, role, avatar_url
  ) values (
    gen_random_uuid(),
    new.id,
    new.email,
    v_full_name,
    v_username,
    'Citizen',
    'https://api.dicebear.com/9.x/initials/svg?seed=' || v_username ||
      '&backgroundColor=1a1a1d&backgroundType=solid&fontSize=42&fontWeight=700&fontFamily=Arial&textColor=ffffff'
  )
  on conflict (auth_user_id) do nothing;

  -- A username collision (unique violation) surfaces as USERNAME_TAKEN.
  return new;
exception
  when unique_violation then
    raise exception 'USERNAME_TAKEN: this username is already taken in the registry';
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── Current citizen + own profile ─────────────────────────────────────────
create or replace function public.get_own_citizen()
returns public.citizens
language sql
stable
security definer
set search_path = public
as $$
  select * from public.citizens where auth_user_id = auth.uid() limit 1;
$$;

-- ── National statistics (live) ────────────────────────────────────────────
create or replace function public.national_stats()
returns table (citizens bigint, active_elections bigint, total_votes bigint, ministries bigint)
language sql
stable
security definer
set search_path = public
as $$
  select
    (select count(*) from public.citizens where is_active),
    (select count(*) from public.elections where status = 'Active'),
    (select count(*) from public.votes),
    (select count(*) from public.ministries);
$$;

-- ── Aggregated election results (the public never sees raw ballots) ───────
create or replace function public.election_results(p_election_id uuid)
returns table (candidate_id uuid, vote_count bigint)
language sql
stable
security definer
set search_path = public
as $$
  select c.id as candidate_id, count(v.id) as vote_count
  from public.candidates c
  left join public.votes v on v.candidate_id = c.id
  where c.election_id = p_election_id
  group by c.id
  order by vote_count desc, c.created_at asc;
$$;

-- ── Unread notice count (for the notification bell) ───────────────────────
create or replace function public.unread_notice_count()
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::int
  from public.announcements a
  where a.is_published
    and exists (select 1 from public.citizens c where c.auth_user_id = auth.uid())
    and not exists (
      select 1 from public.notification_reads r
      where r.announcement_id = a.id
        and r.citizen_id = public.current_citizen_id()
    );
$$;

-- ── Mark notices read ─────────────────────────────────────────────────────
create or replace function public.mark_notices_read(p_announcement_ids uuid[])
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_citizen uuid := public.current_citizen_id();
begin
  if v_citizen is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;
  insert into public.notification_reads (announcement_id, citizen_id)
  select unnest(p_announcement_ids), v_citizen
  on conflict (announcement_id, citizen_id) do nothing;
end;
$$;

-- ── National activity logger (internal, also usable by admins) ────────────
create or replace function public.log_national_activity(
  p_activity_type text,
  p_description text
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  insert into public.national_activity (actor_id, activity_type, description)
  values (public.current_citizen_id(), p_activity_type, p_description)
  returning id into v_id;
  return v_id;
end;
$$;

-- ════════════════════════════════════════════════════════════════════════
-- FOUNDER SETUP — the constitutional procedure
-- ════════════════════════════════════════════════════════════════════════
-- Executable ONLY by the service role (the one-time setup endpoint).
-- Nobody can appoint themselves Founder. The Founder identity stays
-- unassigned until an authorised operator runs the setup once.
create or replace function public.setup_founder(p_citizen_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_citizen public.citizens;
  v_existing uuid;
begin
  if not (select pg_has_role(current_user, 'service_role', 'member')) then
    raise exception 'FORBIDDEN: founder setup runs through the service role only';
  end if;

  select * into v_citizen from public.citizens where id = p_citizen_id;
  if not found then
    raise exception 'CITIZEN_NOT_FOUND';
  end if;

  select id into v_existing from public.citizens where role = 'Founder' limit 1;
  if v_existing is not null then
    raise exception 'FOUNDER_EXISTS: the Founder is already seated and cannot be replaced';
  end if;

  update public.citizens set role = 'Founder', updated_at = now() where id = p_citizen_id;

  insert into public.leadership_history (
    citizen_id, previous_role, new_role, appointment_type, started_at
  ) values (
    p_citizen_id, v_citizen.role, 'Founder', 'setup', now()
  );

  insert into public.national_activity (actor_id, activity_type, description)
  values (p_citizen_id, 'founder', 'The Founder was seated as supreme authority of the Republic.');

  return 'FOUNDER_SEATED:' || v_citizen.username;
end;
$$;

revoke all on function public.setup_founder(uuid) from public, anon, authenticated;
grant execute on function public.setup_founder(uuid) to service_role;

-- ════════════════════════════════════════════════════════════════════════
-- ADMINISTRATION HELPERS
-- ════════════════════════════════════════════════════════════════════════

-- ── Grant administrator (Founder only) ───────────────────────────────────
create or replace function public.grant_administrator(p_citizen_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_citizen public.citizens;
begin
  if not public.is_founder() then
    raise exception 'FORBIDDEN: only the Founder can grant administrator privileges';
  end if;
  select * into v_citizen from public.citizens where id = p_citizen_id;
  if not found then raise exception 'CITIZEN_NOT_FOUND'; end if;
  if v_citizen.role = 'Founder' then
    raise exception 'FORBIDDEN: the Founder cannot be modified';
  end if;
  if v_citizen.role = 'Administrator' then
    return 'ALREADY_ADMINISTRATOR';
  end if;
  update public.citizens set role = 'Administrator', updated_at = now() where id = p_citizen_id;
  perform public.log_national_activity(
    'administration', v_citizen.full_name || ' (@' || v_citizen.username || ') was granted administrator privileges.');
  return 'ADMINISTRATOR_GRANTED';
end;
$$;

-- ── Revoke administrator (Founder only) ──────────────────────────────────
create or replace function public.revoke_administrator(p_citizen_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_citizen public.citizens;
begin
  if not public.is_founder() then
    raise exception 'FORBIDDEN: only the Founder can revoke administrator privileges';
  end if;
  select * into v_citizen from public.citizens where id = p_citizen_id;
  if not found then raise exception 'CITIZEN_NOT_FOUND'; end if;
  if v_citizen.role <> 'Administrator' then
    return 'NOT_ADMINISTRATOR';
  end if;
  update public.citizens set role = 'Citizen', updated_at = now() where id = p_citizen_id;
  perform public.log_national_activity(
    'administration', v_citizen.full_name || ' (@' || v_citizen.username || ') had administrator privileges revoked.');
  return 'ADMINISTRATOR_REVOKED';
end;
$$;

-- ── Suspend / restore (admins; the Founder is untouchable) ───────────────
create or replace function public.set_citizen_active(p_citizen_id uuid, p_is_active boolean)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_citizen public.citizens;
  v_actor_is_founder boolean := public.is_founder();
begin
  if not public.is_administrator() then
    raise exception 'FORBIDDEN: authorised administration only';
  end if;
  select * into v_citizen from public.citizens where id = p_citizen_id;
  if not found then raise exception 'CITIZEN_NOT_FOUND'; end if;
  if v_citizen.auth_user_id = auth.uid() then
    raise exception 'FORBIDDEN: you cannot suspend your own account';
  end if;
  -- The Founder is constitutionally protected. Administrators may never
  -- target other administrators — only the Founder can.
  if v_citizen.role = 'Founder' then
    raise exception 'FORBIDDEN: the Founder cannot be suspended by anyone';
  end if;
  if v_citizen.role = 'Administrator' and not v_actor_is_founder then
    raise exception 'FORBIDDEN: only the Founder can suspend an administrator';
  end if;
  update public.citizens set is_active = p_is_active, updated_at = now() where id = p_citizen_id;
  perform public.log_national_activity(
    'administration',
    v_citizen.full_name || ' (@' || v_citizen.username || ') was ' ||
    case when p_is_active then 'restored to the registry' else 'suspended from the registry' end || '.');
  return case when p_is_active then 'RESTORED' else 'SUSPENDED' end;
end;
$$;

-- ── Custom title badge (admins) ──────────────────────────────────────────
create or replace function public.set_title_badge(p_citizen_id uuid, p_title_badge text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_citizen public.citizens;
begin
  if not public.is_administrator() then
    raise exception 'FORBIDDEN: authorised administration only';
  end if;
  select * into v_citizen from public.citizens where id = p_citizen_id;
  if not found then raise exception 'CITIZEN_NOT_FOUND'; end if;
  if v_citizen.role = 'Founder' then
    raise exception 'FORBIDDEN: the Founder''s title is constitutional';
  end if;
  update public.citizens
    set title_badge = nullif(trim(coalesce(p_title_badge, '')), ''), updated_at = now()
  where id = p_citizen_id;
  return 'TITLE_UPDATED';
end;
$$;

-- ════════════════════════════════════════════════════════════════════════
-- LEADERSHIP APPOINTMENTS (Founder only)
-- ════════════════════════════════════════════════════════════════════════

-- ── Appoint an office holder (President / Prime Minister) ────────────────
create or replace function public.appoint_office(p_citizen_id uuid, p_office text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_citizen public.citizens;
  v_current uuid;
begin
  if not public.is_founder() then
    raise exception 'FORBIDDEN: only the Founder appoints national leaders';
  end if;
  if p_office not in ('President', 'Prime Minister') then
    raise exception 'INVALID_OFFICE';
  end if;
  if p_citizen_id is null then
    raise exception 'CITIZEN_REQUIRED';
  end if;
  select * into v_citizen from public.citizens where id = p_citizen_id and is_active;
  if not found then raise exception 'CITIZEN_NOT_FOUND'; end if;

  select citizen_id into v_current
  from public.leadership_history
  where new_role = p_office and ended_at is null
  limit 1;

  if v_current = p_citizen_id then
    return 'ALREADY_IN_OFFICE';
  end if;

  -- End the previous appointment (permanent history, never deleted).
  update public.leadership_history
    set ended_at = now()
  where new_role = p_office and ended_at is null;

  insert into public.leadership_history (
    citizen_id, previous_role, new_role, appointed_by, appointment_type, started_at
  ) values (
    p_citizen_id, v_citizen.role, p_office, public.current_citizen_id(), 'appointment', now()
  );

  perform public.log_national_activity(
    'leadership', v_citizen.full_name || ' was appointed ' || p_office || ' of the Republic.');
  return 'APPOINTED';
end;
$$;

-- ── Vacate an office (Founder only) ──────────────────────────────────────
create or replace function public.vacate_office(p_office text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_holder record;
begin
  if not public.is_founder() then
    raise exception 'FORBIDDEN: only the Founder vacates offices';
  end if;
  if p_office not in ('President', 'Prime Minister') then
    raise exception 'INVALID_OFFICE';
  end if;
  select h.id, h.citizen_id into v_holder
  from public.leadership_history h
  where h.new_role = p_office and h.ended_at is null
  limit 1;
  if not found then
    return 'ALREADY_VACANT';
  end if;
  update public.leadership_history set ended_at = now() where id = v_holder.id;
  perform public.log_national_activity('leadership', 'The office of ' || p_office || ' was vacated.');
  return 'VACATED';
end;
$$;

-- ════════════════════════════════════════════════════════════════════════
-- MINISTRIES (admins)
-- ════════════════════════════════════════════════════════════════════════

create or replace function public.create_ministry(p_title text, p_description text default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_title text := trim(p_title);
begin
  if not public.is_administrator() then
    raise exception 'FORBIDDEN: authorised administration only';
  end if;
  if length(v_title) < 3 then
    raise exception 'MINISTRY_TITLE_TOO_SHORT: give the ministry a name of at least 3 characters';
  end if;
  insert into public.ministries (title, description)
  values (v_title, nullif(p_description, ''))
  on conflict (title) do nothing
  returning id into v_id;
  if v_id is null then
    raise exception 'MINISTRY_EXISTS: a ministry with this name already exists';
  end if;
  perform public.log_national_activity('ministry', 'The ministry of ' || v_title || ' was established.');
  return v_id;
end;
$$;

create or replace function public.rename_ministry(p_ministry_id uuid, p_title text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_title text := trim(p_title);
begin
  if not public.is_administrator() then
    raise exception 'FORBIDDEN: authorised administration only';
  end if;
  if length(v_title) < 3 then
    raise exception 'MINISTRY_TITLE_TOO_SHORT';
  end if;
  update public.ministries set title = v_title, updated_at = now() where id = p_ministry_id;
  if not found then raise exception 'MINISTRY_NOT_FOUND'; end if;
  return 'RENAMED';
end;
$$;

create or replace function public.assign_minister(p_ministry_id uuid, p_citizen_id uuid default null)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ministry public.ministries;
  v_citizen public.citizens;
begin
  if not public.is_administrator() then
    raise exception 'FORBIDDEN: authorised administration only';
  end if;
  select * into v_ministry from public.ministries where id = p_ministry_id;
  if not found then raise exception 'MINISTRY_NOT_FOUND'; end if;
  if p_citizen_id is not null then
    select * into v_citizen from public.citizens where id = p_citizen_id and is_active;
    if not found then raise exception 'CITIZEN_NOT_FOUND'; end if;
  end if;
  update public.ministries set minister_id = p_citizen_id, updated_at = now() where id = p_ministry_id;
  if p_citizen_id is not null then
    perform public.log_national_activity(
      'ministry', v_citizen.full_name || ' was appointed Minister of ' || v_ministry.title || '.');
    return 'MINISTER_ASSIGNED';
  end if;
  return 'MINISTER_REMOVED';
end;
$$;

create or replace function public.remove_ministry(p_ministry_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ministry public.ministries;
begin
  if not public.is_administrator() then
    raise exception 'FORBIDDEN: authorised administration only';
  end if;
  select * into v_ministry from public.ministries where id = p_ministry_id;
  if not found then raise exception 'MINISTRY_NOT_FOUND'; end if;
  delete from public.ministries where id = p_ministry_id;
  perform public.log_national_activity('ministry', 'The ministry of ' || v_ministry.title || ' was removed.');
  return 'MINISTRY_REMOVED';
end;
$$;

-- ════════════════════════════════════════════════════════════════════════
-- ANNOUNCEMENTS (admins)
-- ════════════════════════════════════════════════════════════════════════

create or replace function public.upsert_announcement(
  p_title text,
  p_message text,
  p_type text default 'official',
  p_is_published boolean default true,
  p_announcement_id uuid default null
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me public.citizens;
  v_id uuid;
begin
  if not public.is_administrator() then
    raise exception 'FORBIDDEN: only authorised government accounts publish official notices';
  end if;
  select * into v_me from public.citizens where auth_user_id = auth.uid();
  if length(trim(p_title)) < 3 then
    raise exception 'TITLE_TOO_SHORT';
  end if;
  if length(trim(p_message)) < 10 then
    raise exception 'MESSAGE_TOO_SHORT';
  end if;
  if p_type not in ('official', 'election', 'leadership', 'ministry', 'notice') then
    p_type := 'official';
  end if;

  if p_announcement_id is not null then
    update public.announcements
      set title = trim(p_title),
          message = trim(p_message),
          announcement_type = p_type,
          is_published = p_is_published
    where id = p_announcement_id
    returning id into v_id;
    if not found then raise exception 'ANNOUNCEMENT_NOT_FOUND'; end if;
    return v_id;
  end if;

  insert into public.announcements (title, message, author_id, author_name, author_role, announcement_type, is_published)
  values (
    trim(p_title), trim(p_message), v_me.id, v_me.full_name,
    coalesce(v_me.title_badge, v_me.role), p_type, p_is_published
  )
  returning id into v_id;

  perform public.log_national_activity('announcement', 'A national announcement was published: “' || trim(p_title) || '”.');
  return v_id;
end;
$$;

-- ── Publish / archive an announcement (content untouched) ────────────────
create or replace function public.set_announcement_published(
  p_announcement_id uuid,
  p_is_published boolean
) returns text
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_administrator() then
    raise exception 'FORBIDDEN: authorised administration only';
  end if;
  update public.announcements set is_published = p_is_published where id = p_announcement_id;
  if not found then raise exception 'ANNOUNCEMENT_NOT_FOUND'; end if;
  perform public.log_national_activity(
    'announcement',
    case when p_is_published
      then 'A national announcement was published to the Republic.'
      else 'A national announcement was archived from the public record.' end);
  return case when p_is_published then 'PUBLISHED' else 'ARCHIVED' end;
end;
$$;
