/* ==========================================================================
   REPUBLIC OF XYQELTH — app/api/notice-count/route.ts
   Number of published national notices, for the header bell. There is no
   per-citizen read-state table anymore: the dot simply means "notices are
   waiting on the Notices page". Returns 0 when Supabase is not configured.
   ========================================================================== */

import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getPublishedNoticeCount } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ count: 0, configured: false });
  }
  try {
    const count = await getPublishedNoticeCount();
    return NextResponse.json({ count, configured: true });
  } catch {
    return NextResponse.json({ count: 0, configured: true });
  }
}
