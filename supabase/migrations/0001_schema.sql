-- ==========================================================================
-- REPUBLIC OF XYQELTH — 0001_schema.sql
-- Core relational schema: citizens, elections, candidates, votes,
-- announcements, notification reads, ministries, leadership history and
-- national activity. Citizen numbers come from a PostgreSQL sequence:
-- sequential (1, 2, 3…), never zero-padded and never reused, even after
-- an account is deactivated.
-- Run with: supabase db push  (or paste into the SQL editor, in order)
-- ==========================================================================

-- ── Citizen number sequence ──────────────────────────────────────────────
create sequence if not exists public.citizen_number_seq
  start with 1
  increment by 1
  no minvalue
  no maxvalue
  cache 1;

-- ── A. CITIZENS ──────────────────────────────────────────────────────────
-- Passwords are NEVER stored here: Supabase Auth manages credentials.
create table if not exists public.citizens (
  id              uuid primary key default gen_random_uuid(),
  citizen_number  bigint not null default nextval('public.citizen_number_seq') unique,
  auth_user_id    uuid unique references auth.users (id) on delete set null,
  full_name       text not null,
  username        text not null unique,
  email           text,
  role            text not null default 'Citizen'
                    check (role in ('Founder', 'Administrator', 'Citizen')),
  title_badge     text,
  avatar_url      text,
  x_username      text,
  insta_username  text,
  bio             text,
  is_active       boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint citizens_citizen_number_positive check (citizen_number > 0)
);

create index if not exists citizens_username_lower_idx on public.citizens (lower(username));
create index if not exists citizens_full_name_lower_idx on public.citizens (lower(full_name));
create index if not exists citizens_citizen_number_idx on public.citizens (citizen_number);
create index if not exists citizens_role_idx on public.citizens (role);

-- ── B. ELECTIONS ─────────────────────────────────────────────────────────
create table if not exists public.elections (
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

create index if not exists elections_status_idx on public.elections (status);
create index if not exists elections_ends_at_idx on public.elections (ends_at);

-- ── C. CANDIDATES ────────────────────────────────────────────────────────
-- One citizen can nominate only once per election.
create table if not exists public.candidates (
  id          uuid primary key default gen_random_uuid(),
  election_id uuid not null references public.elections (id) on delete cascade,
  citizen_id  uuid not null references public.citizens (id) on delete cascade,
  manifesto   text not null,
  created_at  timestamptz not null default now(),
  constraint candidates_once_per_election unique (election_id, citizen_id)
);

create index if not exists candidates_election_idx on public.candidates (election_id);

-- ── D. VOTES ─────────────────────────────────────────────────────────────
-- STRICT RULE: one citizen, one vote per election, enforced by the unique
-- constraint below and again inside cast_vote() (atomic).
create table if not exists public.votes (
  id           uuid primary key default gen_random_uuid(),
  election_id  uuid not null references public.elections (id) on delete cascade,
  citizen_id   uuid not null references public.citizens (id) on delete cascade,
  candidate_id uuid not null references public.candidates (id) on delete cascade,
  created_at   timestamptz not null default now(),
  constraint votes_one_per_citizen_per_election unique (election_id, citizen_id),
  constraint votes_candidate_same_election
    check (candidate_id in (select c.id from public.candidates c where c.election_id = votes.election_id))
);

create index if not exists votes_election_idx on public.votes (election_id);
create index if not exists votes_candidate_idx on public.votes (candidate_id);

-- ── E. ANNOUNCEMENTS ─────────────────────────────────────────────────────
create table if not exists public.announcements (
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

create index if not exists announcements_published_idx on public.announcements (is_published, created_at desc);

-- ── F. NOTIFICATION READ STATUS ──────────────────────────────────────────
-- Independent read/unread state per citizen.
create table if not exists public.notification_reads (
  id              uuid primary key default gen_random_uuid(),
  announcement_id uuid not null references public.announcements (id) on delete cascade,
  citizen_id      uuid not null references public.citizens (id) on delete cascade,
  read_at         timestamptz not null default now(),
  constraint notification_reads_once_per_citizen unique (announcement_id, citizen_id)
);

create index if not exists notification_reads_citizen_idx on public.notification_reads (citizen_id);

-- ── G. MINISTRIES ────────────────────────────────────────────────────────
-- Custom ministry titles are permitted.
create table if not exists public.ministries (
  id          uuid primary key default gen_random_uuid(),
  title       text not null unique,
  description text,
  minister_id uuid references public.citizens (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists ministries_minister_idx on public.ministries (minister_id);

-- ── H. LEADERSHIP HISTORY ────────────────────────────────────────────────
-- Permanent historical record of leadership appointments.
create table if not exists public.leadership_history (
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

create index if not exists leadership_history_citizen_idx on public.leadership_history (citizen_id);
create index if not exists leadership_history_open_idx on public.leadership_history (new_role, ended_at);

-- ── I. NATIONAL ACTIVITY ─────────────────────────────────────────────────
create table if not exists public.national_activity (
  id           uuid primary key default gen_random_uuid(),
  actor_id     uuid references public.citizens (id) on delete set null,
  activity_type text not null,
  description  text not null,
  created_at   timestamptz not null default now()
);

create index if not exists national_activity_created_idx on public.national_activity (created_at desc);

-- ── updated_at maintenance ───────────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists citizens_set_updated_at on public.citizens;
create trigger citizens_set_updated_at
  before update on public.citizens
  for each row execute function public.set_updated_at();

drop trigger if exists ministries_set_updated_at on public.ministries;
create trigger ministries_set_updated_at
  before update on public.ministries
  for each row execute function public.set_updated_at();
