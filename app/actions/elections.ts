/* ==========================================================================
   REPUBLIC OF XYQELTH — app/actions/elections.ts
   Every mutation delegates to a security-definer database function, so
   the database — not the frontend — is what enforces the ballot rules.
   ========================================================================== */

'use server';

import { revalidatePath } from 'next/cache';
import { createServerClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { validateManifesto } from '@/lib/validations';
import { rpcCall } from '@/lib/rpc';
import { getCurrentCitizen } from '@/lib/auth/session';
import type { ActionResult } from './auth';

function translateDbError(message: string): string {
  if (/ALREADY_VOTED/i.test(message)) return 'You have already voted in this election. Votes cannot be changed.';
  if (/ALREADY_NOMINATED/i.test(message)) return 'You have already nominated yourself in this election.';
  if (/ELECTION_NOT_ACTIVE/i.test(message)) return 'This election is not open.';
  if (/ELECTION_ENDED/i.test(message)) return 'This election has ended.';
  if (/ELECTION_NOT_OPEN_YET/i.test(message)) return 'Voting in this election has not opened yet.';
  if (/CANDIDATE_MISMATCH/i.test(message)) return 'That candidate is not running in this election.';
  if (/MANIFESTO_TOO_SHORT/i.test(message)) return 'Write a manifesto of at least 20 characters.';
  if (/NOT_AUTHENTICATED/i.test(message)) return 'Sign in as a citizen to take part in elections.';
  if (/FORBIDDEN/i.test(message)) return 'Your account is not authorised for this action.';
  if (/TIED_RESULT/i.test(message)) return message.replace('TIED_RESULT: ', '');
  return message;
}

export async function nominateSelfAction(electionId: string, manifesto: string): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, needsSetup: true, error: 'Supabase is not configured yet.' };
  }
  const manifestoCheck = validateManifesto(manifesto);
  if (!manifestoCheck.ok) return { ok: false, error: manifestoCheck.error };

  const supabase = await createServerClient();
  const citizen = await getCurrentCitizen();
  if (!citizen) return { ok: false, error: 'Sign in as a citizen to submit a nomination.' };

  const { error } = await rpcCall(supabase, 'nominate_self', {
    p_election_id: electionId,
    p_manifesto: manifesto.trim(),
  });
  if (error) return { ok: false, error: translateDbError(error.message) };

  revalidatePath('/elections');
  return { ok: true };
}

export async function castVoteAction(electionId: string, candidateId: string): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, needsSetup: true, error: 'Supabase is not configured yet.' };
  }
  if (!electionId || !candidateId) return { ok: false, error: 'Invalid ballot.' };

  const supabase = await createServerClient();
  const citizen = await getCurrentCitizen();
  if (!citizen) return { ok: false, error: 'Sign in as a citizen to vote.' };

  const { error } = await rpcCall(supabase, 'cast_vote', {
    p_election_id: electionId,
    p_candidate_id: candidateId,
  });
  if (error) return { ok: false, error: translateDbError(error.message) };

  revalidatePath('/elections');
  return { ok: true };
}

export interface CreateElectionInput {
  title: string;
  position: string;
  startsAt: string; // ISO date from <input type="date">
  endsAt: string;
  /** Candidate usernames set from the Control Room, resolved to citizens. */
  candidates?: string[];
}

export async function createElectionAction(input: CreateElectionInput): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, needsSetup: true, error: 'Supabase is not configured yet.' };
  }
  if (input.title.trim().length < 3) return { ok: false, error: 'Give the election a name.' };
  if (input.position.trim().length < 3) return { ok: false, error: 'Name the position on the ballot.' };
  if (!input.endsAt) return { ok: false, error: 'Choose an end date.' };

  const supabase = await createServerClient();
  const citizen = await getCurrentCitizen();
  if (!citizen) return { ok: false, error: 'Your session has expired. Sign in again.' };

  const startsAtIso = input.startsAt ? new Date(input.startsAt + 'T00:00:00').toISOString() : new Date().toISOString();
  const endsAtIso = new Date(input.endsAt + 'T23:59:59').toISOString();

  // Resolve the candidate usernames the admin entered to real citizens.
  const usernames = [...new Set((input.candidates ?? []).map((u) => u.trim().toLowerCase()).filter(Boolean))];
  let candidateIds: string[] = [];
  if (usernames.length) {
    const { data: rows, error: lookupError } = await supabase
      .from('citizens')
      .select('id, username, is_active')
      .in('username', usernames);
    if (lookupError) return { ok: false, error: lookupError.message };
    const found = new Map((rows ?? []).map((r) => [r.username as string, r]));
    for (const username of usernames) {
      const row = found.get(username);
      if (!row || !row.is_active) {
        return { ok: false, error: 'No active citizen found with username “' + username + '”.' };
      }
      candidateIds.push(row.id as string);
    }
  }

  const { error } = await rpcCall(supabase, 'create_election_with_candidates', {
    p_title: input.title.trim(),
    p_position: input.position.trim(),
    p_starts_at: startsAtIso,
    p_ends_at: endsAtIso,
    p_candidates: candidateIds.map((id) => ({ citizen_id: id })),
  });
  if (error) return { ok: false, error: translateDbError(error.message) };

  revalidatePath('/elections');
  revalidatePath('/control-room');
  return { ok: true };
}

export async function deleteElectionAction(electionId: string): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, needsSetup: true, error: 'Supabase is not configured yet.' };
  }
  if (!electionId) return { ok: false, error: 'Invalid election.' };

  const supabase = await createServerClient();
  const citizen = await getCurrentCitizen();
  if (!citizen) return { ok: false, error: 'Your session has expired. Sign in again.' };

  const { error } = await rpcCall(supabase, 'delete_election', { p_election_id: electionId });
  if (error) return { ok: false, error: translateDbError(error.message) };

  revalidatePath('/elections');
  revalidatePath('/control-room');
  revalidatePath('/');
  return { ok: true };
}

export async function setElectionStatusAction(electionId: string, status: string): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, needsSetup: true, error: 'Supabase is not configured yet.' };
  }
  if (!['Active', 'Completed', 'Cancelled'].includes(status)) {
    return { ok: false, error: 'Invalid election status.' };
  }

  const supabase = await createServerClient();
  const citizen = await getCurrentCitizen();
  if (!citizen) return { ok: false, error: 'Your session has expired. Sign in again.' };

  const { error } = await rpcCall(supabase, 'set_election_status', {
    p_election_id: electionId,
    p_status: status,
  });
  if (error) return { ok: false, error: translateDbError(error.message) };

  revalidatePath('/elections');
  revalidatePath('/control-room');
  revalidatePath('/');
  return { ok: true };
}
