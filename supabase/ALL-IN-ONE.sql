-- ══════════════════════════════════════════════════════════════════════════
--  REPUBLIC OF XYQELTH — COMPLETE DATABASE SETUP (FRESH INSTALL)
--  Version 3.0 · 2026-12-22 · single file · English
-- ══════════════════════════════════════════════════════════════════════════
--
--  HOW TO RUN
--    Supabase Dashboard → SQL Editor → New query → paste THIS WHOLE FILE
--    → RUN. One run installs the entire nation. Section 0 wipes the public
--    schema first, so the result is always a clean, fresh install.
--    Re-running the file RESETS the whole nation (all data is wiped).
--
--  THE FOUNDER RULE (no seeded password, no dashboard user)
--    The Founder account is NOT inserted by this script and has NO
--    pre-set password. Instead, the rule lives in the code:
--      · Whoever registers through the app with the Founder email
--        (see public.founder_email() in Section 2 — Xyqelth@gmail.com)
--        is seated as Founder automatically, with the badge
--        "Founder of the Republic". They choose their own password.
--      · If that email ever logs in without the Founder seat (edge case),
--        login_citizen() seats it as Founder on the spot.
--      · Every other email registers as a normal Citizen.
--    The Control Room therefore opens only for that one account — the app
--    gates the UI by the same email (lib/access.ts) and every database
--    function refuses non-administrators anyway.
--
--  SECURITY MODEL (browser requests cannot touch anything private)
--    · Row Level Security on every table; anon can only SELECT what is
--      genuinely public. votes and notification_reads are invisible to
--      anon (results and unread counts come from SECURITY DEFINER
--      functions instead).
--    · No INSERT/DELETE/UPDATE grants anywhere. The only direct write a
--      client can ever perform is editing six profile columns of its own
--      row (citizens_own_update policy, session-resolved).
--    · sessions table is fully revoked from client roles; a session token
--      is stored only as a SHA-256 hash and is never returned again.
--    · citizens.password_hash, email and auth_user_id are not in the anon
--      column grants — a raw REST query can never read them.
--    · Every administrative function re-checks is_founder()/is_administrator()
--      INSIDE the database — hiding buttons in the UI is not the security.
--    · Identity is resolved from the x-xyq-session request header
--      (token → SHA-256 → sessions → citizens). Supabase Auth (GoTrue) is
--      not used at all.
--
--  CONTENTS
--    0  Fresh start (drop + recreate public schema)
--    1  Tables, indexes, guard triggers
--    2  Identity core (founder email, sessions, session→citizen helpers)
--    3  Row Level Security + grants (the lock-down)
--    4  Core public functions (stats, results, notices, activity log)
--    5  Authentication (register / login / logout / session→citizen)
--    6  Citizen administration (admins)
--    7  Leadership offices (Founder)
--    8  Ministries (admins)
--    9  Announcements (admins)
--    10 Elections (nominate, vote, lifecycle, delete)
--    11 Tools (historical import, service-role founder backup)
--    12 Realtime publication
--    13 Ministries seed (final state, idempotent)
--    14 Self-test (visible proof in the SQL Editor result panel)
-- ══════════════════════════════════════════════════════════════════════════


-- ══════════════════════════════════════════════════════════════════════════
-- SECTION 0 · FRESH START
-- Removes everything in the public schema and rebuilds it with the
-- privileges Supabase expects. WARNING: re-running this file deletes all
-- existing data in public (that is exactly what a fresh install means).
-- ══════════════════════════════════════════════════════════════════════════

-- SAFETY: the whole file runs inside ONE transaction (BEGIN…COMMIT) —
-- either everything applies or nothing does, so the database can never
-- be left half-built. On commit the script also sends `notify pgrst,
-- 'reload schema'` so the API's schema cache refreshes instantly (this
-- prevents "Could not find the function … in the schema cache").

begin;


drop schema if exists public cascade;
create schema public;

grant usage on schema public to anon, authenticated, service_role;
grant all on schema public to postgres, service_role;

alter default privileges in schema public grant all on tables    to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to postgres, anon, authenticated, service_role;


-- ══════════════════════════════════════════════════════════════════════════
-- SECTION 1 · TABLES (9 nation tables) + INDEXES + GUARD TRIGGERS
-- ══════════════════════════════════════════════════════════════════════════

-- Password hashing lives in the database (bcrypt via pgcrypto).
create extension if not exists pgcrypto with schema extensions;

-- Citizen numbers: sequential (1, 2, 3…), never reused, never re-numbered.
create sequence public.citizen_number_seq
  start with 1 increment by 1 no minvalue no maxvalue cache 1;

revoke all on sequence public.citizen_number_seq from anon, authenticated;

-- ── 1A. CITIZENS — the full record of one person ──────────────────────────
-- The password never leaves the database: register/login receive it, bcrypt
-- it with pgcrypto and store only the hash below. No client role can read
-- or write this column (see Section 3 grants).
create table public.citizens (
  id                uuid primary key default gen_random_uuid(),
  citizen_number    bigint not null default nextval('public.citizen_number_seq') unique,
  auth_user_id      uuid unique references auth.users (id) on delete set null,
  full_name         text not null,
  username          text not null unique,                -- one username, one person
  email             text,                                -- visible only to its owner, via functions
  role              text not null default 'Citizen'
                      check (role in ('Founder', 'Administrator', 'Citizen')),
  title_badge       text,
  avatar_url        text,
  x_username        text,
  insta_username    text,
  bio               text,
  timezone          text not null default 'UTC',         -- signup timezone from the user's country
  terms_accepted_at timestamptz,                         -- when the Terms & Conditions were signed
  terms_version     text,                                -- which version of the T&C
  password_hash     text,                                -- bcrypt hash (pgcrypto) — never granted to clients
  is_active         boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint citizens_citizen_number_positive check (citizen_number > 0)
);

create index citizens_username_lower_idx  on public.citizens (lower(username));
create index citizens_full_name_lower_idx on public.citizens (lower(full_name));
create index citizens_citizen_number_idx  on public.citizens (citizen_number);
create index citizens_role_idx            on public.citizens (role);
-- Database-level backstops for the friendly checks inside register_citizen:
create unique index citizens_username_lower_key on public.citizens (lower(username));
create unique index citizens_email_lower_key    on public.citizens (lower(email));

-- ── 1B. ELECTIONS ─────────────────────────────────────────────────────────
create table public.elections (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  position    text not null,
  status      text not null default 'Upcoming'
                check (status in ('Upcoming', 'Active', 'Completed', 'Cancelled')),
  starts_at   timestamptz not null default now(),
  ends_at     timestamptz not null,
  winner_id   uuid references public.citizens (id),
  created_by  uuid references public.citizens (id),
  created_at  timestamptz not null default now(),
  constraint elections_window check (ends_at > starts_at)
);

create index elections_status_idx on public.elections (status);
create index elections_ends_at_idx on public.elections (ends_at);

-- ── 1C. CANDIDATES — the admin attaches candidates when calling an election
create table public.candidates (
  id          uuid primary key default gen_random_uuid(),
  election_id uuid not null references public.elections (id) on delete cascade,
  citizen_id  uuid not null references public.citizens (id) on delete cascade,
  manifesto   text not null default '',
  created_at  timestamptz not null default now(),
  constraint candidates_once_per_election unique (election_id, citizen_id)
);

create index candidates_election_idx on public.candidates (election_id);

-- ── 1D. VOTES — STRICT: one person, one election, one ballot ──────────────
-- votes_one_per_citizen_per_election is a database-level unique constraint:
-- scripts, double tabs, refreshes — nothing can ever cast a second vote.
create table public.votes (
  id           uuid primary key default gen_random_uuid(),
  election_id  uuid not null references public.elections (id) on delete cascade,
  citizen_id   uuid not null references public.citizens (id) on delete cascade,
  candidate_id uuid not null references public.candidates (id) on delete cascade,
  created_at   timestamptz not null default now(),
  constraint votes_one_per_citizen_per_election unique (election_id, citizen_id)
);

create index votes_election_idx  on public.votes (election_id);
create index votes_candidate_idx on public.votes (candidate_id);

-- A ballot can only ever point at a candidate from the SAME election.
-- (CHECK constraints cannot hold subqueries, so this lives in a trigger.)
create or replace function public.votes_candidate_same_election_guard()
returns trigger
language plpgsql
as $$
begin
  if not exists (
    select 1 from public.candidates
    where id = new.candidate_id and election_id = new.election_id
  ) then
    raise exception 'CANDIDATE_MISMATCH: this candidate is not running in this election';
  end if;
  return new;
end;
$$;

create trigger votes_candidate_guard
  before insert on public.votes
  for each row execute function public.votes_candidate_same_election_guard();

-- ── 1E. ANNOUNCEMENTS / NOTICES ───────────────────────────────────────────
create table public.announcements (
  id                 uuid primary key default gen_random_uuid(),
  title              text not null,
  message            text not null,
  author_id          uuid references public.citizens (id) on delete set null,
  author_name        text,
  author_role        text,
  announcement_type  text not null default 'official'
                       check (announcement_type in
                         ('official', 'election', 'leadership', 'ministry', 'notice')),
  is_published       boolean not null default true,
  created_at         timestamptz not null default now()
);

create index announcements_published_idx on public.announcements (is_published, created_at desc);

-- ── 1F. NOTIFICATION READS — each citizen's own read/unread markers ───────
create table public.notification_reads (
  id              uuid primary key default gen_random_uuid(),
  announcement_id uuid not null references public.announcements (id) on delete cascade,
  citizen_id      uuid not null references public.citizens (id) on delete cascade,
  read_at         timestamptz not null default now(),
  constraint notification_reads_once_per_citizen unique (announcement_id, citizen_id)
);

create index notification_reads_citizen_idx on public.notification_reads (citizen_id);

-- ── 1G. MINISTRIES ────────────────────────────────────────────────────────
create table public.ministries (
  id          uuid primary key default gen_random_uuid(),
  title       text not null unique,
  description text,
  minister_id uuid references public.citizens (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index ministries_minister_idx on public.ministries (minister_id);

-- ── 1H. LEADERSHIP HISTORY — permanent record, never deleted ──────────────
create table public.leadership_history (
  id               uuid primary key default gen_random_uuid(),
  citizen_id       uuid references public.citizens (id) on delete set null,
  previous_role    text,
  new_role         text not null,
  appointed_by     uuid references public.citizens (id) on delete set null,
  appointment_type text not null default 'appointment'
                     check (appointment_type in ('appointment', 'election', 'vacated', 'setup')),
  started_at       timestamptz not null default now(),
  ended_at         timestamptz
);

create index leadership_history_citizen_idx on public.leadership_history (citizen_id);
create index leadership_history_open_idx    on public.leadership_history (new_role, ended_at);

-- ── 1I. NATIONAL ACTIVITY — the home-page activity feed ───────────────────
create table public.national_activity (
  id            uuid primary key default gen_random_uuid(),
  actor_id      uuid references public.citizens (id) on delete set null,
  activity_type text not null,
  description   text not null,
  created_at    timestamptz not null default now()
);

create index national_activity_created_idx on public.national_activity (created_at desc);

-- updated_at keeps itself current.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger citizens_set_updated_at
  before update on public.citizens
  for each row execute function public.set_updated_at();

create trigger ministries_set_updated_at
  before update on public.ministries
  for each row execute function public.set_updated_at();


-- ══════════════════════════════════════════════════════════════════════════
-- SECTION 2 · IDENTITY CORE — the founder email, sessions, session→citizen
-- ══════════════════════════════════════════════════════════════════════════

-- ── THE ONE FOUNDER EMAIL ─────────────────────────────────────────────────
-- Whoever registers or logs in with THIS email is seated as Founder and
-- owns the Control Room. Change the address here (one place only) if it
-- ever needs to move. Case-insensitive.
create or replace function public.founder_email()
returns text
language sql
stable
as $$
  select 'xyqelth@gmail.com';
$$;

-- ── SESSIONS — SHA-256 token hashes only; the raw token is never stored ───
-- The table is completely invisible to client roles (revoke below).
create table public.sessions (
  id         uuid primary key default gen_random_uuid(),
  citizen_id uuid not null references public.citizens (id) on delete cascade,
  token_hash text not null unique,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 days',
  revoked_at timestamptz
);
create index sessions_citizen_idx on public.sessions (citizen_id);
revoke all on public.sessions from anon, authenticated;

-- ── IDENTITY — resolve a citizen from a session token ────────────────────
-- The app server sends the token in the 'x-xyq-session' request header.
-- PostgREST exposes every request header to SQL through
-- current_setting('request.headers') as JSON.
create or replace function public.citizen_id_from_session(p_token text)
returns uuid
language sql stable security definer set search_path = public, extensions
as $$
  select s.citizen_id
  from public.sessions s
  where s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
    and s.revoked_at is null
    and s.expires_at > now()
  limit 1;
$$;

create or replace function public.current_citizen_id()
returns uuid
language sql stable security definer set search_path = public, extensions
as $$
  select public.citizen_id_from_session(
    (select t.value
       from json_each_text(
         coalesce(nullif(current_setting('request.headers', true), '')::json, '{}'::json)
       ) t
      where lower(t.key) = 'x-xyq-session'
      limit 1)
  );
$$;

create or replace function public.is_founder()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.citizens
    where id = public.current_citizen_id() and role = 'Founder' and is_active
  );
$$;

create or replace function public.is_administrator()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.citizens
    where id = public.current_citizen_id()
      and role in ('Founder', 'Administrator') and is_active
  );
$$;

-- Own full citizen record (includes email — returned only to its owner).
create or replace function public.get_own_citizen()
returns public.citizens
language sql stable security definer set search_path = public
as $$
  select * from public.citizens where id = public.current_citizen_id() limit 1;
$$;

-- Unread notice count for the notification bell.
create or replace function public.unread_notice_count()
returns integer
language sql stable security definer set search_path = public
as $$
  select count(*)::int
  from public.announcements a
  where a.is_published
    and exists (select 1 from public.citizens c where c.id = public.current_citizen_id())
    and not exists (
      select 1 from public.notification_reads r
      where r.announcement_id = a.id
        and r.citizen_id = public.current_citizen_id()
    );
$$;

-- ══════════════════════════════════════════════════════════════════════════
-- SECTION 3 · ROW LEVEL SECURITY — the lock-down for direct browser/API
-- requests. Public reads only where content is genuinely public; private
-- ballots and read-markers are anon-invisible; every write goes through
-- SECURITY DEFINER functions instead.
-- ══════════════════════════════════════════════════════════════════════════

alter table public.citizens            enable row level security;
alter table public.elections           enable row level security;
alter table public.candidates          enable row level security;
alter table public.votes               enable row level security;
alter table public.announcements       enable row level security;
alter table public.notification_reads  enable row level security;
alter table public.ministries          enable row level security;
alter table public.leadership_history  enable row level security;
alter table public.national_activity   enable row level security;

-- Defense in depth: strip EVERY privilege from the client roles first, then
-- grant back exactly the public reads listed below. Whatever is not granted
-- afterwards is impossible from the browser — writes, deletes and private
-- columns all fail with a hard "permission denied" instead of relying on
-- RLS alone.
revoke all on all tables    in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

-- ── CITIZENS: public profile is visible; email/password never are ─────────
revoke all on public.citizens from anon, authenticated;
grant select (
  id, citizen_number, full_name, username, role, title_badge, avatar_url,
  x_username, insta_username, bio, timezone, terms_accepted_at, terms_version,
  is_active, created_at, updated_at
) on public.citizens to anon, authenticated;
grant update (
  full_name, username, avatar_url, bio, x_username, insta_username
) on public.citizens to authenticated;
grant update (
  full_name, username, avatar_url, bio, x_username, insta_username
) on public.citizens to anon;

drop policy if exists citizens_public_select on public.citizens;
create policy citizens_public_select
  on public.citizens for select to anon, authenticated
  using ( is_active or auth_user_id = auth.uid() or public.is_administrator() );

-- Profile edit: only the row that belongs to the session's citizen id,
-- and only the columns granted above (role/email/password not among them).
drop policy if exists citizens_own_update on public.citizens;
create policy citizens_own_update
  on public.citizens for update to anon
  using (id = public.current_citizen_id() and is_active)
  with check (id = public.current_citizen_id() and is_active);

-- ── ELECTIONS / CANDIDATES: everyone reads; writing happens only via
--    functions (no insert/update/delete grants exist at all) ───────────────
grant select on public.elections to anon, authenticated;
drop policy if exists elections_public_select on public.elections;
create policy elections_public_select
  on public.elections for select to anon, authenticated using (true);

grant select on public.candidates to anon, authenticated;
drop policy if exists candidates_public_select on public.candidates;
create policy candidates_public_select
  on public.candidates for select to anon, authenticated using (true);

-- ── VOTES: the ballot is private — a citizen sees only its own vote, and
--    results are published exclusively as aggregated counts through
--    election_results(). Anon has NO grants at all. ─────────────────────────
revoke all on public.votes from anon, authenticated;
grant select on public.votes to authenticated;
drop policy if exists votes_own_select on public.votes;
create policy votes_own_select
  on public.votes for select to authenticated
  using (citizen_id = public.current_citizen_id());

-- ── ANNOUNCEMENTS: published ones are public; drafts only for admins ──────
grant select on public.announcements to anon, authenticated;
drop policy if exists announcements_public_select on public.announcements;
create policy announcements_public_select
  on public.announcements for select to anon, authenticated
  using (is_published or public.is_administrator());

-- ── NOTIFICATION READS: strictly own records; anon has no grants ──────────
revoke all on public.notification_reads from anon, authenticated;
grant select on public.notification_reads to authenticated;
drop policy if exists notification_reads_own_select on public.notification_reads;
create policy notification_reads_own_select
  on public.notification_reads for select to authenticated
  using (citizen_id = public.current_citizen_id());

-- ── MINISTRIES / HISTORY / ACTIVITY: public read ──────────────────────────
grant select on public.ministries to anon, authenticated;
drop policy if exists ministries_public_select on public.ministries;
create policy ministries_public_select
  on public.ministries for select to anon, authenticated using (true);

grant select on public.leadership_history to anon, authenticated;
drop policy if exists leadership_public_select on public.leadership_history;
create policy leadership_public_select
  on public.leadership_history for select to anon, authenticated using (true);

grant select on public.national_activity to anon, authenticated;
drop policy if exists activity_public_select on public.national_activity;
create policy activity_public_select
  on public.national_activity for select to anon, authenticated using (true);

-- ══════════════════════════════════════════════════════════════════════════
-- SECTION 4 · CORE PUBLIC FUNCTIONS
-- ══════════════════════════════════════════════════════════════════════════

-- Live national statistics: total citizens, active elections, total votes,
-- ministries. (Home page numbers.)
create or replace function public.national_stats()
returns table (citizens bigint, active_elections bigint, total_votes bigint, ministries bigint)
language sql stable security definer set search_path = public
as $$
  select
    (select count(*) from public.citizens where is_active),
    (select count(*) from public.elections where status = 'Active'),
    (select count(*) from public.votes),
    (select count(*) from public.ministries);
$$;

-- Election results: the public receives ONLY aggregated counts — raw
-- ballots are never exposed.
create or replace function public.election_results(p_election_id uuid)
returns table (candidate_id uuid, vote_count bigint)
language sql stable security definer set search_path = public
as $$
  select c.id as candidate_id, count(v.id) as vote_count
  from public.candidates c
  left join public.votes v on v.candidate_id = c.id
  where c.election_id = p_election_id
  group by c.id
  order by vote_count desc, c.created_at asc;
$$;

-- Mark notices as read (notification bell).
create or replace function public.mark_notices_read(p_announcement_ids uuid[])
returns void
language plpgsql security definer set search_path = public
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

-- National activity logger (used by every admin/election action below).
create or replace function public.log_national_activity(
  p_activity_type text,
  p_description text
) returns uuid
language plpgsql security definer set search_path = public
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


-- ══════════════════════════════════════════════════════════════════════════
-- SECTION 5 · AUTHENTICATION — accounts are born in OUR citizens table.
-- Passwords are bcrypt-hashed (pgcrypto) into citizens.password_hash,
-- sessions live in our sessions table. No email is ever sent, no
-- verification, no Supabase Auth (GoTrue). Identity resolves from the
-- 'x-xyq-session' header everywhere.
--
-- THE FOUNDER RULE: registering OR logging in with founder_email() seats
-- that account as Founder (Control Room owner). Every other email is a
-- normal Citizen. No password is pre-set anywhere in this file.
-- ══════════════════════════════════════════════════════════════════════════

-- (5A) REGISTER — direct insert into citizens: bcrypt hash, session at once.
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

  -- THE FOUNDER RULE: the citizen registering with the founder email is
  -- seated as Founder immediately, with the constitutional badge.
  -- Everyone else is a normal Citizen. The seat is unique — if a Founder
  -- already exists, the founder email cannot be used again.
  v_role  := case when v_email = lower(public.founder_email()) then 'Founder' else 'Citizen' end;
  v_badge := case when v_role = 'Founder' then 'Founder of the Republic' else null end;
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

  -- Founder seat record (permanent history) + national news.
  if v_role = 'Founder' then
    insert into public.leadership_history (citizen_id, previous_role, new_role, appointment_type, started_at)
    values (v_id, null, 'Founder', 'setup', now());
    insert into public.national_activity (actor_id, activity_type, description)
    values (v_id, 'founder', 'The Founder was seated as supreme authority of the Republic.');
  end if;

  v_token := encode(gen_random_bytes(32), 'hex');
  insert into public.sessions (citizen_id, token_hash)
  values (v_id, encode(digest(v_token, 'sha256'), 'hex'));

  insert into public.national_activity (actor_id, activity_type, description)
  values (v_id, 'citizen',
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

-- (5B) LOGIN — email + password verified inside our own database (bcrypt).
--      A wrong password returns the same generic error regardless of whether
--      the email exists, so account existence is never leaked.
--      FOUNDER RULE: if the founder email logs in without the Founder seat
--      (e.g. the account was created before the rule existed), it is seated
--      as Founder right here — signup and login both lead to the Control Room.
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

  -- THE FOUNDER RULE ON LOGIN (self-healing seat).
  if lower(v_cit.email) = lower(public.founder_email())
     and v_cit.role <> 'Founder'
     and not exists (select 1 from public.citizens c where c.role = 'Founder' and c.id <> v_cit.id) then
    update public.citizens
       set role = 'Founder',
           title_badge = coalesce(title_badge, 'Founder of the Republic'),
           updated_at = now()
     where id = v_cit.id;
    insert into public.leadership_history (citizen_id, previous_role, new_role, appointment_type, started_at)
    values (v_cit.id, v_cit.role, 'Founder', 'setup', now());
    insert into public.national_activity (actor_id, activity_type, description)
    values (v_cit.id, 'founder', 'The Founder was seated as supreme authority of the Republic.');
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

-- (5C) LOGOUT — revoke the session.
create or replace function public.revoke_session(p_token text)
returns void
language sql security definer set search_path = public, extensions
as $$
  update public.sessions set revoked_at = now()
  where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex');
$$;

-- (5D) SESSION → CITIZEN — the owner's own record; password_hash NEVER
--      travels over the wire (not even in this function's output).
create or replace function public.citizen_from_session(p_token text)
returns table (
  id uuid,
  citizen_number bigint,
  auth_user_id uuid,
  full_name text,
  username text,
  email text,
  role text,
  title_badge text,
  avatar_url text,
  x_username text,
  insta_username text,
  bio text,
  is_active boolean,
  created_at timestamptz,
  updated_at timestamptz
)
language sql stable security definer set search_path = public
as $$
  select c.id, c.citizen_number, c.auth_user_id, c.full_name, c.username, c.email,
         c.role, c.title_badge, c.avatar_url, c.x_username, c.insta_username,
         c.bio, c.is_active, c.created_at, c.updated_at
  from public.citizens c
  where c.id = public.citizen_id_from_session(p_token);
$$;

grant execute on function public.register_citizen(text, text, text, text, text, text) to anon;
grant execute on function public.login_citizen(text, text) to anon;
grant execute on function public.revoke_session(text) to anon;
grant execute on function public.citizen_from_session(text) to anon;

-- (5E) CHANGE PASSWORD — the citizen changes its OWN password from the
--      profile page: current password verified with bcrypt, new password
--      8–72 characters, then every OTHER session (other devices/browsers)
--      is revoked while THIS device stays signed in.
create or replace function public.change_password(p_old_password text, p_new_password text)
returns text
language plpgsql security definer set search_path = public, extensions
as $$
declare
  v_citizen public.citizens;
  v_this_token text;
begin
  select * into v_citizen from public.citizens where id = public.current_citizen_id();
  if not found or not v_citizen.is_active then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  -- The current password must match the stored bcrypt hash.
  if v_citizen.password_hash is null
     or v_citizen.password_hash <> crypt(coalesce(p_old_password, ''), v_citizen.password_hash) then
    raise exception 'OLD_PASSWORD_WRONG';
  end if;

  if length(coalesce(p_new_password, '')) < 8 or length(coalesce(p_new_password, '')) > 72 then
    raise exception 'PASSWORD_INVALID';
  end if;

  update public.citizens
    set password_hash = crypt(p_new_password, gen_salt('bf', 12)), updated_at = now()
  where id = v_citizen.id;

  -- Log out every OTHER device; the session that made this change survives.
  select value into v_this_token
    from json_each_text(coalesce(nullif(current_setting('request.headers', true), '')::json, '{}'::json))
   where lower(key) = 'x-xyq-session' limit 1;
  update public.sessions set revoked_at = now()
   where citizen_id = v_citizen.id
     and revoked_at is null
     and token_hash <> encode(digest(coalesce(v_this_token, ''), 'sha256'), 'hex');

  return 'PASSWORD_CHANGED';
end;
$$;

grant execute on function public.change_password(text, text) to anon;

-- ══════════════════════════════════════════════════════════════════════════
-- SECTION 6 · CITIZEN ADMINISTRATION — every function checks permission
-- INSIDE the database: hiding UI is not security, the database refuses.
-- ══════════════════════════════════════════════════════════════════════════

-- Grant administrator (Founder only).
create or replace function public.grant_administrator(p_citizen_id uuid)
returns text
language plpgsql security definer set search_path = public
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

-- Revoke administrator (Founder only).
create or replace function public.revoke_administrator(p_citizen_id uuid)
returns text
language plpgsql security definer set search_path = public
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

-- Suspend / restore (admins; the Founder can never be suspended).
create or replace function public.set_citizen_active(p_citizen_id uuid, p_is_active boolean)
returns text
language plpgsql security definer set search_path = public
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
  if v_citizen.id = public.current_citizen_id() then
    raise exception 'FORBIDDEN: you cannot suspend your own account';
  end if;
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

-- Custom title badge (admins; the Founder's title is constitutional).
create or replace function public.set_title_badge(p_citizen_id uuid, p_title_badge text)
returns text
language plpgsql security definer set search_path = public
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

-- ══════════════════════════════════════════════════════════════════════════
-- SECTION 7 · LEADERSHIP — President / Prime Minister (Founder only)
-- ══════════════════════════════════════════════════════════════════════════

create or replace function public.appoint_office(p_citizen_id uuid, p_office text)
returns text
language plpgsql security definer set search_path = public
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

-- ══════════════════════════════════════════════════════════════════════════
-- SECTION 8 · MINISTRIES (admins)
-- ══════════════════════════════════════════════════════════════════════════

create or replace function public.create_ministry(p_title text, p_description text default null)
returns uuid
language plpgsql security definer set search_path = public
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
language plpgsql security definer set search_path = public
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
language plpgsql security definer set search_path = public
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
language plpgsql security definer set search_path = public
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

-- ══════════════════════════════════════════════════════════════════════════
-- SECTION 9 · ANNOUNCEMENTS (admins) — publish, edit, archive AND delete
-- ══════════════════════════════════════════════════════════════════════════

create or replace function public.upsert_announcement(
  p_title text,
  p_message text,
  p_type text default 'official',
  p_is_published boolean default true,
  p_announcement_id uuid default null
) returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_me public.citizens;
  v_id uuid;
begin
  if not public.is_administrator() then
    raise exception 'FORBIDDEN: only authorised government accounts publish official notices';
  end if;
  select * into v_me from public.citizens where id = public.current_citizen_id();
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

-- Publish / archive (content untouched).
create or replace function public.set_announcement_published(
  p_announcement_id uuid,
  p_is_published boolean
) returns text
language plpgsql security definer set search_path = public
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

-- DELETE — remove a notice from the Control Panel for good.
create or replace function public.delete_announcement(p_announcement_id uuid)
returns text
language plpgsql security definer set search_path = public
as $$
declare
  v_ann public.announcements;
begin
  if not public.is_administrator() then
    raise exception 'FORBIDDEN: authorised administration only';
  end if;
  select * into v_ann from public.announcements where id = p_announcement_id;
  if not found then raise exception 'ANNOUNCEMENT_NOT_FOUND'; end if;
  delete from public.announcements where id = p_announcement_id;
  perform public.log_national_activity(
    'announcement', 'The announcement “' || v_ann.title || '” was deleted by authorised administration.');
  return 'DELETED';
end;
$$;


-- ══════════════════════════════════════════════════════════════════════════
-- SECTION 10 · ELECTIONS — nomination, voting, lifecycle, candidates,
-- delete. Every rule is enforced inside the database.
-- ══════════════════════════════════════════════════════════════════════════

-- Nominate yourself (Active election, manifesto of at least 20 characters).
create or replace function public.nominate_self(p_election_id uuid, p_manifesto text)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_citizen public.citizens;
  v_election public.elections;
  v_candidate uuid;
begin
  select * into v_citizen from public.citizens where id = public.current_citizen_id();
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

-- VOTE — atomic; a second ballot is impossible (unique constraint + check).
create or replace function public.cast_vote(p_election_id uuid, p_candidate_id uuid)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_citizen public.citizens;
  v_election public.elections;
  v_candidate public.candidates;
  v_vote uuid;
begin
  select * into v_citizen from public.citizens where id = public.current_citizen_id();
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

-- ELECTION CREATE — with candidates (Control Panel: name + citizen id).
-- p_candidates: JSON array, e.g. '[{"citizen_id":"<uuid>","manifesto":"..."}]'
create or replace function public.create_election_with_candidates(
  p_title text,
  p_position text,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_candidates jsonb default '[]'::jsonb
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me       public.citizens;
  v_id       uuid;
  v_item     jsonb;
  v_citizen  public.citizens;
  v_added    int := 0;
begin
  if not public.is_administrator() then
    raise exception 'FORBIDDEN: authorised administration only';
  end if;
  select * into v_me from public.citizens where id = public.current_citizen_id();
  if length(trim(p_title)) < 3 then raise exception 'TITLE_TOO_SHORT'; end if;
  if length(trim(p_position)) < 3 then raise exception 'POSITION_TOO_SHORT'; end if;
  if p_ends_at <= p_starts_at then
    raise exception 'INVALID_WINDOW: voting must end after it starts';
  end if;

  insert into public.elections (title, position, status, starts_at, ends_at, created_by)
  values (trim(p_title), trim(p_position), 'Upcoming', p_starts_at, p_ends_at, v_me.id)
  returning id into v_id;

  -- The admin picks the candidates — match them against the registry.
  for v_item in select * from jsonb_array_elements(coalesce(p_candidates, '[]'::jsonb))
  loop
    if v_item ? 'citizen_id' and jsonb_typeof(v_item -> 'citizen_id') = 'string' then
      select * into v_citizen from public.citizens
      where id = (v_item ->> 'citizen_id')::uuid and is_active;
      if found then
        insert into public.candidates (election_id, citizen_id, manifesto)
        values (v_id, v_citizen.id, coalesce(nullif(trim(v_item ->> 'manifesto'), ''), ''))
        on conflict (election_id, citizen_id) do nothing;
        if found then
          v_added := v_added + 1;
        end if;
      end if;
    end if;
  end loop;

  perform public.log_national_activity(
    'election',
    'The ' || trim(p_title) || ' was called with ' || v_added || ' candidate(s). Voting ends ' ||
    to_char(p_ends_at, 'DD Mon YYYY') || '.');

  return v_id;
end;
$$;

-- Simple create (without candidates — nominations or the panel add later).
create or replace function public.create_election(
  p_title text,
  p_position text,
  p_starts_at timestamptz,
  p_ends_at timestamptz
) returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_me public.citizens;
  v_id uuid;
begin
  if not public.is_administrator() then
    raise exception 'FORBIDDEN: authorised administration only';
  end if;
  select * into v_me from public.citizens where id = public.current_citizen_id();
  if length(trim(p_title)) < 3 then raise exception 'TITLE_TOO_SHORT'; end if;
  if length(trim(p_position)) < 3 then raise exception 'POSITION_TOO_SHORT'; end if;
  if p_ends_at <= p_starts_at then
    raise exception 'INVALID_WINDOW: voting must end after it starts';
  end if;

  insert into public.elections (title, position, status, starts_at, ends_at, created_by)
  values (trim(p_title), trim(p_position), 'Upcoming', p_starts_at, p_ends_at, v_me.id)
  returning id into v_id;

  perform public.log_national_activity(
    'election', 'The ' || trim(p_title) || ' was called. Voting ends ' ||
    to_char(p_ends_at, 'DD Mon YYYY') || '.');

  return v_id;
end;
$$;

-- Status transitions (admins): Upcoming→Active|Cancelled, Active→Completed|Cancelled
create or replace function public.set_election_status(p_election_id uuid, p_status text)
returns text
language plpgsql security definer set search_path = public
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

-- Election complete — find the winner, report ties openly, publish the
-- result announcement, update leadership — all atomic.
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

-- ELECTION DELETE — remove an election (candidates + votes cascade).
-- Only authorised administration can do this.
create or replace function public.delete_election(p_election_id uuid)
returns text
language plpgsql security definer set search_path = public
as $$
declare
  v_election public.elections;
begin
  if not public.is_administrator() then
    raise exception 'FORBIDDEN: authorised administration only';
  end if;
  select * into v_election from public.elections where id = p_election_id;
  if not found then raise exception 'ELECTION_NOT_FOUND'; end if;
  delete from public.elections where id = p_election_id;
  perform public.log_national_activity(
    'election', 'The ' || v_election.title || ' was deleted from the register by authorised administration.');
  return 'DELETED';
end;
$$;

-- ══════════════════════════════════════════════════════════════════════════
-- SECTION 11 · TOOLS
-- ══════════════════════════════════════════════════════════════════════════

-- (11A) Demo migration — import one historical (already completed) election.
create or replace function public.import_completed_election(
  p_title text,
  p_position text,
  p_ended_at timestamptz,
  p_winner_name text default null
) returns text
language plpgsql security definer set search_path = public
as $$
declare
  v_winner uuid;
  v_id uuid;
begin
  if not public.is_administrator() then
    raise exception 'FORBIDDEN: authorised administration only';
  end if;

  if exists (select 1 from public.elections where title = p_title) then
    return 'SKIPPED_DUPLICATE';
  end if;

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

-- (11B) Founder backup — service-role ONLY (never callable from the app).
--       With the founder-email rule this is rarely needed, but it stays as
--       an emergency seat-filling tool for the dashboard's SQL editor
--       (run as postgres, which inherits service_role membership checks).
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

-- ══════════════════════════════════════════════════════════════════════════
-- SECTION 12 · REALTIME — live updates (announcements, votes, elections,
-- leadership, ministries, activity)
-- ══════════════════════════════════════════════════════════════════════════

do $$
begin
  if not exists (select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'announcements') then
    alter publication supabase_realtime add table public.announcements;
  end if;
  if not exists (select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'votes') then
    alter publication supabase_realtime add table public.votes;
  end if;
  if not exists (select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'elections') then
    alter publication supabase_realtime add table public.elections;
  end if;
  if not exists (select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'leadership_history') then
    alter publication supabase_realtime add table public.leadership_history;
  end if;
  if not exists (select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'ministries') then
    alter publication supabase_realtime add table public.ministries;
  end if;
  if not exists (select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'national_activity') then
    alter publication supabase_realtime add table public.national_activity;
  end if;
end
$$;

-- ══════════════════════════════════════════════════════════════════════════
-- SECTION 13 · SEED — the founding ministries (final state, idempotent:
-- existing titles are skipped, nothing is ever duplicated).
-- ══════════════════════════════════════════════════════════════════════════

insert into public.ministries (title, description)
select v.title, v.description
from (values
  ('Foreign Affairs', null::text),
  ('Cyber Defence',
   'Protecting the Republic against cyber threats and securing its digital borders.'),
  ('Finance', null::text),
  ('Internal Affairs', null::text),
  ('Digital Affairs', null::text),
  ('Technology & Innovation',
   'Driving the Republic''s technology, research and the modern tools of governance.'),
  ('Artificial Intelligence & Data',
   'Nation-wide AI policy, data protection and the Republic''s digital intelligence.')
) as v(title, description)
where not exists (
  select 1 from public.ministries m where lower(m.title) = lower(v.title)
);

-- ══════════════════════════════════════════════════════════════════════════
-- SECTION 14 · SELF-TEST — one row appears in the SQL Editor result panel.
-- EXPECTED: 1, 1, 1, 1, 0, 7, 6  (labels below).
--   1=register_fn        the registration function exists
--   1=login_fn           the login function exists
--   1=session_fn         the session resolver exists
--   1=sessions_table     the sessions table exists
--   0=citizens           NO account is seeded — the Founder registers
--                        through the app with the founder email
--   7=ministries         the seven founding ministries
--   6=realtime_tables    six tables on the realtime publication
-- Any other value means the run did not finish — scroll the editor output
-- for the first red error and run the file again.
-- ══════════════════════════════════════════════════════════════════════════
select
  (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = 'register_citizen')            as "1=register_fn",
  (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = 'login_citizen')               as "1=login_fn",
  (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = 'citizen_from_session')        as "1=session_fn",
  (select count(*) from information_schema.tables
     where table_schema = 'public' and table_name = 'sessions')                as "1=sessions_table",
  (select count(*) from public.citizens)                                       as "0=citizens",
  (select count(*) from public.ministries)                                     as "7=ministries",
  (select count(*) from pg_publication_tables
     where pubname = 'supabase_realtime' and schemaname = 'public')            as "6=realtime_tables";

-- Tell PostgREST to reload its schema cache NOW (fires on commit) and
-- close the single transaction: all or nothing.
notify pgrst, 'reload schema';
commit;

-- ══════════════════════════════════════════════════════════════════════════
-- DONE.
--   · Open the app → JOIN → create the Founder account with the founder
--     email (Xyqelth@gmail.com) and a password of your choice — the seat,
--     the badge and the Control Room come automatically.
--   · Every other email becomes a normal Citizen.
--   · Self-test row shows 1,1,1,1,0,7,6 → the Republic is ready.
-- ══════════════════════════════════════════════════════════════════════════
