-- ==========================================================================
-- REPUBLIC OF XYQELTH — 0004_elections.sql
-- Nominations, atomic voting and the election lifecycle. The database
-- enforces every rule: one nomination per election, one vote per citizen
-- per election, candidate must belong to the election, election must be
-- Active, and completion updates leadership + publishes the result.
-- ==========================================================================

-- ── Nominate yourself ─────────────────────────────────────────────────────
create or replace function public.nominate_self(p_election_id uuid, p_manifesto text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_citizen public.citizens;
  v_election public.elections;
  v_candidate uuid;
begin
  select * into v_citizen from public.citizens where auth_user_id = auth.uid();
  if not found or not v_citizen.is_active then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  select * into v_election from public.elections where id = p_election_id;
  if not found then raise exception 'ELECTION_NOT_FOUND'; end if;
  if v_election.status <> 'Active' then
    raise exception 'ELECTION_NOT_ACTIVE: nominations are only open while an election is Active';
  end if;
  if now() >= v_election.ends_at then
    raise exception 'ELECTION_ENDED';
  end if;
  if length(trim(p_manifesto)) < 20 then
    raise exception 'MANIFESTO_TOO_SHORT: write a manifesto of at least 20 characters';
  end if;

  insert into public.candidates (election_id, citizen_id, manifesto)
  values (p_election_id, v_citizen.id, trim(p_manifesto))
  returning id into v_candidate;

  perform public.log_national_activity(
    'election', v_citizen.full_name || ' was nominated in the ' || v_election.title || '.');

  return v_candidate;
exception
  when unique_violation then
    raise exception 'ALREADY_NOMINATED: you can nominate yourself only once per election';
end;
$$;

-- ── Cast a vote (atomic, database-enforced) ───────────────────────────────
-- Refreshing, opening ten tabs or scripting repeated requests changes
-- nothing: votes_one_per_citizen_per_election makes the second insert fail
-- inside the same transaction as the first.
create or replace function public.cast_vote(p_election_id uuid, p_candidate_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_citizen public.citizens;
  v_election public.elections;
  v_candidate public.candidates;
  v_vote uuid;
begin
  select * into v_citizen from public.citizens where auth_user_id = auth.uid();
  if not found or not v_citizen.is_active then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  select * into v_election from public.elections where id = p_election_id;
  if not found then raise exception 'ELECTION_NOT_FOUND'; end if;
  if v_election.status <> 'Active' then
    raise exception 'ELECTION_NOT_ACTIVE';
  end if;
  if now() < v_election.starts_at then
    raise exception 'ELECTION_NOT_OPEN_YET';
  end if;
  if now() >= v_election.ends_at then
    raise exception 'ELECTION_ENDED';
  end if;

  select * into v_candidate from public.candidates where id = p_candidate_id;
  if not found then raise exception 'CANDIDATE_NOT_FOUND'; end if;
  if v_candidate.election_id <> p_election_id then
    raise exception 'CANDIDATE_MISMATCH: this candidate is not running in this election';
  end if;

  insert into public.votes (election_id, citizen_id, candidate_id)
  values (p_election_id, v_citizen.id, p_candidate_id)
  returning id into v_vote;

  perform public.log_national_activity(
    'election', 'A vote was cast in the ' || v_election.title || '.');

  return v_vote;
exception
  when unique_violation then
    raise exception 'ALREADY_VOTED: one citizen, one vote per election — votes cannot be changed';
end;
$$;

-- ── Create an election (admins) ───────────────────────────────────────────
create or replace function public.create_election(
  p_title text,
  p_position text,
  p_starts_at timestamptz,
  p_ends_at timestamptz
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
    raise exception 'FORBIDDEN: authorised administration only';
  end if;
  select * into v_me from public.citizens where auth_user_id = auth.uid();
  if length(trim(p_title)) < 3 then raise exception 'TITLE_TOO_SHORT'; end if;
  if length(trim(p_position)) < 3 then raise exception 'POSITION_TOO_SHORT'; end if;
  if p_ends_at <= p_starts_at then
    raise exception 'INVALID_WINDOW: voting must end after it starts';
  end if;

  insert into public.elections (title, position, status, starts_at, ends_at, created_by)
  values (
    trim(p_title), trim(p_position),
    case when p_starts_at <= now() then 'Upcoming' else 'Upcoming' end,
    p_starts_at, p_ends_at, v_me.id
  )
  returning id into v_id;

  perform public.log_national_activity(
    'election', 'The ' || trim(p_title) || ' was called. Voting ends ' ||
    to_char(p_ends_at, 'DD Mon YYYY') || '.');

  return v_id;
end;
$$;

-- ── Transition election status (admins) ───────────────────────────────────
-- Upcoming → Active | Cancelled
-- Active   → Completed | Cancelled
create or replace function public.set_election_status(p_election_id uuid, p_status text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_election public.elections;
begin
  if not public.is_administrator() then
    raise exception 'FORBIDDEN: authorised administration only';
  end if;
  select * into v_election from public.elections where id = p_election_id;
  if not found then raise exception 'ELECTION_NOT_FOUND'; end if;
  if v_election.status = 'Completed' or v_election.status = 'Cancelled' then
    raise exception 'ELECTION_CLOSED: concluded elections cannot be reopened';
  end if;

  if p_status = 'Active' then
    if v_election.status <> 'Upcoming' then
      raise exception 'INVALID_TRANSITION: only Upcoming elections can be activated';
    end if;
    update public.elections set status = 'Active', starts_at = least(starts_at, now()) where id = p_election_id;
    perform public.log_national_activity('election', 'The ' || v_election.title || ' opened to all registered citizens.');
    return 'ACTIVATED';

  elsif p_status = 'Cancelled' then
    update public.elections set status = 'Cancelled' where id = p_election_id;
    perform public.log_national_activity('election', 'The ' || v_election.title || ' was cancelled.');
    return 'CANCELLED';

  elsif p_status = 'Completed' then
    if v_election.status <> 'Active' then
      raise exception 'INVALID_TRANSITION: only Active elections can be completed';
    end if;
    return public.complete_election(p_election_id);

  else
    raise exception 'INVALID_STATUS';
  end if;
end;
$$;

-- ── Complete an election (transaction-safe, explicit tie handling) ────────
-- Determines the winner from the votes table, refuses ties explicitly,
-- updates the relevant leadership appointment, records history and
-- publishes the official result announcement — all atomically.
create or replace function public.complete_election(p_election_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_election public.elections;
  v_top record;
  v_tied text[];
  v_total bigint;
  v_winner public.citizens;
  v_result_text text;
begin
  select * into v_election from public.elections where id = p_election_id for update;
  if not found then raise exception 'ELECTION_NOT_FOUND'; end if;
  if v_election.status <> 'Active' then
    raise exception 'INVALID_TRANSITION: only Active elections can be completed';
  end if;

  -- Aggregated counts from the votes table (never user-editable counters).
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
    -- No candidates: conclude explicitly, no winner is invented.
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

  -- Ties are never resolved randomly.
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

  -- Update the leadership appointment when the position is a national office.
  v_result_text := 'Winner: ' || v_winner.full_name || ' (@' || v_winner.username || ') with ' ||
    v_top.votes || ' of ' || v_total || ' votes.';

  if v_election.position ilike '%president%' and v_election.position ilike '%prime%' then
    null; -- ambiguous custom position: record the result only
  elsif v_election.position ilike '%president%' then
    update public.leadership_history set ended_at = now()
    where new_role = 'President' and ended_at is null;
    insert into public.leadership_history (
      citizen_id, previous_role, new_role, appointed_by, appointment_type, started_at
    ) values (v_winner.id, v_winner.role, 'President', public.current_citizen_id(), 'election', now());
  elsif v_election.position ilike '%prime minister%' then
    update public.leadership_history set ended_at = now()
    where new_role = 'Prime Minister' and ended_at is null;
    insert into public.leadership_history (
      citizen_id, previous_role, new_role, appointed_by, appointment_type, started_at
    ) values (v_winner.id, v_winner.role, 'Prime Minister', public.current_citizen_id(), 'election', now());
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
