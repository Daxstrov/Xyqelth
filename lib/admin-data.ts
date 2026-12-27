/* ==========================================================================
   REPUBLIC OF XYQELTH — lib/admin-data.ts
   Server helper for the Control Room: lists the citizen registry for
   appointment selects and citizen management. Only public profile columns
   are requested (the database never returns email to this query).
   ========================================================================== */

import { createServerClient } from '@/lib/supabase/server';
import { toPublicCitizen, type CitizenRow } from '@/lib/auth/session';
import type { PublicCitizen } from '@/types/citizen';

export async function supabaseAdminFetchAll(limit = 500): Promise<PublicCitizen[]> {
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from('citizens')
    .select(
      'id, citizen_number, full_name, username, role, title_badge, avatar_url, x_username, insta_username, bio, is_active, created_at, updated_at'
    )
    .order('citizen_number', { ascending: true })
    .limit(limit);
  if (error) throw new Error(error.message);
  return ((data ?? []) as CitizenRow[]).map(toPublicCitizen);
}
