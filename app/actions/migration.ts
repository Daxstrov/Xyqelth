/* ==========================================================================
   REPUBLIC OF XYQELTH — app/actions/migration.ts
   The one-time migration utility for the original localStorage demo data.
   An authorised administrator pastes an export (see scripts/export-
   xyqelth-localstorage.js), reviews the summary, and imports. After a
   successful migration Supabase is the single source of truth.

   Import rules:
   - ministries    → created via create_ministry (duplicates skipped)
   - announcements → created only when no announcement with that title exists
   - elections     → Active/Upcoming become real Upcoming elections;
                     Closed ones become historical Completed records
   - demo accounts → NEVER imported; real citizens register through /join
   - demo votes    → NEVER imported; only genuine ballots exist
   ========================================================================== */

'use server';

import { revalidatePath } from 'next/cache';
import { createServerClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { rpcCall } from '@/lib/rpc';
import type { ActionResult } from './auth';
import type { MigrationSummary } from '@/types/control-room';
/* getCurrentCitizen is imported dynamically inside the action below — a
   static top-level import of session.ts (next/headers) pulls server-only
   code into the client bundle that loads this server action. */

interface DemoMinistry { name?: string; holder?: string | null }
interface DemoAnnouncement { title?: string; body?: string; author?: string; authorRole?: string; date?: string }
interface DemoElection {
  name?: string; position?: string; status?: string;
  endsAt?: string; endedAt?: string; winner?: string;
}

export async function migrateImportAction(payload: string): Promise<ActionResult & { summary?: MigrationSummary }> {
  if (!isSupabaseConfigured()) {
    return { ok: false, needsSetup: true, error: 'Supabase is not configured yet.' };
  }

  let parsed: { ministries?: DemoMinistry[]; announcements?: DemoAnnouncement[]; elections?: DemoElection[] };
  try {
    parsed = JSON.parse(payload);
  } catch {
    return { ok: false, error: 'That is not valid JSON. Export the demo data first, then paste it here.' };
  }

  const supabase = await createServerClient();
  const { getCurrentCitizen } = await import('@/lib/auth/session');
  const citizen = await getCurrentCitizen();
  if (!citizen) return { ok: false, error: 'Your session has expired. Sign in again.' };

  const summary: MigrationSummary = {
    ministriesImported: 0,
    ministriesSkipped: 0,
    announcementsImported: 0,
    announcementsSkipped: 0,
    electionsImported: 0,
    electionsSkipped: 0,
    demoAccountsSeen: 0,
    notes: [],
  };

  /* ── ministries ─────────────────────────────────────────────────────── */
  for (const m of parsed.ministries ?? []) {
    if (!m.name || m.name.trim().length < 3) continue;
    const { error } = await rpcCall(supabase, 'create_ministry', { p_title: m.name.trim(), p_description: null });
    if (!error) summary.ministriesImported += 1;
    else if (/MINISTRY_EXISTS/i.test(error.message)) summary.ministriesSkipped += 1;
    else summary.notes.push('Ministry "' + m.name + '": ' + error.message);
  }

  /* ── announcements ──────────────────────────────────────────────────── */
  const { data: existingTitles } = await supabase.from('announcements').select('title');
  const titleSet = new Set((existingTitles ?? []).map((a) => a.title.toLowerCase()));
  for (const a of parsed.announcements ?? []) {
    if (!a.title || !a.body) continue;
    if (titleSet.has(a.title.trim().toLowerCase())) {
      summary.announcementsSkipped += 1;
      continue;
    }
    const { error } = await rpcCall(supabase, 'upsert_announcement', {
      p_title: a.title.trim(),
      p_message: a.body.trim(),
      p_type: 'official',
      p_is_published: true,
      p_announcement_id: null,
    });
    if (!error) {
      summary.announcementsImported += 1;
      titleSet.add(a.title.trim().toLowerCase());
    } else {
      summary.notes.push('Announcement "' + a.title + '": ' + error.message);
    }
  }

  /* ── elections ──────────────────────────────────────────────────────── */
  for (const e of parsed.elections ?? []) {
    if (!e.name || !e.position) continue;
    if (/CLOSED|COMPLETED/i.test(e.status ?? '')) {
      const { data } = await rpcCall<string>(supabase, 'import_completed_election', {
        p_title: e.name.trim(),
        p_position: e.position.trim(),
        p_ended_at: e.endedAt ? new Date(e.endedAt).toISOString() : null,
        p_winner_name: e.winner ?? null,
      });
      const result = Array.isArray(data) ? data[0] : data;
      if (result === 'IMPORTED') summary.electionsImported += 1;
      else summary.electionsSkipped += 1;
    } else {
      const { error } = await rpcCall(supabase, 'create_election', {
        p_title: e.name.trim(),
        p_position: e.position.trim(),
        p_starts_at: new Date().toISOString(),
        p_ends_at: e.endsAt ? new Date(e.endsAt).toISOString() : new Date(Date.now() + 7 * 86400000).toISOString(),
      });
      if (!error) summary.electionsImported += 1;
      else summary.electionsSkipped += 1;
    }
  }

  summary.notes.push(
    'Demo accounts and their synthetic vote counts are intentionally not imported — real citizens register through Take Citizenship, and only genuine ballots are counted.'
  );

  revalidatePath('/control-room');
  revalidatePath('/elections');
  revalidatePath('/government');
  revalidatePath('/notices');
  return { ok: true, summary };
}
