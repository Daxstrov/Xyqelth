/* ==========================================================================
   REPUBLIC OF XYQELTH — lib/queries.ts
   Server-side data access for every page. All reads go through the
   RLS-protected anon/authenticated clients; nothing bypasses policies.
   ========================================================================== */

import { createServerClient } from '@/lib/supabase/server';
import { rpcCall, unwrapSingle } from '@/lib/rpc';
import { getCurrentCitizen, toPublicCitizen, type CitizenRow } from '@/lib/auth/session';
import { diceBearAvatar } from '@/lib/format';
import type { PublicCitizen, DirectoryPage } from '@/types/citizen';
import { OFFICES } from '@/lib/permissions';
import type { ElectionWithResults, CandidateResult } from '@/types/election';
import type { Notice, NationalStats } from '@/types/announcement';
import type { ElectionStatus } from '@/types/database';

/* ── Graceful degradation while the SQL has not been pasted yet ────────────
   If the Supabase project has no tables/functions yet (PostgREST codes
   PGRST205/PGRST202 — "not in the schema cache"), every query returns its
   honest empty fallback so pages render instead of throwing 500. Any other
   database error still throws loudly — real problems are never swallowed. */
function isSchemaMissing(err: { code?: string; message?: string; details?: string | null }): boolean {
  const code = (err.code ?? '').toUpperCase();
  const text = `${err.message ?? ''} ${err.details ?? ''}`;
  return (
    code === 'PGRST205' ||
    code === 'PGRST202' ||
    /schema cache|could not find the (table|function)|relation .* does not exist|function .* does not exist/i.test(text)
  );
}
function notReady<T>(err: { code?: string; message?: string; details?: string | null }, fallback: T): T {
  if (isSchemaMissing(err)) return fallback;
  throw new Error(err.message ?? 'The national registry could not be reached.');
}

/* Public citizen columns — exactly the ones the database grants to
 * anon/authenticated. Selecting `*` would request email/auth_user_id and
 * signup metadata too, which are column-revoked for those roles, so any
 * direct citizens query must use this list. */
const CITIZEN_COLUMNS =
  'id, citizen_number, full_name, username, role, title_badge, avatar_url, x_username, insta_username, bio, is_active, created_at, updated_at';

/* ── National statistics ─────────────────────────────────────────────────── */
export async function getNationalStats(): Promise<NationalStats> {
  const supabase = await createServerClient();
  const { data, error } = await rpcCall<{
    citizens: number; active_elections: number; total_votes: number; ministries: number;
  }>(supabase, 'national_stats');
  if (error) return notReady(error, { citizens: 0, activeElections: 0, totalVotes: 0, ministries: 0 });
  if (!data) throw new Error('STATS_UNAVAILABLE');
  const row = unwrapSingle(data);
  return {
    citizens: Number(row?.citizens ?? 0),
    activeElections: Number(row?.active_elections ?? 0),
    totalVotes: Number(row?.total_votes ?? 0),
    ministries: Number(row?.ministries ?? 0),
  };
}

/* ── Leadership (National Convener / Chancellor / National Directors) ────── */
export interface Leadership {
  /** The National Convener — the citizen holding the supreme-authority rank. */
  nationalConvener: PublicCitizen | null;
  /** Head of national administration — daily governance. */
  chancellor: PublicCitizen | null;
  /** Office title -> current holder, for the four national directorates. */
  directors: Record<string, PublicCitizen | null>;
  /** citizenId -> ministry title, for designation resolution */
  ministriesByCitizen: Record<string, string>;
}

export async function getLeadership(): Promise<Leadership> {
  const supabase = await createServerClient();

  const { data: convenerRows } = await supabase
    .from('citizens')
    .select(CITIZEN_COLUMNS)
    .eq('role', 'Founder')
    .eq('is_active', true)
    .limit(1);

  const { data: openOffices } = await supabase
    .from('leadership_history')
    .select('citizen_id, new_role')
    .is('ended_at', null)
    .in('new_role', OFFICES.map((o) => o.newRole));

  const { data: ministries } = await supabase
    .from('ministries')
    .select('minister_id, title')
    .not('minister_id', 'is', null);

  const offices = (openOffices ?? []) as { citizen_id: string | null; new_role: string }[];
  const directors: Record<string, PublicCitizen | null> = {};
  for (const office of OFFICES) {
    if (office.newRole !== 'Chancellor') directors[office.newRole] = null;
  }

  const holderIds = offices.map((o) => o.citizen_id).filter((id): id is string => Boolean(id));
  let holders: CitizenRow[] = [];
  if (holderIds.length) {
    const { data } = await supabase.from('citizens').select(CITIZEN_COLUMNS).in('id', holderIds).eq('is_active', true);
    holders = (data ?? []) as CitizenRow[];
  }
  const holdersById = new Map(holders.map((h) => [h.id, h]));

  let chancellor: PublicCitizen | null = null;
  for (const office of offices) {
    if (!office.citizen_id) continue;
    const row = holdersById.get(office.citizen_id);
    if (!row) continue;
    if (office.new_role === 'Chancellor') chancellor = toPublicCitizen(row);
    else if (directors.hasOwnProperty(office.new_role)) directors[office.new_role] = toPublicCitizen(row);
  }

  const convenerRow = (convenerRows ?? [])[0] as CitizenRow | undefined;

  const ministriesByCitizen: Record<string, string> = {};
  for (const m of (ministries ?? []) as { minister_id: string | null; title: string }[]) {
    if (m.minister_id) ministriesByCitizen[m.minister_id] = m.title;
  }

  return {
    nationalConvener: convenerRow ? toPublicCitizen(convenerRow) : null,
    chancellor,
    directors,
    ministriesByCitizen,
  };
}

/* ── Designation resolver (mirrors the original designationFor) ─────────── */
export function designationFor(
  citizen: PublicCitizen,
  leadership: Leadership
): string {
  if (citizen.role === 'Founder') return 'National Convener of the Republic';
  if (citizen.id === leadership.chancellor?.id) return 'Chancellor of the Republic';
  for (const [office, holder] of Object.entries(leadership.directors)) {
    if (holder?.id === citizen.id) return office;
  }
  const ministry = leadership.ministriesByCitizen[citizen.id];
  if (ministry) return 'Minister of ' + ministry;
  if (citizen.titleBadge) return citizen.titleBadge;
  if (citizen.role === 'Administrator') return 'Administrator of the Republic';
  return 'Citizen';
}

/* ── Announcements ──────────────────────────────────────────────────────── */
export async function getPublishedAnnouncements(limit?: number): Promise<Notice[]> {
  const supabase = await createServerClient();
  let query = supabase
    .from('announcements')
    .select('*')
    .eq('is_published', true)
    .order('created_at', { ascending: false });
  if (limit) query = query.limit(limit);
  const { data, error } = await query;
  if (error) return notReady(error, [] as Notice[]);
  return (data ?? []).map((a) => ({
    id: a.id,
    title: a.title,
    message: a.message,
    authorId: a.author_id,
    authorName: a.author_name,
    authorRole: a.author_role,
    announcementType: a.announcement_type,
    isPublished: a.is_published,
    createdAt: a.created_at,
  }));
}

export async function getPublishedNoticeCount(): Promise<number> {
  const supabase = await createServerClient();
  const { count, error } = await supabase
    .from('announcements')
    .select('id', { count: 'exact', head: true })
    .eq('is_published', true);
  if (error) return notReady(error, 0);
  return count ?? 0;
}

/* ── Citizens directory (server-side pagination + search) ───────────────── */
export interface DirectoryQuery {
  q?: string;
  role?: string;
  page?: number;
  pageSize?: number;
}

export async function getDirectoryPage(query: DirectoryQuery): Promise<DirectoryPage> {
  const supabase = await createServerClient();
  const pageSize = query.pageSize ?? 12;
  const page = Math.max(1, query.page ?? 1);
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let base = supabase.from('citizens').select(CITIZEN_COLUMNS, { count: 'exact' }).eq('is_active', true);

  const q = query.q?.trim() ?? '';
  const role = query.role?.trim() ?? '';
  if (role && role !== 'All') {
    // Only constitutional roles are filterable; validated server-side.
    const allowed = ['Citizen', 'Administrator', 'Founder'] as const;
    const matched = allowed.find((r) => r.toLowerCase() === role.toLowerCase());
    if (matched) {
      base = base.eq('role', matched);
    }
  }
  if (q) {
    const numeric = /^\d+$/.test(q);
    if (numeric) {
      base = base.or(`citizen_number.eq.${q},full_name.ilike.%${q}%,username.ilike.%${q}%`);
    } else {
      base = base.or(`full_name.ilike.%${q}%,username.ilike.%${q}%`);
    }
  }

  const { data, error, count } = await base
    .order('citizen_number', { ascending: true })
    .range(from, to);

  if (error) {
    return notReady(error, { citizens: [], page, pageSize, total: 0, totalPages: 1 });
  }
  const total = count ?? 0;

  return {
    citizens: ((data ?? []) as CitizenRow[]).map(toPublicCitizen),
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

/** Government page "FIND A CITIZEN" — search-first, never a full list. */
export async function searchCitizens(q: string, limit = 8): Promise<PublicCitizen[]> {
  const supabase = await createServerClient();
  const term = q.trim();
  if (!term) return [];
  const numeric = /^\d+$/.test(term);
  const filter = numeric
    ? `citizen_number.eq.${term},full_name.ilike.%${term}%,username.ilike.%${term}%`
    : `full_name.ilike.%${term}%,username.ilike.%${term}%`;
  const { data, error } = await supabase
    .from('citizens')
    .select(CITIZEN_COLUMNS)
    .eq('is_active', true)
    .or(filter)
    .order('citizen_number', { ascending: true })
    .limit(limit);
  if (error) return notReady(error, [] as PublicCitizen[]);
  return ((data ?? []) as CitizenRow[]).map(toPublicCitizen);
}

export async function getCitizenByUsername(username: string): Promise<PublicCitizen | null> {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from('citizens')
    .select(CITIZEN_COLUMNS)
    .eq('username', username)
    .maybeSingle();
  return data ? toPublicCitizen(data as CitizenRow) : null;
}

/* ── Ministries ─────────────────────────────────────────────────────────── */
/* MinistryView and HistoryRow live in types/control-room.ts (pure types —
   client components import them and must not reach server-only modules). */
/* MinistryView and HistoryRow live in types/control-room.ts (pure types —
   client components import them and must not reach server-only modules). */
import type { MinistryView, HistoryRow } from '@/types/control-room';
export type { MinistryView, HistoryRow };

export async function getMinistries(): Promise<MinistryView[]> {
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from('ministries')
    .select('id, title, description, minister_id')
    .order('created_at', { ascending: true });
  if (error) return notReady(error, [] as MinistryView[]);

  const ministerIds = ((data ?? []) as { minister_id: string | null }[])
    .map((m) => m.minister_id)
    .filter((id): id is string => Boolean(id));
  let ministers: CitizenRow[] = [];
  if (ministerIds.length) {
    const { data: md } = await supabase.from('citizens').select(CITIZEN_COLUMNS).in('id', ministerIds);
    ministers = (md ?? []) as CitizenRow[];
  }
  const byId = new Map(ministers.map((m) => [m.id, m]));

  return ((data ?? []) as { id: string; title: string; description: string | null; minister_id: string | null }[]).map((m) => ({
    id: m.id,
    title: m.title,
    description: m.description,
    minister: m.minister_id ? (byId.has(m.minister_id) ? toPublicCitizen(byId.get(m.minister_id)!) : null) : null,
  }));
}

/* ── Elections ──────────────────────────────────────────────────────────── */
export interface ElectionsData {
  active: ElectionWithResults[];
  upcoming: ElectionWithResults[];
  past: ElectionWithResults[];
  /* Cancelled elections are fetched for the Control Room only — the
     public elections page never receives them. */
  cancelled: ElectionWithResults[];
  myVotes: Record<string, string>;
  myCandidateIds: Set<string>;
}

export async function getElectionsData(): Promise<ElectionsData> {
  const supabase = await createServerClient();

  const { data: elections, error } = await supabase
    .from('elections')
    .select('*')
    .in('status', ['Upcoming', 'Active', 'Completed', 'Cancelled'])
    .order('created_at', { ascending: false });
  if (error) {
    return notReady(error, {
      active: [] as ElectionWithResults[],
      upcoming: [] as ElectionWithResults[],
      past: [] as ElectionWithResults[],
      cancelled: [] as ElectionWithResults[],
      myVotes: {} as Record<string, string>,
      myCandidateIds: new Set<string>(),
    });
  }

  const electionList = elections ?? [];
  const electionIds = electionList.map((e) => e.id);

  let candidates: { id: string; election_id: string; citizen_id: string; manifesto: string; created_at: string }[] = [];
  if (electionIds.length) {
    const { data } = await supabase
      .from('candidates')
      .select('id, election_id, citizen_id, manifesto, created_at')
      .in('election_id', electionIds)
      .order('created_at', { ascending: true });
    candidates = data ?? [];
  }

  const citizenIds = [...new Set(candidates.map((c) => c.citizen_id))];
  let citizenRows: CitizenRow[] = [];
  if (citizenIds.length) {
    const { data } = await supabase.from('citizens').select(CITIZEN_COLUMNS).in('id', citizenIds);
    citizenRows = (data ?? []) as CitizenRow[];
  }
  const citizensById = new Map(citizenRows.map((c) => [c.id, c]));

  // Aggregated results per election (security-definer function).
  const resultsByElection = new Map<string, Map<string, number>>();
  await Promise.all(
    electionIds.map(async (id) => {
      const { data: res } = await rpcCall<{ candidate_id: string; vote_count: number }[]>(
        supabase, 'election_results', { p_election_id: id }
      );
      const map = new Map<string, number>();
      for (const r of res ?? []) {
        map.set(r.candidate_id, Number(r.vote_count));
      }
      resultsByElection.set(id, map);
    })
  );

  const citizen = await getCurrentCitizen();
  const myVotes: Record<string, string> = {};
  if (citizen && electionIds.length) {
    const { data: votes } = await supabase
      .from('votes')
      .select('election_id, candidate_id')
      .eq('citizen_id', citizen.id)
      .in('election_id', electionIds);
    for (const v of (votes ?? []) as { election_id: string; candidate_id: string }[]) {
      myVotes[v.election_id] = v.candidate_id;
    }
  }
  const myCandidateIds = new Set(
    citizen ? candidates.filter((c) => c.citizen_id === citizen.id).map((c) => c.election_id) : []
  );

  const build = (e: (typeof electionList)[number]): ElectionWithResults => {
    const counts = resultsByElection.get(e.id) ?? new Map<string, number>();
    const cands: CandidateResult[] = candidates
      .filter((c) => c.election_id === e.id)
      .map((c) => {
        const citizenRow = citizensById.get(c.citizen_id);
        const voteCount = counts.get(c.id) ?? 0;
        return {
          id: c.id,
          manifesto: c.manifesto,
          createdAt: c.created_at,
          citizen: citizenRow
            ? toPublicCitizen(citizenRow)
            : {
                id: c.citizen_id,
                citizenNumber: 0,
                fullName: 'Unknown citizen',
                username: 'unknown',
                role: 'Citizen',
                titleBadge: null,
                avatarUrl: diceBearAvatar('unknown'),
                xUsername: null,
                instaUsername: null,
                bio: null,
                isActive: true,
                joinedAt: c.created_at,
              },
          voteCount,
          votePercentage: 0,
        };
      });
    const totalVotes = cands.reduce((sum, c) => sum + c.voteCount, 0);
    for (const c of cands) {
      c.votePercentage = totalVotes > 0 ? Math.round((c.voteCount / totalVotes) * 1000) / 10 : 0;
    }
    const winnerRow = e.winner_id ? citizensById.get(e.winner_id) : undefined;
    return {
      id: e.id,
      title: e.title,
      position: e.position,
      status: e.status as ElectionStatus,
      startsAt: e.starts_at,
      endsAt: e.ends_at,
      createdAt: e.created_at,
      winnerId: e.winner_id,
      winner: winnerRow ? toPublicCitizen(winnerRow) : null,
      totalVotes,
      candidates: cands,
    };
  };

  const all = electionList.map(build);
  return {
    active: all.filter((e) => e.status === 'Active'),
    upcoming: all.filter((e) => e.status === 'Upcoming'),
    past: all
      .filter((e) => e.status === 'Completed')
      .sort((a, b) => (b.endsAt || '').localeCompare(a.endsAt || '')),
    cancelled: all.filter((e) => e.status === 'Cancelled'),
    myVotes,
    myCandidateIds,
  };
}

/* ── Leadership history (Control Room) ──────────────────────────────────── */
/* HistoryRow is defined in types/control-room.ts and re-exported above.
   The Founder seat is a setup record, not a public post — the register
   (home preview + /history) shows only the real offices. */
export async function getLeadershipHistory(limit = 30): Promise<HistoryRow[]> {
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from('leadership_history')
    .select('id, new_role, citizen_id, appointment_type, started_at, ended_at')
    .neq('new_role', 'Founder')
    .order('started_at', { ascending: false })
    .limit(limit);
  if (error) return notReady(error, [] as HistoryRow[]);

  const citizenIds = [...new Set(((data ?? []) as { citizen_id: string | null }[]).map((h) => h.citizen_id).filter((i): i is string => Boolean(i)))];
  let rows: CitizenRow[] = [];
  if (citizenIds.length) {
    const { data: cd } = await supabase.from('citizens').select(CITIZEN_COLUMNS).in('id', citizenIds);
    rows = (cd ?? []) as CitizenRow[];
  }
  const byId = new Map(rows.map((r) => [r.id, r]));

  return ((data ?? []) as {
    id: string;
    new_role: string;
    citizen_id: string | null;
    appointment_type: string;
    started_at: string;
    ended_at: string | null;
  }[]).map((h) => {
    const c = h.citizen_id ? byId.get(h.citizen_id) : undefined;
    return {
      id: h.id,
      newRole: h.new_role,
      citizenName: c?.full_name ?? null,
      citizenUsername: c?.username ?? null,
      appointmentType: h.appointment_type,
      startedAt: h.started_at,
      endedAt: h.ended_at,
    };
  });
}
