-- ==========================================================================
-- REPUBLIC OF XYQELTH — POSTS-MIGRATION.sql  (Supabase dashboard → SQL Editor)
--
-- The constitutional posts change:
--   OLD: Founder (supreme) · President · Prime Minister
--   NEW: NATIONAL CONVENER (supreme authority — final decisions and
--        appointments) · CHANCELLOR (head of national administration, daily
--        governance) · DIRECTOR OF NATIONAL STRATEGY · DIRECTOR OF AI &
--        DIGITAL DEVELOPMENT · DIRECTOR OF NATIONAL FINANCE · DIRECTOR OF
--        NATIONAL DIGITAL SECURITY
--
-- What this file does:
--   1. appoint_office / vacate_office now accept the five appointed offices
--      (Chancellor + the four Directors). The National Convener is not an
--      appointment — that seat belongs to the citizen holding the Founder
--      rank, exactly as before (is_founder() checks stay untouched).
--   2. complete_election maps election positions to the new offices, so a
--      Chancellor or Director election writes its winner into the national
--      leadership record automatically.
--   3. setup_founder stops writing to the retired national_activity table
--      (safe to run before or after CLEANUP.sql).
--
-- OLD HISTORY IS PRESERVED: leadership_history rows with President / Prime
-- Minister / Founder keep their original titles forever — that is the point
-- of a national record.
--
-- Safe to re-run. Run any time after ALL-IN-ONE.sql.
-- ==========================================================================

-- ── 1. Appointments — the five appointed offices ──────────────────────────
create or replace function public.appoint_office(p_citizen_id uuid, p_office text)
returns text
language plpgsql security definer set search_path = public
as $$
declare
  v_citizen public.citizens;
  v_current uuid;
begin
  if not public.is_founder() then
    raise exception 'FORBIDDEN: only the National Convener appoints national leaders';
  end if;
  if p_office not in (
    'Chancellor',
    'Director of National Strategy',
    'Director of AI & Digital Development',
    'Director of National Finance',
    'Director of National Digital Security'
  ) then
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

  update public.leadership_history set ended_at = now()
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

create or replace function public.vacate_office(p_office text)
returns text
language plpgsql security definer set search_path = public
as $$
declare
  v_holder record;
begin
  if not public.is_founder() then
    raise exception 'FORBIDDEN: only the National Convener vacates offices';
  end if;
  if p_office not in (
    'Chancellor',
    'Director of National Strategy',
    'Director of AI & Digital Development',
    'Director of National Finance',
    'Director of National Digital Security'
  ) then
    raise exception 'INVALID_OFFICE';
  end if;
  select h.id, h.citizen_id into v_holder
  from public.leadership_history h
  where h.new_role = p_office and ended_at is null
  limit 1;
  if not found then
    return 'ALREADY_VACANT';
  end if;
  update public.leadership_history set ended_at = now() where id = v_holder.id;
  perform public.log_national_activity('leadership', 'The office of ' || p_office || ' was vacated.');
  return 'VACATED';
end;
$$;

-- ── 2. Election completion — map positions to the new offices ─────────────
create or replace function public.complete_election(p_election_id uuid)
returns text
language plpgsql security definer set search_path = public
as $$
declare
  v_election public.elections;
  v_top record;
  v_tied text[];
  v_total bigint;
  v_winner public.citizens;
  v_result_text text;
  v_office text;
begin
  select * into v_election from public.elections where id = p_election_id for update;
  if not found then raise exception 'ELECTION_NOT_FOUND'; end if;
  if v_election.status <> 'Active' then
    raise exception 'INVALID_TRANSITION: only Active elections can be completed';
  end if;

  select c.id, c.citizen_id, count(v.id) as votes, c.manifesto
  into v_top
  from public.candidates c
  left join public.votes v on v.candidate_id = c.id
  where c.election_id = p_election_id
  group by c.id
  order by count(v.id) desc, c.created_at asc
  limit 1;

  select coalesce(sum(cnt), 0) into v_total
  from (
    select count(v.id) as cnt
    from public.candidates c
    left join public.votes v on v.candidate_id = c.id
    where c.election_id = p_election_id
    group by c.id
  ) counts;

  if v_top.id is null then
    update public.elections
      set status = 'Completed', ends_at = least(ends_at, now())
    where id = p_election_id;
    insert into public.announcements (title, message, announcement_type, author_name, author_role)
    values (
      'The ' || v_election.title || ' has concluded',
      'The election concluded without candidates. The office remains vacant and a new election may be called.',
      'election', 'Founding Chamber', 'Office of the Republic'
    );
    perform public.log_national_activity('election', 'The ' || v_election.title || ' concluded with no candidates.');
    return 'COMPLETED_NO_CANDIDATES';
  end if;

  select array_agg(c.full_name order by c.full_name) into v_tied
  from public.candidates cand
  join public.citizens c on c.id = cand.citizen_id
  left join public.votes v on v.candidate_id = cand.id
  where cand.election_id = p_election_id
  group by cand.id
  having count(v.id) = v_top.votes
     and (select count(*) from public.candidates where election_id = p_election_id) > 1;

  if v_tied is not null and array_length(v_tied, 1) > 1 then
    raise exception 'TIED_RESULT: % candidates are tied with % votes (%). The election cannot be completed until the tie is resolved by authorised administration.',
      array_length(v_tied, 1), v_top.votes, array_to_string(v_tied, ', ');
  end if;

  select * into v_winner from public.citizens where id = v_top.citizen_id;

  update public.elections
    set status = 'Completed', winner_id = v_winner.id, ends_at = least(ends_at, now())
  where id = p_election_id;

  v_result_text := 'Winner: ' || v_winner.full_name || ' (@' || v_winner.username || ') with ' ||
    v_top.votes || ' of ' || v_total || ' votes.';

  -- A national office is filled only when the election's position names one
  -- of the five appointed offices; other positions just record the result.
  if v_election.position ilike '%chancellor%' then
    v_office := 'Chancellor';
  elsif v_election.position ilike '%strategy%' then
    v_office := 'Director of National Strategy';
  elsif v_election.position ilike '%digital development%' or v_election.position ilike '%ai%' then
    v_office := 'Director of AI & Digital Development';
  elsif v_election.position ilike '%finance%' then
    v_office := 'Director of National Finance';
  elsif v_election.position ilike '%security%' then
    v_office := 'Director of National Digital Security';
  else
    v_office := null;
  end if;

  if v_office is not null then
    update public.leadership_history set ended_at = now()
    where new_role = v_office and ended_at is null;
    insert into public.leadership_history (
      citizen_id, previous_role, new_role, appointed_by, appointment_type, started_at
    ) values (v_winner.id, v_winner.role, v_office, public.current_citizen_id(), 'election', now());
  end if;

  insert into public.announcements (title, message, announcement_type, author_name, author_role)
  values (
    'Result of the ' || v_election.title || ': ' || v_winner.full_name,
    'The national vote has closed. ' || v_result_text ||
    ' The official record stands in the national register, and the results are published on the elections page.',
    'election', 'Founding Chamber', 'Office of the Republic'
  );

  perform public.log_national_activity('election', 'The ' || v_election.title || ' concluded. ' || v_result_text);

  return 'COMPLETED:' || v_winner.id;
end;
$$;

-- ── 3. setup_founder — no more direct national_activity writes ────────────
create or replace function public.setup_founder(p_citizen_id uuid)
returns text
language plpgsql security definer set search_path = public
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
    raise exception 'FOUNDER_EXISTS: the National Convener is already seated and cannot be replaced';
  end if;

  update public.citizens set role = 'Founder', updated_at = now() where id = p_citizen_id;

  insert into public.leadership_history (
    citizen_id, previous_role, new_role, appointment_type, started_at
  ) values (
    p_citizen_id, v_citizen.role, 'Founder', 'setup', now()
  );

  perform public.log_national_activity('founder', 'The National Convener was seated as supreme authority of the Republic.');

  return 'FOUNDER_SEATED:' || v_citizen.username;
end;
$$;

revoke all on function public.setup_founder(uuid) from public, anon, authenticated;
grant execute on function public.setup_founder(uuid) to service_role;

-- ── 4. The Convener's public badge (display text only) ────────────────────
update public.citizens set title_badge = 'National Convener of the Republic', updated_at = now()
where role = 'Founder' and title_badge is distinct from 'National Convener of the Republic';

-- ── 5. register_citizen / login_citizen — no direct national_activity writes ──
-- Both functions wrote rows straight into national_activity, which CLEANUP.sql
-- drops. They now go through log_national_activity (a no-op after CLEANUP),
-- so registration and login work before AND after the cleanup. The Founder
-- seat, the bcrypt password checks and the session issue are untouched.
create or replace function public.register_citizen(
  p_full_name text,
  p_username text,
  p_email text,
  p_password text,
  p_timezone text default 'UTC',
  p_terms_version text default null
)
returns json
language plpgsql security definer set search_path = public, extensions
as $$
declare
  v_name    text := btrim(coalesce(p_full_name, ''));
  v_user    text := lower(btrim(coalesce(p_username, '')));
  v_email   text := lower(btrim(coalesce(p_email, '')));
  v_tz      text := coalesce(nullif(btrim(coalesce(p_timezone, '')), ''), 'UTC');
  v_role    text;
  v_badge   text;
  v_id      uuid;
  v_number  bigint;
  v_token   text;
begin
  if length(v_name) < 2 or length(v_name) > 60 then
    raise exception 'NAME_INVALID'; end if;
  if v_user !~ '^[a-z0-9_]{3,20}$' then
    raise exception 'USERNAME_INVALID'; end if;
  if v_email !~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$' then
    raise exception 'EMAIL_INVALID'; end if;
  if length(coalesce(p_password, '')) < 8 or length(coalesce(p_password, '')) > 72 then
    raise exception 'PASSWORD_INVALID'; end if;
  if coalesce(p_terms_version, '') = '' then
    raise exception 'TERMS_REQUIRED'; end if;
  if exists (select 1 from public.citizens where lower(username) = v_user) then
    raise exception 'USERNAME_TAKEN'; end if;
  if exists (select 1 from public.citizens where lower(email) = v_email) then
    raise exception 'EMAIL_TAKEN'; end if;

  -- THE CONVENER RULE: the citizen registering with the founder email is
  -- seated as the supreme authority (internal rank 'Founder') immediately.
  v_role  := case when v_email = lower(public.founder_email()) then 'Founder' else 'Citizen' end;
  v_badge := case when v_role = 'Founder' then 'National Convener of the Republic' else null end;
  if v_role = 'Founder' and exists (select 1 from public.citizens c where c.role = 'Founder') then
    raise exception 'FOUNDER_EXISTS';
  end if;

  insert into public.citizens
    (full_name, username, email, password_hash, role, title_badge, timezone, terms_accepted_at, terms_version)
  values (
    v_name, v_user, v_email,
    crypt(p_password, gen_salt('bf', 12)),
    v_role, v_badge, v_tz, now(), p_terms_version
  )
  returning id, citizen_number into v_id, v_number;

  -- Supreme-authority seat record (permanent history).
  if v_role = 'Founder' then
    insert into public.leadership_history (citizen_id, previous_role, new_role, appointment_type, started_at)
    values (v_id, null, 'Founder', 'setup', now());
    perform public.log_national_activity('founder', 'The National Convener was seated as supreme authority of the Republic.');
  end if;

  v_token := encode(gen_random_bytes(32), 'hex');
  insert into public.sessions (citizen_id, token_hash)
  values (v_id, encode(digest(v_token, 'sha256'), 'hex'));

  perform public.log_national_activity('citizen',
    'A new citizen joined the Republic: ' || v_name || ' — citizen #' || v_number || '.');

  return json_build_object(
    'token', v_token,
    'citizen_id', v_id,
    'citizen_number', v_number,
    'username', v_user,
    'full_name', v_name,
    'role', v_role
  );
end;
$$;

create or replace function public.login_citizen(p_email text, p_password text)
returns json
language plpgsql security definer set search_path = public, extensions
as $$
declare
  v_cit   public.citizens;
  v_token text;
begin
  select * into v_cit from public.citizens
   where lower(email) = lower(btrim(coalesce(p_email, '')))
   limit 1;

  if not found
     or not v_cit.is_active
     or v_cit.password_hash is null
     or v_cit.password_hash <> crypt(coalesce(p_password, ''), v_cit.password_hash) then
    raise exception 'INVALID_LOGIN';
  end if;

  -- THE CONVENER RULE ON LOGIN (self-healing seat).
  if lower(v_cit.email) = lower(public.founder_email())
     and v_cit.role <> 'Founder'
     and not exists (select 1 from public.citizens c where c.role = 'Founder' and c.id <> v_cit.id) then
    update public.citizens
       set role = 'Founder',
           title_badge = coalesce(nullif(title_badge, 'Founder of the Republic'), 'National Convener of the Republic'),
           updated_at = now()
     where id = v_cit.id;
    insert into public.leadership_history (citizen_id, previous_role, new_role, appointment_type, started_at)
    values (v_cit.id, v_cit.role, 'Founder', 'setup', now());
    perform public.log_national_activity('founder', 'The National Convener was seated as supreme authority of the Republic.');
    v_cit.role := 'Founder';
  end if;

  v_token := encode(gen_random_bytes(32), 'hex');
  insert into public.sessions (citizen_id, token_hash)
  values (v_cit.id, encode(digest(v_token, 'sha256'), 'hex'));

  return json_build_object(
    'token', v_token,
    'citizen_id', v_cit.id,
    'citizen_number', v_cit.citizen_number,
    'username', v_cit.username,
    'full_name', v_cit.full_name,
    'role', v_cit.role
  );
end;
$$;
