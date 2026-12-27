/* ==========================================================================
   REPUBLIC OF XYQELTH — app/actions/admin.ts
   Control Room mutations. Every action delegates to a security-definer
   function that re-checks Founder/Administrator authority in the
   database — a normal citizen calling these actions gets FORBIDDEN.
   Founder protection lives in the functions themselves.
   ========================================================================== */

'use server';

import { revalidatePath } from 'next/cache';
import type { Office } from '@/types/database';
import { createServerClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { rpcCall } from '@/lib/rpc';
import { getCurrentCitizen } from '@/lib/auth/session';
import type { ActionResult } from './auth';

function translateDbError(message: string): string {
  if (/FORBIDDEN/i.test(message)) return message.replace('FORBIDDEN: ', '');
  if (/CITIZEN_NOT_FOUND/i.test(message)) return 'That citizen is not in the registry.';
  if (/MINISTRY_EXISTS/i.test(message)) return 'A ministry with this name already exists.';
  if (/MINISTRY_NOT_FOUND/i.test(message)) return 'That ministry no longer exists.';
  if (/TITLE_TOO_SHORT/i.test(message)) return 'Give the announcement a title of at least 3 characters.';
  if (/MESSAGE_TOO_SHORT/i.test(message)) return 'Write a message of at least 10 characters.';
  if (/FOUNDER_EXISTS/i.test(message)) return 'The Founder is already seated and cannot be replaced.';
  return message;
}

async function rpc(
  fn: string,
  args: Record<string, unknown>,
  paths: string[] = []
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, needsSetup: true, error: 'Supabase is not configured yet.' };
  }
  const supabase = await createServerClient();
  const citizen = await getCurrentCitizen();
  if (!citizen) return { ok: false, error: 'Your session has expired. Sign in again.' };

  // Dynamic function dispatch — the function itself re-checks authority.
  const { error } = await rpcCall(supabase, fn, args);
  if (error) return { ok: false, error: translateDbError(error.message) };

  for (const p of paths) revalidatePath(p);
  return { ok: true };
}

/* ── Leadership appointments (National Convener) ───────────────────────── */
export async function appointOfficeAction(citizenId: string, office: Office): Promise<ActionResult> {
  return rpc('appoint_office', { p_citizen_id: citizenId, p_office: office }, ['/control-room', '/government', '/']);
}

export async function vacateOfficeAction(office: Office): Promise<ActionResult> {
  return rpc('vacate_office', { p_office: office }, ['/control-room', '/government', '/']);
}

/* ── Ministries (admins) ───────────────────────────────────────────────── */
export async function createMinistryAction(title: string, description?: string): Promise<ActionResult> {
  return rpc('create_ministry', { p_title: title, p_description: description ?? null }, ['/control-room', '/government']);
}

export async function renameMinistryAction(ministryId: string, title: string): Promise<ActionResult> {
  return rpc('rename_ministry', { p_ministry_id: ministryId, p_title: title }, ['/control-room', '/government']);
}

export async function assignMinisterAction(ministryId: string, citizenId: string | null): Promise<ActionResult> {
  return rpc('assign_minister', { p_ministry_id: ministryId, p_citizen_id: citizenId }, ['/control-room', '/government']);
}

export async function removeMinistryAction(ministryId: string): Promise<ActionResult> {
  return rpc('remove_ministry', { p_ministry_id: ministryId }, ['/control-room', '/government']);
}

/* ── Announcements (admins) ────────────────────────────────────────────── */
export async function upsertAnnouncementAction(
  title: string,
  message: string,
  options?: { type?: string; isPublished?: boolean; announcementId?: string }
): Promise<ActionResult> {
  return rpc(
    'upsert_announcement',
    {
      p_title: title,
      p_message: message,
      p_type: options?.type ?? 'official',
      p_is_published: options?.isPublished ?? true,
      p_announcement_id: options?.announcementId ?? null,
    },
    ['/control-room', '/notices', '/']
  );
}

export async function setAnnouncementPublishedAction(
  announcementId: string,
  isPublished: boolean
): Promise<ActionResult> {
  return rpc(
    'set_announcement_published',
    { p_announcement_id: announcementId, p_is_published: isPublished },
    ['/control-room', '/notices', '/']
  );
}

export async function deleteAnnouncementAction(announcementId: string): Promise<ActionResult> {
  return rpc('delete_announcement', { p_announcement_id: announcementId }, [
    '/control-room',
    '/notices',
    '/',
  ]);
}

/* ── Administration (Founder / admins) ─────────────────────────────────── */
export async function grantAdministratorAction(citizenId: string): Promise<ActionResult> {
  return rpc('grant_administrator', { p_citizen_id: citizenId }, ['/control-room', '/citizens']);
}

export async function revokeAdministratorAction(citizenId: string): Promise<ActionResult> {
  return rpc('revoke_administrator', { p_citizen_id: citizenId }, ['/control-room', '/citizens']);
}

export async function setCitizenActiveAction(citizenId: string, isActive: boolean): Promise<ActionResult> {
  return rpc('set_citizen_active', { p_citizen_id: citizenId, p_is_active: isActive }, ['/control-room', '/citizens']);
}

export async function setTitleBadgeAction(citizenId: string, titleBadge: string): Promise<ActionResult> {
  return rpc('set_title_badge', { p_citizen_id: citizenId, p_title_badge: titleBadge }, ['/control-room', '/citizens']);
}
